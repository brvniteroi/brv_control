-- =====================================================================
-- Verificação de Compras, Estoque e Contas a pagar (migration 20261220100000_compras_estoque.sql).
-- Colar no SQL Editor DEPOIS de aplicar a migration e clicar em Run. É UM bloco DO que DÁ ERRO DE PROPÓSITO
-- no fim para desfazer tudo (nada fica no banco):
--   * "TUDO CERTO ..." = passou em todas as verificações (o "erro" é só o desfazer).
--   * "FALHOU ..."     = alguma regra não funcionou (me mande o texto).
-- A numeração das vendas volta ao que era.
-- =====================================================================
DO $verificacao$
DECLARE
  v_admin UUID := (SELECT id FROM public.profiles WHERE role = 'admin' AND active ORDER BY created_at LIMIT 1);
  v_sem_completo UUID := (SELECT id FROM public.profiles WHERE role = 'escritorio' AND active AND financial_access <> 'completo' LIMIT 1);
  v_seq BIGINT; v_seq_chamado BOOLEAN;
  v_banco UUID; v_caixa UUID; v_cat_compra UUID; v_cat_outra UUID;
  v_forn UUID; v_prod UUID; v_prod_b UUID; v_novo UUID;
  v_nota JSONB; v_nota_id UUID; v_nota2 JSONB; v_it1 UUID; v_it2 UUID;
  v_json JSONB; v_contas JSONB; v_conta UUID; v_mov UUID; v_venda UUID;
  v_saldo NUMERIC; v_n BIGINT; v_ok BOOLEAN; v_txt TEXT;
  v_xml JSONB;
