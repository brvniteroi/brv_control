-- =====================================================================
-- Manutenção a oferecer (2026-12-21, pedido do usuário)
--
-- Fora da temporada de calor a BRV quer oferecer manutenção a quem instalou ou fez a última manutenção há um ano ou mais.
-- O relatório junta, por cliente, a última instalação e a última manutenção de ar-condicionado vindas de:
--   - OS concluídas, pelo tipo de serviço (service_types.maintenance_role, editável em Cadastros > Tipos de serviço);
--   - vendas do SicWeb (histórico) e vendas do Control, pelo nome do serviço vendido.
-- Fica de fora: cliente inativo, com PMOC vigente ou com OS de instalação/manutenção em aberto.
--
-- Cada contato feito (WhatsApp, telefone...) fica registrado em maintenance_offers, com o resultado e a data de
-- retorno, para a equipe não ligar duas vezes para o mesmo cliente e saber quem pediu para retornar depois.
-- Leitura e escrita: escritório (admin e escritorio). Escrita só pela função manutencao_registrar_contato;
-- apagar um registro errado: quem registrou ou admin.
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- 1. Que nome de serviço conta como instalação ou manutenção de ar
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.papel_servico_manutencao(p_nome TEXT)
RETURNS TEXT
LANGUAGE sql IMMUTABLE PARALLEL SAFE SET search_path = ''
AS $$
  SELECT CASE
    WHEN n IS NULL OR n = '' THEN NULL
    WHEN n LIKE '%placa%' OR n LIKE 'orcamento%' OR n LIKE 'desinstal%' OR n LIKE 'limpeza de sistema%' OR n LIKE '%corretiva%' THEN NULL
    WHEN n LIKE 'manut%' OR n LIKE 'promo%manut%' OR n LIKE '%/ manut%' OR n LIKE '%/manut%' OR n = 'pmoc'
      OR n LIKE 'higieniza%' OR n LIKE 'limpeza%' THEN 'manutencao'
    WHEN n LIKE 'instala%' OR n LIKE 'm.o instal%' OR n LIKE 'finalizar instala%' OR n LIKE 'colocacao das maquinas%' THEN 'instalacao'
    ELSE NULL
  END
  FROM (SELECT public.sem_acento(btrim(p_nome)) AS n) x;
$$;

ALTER TABLE public.service_types
  ADD COLUMN IF NOT EXISTS maintenance_role TEXT CHECK (maintenance_role IN ('instalacao', 'manutencao'));

COMMENT ON COLUMN public.service_types.maintenance_role IS
  'Conta para o relatório Manutenção a oferecer: instalacao, manutencao ou NULL (não conta).';

-- Valores iniciais pelo nome (depois o escritório ajusta na tela de tipos de serviço)
UPDATE public.service_types
   SET maintenance_role = public.papel_servico_manutencao(name)
 WHERE maintenance_role IS NULL
   AND public.papel_servico_manutencao(name) IS NOT NULL;

