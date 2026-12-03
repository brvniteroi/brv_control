-- =====================================================================
-- Roteirização da Linha do Tempo (2026-12-03, pedido do usuário; em teste, REVERSÍVEL).
--
-- O botão "Sugerir roteiro" da Linha do Tempo calcula, no navegador, uma nova ordem/divisão das atividades
-- AGENDADAS do dia entre os técnicos para gastar menos tempo de carro. Nada muda até o escritório clicar em
-- "Aplicar", e a aplicação pode ser desfeita depois ("Desfazer roteiro").
--
-- Esta migration só ACRESCENTA coisas (não altera tabela, função nem trigger existente):
--   * roteiro_tecnicos   ponto de saída (endereço + coordenadas) e jornada de cada técnico; sem linha = sai da loja, 08:00 às 18:00;
--   * roteiro_aplicacoes registro de cada roteiro aplicado, com o horário/técnico de ANTES e DEPOIS de cada atividade (para desfazer);
--   * roteiro_aplicar    grava o roteiro (tudo ou nada; recusa se a agenda mudou desde o cálculo);
--   * roteiro_desfazer   volta as atividades ao que eram (as que mudaram de novo depois ficam como estão).
-- As regras da agenda continuam valendo ao aplicar (bloqueio de período, ordem de execução, aviso ao técnico).
--
-- Para REMOVER tudo: supabase/reverter/remover_roteirizacao.sql (as atividades ficam como estiverem).
-- Colar no SQL Editor do projeto BRV Control.
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- 1. Ponto de saída e jornada de cada técnico
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roteiro_tecnicos (
  employee_id UUID PRIMARY KEY REFERENCES public.employees(id) ON DELETE CASCADE,
  saida_endereco TEXT,
  saida_lat DOUBLE PRECISION CHECK (saida_lat BETWEEN -90 AND 90),
  saida_lng DOUBLE PRECISION CHECK (saida_lng BETWEEN -180 AND 180),
  jornada_inicio TIME NOT NULL DEFAULT '08:00',
  jornada_fim TIME NOT NULL DEFAULT '18:00',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE SET NULL,
  CONSTRAINT roteiro_tecnicos_jornada CHECK (jornada_fim > jornada_inicio),
  CONSTRAINT roteiro_tecnicos_saida CHECK ((saida_lat IS NULL) = (saida_lng IS NULL))
);
DROP TRIGGER IF EXISTS set_updated_at ON public.roteiro_tecnicos;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.roteiro_tecnicos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.roteiro_tecnicos ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.roteiro_tecnicos FROM anon;
DROP POLICY IF EXISTS "Escritório lê" ON public.roteiro_tecnicos;
CREATE POLICY "Escritório lê" ON public.roteiro_tecnicos FOR SELECT TO authenticated
  USING ((SELECT public.eh_escritorio()));
DROP POLICY IF EXISTS "Escritório cria" ON public.roteiro_tecnicos;
CREATE POLICY "Escritório cria" ON public.roteiro_tecnicos FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.eh_escritorio()));
DROP POLICY IF EXISTS "Escritório altera" ON public.roteiro_tecnicos;
CREATE POLICY "Escritório altera" ON public.roteiro_tecnicos FOR UPDATE TO authenticated
  USING ((SELECT public.eh_escritorio())) WITH CHECK ((SELECT public.eh_escritorio()));
DROP POLICY IF EXISTS "Escritório exclui" ON public.roteiro_tecnicos;
CREATE POLICY "Escritório exclui" ON public.roteiro_tecnicos FOR DELETE TO authenticated
  USING ((SELECT public.eh_escritorio()));

-- ---------------------------------------------------------------------
-- 2. Roteiros aplicados (para desfazer)
--    itens = [{task_id, employee_antes, inicio_antes, fim_antes, employee_depois, inicio_depois, fim_depois}]
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roteiro_aplicacoes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dia DATE NOT NULL,
  itens JSONB NOT NULL,
  minutos_antes INTEGER,
  minutos_depois INTEGER,
  aplicado_por UUID DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE SET NULL,
  aplicado_por_nome TEXT,
  aplicado_em TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  desfeito_em TIMESTAMPTZ,
  desfeito_por_nome TEXT
);
CREATE INDEX IF NOT EXISTS roteiro_aplicacoes_dia_idx ON public.roteiro_aplicacoes (dia, aplicado_em DESC);

