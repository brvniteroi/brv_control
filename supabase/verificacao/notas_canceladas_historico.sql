-- =====================================================================
-- Verificação de 20261220130000_notas_canceladas_historico.sql. Colar no SQL Editor DEPOIS da migration.
-- Termina SEMPRE em erro, para desfazer tudo: "TUDO CERTO" = passou; "FALHOU ..." = me mande o texto.
-- =====================================================================
DO $verificacao$
DECLARE
  v_admin UUID := (SELECT id FROM public.profiles WHERE role = 'admin' AND active ORDER BY created_at LIMIT 1);
  v_venda UUID;
  v_prod UUID;
  v_serv UUID;
  v_n INT;
  c public.sale_documents_canceladas%ROWTYPE;
BEGIN
  IF v_admin IS NULL THEN RAISE EXCEPTION 'FALHOU 0: nenhum admin ativo.'; END IF;
  IF to_regclass('public.sale_documents_canceladas') IS NULL THEN RAISE EXCEPTION 'FALHOU 0: a tabela não existe.'; END IF;

  -- Venda de mentira (número próprio: não gasta a numeração VND)
  INSERT INTO public.sales (number, customer_name) VALUES ('ZZ-VERIF-1', 'ZZ VERIFICACAO') RETURNING id INTO v_venda;
  INSERT INTO public.sale_documents (sale_id, "group", model, status, amount_cents, number, series, access_key, xml_url,
                                     cancel_reason, issued_at, cancelled_at, provider, provider_ref, environment)
  VALUES (v_venda, 'produtos', 'nfe', 'cancelada', 12345, '901', '10', '33261200000000000000550100000009011000000001',
          'https://homologacao.focusnfe.com.br/x.xml', 'Teste da verificação', NOW() - interval '1 hour', NOW(), 'focus', 'zz-verif-1', 'homologacao')
  RETURNING id INTO v_prod;
  -- Linha "cancelada" sem número (não é nota)
  INSERT INTO public.sale_documents (sale_id, "group", model, status, amount_cents)
  VALUES (v_venda, 'servicos', 'nfse', 'cancelada', 500) RETURNING id INTO v_serv;

  -- 1. Emitir de novo (como nfe_iniciar faz) guarda a cancelada
  UPDATE public.sale_documents
     SET status = 'emitindo', provider_ref = 'zz-verif-2', number = NULL, series = NULL, access_key = NULL, xml_url = NULL,
         cancel_reason = NULL, issued_at = NULL, cancelled_at = NULL
   WHERE id = v_prod;
  SELECT * INTO c FROM public.sale_documents_canceladas WHERE document_id = v_prod;
  IF NOT FOUND THEN RAISE EXCEPTION 'FALHOU 1: a nota cancelada não foi guardada.'; END IF;
  IF c.number <> '901' OR c.provider_ref <> 'zz-verif-1' OR c.amount_cents <> 12345 OR c.xml_url IS NULL
     OR c.cancel_reason <> 'Teste da verificação' OR c.issued_at IS NULL OR c.cancelled_at IS NULL OR c.sale_id <> v_venda THEN
    RAISE EXCEPTION 'FALHOU 2: a cópia guardada não bate com a nota cancelada.';
  END IF;

  -- 2. Outras mudanças não guardam nada
  UPDATE public.sale_documents SET status = 'erro', error_message = 'x' WHERE id = v_prod;
  UPDATE public.sale_documents SET status = 'emitida', number = '902' WHERE id = v_prod;
  UPDATE public.sale_documents SET status = 'cancelada', cancelled_at = NOW() WHERE id = v_prod;
  UPDATE public.sale_documents SET cancel_reason = 'outro motivo' WHERE id = v_prod;
  SELECT count(*) INTO v_n FROM public.sale_documents_canceladas WHERE sale_id = v_venda;
  IF v_n <> 1 THEN RAISE EXCEPTION 'FALHOU 3: guardou % notas (esperado 1).', v_n; END IF;

  -- 3. Segunda reemissão guarda a segunda cancelada
  UPDATE public.sale_documents SET status = 'emitindo', number = NULL WHERE id = v_prod;
  SELECT count(*) INTO v_n FROM public.sale_documents_canceladas WHERE sale_id = v_venda AND number = '902';
  IF v_n <> 1 THEN RAISE EXCEPTION 'FALHOU 4: a segunda nota cancelada não foi guardada.'; END IF;

  -- 4. Linha cancelada sem número não vira nota guardada
  UPDATE public.sale_documents SET status = 'nao_emitida' WHERE id = v_serv;
  IF EXISTS (SELECT 1 FROM public.sale_documents_canceladas WHERE document_id = v_serv) THEN
    RAISE EXCEPTION 'FALHOU 5: guardou uma linha sem número.';
  END IF;

  -- 5. Admin lê; ninguém grava pela API
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;
  SELECT count(*) INTO v_n FROM public.sale_documents_canceladas WHERE sale_id = v_venda;
  IF v_n <> 2 THEN RAISE EXCEPTION 'FALHOU 6: o admin não lê as notas guardadas (%).', v_n; END IF;
  BEGIN
    INSERT INTO public.sale_documents_canceladas (document_id, sale_id, "group", model, amount_cents)
    VALUES (v_prod, v_venda, 'produtos', 'nfe', 1);
    RAISE EXCEPTION 'FALHOU 7: usuário conseguiu gravar direto na tabela.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;

  SET LOCAL ROLE anon;
  BEGIN
    PERFORM 1 FROM public.sale_documents_canceladas LIMIT 1;
    RAISE EXCEPTION 'FALHOU 8: anon lê a tabela.';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  RESET ROLE;

  RAISE EXCEPTION 'TUDO CERTO (notas canceladas guardadas: 8 verificações)';
END;
$verificacao$;
