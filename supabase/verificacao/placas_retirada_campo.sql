-- =====================================================================
-- Verificação do "Retirar placa" no app de campo (migration 20261203100000_placas_retirada_campo.sql).
-- Colar no SQL Editor DEPOIS de aplicar a migration e clicar em Run. É UM bloco DO que DÁ ERRO DE PROPÓSITO
-- no fim para desfazer tudo (as placas de teste somem).
--   * "TUDO CERTO ..." = passou em todas as verificações (o "erro" é só o desfazer).
--   * "FALHOU ..."     = alguma regra não funcionou (me mande o texto).
-- Usa uma atividade concluída já existente de um técnico com login (nada nela é alterado).
-- =====================================================================
DO $verificacao$
DECLARE
  v_braulio UUID := (SELECT id FROM public.profiles WHERE email = 'brvniteroi@gmail.com');
  v_perfil_tec UUID;
  v_emp_tec UUID;
  v_task UUID; v_task_outro UUID;
  v_placa UUID; v_cli UUID; v_balcao UUID;
  v_b public.board_orders%ROWTYPE;
  v_n BIGINT; v_ok BOOLEAN;
  v_log TEXT := '';
BEGIN
  IF v_braulio IS NULL THEN
    RAISE EXCEPTION 'Perfil do Braulio não encontrado: ajuste o e-mail no começo do script.';
  END IF;
  SELECT p.id, e.id, t.id INTO v_perfil_tec, v_emp_tec, v_task
    FROM public.tasks t
    JOIN public.employees e ON e.id = t.employee_id AND e.active
    JOIN public.profiles p ON p.id = e.profile_id AND p.role = 'tecnico' AND p.active
   WHERE t.status = 'concluida' AND t.service_order_id IS NOT NULL
   ORDER BY t.finished_at DESC NULLS LAST LIMIT 1;
  IF v_task IS NULL THEN
    RAISE EXCEPTION 'Nenhuma atividade concluída de técnico com login para o teste.';
  END IF;
  v_task_outro := (SELECT id FROM public.tasks WHERE status = 'concluida' AND employee_id IS DISTINCT FROM v_emp_tec
                    AND service_order_id IS NOT NULL ORDER BY finished_at DESC NULLS LAST LIMIT 1);

  SET LOCAL ROLE authenticated;

  -- Como o técnico
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_perfil_tec, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_perfil_tec::text, TRUE);

  -- 1. Retirada nasce Em trânsito, ligada à OS, ao cliente e ao técnico
  v_placa := public.placa_retirar(v_task, jsonb_build_object(
    'equipment_type', 'Split Inverter', 'brand_model', 'ZZ Teste 12000', 'board_code', 'ZZ-RET-1',
    'reported_defect', 'Não liga', 'error_code', 'E1'));
  SELECT * INTO v_b FROM public.board_orders WHERE id = v_placa;
  -- (como técnico a RLS esconde a placa: a leitura acima volta vazia, e isso também é verificado)
  IF v_b.id IS NOT NULL THEN RAISE EXCEPTION 'FALHOU: o técnico consegue ler board_orders direto'; END IF;
  v_log := v_log || E'\nOK  técnico registra a retirada e não lê a tabela das placas';

  -- 2. Lista da atividade
  IF (SELECT count(*) FROM public.placas_da_atividade(v_task) WHERE id = v_placa AND status = 'em_transito') <> 1 THEN
    RAISE EXCEPTION 'FALHOU: placas_da_atividade não trouxe a placa Em trânsito';
  END IF;
  v_log := v_log || E'\nOK  placas_da_atividade mostra a placa Em trânsito';

  -- 3. Fotos
  PERFORM public.placa_retirada_foto(v_placa, 'https://control.brvniteroi.com.br/api/uploads/teste.jpg', 'teste.jpg');
  v_ok := FALSE;
  BEGIN
    PERFORM public.placa_retirada_foto(v_placa, 'javascript:alert(1)', 'x');
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: aceitou foto com endereço inválido'; END IF;
  v_log := v_log || E'\nOK  foto da retirada (e barra endereço inválido)';

  -- 4. Sem os campos obrigatórios
  v_ok := FALSE;
  BEGIN
    PERFORM public.placa_retirar(v_task, jsonb_build_object('brand_model', 'X', 'reported_defect', 'Y'));
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: aceitou retirada sem o código da placa'; END IF;
  v_log := v_log || E'\nOK  exige o código da placa';

  -- 5. Atividade de outro técnico
  IF v_task_outro IS NOT NULL THEN
    v_ok := FALSE;
    BEGIN
      PERFORM public.placa_retirar(v_task_outro, jsonb_build_object('brand_model', 'X', 'board_code', 'Y', 'reported_defect', 'Z'));
    EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
    END;
    IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: técnico registrou retirada na atividade de outro'; END IF;
    v_log := v_log || E'\nOK  barra a atividade de outro técnico';
  END IF;

  -- Como o escritório (Braulio)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_braulio, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_braulio::text, TRUE);

  SELECT * INTO v_b FROM public.board_orders WHERE id = v_placa;
  IF v_b.status <> 'em_transito' OR v_b.pickup_employee_id <> v_emp_tec OR v_b.service_order_id IS NULL
     OR v_b.customer_id IS NULL OR v_b.board_number !~ '^OS-\d{6}-\d{3}$' OR v_b.error_code <> 'E1' THEN
    RAISE EXCEPTION 'FALHOU: placa gravada errada (% / % / %)', v_b.status, v_b.board_number, v_b.pickup_employee_id;
  END IF;
  IF (SELECT count(*) FROM public.board_photos WHERE board_order_id = v_placa AND stage_at_capture = 'em_transito') <> 1 THEN
    RAISE EXCEPTION 'FALHOU: a foto da retirada não ficou registrada';
  END IF;
  IF (SELECT count(*) FROM public.board_events WHERE board_order_id = v_placa AND event_type = 'entrada' AND to_stage = 'em_transito') <> 1 THEN
    RAISE EXCEPTION 'FALHOU: faltou o evento de entrada no histórico';
  END IF;
  v_log := v_log || E'\nOK  escritório vê a placa Em trânsito com número, OS, cliente, técnico, foto e histórico';

  -- 6. De Em trânsito só vai para Entrada
  v_ok := FALSE;
  BEGIN
    UPDATE public.board_orders SET status = 'diagnostico' WHERE id = v_placa;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_ok := (v_n = 0);
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: pulou de Em trânsito direto para Diagnóstico'; END IF;
  UPDATE public.board_orders SET status = 'entrada' WHERE id = v_placa;
  IF (SELECT status FROM public.board_orders WHERE id = v_placa) <> 'entrada' THEN
    RAISE EXCEPTION 'FALHOU: não confirmou a chegada (Entrada)';
  END IF;
  v_log := v_log || E'\nOK  de Em trânsito só vai para Entrada (chegada confirmada)';

  -- 7. Ninguém volta para Em trânsito
  v_ok := FALSE;
  BEGIN
    UPDATE public.board_orders SET status = 'em_transito' WHERE id = v_placa;
    GET DIAGNOSTICS v_n = ROW_COUNT; v_ok := (v_n = 0);
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: a placa voltou para Em trânsito'; END IF;
  v_log := v_log || E'\nOK  nenhuma placa volta para Em trânsito';

  -- 8. Entrada normal pelo escritório continua nascendo em Entrada
  INSERT INTO public.board_clients (name, phone, kind, city) VALUES ('ZZ Teste Retirada', '21999990000', 'instalador', 'Niterói') RETURNING id INTO v_cli;
  INSERT INTO public.board_orders (board_client_id, customer_kind, brand_model, board_code, reported_defect)
    VALUES (v_cli, 'instalador', 'Teste', 'ZZ-RET-2', 'Não liga') RETURNING id INTO v_balcao;
  IF (SELECT status FROM public.board_orders WHERE id = v_balcao) <> 'entrada' THEN
    RAISE EXCEPTION 'FALHOU: entrada de balcão não nasceu em Entrada';
  END IF;
  v_log := v_log || E'\nOK  entrada de balcão continua nascendo em Entrada';

  -- 9. Depois da chegada o técnico não anexa mais fotos
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_perfil_tec, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_perfil_tec::text, TRUE);
  v_ok := FALSE;
  BEGIN
    PERFORM public.placa_retirada_foto(v_placa, 'https://control.brvniteroi.com.br/api/uploads/teste2.jpg', 'teste2.jpg');
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: técnico anexou foto depois da chegada'; END IF;
  v_log := v_log || E'\nOK  técnico não anexa foto depois da chegada';

  RAISE EXCEPTION 'TUDO CERTO (o erro é só para desfazer o teste):%', v_log;
END
$verificacao$;