-- Leitura para o escritório; escrita só pelas funções abaixo
ALTER TABLE public.roteiro_aplicacoes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.roteiro_aplicacoes FROM anon;
DROP POLICY IF EXISTS "Escritório lê" ON public.roteiro_aplicacoes;
CREATE POLICY "Escritório lê" ON public.roteiro_aplicacoes FOR SELECT TO authenticated
  USING ((SELECT public.eh_escritorio()));

-- ---------------------------------------------------------------------
-- 3. Aplicar o roteiro: confere tudo antes e grava tudo de uma vez (ou nada)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.roteiro_aplicar(p_dia DATE, p_itens JSONB, p_minutos_antes INTEGER, p_minutos_depois INTEGER)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_item JSONB;
  v_t RECORD;
  v_emp UUID;
  v_ini TIMESTAMPTZ;
  v_fim TIMESTAMPTZ;
  v_id UUID;
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  IF p_dia IS NULL OR p_dia < public.hoje_local() THEN
    RAISE EXCEPTION 'Não dá para mudar o roteiro de um dia que já passou.' USING ERRCODE = '23514';
  END IF;
  IF p_itens IS NULL OR jsonb_typeof(p_itens) <> 'array' OR jsonb_array_length(p_itens) = 0 THEN
    RAISE EXCEPTION 'Nenhuma mudança para aplicar.' USING ERRCODE = '22023';
  END IF;
  IF jsonb_array_length(p_itens) > 300 THEN
    RAISE EXCEPTION 'Mudanças demais de uma vez.' USING ERRCODE = '22023';
  END IF;
  IF (SELECT count(DISTINCT x->>'task_id') FROM jsonb_array_elements(p_itens) x) <> jsonb_array_length(p_itens) THEN
    RAISE EXCEPTION 'Atividade repetida no roteiro.' USING ERRCODE = '22023';
  END IF;

  -- 1ª passada: trava e confere cada atividade (a agenda não pode ter mudado desde o cálculo)
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_itens) LOOP
    SELECT t.id, t.status, t.employee_id, t.scheduled_start, t.scheduled_end, so.number
      INTO v_t
      FROM public.tasks t
      JOIN public.service_orders so ON so.id = t.service_order_id
     WHERE t.id = (v_item->>'task_id')::uuid
       FOR UPDATE OF t;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Uma das atividades não existe mais. Calcule o roteiro de novo.' USING ERRCODE = 'P0002';
    END IF;
    IF v_t.status <> 'agendada'
       OR v_t.employee_id IS DISTINCT FROM (v_item->>'employee_antes')::uuid
       OR v_t.scheduled_start IS DISTINCT FROM (v_item->>'inicio_antes')::timestamptz
       OR v_t.scheduled_end IS DISTINCT FROM (v_item->>'fim_antes')::timestamptz THEN
      RAISE EXCEPTION 'A agenda da OS % mudou depois do cálculo. Calcule o roteiro de novo.', v_t.number
        USING ERRCODE = '40001';
    END IF;

    v_emp := (v_item->>'employee_depois')::uuid;
    v_ini := (v_item->>'inicio_depois')::timestamptz;
    v_fim := (v_item->>'fim_depois')::timestamptz;
    IF v_emp IS NULL OR v_ini IS NULL OR v_fim IS NULL OR v_fim <= v_ini THEN
      RAISE EXCEPTION 'Horário inválido para a OS %.', v_t.number USING ERRCODE = '22023';
    END IF;
    IF (v_ini AT TIME ZONE 'America/Sao_Paulo')::date <> p_dia THEN
      RAISE EXCEPTION 'A OS % sairia do dia do roteiro.', v_t.number USING ERRCODE = '22023';
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.employees e WHERE e.id = v_emp AND e.active AND e.role = 'tecnico') THEN
      RAISE EXCEPTION 'Técnico inválido para a OS %.', v_t.number USING ERRCODE = '22023';
    END IF;
  END LOOP;

  -- 2ª passada: grava (os triggers da agenda continuam valendo: bloqueio, aviso ao técnico...)
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_itens) LOOP
    UPDATE public.tasks
       SET employee_id = (v_item->>'employee_depois')::uuid,
           scheduled_start = (v_item->>'inicio_depois')::timestamptz,
           scheduled_end = (v_item->>'fim_depois')::timestamptz
     WHERE id = (v_item->>'task_id')::uuid;
  END LOOP;

  INSERT INTO public.roteiro_aplicacoes (dia, itens, minutos_antes, minutos_depois, aplicado_por, aplicado_por_nome)
  VALUES (p_dia, p_itens, p_minutos_antes, p_minutos_depois, auth.uid(),
          (SELECT p.full_name FROM public.profiles p WHERE p.id = auth.uid()))
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.roteiro_aplicar(DATE, JSONB, INTEGER, INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.roteiro_aplicar(DATE, JSONB, INTEGER, INTEGER) TO authenticated;

-- ---------------------------------------------------------------------
-- 4. Desfazer: volta cada atividade ao técnico/horário de antes, se ela ainda está como o roteiro deixou
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.roteiro_desfazer(p_id UUID)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_ap RECORD;
  v_item JSONB;
  v_t RECORD;
  v_ok INTEGER := 0;
  v_puladas TEXT[] := ARRAY[]::TEXT[];
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO v_ap FROM public.roteiro_aplicacoes WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Roteiro não encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF v_ap.desfeito_em IS NOT NULL THEN
    RAISE EXCEPTION 'Este roteiro já foi desfeito.' USING ERRCODE = '23514';
  END IF;
  IF v_ap.dia < public.hoje_local() THEN
    RAISE EXCEPTION 'O dia deste roteiro já passou.' USING ERRCODE = '23514';
  END IF;

  FOR v_item IN SELECT value FROM jsonb_array_elements(v_ap.itens) LOOP
    SELECT t.id, t.status, t.employee_id, t.scheduled_start, t.scheduled_end, so.number
      INTO v_t
      FROM public.tasks t
      JOIN public.service_orders so ON so.id = t.service_order_id
     WHERE t.id = (v_item->>'task_id')::uuid
       FOR UPDATE OF t;
    IF NOT FOUND THEN
      v_puladas := array_append(v_puladas, 'uma atividade excluída'::TEXT);
    ELSIF v_t.status <> 'agendada'
       OR v_t.employee_id IS DISTINCT FROM (v_item->>'employee_depois')::uuid
       OR v_t.scheduled_start IS DISTINCT FROM (v_item->>'inicio_depois')::timestamptz
       OR v_t.scheduled_end IS DISTINCT FROM (v_item->>'fim_depois')::timestamptz THEN
      v_puladas := array_append(v_puladas, format('OS %s (mudou depois do roteiro)', v_t.number));
    ELSE
      BEGIN
        UPDATE public.tasks
           SET employee_id = (v_item->>'employee_antes')::uuid,
               scheduled_start = (v_item->>'inicio_antes')::timestamptz,
               scheduled_end = (v_item->>'fim_antes')::timestamptz
         WHERE id = v_t.id;
        v_ok := v_ok + 1;
      EXCEPTION WHEN OTHERS THEN
        v_puladas := array_append(v_puladas, format('OS %s (%s)', v_t.number, SQLERRM));
      END;
    END IF;
  END LOOP;

  UPDATE public.roteiro_aplicacoes
     SET desfeito_em = NOW(),
         desfeito_por_nome = (SELECT p.full_name FROM public.profiles p WHERE p.id = auth.uid())
   WHERE id = p_id;
  RETURN jsonb_build_object('restauradas', v_ok, 'puladas', to_jsonb(v_puladas));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.roteiro_desfazer(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.roteiro_desfazer(UUID) TO authenticated;

COMMIT;