BEGIN
  IF v_admin IS NULL THEN RAISE EXCEPTION 'FALHOU 0: nenhum admin ativo.'; END IF;
  SELECT last_value, is_called INTO v_seq, v_seq_chamado FROM public.sale_number_seq;
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;

  SELECT id INTO v_banco FROM public.financial_accounts WHERE active AND kind = 'banco' ORDER BY sort_order LIMIT 1;
  SELECT id INTO v_caixa FROM public.financial_accounts WHERE active AND kind = 'caixa' ORDER BY sort_order LIMIT 1;
  IF v_banco IS NULL THEN   -- banco recém-instalado, sem contas: uma de teste (desfeita no fim)
    INSERT INTO public.financial_accounts (name, kind) VALUES ('ZZ Banco teste', 'banco') RETURNING id INTO v_banco;
  END IF;
  SELECT id INTO v_cat_compra FROM public.financial_categories WHERE system_key = 'compra_materiais';
  SELECT id INTO v_cat_outra FROM public.financial_categories WHERE active AND kind = 'despesa' AND id <> v_cat_compra LIMIT 1;
  IF v_cat_compra IS NULL THEN RAISE EXCEPTION 'FALHOU 0b: categoria "Compra de materiais" sem a chave compra_materiais.'; END IF;

  -- 1. Fornecedor e produto de teste
  INSERT INTO public.suppliers (name, document) VALUES ('ZZ Fornecedor Teste', '11.222.333/0001-81') RETURNING id INTO v_forn;
  INSERT INTO public.catalog_items (code, name, kind, unit, sale_price_cents, controls_stock)
  VALUES ('ZZ-TUBO', 'ZZ Tubo de cobre teste', 'produto', 'M', 5000, FALSE) RETURNING id INTO v_prod;
  INSERT INTO public.catalog_item_costs (catalog_item_id, cost_price_cents) VALUES (v_prod, 1000);

  -- 2. O saldo não muda direto no catálogo
  v_ok := FALSE;
  BEGIN UPDATE public.catalog_items SET stock_quantity = 7 WHERE id = v_prod; EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 2: mudou o saldo direto no catálogo.'; END IF;
  v_ok := FALSE;
  BEGIN
    INSERT INTO public.catalog_items (code, name, kind, unit, controls_stock, stock_quantity) VALUES ('ZZ-X', 'ZZ X', 'produto', 'UN', TRUE, 3);
  EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 2b: produto novo nasceu com saldo.'; END IF;

  -- 3. Importa uma nota "do XML" (2 itens; o custo do item é recalculado no banco)
  v_xml := jsonb_build_object(
    'chave', '33261211222333000181550010000012341000012345', 'modelo', '55', 'numero', '1234', 'serie', '1',
    'emitidaEm', '2026-12-10T10:00:00-03:00',
    'emitente', jsonb_build_object('documento', '11222333000181', 'nome', 'ZZ FORNECEDOR TESTE LTDA', 'telefone', '2122223333'),
    'itens', jsonb_build_array(
      jsonb_build_object('numero', 1, 'codigo', 'TB-14', 'descricao', 'TUBO COBRE 1/4 ROLO 15M', 'unidade', 'RL', 'quantidade', 2,
                         'valorUnitarioCentavos', 45000, 'brutoCentavos', 90000, 'freteCentavos', 2000, 'ipiCentavos', 1000,
                         'custoTotalCentavos', 1),
      jsonb_build_object('numero', 2, 'codigo', 'FT-01', 'codigoBarras', '7890000000019', 'descricao', 'FITA PVC', 'unidade', 'UN',
                         'quantidade', 10, 'valorUnitarioCentavos', 500, 'brutoCentavos', 5000, 'descontoCentavos', 500)),
    'totais', jsonb_build_object('produtosCentavos', 95000, 'freteCentavos', 2000, 'ipiCentavos', 1000, 'descontoCentavos', 500,
                                 'notaCentavos', 97500),
    'duplicatas', jsonb_build_array(jsonb_build_object('numero', '001', 'vencimento', '2027-01-10', 'valorCentavos', 48750),
                                    jsonb_build_object('numero', '002', 'vencimento', '2027-02-10', 'valorCentavos', 48750)),
    'avisos', jsonb_build_array('aviso de teste'));
  v_nota := public.compra_importar_xml(v_xml);
  v_nota_id := (v_nota->>'id')::uuid;
  IF NOT (v_nota->>'has_items')::boolean OR jsonb_array_length(v_nota->'items') <> 2 OR v_nota->>'status' <> 'pendente'
     OR (v_nota->>'supplier_id')::uuid IS DISTINCT FROM v_forn THEN
    RAISE EXCEPTION 'FALHOU 3: nota importada errada: %', v_nota;
  END IF;
  IF (v_nota->'items'->0->>'total_cost_cents')::bigint <> 93000 OR (v_nota->'items'->1->>'total_cost_cents')::bigint <> 4500 THEN
    RAISE EXCEPTION 'FALHOU 3b: custo dos itens % e %', v_nota->'items'->0->>'total_cost_cents', v_nota->'items'->1->>'total_cost_cents';
  END IF;
  IF jsonb_array_length(v_nota->'installments') <> 2 THEN RAISE EXCEPTION 'FALHOU 3c: duplicatas.'; END IF;
  v_it1 := (v_nota->'items'->0->>'id')::uuid;
  v_it2 := (v_nota->'items'->1->>'id')::uuid;
  v_ok := FALSE;
  BEGIN PERFORM public.compra_importar_xml(v_xml); EXCEPTION WHEN unique_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 3d: importou a mesma nota duas vezes.'; END IF;
  IF NOT ('33261211222333000181550010000012341000012345' = ANY (public.compras_chaves_existentes(ARRAY['33261211222333000181550010000012341000012345']))) THEN
    RAISE EXCEPTION 'FALHOU 3e: a chave importada não aparece como existente.';
  END IF;

  -- 4. Entrada: item 1 no produto de teste (1 rolo = 15 m), item 2 vira produto novo; 2 parcelas
  v_ok := FALSE;
  BEGIN
    PERFORM public.compra_dar_entrada(jsonb_build_object('invoice_id', v_nota_id, 'entry_date', public.hoje_local(),
      'items', jsonb_build_array(jsonb_build_object('item_id', v_it1, 'action', 'estoque', 'catalog_item_id', v_prod, 'conversion_factor', 15))));
  EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 4: deu entrada sem decidir todos os itens.'; END IF;

  v_nota := public.compra_dar_entrada(jsonb_build_object(
    'invoice_id', v_nota_id, 'supplier_id', NULL, 'entry_date', public.hoje_local(), 'category_id', NULL, 'confirm_operation', FALSE,
    'items', jsonb_build_array(
      jsonb_build_object('item_id', v_it1, 'action', 'estoque', 'catalog_item_id', v_prod, 'conversion_factor', 15,
                         'update_cost', TRUE, 'new_sale_price_cents', 5500),
      jsonb_build_object('item_id', v_it2, 'action', 'estoque', 'catalog_item_id', NULL, 'conversion_factor', 1, 'update_cost', TRUE,
                         'new_sale_price_cents', NULL,
                         'new_catalog_item', jsonb_build_object('code', 'ZZ-FITA', 'name', 'ZZ Fita PVC teste', 'unit', 'UN',
                                                                'ncm', '3919.10.00', 'barcode', '7890000000019',
                                                                'sale_price_cents', 900, 'controls_stock', TRUE))),
    'payables', jsonb_build_array(jsonb_build_object('due_date', '2027-01-10', 'amount_cents', 48750),
                                  jsonb_build_object('due_date', '2027-02-10', 'amount_cents', 48750))));
  IF v_nota->>'status' <> 'lancada' OR (v_nota->>'payables_count')::int <> 2 OR (v_nota->>'payables_open_count')::int <> 2 THEN
    RAISE EXCEPTION 'FALHOU 4b: entrada %', v_nota;
  END IF;
  SELECT stock_quantity INTO v_saldo FROM public.catalog_items WHERE id = v_prod;
  IF v_saldo <> 30 THEN RAISE EXCEPTION 'FALHOU 4c: saldo do tubo % (esperado 30 m)', v_saldo; END IF;
  -- Custo por metro = 93000 / 30 = 3100; o produto não tinha saldo, então o médio é o da compra
  IF (SELECT average_cost_cents FROM public.catalog_item_costs WHERE catalog_item_id = v_prod) <> 3100
     OR (SELECT last_purchase_cost_cents FROM public.catalog_item_costs WHERE catalog_item_id = v_prod) <> 3100 THEN
    RAISE EXCEPTION 'FALHOU 4d: custo do tubo.';
  END IF;
  IF (SELECT sale_price_cents FROM public.catalog_items WHERE id = v_prod) <> 5500 THEN RAISE EXCEPTION 'FALHOU 4e: preço não reajustou.'; END IF;
  SELECT id INTO v_novo FROM public.catalog_items WHERE code = 'ZZ-FITA';
  IF v_novo IS NULL OR (SELECT stock_quantity FROM public.catalog_items WHERE id = v_novo) <> 10
     OR (SELECT ncm FROM public.catalog_items WHERE id = v_novo) <> '39191000' THEN
    RAISE EXCEPTION 'FALHOU 4f: produto novo.';
  END IF;
  IF (SELECT conversion_factor FROM public.supplier_item_links WHERE supplier_id = v_forn AND supplier_code = 'TB-14') <> 15 THEN
    RAISE EXCEPTION 'FALHOU 4g: de-para não lembrado.';
  END IF;
  IF (SELECT count(*) FROM public.stock_movements WHERE purchase_invoice_id = v_nota_id AND kind = 'entrada_nota') <> 2 THEN
    RAISE EXCEPTION 'FALHOU 4h: movimentações da entrada.';
  END IF;

  -- 5. Outra nota do mesmo fornecedor: o item vem sugerido (lembrado, fator 15); custo médio pondera
  v_nota2 := public.compra_importar_xml(jsonb_set(jsonb_set(jsonb_set(v_xml, '{chave}', '"33261211222333000181550010000012351000012346"'),
                                                            '{numero}', '"1235"'),
               '{itens}', jsonb_build_array(jsonb_build_object('numero', 1, 'codigo', 'TB-14', 'descricao', 'TUBO COBRE 1/4 ROLO 15M',
                                                               'unidade', 'RL', 'quantidade', 1, 'valorUnitarioCentavos', 60000,
                                                               'brutoCentavos', 60000))));
  IF v_nota2->'items'->0->>'link_source' <> 'lembrado' OR (v_nota2->'items'->0->>'catalog_item_id')::uuid IS DISTINCT FROM v_prod
     OR (v_nota2->'items'->0->>'conversion_factor')::numeric <> 15 THEN
    RAISE EXCEPTION 'FALHOU 5: sugestão %', v_nota2->'items'->0;
  END IF;
  PERFORM public.compra_dar_entrada(jsonb_build_object('invoice_id', v_nota2->>'id', 'supplier_id', v_forn, 'entry_date', public.hoje_local(),
    'items', jsonb_build_array(jsonb_build_object('item_id', v_nota2->'items'->0->>'id', 'action', 'estoque', 'catalog_item_id', v_prod,
                                                  'conversion_factor', 15, 'update_cost', TRUE, 'new_sale_price_cents', NULL)),
    'payables', '[]'::jsonb));
  -- (30 x 3100 + 15 x 4000) / 45 = 3400
  IF (SELECT average_cost_cents FROM public.catalog_item_costs WHERE catalog_item_id = v_prod) <> 3400
     OR (SELECT last_purchase_cost_cents FROM public.catalog_item_costs WHERE catalog_item_id = v_prod) <> 4000 THEN
    RAISE EXCEPTION 'FALHOU 5b: custo médio %', (SELECT average_cost_cents FROM public.catalog_item_costs WHERE catalog_item_id = v_prod);
  END IF;

  -- 6. Venda baixa o estoque; cancelar devolve; saldo pode ficar negativo
  v_venda := public.venda_concluir(jsonb_build_object(
    'items', jsonb_build_array(jsonb_build_object('catalog_item_id', v_prod, 'kind', 'produto', 'code', 'ZZ-TUBO', 'name', 'ZZ Tubo',
                                                  'unit', 'M', 'quantity', 50, 'unit_price_cents', 100)),
    'payments', jsonb_build_array(jsonb_build_object('method', 'pix', 'amount_cents', 5000, 'account_id', v_banco))));
  SELECT stock_quantity INTO v_saldo FROM public.catalog_items WHERE id = v_prod;
  IF v_saldo <> -5 THEN RAISE EXCEPTION 'FALHOU 6: saldo depois da venda % (esperado -5)', v_saldo; END IF;
  IF (SELECT unit_cost_cents FROM public.stock_movements WHERE sale_id = v_venda AND kind = 'saida_venda') <> 3400 THEN
    RAISE EXCEPTION 'FALHOU 6b: custo na saída da venda.';
  END IF;
  PERFORM public.venda_cancelar(v_venda, 'teste de estoque');
  SELECT stock_quantity INTO v_saldo FROM public.catalog_items WHERE id = v_prod;
  IF v_saldo <> 45 THEN RAISE EXCEPTION 'FALHOU 6c: saldo depois de cancelar % (esperado 45)', v_saldo; END IF;

  -- 7. Ajuste e contagem
  v_json := public.estoque_ajustar(jsonb_build_object('catalog_item_id', v_prod, 'quantity_delta', -2.5, 'reason', 'quebra teste'));
  IF (v_json->>'balance_after')::numeric <> 42.5 THEN RAISE EXCEPTION 'FALHOU 7: ajuste %', v_json; END IF;
  INSERT INTO public.catalog_items (code, name, kind, unit, controls_stock) VALUES ('ZZ-B', 'ZZ Produto B', 'produto', 'UN', FALSE)
  RETURNING id INTO v_prod_b;
  v_ok := FALSE;
  BEGIN PERFORM public.estoque_ajustar(jsonb_build_object('catalog_item_id', v_prod_b, 'quantity_delta', 1, 'reason', 'x'));
  EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 7b: ajustou produto que não controla estoque.'; END IF;
  v_json := public.estoque_aplicar_contagem(jsonb_build_object('reason', 'Contagem teste', 'lines', jsonb_build_array(
    jsonb_build_object('catalog_item_id', v_prod_b, 'counted_quantity', 5),
    jsonb_build_object('catalog_item_id', v_prod, 'counted_quantity', 42.5))));
  IF (v_json->>'atualizados')::int <> 1 OR (SELECT stock_quantity FROM public.catalog_items WHERE id = v_prod_b) <> 5
     OR NOT (SELECT controls_stock FROM public.catalog_items WHERE id = v_prod_b) THEN
    RAISE EXCEPTION 'FALHOU 7c: contagem %', v_json;
  END IF;
  v_ok := FALSE;
  BEGIN UPDATE public.catalog_items SET controls_stock = FALSE WHERE id = v_prod_b; EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 7d: deixou de controlar estoque com saldo.'; END IF;
  -- Sem login (RLS fora do caminho), o gatilho é que barra
  RESET ROLE;
  v_ok := FALSE;
  BEGIN UPDATE public.stock_movements SET quantity = 1 WHERE catalog_item_id = v_prod_b; EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  SET LOCAL ROLE authenticated;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 7e: movimentação de estoque alterada.'; END IF;
  v_json := public.estoque_listar(jsonb_build_object('busca', 'zz tubo'));
  IF (v_json->>'total')::int <> 1 OR (v_json->'itens'->0->>'average_cost_cents')::bigint <> 3400 THEN
    RAISE EXCEPTION 'FALHOU 7f: lista do estoque %', v_json;
  END IF;
  -- Entrada da nota 1, entrada da nota 2, saída da venda, estorno da venda e ajuste (a contagem igual não grava)
  IF (public.estoque_movimentacoes(jsonb_build_object('catalog_item_id', v_prod))->>'total')::int <> 5 THEN
    RAISE EXCEPTION 'FALHOU 7g: movimentações do tubo %', public.estoque_movimentacoes(jsonb_build_object('catalog_item_id', v_prod))->>'total';
  END IF;

  -- 8. Pagar uma parcela da nota: saída no extrato; desfazer a entrada fica bloqueado até estornar
  SELECT id INTO v_conta FROM public.payables WHERE purchase_invoice_id = v_nota_id ORDER BY due_date LIMIT 1;
  v_ok := FALSE;
  BEGIN PERFORM public.conta_pagar_pagar(jsonb_build_object('id', v_conta, 'account_id', v_banco, 'method', 'dinheiro'));
  EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 8: pagou em dinheiro pelo banco.'; END IF;
  v_ok := FALSE;
  BEGIN PERFORM public.conta_pagar_pagar(jsonb_build_object('id', v_conta, 'account_id', v_banco, 'method', 'pix', 'paid_date', public.hoje_local() + 1));
  EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 8b: pagou com data futura.'; END IF;
  v_json := public.conta_pagar_pagar(jsonb_build_object('id', v_conta, 'account_id', v_banco, 'method', 'pix',
                                                        'interest_cents', 250, 'discount_cents', 0));
  v_mov := (v_json->>'movement_id')::uuid;
  IF v_json->>'status' <> 'paga' OR (v_json->>'paid_amount_cents')::bigint <> 49000 THEN RAISE EXCEPTION 'FALHOU 8c: pagamento %', v_json; END IF;
  IF (SELECT origin_type || '/' || direction || '/' || amount_cents FROM public.financial_movements WHERE id = v_mov) <> 'conta_pagar/saida/49000' THEN
    RAISE EXCEPTION 'FALHOU 8d: movimento do pagamento.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(public.movimentos_listar(jsonb_build_object('origem', 'conta_pagar'))->'itens') x
                  WHERE (x->>'id')::uuid = v_mov AND x->>'origin_label' = 'NF 1234 1/2') THEN
    RAISE EXCEPTION 'FALHOU 8e: extrato sem a origem da conta.';
  END IF;
  v_json := public.relatorio_despesas(public.hoje_local());
  IF (v_json->>'total_pago_cents')::bigint < 49000
     OR NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_json->'itens') x WHERE (x->>'movement_id')::uuid = v_mov) THEN
    RAISE EXCEPTION 'FALHOU 8f: relatório de despesas sem o pagamento.';
  END IF;
  v_ok := FALSE;
  BEGIN PERFORM public.compra_desfazer_entrada(v_nota_id, 'teste'); EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 8g: desfez entrada com parcela paga.'; END IF;
  v_json := public.conta_pagar_estornar(v_conta, 'teste');
  IF v_json->>'status' <> 'aberta' OR NOT EXISTS (SELECT 1 FROM public.financial_movements WHERE reverses_movement_id = v_mov) THEN
    RAISE EXCEPTION 'FALHOU 8h: estorno do pagamento.';
  END IF;
  IF EXISTS (SELECT 1 FROM jsonb_array_elements(public.relatorio_despesas(public.hoje_local())->'itens') x WHERE (x->>'movement_id')::uuid = v_mov) THEN
    RAISE EXCEPTION 'FALHOU 8i: pagamento estornado continua no relatório.';
  END IF;

  -- 9. Desfazer a entrada: devolve o estoque e cancela as parcelas em aberto
  v_nota := public.compra_desfazer_entrada(v_nota_id, 'teste');
  IF v_nota->>'status' <> 'pendente' OR (v_nota->>'payables_open_count')::int <> 0 THEN RAISE EXCEPTION 'FALHOU 9: %', v_nota; END IF;
  IF (SELECT stock_quantity FROM public.catalog_items WHERE id = v_prod) <> 12.5
     OR (SELECT stock_quantity FROM public.catalog_items WHERE id = v_novo) <> 0 THEN
    RAISE EXCEPTION 'FALHOU 9b: estoque depois de desfazer (tubo %).', (SELECT stock_quantity FROM public.catalog_items WHERE id = v_prod);
  END IF;
  v_nota := public.compra_ignorar(v_nota_id, 'teste');
  IF v_nota->>'status' <> 'ignorada' THEN RAISE EXCEPTION 'FALHOU 9c: ignorar.'; END IF;
  IF public.compra_voltar_pendente(v_nota_id)->>'status' <> 'pendente' THEN RAISE EXCEPTION 'FALHOU 9d: voltar para pendente.'; END IF;

  -- 10. Contas manuais: parcelada (centavos na primeira) e repetida (31/01 -> 28/02)
  v_contas := public.conta_pagar_criar(jsonb_build_object('description', 'ZZ Parcelada', 'category_id', v_cat_outra, 'amount_cents', 100000,
                                                          'first_due_date', '2027-01-31', 'installments', 3, 'repeat_months', 1));
  IF jsonb_array_length(v_contas) <> 3 OR (v_contas->0->>'amount_cents')::bigint <> 33334 OR (v_contas->2->>'amount_cents')::bigint <> 33333
     OR v_contas->1->>'due_date' <> '2027-02-28' OR v_contas->1->>'installment_label' <> '2/3' THEN
    RAISE EXCEPTION 'FALHOU 10: parcelas %', v_contas;
  END IF;
  v_contas := public.conta_pagar_criar(jsonb_build_object('description', 'ZZ Aluguel', 'category_id', v_cat_outra, 'amount_cents', 250000,
                                                          'first_due_date', '2027-01-31', 'installments', 1, 'repeat_months', 4));
  IF jsonb_array_length(v_contas) <> 4 OR (v_contas->3->>'amount_cents')::bigint <> 250000 OR v_contas->3->>'due_date' <> '2027-04-30' THEN
    RAISE EXCEPTION 'FALHOU 10b: repetição %', v_contas;
  END IF;
  v_ok := FALSE;
  BEGIN PERFORM public.conta_pagar_criar(jsonb_build_object('description', 'x', 'category_id', v_cat_outra, 'amount_cents', 100,
                                                            'first_due_date', '2027-01-01', 'installments', 2, 'repeat_months', 2));
  EXCEPTION WHEN check_violation THEN v_ok := TRUE; END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 10c: aceitou parcelada e repetida juntas.'; END IF;
  PERFORM public.conta_pagar_cancelar((v_contas->1->>'id')::uuid, 'teste', 'proximas');
  IF (SELECT count(*) FROM public.payables WHERE recurrence_group_id = (v_contas->0->>'recurrence_group_id')::uuid AND status = 'cancelada') <> 3 THEN
    RAISE EXCEPTION 'FALHOU 10d: cancelar esta e as próximas.';
  END IF;
  v_json := public.conta_pagar_editar(jsonb_build_object('id', v_contas->0->>'id', 'description', 'ZZ Aluguel jan', 'category_id', v_cat_outra,
                                                         'due_date', '2027-02-05', 'amount_cents', 260000));
  IF (v_json->>'amount_cents')::bigint <> 260000 THEN RAISE EXCEPTION 'FALHOU 10e: editar.'; END IF;
  IF (public.contas_pagar_listar(jsonb_build_object('busca', 'zz aluguel'))->>'total')::int <> 1 THEN
    RAISE EXCEPTION 'FALHOU 10f: lista das abertas.';
  END IF;
  IF public.contas_pagar_resumo() IS NULL THEN RAISE EXCEPTION 'FALHOU 10g: resumo.'; END IF;

  -- 11. Focus: só o servidor grava; a nota chega só com o resumo e o XML completa
  IF has_function_privilege('authenticated', 'public.compra_focus_registrar(jsonb)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.compras_notas_listar(jsonb)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU 11: permissão das funções.';
  END IF;
  RESET ROLE;
  v_json := public.compra_focus_registrar(jsonb_build_object('max_version', 77, 'notas', jsonb_build_array(jsonb_build_object(
    'chave_nfe', '33261211222333000181550010000099991000099999', 'nome_emitente', 'ZZ FORNECEDOR TESTE LTDA',
    'documento_emitente', '11222333000181', 'valor_total', '150.00', 'data_emissao', '2026-12-15T09:00:00-03:00',
    'situacao', 'autorizada', 'manifestacao_destinatario', NULL, 'versao', 77))));
  SET LOCAL ROLE authenticated;
  IF (v_json->>'novas')::int <> 1 THEN RAISE EXCEPTION 'FALHOU 11b: %', v_json; END IF;
  SELECT row_to_json(n)::jsonb INTO v_json FROM public.purchase_invoices n WHERE access_key = '33261211222333000181550010000099991000099999';
  IF v_json->>'number' <> '9999' OR v_json->>'series' <> '1' OR (v_json->>'total_cents')::bigint <> 15000 OR (v_json->>'has_items')::boolean THEN
    RAISE EXCEPTION 'FALHOU 11c: resumo da Focus %', v_json;
  END IF;
  v_nota := public.compra_importar_xml(jsonb_set(jsonb_set(v_xml, '{chave}', '"33261211222333000181550010000099991000099999"'), '{numero}', '"9999"'));
  IF v_nota->>'source' <> 'focus' OR NOT (v_nota->>'has_items')::boolean THEN RAISE EXCEPTION 'FALHOU 11d: XML não completou a nota da Focus.'; END IF;

  -- 12. Quem não tem o financeiro completo não mexe em notas nem vê custo (se houver um login assim)
  IF v_sem_completo IS NOT NULL THEN
    PERFORM set_config('request.jwt.claims', json_build_object('sub', v_sem_completo, 'role', 'authenticated')::text, TRUE);
    PERFORM set_config('request.jwt.claim.sub', v_sem_completo::text, TRUE);
    v_ok := FALSE;
    BEGIN PERFORM public.compras_notas_listar('{}'::jsonb); EXCEPTION WHEN insufficient_privilege THEN v_ok := TRUE; END;
    IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 12: escritório sem o financeiro completo viu as notas.'; END IF;
    v_json := public.estoque_listar(jsonb_build_object('busca', 'zz tubo'));
    IF (v_json->>'total')::int <> 1 OR v_json->'itens'->0->>'average_cost_cents' IS NOT NULL OR v_json->>'total_value_cents' IS NOT NULL THEN
      RAISE EXCEPTION 'FALHOU 12b: escritório viu custo no estoque.';
    END IF;
    IF (SELECT count(*) FROM public.payables) <> 0 THEN RAISE EXCEPTION 'FALHOU 12c: escritório leu contas a pagar direto.'; END IF;
    v_txt := ' (e o escritório sem o financeiro completo)';
  END IF;

  RESET ROLE;
  PERFORM setval('public.sale_number_seq', v_seq, v_seq_chamado);
  RAISE EXCEPTION 'TUDO CERTO: notas, estoque, venda, contas a pagar, Focus e relatório de despesas conferidos%. (Este erro só desfaz o teste.)',
    coalesce(v_txt, '');
END
$verificacao$;
