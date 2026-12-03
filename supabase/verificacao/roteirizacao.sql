-- =====================================================================
-- Verificação da roteirização (migration 20261203110000_roteirizacao.sql).
-- Colar no SQL Editor DEPOIS de aplicar a migration e clicar em Run. É UM bloco DO que DÁ ERRO DE PROPÓSITO
-- no fim para desfazer tudo:
--   * "TUDO CERTO ..." = passou (o "erro" é só o desfazer).
--   * "FALHOU ..."     = me mande o texto.
-- Usa os dois primeiros técnicos ativos num dia ~45 dias à frente; a numeração das OS volta ao que era.
-- =====================================================================
DO $verificacao$
DECLARE
  v_braulio UUID := (SELECT id FROM public.profiles WHERE email = 'brvniteroi@gmail.com');
  v_a UUID := (SELECT id FROM public.employees WHERE active AND role = 'tecnico' ORDER BY name LIMIT 1);
  v_b UUID := (SELECT id FROM public.employees WHERE active AND role = 'tecnico' ORDER BY name OFFSET 1 LIMIT 1);
  v_cliente UUID := (SELECT id FROM public.customers WHERE active LIMIT 1);
  v_tipo UUID := (SELECT id FROM public.service_types WHERE active ORDER BY name LIMIT 1);
  v_seq_os TEXT := pg_get_serial_sequence('public.service_orders', 'number');
  v_os_ini BIGINT := (SELECT last_value FROM pg_sequences WHERE schemaname || '.' || sequencename = pg_get_serial_sequence('public.service_orders', 'number'));
  v_dia DATE;
  v_os1 UUID; v_os2 UUID;
  v_t1 UUID; v_t2 UUID;
  v_ap UUID;
  v_itens JSONB;
  v_res JSONB;
  v_r RECORD;
  v_ok BOOLEAN; v_msg TEXT;
  v_log TEXT := '';
  h TEXT := 'America/Sao_Paulo';
