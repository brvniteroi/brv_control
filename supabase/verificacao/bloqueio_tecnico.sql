-- =====================================================================
-- Verificação do bloqueio de período do técnico (migration 20261202100000_bloqueio_tecnico.sql).
-- Colar no SQL Editor DEPOIS de aplicar a migration e clicar em Run. É UM bloco DO que DÁ ERRO DE PROPÓSITO
-- no fim para desfazer tudo:
--   * "TUDO CERTO ..." = passou (o "erro" é só o desfazer).
--   * "FALHOU ..."     = me mande o texto.
-- Usa um técnico ativo num dia ~40 dias à frente; a numeração das OS volta ao que era.
-- =====================================================================
DO $verificacao$
DECLARE
  v_braulio UUID := (SELECT id FROM public.profiles WHERE email = 'brvniteroi@gmail.com');
  v_tec UUID := (SELECT id FROM public.employees WHERE active AND role = 'tecnico' ORDER BY name LIMIT 1);
  v_cliente UUID := (SELECT id FROM public.customers WHERE active LIMIT 1);
  v_tipo UUID := (SELECT id FROM public.service_types WHERE active ORDER BY name LIMIT 1);
  v_seq_os TEXT := pg_get_serial_sequence('public.service_orders', 'number');
  v_os_ini BIGINT := (SELECT last_value FROM pg_sequences WHERE schemaname || '.' || sequencename = pg_get_serial_sequence('public.service_orders', 'number'));
  v_dia DATE;
  v_os1 UUID; v_os2 UUID;
  v_t1 UUID; v_t2 UUID;
  v_ok BOOLEAN; v_msg TEXT;
  v_log TEXT := '';
  h TEXT := 'America/Sao_Paulo';
BEGIN
  IF v_braulio IS NULL OR v_tec IS NULL OR v_cliente IS NULL OR v_tipo IS NULL THEN
    RAISE EXCEPTION 'Faltou perfil do Braulio, técnico ativo, cliente ou tipo de serviço para o teste.';
  END IF;
  -- Dia sem nenhuma atividade desse técnico
  v_dia := public.hoje_local() + 40;
  WHILE EXISTS (SELECT 1 FROM public.tasks t WHERE t.employee_id = v_tec AND (t.scheduled_start AT TIME ZONE h)::date = v_dia) LOOP
    v_dia := v_dia + 1;
  END LOOP;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_braulio, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_braulio::text, TRUE);
  SET LOCAL ROLE authenticated;

  INSERT INTO public.service_orders (customer_id, service_type_id, status, description) VALUES (v_cliente, v_tipo, 'agendada', 'ZZ teste bloqueio 1') RETURNING id INTO v_os1;
  INSERT INTO public.service_orders (customer_id, service_type_id, status, description) VALUES (v_cliente, v_tipo, 'agendada', 'ZZ teste bloqueio 2') RETURNING id INTO v_os2;

  -- 1. Bloqueia a manhã: agendar às 9h é recusado, às 14h passa
  PERFORM public.bloqueio_definir(v_tec, v_dia, 'manha');
  v_ok := FALSE;
  BEGIN
    INSERT INTO public.tasks (service_order_id, employee_id, title, status, scheduled_start, scheduled_end)
    VALUES (v_os1, v_tec, 'ZZ manhã', 'agendada', (v_dia + TIME '09:00') AT TIME ZONE h, (v_dia + TIME '10:00') AT TIME ZONE h);
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE; v_msg := SQLERRM;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: agendou às 9h com a manhã bloqueada'; END IF;
  v_log := v_log || E'\nOK  manhã bloqueada recusa agendar às 9h: ' || v_msg;

  INSERT INTO public.tasks (service_order_id, employee_id, title, status, scheduled_start, scheduled_end)
  VALUES (v_os1, v_tec, 'ZZ tarde', 'agendada', (v_dia + TIME '14:00') AT TIME ZONE h, (v_dia + TIME '15:00') AT TIME ZONE h)
  RETURNING id INTO v_t1;
  v_log := v_log || E'\nOK  com a manhã bloqueada, agendar às 14h passa';

  -- 2. Arrastar a atividade da tarde para invadir a manhã é recusado
  v_ok := FALSE;
  BEGIN
    UPDATE public.tasks SET scheduled_start = (v_dia + TIME '11:00') AT TIME ZONE h, scheduled_end = (v_dia + TIME '12:30') AT TIME ZONE h WHERE id = v_t1;
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: moveu a atividade para dentro da manhã bloqueada'; END IF;
  v_log := v_log || E'\nOK  mover a atividade para 11h-12h30 (invade a manhã) é recusado';

  -- 3. Mudar só o título da atividade já agendada continua livre
  UPDATE public.tasks SET title = 'ZZ tarde (título novo)' WHERE id = v_t1;
  v_log := v_log || E'\nOK  mudar só o título não é barrado';

  -- 4. Não bloqueia período que já tem atividade em aberto
  v_ok := FALSE;
  BEGIN
    PERFORM public.bloqueio_definir(v_tec, v_dia, 'tarde');
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE; v_msg := SQLERRM;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: bloqueou a tarde com atividade agendada nela'; END IF;
  v_ok := FALSE;
  BEGIN
    PERFORM public.bloqueio_definir(v_tec, v_dia, 'dia');
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: bloqueou o dia todo com atividade agendada'; END IF;
  v_log := v_log || E'\nOK  tarde e dia todo com atividade agendada não se bloqueiam: ' || v_msg;

  -- 5. Liberar: agendar de manhã volta a passar
  PERFORM public.bloqueio_definir(v_tec, v_dia, NULL);
  INSERT INTO public.tasks (service_order_id, employee_id, title, status, scheduled_start, scheduled_end)
  VALUES (v_os2, v_tec, 'ZZ manhã liberada', 'agendada', (v_dia + TIME '09:00') AT TIME ZONE h, (v_dia + TIME '10:00') AT TIME ZONE h)
  RETURNING id INTO v_t2;
  v_log := v_log || E'\nOK  depois de liberar, agendar às 9h passa';

  -- 6. Atividade cancelada não impede o bloqueio, e reativá-la no período bloqueado é recusado
  UPDATE public.tasks SET status = 'cancelada' WHERE id = v_t2;
  PERFORM public.bloqueio_definir(v_tec, v_dia, 'manha');
  v_ok := FALSE;
  BEGIN
    UPDATE public.tasks SET status = 'agendada' WHERE id = v_t2;
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: reativou a atividade dentro da manhã bloqueada'; END IF;
  v_log := v_log || E'\nOK  cancelada não impede bloquear; reativar dentro do bloqueio é recusado';

  -- 7. Dia que já passou não se bloqueia
  v_ok := FALSE;
  BEGIN
    PERFORM public.bloqueio_definir(v_tec, public.hoje_local() - 1, 'manha');
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: bloqueou um dia que já passou'; END IF;
  v_log := v_log || E'\nOK  dia que já passou não se bloqueia';

  -- Numeração das OS de volta ao que era (sequência não se desfaz com o ROLLBACK)
  RESET ROLE;
  IF (SELECT max(number) FROM public.service_orders) = (SELECT last_value FROM pg_sequences WHERE schemaname || '.' || sequencename = v_seq_os) THEN
    PERFORM setval(v_seq_os, v_os_ini, TRUE);
  END IF;

  RAISE EXCEPTION 'TUDO CERTO (tudo foi desfeito, nada ficou no banco; teste no dia %):%', to_char(v_dia, 'DD/MM/YYYY'), v_log;
END
$verificacao$;
