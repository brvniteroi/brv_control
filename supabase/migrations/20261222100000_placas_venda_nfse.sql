-- =====================================================================
-- Conserto de placa recebido por VENDA (para emitir a NFS-e) — 2026-12-22, pedido do usuário
--
-- Antes: na entrega da placa só se gravava o "valor cobrado" em board_finance (só o Braulio via); o dinheiro não passava
-- pelo caixa nem pelos bancos e não havia de onde emitir a nota. Agora a placa gera uma VENDA (origem 'placa'):
--   * um item de serviço "Conserto de placa eletrônica - <aparelho> <marca/modelo>, código <código> (placa OS-...)"
--     (placa sem defeito: "Avaliação de placa eletrônica em bancada"), ligado ao serviço do catálogo SRV-PLACA,
--     que tem o código fiscal da NFS-e (o mesmo da manutenção: 14.01.01, até o contador responder as perguntas 1/5 e 25);
--   * os pagamentos entram no caixa e nos bancos pela mesma função das vendas (venda_lancar_pagamentos: tarifa do cartão,
--     prazo da maquininha, troco);
--   * a NFS-e sai pela venda, como nas outras (Vendas > venda > Notas fiscais);
--   * o valor cobrado da placa (board_finance) passa a ser o total da venda, para o Financeiro das placas seguir igual.
-- Sinal de 50% (orçamento acima de R$ 250, decisão do usuário): a venda é criada com o total do orçamento e o sinal
-- como 1º pagamento; fica "a receber" até a entrega, quando se recebe o saldo (venda_receber). Uma venda valendo por placa.
-- Quem pode: admin/escritório (as placas) com nível financeiro caixa ou completo (os pagamentos).
-- Venda cancelada (estorno pelo próprio Vendas) libera a placa para gerar outra.
--
-- Colar no SQL Editor do Supabase (tudo numa transação: se der erro, nada é aplicado).
-- =====================================================================
BEGIN;

-- 1. A venda conhece a placa
ALTER TABLE public.sales ADD COLUMN IF NOT EXISTS board_order_id UUID REFERENCES public.board_orders (id) ON DELETE RESTRICT;
ALTER TABLE public.sales DROP CONSTRAINT IF EXISTS sales_origin_type_check;
ALTER TABLE public.sales ADD CONSTRAINT sales_origin_type_check CHECK (origin_type IN ('balcao', 'orcamento', 'os', 'placa'));
ALTER TABLE public.sales DROP CONSTRAINT IF EXISTS sales_placa_origem;
ALTER TABLE public.sales ADD CONSTRAINT sales_placa_origem CHECK ((origin_type = 'placa') = (board_order_id IS NOT NULL));
CREATE UNIQUE INDEX IF NOT EXISTS sales_placa_key ON public.sales (board_order_id) WHERE board_order_id IS NOT NULL AND status = 'ativa';

-- 2. Serviço do catálogo para a NFS-e da placa. Código fiscal copiado do "Serviço de manutenção e conserto de
--    ar-condicionado" (o que a BRV já usa em 14.01.01); sem ele (banco novo), os valores da parametrização de 27/11.
INSERT INTO public.catalog_items (code, name, kind, unit, category, sale_price_cents, service_code, nbs_code, operation_indicator,
                                  type_reviewed, notes)
SELECT 'SRV-PLACA', 'Conserto de placa eletrônica', 'servico', 'SRV', 'Placas', 0,
       coalesce(m.service_code, '140101'), coalesce(m.nbs_code, '101063200'), coalesce(m.operation_indicator, '050102'), TRUE,
       'Usado pelas Placas ao gerar a venda do conserto (o nome da linha na venda traz a placa). Não excluir nem mudar o código SRV-PLACA.'
  FROM (SELECT 1) x
  LEFT JOIN LATERAL (
    SELECT c.service_code, c.nbs_code, c.operation_indicator FROM public.catalog_items c
     WHERE c.code = '2000000004846' AND c.service_code IS NOT NULL LIMIT 1) m ON TRUE
 WHERE NOT EXISTS (SELECT 1 FROM public.catalog_items c WHERE lower(btrim(c.code)) = 'srv-placa');