-- ---------------------------------------------------------------------
-- 2. Contatos feitos com o cliente
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.maintenance_offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES public.customers (id) ON DELETE CASCADE,
  channel TEXT NOT NULL CHECK (channel IN ('whatsapp', 'telefone', 'outro')),
  result TEXT NOT NULL CHECK (result IN ('enviado', 'sem_resposta', 'agendou', 'nao_quer', 'retornar', 'numero_errado')),
  return_on DATE,
  notes TEXT CHECK (notes IS NULL OR char_length(notes) <= 1000),
  created_by UUID DEFAULT auth.uid() REFERENCES public.profiles (id) ON DELETE SET NULL,
  created_by_name TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT maintenance_offers_retorno CHECK (result <> 'retornar' OR return_on IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS maintenance_offers_cliente_idx ON public.maintenance_offers (customer_id, created_at DESC);

ALTER TABLE public.maintenance_offers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.maintenance_offers FROM anon, authenticated;
GRANT SELECT, DELETE ON public.maintenance_offers TO authenticated;

DROP POLICY IF EXISTS "Escritório lê" ON public.maintenance_offers;
CREATE POLICY "Escritório lê" ON public.maintenance_offers FOR SELECT TO authenticated
  USING ((SELECT public.eh_escritorio()));

DROP POLICY IF EXISTS "Autor ou admin apaga" ON public.maintenance_offers;
CREATE POLICY "Autor ou admin apaga" ON public.maintenance_offers FOR DELETE TO authenticated
  USING ((SELECT public.eh_escritorio()) AND (created_by = (SELECT auth.uid()) OR (SELECT public.eh_admin())));

CREATE OR REPLACE FUNCTION public.manutencao_registrar_contato(
  p_cliente UUID,
  p_canal TEXT,
  p_resultado TEXT,
  p_retorno DATE DEFAULT NULL,
  p_obs TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_id UUID;
  v_hoje DATE := (NOW() AT TIME ZONE 'America/Sao_Paulo')::DATE;
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão para registrar contato.' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.customers WHERE id = p_cliente) THEN
    RAISE EXCEPTION 'Cliente não encontrado.';
  END IF;
  IF p_resultado = 'retornar' AND p_retorno IS NULL THEN
    RAISE EXCEPTION 'Informe quando retornar o contato.';
  END IF;
  IF p_retorno IS NOT NULL AND p_retorno < v_hoje THEN
    RAISE EXCEPTION 'A data de retorno não pode ser no passado.';
  END IF;

  INSERT INTO public.maintenance_offers (customer_id, channel, result, return_on, notes, created_by, created_by_name, created_at)
  VALUES (
    p_cliente, p_canal, p_resultado,
    CASE WHEN p_resultado = 'retornar' THEN p_retorno END,
    NULLIF(btrim(p_obs), ''),
    auth.uid(),
    (SELECT full_name FROM public.profiles WHERE id = auth.uid()),
    clock_timestamp()  -- hora real do registro: dois contatos na mesma transação não empatam
  )
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.manutencao_registrar_contato(UUID, TEXT, TEXT, DATE, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.manutencao_registrar_contato(UUID, TEXT, TEXT, DATE, TEXT) TO authenticated;

-- ---------------------------------------------------------------------
-- 3. O relatório
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.manutencao_a_oferecer(p_meses INT DEFAULT 12)
RETURNS TABLE (
  customer_id UUID,
  nome TEXT,
  telefone TEXT,
  celular TEXT,
  bairro TEXT,
  cidade TEXT,
  ultima_manutencao DATE,
  ultima_instalacao DATE,
  referencia DATE,
  meses INT,
  motivo TEXT,
  atendimentos INT,
  aparelhos INT,
  ultimo_atendimento DATE,
  contato_em TIMESTAMPTZ,
  contato_canal TEXT,
  contato_resultado TEXT,
  contato_retorno DATE,
  contato_obs TEXT,
  contato_por TEXT,
  contatos INT
)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
  v_hoje DATE := (NOW() AT TIME ZONE 'America/Sao_Paulo')::DATE;
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  IF p_meses IS NULL OR p_meses < 1 OR p_meses > 240 THEN
    RAISE EXCEPTION 'Informe de 1 a 240 meses.';
  END IF;

  RETURN QUERY
  WITH tarefas AS (
    SELECT t.service_order_id, MAX(COALESCE(t.finished_at, t.scheduled_start)) AS fim
      FROM public.tasks t
     WHERE t.status = 'concluida'
     GROUP BY 1
  ),
  os AS (
    SELECT so.customer_id, st.maintenance_role AS papel,
           (COALESCE(ta.fim, so.completed_at, so.opened_at) AT TIME ZONE 'America/Sao_Paulo')::DATE AS dia
      FROM public.service_orders so
      LEFT JOIN public.service_types st ON st.id = so.service_type_id
      LEFT JOIN tarefas ta ON ta.service_order_id = so.id
     WHERE so.status = 'concluida'
  ),
  eventos AS (
    SELECT o.customer_id, o.papel, o.dia, NULL::TEXT AS grupo, NULL::NUMERIC AS qtd
      FROM os o
     WHERE o.papel IS NOT NULL
    UNION ALL
    SELECT v.customer_id, public.papel_servico_manutencao(i.produto_nome), v.data, 's' || v.controle, i.quantidade
      FROM public.sicweb_venda_itens i
      JOIN public.sicweb_vendas v ON v.controle = i.venda_controle
     WHERE NOT v.cancelada AND v.customer_id IS NOT NULL
       AND public.papel_servico_manutencao(i.produto_nome) IS NOT NULL
    UNION ALL
    SELECT s.customer_id, public.papel_servico_manutencao(si.name), (s.created_at AT TIME ZONE 'America/Sao_Paulo')::DATE,
           'c' || s.id, si.quantity
      FROM public.sale_items si
      JOIN public.sales s ON s.id = si.sale_id
     WHERE s.status = 'ativa' AND s.customer_id IS NOT NULL AND si.kind = 'servico'
       AND public.papel_servico_manutencao(si.name) IS NOT NULL
  ),
  resumo AS (
    SELECT e.customer_id,
           MAX(e.dia) FILTER (WHERE e.papel = 'manutencao') AS um,
           MAX(e.dia) FILTER (WHERE e.papel = 'instalacao') AS ui,
           COUNT(DISTINCT e.dia)::INT AS n
      FROM eventos e
     GROUP BY 1
  ),
  aparelhos AS (
    SELECT x.customer_id, MAX(x.q)::INT AS ap
      FROM (SELECT e.customer_id, e.grupo, SUM(e.qtd) AS q FROM eventos e WHERE e.grupo IS NOT NULL GROUP BY 1, 2) x
     GROUP BY 1
  ),
  candidatos AS (
    SELECT r.*, GREATEST(r.um, r.ui) AS ref
      FROM resumo r
     WHERE GREATEST(r.um, r.ui) <= (v_hoje - make_interval(months => p_meses))::DATE
  ),
  contato AS (
    SELECT DISTINCT ON (m.customer_id) m.customer_id, m.created_at, m.channel, m.result, m.return_on, m.notes, m.created_by_name,
           COUNT(*) OVER (PARTITION BY m.customer_id)::INT AS total
      FROM public.maintenance_offers m
     WHERE m.customer_id IN (SELECT ca.customer_id FROM candidatos ca)
     ORDER BY m.customer_id, m.created_at DESC
  )
  SELECT c.id,
         c.name,
         c.phone,
         COALESCE(
           CASE WHEN regexp_replace(COALESCE(c.phone, ''), '\D', '', 'g') ~ '^(55)?[1-9][0-9]9[0-9]{8}$' THEN c.phone END,
           (SELECT cc.phone FROM public.customer_contacts cc
             WHERE cc.customer_id = c.id
               AND regexp_replace(COALESCE(cc.phone, ''), '\D', '', 'g') ~ '^(55)?[1-9][0-9]9[0-9]{8}$'
             ORDER BY cc.is_primary DESC, cc.is_whatsapp DESC, cc.created_at
             LIMIT 1)
         ),
         ad.district,
         ad.city,
         ca.um,
         ca.ui,
         ca.ref,
         ((EXTRACT(YEAR FROM age(v_hoje, ca.ref)) * 12) + EXTRACT(MONTH FROM age(v_hoje, ca.ref)))::INT,
         CASE WHEN ca.um IS NULL OR ca.ui > ca.um THEN 'instalacao' ELSE 'manutencao' END,
         ca.n,
         ap.ap,
         (SELECT MAX(o.dia) FROM os o WHERE o.customer_id = c.id),
         ct.created_at,
         ct.channel,
         ct.result,
         ct.return_on,
         ct.notes,
         ct.created_by_name,
         COALESCE(ct.total, 0)
    FROM candidatos ca
    JOIN public.customers c ON c.id = ca.customer_id
    LEFT JOIN aparelhos ap ON ap.customer_id = ca.customer_id
    LEFT JOIN contato ct ON ct.customer_id = ca.customer_id
    LEFT JOIN LATERAL (
      SELECT a.district, a.city FROM public.customer_addresses a
       WHERE a.customer_id = c.id AND a.active
       ORDER BY a.is_primary DESC, a.created_at
       LIMIT 1
    ) ad ON TRUE
   WHERE c.active
     AND NOT EXISTS (SELECT 1 FROM public.pmoc_plans p WHERE p.customer_id = c.id AND p.status = 'vigente')
     AND NOT EXISTS (
       SELECT 1 FROM public.service_orders so
         JOIN public.service_types st ON st.id = so.service_type_id
        WHERE so.customer_id = c.id
          AND so.status IN ('agendada', 'em_andamento', 'impedida')
          AND st.maintenance_role IS NOT NULL
     )
   ORDER BY ca.ref DESC, c.name;
END;
$$;

REVOKE ALL ON FUNCTION public.manutencao_a_oferecer(INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.manutencao_a_oferecer(INT) TO authenticated;

-- ---------------------------------------------------------------------
-- 4. unir_clientes leva os contatos junto (sem isso, a trava dele recusa unir quem tem contato registrado)
-- ---------------------------------------------------------------------
DO $unir$
DECLARE
  v_def TEXT;
  v_marca TEXT := '    -- orçamentos e vendas do Control';
BEGIN
  SELECT pg_get_functiondef(p.oid) INTO v_def FROM pg_proc p
   WHERE p.pronamespace = 'public'::regnamespace AND p.proname = 'unir_clientes';
  IF v_def IS NULL OR position(v_marca IN v_def) = 0 THEN
    RAISE EXCEPTION 'unir_clientes não está como o esperado; nada foi alterado.';
  END IF;
  IF position('maintenance_offers' IN v_def) = 0 THEN
    EXECUTE replace(v_def, v_marca,
      '    UPDATE public.maintenance_offers SET customer_id = p_principal WHERE customer_id = ANY (p_duplicados);' || E'\n\n' || v_marca);
  END IF;
END
$unir$;

COMMIT;
