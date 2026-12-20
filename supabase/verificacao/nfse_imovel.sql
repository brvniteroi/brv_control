-- =====================================================================
-- Verificação do indicador do destinatário e do grupo do imóvel na NFS-e (migrations 20261219120000_nfse_imovel.sql e
-- 20261219130000_nfse_imovel_homologacao.sql).
-- Colar no SQL Editor DEPOIS de aplicar a migration e clicar em Run. É UM bloco DO que DÁ ERRO DE PROPÓSITO
-- no fim para desfazer tudo (nada fica no banco):
--   * "TUDO CERTO ..." = passou em todas as verificações (o "erro" é só o desfazer).
--   * "FALHOU ..."     = alguma regra não funcionou (me mande o texto).
-- Não fala com a Focus. A numeração das vendas volta ao que era.
-- =====================================================================
DO $verificacao$
DECLARE
  v_admin UUID := (SELECT id FROM public.profiles WHERE role = 'admin' AND active ORDER BY created_at LIMIT 1);
  v_banco UUID := (SELECT id FROM public.financial_accounts WHERE kind = 'banco' AND active ORDER BY sort_order LIMIT 1);
  v_seq BIGINT; v_seq_chamado BOOLEAN;
  v_cliente UUID; v_inst UUID; v_manut UUID;
  v_venda UUID; v_balcao UUID; v_balcao_manut UUID;
  v_json JSONB;
