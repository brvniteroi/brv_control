-- =====================================================================
-- Verificação da NFC-e/NF-e pela Focus NFe (migration 20261219110000_nfe_focus.sql; precisa da 20261217100000_nfse_focus.sql).
-- Colar no SQL Editor DEPOIS de aplicar a migration e clicar em Run. É UM bloco DO que DÁ ERRO DE PROPÓSITO
-- no fim para desfazer tudo (nada fica no banco):
--   * "TUDO CERTO ..." = passou em todas as verificações (o "erro" é só o desfazer).
--   * "FALHOU ..."     = alguma regra não funcionou (me mande o texto).
-- Não fala com a Focus: o resultado da SEFAZ é simulado. A numeração das vendas volta ao que era.
-- =====================================================================
DO $verificacao$
DECLARE
  v_admin UUID := (SELECT id FROM public.profiles WHERE role = 'admin' AND active ORDER BY created_at LIMIT 1);
  v_tecnico UUID := (SELECT id FROM public.profiles WHERE role = 'tecnico' AND active LIMIT 1);
  v_banco UUID := (SELECT id FROM public.financial_accounts WHERE kind = 'banco' AND active ORDER BY sort_order LIMIT 1);
  v_seq BIGINT; v_seq_chamado BOOLEAN;
  v_pf UUID; v_pj UUID; v_prod UUID; v_sem_ncm UUID;
  v_venda UUID; v_venda2 UUID; v_nota UUID;
  v_json JSONB; v_item JSONB; v_ref TEXT; v_ok BOOLEAN; v_txt TEXT; v_soma NUMERIC;
