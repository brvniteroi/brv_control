-- =============================================================================
-- Correção (2026-12-20): "Buscar notas novas" falhava com "UPDATE requires a WHERE clause".
-- Pela API (PostgREST) o Supabase carrega o pg_safeupdate, que recusa UPDATE sem WHERE; no SQL Editor
-- ele não vale, por isso a verificação de 20261220100000 passou. A única ocorrência era a atualização da
-- linha única de purchase_sync_state em compra_focus_registrar. Refaz a função igual, com WHERE id.
-- =============================================================================
BEGIN;

-- Focus (NF-e recebidas): grava os resumos que a busca trouxe. Só o servidor (Edge Function, service_role).
-- p = { "notas": [ { chave_nfe, nome_emitente, documento_emitente, valor_total, data_emissao, situacao,
--                    manifestacao_destinatario, nfe_completa, versao } ], "max_version": N }
CREATE OR REPLACE FUNCTION public.compra_focus_registrar(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  r JSONB;
  v_chave TEXT;
  n public.purchase_invoices%ROWTYPE;
  v_novas INTEGER := 0;
  v_atual INTEGER := 0;
  v_manif TEXT;
  v_cancelada BOOLEAN;
  v_agora TIMESTAMPTZ := NOW();
BEGIN
  FOR r IN SELECT * FROM jsonb_array_elements(coalesce(p->'notas', '[]'::jsonb)) LOOP
    v_chave := public.so_digitos(r->>'chave_nfe');
    CONTINUE WHEN v_chave IS NULL OR length(v_chave) <> 44;
    v_manif := CASE r->>'manifestacao_destinatario'
                 WHEN 'ciencia' THEN 'ciencia' WHEN 'confirmacao' THEN 'confirmacao'
                 WHEN 'desconhecimento' THEN 'desconhecimento' WHEN 'nao_realizada' THEN 'nao_realizada'
                 ELSE 'nenhuma' END;
    v_cancelada := r->>'situacao' = 'cancelada';
    SELECT * INTO n FROM public.purchase_invoices WHERE access_key = v_chave FOR UPDATE;
    IF FOUND THEN
      UPDATE public.purchase_invoices SET
        focus_version = greatest(coalesce(focus_version, 0), coalesce((r->>'versao')::bigint, 0)),
        focus_situation = r->>'situacao',
        manifestation = CASE WHEN v_manif = 'nenhuma' THEN manifestation ELSE v_manif END,
        issuer_cancelled_at = CASE WHEN v_cancelada THEN coalesce(issuer_cancelled_at, v_agora) ELSE issuer_cancelled_at END,
        -- Lançada continua lançada (o usuário desfaz a entrada); o motivo avisa
        status = CASE WHEN v_cancelada AND status IN ('pendente', 'ignorada') THEN 'cancelada_emissor' ELSE status END,
        status_reason = CASE WHEN v_cancelada AND status = 'lancada'
                               THEN 'O fornecedor cancelou esta nota na Receita. Confira e, se for o caso, desfaça a entrada.'
                             WHEN v_cancelada THEN coalesce(nullif(r->>'justificativa_cancelamento', ''), 'Cancelada pelo fornecedor na Receita.')
                             ELSE status_reason END
       WHERE id = n.id;
      v_atual := v_atual + 1;
    ELSE
      INSERT INTO public.purchase_invoices (source, status, manifestation, access_key, model, number, series, issued_at,
                                            supplier_id, supplier_name, supplier_document, total_cents, has_items,
                                            focus_version, focus_situation, issuer_cancelled_at, status_reason, created_by_name)
      VALUES ('focus', CASE WHEN v_cancelada THEN 'cancelada_emissor' ELSE 'pendente' END, v_manif, v_chave,
              substr(v_chave, 21, 2), coalesce(nullif(ltrim(substr(v_chave, 26, 9), '0'), ''), '0'),
              coalesce(nullif(ltrim(substr(v_chave, 23, 3), '0'), ''), '0'),
              coalesce(nullif(r->>'data_emissao', '')::timestamptz, v_agora),
              public.compra_fornecedor_pelo_documento(r->>'documento_emitente'),
              coalesce(nullif(btrim(coalesce(r->>'nome_emitente', '')), ''), 'Emitente não informado'),
              public.so_digitos(r->>'documento_emitente'),
              round(coalesce(nullif(r->>'valor_total', '')::numeric, 0) * 100), FALSE,
              nullif(r->>'versao', '')::bigint, r->>'situacao',
              CASE WHEN v_cancelada THEN v_agora END,
              CASE WHEN v_cancelada THEN coalesce(nullif(r->>'justificativa_cancelamento', ''), 'Cancelada pelo fornecedor na Receita.') END,
              'Focus');
      v_novas := v_novas + 1;
    END IF;
  END LOOP;
  UPDATE public.purchase_sync_state
     SET last_version = greatest(last_version, coalesce((p->>'max_version')::bigint, 0)), last_sync_at = v_agora
   WHERE id;
  RETURN jsonb_build_object('novas', v_novas, 'atualizadas', v_atual, 'ultima_busca_em', v_agora,
                            'ultima_versao', (SELECT last_version FROM public.purchase_sync_state));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.compra_focus_registrar(JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.compra_focus_registrar(JSONB) TO service_role;

COMMIT;