BEGIN
  IF v_admin IS NULL THEN RAISE EXCEPTION 'FALHOU 0: nenhum admin ativo para o teste.'; END IF;
  IF v_banco IS NULL THEN
    INSERT INTO public.financial_accounts (name, kind) VALUES ('ZZ Banco teste imóvel', 'banco') RETURNING id INTO v_banco;
  END IF;
  SELECT last_value, is_called INTO v_seq, v_seq_chamado FROM public.sale_number_seq;

  INSERT INTO public.customers (person_type, name, document, email, phone)
  VALUES ('PF', 'ZZ Cliente imóvel', '9' || lpad(floor(random() * 1e10)::bigint::text, 10, '0'), 'zz@teste.invalid', '(21) 99999-0000')
  RETURNING id INTO v_cliente;
  INSERT INTO public.customer_addresses (customer_id, zip_code, street, number, complement, district, city, state, is_primary)
  VALUES (v_cliente, '24020-000', 'Rua de Teste', '10', 'Apto 101', 'Centro', 'Niterói', 'RJ', TRUE);
  INSERT INTO public.catalog_items (code, name, kind, unit, sale_price_cents, service_code, nbs_code, operation_indicator)
  VALUES ('ZZIMOV1', 'ZZ Instalação imóvel', 'servico', 'SRV', 50000, '140601', '101063200', '020201') RETURNING id INTO v_inst;
  INSERT INTO public.catalog_items (code, name, kind, unit, sale_price_cents, service_code, nbs_code, operation_indicator)
  VALUES ('ZZIMOV2', 'ZZ Manutenção imóvel', 'servico', 'SRV', 20000, '140101', '101063200', '050102') RETURNING id INTO v_manut;

  UPDATE public.fiscal_config SET nfse_ativa = TRUE, ambiente = 'homologacao', cnpj = '12345678000195',
         ibs_cbs_a_partir = DATE '2099-01-01' WHERE id;
  DELETE FROM public.fiscal_aliquotas_simples WHERE competencia = date_trunc('month', public.hoje_local())::date;
  INSERT INTO public.fiscal_aliquotas_simples (competencia, aliquota)
  VALUES (date_trunc('month', public.hoje_local())::date, 7.97);

  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;

  v_venda := public.venda_concluir(jsonb_build_object('customer_id', v_cliente,
    'items', jsonb_build_array(jsonb_build_object('catalog_item_id', v_inst, 'kind', 'servico', 'name', 'ZZ Instalação imóvel',
                                                  'quantity', 1, 'unit_price_cents', 50000))));
  v_balcao := public.venda_concluir(jsonb_build_object(
    'items', jsonb_build_array(jsonb_build_object('catalog_item_id', v_inst, 'kind', 'servico', 'name', 'ZZ Instalação imóvel',
                                                  'quantity', 1, 'unit_price_cents', 50000)),
    'payments', jsonb_build_array(jsonb_build_object('method', 'pix', 'amount_cents', 50000, 'account_id', v_banco))));
  v_balcao_manut := public.venda_concluir(jsonb_build_object(
    'items', jsonb_build_array(jsonb_build_object('catalog_item_id', v_manut, 'kind', 'servico', 'name', 'ZZ Manutenção imóvel',
                                                  'quantity', 1, 'unit_price_cents', 20000)),
    'payments', jsonb_build_array(jsonb_build_object('method', 'pix', 'amount_cents', 20000, 'account_id', v_banco))));

  -- 1. Sem IBS/CBS: indDest vai mesmo assim; o grupo do imóvel não
  v_json := public.nfse_previa(v_venda);
  IF jsonb_array_length(v_json->'erros') <> 0 THEN RAISE EXCEPTION 'FALHOU 1: prévia com erro %', v_json->'erros'; END IF;
  IF v_json->'payload'->>'indicador_destinatario' IS DISTINCT FROM '0' OR v_json->'payload' ? 'cep_imovel'
     OR v_json->'payload' ? 'unidades_imobiliarias' OR v_json->'payload' ? 'ibs_cbs_situacao_tributaria' THEN
    RAISE EXCEPTION 'FALHOU 1b: sem IBS/CBS o JSON está errado %', v_json->'payload';
  END IF;
  -- venda de balcão sem IBS/CBS não exige o imóvel
  v_json := public.nfse_previa(v_balcao);
  IF jsonb_array_length(v_json->'erros') <> 0 OR v_json->'payload'->>'indicador_destinatario' IS DISTINCT FROM '0' THEN
    RAISE EXCEPTION 'FALHOU 1c: balcão sem IBS/CBS %', v_json;
  END IF;

  -- 2. Com IBS/CBS, instalação (020201) leva o endereço do local como imóvel
  RESET ROLE;
  UPDATE public.fiscal_config SET ibs_cbs_a_partir = date_trunc('month', public.hoje_local())::date WHERE id;
  SET LOCAL ROLE authenticated;
  v_json := public.nfse_previa(v_venda);
  IF jsonb_array_length(v_json->'erros') <> 0 THEN RAISE EXCEPTION 'FALHOU 2: prévia com erro %', v_json->'erros'; END IF;
  IF v_json->'payload'->>'cep_imovel' IS DISTINCT FROM '24020000' OR v_json->'payload'->>'logradouro_imovel' IS DISTINCT FROM 'Rua de Teste'
     OR v_json->'payload'->>'numero_imovel' IS DISTINCT FROM '10' OR v_json->'payload'->>'complemento_imovel' IS DISTINCT FROM 'Apto 101'
     OR v_json->'payload'->>'bairro_imovel' IS DISTINCT FROM 'Centro' OR v_json->'payload'->>'indicador_destinatario' IS DISTINCT FROM '0'
     OR v_json->'payload'->>'codigo_indicador_operacao' IS DISTINCT FROM '020201' THEN
    RAISE EXCEPTION 'FALHOU 2b: grupo do imóvel errado %', v_json->'payload';
  END IF;
  -- formato da homologação (NT 009): município do imóvel e a lista unidades_imobiliarias com o endereço
  IF v_json->'payload'->>'codigo_municipio_imovel' IS DISTINCT FROM (SELECT codigo_municipio FROM public.fiscal_config WHERE id)
     OR jsonb_array_length(v_json->'payload'->'unidades_imobiliarias') <> 1
     OR v_json->'payload'->'unidades_imobiliarias'->0->>'cep' IS DISTINCT FROM '24020000'
     OR v_json->'payload'->'unidades_imobiliarias'->0->>'logradouro' IS DISTINCT FROM 'Rua de Teste'
     OR v_json->'payload'->'unidades_imobiliarias'->0->>'numero' IS DISTINCT FROM '10'
     OR v_json->'payload'->'unidades_imobiliarias'->0->>'complemento' IS DISTINCT FROM 'Apto 101'
     OR v_json->'payload'->'unidades_imobiliarias'->0->>'bairro' IS DISTINCT FROM 'Centro' THEN
    RAISE EXCEPTION 'FALHOU 2c: unidades_imobiliarias errado %', v_json->'payload';
  END IF;

  -- 3. Instalação sem endereço (balcão) é bloqueada, com explicação
  v_json := public.nfse_previa(v_balcao);
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements_text(v_json->'erros') x WHERE x LIKE 'Serviço ligado ao imóvel%') THEN
    RAISE EXCEPTION 'FALHOU 3: instalação sem endereço passou %', v_json->'erros';
  END IF;

  -- 4. Manutenção (050102) não é serviço ligado ao imóvel: sai sem o grupo, mesmo sem endereço
  v_json := public.nfse_previa(v_balcao_manut);
  IF jsonb_array_length(v_json->'erros') <> 0 OR v_json->'payload' ? 'cep_imovel' OR v_json->'payload' ? 'unidades_imobiliarias'
     OR v_json->'payload'->>'codigo_indicador_operacao' IS DISTINCT FROM '050102' THEN
    RAISE EXCEPTION 'FALHOU 4: manutenção errada %', v_json;
  END IF;

  -- 5. Permissões da função refeita
  RESET ROLE;
  IF has_function_privilege('authenticated', 'public.nfse_montar(uuid)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.nfse_montar(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU 5: nfse_montar ficou executável por usuários.';
  END IF;

  PERFORM setval('public.sale_number_seq', v_seq, v_seq_chamado);
  RAISE EXCEPTION 'TUDO CERTO (o erro é de propósito: desfaz os testes).';
END $verificacao$;