BEGIN
  IF v_admin IS NULL THEN RAISE EXCEPTION 'FALHOU 0: nenhum admin ativo para o teste.'; END IF;
  IF v_banco IS NULL THEN
    INSERT INTO public.financial_accounts (name, kind) VALUES ('ZZ Banco teste NF-e', 'banco') RETURNING id INTO v_banco;
  END IF;
  SELECT last_value, is_called INTO v_seq, v_seq_chamado FROM public.sale_number_seq;

  -- Dados de teste (como dono do banco)
  INSERT INTO public.customers (person_type, name, document, email, phone)
  VALUES ('PF', 'ZZ Cliente NF-e', '9' || lpad(floor(random() * 1e10)::bigint::text, 10, '0'), 'zz@teste.invalid', '(21) 99999-0000')
  RETURNING id INTO v_pf;
  INSERT INTO public.customer_addresses (customer_id, zip_code, street, number, district, city, state, is_primary)
  VALUES (v_pf, '24020-000', 'Rua de Teste', '10', 'Centro', 'Niterói', 'RJ', TRUE);
  INSERT INTO public.customers (person_type, name, document, state_registration)
  VALUES ('PJ', 'ZZ Empresa de SP', '9' || lpad(floor(random() * 1e12)::bigint::text, 13, '0'), '123.456.789.110')
  RETURNING id INTO v_pj;
  INSERT INTO public.customer_addresses (customer_id, zip_code, street, number, district, city, state, is_primary)
  VALUES (v_pj, '01001-000', 'Praça da Sé', '1', 'Sé', 'São Paulo', 'SP', TRUE);
  INSERT INTO public.catalog_items (code, name, kind, unit, sale_price_cents, ncm, cfop, origin)
  VALUES ('ZZNFE1', 'ZZ Tubo de cobre teste', 'produto', 'UN', 10000, '74111010', '5102', 0) RETURNING id INTO v_prod;
  INSERT INTO public.catalog_items (code, name, kind, unit, sale_price_cents)
  VALUES ('ZZNFE2', 'ZZ Produto sem NCM', 'produto', 'UN', 5000) RETURNING id INTO v_sem_ncm;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;

  -- Venda: 2 x R$ 100 com R$ 10 de desconto na linha, R$ 20 de desconto geral, R$ 15 de frete = R$ 185;
  -- pagos R$ 150 no PIX, R$ 35 a receber
  v_venda := public.venda_concluir(jsonb_build_object('customer_id', v_pf, 'general_discount_cents', 2000, 'freight_cents', 1500,
    'items', jsonb_build_array(jsonb_build_object('catalog_item_id', v_prod, 'kind', 'produto', 'name', 'ZZ Tubo de cobre teste',
                                                  'quantity', 2, 'unit_price_cents', 10000, 'discount_mode', 'valor', 'discount_input', 1000)),
    'payments', jsonb_build_array(jsonb_build_object('method', 'pix', 'amount_cents', 15000, 'account_id', v_banco))));

  -- 1. Emissão desligada bloqueia
  UPDATE public.fiscal_config SET nfe_ativa = FALSE WHERE id;
  v_json := public.nfe_previa(v_venda, 'nfce');
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_json->'erros') x WHERE x LIKE '%desligada%') THEN
    RAISE EXCEPTION 'FALHOU 1: prévia não avisou que a emissão está desligada %', v_json->'erros';
  END IF;

  -- 2. Ligar sem CNPJ não pode
  v_ok := FALSE;
  BEGIN UPDATE public.fiscal_config SET nfe_ativa = TRUE, cnpj = NULL WHERE id; EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 2: ligou a emissão de produtos sem CNPJ.'; END IF;
  UPDATE public.fiscal_config SET nfe_ativa = TRUE, ambiente = 'homologacao', cnpj = '12345678000195',
         ibs_cbs_produtos_a_partir = NULL WHERE id;

  -- 3. NFC-e: itens, desconto, frete e pagamentos
  v_json := public.nfe_previa(v_venda, 'nfce');
  IF jsonb_array_length(v_json->'erros') <> 0 THEN RAISE EXCEPTION 'FALHOU 3: prévia com erro %', v_json->'erros'; END IF;
  v_item := v_json->'payload'->'items'->0;
  IF jsonb_array_length(v_json->'payload'->'items') <> 1 OR v_item->>'codigo_ncm' <> '74111010'
     OR (v_item->>'valor_bruto')::numeric <> 200.00 OR (v_item->>'valor_desconto')::numeric <> 30.00
     OR (v_item->>'valor_frete')::numeric <> 15.00 OR v_item->>'icms_situacao_tributaria' <> '102'
     OR v_item->>'pis_situacao_tributaria' <> '49' OR v_item->>'cfop' <> '5102'
     OR v_json->'payload'->>'cpf_destinatario' IS NULL OR (v_json->'payload'->>'modalidade_frete')::int <> 0
     OR v_json->'payload' ? 'tipo_documento' OR v_json->'payload' ? 'logradouro_destinatario' THEN
    RAISE EXCEPTION 'FALHOU 3b: JSON da NFC-e errado %', v_json->'payload';
  END IF;
  SELECT sum((x->>'valor_pagamento')::numeric) INTO v_soma FROM jsonb_array_elements(v_json->'payload'->'formas_pagamento') x;
  IF v_soma <> 185.00 OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_json->'payload'->'formas_pagamento') x
                                     WHERE x->>'forma_pagamento' = '20' AND (x->>'valor_pagamento')::numeric = 150.00)
     OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_json->'payload'->'formas_pagamento') x
                    WHERE x->>'descricao_pagamento' = 'A receber' AND (x->>'valor_pagamento')::numeric = 35.00) THEN
    RAISE EXCEPTION 'FALHOU 3c: pagamentos errados %', v_json->'payload'->'formas_pagamento';
  END IF;

  -- 4. NF-e para pessoa física do RJ: endereço completo, não contribuinte
  v_json := public.nfe_previa(v_venda, 'nfe');
  IF jsonb_array_length(v_json->'erros') <> 0 OR v_json->'payload'->>'uf_destinatario' <> 'RJ'
     OR (v_json->'payload'->>'indicador_inscricao_estadual_destinatario')::int <> 9
     OR (v_json->'payload'->>'tipo_documento')::int <> 1 OR v_json->'payload'->>'municipio_destinatario' <> 'Niterói' THEN
    RAISE EXCEPTION 'FALHOU 4: NF-e errada %', v_json;
  END IF;

  -- 5. Outro estado e produto sem NCM bloqueiam
  v_venda2 := public.venda_concluir(jsonb_build_object('customer_id', v_pj,
    'items', jsonb_build_array(
      jsonb_build_object('catalog_item_id', v_prod, 'kind', 'produto', 'name', 'ZZ Tubo de cobre teste', 'quantity', 1, 'unit_price_cents', 10000),
      jsonb_build_object('catalog_item_id', v_sem_ncm, 'kind', 'produto', 'name', 'ZZ Produto sem NCM', 'quantity', 1, 'unit_price_cents', 5000))));
  v_json := public.nfe_previa(v_venda2, 'nfe');
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_json->'erros') x WHERE x LIKE '%outro estado%')
     OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_json->'erros') x WHERE x LIKE '%Falta o NCM%') THEN
    RAISE EXCEPTION 'FALHOU 5: aceitou outro estado ou produto sem NCM %', v_json->'erros';
  END IF;
  IF (v_json->'payload'->>'indicador_inscricao_estadual_destinatario')::int <> 1
     OR v_json->'payload'->>'inscricao_estadual_destinatario' <> '123456789110' THEN
    RAISE EXCEPTION 'FALHOU 5b: inscrição estadual da empresa errada %', v_json->'payload';
  END IF;

  -- 6. IBS/CBS nos produtos: sem alíquota não sai; com alíquota vai no item e no total
  UPDATE public.fiscal_config SET ibs_cbs_produtos_a_partir = public.hoje_local() WHERE id;
  v_json := public.nfe_previa(v_venda, 'nfce');
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_json->'erros') x WHERE x LIKE '%faltam as alíquotas%') THEN
    RAISE EXCEPTION 'FALHOU 6: emitiria IBS/CBS sem alíquota %', v_json->'erros';
  END IF;
  UPDATE public.fiscal_config SET cbs_aliquota_produtos = 0.9, ibs_uf_aliquota_produtos = 0.1, ibs_mun_aliquota_produtos = 0 WHERE id;
  v_json := public.nfe_previa(v_venda, 'nfce');
  v_item := v_json->'payload'->'items'->0;
  IF jsonb_array_length(v_json->'erros') <> 0 OR v_item->>'ibs_cbs_situacao_tributaria' <> '000'
     OR (v_item->>'ibs_cbs_base_calculo')::numeric <> 185.00 OR (v_item->>'cbs_valor')::numeric <> 1.67
     OR (v_item->>'ibs_uf_valor')::numeric <> 0.19 OR (v_json->'payload'->>'cbs_valor_total')::numeric <> 1.67 THEN
    RAISE EXCEPTION 'FALHOU 6b: IBS/CBS errados %', v_json->'payload';
  END IF;
  UPDATE public.fiscal_config SET ibs_cbs_produtos_a_partir = NULL WHERE id;

  -- 7. Iniciar: marca emitindo, não deixa repetir nem cancelar a venda
  v_json := public.nfe_iniciar(v_venda, 'nfce');
  v_nota := (v_json->>'nota_id')::uuid;
  v_ref := v_json->>'ref';
  IF v_ref NOT LIKE 'teste-nfce-%' OR v_json->'payload'->>'data_emissao' IS NULL OR v_json->>'modelo' <> 'nfce' THEN
    RAISE EXCEPTION 'FALHOU 7: início errado %', v_json;
  END IF;
  IF (SELECT status || '|' || model FROM public.sale_documents WHERE id = v_nota) <> 'emitindo|nfce' THEN
    RAISE EXCEPTION 'FALHOU 7b: não ficou emitindo.';
  END IF;
  v_ok := FALSE;
  BEGIN PERFORM public.nfe_iniciar(v_venda, 'nfce'); EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 7c: enviou a mesma nota duas vezes.'; END IF;
  v_ok := FALSE;
  BEGIN PERFORM public.venda_cancelar(v_venda, 'teste com nota em processamento'); EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 7d: cancelou venda com nota em processamento.'; END IF;

  -- 8. Quem está logado não grava o resultado da SEFAZ
  v_ok := FALSE;
  BEGIN PERFORM public.nfe_registrar_resultado(v_nota, v_ref, '{"situacao":"autorizado","numero":"1"}');
  EXCEPTION WHEN insufficient_privilege THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 8: usuário marcou a nota como autorizada.'; END IF;

  -- 9. Recusa e nova tentativa (referência nova); resposta antiga é ignorada
  RESET ROLE;
  PERFORM public.nfe_registrar_resultado(v_nota, v_ref, '{"situacao":"erro","mensagem":"778: NCM inexistente (teste)"}');
  IF (SELECT status || '|' || error_message FROM public.sale_documents WHERE id = v_nota) <> 'erro|778: NCM inexistente (teste)' THEN
    RAISE EXCEPTION 'FALHOU 9: recusa não gravada.';
  END IF;
  SET LOCAL ROLE authenticated;
  v_json := public.nfe_iniciar(v_venda, 'nfe');
  IF v_json->>'ref' = v_ref OR v_json->>'ref' NOT LIKE 'teste-nfe-%' OR v_json->'payload'->>'data_entrada_saida' IS NULL THEN
    RAISE EXCEPTION 'FALHOU 9b: nova tentativa errada %', v_json;
  END IF;
  RESET ROLE;
  IF NOT (public.nfe_registrar_resultado(v_nota, v_ref, '{"situacao":"autorizado","numero":"1"}') ? 'ignorado') THEN
    RAISE EXCEPTION 'FALHOU 9c: aceitou resposta de tentativa antiga.';
  END IF;
  v_ref := v_json->>'ref';

  -- 10. Autorizada (link sem https não é gravado)
  PERFORM public.nfe_registrar_resultado(v_nota, v_ref, jsonb_build_object('situacao', 'autorizado', 'numero', '15', 'serie', '2',
    'chave', '33261212345678000195550020000000151000000150', 'url_pdf', 'https://exemplo.invalid/danfe.pdf',
    'url_xml', 'http://inseguro.invalid/x.xml', 'ator_nome', 'Teste'));
  SELECT status || '|' || model || '|' || number || '|' || series || '|' || coalesce(pdf_url, '-') || '|' || coalesce(xml_url, '-')
    INTO v_txt FROM public.sale_documents WHERE id = v_nota;
  IF v_txt <> 'emitida|nfe|15|2|https://exemplo.invalid/danfe.pdf|-' THEN
    RAISE EXCEPTION 'FALHOU 10: autorização gravada errada %', v_txt;
  END IF;

  -- 11. Consulta e cancelamento devolvem o modelo; cancelada pela SEFAZ
  SET LOCAL ROLE authenticated;
  IF public.nfse_consulta_dados(v_nota)->>'modelo' <> 'nfe' THEN RAISE EXCEPTION 'FALHOU 11: consulta sem o modelo.'; END IF;
  v_json := public.nfse_cancelamento_iniciar(v_nota, 'Nota emitida com valor errado, teste');
  IF v_json->>'modelo' <> 'nfe' OR v_json->>'ref' <> v_ref THEN RAISE EXCEPTION 'FALHOU 11b: cancelamento errado %', v_json; END IF;
  v_ok := FALSE;
  BEGIN PERFORM public.venda_cancelar_nota(v_nota, 'teste'); EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 11c: marcou como cancelada sem cancelar na SEFAZ.'; END IF;
  RESET ROLE;
  PERFORM public.nfe_registrar_resultado(v_nota, v_ref, '{"situacao":"cancelado","motivo":"Nota emitida com valor errado, teste"}');
  IF (SELECT status FROM public.sale_documents WHERE id = v_nota) <> 'cancelada' THEN RAISE EXCEPTION 'FALHOU 11d: não cancelou.'; END IF;

  -- 12. Técnico não vê a prévia
  IF v_tecnico IS NOT NULL THEN
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_tecnico, 'role', 'authenticated')::text, TRUE);
    PERFORM set_config('request.jwt.claim.sub', v_tecnico::text, TRUE);
    SET LOCAL ROLE authenticated;
    v_ok := FALSE;
    BEGIN PERFORM public.nfe_previa(v_venda, 'nfce'); EXCEPTION WHEN insufficient_privilege THEN v_ok := TRUE; END;
    IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 12: técnico viu a prévia da nota.'; END IF;
    RESET ROLE;
  END IF;

  -- 13. Permissões que não podem existir
  RESET ROLE;
  IF has_function_privilege('anon', 'public.nfe_previa(uuid, text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.nfe_montar(uuid, text)', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.nfe_registrar_resultado(uuid, text, jsonb)', 'EXECUTE')
     OR NOT has_function_privilege('service_role', 'public.nfe_registrar_resultado(uuid, text, jsonb)', 'EXECUTE')
     OR has_sequence_privilege('authenticated', 'public.fiscal_ref_seq', 'USAGE') THEN
    RAISE EXCEPTION 'FALHOU 13: permissão errada.';
  END IF;

  PERFORM setval('public.sale_number_seq', v_seq, v_seq_chamado);
  RAISE EXCEPTION 'TUDO CERTO (o erro é de propósito: desfaz os testes).';
END $verificacao$;