BEGIN
  IF v_braulio IS NULL OR v_a IS NULL OR v_b IS NULL OR v_cliente IS NULL OR v_tipo IS NULL THEN
    RAISE EXCEPTION 'Faltou perfil do Braulio, dois técnicos ativos, cliente ou tipo de serviço para o teste.';
  END IF;
  -- Dia sem atividade nem bloqueio dos dois técnicos
  v_dia := public.hoje_local() + 45;
  WHILE EXISTS (SELECT 1 FROM public.tasks t WHERE t.employee_id IN (v_a, v_b) AND (t.scheduled_start AT TIME ZONE h)::date = v_dia)
     OR EXISTS (SELECT 1 FROM public.technician_blocks b WHERE b.employee_id IN (v_a, v_b) AND b.day = v_dia) LOOP
    v_dia := v_dia + 1;
  END LOOP;

  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_braulio, 'role', 'authenticated')::text, TRUE);
  PERFORM set_config('request.jwt.claim.sub', v_braulio::text, TRUE);
  SET LOCAL ROLE authenticated;

  INSERT INTO public.service_orders (customer_id, service_type_id, status, description) VALUES (v_cliente, v_tipo, 'agendada', 'ZZ teste roteiro 1') RETURNING id INTO v_os1;
  INSERT INTO public.service_orders (customer_id, service_type_id, status, description) VALUES (v_cliente, v_tipo, 'agendada', 'ZZ teste roteiro 2') RETURNING id INTO v_os2;
  INSERT INTO public.tasks (service_order_id, employee_id, title, status, scheduled_start, scheduled_end, estimated_minutes)
  VALUES (v_os1, v_a, 'ZZ roteiro 1', 'agendada', (v_dia + TIME '09:00') AT TIME ZONE h, (v_dia + TIME '10:00') AT TIME ZONE h, 60)
  RETURNING id INTO v_t1;
  INSERT INTO public.tasks (service_order_id, employee_id, title, status, scheduled_start, scheduled_end, estimated_minutes)
  VALUES (v_os2, v_a, 'ZZ roteiro 2', 'agendada', (v_dia + TIME '14:00') AT TIME ZONE h, (v_dia + TIME '15:30') AT TIME ZONE h, 90)
  RETURNING id INTO v_t2;

  -- 1. Ponto de saída e jornada: o escritório grava; jornada invertida é recusada
  INSERT INTO public.roteiro_tecnicos (employee_id, saida_endereco, saida_lat, saida_lng, jornada_inicio, jornada_fim)
  VALUES (v_a, 'ZZ teste', -22.9, -43.1, '07:30', '17:00')
  ON CONFLICT (employee_id) DO UPDATE SET saida_endereco = EXCLUDED.saida_endereco;
  IF NOT EXISTS (SELECT 1 FROM public.roteiro_tecnicos WHERE employee_id = v_a) THEN
    RAISE EXCEPTION 'FALHOU: o escritório não conseguiu gravar o ponto de saída';
  END IF;
  v_ok := FALSE;
  BEGIN
    UPDATE public.roteiro_tecnicos SET jornada_fim = '06:00' WHERE employee_id = v_a;
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: aceitou jornada terminando antes de começar'; END IF;
  v_log := v_log || E'\nOK  ponto de saída gravado; jornada invertida recusada';

  -- 2. Aplicar: a 2 passa para o técnico B às 10:30 e a 1 vai para 08:30
  v_itens := jsonb_build_array(
    jsonb_build_object('task_id', v_t1, 'employee_antes', v_a,
      'inicio_antes', (v_dia + TIME '09:00') AT TIME ZONE h, 'fim_antes', (v_dia + TIME '10:00') AT TIME ZONE h,
      'employee_depois', v_a,
      'inicio_depois', (v_dia + TIME '08:30') AT TIME ZONE h, 'fim_depois', (v_dia + TIME '09:30') AT TIME ZONE h),
    jsonb_build_object('task_id', v_t2, 'employee_antes', v_a,
      'inicio_antes', (v_dia + TIME '14:00') AT TIME ZONE h, 'fim_antes', (v_dia + TIME '15:30') AT TIME ZONE h,
      'employee_depois', v_b,
      'inicio_depois', (v_dia + TIME '10:30') AT TIME ZONE h, 'fim_depois', (v_dia + TIME '12:00') AT TIME ZONE h));
  v_ap := public.roteiro_aplicar(v_dia, v_itens, 50, 30);
  SELECT employee_id, scheduled_start INTO v_r FROM public.tasks WHERE id = v_t2;
  IF v_r.employee_id <> v_b OR v_r.scheduled_start <> (v_dia + TIME '10:30') AT TIME ZONE h THEN
    RAISE EXCEPTION 'FALHOU: o roteiro não foi gravado na atividade 2';
  END IF;
  IF (SELECT scheduled_start FROM public.tasks WHERE id = v_t1) <> (v_dia + TIME '08:30') AT TIME ZONE h THEN
    RAISE EXCEPTION 'FALHOU: o roteiro não foi gravado na atividade 1';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.roteiro_aplicacoes WHERE id = v_ap AND dia = v_dia AND minutos_antes = 50 AND desfeito_em IS NULL) THEN
    RAISE EXCEPTION 'FALHOU: o roteiro aplicado não ficou registrado';
  END IF;
  v_log := v_log || E'\nOK  aplicar grava técnico e horário e registra o roteiro';

  -- 3. Aplicar de novo com o "antes" velho é recusado (a agenda mudou)
  v_ok := FALSE;
  BEGIN
    PERFORM public.roteiro_aplicar(v_dia, v_itens, 50, 30);
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE; v_msg := SQLERRM;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: aplicou um roteiro calculado sobre uma agenda que já mudou'; END IF;
  v_log := v_log || E'\nOK  agenda mudada desde o cálculo é recusada: ' || v_msg;

  -- 4. Desfazer volta tudo; desfazer de novo é recusado
  v_res := public.roteiro_desfazer(v_ap);
  IF (v_res->>'restauradas')::int <> 2 THEN
    RAISE EXCEPTION 'FALHOU: desfazer restaurou % de 2 (%)', v_res->>'restauradas', v_res;
  END IF;
  SELECT employee_id, scheduled_start INTO v_r FROM public.tasks WHERE id = v_t2;
  IF v_r.employee_id <> v_a OR v_r.scheduled_start <> (v_dia + TIME '14:00') AT TIME ZONE h THEN
    RAISE EXCEPTION 'FALHOU: desfazer não voltou a atividade 2 ao que era';
  END IF;
  v_ok := FALSE;
  BEGIN
    PERFORM public.roteiro_desfazer(v_ap);
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: desfez duas vezes o mesmo roteiro'; END IF;
  v_log := v_log || E'\nOK  desfazer volta técnico e horário; não desfaz duas vezes';

  -- 5. Desfazer pula a atividade que mudou depois do roteiro
  v_ap := public.roteiro_aplicar(v_dia, jsonb_build_array(jsonb_build_object('task_id', v_t1, 'employee_antes', v_a,
      'inicio_antes', (v_dia + TIME '09:00') AT TIME ZONE h, 'fim_antes', (v_dia + TIME '10:00') AT TIME ZONE h,
      'employee_depois', v_a,
      'inicio_depois', (v_dia + TIME '08:00') AT TIME ZONE h, 'fim_depois', (v_dia + TIME '09:00') AT TIME ZONE h)), 10, 5);
  UPDATE public.tasks SET scheduled_start = (v_dia + TIME '08:15') AT TIME ZONE h, scheduled_end = (v_dia + TIME '09:15') AT TIME ZONE h WHERE id = v_t1;
  v_res := public.roteiro_desfazer(v_ap);
  IF (v_res->>'restauradas')::int <> 0 OR jsonb_array_length(v_res->'puladas') <> 1 THEN
    RAISE EXCEPTION 'FALHOU: desfazer mexeu numa atividade que mudou depois do roteiro (%)', v_res;
  END IF;
  IF (SELECT scheduled_start FROM public.tasks WHERE id = v_t1) <> (v_dia + TIME '08:15') AT TIME ZONE h THEN
    RAISE EXCEPTION 'FALHOU: desfazer sobrescreveu a mudança feita depois';
  END IF;
  v_log := v_log || E'\nOK  desfazer não mexe no que mudou depois: ' || (v_res->'puladas'->>0);
  UPDATE public.tasks SET scheduled_start = (v_dia + TIME '09:00') AT TIME ZONE h, scheduled_end = (v_dia + TIME '10:00') AT TIME ZONE h WHERE id = v_t1;

  -- 6. Bloqueio de período continua valendo e o roteiro é tudo ou nada
  PERFORM public.bloqueio_definir(v_b, v_dia, 'manha');
  v_ok := FALSE;
  BEGIN
    PERFORM public.roteiro_aplicar(v_dia, v_itens, 50, 30);  -- move a 1 (livre) e passa a 2 para B às 10:30 (manhã bloqueada)
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE; v_msg := SQLERRM;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: o roteiro passou por cima da manhã bloqueada'; END IF;
  IF (SELECT scheduled_start FROM public.tasks WHERE id = v_t1) <> (v_dia + TIME '09:00') AT TIME ZONE h THEN
    RAISE EXCEPTION 'FALHOU: o roteiro recusado gravou parte das mudanças';
  END IF;
  v_log := v_log || E'\nOK  bloqueio de período vale e o roteiro recusado não grava nada: ' || v_msg;

  -- 7. Dia que já passou é recusado
  v_ok := FALSE;
  BEGIN
    PERFORM public.roteiro_aplicar(public.hoje_local() - 1, v_itens, 1, 1);
  EXCEPTION WHEN OTHERS THEN v_ok := TRUE;
  END;
  IF NOT v_ok THEN RAISE EXCEPTION 'FALHOU: aplicou roteiro num dia que já passou'; END IF;
  v_log := v_log || E'\nOK  dia que já passou é recusado';

  -- 8. Sem login (anon) não chama as funções
  RESET ROLE;
  IF has_function_privilege('anon', 'public.roteiro_aplicar(date, jsonb, integer, integer)', 'EXECUTE')
     OR has_function_privilege('anon', 'public.roteiro_desfazer(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'FALHOU: anon pode executar as funções do roteiro';
  END IF;
  v_log := v_log || E'\nOK  anon não executa as funções do roteiro';

  -- Numeração das OS de volta ao que era (sequência não se desfaz com o ROLLBACK)
  IF (SELECT max(number) FROM public.service_orders) = (SELECT last_value FROM pg_sequences WHERE schemaname || '.' || sequencename = v_seq_os) THEN
    PERFORM setval(v_seq_os, v_os_ini, TRUE);
  END IF;

  RAISE EXCEPTION 'TUDO CERTO (tudo foi desfeito, nada ficou no banco; teste no dia %):%', to_char(v_dia, 'DD/MM/YYYY'), v_log;
END
$verificacao$;
