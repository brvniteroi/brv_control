-- Verificação de 20261220110000_compras_focus_where.sql. Colar no SQL Editor DEPOIS da migration.
-- Termina SEMPRE em erro: "TUDO CERTO" = passou (e o erro desfaz o teste: nada fica gravado).
DO $$
DECLARE
  v_fonte TEXT;
  v_trava BOOLEAN := FALSE;
  v_res JSONB;
BEGIN
  SELECT prosrc INTO v_fonte FROM pg_proc WHERE oid = 'public.compra_focus_registrar(jsonb)'::regprocedure;
  IF v_fonte !~ 'purchase_sync_state\s+SET[^;]*WHERE id;' THEN
    RAISE EXCEPTION 'FALHOU: compra_focus_registrar ainda atualiza purchase_sync_state sem WHERE';
  END IF;

  -- Liga a mesma trava que a API usa (pg_safeupdate), se o servidor permitir, e chama a função como a Edge Function
  BEGIN
    EXECUTE 'LOAD ''safeupdate''';
    v_trava := TRUE;
  EXCEPTION WHEN OTHERS THEN
    v_trava := FALSE;
  END;
  IF v_trava THEN
    BEGIN
      EXECUTE 'UPDATE public.purchase_sync_state SET last_sync_at = last_sync_at';
      RAISE EXCEPTION 'FALHOU: a trava foi carregada, mas não barrou um UPDATE sem WHERE';
    EXCEPTION WHEN OTHERS THEN
      IF SQLERRM LIKE 'FALHOU:%' THEN RAISE; END IF;
    END;
  END IF;

  v_res := public.compra_focus_registrar('{"notas": [], "max_version": 0}'::jsonb);
  IF (v_res->>'novas')::int <> 0 OR v_res->>'ultima_busca_em' IS NULL THEN
    RAISE EXCEPTION 'FALHOU: resposta inesperada de compra_focus_registrar: %', v_res;
  END IF;

  RAISE EXCEPTION 'TUDO CERTO (%)', CASE WHEN v_trava THEN 'testado com a trava pg_safeupdate ligada'
                                          ELSE 'conferido pelo texto da função; a trava não pôde ser ligada aqui' END;
END;
$$;
