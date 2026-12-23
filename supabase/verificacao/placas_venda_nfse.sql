-- =====================================================================
-- Verificação de 20261222100000_placas_venda_nfse.sql. Colar no SQL Editor DEPOIS da migration.
-- Termina SEMPRE em erro, para desfazer tudo: "TUDO CERTO" = passou; "FALHOU ..." = me mande o texto.
-- =====================================================================
DO $verificacao$
DECLARE
  v_admin UUID := (SELECT id FROM public.profiles WHERE role = 'admin' AND active ORDER BY created_at LIMIT 1);
  v_banco UUID := (SELECT id FROM public.financial_accounts WHERE active AND kind = 'banco' ORDER BY sort_order, name LIMIT 1);
  v_cat public.catalog_items%ROWTYPE;
  v_cli UUID; v_cli2 UUID; v_placa UUID; v_placa2 UUID; v_cust UUID;
  v_venda UUID; v_venda2 UUID; v_venda3 UUID;
  s public.sales%ROWTYPE;
  v_j JSONB;
  v_n INT;
  v_txt TEXT;
  v_ok BOOLEAN;
BEGIN
  IF v_admin IS NULL THEN RAISE EXCEPTION 'FALHOU 0: nenhum admin ativo.'; END IF;
  IF v_banco IS NULL THEN  -- banco novo (sem as contas da BRV): uma conta de teste
    INSERT INTO public.financial_accounts (name, kind, sort_order) VALUES ('ZZ Verif Banco', 'banco', 99) RETURNING id INTO v_banco;
  END IF;

  -- 1. Serviço do catálogo com o código fiscal da NFS-e
  SELECT * INTO v_cat FROM public.catalog_items WHERE lower(btrim(code)) = 'srv-placa';
  IF NOT FOUND OR v_cat.kind <> 'servico' OR v_cat.service_code IS NULL OR v_cat.nbs_code IS NULL OR v_cat.operation_indicator IS NULL THEN
    RAISE EXCEPTION 'FALHOU 1: falta o serviço SRV-PLACA com código fiscal no catálogo.';
  END IF;

  -- Placas de teste (sem login: as regras de etapa não se aplicam)
  INSERT INTO public.board_clients (name, phone, kind, document, person_type, address)
  VALUES ('ZZ Verif Instalador', '(21) 90909-0101', 'instalador', 'ZZVERIF0000199', 'PJ', 'Rua Teste, 10 - Centro, Niterói')
  RETURNING id INTO v_cli;
  INSERT INTO public.board_orders (board_number, status, board_client_id, customer_person_type, equipment_type, brand_model, board_code,
                                   reported_defect, quote_status, quote_amount)
  VALUES ('ZZ-VERIF-1', 'pronto', v_cli, 'PJ', 'Split Inverter', 'LG Dual 12k', 'EBR-123', 'Não liga', 'aprovado', 400)
  RETURNING id INTO v_placa;
  INSERT INTO public.board_orders (board_number, status, board_client_id, customer_person_type, equipment_type, brand_model, board_code,
                                   reported_defect, no_defect_found, quote_amount)
  VALUES ('ZZ-VERIF-2', 'pronto', v_cli, 'PJ', 'Split Inverter', 'Samsung 9k', 'DB-9', 'Erro E1', TRUE, 80)
  RETURNING id INTO v_placa2;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_admin::text, TRUE);
  SET LOCAL ROLE authenticated;

  -- 2. Sinal: venda com o total do orçamento e o sinal pago
  v_venda := public.placa_receber(v_placa, 40000,
    jsonb_build_array(jsonb_build_object('method', 'pix', 'amount_cents', 20000, 'account_id', v_banco)), NULL);
  RESET ROLE;
  SELECT * INTO s FROM public.sales WHERE id = v_venda;
  IF s.origin_type <> 'placa' OR s.board_order_id IS DISTINCT FROM v_placa OR s.total_cents <> 40000 OR s.paid_cents <> 20000
     OR s.services_subtotal_cents <> 40000 OR s.products_subtotal_cents <> 0 OR s.status <> 'ativa' THEN
    RAISE EXCEPTION 'FALHOU 2: a venda da placa não ficou com origem placa, total 400 e 200 pagos (%, %, %).', s.origin_type, s.total_cents, s.paid_cents;
  END IF;

  -- 3. Cliente das placas vira o tomador (nome, PJ, CNPJ e endereço em texto)
  IF s.customer_id IS NOT NULL OR s.customer_name <> 'ZZ Verif Instalador' OR s.customer_person_type <> 'PJ'
     OR s.invoice_document <> 'ZZVERIF0000199' OR s.address_text IS NULL THEN
    RAISE EXCEPTION 'FALHOU 3: o cliente da placa não foi para a venda (%, %, %).', s.customer_name, s.customer_person_type, s.invoice_document;
  END IF;

  -- 4. Um item de serviço do SRV-PLACA com a placa na descrição; NFS-e pendente pelo total
  SELECT count(*) INTO v_n FROM public.sale_items i
   WHERE i.sale_id = v_venda AND i.kind = 'servico' AND i.catalog_item_id = v_cat.id AND i.total_cents = 40000
     AND i.name LIKE 'Conserto de placa eletrônica - Split Inverter LG Dual 12k, código EBR-123 (placa ZZ-VERIF-1)';
  IF v_n <> 1 OR (SELECT count(*) FROM public.sale_items WHERE sale_id = v_venda) <> 1 THEN
    RAISE EXCEPTION 'FALHOU 4: o item da venda não é o conserto da placa com o serviço do catálogo.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.sale_documents d WHERE d.sale_id = v_venda AND d."group" = 'servicos' AND d.model = 'nfse'
                  AND d.status = 'nao_emitida' AND d.amount_cents = 40000)
     OR EXISTS (SELECT 1 FROM public.sale_documents d WHERE d.sale_id = v_venda AND d."group" = 'produtos') THEN
    RAISE EXCEPTION 'FALHOU 4b: a venda não ficou com uma NFS-e pendente de 400.';
  END IF;

  -- 5. O pagamento entrou no banco (movimento de venda) e o valor cobrado da placa é o total
  IF NOT EXISTS (SELECT 1 FROM public.financial_movements m WHERE m.sale_id = v_venda AND m.direction = 'entrada'
                  AND m.amount_cents = 20000 AND m.account_id = v_banco AND m.origin_type = 'venda') THEN
    RAISE EXCEPTION 'FALHOU 5: o sinal não entrou no banco.';
  END IF;
  IF (SELECT charged_amount FROM public.board_finance WHERE board_order_id = v_placa) IS DISTINCT FROM 400.00 THEN
    RAISE EXCEPTION 'FALHOU 5b: o valor cobrado da placa não ficou 400.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.board_events e WHERE e.board_order_id = v_placa AND e.event_type = 'nota' AND e.note LIKE 'Venda % gerada:%falta%') THEN
    RAISE EXCEPTION 'FALHOU 5c: o histórico da placa não registrou a venda.';
  END IF;

  SET LOCAL ROLE authenticated;
  -- 6. Uma venda valendo por placa
  v_ok := FALSE;
  BEGIN
    PERFORM public.placa_receber(v_placa, 40000, '[]'::jsonb, NULL);
  EXCEPTION WHEN check_violation THEN v_ok := SQLERRM LIKE 'Esta placa já tem a venda%';
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 6: a placa aceitou uma segunda venda.'; END IF;

  -- 7. A tela da placa enxerga a venda
  v_j := public.placa_venda(v_placa);
  IF v_j IS NULL OR (v_j->>'id')::uuid <> v_venda OR (v_j->>'paid_cents')::bigint <> 20000 OR v_j->>'nfse_status' <> 'nao_emitida' THEN
    RAISE EXCEPTION 'FALHOU 7: placa_venda não devolveu a venda (%).', v_j;
  END IF;

  -- 8. Na entrega, recebe o saldo pela venda; mais que o saldo é recusado
  PERFORM public.venda_receber(v_venda, jsonb_build_array(jsonb_build_object('method', 'pix', 'amount_cents', 20000, 'account_id', v_banco)), NULL);
  IF (SELECT paid_cents FROM public.sales WHERE id = v_venda) <> 40000 THEN
    RAISE EXCEPTION 'FALHOU 8: o saldo não foi recebido.';
  END IF;
  v_ok := FALSE;
  BEGIN
    PERFORM public.venda_receber(v_venda, jsonb_build_array(jsonb_build_object('method', 'pix', 'amount_cents', 100, 'account_id', v_banco)), NULL);
  EXCEPTION WHEN check_violation THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 8b: aceitou receber além do total.'; END IF;

  -- 9. Valor zero é recusado
  v_ok := FALSE;
  BEGIN
    PERFORM public.placa_receber(v_placa2, 0, '[]'::jsonb, NULL);
  EXCEPTION WHEN check_violation THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 9: aceitou venda de placa sem valor.'; END IF;

  -- 10. Placa sem defeito: "Avaliação" e tudo pago de uma vez
  v_venda2 := public.placa_receber(v_placa2, 8000,
    jsonb_build_array(jsonb_build_object('method', 'pix', 'amount_cents', 8000, 'account_id', v_banco)), NULL);
  SELECT i.name INTO v_txt FROM public.sale_items i WHERE i.sale_id = v_venda2;
  IF v_txt NOT LIKE 'Avaliação de placa eletrônica em bancada - %' OR (SELECT paid_cents FROM public.sales WHERE id = v_venda2) <> 8000 THEN
    RAISE EXCEPTION 'FALHOU 10: a placa sem defeito não virou "Avaliação" paga (%).', v_txt;
  END IF;

  -- 11. Venda cancelada libera a placa para gerar outra
  PERFORM public.venda_cancelar(v_venda2, 'Teste da verificação');
  IF public.placa_venda(v_placa2) IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 11: placa_venda ainda mostra a venda cancelada.';
  END IF;
  v_venda3 := public.placa_receber(v_placa2, 9000, '[]'::jsonb, NULL);
  IF v_venda3 IS NULL OR (SELECT paid_cents FROM public.sales WHERE id = v_venda3) <> 0 THEN
    RAISE EXCEPTION 'FALHOU 11b: depois de cancelar, a placa não gerou outra venda.';
  END IF;
  RESET ROLE;

  -- 12. Origem 'placa' exige a placa (e o contrário)
  v_ok := FALSE;
  BEGIN
    UPDATE public.sales SET board_order_id = NULL WHERE id = v_venda;
  EXCEPTION WHEN check_violation THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 12: venda de origem placa ficou sem placa.'; END IF;

  -- 13. Sem ligação ao cadastro: a tela avisa que falta o cadastro e o endereço com CEP (o CNPJ veio das placas)
  INSERT INTO public.board_clients (name, phone, kind) VALUES ('ZZ Verif Outro', '(21) 90909-0202', 'final') RETURNING id INTO v_cli2;
  SET LOCAL ROLE authenticated;
  v_j := public.placa_tomador(v_placa);
  IF NOT (v_j->'falta' ? 'cadastro') OR NOT (v_j->'falta' ? 'endereco') OR (v_j->'falta' ? 'documento') THEN
    RAISE EXCEPTION 'FALHOU 13: placa_tomador sem ligação não avisou o que falta (%).', v_j;
  END IF;

  -- 14. Criar o cadastro a partir do cliente de placas: cliente PJ com o CNPJ e o telefone, ligado; a venda sem nota acompanha
  v_cust := public.placa_cliente_criar_cadastro(v_cli);
  RESET ROLE;
  IF NOT EXISTS (SELECT 1 FROM public.customers c WHERE c.id = v_cust AND c.document = 'ZZVERIF0000199' AND c.person_type = 'PJ')
     OR NOT EXISTS (SELECT 1 FROM public.customer_contacts ct WHERE ct.customer_id = v_cust AND ct.is_primary AND ct.phone = '(21) 90909-0101')
     OR (SELECT customer_id FROM public.board_clients WHERE id = v_cli) IS DISTINCT FROM v_cust THEN
    RAISE EXCEPTION 'FALHOU 14: o cadastro criado a partir do cliente de placas não ficou certo ou não foi ligado.';
  END IF;
  IF (SELECT customer_id FROM public.sales WHERE id = v_venda) IS DISTINCT FROM v_cust THEN
    RAISE EXCEPTION 'FALHOU 14b: a venda da placa (sem nota) não passou a usar o cliente do cadastro.';
  END IF;

  -- 15. Com endereço e CEP no cadastro, não falta nada; a venda pega o endereço ao atualizar
  INSERT INTO public.customer_addresses (customer_id, street, number, district, city, state, zip_code, is_primary)
  VALUES (v_cust, 'Rua da Verificação', '100', 'Centro', 'Niterói', 'RJ', '24020-000', TRUE);
  SET LOCAL ROLE authenticated;
  v_j := public.placa_tomador(v_placa);
  IF jsonb_array_length(v_j->'falta') <> 0 OR (v_j->>'customer_id')::uuid <> v_cust THEN
    RAISE EXCEPTION 'FALHOU 15: com cadastro completo ainda falta algo (%).', v_j;
  END IF;
  PERFORM public.placa_atualizar_tomador(v_placa);
  IF (SELECT address_id FROM public.sales WHERE id = v_venda) IS NULL THEN
    RAISE EXCEPTION 'FALHOU 15b: a venda não pegou o endereço do cadastro.';
  END IF;

  -- 16. Sugestões acham o cliente pelo CNPJ; o mesmo cliente não liga a dois clientes de placas
  IF NOT EXISTS (SELECT 1 FROM public.placa_cliente_sugestoes(v_cli) x WHERE x.customer_id = v_cust) THEN
    RAISE EXCEPTION 'FALHOU 16: placa_cliente_sugestoes não achou o cliente pelo CNPJ.';
  END IF;
  v_ok := FALSE;
  BEGIN
    PERFORM public.placa_cliente_ligar(v_cli2, v_cust);
  EXCEPTION WHEN unique_violation THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU 16b: o mesmo cliente do cadastro ficou ligado a dois clientes de placas.'; END IF;

  -- 17. Desligar volta a venda (sem nota) para os dados das placas
  PERFORM public.placa_cliente_ligar(v_cli, NULL);
  IF (SELECT customer_id FROM public.sales WHERE id = v_venda) IS NOT NULL THEN
    RAISE EXCEPTION 'FALHOU 17: desligar não refez o cliente da venda.';
  END IF;
  RESET ROLE;

  RAISE EXCEPTION 'TUDO CERTO: 17 verificações passaram (nada foi gravado).';
END
$verificacao$;
