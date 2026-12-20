-- =====================================================================
-- Verificação de 20261220120000_compras_ncm_pela_nota.sql. Colar no SQL Editor DEPOIS da migration.
-- Termina SEMPRE em erro, para desfazer tudo: "TUDO CERTO" = passou; "FALHOU ..." = me mande o texto.
-- =====================================================================
DO $verificacao$
DECLARE
  v_admin UUID := (SELECT id FROM public.profiles WHERE role = 'admin' AND active ORDER BY created_at LIMIT 1);
  v_sem UUID; v_com UUID; v_ruim UUID;
  v_nota JSONB;
BEGIN
  IF v_admin IS NULL THEN RAISE EXCEPTION 'FALHOU 0: nenhum admin ativo.'; END IF;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;

  INSERT INTO public.catalog_items (code, name, kind, unit, controls_stock) VALUES ('ZZ-SEM', 'ZZ sem NCM', 'produto', 'UN', FALSE) RETURNING id INTO v_sem;
  INSERT INTO public.catalog_items (code, name, kind, unit, controls_stock, ncm) VALUES ('ZZ-COM', 'ZZ com NCM', 'produto', 'UN', FALSE, '39174090') RETURNING id INTO v_com;
  INSERT INTO public.catalog_items (code, name, kind, unit, controls_stock) VALUES ('ZZ-RUIM', 'ZZ NCM inválido', 'produto', 'UN', FALSE) RETURNING id INTO v_ruim;

  v_nota := public.compra_importar_xml(jsonb_build_object(
    'chave', '33261211222333000181550010000077771000077777', 'modelo', '55', 'numero', '7777', 'serie', '1',
    'emitidaEm', '2026-12-10T10:00:00-03:00',
    'emitente', jsonb_build_object('documento', '11222333000181', 'nome', 'ZZ FORNECEDOR NCM'),
    'itens', jsonb_build_array(
      jsonb_build_object('numero', 1, 'codigo', 'A', 'descricao', 'VALVULA', 'ncm', '8481.80.99', 'unidade', 'UN', 'quantidade', 1,
                         'valorUnitarioCentavos', 1000, 'brutoCentavos', 1000),
      jsonb_build_object('numero', 2, 'codigo', 'B', 'descricao', 'CURVA', 'ncm', '39174000', 'unidade', 'UN', 'quantidade', 1,
                         'valorUnitarioCentavos', 1000, 'brutoCentavos', 1000),
      jsonb_build_object('numero', 3, 'codigo', 'C', 'descricao', 'SEM NCM BOM', 'ncm', '00', 'unidade', 'UN', 'quantidade', 1,
                         'valorUnitarioCentavos', 1000, 'brutoCentavos', 1000)),
    'totais', jsonb_build_object('produtosCentavos', 3000, 'notaCentavos', 3000),
    'duplicatas', '[]'::jsonb));

  -- Antes de lançar, nada muda
  IF (SELECT ncm FROM public.catalog_items WHERE id = v_sem) IS NOT NULL THEN RAISE EXCEPTION 'FALHOU 1: preencheu antes de lançar.'; END IF;

  PERFORM public.compra_dar_entrada(jsonb_build_object('invoice_id', v_nota->>'id', 'entry_date', public.hoje_local(),
    'items', jsonb_build_array(
      jsonb_build_object('item_id', v_nota->'items'->0->>'id', 'action', 'sem_estoque', 'catalog_item_id', v_sem, 'conversion_factor', 1),
      jsonb_build_object('item_id', v_nota->'items'->1->>'id', 'action', 'sem_estoque', 'catalog_item_id', v_com, 'conversion_factor', 1),
      jsonb_build_object('item_id', v_nota->'items'->2->>'id', 'action', 'sem_estoque', 'catalog_item_id', v_ruim, 'conversion_factor', 1)),
    'payables', '[]'::jsonb));

  IF (SELECT ncm FROM public.catalog_items WHERE id = v_sem) IS DISTINCT FROM '84818099' THEN
    RAISE EXCEPTION 'FALHOU 2: NCM vazio não foi preenchido pela nota (%).', (SELECT ncm FROM public.catalog_items WHERE id = v_sem);
  END IF;
  IF (SELECT ncm FROM public.catalog_items WHERE id = v_com) <> '39174090' THEN RAISE EXCEPTION 'FALHOU 3: trocou um NCM já preenchido.'; END IF;
  IF (SELECT ncm FROM public.catalog_items WHERE id = v_ruim) IS NOT NULL THEN RAISE EXCEPTION 'FALHOU 4: gravou NCM inválido.'; END IF;

  RESET ROLE;
  RAISE EXCEPTION 'TUDO CERTO (NCM pela nota de compra: 4 verificações)';
END;
$verificacao$;