-- Os serviços de placa já cadastrados (vendidos no balcão/campo) ganham o mesmo código fiscal, se estiverem sem
UPDATE public.catalog_items c
   SET service_code = p.service_code, nbs_code = p.nbs_code, operation_indicator = p.operation_indicator
  FROM public.catalog_items p
 WHERE lower(btrim(p.code)) = 'srv-placa'
   AND c.kind = 'servico' AND c.id <> p.id
   AND c.service_code IS NULL AND c.nbs_code IS NULL AND c.operation_indicator IS NULL
   AND public.sem_acento(c.name) ~ '^(reparo em placa|troca de rele da placa|avaliacao de placa)';

-- 3. Gera a venda da placa (e recebe o que foi pago agora: sinal, total ou nada)
CREATE OR REPLACE FUNCTION public.placa_receber(p_placa UUID, p_total_cents BIGINT, p_pagamentos JSONB, p_data DATE DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  b public.board_orders%ROWTYPE;
  v_cat public.catalog_items%ROWTYPE;
  v_existente TEXT;
  v_id UUID; v_numero TEXT;
  v_nome TEXT; v_tipo TEXT; v_doc TEXT; v_doc_nota TEXT;
  v_end UUID; v_end_texto TEXT;
  v_os UUID;
  v_vend UUID; v_vend_nome TEXT;
  v_item TEXT;
  v_pago BIGINT;
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  IF public.nivel_financeiro() NOT IN ('caixa', 'completo') THEN
    RAISE EXCEPTION 'Seu usuário não tem acesso ao financeiro para receber.' USING ERRCODE = '42501';
  END IF;
  IF p_total_cents IS NULL OR p_total_cents <= 0 THEN
    RAISE EXCEPTION 'Informe o valor do conserto.' USING ERRCODE = '23514';
  END IF;

  SELECT * INTO b FROM public.board_orders WHERE id = p_placa FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Placa não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF b.cancelled_entry THEN
    RAISE EXCEPTION 'Esta entrada foi cancelada.' USING ERRCODE = '23514';
  END IF;
  SELECT s.number INTO v_existente FROM public.sales s WHERE s.board_order_id = p_placa AND s.status = 'ativa';
  IF v_existente IS NOT NULL THEN
    RAISE EXCEPTION 'Esta placa já tem a venda %. Receba o saldo por ela (ou cancele-a em Vendas para gerar outra).', v_existente
      USING ERRCODE = '23514';
  END IF;

  SELECT * INTO v_cat FROM public.catalog_items c WHERE lower(btrim(c.code)) = 'srv-placa' LIMIT 1;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Falta no catálogo o serviço SRV-PLACA (Conserto de placa eletrônica).' USING ERRCODE = 'P0002';
  END IF;

  -- Cliente: do Control (placa retirada em campo) ou do cadastro das placas (sem cadastro no Control: só nome e documento)
  IF b.customer_id IS NOT NULL THEN
    SELECT c.name, c.person_type, c.document INTO v_nome, v_tipo, v_doc FROM public.customers c WHERE c.id = b.customer_id;
    SELECT a.id, concat_ws(', ', nullif(a.street, ''), nullif(a.number, ''), nullif(a.complement, ''), nullif(a.district, ''), nullif(a.city, ''))
      INTO v_end, v_end_texto
      FROM public.customer_addresses a WHERE a.customer_id = b.customer_id AND a.active
     ORDER BY a.is_primary DESC, a.created_at LIMIT 1;
    IF b.service_order_id IS NOT NULL AND EXISTS (SELECT 1 FROM public.service_orders o WHERE o.id = b.service_order_id AND o.customer_id = b.customer_id) THEN
      v_os := b.service_order_id;
    END IF;
    v_doc_nota := coalesce(nullif(btrim(coalesce(b.customer_document, '')), ''), v_doc);
  ELSE
    SELECT k.name, k.document, k.address INTO v_nome, v_doc, v_end_texto FROM public.board_clients k WHERE k.id = b.board_client_id;
    v_tipo := b.customer_person_type;
    v_doc_nota := coalesce(nullif(btrim(coalesce(b.customer_document, '')), ''), nullif(btrim(coalesce(v_doc, '')), ''));
    v_doc := v_doc_nota;
    v_end_texto := coalesce(nullif(btrim(coalesce(b.customer_address, '')), ''), nullif(btrim(coalesce(v_end_texto, '')), ''));
  END IF;
  v_nome := coalesce(nullif(btrim(coalesce(v_nome, '')), ''), 'Consumidor final');
  v_tipo := CASE WHEN v_tipo = 'PJ' THEN 'PJ' ELSE 'PF' END;

  v_vend := public.meu_funcionario_id();
  SELECT e.name INTO v_vend_nome FROM public.employees e WHERE e.id = v_vend;

  -- Descrição que vai para a NFS-e (nunca "mão de obra", orientação do contador)
  v_item := left(format('%s - %s %s, código %s (placa %s)',
                        CASE WHEN b.no_defect_found THEN 'Avaliação de placa eletrônica em bancada' ELSE 'Conserto de placa eletrônica' END,
                        btrim(b.equipment_type), btrim(b.brand_model), btrim(b.board_code), b.board_number), 300);

  INSERT INTO public.sales (origin_type, board_order_id, service_order_id, customer_id, customer_name, customer_person_type,
                            customer_document, invoice_document, address_id, address_text, seller_id, seller_name, notes,
                            services_subtotal_cents, total_cents)
  VALUES ('placa', p_placa, v_os, b.customer_id, v_nome, v_tipo,
          v_doc, v_doc_nota, v_end, nullif(btrim(coalesce(v_end_texto, '')), ''), v_vend, v_vend_nome,
          'Conserto da placa ' || b.board_number,
          p_total_cents, p_total_cents)
  RETURNING id, number INTO v_id, v_numero;

  INSERT INTO public.sale_items (sale_id, catalog_item_id, is_custom, kind, code, name, unit, quantity,
                                 unit_price_cents, discount_mode, discount_input, discount_cents, total_cents, sort_order)
  VALUES (v_id, v_cat.id, FALSE, 'servico', v_cat.code, v_item, 'SRV', 1, p_total_cents, 'valor', 0, 0, p_total_cents, 1);

  INSERT INTO public.sale_documents (sale_id, "group", model, amount_cents) VALUES (v_id, 'servicos', 'nfse', p_total_cents);

  PERFORM public.venda_evento(v_id, format('Venda %s gerada pela placa %s (%s).', v_numero, b.board_number, public.formatar_reais(p_total_cents)));
  v_pago := public.venda_lancar_pagamentos(v_id, coalesce(p_pagamentos, '[]'::jsonb), p_data);

  -- O Financeiro das placas segue lendo o valor cobrado
  INSERT INTO public.board_finance (board_order_id, charged_amount) VALUES (p_placa, round(p_total_cents / 100.0, 2))
  ON CONFLICT (board_order_id) DO UPDATE SET charged_amount = EXCLUDED.charged_amount;

  INSERT INTO public.board_events (board_order_id, event_type, note)
  VALUES (p_placa, 'nota', format('Venda %s gerada: %s, recebido %s%s.', v_numero, public.formatar_reais(p_total_cents),
                                  public.formatar_reais(v_pago),
                                  CASE WHEN v_pago < p_total_cents THEN ', falta ' || public.formatar_reais(p_total_cents - v_pago) ELSE '' END));

  PERFORM public.venda_atualiza_busca(v_id);
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.placa_receber(UUID, BIGINT, JSONB, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.placa_receber(UUID, BIGINT, JSONB, DATE) TO authenticated;

-- 4. A venda valendo da placa (para a tela da placa; quem não é de Vendas não lê a tabela sales)
CREATE OR REPLACE FUNCTION public.placa_venda(p_placa UUID)
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT CASE WHEN NOT public.eh_escritorio() THEN NULL ELSE (
    SELECT jsonb_build_object(
             'id', s.id, 'number', s.number, 'total_cents', s.total_cents, 'paid_cents', s.paid_cents,
             'created_at', s.created_at,
             'nfse_status', d.status, 'nfse_number', d.number)
      FROM public.sales s
      LEFT JOIN public.sale_documents d ON d.sale_id = s.id AND d."group" = 'servicos'
     WHERE s.board_order_id = p_placa AND s.status = 'ativa'
     LIMIT 1) END;
$$;
REVOKE EXECUTE ON FUNCTION public.placa_venda(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.placa_venda(UUID) TO authenticated;

COMMIT;
