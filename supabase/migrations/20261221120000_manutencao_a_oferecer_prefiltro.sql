-- =====================================================================
-- Manutenção a oferecer: ainda estourava o tempo limite (2026-12-21)
--
-- Medido com as tabelas reais num Postgres local: 18 s, dos quais 16 s no reconhecimento pelo nome. O planejador
-- empurrava o filtro "papel IS NOT NULL" para antes do DISTINCT e chamava papel_servico_manutencao (com unaccent,
-- ~0,24 ms por chamada) em cada um dos ~67 mil itens vendidos no SicWeb.
-- Agora: pré-filtro barato por expressão regular (só nomes que podem ser instalação/manutenção) e os nomes
-- distintos MATERIALIZED antes do reconhecimento. O resultado é o mesmo.
-- =====================================================================
BEGIN;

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
  IF NOT public.eh_escritorio() AND COALESCE(auth.role(), '') <> 'service_role' THEN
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
  ultimo AS (
    SELECT o.customer_id, MAX(o.dia) AS dia FROM os o GROUP BY 1
  ),
  -- Cada nome distinto passa uma vez só pelo reconhecimento (unaccent é caro)
  -- Pré-filtro barato (regex) e nomes distintos MATERIALIZED: o reconhecimento roda poucas vezes
  nomes_sicweb_distintos AS MATERIALIZED (
    SELECT DISTINCT i.produto_nome AS nome FROM public.sicweb_venda_itens i
     WHERE i.produto_nome ~* '(manut|instal|higieni|limpeza|pmoc|coloca)'
  ),
  nomes_sicweb AS MATERIALIZED (
    SELECT n.nome, public.papel_servico_manutencao(n.nome) AS papel FROM nomes_sicweb_distintos n
  ),
  nomes_control_distintos AS MATERIALIZED (
    SELECT DISTINCT si.name AS nome FROM public.sale_items si
     WHERE si.kind = 'servico' AND si.name ~* '(manut|instal|higieni|limpeza|pmoc|coloca)'
  ),
  nomes_control AS MATERIALIZED (
    SELECT n.nome, public.papel_servico_manutencao(n.nome) AS papel FROM nomes_control_distintos n
  ),
  eventos AS (
    SELECT o.customer_id, o.papel, o.dia, NULL::TEXT AS grupo, NULL::NUMERIC AS qtd
      FROM os o
     WHERE o.papel IS NOT NULL
    UNION ALL
    SELECT v.customer_id, ns.papel, v.data, 's' || v.controle, i.quantidade
      FROM public.sicweb_venda_itens i
      JOIN nomes_sicweb ns ON ns.nome = i.produto_nome AND ns.papel IS NOT NULL
      JOIN public.sicweb_vendas v ON v.controle = i.venda_controle
     WHERE NOT v.cancelada AND v.customer_id IS NOT NULL
    UNION ALL
    SELECT s.customer_id, nc.papel, (s.created_at AT TIME ZONE 'America/Sao_Paulo')::DATE, 'c' || s.id, si.quantity
      FROM public.sale_items si
      JOIN nomes_control nc ON nc.nome = si.name AND nc.papel IS NOT NULL
      JOIN public.sales s ON s.id = si.sale_id
     WHERE s.status = 'ativa' AND s.customer_id IS NOT NULL AND si.kind = 'servico'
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
         ul.dia,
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
    LEFT JOIN ultimo ul ON ul.customer_id = ca.customer_id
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

GRANT EXECUTE ON FUNCTION public.manutencao_a_oferecer(INT) TO service_role;

COMMIT;
