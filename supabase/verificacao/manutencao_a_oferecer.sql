-- =====================================================================
-- Verificação de 20261221100000_manutencao_a_oferecer.sql. Colar no SQL Editor DEPOIS da migration.
-- Termina SEMPRE em erro, para desfazer tudo: "TUDO CERTO" = passou; "FALHOU ..." = me mande o texto.
-- =====================================================================
DO $verificacao$
DECLARE
  v_admin UUID := (SELECT id FROM public.profiles WHERE role = 'admin' AND active ORDER BY created_at LIMIT 1);
  v_hoje DATE := (NOW() AT TIME ZONE 'America/Sao_Paulo')::DATE;
  v_tipo_manut UUID;
  v_tipo_inst UUID;
  v_a UUID; v_b UUID; v_c UUID; v_d UUID; v_e UUID; v_f UUID;
  v_n INT;
  r RECORD;
BEGIN
  IF v_admin IS NULL THEN RAISE EXCEPTION 'FALHOU 0: nenhum admin ativo.'; END IF;
  IF to_regclass('public.maintenance_offers') IS NULL THEN RAISE EXCEPTION 'FALHOU 0: a tabela maintenance_offers não existe.'; END IF;

  -- 1. Reconhecimento pelo nome
  IF public.papel_servico_manutencao('Manutenção de Split') IS DISTINCT FROM 'manutencao'
     OR public.papel_servico_manutencao('Devolução ACJ / Manutenção') IS DISTINCT FROM 'manutencao'
     OR public.papel_servico_manutencao('MANUTENÇÃO SPLIT HIWALL 9 A 12 BTU''S') IS DISTINCT FROM 'manutencao'
     OR public.papel_servico_manutencao('Instalação de Split') IS DISTINCT FROM 'instalacao'
     OR public.papel_servico_manutencao('M.O INSTAL AR COND SPLIT 9.000 BTUS') IS DISTINCT FROM 'instalacao'
     OR public.papel_servico_manutencao('Instalação Placa') IS NOT NULL
     OR public.papel_servico_manutencao('Orçamento de Instalação') IS NOT NULL
     OR public.papel_servico_manutencao('Desinstalação') IS NOT NULL
     OR public.papel_servico_manutencao('Limpeza de Sistema') IS NOT NULL
     OR public.papel_servico_manutencao('Manutenção Corretiva') IS NOT NULL
     OR public.papel_servico_manutencao('Higienização') IS DISTINCT FROM 'manutencao'
     OR public.papel_servico_manutencao('Manutenção Preventiva') IS DISTINCT FROM 'manutencao'
     OR public.papel_servico_manutencao('Visita Técnica') IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 1: o reconhecimento de instalação/manutenção pelo nome não bate.';
  END IF;

  -- Tipos de teste (não dependem dos tipos cadastrados)
  INSERT INTO public.service_types (name, maintenance_role) VALUES ('ZZ Verif Manutenção', 'manutencao') RETURNING id INTO v_tipo_manut;
  INSERT INTO public.service_types (name, maintenance_role) VALUES ('ZZ Verif Instalação', 'instalacao') RETURNING id INTO v_tipo_inst;

  INSERT INTO public.customers (name) VALUES ('ZZ Verif A manutenção antiga') RETURNING id INTO v_a;
  INSERT INTO public.customers (name) VALUES ('ZZ Verif B instalação antiga') RETURNING id INTO v_b;
  INSERT INTO public.customers (name) VALUES ('ZZ Verif C manutenção recente') RETURNING id INTO v_c;
  INSERT INTO public.customers (name) VALUES ('ZZ Verif D com OS em aberto') RETURNING id INTO v_d;
  INSERT INTO public.customers (name, active) VALUES ('ZZ Verif E inativo', FALSE) RETURNING id INTO v_e;
  INSERT INTO public.customers (name) VALUES ('ZZ Verif F só SicWeb') RETURNING id INTO v_f;
  -- O principal (fixo) vai para customers.phone pelo gatilho; o celular fica num contato secundário
  INSERT INTO public.customer_contacts (customer_id, name, phone, is_primary) VALUES (v_f, 'Fixo', '(21) 3333-4444', TRUE);
  INSERT INTO public.customer_contacts (customer_id, name, phone, is_primary) VALUES (v_f, 'Celular', '(21) 99876-5432', FALSE);

  INSERT INTO public.service_orders (customer_id, service_type_id, status, opened_at, completed_at) VALUES
    (v_a, v_tipo_inst,  'concluida', (v_hoje - interval '30 months'), (v_hoje - interval '30 months')),
    (v_a, v_tipo_manut, 'concluida', (v_hoje - interval '14 months'), (v_hoje - interval '14 months')),
    (v_b, v_tipo_inst,  'concluida', (v_hoje - interval '13 months'), (v_hoje - interval '13 months')),
    (v_c, v_tipo_manut, 'concluida', (v_hoje - interval '3 months'),  (v_hoje - interval '3 months')),
    (v_d, v_tipo_manut, 'concluida', (v_hoje - interval '20 months'), (v_hoje - interval '20 months')),
    (v_d, v_tipo_manut, 'agendada',  NOW(), NULL),
    (v_e, v_tipo_manut, 'concluida', (v_hoje - interval '20 months'), (v_hoje - interval '20 months'));

  INSERT INTO public.sicweb_vendas (controle, customer_id, data) VALUES (-990001, v_f, (v_hoje - interval '20 months')::DATE);
  INSERT INTO public.sicweb_venda_itens (controle, venda_controle, produto_nome, quantidade) VALUES
    (-990001, -990001, 'MANUTENÇÃO SPLIT HIWALL 9 A 12 BTU''S', 3),
    (-990002, -990001, 'SUPORTE SPLIT ACEA PLÁSTICO 40CM', 6);

  -- Como admin (o relatório e o registro exigem o escritório)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;

  -- 2. Quem entra e quem fica de fora
  SELECT count(*) INTO v_n FROM public.manutencao_a_oferecer(12) WHERE customer_id IN (v_a, v_b, v_c, v_d, v_e, v_f);
  IF v_n <> 3 THEN RAISE EXCEPTION 'FALHOU 2: vieram % clientes de teste (esperado 3: A, B e F).', v_n; END IF;
  IF EXISTS (SELECT 1 FROM public.manutencao_a_oferecer(12) WHERE customer_id IN (v_c, v_d, v_e)) THEN
    RAISE EXCEPTION 'FALHOU 3: entrou cliente com manutenção recente, com OS em aberto ou inativo.';
  END IF;

  -- 3. Cliente A: última manutenção há 14 meses
  SELECT * INTO r FROM public.manutencao_a_oferecer(12) WHERE customer_id = v_a;
  IF r.motivo <> 'manutencao' OR r.meses <> 14 OR r.ultima_instalacao IS NULL OR r.atendimentos <> 2 THEN
    RAISE EXCEPTION 'FALHOU 4: cliente A veio errado (motivo %, meses %, atendimentos %).', r.motivo, r.meses, r.atendimentos;
  END IF;

  -- 4. Cliente B: instalado há 13 meses, sem manutenção
  SELECT * INTO r FROM public.manutencao_a_oferecer(12) WHERE customer_id = v_b;
  IF r.motivo <> 'instalacao' OR r.meses <> 13 OR r.ultima_manutencao IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 5: cliente B veio errado (motivo %, meses %).', r.motivo, r.meses;
  END IF;

  -- 5. Cliente F: só venda no SicWeb, 3 aparelhos, celular do contato
  SELECT * INTO r FROM public.manutencao_a_oferecer(12) WHERE customer_id = v_f;
  IF r.aparelhos IS DISTINCT FROM 3 OR r.celular IS DISTINCT FROM '(21) 99876-5432' OR r.telefone <> '(21) 3333-4444' THEN
    RAISE EXCEPTION 'FALHOU 6: cliente F veio errado (aparelhos %, celular %).', r.aparelhos, r.celular;
  END IF;

  -- 6. Prazo maior tira quem não chegou nele
  IF EXISTS (SELECT 1 FROM public.manutencao_a_oferecer(18) WHERE customer_id IN (v_a, v_b)) THEN
    RAISE EXCEPTION 'FALHOU 7: com 18 meses ainda vieram os de 13 e 14 meses.';
  END IF;

  -- 7. Registrar contato
  PERFORM public.manutencao_registrar_contato(v_a, 'whatsapp', 'enviado');
  PERFORM public.manutencao_registrar_contato(v_a, 'telefone', 'retornar', v_hoje + 30, 'Pediu para ligar em janeiro');
  SELECT * INTO r FROM public.manutencao_a_oferecer(12) WHERE customer_id = v_a;
  IF r.contatos <> 2 OR r.contato_resultado <> 'retornar' OR r.contato_retorno <> v_hoje + 30
     OR r.contato_obs <> 'Pediu para ligar em janeiro' OR r.contato_por IS NULL THEN
    RAISE EXCEPTION 'FALHOU 8: o último contato não aparece no relatório (%/%).', r.contatos, r.contato_resultado;
  END IF;
  BEGIN
    PERFORM public.manutencao_registrar_contato(v_a, 'telefone', 'retornar');
    RAISE EXCEPTION 'FALHOU 9: aceitou "retornar" sem data.';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'FALHOU%' THEN RAISE; END IF;
  END;
  BEGIN
    PERFORM public.manutencao_registrar_contato(v_a, 'telefone', 'retornar', v_hoje - 1);
    RAISE EXCEPTION 'FALHOU 10: aceitou retorno no passado.';
  EXCEPTION WHEN raise_exception THEN
    IF SQLERRM LIKE 'FALHOU%' THEN RAISE; END IF;
  END;
  BEGIN
    INSERT INTO public.maintenance_offers (customer_id, channel, result) VALUES (v_a, 'outro', 'agendou');
    RAISE EXCEPTION 'FALHOU 11: usuário gravou direto na tabela.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;

  -- 8. Anônimo não lê nem chama
  SET LOCAL ROLE anon;
  BEGIN
    PERFORM 1 FROM public.manutencao_a_oferecer(12) LIMIT 1;
    RAISE EXCEPTION 'FALHOU 12: anon chamou o relatório.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM 1 FROM public.maintenance_offers LIMIT 1;
    RAISE EXCEPTION 'FALHOU 13: anon lê os contatos.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;

  -- 9. unir_clientes leva os contatos
  IF position('maintenance_offers' IN (SELECT pg_get_functiondef(p.oid) FROM pg_proc p
       WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'unir_clientes')) = 0 THEN
    RAISE EXCEPTION 'FALHOU 14: unir_clientes não leva os contatos.';
  END IF;

  RAISE EXCEPTION 'TUDO CERTO (manutenção a oferecer: 14 verificações)';
END;
$verificacao$;
