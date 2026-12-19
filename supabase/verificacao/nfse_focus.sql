-- =====================================================================
-- Verificação da NFS-e pela Focus NFe (migration 20261217100000_nfse_focus.sql).
-- Colar no SQL Editor DEPOIS de aplicar a migration e clicar em Run. É UM bloco DO que DÁ ERRO DE PROPÓSITO
-- no fim para desfazer tudo (nada fica no banco):
--   * "TUDO CERTO ..." = passou em todas as verificações (o "erro" é só o desfazer).
--   * "FALHOU ..."     = alguma regra não funcionou (me mande o texto).
-- Não fala com a Focus: o resultado da prefeitura é simulado. A numeração das vendas volta ao que era.
-- =====================================================================
DO $verificacao$
DECLARE
  v_admin UUID := (SELECT id FROM public.profiles WHERE role = 'admin' AND active ORDER BY created_at LIMIT 1);
  v_tecnico UUID := (SELECT id FROM public.profiles WHERE role = 'tecnico' AND active LIMIT 1);
  v_seq BIGINT; v_seq_chamado BOOLEAN;
  v_cliente UUID; v_inst UUID; v_manut UUID; v_sem UUID;
  v_venda UUID; v_venda2 UUID; v_venda3 UUID; v_nota UUID;
  v_json JSONB; v_ref TEXT; v_ok BOOLEAN; v_txt TEXT;
