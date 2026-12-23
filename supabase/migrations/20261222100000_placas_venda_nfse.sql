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
-- Cadastro completo para a NFS-e (decisão do usuário, mesmo dia): o cliente de placas (técnico parceiro ou cliente final)
-- passa a apontar para um cliente do cadastro geral (board_clients.customer_id), com CPF/CNPJ, endereço com CEP e e-mail.
-- A venda da placa usa esse cliente, e a NFS-e sai identificada como nas outras vendas. Nada é obrigatório no cadastro:
-- a tela avisa o que falta na hora de receber (placa_tomador). Ligar ou completar depois atualiza a venda da placa enquanto
-- a NFS-e não foi emitida (placa_atualizar_tomador).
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

-- 3. Cliente de placas ligado ao cadastro geral (um cliente do cadastro para um cliente de placas)
ALTER TABLE public.board_clients ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES public.customers (id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS board_clients_customer_key ON public.board_clients (customer_id) WHERE customer_id IS NOT NULL;

-- Quem é o tomador da nota da placa: o cliente do cadastro (placa de campo, ou cliente de placas ligado) ou, sem ligação,
-- só o nome e o documento do cadastro das placas
CREATE OR REPLACE FUNCTION public.placa_tomador_dados(p_placa UUID)
RETURNS TABLE (customer_id UUID, nome TEXT, tipo TEXT, documento TEXT, documento_nota TEXT, address_id UUID, address_text TEXT,
               cep TEXT, email TEXT, board_client_id UUID)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
  b public.board_orders%ROWTYPE;
  k public.board_clients%ROWTYPE;
  v_cli UUID;
  v_doc_orc TEXT;
BEGIN
  SELECT * INTO b FROM public.board_orders o WHERE o.id = p_placa;
  IF NOT FOUND THEN RETURN; END IF;
  IF b.board_client_id IS NOT NULL THEN
    SELECT * INTO k FROM public.board_clients c WHERE c.id = b.board_client_id;
  END IF;
  v_cli := coalesce(b.customer_id, k.customer_id);
  v_doc_orc := nullif(upper(regexp_replace(coalesce(b.customer_document, ''), '[^0-9A-Za-z]', '', 'g')), '');
  IF v_cli IS NOT NULL THEN
    RETURN QUERY
    SELECT c.id, c.name, CASE WHEN c.person_type = 'PJ' THEN 'PJ' ELSE 'PF' END,
           nullif(btrim(coalesce(c.document, '')), ''),
           coalesce(nullif(btrim(coalesce(c.document, '')), ''), v_doc_orc),
           a.id, a.texto, a.cep, nullif(btrim(coalesce(c.email, '')), ''), b.board_client_id
      FROM public.customers c
      LEFT JOIN LATERAL (
        SELECT e.id,
               concat_ws(', ', nullif(e.street, ''), nullif(e.number, ''), nullif(e.complement, ''), nullif(e.district, ''), nullif(e.city, '')) AS texto,
               nullif(regexp_replace(coalesce(e.zip_code, ''), '[^0-9]', '', 'g'), '') AS cep
          FROM public.customer_addresses e
         WHERE e.customer_id = c.id AND e.active
         ORDER BY e.is_primary DESC, e.created_at LIMIT 1) a ON TRUE
     WHERE c.id = v_cli;
  ELSE
    RETURN QUERY
    SELECT NULL::uuid, coalesce(nullif(btrim(coalesce(k.name, '')), ''), 'Consumidor final'),
           CASE WHEN b.customer_person_type = 'PJ' THEN 'PJ' ELSE 'PF' END,
           coalesce(v_doc_orc, nullif(upper(regexp_replace(coalesce(k.document, ''), '[^0-9A-Za-z]', '', 'g')), '')),
           coalesce(v_doc_orc, nullif(upper(regexp_replace(coalesce(k.document, ''), '[^0-9A-Za-z]', '', 'g')), '')),
           NULL::uuid,
           coalesce(nullif(btrim(coalesce(b.customer_address, '')), ''), nullif(btrim(coalesce(k.address, '')), '')),
           NULL::text, NULL::text, b.board_client_id;
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.placa_tomador_dados(UUID) FROM PUBLIC, anon, authenticated;

-- 4. Gera a venda da placa (e recebe o que foi pago agora: sinal, total ou nada)
CREATE OR REPLACE FUNCTION public.placa_receber(p_placa UUID, p_total_cents BIGINT, p_pagamentos JSONB, p_data DATE DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  b public.board_orders%ROWTYPE;
  v_cat public.catalog_items%ROWTYPE;
  v_existente TEXT;
  v_id UUID; v_numero TEXT;
  t RECORD;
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

  -- Tomador: o cliente do cadastro geral (placa de campo ou cliente de placas ligado) ou só nome/documento das placas
  SELECT * INTO t FROM public.placa_tomador_dados(p_placa);
  IF b.service_order_id IS NOT NULL AND t.customer_id IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.service_orders o WHERE o.id = b.service_order_id AND o.customer_id = t.customer_id) THEN
    v_os := b.service_order_id;
  END IF;

  v_vend := public.meu_funcionario_id();
  SELECT e.name INTO v_vend_nome FROM public.employees e WHERE e.id = v_vend;

  -- Descrição que vai para a NFS-e (nunca "mão de obra", orientação do contador)
  v_item := left(format('%s - %s %s, código %s (placa %s)',
                        CASE WHEN b.no_defect_found THEN 'Avaliação de placa eletrônica em bancada' ELSE 'Conserto de placa eletrônica' END,
                        btrim(b.equipment_type), btrim(b.brand_model), btrim(b.board_code), b.board_number), 300);

  INSERT INTO public.sales (origin_type, board_order_id, service_order_id, customer_id, customer_name, customer_person_type,
                            customer_document, invoice_document, address_id, address_text, seller_id, seller_name, notes,
                            services_subtotal_cents, total_cents)
  VALUES ('placa', p_placa, v_os, t.customer_id, t.nome, t.tipo,
          t.documento, t.documento_nota, t.address_id, nullif(btrim(coalesce(t.address_text, '')), ''), v_vend, v_vend_nome,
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

-- 5. A venda valendo da placa (para a tela da placa; quem não é de Vendas não lê a tabela sales)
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

-- 6. O que falta para a NFS-e identificar o cliente da placa (a tela avisa na hora de receber)
CREATE OR REPLACE FUNCTION public.placa_tomador(p_placa UUID)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  t RECORD;
  v_falta TEXT[] := ARRAY[]::TEXT[];
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO t FROM public.placa_tomador_dados(p_placa);
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Placa não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF t.customer_id IS NULL THEN
    v_falta := array_append(v_falta, 'cadastro');
  END IF;
  IF t.documento_nota IS NULL OR length(t.documento_nota) NOT IN (11, 14) THEN
    v_falta := array_append(v_falta, 'documento');
  END IF;
  IF t.cep IS NULL OR length(t.cep) <> 8 THEN
    v_falta := array_append(v_falta, 'endereco');
  END IF;
  RETURN jsonb_build_object('customer_id', t.customer_id, 'board_client_id', t.board_client_id, 'nome', t.nome,
                            'documento', t.documento_nota, 'email', t.email, 'falta', to_jsonb(v_falta));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.placa_tomador(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.placa_tomador(UUID) TO authenticated;

-- Refaz o cliente da venda valendo da placa a partir do cadastro (só antes de emitir a NFS-e)
CREATE OR REPLACE FUNCTION public.placa_venda_aplica_tomador(p_placa UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_venda UUID;
BEGIN
  UPDATE public.sales s
     SET customer_id = t.customer_id, customer_name = t.nome, customer_person_type = t.tipo,
         customer_document = t.documento, invoice_document = t.documento_nota,
         address_id = t.address_id, address_text = nullif(btrim(coalesce(t.address_text, '')), '')
    FROM public.placa_tomador_dados(p_placa) t
   WHERE s.board_order_id = p_placa AND s.status = 'ativa'
     AND NOT EXISTS (SELECT 1 FROM public.sale_documents d WHERE d.sale_id = s.id AND d.status IN ('emitida', 'emitindo'))
  RETURNING s.id INTO v_venda;
  IF v_venda IS NOT NULL THEN
    PERFORM public.venda_atualiza_busca(v_venda);
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.placa_venda_aplica_tomador(UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.placa_atualizar_tomador(p_placa UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  PERFORM public.placa_venda_aplica_tomador(p_placa);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.placa_atualizar_tomador(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.placa_atualizar_tomador(UUID) TO authenticated;

-- 7. Ligar o cliente de placas a um cliente do cadastro (NULL = desligar); as vendas das placas dele ainda sem nota acompanham
CREATE OR REPLACE FUNCTION public.placa_cliente_ligar(p_cliente_placas UUID, p_customer UUID)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_outro TEXT;
  v_placa UUID;
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.board_clients WHERE id = p_cliente_placas) THEN
    RAISE EXCEPTION 'Cliente de placas não encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF p_customer IS NOT NULL THEN
    IF NOT EXISTS (SELECT 1 FROM public.customers WHERE id = p_customer) THEN
      RAISE EXCEPTION 'Cliente não encontrado no cadastro.' USING ERRCODE = 'P0002';
    END IF;
    SELECT k.name INTO v_outro FROM public.board_clients k WHERE k.customer_id = p_customer AND k.id <> p_cliente_placas;
    IF v_outro IS NOT NULL THEN
      RAISE EXCEPTION 'Este cliente do cadastro já está ligado ao cliente de placas "%".', v_outro USING ERRCODE = '23505';
    END IF;
  END IF;
  UPDATE public.board_clients SET customer_id = p_customer WHERE id = p_cliente_placas;
  FOR v_placa IN SELECT o.id FROM public.board_orders o WHERE o.board_client_id = p_cliente_placas LOOP
    PERFORM public.placa_venda_aplica_tomador(v_placa);
  END LOOP;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.placa_cliente_ligar(UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.placa_cliente_ligar(UUID, UUID) TO authenticated;

-- Cria o cliente no cadastro geral a partir do cliente de placas (nome, telefone como contato principal, CPF/CNPJ válido) e liga.
-- Se o CPF/CNPJ já está no cadastro, liga a esse cliente. Devolve o id do cliente (a tela abre o cadastro para completar).
CREATE OR REPLACE FUNCTION public.placa_cliente_criar_cadastro(p_cliente_placas UUID)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  k public.board_clients%ROWTYPE;
  v_doc TEXT;
  v_id UUID;
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO k FROM public.board_clients WHERE id = p_cliente_placas FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cliente de placas não encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF k.customer_id IS NOT NULL THEN
    RETURN k.customer_id;
  END IF;
  v_doc := nullif(upper(regexp_replace(coalesce(k.document, ''), '[^0-9A-Za-z]', '', 'g')), '');
  IF v_doc IS NOT NULL AND NOT ((k.person_type = 'PF' AND v_doc ~ '^[0-9]{11}$') OR (k.person_type = 'PJ' AND v_doc ~ '^[0-9A-Z]{12}[0-9]{2}$')) THEN
    v_doc := NULL;   -- documento incompleto não impede criar; completa-se no cadastro
  END IF;
  IF v_doc IS NOT NULL THEN
    SELECT c.id INTO v_id FROM public.customers c WHERE c.document = v_doc;
  END IF;
  IF v_id IS NULL THEN
    INSERT INTO public.customers (person_type, name, document, notes)
    VALUES (k.person_type, btrim(k.name), v_doc,
            CASE WHEN k.kind = 'instalador' THEN 'Técnico parceiro das placas (cadastro criado a partir de Placas > Clientes).'
                 ELSE 'Cliente das placas (cadastro criado a partir de Placas > Clientes).' END)
    RETURNING id INTO v_id;
    INSERT INTO public.customer_contacts (customer_id, name, phone, is_primary)
    VALUES (v_id, btrim(k.name), btrim(k.phone), TRUE);
  END IF;
  PERFORM public.placa_cliente_ligar(p_cliente_placas, v_id);
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.placa_cliente_criar_cadastro(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.placa_cliente_criar_cadastro(UUID) TO authenticated;

-- Clientes do cadastro que podem ser o mesmo (mesmo telefone, mesmo CPF/CNPJ ou mesmo nome), para ligar sem duplicar
CREATE OR REPLACE FUNCTION public.placa_cliente_sugestoes(p_cliente_placas UUID)
RETURNS TABLE (customer_id UUID, nome TEXT, telefone TEXT, documento TEXT, endereco TEXT, motivo TEXT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
#variable_conflict use_column
DECLARE
  k public.board_clients%ROWTYPE;
  v_tel TEXT;
  v_doc TEXT;
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO k FROM public.board_clients WHERE id = p_cliente_placas;
  IF NOT FOUND THEN RETURN; END IF;
  v_tel := right(regexp_replace(coalesce(k.phone, ''), '[^0-9]', '', 'g'), 8);
  v_doc := nullif(upper(regexp_replace(coalesce(k.document, ''), '[^0-9A-Za-z]', '', 'g')), '');
  RETURN QUERY
  WITH achados AS (
    SELECT c.id, 'mesmo CPF/CNPJ'::text AS motivo, 1 AS ordem FROM public.customers c WHERE v_doc IS NOT NULL AND c.document = v_doc
    UNION ALL
    SELECT c.id, 'mesmo telefone', 2 FROM public.customers c
     WHERE length(v_tel) = 8 AND right(regexp_replace(coalesce(c.phone, ''), '[^0-9]', '', 'g'), 8) = v_tel
    UNION ALL
    SELECT ct.customer_id, 'mesmo telefone', 2 FROM public.customer_contacts ct
     WHERE length(v_tel) = 8 AND right(regexp_replace(coalesce(ct.phone, ''), '[^0-9]', '', 'g'), 8) = v_tel
    UNION ALL
    SELECT c.id, 'mesmo nome', 3 FROM public.customers c WHERE c.busca LIKE public.sem_acento(btrim(k.name)) || '%'
  ), unicos AS (
    SELECT DISTINCT ON (a.id) a.id, a.motivo, a.ordem FROM achados a ORDER BY a.id, a.ordem
  )
  SELECT c.id, c.name, c.phone, c.document,
         (SELECT concat_ws(', ', nullif(e.street, ''), nullif(e.number, ''), nullif(e.district, ''), nullif(e.city, ''))
            FROM public.customer_addresses e WHERE e.customer_id = c.id AND e.active ORDER BY e.is_primary DESC, e.created_at LIMIT 1),
         u.motivo
    FROM unicos u JOIN public.customers c ON c.id = u.id
   WHERE c.active
   ORDER BY u.ordem, c.name
   LIMIT 10;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.placa_cliente_sugestoes(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.placa_cliente_sugestoes(UUID) TO authenticated;

-- 8. unir_clientes leva a ligação do cliente de placas para o principal (se o principal ainda não tem uma)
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
  IF position('board_clients' IN v_def) = 0 THEN
    EXECUTE replace(v_def, v_marca,
      '    UPDATE public.board_clients SET customer_id = p_principal' || E'\n' ||
      '     WHERE id = (SELECT y.id FROM public.board_clients y WHERE y.customer_id = ANY (p_duplicados) ORDER BY y.created_at LIMIT 1)' || E'\n' ||
      '       AND NOT EXISTS (SELECT 1 FROM public.board_clients x WHERE x.customer_id = p_principal);' || E'\n' ||
      '    UPDATE public.board_clients SET customer_id = NULL WHERE customer_id = ANY (p_duplicados);' || E'\n\n' || v_marca);
  END IF;
END
$unir$;

COMMIT;
