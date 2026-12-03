-- =====================================================================
-- Bloqueio de período do técnico na Linha do Tempo (2026-12-02, pedido do usuário).
--
-- O escritório escolhe, para cada técnico e dia, "Manhã", "Tarde" ou "Dia todo" bloqueado. Com o período
-- bloqueado, nenhuma atividade pode ser agendada para ele nesse período: nem criada, nem arrastada, nem passada
-- de outro técnico, nem reagendada (o banco recusa com a mensagem). Manhã = 00:00 a 12:00; tarde = 12:00 a 24:00
-- (horário de Niterói).
--   * Só se bloqueia período sem atividade em aberto (agendada, a caminho ou em execução): a mensagem lista as OS para
--     mover ou cancelar antes.
--   * Só hoje em diante. Um bloqueio por técnico e dia (trocar o período substitui).
--   * Scripts com service_role (importações) não são barrados, como nas outras regras da agenda.
--
-- Colar no SQL Editor do projeto BRV Control.
-- =====================================================================
BEGIN;

CREATE TABLE IF NOT EXISTS public.technician_blocks (
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  day DATE NOT NULL,
  period TEXT NOT NULL CHECK (period IN ('manha', 'tarde', 'dia')),
  created_by UUID DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (employee_id, day)
);
CREATE INDEX IF NOT EXISTS technician_blocks_dia_idx ON public.technician_blocks (day);

-- Leitura para o escritório; escrita só pela função bloqueio_definir
ALTER TABLE public.technician_blocks ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.technician_blocks FROM anon;
DROP POLICY IF EXISTS "Escritório lê" ON public.technician_blocks;
CREATE POLICY "Escritório lê" ON public.technician_blocks FOR SELECT TO authenticated
  USING ((SELECT public.eh_escritorio()));

-- Início e fim do período no horário de Niterói
CREATE OR REPLACE FUNCTION public.bloqueio_intervalo(p_dia DATE, p_periodo TEXT, OUT inicio TIMESTAMPTZ, OUT fim TIMESTAMPTZ)
LANGUAGE sql STABLE SET search_path = ''
AS $$
  SELECT ((p_dia + CASE WHEN p_periodo = 'tarde' THEN TIME '12:00' ELSE TIME '00:00' END) AT TIME ZONE 'America/Sao_Paulo'),
         (CASE WHEN p_periodo = 'manha' THEN p_dia + TIME '12:00' ELSE (p_dia + 1) + TIME '00:00' END) AT TIME ZONE 'America/Sao_Paulo';
$$;

-- Texto do período para as mensagens
CREATE OR REPLACE FUNCTION public.bloqueio_descricao(p_periodo TEXT)
RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT CASE p_periodo WHEN 'manha' THEN 'a manhã bloqueada' WHEN 'tarde' THEN 'a tarde bloqueada' ELSE 'o dia todo bloqueado' END;
$$;

-- Atividade agendada não entra em período bloqueado do técnico
CREATE OR REPLACE FUNCTION public.tasks_respeita_bloqueio()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  b RECORD;
  v_fim TIMESTAMPTZ;
  v_nome TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW;   -- scripts com service_role
  END IF;
  IF NEW.status <> 'agendada' OR NEW.employee_id IS NULL OR NEW.scheduled_start IS NULL THEN
    RETURN NEW;
  END IF;
  -- Atividade que já estava agendada no mesmo técnico e horário não é barrada (ex.: mudar só o título)
  IF TG_OP = 'UPDATE'
     AND OLD.status = 'agendada'
     AND NEW.employee_id IS NOT DISTINCT FROM OLD.employee_id
     AND NEW.scheduled_start IS NOT DISTINCT FROM OLD.scheduled_start
     AND NEW.scheduled_end IS NOT DISTINCT FROM OLD.scheduled_end THEN
    RETURN NEW;
  END IF;

  v_fim := coalesce(NEW.scheduled_end, NEW.scheduled_start + INTERVAL '1 minute');
  SELECT tb.day, tb.period INTO b
    FROM public.technician_blocks tb
   CROSS JOIN LATERAL public.bloqueio_intervalo(tb.day, tb.period) i
   WHERE tb.employee_id = NEW.employee_id
     AND tb.day BETWEEN (NEW.scheduled_start AT TIME ZONE 'America/Sao_Paulo')::date - 1
                    AND (v_fim AT TIME ZONE 'America/Sao_Paulo')::date
     AND NEW.scheduled_start < i.fim
     AND v_fim > i.inicio
   ORDER BY tb.day
   LIMIT 1;
  IF FOUND THEN
    SELECT e.name INTO v_nome FROM public.employees e WHERE e.id = NEW.employee_id;
    RAISE EXCEPTION '% está com % em %. Escolha outro horário ou outro técnico.',
      coalesce(v_nome, 'O técnico'), public.bloqueio_descricao(b.period), to_char(b.day, 'DD/MM')
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS tasks_respeita_bloqueio ON public.tasks;
CREATE TRIGGER tasks_respeita_bloqueio
  BEFORE INSERT OR UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.tasks_respeita_bloqueio();