BEGIN
  IF v_admin IS NULL THEN RAISE EXCEPTION 'FALHOU 0: nenhum admin ativo para o teste.'; END IF;
  SELECT last_value, is_called INTO v_seq, v_seq_chamado FROM public.sale_number_seq;

  -- Dados de teste (como dono do banco)
  INSERT INTO public.customers (person_type, name, document, email, phone)
  VALUES ('PF', 'ZZ Cliente NFS-e', '9' || lpad(floor(random() * 1e10)::bigint::text, 10, '0'), 'zz@teste.invalid', '(21) 99999-0000')
  RETURNING id INTO v_cliente;
  INSERT INTO public.customer_addresses (customer_id, zip_code, street, number, district, city, state, is_primary)
  VALUES (v_cliente, '24020-000', 'Rua de Teste', '10', 'Centro', 'Niterói', 'RJ', TRUE);
  INSERT INTO public.catalog_items (code, name, kind, unit, sale_price_cents, service_code, nbs_code, operation_indicator)
  VALUES ('ZZNFSE1', 'ZZ Instalação teste', 'servico', 'SRV', 50000, '140601', '101063200', '020201') RETURNING id INTO v_inst;
  INSERT INTO public.catalog_items (code, name, kind, unit, sale_price_cents, service_code, nbs_code, operation_indicator)
  VALUES ('ZZNFSE2', 'ZZ Manutenção teste', 'servico', 'SRV', 20000, '140101', '101063200', '050102') RETURNING id INTO v_manut;
  INSERT INTO public.catalog_items (code, name, kind, unit, sale_price_cents)
  VALUES ('ZZNFSE3', 'ZZ Serviço sem código', 'servico', 'SRV', 10000) RETURNING id INTO v_sem;

  -- 1. Código fiscal só com 6 dígitos
  v_ok := FALSE;
  BEGIN UPDATE public.catalog_items SET service_code = '14.06.01' WHERE id = v_inst; EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 1: aceitou código fiscal com pontos.'; END IF;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;

  -- 2. Venda a receber com instalação: emissão desligada bloqueia
  v_venda := public.venda_concluir(jsonb_build_object('customer_id', v_cliente,
    'items', jsonb_build_array(jsonb_build_object('catalog_item_id', v_inst, 'kind', 'servico', 'name', 'ZZ Instalação teste',
                                                  'quantity', 1, 'unit_price_cents', 50000))));
  UPDATE public.fiscal_config SET nfse_ativa = FALSE WHERE id;
  v_json := public.nfse_previa(v_venda);
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_json->'erros') x WHERE x LIKE '%desligada%') THEN
    RAISE EXCEPTION 'FALHOU 2: prévia não avisou que a emissão está desligada %', v_json->'erros';
  END IF;

  -- 3. Ligar sem CNPJ não pode; ligar completo pode (admin)
  v_ok := FALSE;
  BEGIN UPDATE public.fiscal_config SET nfse_ativa = TRUE, cnpj = NULL WHERE id; EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 3: ligou a emissão sem CNPJ.'; END IF;
  UPDATE public.fiscal_config SET nfse_ativa = TRUE, ambiente = 'homologacao', cnpj = '12345678000195',
         inscricao_municipal = '123456', ibs_cbs_a_partir = DATE '2027-01-01' WHERE id;

  -- 4. Sem a alíquota do mês não emite
  DELETE FROM public.fiscal_aliquotas_simples WHERE competencia = date_trunc('month', public.hoje_local())::date;
  v_json := public.nfse_previa(v_venda);
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_json->'erros') x WHERE x LIKE '%alíquota do Simples%') THEN
    RAISE EXCEPTION 'FALHOU 4: emitiria sem a alíquota do mês %', v_json->'erros';
  END IF;
  INSERT INTO public.fiscal_aliquotas_simples (competencia, aliquota)
  VALUES (date_trunc('month', public.hoje_local())::date, 7.97);

  -- 5. Prévia completa: código, NBS, valor, tomador com CPF e endereço
  v_json := public.nfse_previa(v_venda);
  IF jsonb_array_length(v_json->'erros') <> 0 THEN RAISE EXCEPTION 'FALHOU 5: prévia com erro %', v_json->'erros'; END IF;
  IF v_json->'payload'->>'codigo_tributacao_nacional_iss' <> '140601' OR v_json->'payload'->>'codigo_nbs' <> '101063200'
     OR (v_json->'payload'->>'valor_servico')::numeric <> 500.00 OR v_json->'payload'->>'cpf_tomador' IS NULL
     OR v_json->'payload'->>'cep_tomador' <> '24020000' OR (v_json->'payload'->>'percentual_total_tributos_simples_nacional')::numeric <> 7.97
     OR v_json->'payload'->>'descricao_servico' NOT LIKE '1 SRV - ZZ Instalação teste%' THEN
    RAISE EXCEPTION 'FALHOU 5b: JSON da nota errado %', v_json->'payload';
  END IF;
  -- IBS/CBS: competência antes de 2027 vai sem; a partir da data configurada vai com CST 000 / cClassTrib 000001
  IF v_json->'payload' ? 'ibs_cbs_situacao_tributaria' AND public.hoje_local() < DATE '2027-01-01' THEN
    RAISE EXCEPTION 'FALHOU 5c: mandou IBS/CBS antes da data configurada.';
  END IF;
  UPDATE public.fiscal_config SET ibs_cbs_a_partir = date_trunc('month', public.hoje_local())::date WHERE id;
  v_json := public.nfse_previa(v_venda);
  IF v_json->'payload'->>'ibs_cbs_situacao_tributaria' <> '000' OR v_json->'payload'->>'ibs_cbs_classificacao_tributaria' <> '000001'
     OR v_json->'payload'->>'codigo_indicador_operacao' <> '020201' THEN
    RAISE EXCEPTION 'FALHOU 5d: IBS/CBS errados %', v_json->'payload';
  END IF;
  -- Inscrição municipal é opcional: em branco, a nota sai sem ela (sem erro); preenchida, vai no JSON
  IF v_json->'payload'->>'inscricao_municipal_prestador' <> '123456' THEN
    RAISE EXCEPTION 'FALHOU 5e: inscrição municipal não foi na nota %', v_json->'payload';
  END IF;
  UPDATE public.fiscal_config SET inscricao_municipal = NULL WHERE id;
  v_json := public.nfse_previa(v_venda);
  IF jsonb_array_length(v_json->'erros') <> 0 OR v_json->'payload' ? 'inscricao_municipal_prestador' THEN
    RAISE EXCEPTION 'FALHOU 5f: sem inscrição municipal deu erro ou mandou o campo %', v_json;
  END IF;
  UPDATE public.fiscal_config SET inscricao_municipal = '123456' WHERE id;

  -- 6. Serviços com códigos diferentes, ou sem código, bloqueiam
  v_venda2 := public.venda_concluir(jsonb_build_object('customer_id', v_cliente,
    'items', jsonb_build_array(
      jsonb_build_object('catalog_item_id', v_inst, 'kind', 'servico', 'name', 'ZZ Instalação teste', 'quantity', 1, 'unit_price_cents', 50000),
      jsonb_build_object('catalog_item_id', v_manut, 'kind', 'servico', 'name', 'ZZ Manutenção teste', 'quantity', 1, 'unit_price_cents', 20000))));
  v_json := public.nfse_previa(v_venda2);
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_json->'erros') x WHERE x LIKE '%códigos fiscais diferentes%') THEN
    RAISE EXCEPTION 'FALHOU 6: aceitou códigos diferentes na mesma NFS-e %', v_json->'erros';
  END IF;
  v_venda3 := public.venda_concluir(jsonb_build_object('customer_id', v_cliente,
    'items', jsonb_build_array(jsonb_build_object('catalog_item_id', v_sem, 'kind', 'servico', 'name', 'ZZ Serviço sem código',
                                                  'quantity', 1, 'unit_price_cents', 10000))));
  v_json := public.nfse_previa(v_venda3);
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_json->'erros') x WHERE x LIKE '%Falta o código fiscal%') THEN
    RAISE EXCEPTION 'FALHOU 6b: emitiria serviço sem código %', v_json->'erros';
  END IF;

  -- 7. Iniciar: reserva número, marca emitindo, não deixa repetir nem cancelar a venda
  v_json := public.nfse_iniciar(v_venda);
  v_nota := (v_json->>'nota_id')::uuid;
  v_ref := v_json->>'ref';
  IF v_ref NOT LIKE 'teste-nfse-1-%' OR v_json->'payload'->>'numero_dps' IS NULL OR v_json->'payload'->>'data_emissao' IS NULL THEN
    RAISE EXCEPTION 'FALHOU 7: início errado %', v_json;
  END IF;
  IF (SELECT status FROM public.sale_documents WHERE id = v_nota) <> 'emitindo' THEN RAISE EXCEPTION 'FALHOU 7b: não ficou emitindo.'; END IF;
  v_ok := FALSE;
  BEGIN PERFORM public.nfse_iniciar(v_venda); EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 7c: enviou a mesma nota duas vezes.'; END IF;
  v_ok := FALSE;
  BEGIN PERFORM public.venda_cancelar(v_venda, 'teste com nota em processamento'); EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 7d: cancelou venda com nota em processamento.'; END IF;
  v_ok := FALSE;
  BEGIN PERFORM public.venda_registrar_nota(v_venda, 'nfse', '999'); EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 7e: registrou número à mão com nota em processamento.'; END IF;

  -- 8. Quem está logado não grava o resultado da prefeitura (só a Edge Function, com service_role)
  v_ok := FALSE;
  BEGIN PERFORM public.nfse_registrar_resultado(v_nota, v_ref, '{"situacao":"autorizado","numero":"1"}');
  EXCEPTION WHEN insufficient_privilege THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 8: usuário marcou a nota como autorizada.'; END IF;

  -- 9. Recusa e nova tentativa (número novo)
  RESET ROLE;
  PERFORM public.nfse_registrar_resultado(v_nota, v_ref, '{"situacao":"erro","mensagem":"E0001 teste de recusa"}');
  IF (SELECT status || '|' || error_message FROM public.sale_documents WHERE id = v_nota) <> 'erro|E0001 teste de recusa' THEN
    RAISE EXCEPTION 'FALHOU 9: recusa não gravada.';
  END IF;
  -- resposta atrasada de uma tentativa antiga é ignorada
  SET LOCAL ROLE authenticated;
  v_json := public.nfse_iniciar(v_venda);
  IF v_json->>'ref' = v_ref THEN RAISE EXCEPTION 'FALHOU 9b: repetiu a referência na nova tentativa.'; END IF;
  RESET ROLE;
  IF NOT (public.nfse_registrar_resultado(v_nota, v_ref, '{"situacao":"autorizado","numero":"1"}') ? 'ignorado') THEN
    RAISE EXCEPTION 'FALHOU 9c: aceitou resposta de tentativa antiga.';
  END IF;
  v_ref := v_json->>'ref';

  -- 10. Autorizada
  PERFORM public.nfse_registrar_resultado(v_nota, v_ref, jsonb_build_object('situacao', 'autorizado', 'numero', '77',
    'codigo_verificacao', 'ABC123', 'url_pdf', 'https://exemplo.invalid/danfse.pdf', 'url_xml', 'http://inseguro.invalid/x.xml',
    'ator_nome', 'Teste'));
  SELECT status || '|' || number || '|' || verification_code || '|' || coalesce(pdf_url, '-') || '|' || coalesce(xml_url, '-')
    INTO v_txt FROM public.sale_documents WHERE id = v_nota;
  IF v_txt <> 'emitida|77|ABC123|https://exemplo.invalid/danfse.pdf|-' THEN RAISE EXCEPTION 'FALHOU 10: autorização gravada errada %', v_txt; END IF;

  -- 11. Cancelamento: "marcar como cancelada" não vale para nota do sistema; motivo curto não; resultado cancela
  SET LOCAL ROLE authenticated;
  v_ok := FALSE;
  BEGIN PERFORM public.venda_cancelar_nota(v_nota, 'teste'); EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 11: marcou como cancelada sem cancelar na prefeitura.'; END IF;
  v_ok := FALSE;
  BEGIN PERFORM public.nfse_cancelamento_iniciar(v_nota, 'curto'); EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 11b: aceitou motivo curto.'; END IF;
  v_json := public.nfse_cancelamento_iniciar(v_nota, 'Nota emitida com valor errado, teste');
  IF v_json->>'ref' <> v_ref THEN RAISE EXCEPTION 'FALHOU 11c: cancelamento com referência errada %', v_json; END IF;
  RESET ROLE;
  PERFORM public.nfse_registrar_resultado(v_nota, v_ref, '{"situacao":"cancelado","motivo":"Nota emitida com valor errado, teste"}');
  IF (SELECT status FROM public.sale_documents WHERE id = v_nota) <> 'cancelada' THEN RAISE EXCEPTION 'FALHOU 11d: não cancelou.'; END IF;

  -- 12. Técnico não vê configuração nem prévia
  IF v_tecnico IS NOT NULL THEN
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_tecnico, 'role', 'authenticated')::text, TRUE);
    PERFORM set_config('request.jwt.claim.sub', v_tecnico::text, TRUE);
    SET LOCAL ROLE authenticated;
    v_ok := FALSE;
    BEGIN PERFORM public.nfse_previa(v_venda); EXCEPTION WHEN insufficient_privilege THEN v_ok := TRUE; END;
    IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 12: técnico viu a prévia da nota.'; END IF;
    IF EXISTS (SELECT 1 FROM public.fiscal_config) OR EXISTS (SELECT 1 FROM public.fiscal_aliquotas_simples) THEN
      RAISE EXCEPTION 'FALHOU 12b: técnico leu a configuração fiscal.';
    END IF;
    RESET ROLE;
  END IF;

  -- 13. Permissões que não podem existir
  RESET ROLE;
  IF has_table_privilege('anon', 'public.fiscal_config', 'SELECT')
     OR has_table_privilege('anon', 'public.fiscal_aliquotas_simples', 'SELECT')
     OR has_table_privilege('authenticated', 'public.fiscal_dps_numeracao', 'SELECT')
     OR has_function_privilege('anon', 'public.nfse_previa(uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.nfse_montar(uuid)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.nfse_registrar_resultado(uuid, text, jsonb)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.nfse_registrar_resultado(uuid, text, jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU 13: permissão errada.';
  END IF;

  PERFORM setval('public.sale_number_seq', v_seq, v_seq_chamado);
  RAISE EXCEPTION 'TUDO CERTO (o erro é de propósito: desfaz os testes).';
END $verificacao$;
