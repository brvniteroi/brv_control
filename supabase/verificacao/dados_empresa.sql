-- =====================================================================
-- Verificação dos dados da empresa (migration 20261203120000_dados_empresa.sql).
-- Colar no SQL Editor DEPOIS de aplicar a migration e clicar em Run. É UM bloco DO que DÁ ERRO DE PROPÓSITO
-- no fim para desfazer tudo:
--   * "TUDO CERTO ..." = passou (o "erro" é só o desfazer).
--   * "FALHOU ..."     = me mande o texto.
-- Usa um administrador ativo e um técnico ativo; nada fica gravado.
-- =====================================================================
DO $verificacao$
DECLARE
  v_admin UUID := (SELECT id FROM public.profiles WHERE active AND role = 'admin' ORDER BY created_at LIMIT 1);
  v_tecnico UUID := (SELECT id FROM public.profiles WHERE active AND role = 'tecnico' ORDER BY created_at LIMIT 1);
  v_pub JSONB;
  v_n INTEGER;
  v_ok BOOLEAN;
  v_log TEXT := '';
BEGIN
  IF v_admin IS NULL OR v_tecnico IS NULL THEN
    RAISE EXCEPTION 'Faltou um administrador ativo e um técnico ativo para o teste.';
  END IF;

  -- 1. Permissões de quem não está logado
  IF has_table_privilege('anon', 'public.empresa_dados', 'SELECT') THEN
    RAISE EXCEPTION 'FALHOU 1: anon consegue ler a tabela empresa_dados';
  END IF;
  IF NOT has_function_privilege('anon', 'public.empresa_publica()', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU 1: anon não consegue chamar empresa_publica()';
  END IF;
  v_log := v_log || '1 ok; ';

  -- Começa sem linha (o teste cria a própria)
  DELETE FROM public.empresa_dados;
  IF public.empresa_publica() IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 2: sem linha, empresa_publica() devia ser NULL';
  END IF;
  v_log := v_log || '2 ok; ';

  -- 3. Técnico não cria
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_tecnico, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_tecnico::text, TRUE);
  EXECUTE 'SET LOCAL ROLE authenticated';
  v_ok := FALSE;
  BEGIN
    INSERT INTO public.empresa_dados (nome_fantasia) VALUES ('Teste técnico');
  EXCEPTION WHEN insufficient_privilege THEN v_ok := TRUE;
  END;
  EXECUTE 'RESET ROLE';
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 3: técnico conseguiu criar os dados da empresa'; END IF;
  v_log := v_log || '3 ok; ';

  -- 4. Admin cria
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.empresa_dados (nome_fantasia, cnpj, cidade, uf, latitude, longitude, logo_url, pix_tipo, pix_chave, pix_titular)
  VALUES ('Empresa Teste', '00.000.000/0001-00', 'Niterói', 'RJ', -22.9, -43.1, 'https://exemplo.com/logo.png',
          'email', 'pix@exemplo.com', 'Empresa Teste Ltda');
  EXECUTE 'RESET ROLE';
  v_log := v_log || '4 ok; ';

  -- 5. Página pública: mostra nome e logo, nunca a chave PIX
  v_pub := public.empresa_publica();
  IF v_pub->>'nome_fantasia' <> 'Empresa Teste' OR v_pub->>'logo_url' <> 'https://exemplo.com/logo.png' THEN
    RAISE EXCEPTION 'FALHOU 5: empresa_publica() não trouxe nome/logo: %', v_pub;
  END IF;
  IF v_pub ? 'pix_chave' OR v_pub ? 'pix_tipo' OR v_pub ? 'pix_titular' OR v_pub ? 'updated_by' THEN
    RAISE EXCEPTION 'FALHOU 5: empresa_publica() expõe PIX ou quem alterou: %', v_pub;
  END IF;
  v_log := v_log || '5 ok; ';

  -- 6. Técnico lê, mas não altera
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_tecnico, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_tecnico::text, TRUE);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_n FROM public.empresa_dados;
  UPDATE public.empresa_dados SET nome_fantasia = 'Invasor' WHERE id;
  EXECUTE 'RESET ROLE';
  IF v_n <> 1 THEN RAISE EXCEPTION 'FALHOU 6: técnico ativo não lê os dados da empresa'; END IF;
  IF (SELECT nome_fantasia FROM public.empresa_dados) <> 'Empresa Teste' THEN
    RAISE EXCEPTION 'FALHOU 6: técnico conseguiu alterar os dados da empresa';
  END IF;
  v_log := v_log || '6 ok; ';

  -- 7. Admin altera; uma linha só; ninguém exclui
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  EXECUTE 'SET LOCAL ROLE authenticated';
  UPDATE public.empresa_dados SET nome_fantasia = 'Empresa Teste 2' WHERE id;
  v_ok := FALSE;
  BEGIN
    INSERT INTO public.empresa_dados (id, nome_fantasia) VALUES (TRUE, 'Segunda linha');
  EXCEPTION WHEN unique_violation THEN v_ok := TRUE;
  END;
  DELETE FROM public.empresa_dados;
  EXECUTE 'RESET ROLE';
  IF (SELECT nome_fantasia FROM public.empresa_dados) IS DISTINCT FROM 'Empresa Teste 2' THEN
    RAISE EXCEPTION 'FALHOU 7: admin não alterou, ou a exclusão passou';
  END IF;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 7: aceitou uma segunda linha'; END IF;
  v_log := v_log || '7 ok; ';

  -- 8. Regras: logo só https, UF com 2 letras, chave PIX exige o tipo
  v_n := 0;
  BEGIN UPDATE public.empresa_dados SET logo_url = 'http://inseguro/logo.png'; EXCEPTION WHEN check_violation THEN v_n := v_n + 1; END;
  BEGIN UPDATE public.empresa_dados SET uf = 'Rio'; EXCEPTION WHEN check_violation THEN v_n := v_n + 1; END;
  BEGIN UPDATE public.empresa_dados SET pix_tipo = NULL; EXCEPTION WHEN check_violation THEN v_n := v_n + 1; END;
  IF v_n <> 3 THEN RAISE EXCEPTION 'FALHOU 8: % de 3 regras barraram', v_n; END IF;
  v_log := v_log || '8 ok';

  RAISE EXCEPTION 'TUDO CERTO (nada foi gravado): %', v_log;
END
$verificacao$;