-- Bloquear ou liberar (p_periodo NULL ou '' = liberar)
CREATE OR REPLACE FUNCTION public.bloqueio_definir(p_employee UUID, p_dia DATE, p_periodo TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_periodo TEXT := nullif(btrim(coalesce(p_periodo, '')), '');
  v_nome TEXT;
  v_lista TEXT;
  v_n INTEGER;
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  SELECT e.name INTO v_nome FROM public.employees e WHERE e.id = p_employee AND e.active;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Técnico não encontrado.' USING ERRCODE = 'P0002';
  END IF;

  IF v_periodo IS NULL THEN
    DELETE FROM public.technician_blocks WHERE employee_id = p_employee AND day = p_dia;
    RETURN;
  END IF;
  IF v_periodo NOT IN ('manha', 'tarde', 'dia') THEN
    RAISE EXCEPTION 'Período inválido.' USING ERRCODE = '22023';
  END IF;
  IF p_dia < public.hoje_local() THEN
    RAISE EXCEPTION 'Não dá para bloquear um dia que já passou.' USING ERRCODE = '23514';
  END IF;

  -- Período com atividade em aberto não se bloqueia: mova ou cancele antes
  SELECT count(*),
         string_agg(format('OS %s às %s', so.number, to_char(t.scheduled_start AT TIME ZONE 'America/Sao_Paulo', 'HH24:MI')), ', '
                    ORDER BY t.scheduled_start)
    INTO v_n, v_lista
    FROM public.tasks t
    JOIN public.service_orders so ON so.id = t.service_order_id
   CROSS JOIN LATERAL public.bloqueio_intervalo(p_dia, v_periodo) i
   WHERE t.employee_id = p_employee
     AND t.status IN ('agendada', 'em_deslocamento', 'em_execucao')
     AND t.scheduled_start < i.fim
     AND coalesce(t.scheduled_end, t.scheduled_start + INTERVAL '1 minute') > i.inicio;
  IF v_n > 0 THEN
    RAISE EXCEPTION 'Não dá para bloquear: % tem % nesse período (%). Mova ou cancele antes.',
      v_nome, CASE WHEN v_n = 1 THEN '1 atividade' ELSE v_n || ' atividades' END, v_lista
      USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.technician_blocks (employee_id, day, period, created_by, created_by_name)
  VALUES (p_employee, p_dia, v_periodo, auth.uid(), (SELECT full_name FROM public.profiles WHERE id = auth.uid()))
  ON CONFLICT (employee_id, day) DO UPDATE
    SET period = EXCLUDED.period, created_by = EXCLUDED.created_by,
        created_by_name = EXCLUDED.created_by_name, created_at = NOW();
END;
$$;
REVOKE EXECUTE ON FUNCTION public.bloqueio_definir(UUID, DATE, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bloqueio_definir(UUID, DATE, TEXT) TO authenticated;

COMMIT;
