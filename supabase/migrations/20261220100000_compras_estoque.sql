-- =====================================================================
-- Compras (notas de compra), Estoque e Contas a pagar (2026-12-20).
--
-- Plano e decisões: docs/compras-estoque.md. Contrato das telas: src/types/compras.ts (telas do Gemini,
-- auditadas em docs/gemini/compras-estoque-auditoria.md).
--
-- Regras:
--   * Só o nível financeiro "completo" (admin sempre) lança nota, ajusta e conta estoque e mexe em contas a pagar.
--     O escritório consulta o saldo e as movimentações, sem custo.
--   * O saldo (catalog_items.stock_quantity) só muda por movimentação (stock_movements, imutável como o extrato):
--     entrada de nota, estorno de nota, saída por venda, estorno de venda, ajuste e contagem. Editar o saldo direto
--     no catálogo passa a ser recusado (scripts com service_role passam).
--   * A venda baixa o estoque sozinha (gatilho em sale_items) e o cancelamento devolve (gatilho em sales); as
--     funções venda_* não mudam. Saldo pode ficar negativo (aviso na tela, não bloqueia).
--   * Custo do item da nota = bruto − desconto + frete + seguro + outras + IPI + ICMS-ST (o Simples não aproveita
--     crédito de ICMS). Custo médio ponderado e último custo em catalog_item_costs (só nível completo lê).
--   * Pagar uma conta gera a saída no extrato (origem nova "conta_pagar"); estornar o pagamento estorna esse
--     movimento e reabre a conta.
--   * XML e PDF da nota NÃO vão para o banco: só os dados lidos (itens, totais, duplicatas).
--   * Relatório "Despesas do mês": saídas do extrato com categoria de despesa, sem estornos.
--
-- Colar no SQL Editor do projeto BRV Control. Depois, rodar supabase/verificacao/compras_estoque.sql.
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- 1. Apoio
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.compras_exige_completo()
RETURNS VOID
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF public.nivel_financeiro() <> 'completo' THEN
    RAISE EXCEPTION 'Só o acesso financeiro completo mexe em notas de compra, estoque e contas a pagar.' USING ERRCODE = '42501';
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.compras_exige_completo() FROM PUBLIC, anon, authenticated;

-- CPF/CNPJ só com dígitos
CREATE OR REPLACE FUNCTION public.so_digitos(p TEXT)
RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$ SELECT nullif(regexp_replace(coalesce(p, ''), '\D', '', 'g'), '') $$;

-- Situação do saldo (mesma regra de situacaoEstoque em regrasCompras.ts)
CREATE OR REPLACE FUNCTION public.estoque_situacao(p_qtd NUMERIC, p_minimo NUMERIC)
RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT CASE WHEN p_qtd < 0 THEN 'negativo'
              WHEN p_qtd = 0 THEN 'zerado'
              WHEN coalesce(p_minimo, 0) > 0 AND p_qtd <= p_minimo THEN 'baixo'
              ELSE 'ok' END;
$$;

-- Categoria padrão das compras (o nome pode mudar; o sistema acha pela chave)
UPDATE public.financial_categories SET system_key = 'compra_materiais'
 WHERE system_key IS NULL AND kind = 'despesa' AND lower(btrim(name)) = 'compra de materiais'
   AND NOT EXISTS (SELECT 1 FROM public.financial_categories WHERE system_key = 'compra_materiais');
INSERT INTO public.financial_categories (name, kind, system_key)
SELECT 'Compra de materiais', 'despesa', 'compra_materiais'
 WHERE NOT EXISTS (SELECT 1 FROM public.financial_categories WHERE system_key = 'compra_materiais')
   AND NOT EXISTS (SELECT 1 FROM public.financial_categories WHERE kind = 'despesa' AND lower(btrim(name)) = 'compra de materiais');

-- ---------------------------------------------------------------------
-- 2. Custo do produto: médio e última compra
-- ---------------------------------------------------------------------
ALTER TABLE public.catalog_item_costs ADD COLUMN IF NOT EXISTS average_cost_cents BIGINT CHECK (average_cost_cents IS NULL OR average_cost_cents >= 0);
ALTER TABLE public.catalog_item_costs ADD COLUMN IF NOT EXISTS last_purchase_cost_cents BIGINT CHECK (last_purchase_cost_cents IS NULL OR last_purchase_cost_cents >= 0);
ALTER TABLE public.catalog_item_costs ADD COLUMN IF NOT EXISTS last_purchase_date DATE;
-- O custo que já existia (do SicWeb ou digitado) vira o ponto de partida do custo médio
UPDATE public.catalog_item_costs SET average_cost_cents = cost_price_cents WHERE average_cost_cents IS NULL;

-- ---------------------------------------------------------------------
-- 3. Notas de compra
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.purchase_invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source TEXT NOT NULL CHECK (source IN ('focus', 'xml', 'manual')),
  status TEXT NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente', 'lancada', 'ignorada', 'cancelada_emissor')),
  manifestation TEXT NOT NULL DEFAULT 'nenhuma'
    CHECK (manifestation IN ('nenhuma', 'ciencia', 'confirmacao', 'desconhecimento', 'nao_realizada')),
  access_key TEXT CHECK (access_key IS NULL OR access_key ~ '^[0-9]{44}$'),
  model TEXT CHECK (model IS NULL OR model IN ('55', '65')),
  number TEXT NOT NULL CHECK (length(btrim(number)) > 0),
  series TEXT,
  issued_at TIMESTAMPTZ NOT NULL,
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  -- Emitente como veio na nota (não muda se o cadastro do fornecedor mudar)
  supplier_name TEXT NOT NULL,
  supplier_document TEXT,
  supplier_trade_name TEXT,
  supplier_state_registration TEXT,
  supplier_phone TEXT,
  supplier_address TEXT,
  -- Totais (ICMSTot)
  products_cents BIGINT NOT NULL DEFAULT 0,
  freight_cents BIGINT NOT NULL DEFAULT 0,
  insurance_cents BIGINT NOT NULL DEFAULT 0,
  other_cents BIGINT NOT NULL DEFAULT 0,
  discount_cents BIGINT NOT NULL DEFAULT 0,
  ipi_cents BIGINT NOT NULL DEFAULT 0,
  icms_st_cents BIGINT NOT NULL DEFAULT 0,
  total_cents BIGINT NOT NULL CHECK (total_cents >= 0),
  additional_info TEXT,
  has_items BOOLEAN NOT NULL DEFAULT FALSE,
  installments JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(installments) = 'array'),
  -- Avisos da leitura do XML (nota para outro CNPJ, sem protocolo, devolução...)
  warnings JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(warnings) = 'array'),
  status_reason TEXT,
  -- Focus (NF-e recebidas)
  focus_version BIGINT,
  focus_situation TEXT,
  issuer_cancelled_at TIMESTAMPTZ,
  -- Entrada
  entry_date DATE,
  category_id UUID REFERENCES public.financial_categories(id) ON DELETE RESTRICT,
  entered_at TIMESTAMPTZ,
  entered_by UUID,
  entered_by_name TEXT,
  created_by_name TEXT NOT NULL DEFAULT 'Sistema',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS purchase_invoices_chave_key ON public.purchase_invoices (access_key) WHERE access_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS purchase_invoices_emissao_idx ON public.purchase_invoices (issued_at DESC);
CREATE INDEX IF NOT EXISTS purchase_invoices_status_idx ON public.purchase_invoices (status, issued_at DESC);
CREATE INDEX IF NOT EXISTS purchase_invoices_fornecedor_idx ON public.purchase_invoices (supplier_id) WHERE supplier_id IS NOT NULL;
DROP TRIGGER IF EXISTS set_updated_at ON public.purchase_invoices;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.purchase_invoices
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE TABLE IF NOT EXISTS public.purchase_invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES public.purchase_invoices(id) ON DELETE CASCADE,
  line_number INTEGER NOT NULL CHECK (line_number > 0),
  supplier_code TEXT NOT NULL DEFAULT '',
  barcode TEXT,
  description TEXT NOT NULL,
  ncm TEXT,
  cfop TEXT,
  unit TEXT NOT NULL DEFAULT 'UN',
  quantity NUMERIC(15,4) NOT NULL CHECK (quantity > 0),
  unit_price_cents NUMERIC(18,4) NOT NULL DEFAULT 0 CHECK (unit_price_cents >= 0),
  gross_cents BIGINT NOT NULL DEFAULT 0,
  discount_cents BIGINT NOT NULL DEFAULT 0,
  freight_cents BIGINT NOT NULL DEFAULT 0,
  insurance_cents BIGINT NOT NULL DEFAULT 0,
  other_cents BIGINT NOT NULL DEFAULT 0,
  ipi_cents BIGINT NOT NULL DEFAULT 0,
  icms_st_cents BIGINT NOT NULL DEFAULT 0,
  total_cost_cents BIGINT NOT NULL DEFAULT 0 CHECK (total_cost_cents >= 0),
  -- Vínculo usado na entrada (na nota pendente, a sugestão é calculada na leitura)
  catalog_item_id UUID REFERENCES public.catalog_items(id) ON DELETE RESTRICT,
  action TEXT NOT NULL DEFAULT 'estoque' CHECK (action IN ('estoque', 'sem_estoque', 'ignorar')),
  conversion_factor NUMERIC(14,4) NOT NULL DEFAULT 1 CHECK (conversion_factor > 0),
  UNIQUE (invoice_id, line_number)
);
CREATE INDEX IF NOT EXISTS purchase_invoice_items_catalogo_idx ON public.purchase_invoice_items (catalog_item_id) WHERE catalog_item_id IS NOT NULL;

-- De-para lembrado: código do produto no fornecedor -> produto do catálogo
CREATE TABLE IF NOT EXISTS public.supplier_item_links (
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  supplier_code TEXT NOT NULL CHECK (length(btrim(supplier_code)) > 0),
  catalog_item_id UUID NOT NULL REFERENCES public.catalog_items(id) ON DELETE CASCADE,
  conversion_factor NUMERIC(14,4) NOT NULL DEFAULT 1 CHECK (conversion_factor > 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  PRIMARY KEY (supplier_id, supplier_code)
);

-- Última busca na Focus (uma linha só)
CREATE TABLE IF NOT EXISTS public.purchase_sync_state (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  last_version BIGINT NOT NULL DEFAULT 0,
  last_sync_at TIMESTAMPTZ
);
INSERT INTO public.purchase_sync_state (id) VALUES (TRUE) ON CONFLICT DO NOTHING;

-- ---------------------------------------------------------------------
-- 4. Contas a pagar
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payables (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  status TEXT NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta', 'paga', 'cancelada')),
  supplier_id UUID REFERENCES public.suppliers(id) ON DELETE RESTRICT,
  description TEXT NOT NULL CHECK (length(btrim(description)) > 0),
  document_ref TEXT,
  purchase_invoice_id UUID REFERENCES public.purchase_invoices(id) ON DELETE RESTRICT,
  category_id UUID NOT NULL REFERENCES public.financial_categories(id) ON DELETE RESTRICT,
  due_date DATE NOT NULL,
  amount_cents BIGINT NOT NULL CHECK (amount_cents > 0),
  installment_label TEXT,
  recurrence_group_id UUID,
  notes TEXT,
  paid_date DATE,
  paid_amount_cents BIGINT CHECK (paid_amount_cents IS NULL OR paid_amount_cents > 0),
  interest_cents BIGINT NOT NULL DEFAULT 0 CHECK (interest_cents >= 0),
  discount_cents BIGINT NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  payment_account_id UUID REFERENCES public.financial_accounts(id) ON DELETE RESTRICT,
  payment_method TEXT CHECK (payment_method IS NULL OR payment_method IN ('dinheiro', 'pix', 'debito', 'credito', 'boleto', 'transferencia', 'cheque')),
  movement_id UUID REFERENCES public.financial_movements(id) ON DELETE RESTRICT,
  cancel_reason TEXT,
  cancelled_at TIMESTAMPTZ,
  created_by UUID DEFAULT auth.uid(),
  created_by_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (status <> 'paga' OR (paid_date IS NOT NULL AND paid_amount_cents IS NOT NULL AND movement_id IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS payables_vencimento_idx ON public.payables (status, due_date);
CREATE INDEX IF NOT EXISTS payables_nota_idx ON public.payables (purchase_invoice_id) WHERE purchase_invoice_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS payables_grupo_idx ON public.payables (recurrence_group_id) WHERE recurrence_group_id IS NOT NULL;
DROP TRIGGER IF EXISTS set_updated_at ON public.payables;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.payables
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Extrato: origem nova "conta_pagar" e a ligação com a conta (fica também no estorno)
ALTER TABLE public.financial_movements DROP CONSTRAINT IF EXISTS financial_movements_origin_type_check;
ALTER TABLE public.financial_movements ADD CONSTRAINT financial_movements_origin_type_check
  CHECK (origin_type IN ('venda', 'os', 'avulso', 'transferencia', 'caixa', 'tarifa_cartao', 'conta_pagar'));
ALTER TABLE public.financial_movements ADD COLUMN IF NOT EXISTS payable_id UUID REFERENCES public.payables(id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS financial_movements_conta_pagar_idx ON public.financial_movements (payable_id) WHERE payable_id IS NOT NULL;

-- ---------------------------------------------------------------------
-- 5. Movimentações de estoque (imutáveis)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stock_movements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  catalog_item_id UUID NOT NULL REFERENCES public.catalog_items(id) ON DELETE RESTRICT,
  kind TEXT NOT NULL CHECK (kind IN ('entrada_nota', 'estorno_nota', 'saida_venda', 'estorno_venda', 'ajuste', 'contagem')),
  quantity NUMERIC(14,3) NOT NULL,
  balance_after NUMERIC(14,3) NOT NULL,
  unit_cost_cents BIGINT,
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reference_label TEXT,
  purchase_invoice_id UUID REFERENCES public.purchase_invoices(id) ON DELETE RESTRICT,
  purchase_invoice_item_id UUID REFERENCES public.purchase_invoice_items(id) ON DELETE RESTRICT,
  sale_id UUID REFERENCES public.sales(id) ON DELETE RESTRICT,
  sale_item_id UUID REFERENCES public.sale_items(id) ON DELETE RESTRICT,
  reverses_movement_id UUID REFERENCES public.stock_movements(id) ON DELETE RESTRICT,
  reason TEXT,
  created_by UUID DEFAULT auth.uid(),
  created_by_name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp(),
  -- Só a contagem pode ter diferença zero (produto que passa a controlar estoque com o mesmo saldo)
  CHECK (quantity <> 0 OR kind = 'contagem')
);
CREATE UNIQUE INDEX IF NOT EXISTS stock_movements_estorno_key ON public.stock_movements (reverses_movement_id) WHERE reverses_movement_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS stock_movements_item_idx ON public.stock_movements (catalog_item_id, occurred_at DESC);
CREATE INDEX IF NOT EXISTS stock_movements_data_idx ON public.stock_movements (occurred_at DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS stock_movements_nota_idx ON public.stock_movements (purchase_invoice_id) WHERE purchase_invoice_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS stock_movements_venda_idx ON public.stock_movements (sale_id) WHERE sale_id IS NOT NULL;

CREATE OR REPLACE FUNCTION public.estoque_movimento_imutavel()
RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'Movimentação de estoque não se altera nem se apaga. Faça um ajuste.' USING ERRCODE = '23514';
END;
$$;
DROP TRIGGER IF EXISTS stock_movements_imutavel ON public.stock_movements;
CREATE TRIGGER stock_movements_imutavel BEFORE UPDATE OR DELETE ON public.stock_movements
  FOR EACH ROW EXECUTE FUNCTION public.estoque_movimento_imutavel();

-- ---------------------------------------------------------------------
-- 6. Segurança das tabelas novas: leitura só do nível completo; escrita só pelas funções
-- ---------------------------------------------------------------------
DO $rls$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['purchase_invoices', 'purchase_invoice_items', 'supplier_item_links', 'purchase_sync_state',
                           'payables', 'stock_movements'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM anon', t);
    EXECUTE format('DROP POLICY IF EXISTS "Financeiro completo lê" ON public.%I', t);
    EXECUTE format('CREATE POLICY "Financeiro completo lê" ON public.%I FOR SELECT TO authenticated USING ((SELECT public.nivel_financeiro()) = ''completo'')', t);
  END LOOP;
END
$rls$;

-- ---------------------------------------------------------------------
-- 7. O saldo só muda por movimentação
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.catalog_items_protege_saldo()
RETURNS TRIGGER
LANGUAGE plpgsql SET search_path = ''
AS $$
BEGIN
  -- Scripts com service_role (sem login) e as funções de estoque (marca da transação) passam
  IF auth.uid() IS NULL OR current_setting('app.estoque_movimento', TRUE) = 'on' THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF NEW.stock_quantity <> 0 THEN
      RAISE EXCEPTION 'O saldo de um produto novo começa em zero. Lance pela nota de compra ou pela contagem (menu Estoque).' USING ERRCODE = '23514';
    END IF;
    RETURN NEW;
  END IF;
  IF NEW.stock_quantity IS DISTINCT FROM OLD.stock_quantity THEN
    RAISE EXCEPTION 'O saldo do estoque só muda pela nota de compra, pela venda, por ajuste ou pela contagem (menu Estoque).' USING ERRCODE = '23514';
  END IF;
  IF OLD.controls_stock AND NOT NEW.controls_stock AND OLD.stock_quantity <> 0 THEN
    RAISE EXCEPTION 'Este produto tem saldo em estoque (%). Zere pela contagem antes de deixar de controlar o estoque.', OLD.stock_quantity
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS catalog_items_protege_saldo ON public.catalog_items;
CREATE TRIGGER catalog_items_protege_saldo BEFORE INSERT OR UPDATE ON public.catalog_items
  FOR EACH ROW EXECUTE FUNCTION public.catalog_items_protege_saldo();

-- Grava uma movimentação e muda o saldo (trava o produto). Uso interno.
CREATE OR REPLACE FUNCTION public.estoque_movimentar(
  p_item UUID, p_tipo TEXT, p_qtd NUMERIC, p_custo BIGINT DEFAULT NULL, p_referencia TEXT DEFAULT NULL,
  p_motivo TEXT DEFAULT NULL, p_nota UUID DEFAULT NULL, p_nota_item UUID DEFAULT NULL,
  p_venda UUID DEFAULT NULL, p_venda_item UUID DEFAULT NULL, p_estorna UUID DEFAULT NULL,
  p_quando TIMESTAMPTZ DEFAULT NULL, p_ator TEXT DEFAULT NULL)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_saldo NUMERIC;
  v_id UUID;
BEGIN
  SELECT stock_quantity INTO v_saldo FROM public.catalog_items WHERE id = p_item FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produto não encontrado.' USING ERRCODE = 'P0002';
  END IF;
  v_saldo := round(v_saldo + round(p_qtd, 3), 3);
  PERFORM set_config('app.estoque_movimento', 'on', TRUE);
  UPDATE public.catalog_items SET stock_quantity = v_saldo, controls_stock = TRUE WHERE id = p_item;
  PERFORM set_config('app.estoque_movimento', 'off', TRUE);
  INSERT INTO public.stock_movements (catalog_item_id, kind, quantity, balance_after, unit_cost_cents, occurred_at,
                                      reference_label, purchase_invoice_id, purchase_invoice_item_id, sale_id, sale_item_id,
                                      reverses_movement_id, reason, created_by_name)
  VALUES (p_item, p_tipo, round(p_qtd, 3), v_saldo, p_custo, coalesce(p_quando, clock_timestamp()),
          p_referencia, p_nota, p_nota_item, p_venda, p_venda_item, p_estorna, nullif(btrim(coalesce(p_motivo, '')), ''),
          coalesce(p_ator, public.vendas_ator_nome()))
  RETURNING id INTO v_id;
  RETURN v_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.estoque_movimentar(UUID, TEXT, NUMERIC, BIGINT, TEXT, TEXT, UUID, UUID, UUID, UUID, UUID, TIMESTAMPTZ, TEXT)
  FROM PUBLIC, anon, authenticated;

-- Custo médio ponderado e último custo, na entrada de uma compra (antes de somar o saldo). Uso interno.
CREATE OR REPLACE FUNCTION public.estoque_custo_entrada(p_item UUID, p_qtd NUMERIC, p_custo BIGINT, p_data DATE, p_soma_estoque BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_saldo NUMERIC := 0;
  v_medio BIGINT;
  v_novo BIGINT;
BEGIN
  SELECT CASE WHEN controls_stock THEN greatest(stock_quantity, 0) ELSE 0 END INTO v_saldo
    FROM public.catalog_items WHERE id = p_item;
  SELECT coalesce(average_cost_cents, cost_price_cents) INTO v_medio FROM public.catalog_item_costs WHERE catalog_item_id = p_item;
  IF NOT p_soma_estoque OR v_medio IS NULL OR v_saldo + p_qtd <= 0 THEN
    v_novo := p_custo;
  ELSE
    v_novo := round((v_saldo * v_medio + p_qtd * p_custo) / (v_saldo + p_qtd));
  END IF;
  INSERT INTO public.catalog_item_costs (catalog_item_id, cost_price_cents, average_cost_cents, last_purchase_cost_cents, last_purchase_date)
  VALUES (p_item, p_custo, v_novo, p_custo, p_data)
  ON CONFLICT (catalog_item_id) DO UPDATE
    SET cost_price_cents = EXCLUDED.cost_price_cents, average_cost_cents = EXCLUDED.average_cost_cents,
        last_purchase_cost_cents = EXCLUDED.last_purchase_cost_cents,
        last_purchase_date = greatest(coalesce(public.catalog_item_costs.last_purchase_date, EXCLUDED.last_purchase_date), EXCLUDED.last_purchase_date);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.estoque_custo_entrada(UUID, NUMERIC, BIGINT, DATE, BOOLEAN) FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------
-- 8. A venda baixa o estoque; o cancelamento devolve
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.sale_items_baixa_estoque()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_controla BOOLEAN;
  v_custo BIGINT;
  v_numero TEXT;
BEGIN
  IF NEW.kind <> 'produto' OR NEW.catalog_item_id IS NULL THEN
    RETURN NEW;
  END IF;
  SELECT c.controls_stock INTO v_controla FROM public.catalog_items c WHERE c.id = NEW.catalog_item_id;
  IF NOT coalesce(v_controla, FALSE) THEN
    RETURN NEW;
  END IF;
  SELECT coalesce(average_cost_cents, cost_price_cents) INTO v_custo FROM public.catalog_item_costs WHERE catalog_item_id = NEW.catalog_item_id;
  SELECT number INTO v_numero FROM public.sales WHERE id = NEW.sale_id;
  PERFORM public.estoque_movimentar(NEW.catalog_item_id, 'saida_venda', -NEW.quantity, v_custo, v_numero,
                                    NULL, NULL, NULL, NEW.sale_id, NEW.id);
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS sale_items_baixa_estoque ON public.sale_items;
CREATE TRIGGER sale_items_baixa_estoque AFTER INSERT ON public.sale_items
  FOR EACH ROW EXECUTE FUNCTION public.sale_items_baixa_estoque();

CREATE OR REPLACE FUNCTION public.sales_devolve_estoque()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE m RECORD;
BEGIN
  IF NOT (OLD.status <> 'cancelada' AND NEW.status = 'cancelada') THEN
    RETURN NEW;
  END IF;
  FOR m IN
    SELECT s.* FROM public.stock_movements s
     WHERE s.sale_id = NEW.id AND s.kind = 'saida_venda'
       AND NOT EXISTS (SELECT 1 FROM public.stock_movements e WHERE e.reverses_movement_id = s.id)
     ORDER BY s.created_at
  LOOP
    PERFORM public.estoque_movimentar(m.catalog_item_id, 'estorno_venda', -m.quantity, m.unit_cost_cents, NEW.number,
                                      NEW.cancel_reason, NULL, NULL, NEW.id, m.sale_item_id, m.id);
  END LOOP;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS sales_devolve_estoque ON public.sales;
CREATE TRIGGER sales_devolve_estoque AFTER UPDATE OF status ON public.sales
  FOR EACH ROW EXECUTE FUNCTION public.sales_devolve_estoque();

-- ---------------------------------------------------------------------
-- 9. Notas de compra: leitura
-- ---------------------------------------------------------------------
-- Vínculo sugerido para um item: lembrado do mesmo fornecedor, senão pelo código de barras
CREATE OR REPLACE FUNCTION public.compra_vinculo_sugerido(p_fornecedor UUID, p_codigo TEXT, p_barras TEXT,
  OUT catalog_item_id UUID, OUT conversion_factor NUMERIC, OUT link_source TEXT)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  link_source := 'nenhum';
  conversion_factor := 1;
  IF p_fornecedor IS NOT NULL AND btrim(coalesce(p_codigo, '')) <> '' THEN
    SELECT l.catalog_item_id, l.conversion_factor INTO catalog_item_id, conversion_factor
      FROM public.supplier_item_links l
      JOIN public.catalog_items c ON c.id = l.catalog_item_id AND c.active
     WHERE l.supplier_id = p_fornecedor AND l.supplier_code = btrim(p_codigo);
    IF FOUND THEN
      link_source := 'lembrado';
      RETURN;
    END IF;
  END IF;
  conversion_factor := 1;
  IF btrim(coalesce(p_barras, '')) <> '' THEN
    SELECT c.id INTO catalog_item_id FROM public.catalog_items c
     WHERE c.barcode = btrim(p_barras) AND c.active AND c.kind = 'produto'
     ORDER BY c.created_at LIMIT 1;
    IF FOUND THEN
      link_source := 'codigo_barras';
      RETURN;
    END IF;
  END IF;
  catalog_item_id := NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.compra_vinculo_sugerido(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;

-- Conta a pagar em JSON (tipo Payable)
CREATE OR REPLACE FUNCTION public.conta_pagar_json(p_id UUID)
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT jsonb_build_object(
           'id', p.id, 'status', p.status, 'supplier_id', p.supplier_id, 'supplier_name', f.name,
           'description', p.description, 'document_ref', p.document_ref, 'purchase_invoice_id', p.purchase_invoice_id,
           'category_id', p.category_id, 'category_name', c.name, 'due_date', p.due_date, 'amount_cents', p.amount_cents,
           'installment_label', p.installment_label, 'recurrence_group_id', p.recurrence_group_id, 'notes', p.notes,
           'paid_date', p.paid_date, 'paid_amount_cents', p.paid_amount_cents, 'interest_cents', p.interest_cents,
           'discount_cents', p.discount_cents, 'payment_account_id', p.payment_account_id, 'payment_account_name', a.name,
           'payment_method', p.payment_method, 'movement_id', p.movement_id, 'cancel_reason', p.cancel_reason,
           'created_by_name', p.created_by_name, 'created_at', p.created_at)
    FROM public.payables p
    LEFT JOIN public.suppliers f ON f.id = p.supplier_id
    LEFT JOIN public.financial_categories c ON c.id = p.category_id
    LEFT JOIN public.financial_accounts a ON a.id = p.payment_account_id
   WHERE p.id = p_id;
$$;
REVOKE EXECUTE ON FUNCTION public.conta_pagar_json(UUID) FROM PUBLIC, anon, authenticated;

-- Nota em JSON (PurchaseInvoice; com p_detalhe, PurchaseInvoiceDetail)
CREATE OR REPLACE FUNCTION public.compra_nota_json(p_id UUID, p_detalhe BOOLEAN DEFAULT TRUE)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  n public.purchase_invoices%ROWTYPE;
  v_res JSONB;
  v_itens JSONB;
BEGIN
  SELECT * INTO n FROM public.purchase_invoices WHERE id = p_id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  v_res := jsonb_build_object(
    'id', n.id, 'source', n.source, 'status', n.status, 'manifestation', n.manifestation, 'access_key', n.access_key,
    'number', n.number, 'series', n.series, 'issued_at', n.issued_at, 'supplier_id', n.supplier_id,
    'supplier_name', n.supplier_name, 'supplier_document', n.supplier_document, 'total_cents', n.total_cents,
    'has_items', n.has_items,
    'items_count', (SELECT count(*) FROM public.purchase_invoice_items i WHERE i.invoice_id = n.id),
    'entered_at', n.entered_at, 'entered_by_name', n.entered_by_name, 'status_reason', n.status_reason,
    'payables_count', (SELECT count(*) FROM public.payables p WHERE p.purchase_invoice_id = n.id AND p.status <> 'cancelada'),
    'payables_open_count', (SELECT count(*) FROM public.payables p WHERE p.purchase_invoice_id = n.id AND p.status = 'aberta'),
    'created_at', n.created_at);
  IF NOT p_detalhe THEN
    RETURN v_res;
  END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object(
           'id', i.id, 'invoice_id', i.invoice_id, 'line_number', i.line_number, 'supplier_code', i.supplier_code,
           'barcode', i.barcode, 'description', i.description, 'ncm', i.ncm, 'cfop', i.cfop, 'unit', i.unit,
           'quantity', i.quantity, 'unit_price_cents', i.unit_price_cents, 'gross_cents', i.gross_cents,
           'discount_cents', i.discount_cents, 'freight_cents', i.freight_cents, 'insurance_cents', i.insurance_cents,
           'other_cents', i.other_cents, 'ipi_cents', i.ipi_cents, 'icms_st_cents', i.icms_st_cents,
           'total_cost_cents', i.total_cost_cents,
           'catalog_item_id', c.id, 'catalog_item_code', c.code, 'catalog_item_name', c.name, 'catalog_item_unit', c.unit,
           'action', CASE WHEN i.catalog_item_id IS NULL AND s.catalog_item_id IS NOT NULL AND n.status = 'pendente'
                          THEN CASE WHEN c.controls_stock THEN 'estoque' ELSE 'sem_estoque' END
                          ELSE i.action END,
           'conversion_factor', CASE WHEN i.catalog_item_id IS NULL AND n.status = 'pendente' THEN coalesce(s.conversion_factor, 1)
                                     ELSE i.conversion_factor END,
           'link_source', CASE WHEN i.catalog_item_id IS NOT NULL THEN 'lembrado'
                               WHEN n.status = 'pendente' THEN coalesce(s.link_source, 'nenhum')
                               ELSE 'nenhum' END)
         ORDER BY i.line_number), '[]'::jsonb)
    INTO v_itens
    FROM public.purchase_invoice_items i
    LEFT JOIN LATERAL (
      SELECT * FROM public.compra_vinculo_sugerido(n.supplier_id, i.supplier_code, i.barcode)
       WHERE i.catalog_item_id IS NULL AND n.status = 'pendente' AND i.action <> 'ignorar'
    ) s ON TRUE
    LEFT JOIN public.catalog_items c ON c.id = coalesce(i.catalog_item_id, s.catalog_item_id)
   WHERE i.invoice_id = n.id;

  RETURN v_res || jsonb_build_object(
    'model', n.model, 'supplier_trade_name', n.supplier_trade_name,
    'supplier_state_registration', n.supplier_state_registration, 'supplier_phone', n.supplier_phone,
    'supplier_address', n.supplier_address, 'products_cents', n.products_cents, 'freight_cents', n.freight_cents,
    'insurance_cents', n.insurance_cents, 'other_cents', n.other_cents, 'discount_cents', n.discount_cents,
    'ipi_cents', n.ipi_cents, 'icms_st_cents', n.icms_st_cents, 'additional_info', n.additional_info,
    'warnings', n.warnings, 'items', v_itens, 'installments', n.installments, 'entry_date', n.entry_date,
    'payables', coalesce((SELECT jsonb_agg(public.conta_pagar_json(p.id) ORDER BY p.due_date, p.created_at)
                            FROM public.payables p WHERE p.purchase_invoice_id = n.id), '[]'::jsonb));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.compra_nota_json(UUID, BOOLEAN) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.compras_notas_listar(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_termo TEXT := public.sem_acento(btrim(coalesce(p->>'busca', '')));
  v_situacao TEXT := coalesce(nullif(p->>'situacao', ''), 'pendentes');
  v_ini DATE := nullif(p->>'data_inicio', '')::date;
  v_fim DATE := nullif(p->>'data_fim', '')::date;
  v_fornecedor UUID := nullif(p->>'fornecedor_id', '')::uuid;
  v_pagina INTEGER := greatest(coalesce((p->>'pagina')::int, 0), 0);
  v_por INTEGER := least(greatest(coalesce((p->>'por_pagina')::int, 50), 1), 200);
  v_res JSONB;
BEGIN
  PERFORM public.compras_exige_completo();
  WITH filtradas AS (
    SELECT n.id, n.issued_at, n.created_at, n.total_cents
      FROM public.purchase_invoices n
     WHERE (v_situacao = 'todas'
            OR (v_situacao = 'pendentes' AND n.status = 'pendente')
            OR (v_situacao = 'lancadas' AND n.status = 'lancada')
            OR (v_situacao = 'ignoradas' AND n.status = 'ignorada')
            OR (v_situacao = 'canceladas' AND n.status = 'cancelada_emissor'))
       AND (v_fornecedor IS NULL OR n.supplier_id = v_fornecedor)
       AND (v_ini IS NULL OR (n.issued_at AT TIME ZONE 'America/Sao_Paulo')::date >= v_ini)
       AND (v_fim IS NULL OR (n.issued_at AT TIME ZONE 'America/Sao_Paulo')::date <= v_fim)
       AND (v_termo = ''
            OR public.sem_acento(concat_ws(' ', n.number, n.series, n.supplier_name, n.supplier_document, n.access_key))
                 LIKE '%' || v_termo || '%'
            OR EXISTS (SELECT 1 FROM public.purchase_invoice_items i
                        LEFT JOIN public.catalog_items c ON c.id = i.catalog_item_id
                        WHERE i.invoice_id = n.id
                          AND public.sem_acento(concat_ws(' ', i.description, i.supplier_code, c.name)) LIKE '%' || v_termo || '%'))
  )
  SELECT jsonb_build_object(
    'itens', coalesce((SELECT jsonb_agg(public.compra_nota_json(g.id, FALSE) ORDER BY g.issued_at DESC, g.created_at DESC)
                         FROM (SELECT * FROM filtradas ORDER BY issued_at DESC, created_at DESC OFFSET v_pagina * v_por LIMIT v_por) g),
                      '[]'::jsonb),
    'total', (SELECT count(*) FROM filtradas),
    'total_cents', (SELECT coalesce(sum(total_cents), 0) FROM filtradas))
  INTO v_res;
  RETURN v_res;
END;
$$;

CREATE OR REPLACE FUNCTION public.compra_nota_buscar(p_id UUID)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v JSONB;
BEGIN
  PERFORM public.compras_exige_completo();
  v := public.compra_nota_json(p_id);
  IF v IS NULL THEN
    RAISE EXCEPTION 'Nota de compra não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  RETURN v;
END;
$$;

CREATE OR REPLACE FUNCTION public.compras_chaves_existentes(p_chaves TEXT[])
RETURNS TEXT[]
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v TEXT[];
BEGIN
  PERFORM public.compras_exige_completo();
  -- Nota da Focus ainda sem itens não conta: o XML completa ela
  SELECT coalesce(array_agg(access_key), '{}') INTO v FROM public.purchase_invoices
   WHERE access_key = ANY (coalesce(p_chaves, '{}')) AND has_items;
  RETURN v;
END;
$$;

CREATE OR REPLACE FUNCTION public.compras_ultima_busca()
RETURNS TIMESTAMPTZ
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  PERFORM public.compras_exige_completo();
  RETURN (SELECT last_sync_at FROM public.purchase_sync_state);
END;
$$;

-- Produtos do catálogo para vincular (busca pelo texto ou pelos ids); custo só no nível completo
CREATE OR REPLACE FUNCTION public.compras_produtos_vinculo(p_texto TEXT, p_ids UUID[] DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_termo TEXT := public.sem_acento(btrim(coalesce(p_texto, '')));
  v_custo BOOLEAN := public.nivel_financeiro() = 'completo';
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object(
             'catalog_item_id', c.id, 'code', c.code, 'name', c.name, 'unit', c.unit, 'controls_stock', c.controls_stock,
             'stock_quantity', c.stock_quantity,
             'cost_cents', CASE WHEN v_custo THEN coalesce(k.last_purchase_cost_cents, k.cost_price_cents) END,
             'sale_price_cents', c.sale_price_cents)
           ORDER BY c.name)
      FROM (
        SELECT c0.* FROM public.catalog_items c0
         WHERE c0.kind = 'produto'
           AND CASE WHEN p_ids IS NOT NULL THEN c0.id = ANY (p_ids)
                    ELSE c0.active AND (v_termo = '' OR c0.busca LIKE '%' || v_termo || '%') END
         ORDER BY c0.name LIMIT CASE WHEN p_ids IS NOT NULL THEN 500 ELSE 25 END
      ) c
      LEFT JOIN public.catalog_item_costs k ON k.catalog_item_id = c.id), '[]'::jsonb);
END;
$$;

-- ---------------------------------------------------------------------
-- 10. Notas de compra: chegada (XML, digitada, Focus)
-- ---------------------------------------------------------------------
-- Acha o fornecedor pelo CPF/CNPJ
CREATE OR REPLACE FUNCTION public.compra_fornecedor_pelo_documento(p_documento TEXT)
RETURNS UUID
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT id FROM public.suppliers
   WHERE public.so_digitos(p_documento) IS NOT NULL AND public.so_digitos(document) = public.so_digitos(p_documento)
   ORDER BY active DESC, created_at LIMIT 1;
$$;
REVOKE EXECUTE ON FUNCTION public.compra_fornecedor_pelo_documento(TEXT) FROM PUBLIC, anon, authenticated;

-- Grava os itens de uma nota a partir do JSON lido do XML (ItemXmlNfe). Uso interno.
CREATE OR REPLACE FUNCTION public.compra_gravar_itens_xml(p_nota UUID, p_itens JSONB)
RETURNS INTEGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  it JSONB;
  v_n INTEGER := 0;
  v_linha INTEGER;
  v_qtd NUMERIC;
  v_bruto BIGINT; v_desc BIGINT; v_frete BIGINT; v_seg BIGINT; v_outras BIGINT; v_ipi BIGINT; v_st BIGINT;
BEGIN
  IF jsonb_typeof(p_itens) IS DISTINCT FROM 'array' OR jsonb_array_length(p_itens) = 0 THEN
    RAISE EXCEPTION 'A nota não tem itens.' USING ERRCODE = '23514';
  END IF;
  DELETE FROM public.purchase_invoice_items WHERE invoice_id = p_nota;
  FOR it IN SELECT * FROM jsonb_array_elements(p_itens) LOOP
    v_n := v_n + 1;
    v_linha := coalesce(nullif(it->>'numero', '')::int, v_n);
    v_qtd := (it->>'quantidade')::numeric;
    IF v_qtd IS NULL OR v_qtd <= 0 THEN
      RAISE EXCEPTION 'Quantidade inválida no item %.', v_linha USING ERRCODE = '23514';
    END IF;
    v_bruto := round(coalesce((it->>'brutoCentavos')::numeric, 0));
    v_desc := round(coalesce((it->>'descontoCentavos')::numeric, 0));
    v_frete := round(coalesce((it->>'freteCentavos')::numeric, 0));
    v_seg := round(coalesce((it->>'seguroCentavos')::numeric, 0));
    v_outras := round(coalesce((it->>'outrasCentavos')::numeric, 0));
    v_ipi := round(coalesce((it->>'ipiCentavos')::numeric, 0));
    v_st := round(coalesce((it->>'icmsStCentavos')::numeric, 0));
    INSERT INTO public.purchase_invoice_items (invoice_id, line_number, supplier_code, barcode, description, ncm, cfop, unit,
                                               quantity, unit_price_cents, gross_cents, discount_cents, freight_cents,
                                               insurance_cents, other_cents, ipi_cents, icms_st_cents, total_cost_cents)
    VALUES (p_nota, v_linha, btrim(coalesce(it->>'codigo', '')), nullif(btrim(coalesce(it->>'codigoBarras', '')), ''),
            coalesce(nullif(btrim(coalesce(it->>'descricao', '')), ''), 'Item ' || v_linha),
            nullif(btrim(coalesce(it->>'ncm', '')), ''), nullif(btrim(coalesce(it->>'cfop', '')), ''),
            upper(coalesce(nullif(btrim(coalesce(it->>'unidade', '')), ''), 'UN')),
            v_qtd, greatest(coalesce((it->>'valorUnitarioCentavos')::numeric, 0), 0),
            v_bruto, v_desc, v_frete, v_seg, v_outras, v_ipi, v_st,
            -- O custo é recalculado aqui (a tela não manda o total)
            greatest(v_bruto - v_desc + v_frete + v_seg + v_outras + v_ipi + v_st, 0));
  END LOOP;
  RETURN v_n;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.compra_gravar_itens_xml(UUID, JSONB) FROM PUBLIC, anon, authenticated;

-- Importa uma nota lida do XML (NotaXmlNfe de src/utils/xmlNfe.ts + "avisos"). Se a nota veio da Focus só com o
-- resumo, o XML completa os itens dela.
CREATE OR REPLACE FUNCTION public.compra_importar_xml(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_chave TEXT := public.so_digitos(p->>'chave');
  v_doc TEXT := public.so_digitos(p->'emitente'->>'documento');
  n public.purchase_invoices%ROWTYPE;
  v_id UUID;
  v_dups JSONB;
BEGIN
  PERFORM public.compras_exige_completo();
  IF v_chave IS NULL OR length(v_chave) <> 44 THEN
    RAISE EXCEPTION 'Chave de acesso inválida no XML.' USING ERRCODE = '23514';
  END IF;
  IF btrim(coalesce(p->>'numero', '')) = '' OR btrim(coalesce(p->'emitente'->>'nome', '')) = '' THEN
    RAISE EXCEPTION 'O XML não tem número ou emitente.' USING ERRCODE = '23514';
  END IF;
  SELECT coalesce(jsonb_agg(jsonb_build_object('number', coalesce(d->>'numero', ''), 'due_date', (d->>'vencimento')::date,
                                               'amount_cents', round((d->>'valorCentavos')::numeric))
                            ORDER BY (d->>'vencimento')::date), '[]'::jsonb)
    INTO v_dups
    FROM jsonb_array_elements(coalesce(p->'duplicatas', '[]'::jsonb)) d
   WHERE nullif(d->>'vencimento', '') IS NOT NULL AND coalesce((d->>'valorCentavos')::numeric, 0) > 0;

  SELECT * INTO n FROM public.purchase_invoices WHERE access_key = v_chave FOR UPDATE;
  IF FOUND AND n.has_items THEN
    RAISE EXCEPTION 'A nota % (%) já foi importada.', n.number, n.supplier_name USING ERRCODE = '23505';
  END IF;

  IF FOUND THEN
    v_id := n.id;
    UPDATE public.purchase_invoices SET
      model = coalesce(nullif(p->>'modelo', ''), model), number = btrim(p->>'numero'), series = nullif(btrim(coalesce(p->>'serie', '')), ''),
      issued_at = coalesce(nullif(p->>'emitidaEm', '')::timestamptz, issued_at),
      supplier_id = coalesce(supplier_id, public.compra_fornecedor_pelo_documento(v_doc)),
      supplier_name = btrim(p->'emitente'->>'nome'), supplier_document = coalesce(v_doc, supplier_document),
      supplier_trade_name = nullif(btrim(coalesce(p->'emitente'->>'fantasia', '')), ''),
      supplier_state_registration = nullif(btrim(coalesce(p->'emitente'->>'inscricaoEstadual', '')), ''),
      supplier_phone = nullif(btrim(coalesce(p->'emitente'->>'telefone', '')), ''),
      supplier_address = nullif(btrim(coalesce(p->'emitente'->>'endereco', '')), ''),
      products_cents = round(coalesce((p->'totais'->>'produtosCentavos')::numeric, 0)),
      freight_cents = round(coalesce((p->'totais'->>'freteCentavos')::numeric, 0)),
      insurance_cents = round(coalesce((p->'totais'->>'seguroCentavos')::numeric, 0)),
      other_cents = round(coalesce((p->'totais'->>'outrasCentavos')::numeric, 0)),
      discount_cents = round(coalesce((p->'totais'->>'descontoCentavos')::numeric, 0)),
      ipi_cents = round(coalesce((p->'totais'->>'ipiCentavos')::numeric, 0)),
      icms_st_cents = round(coalesce((p->'totais'->>'icmsStCentavos')::numeric, 0)),
      total_cents = round(coalesce((p->'totais'->>'notaCentavos')::numeric, total_cents)),
      additional_info = nullif(btrim(coalesce(p->>'informacoesComplementares', '')), ''),
      installments = v_dups, warnings = coalesce(p->'avisos', '[]'::jsonb), has_items = TRUE
     WHERE id = v_id;
  ELSE
    INSERT INTO public.purchase_invoices (source, access_key, model, number, series, issued_at, supplier_id, supplier_name,
                                          supplier_document, supplier_trade_name, supplier_state_registration, supplier_phone,
                                          supplier_address, products_cents, freight_cents, insurance_cents, other_cents,
                                          discount_cents, ipi_cents, icms_st_cents, total_cents, additional_info, has_items,
                                          installments, warnings, created_by_name)
    VALUES ('xml', v_chave, nullif(p->>'modelo', ''), btrim(p->>'numero'), nullif(btrim(coalesce(p->>'serie', '')), ''),
            coalesce(nullif(p->>'emitidaEm', '')::timestamptz, NOW()), public.compra_fornecedor_pelo_documento(v_doc),
            btrim(p->'emitente'->>'nome'), v_doc,
            nullif(btrim(coalesce(p->'emitente'->>'fantasia', '')), ''),
            nullif(btrim(coalesce(p->'emitente'->>'inscricaoEstadual', '')), ''),
            nullif(btrim(coalesce(p->'emitente'->>'telefone', '')), ''),
            nullif(btrim(coalesce(p->'emitente'->>'endereco', '')), ''),
            round(coalesce((p->'totais'->>'produtosCentavos')::numeric, 0)),
            round(coalesce((p->'totais'->>'freteCentavos')::numeric, 0)),
            round(coalesce((p->'totais'->>'seguroCentavos')::numeric, 0)),
            round(coalesce((p->'totais'->>'outrasCentavos')::numeric, 0)),
            round(coalesce((p->'totais'->>'descontoCentavos')::numeric, 0)),
            round(coalesce((p->'totais'->>'ipiCentavos')::numeric, 0)),
            round(coalesce((p->'totais'->>'icmsStCentavos')::numeric, 0)),
            round(coalesce((p->'totais'->>'notaCentavos')::numeric, 0)),
            nullif(btrim(coalesce(p->>'informacoesComplementares', '')), ''), TRUE, v_dups,
            coalesce(p->'avisos', '[]'::jsonb), public.vendas_ator_nome())
    RETURNING id INTO v_id;
  END IF;
  PERFORM public.compra_gravar_itens_xml(v_id, p->'itens');
  RETURN public.compra_nota_json(v_id);
END;
$$;

-- Nota digitada à mão (CreateManualPurchaseInput): frete, outras e desconto rateados pelos itens
CREATE OR REPLACE FUNCTION public.compra_criar_manual(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  f public.suppliers%ROWTYPE;
  v_numero TEXT := btrim(coalesce(p->>'number', ''));
  v_serie TEXT := nullif(btrim(coalesce(p->>'series', '')), '');
  v_chave TEXT := public.so_digitos(p->>'access_key');
  v_dia DATE := coalesce(nullif(p->>'issued_date', '')::date, public.hoje_local());
  v_frete BIGINT := greatest(round(coalesce((p->>'freight_cents')::numeric, 0)), 0);
  v_outras BIGINT := greatest(round(coalesce((p->>'other_cents')::numeric, 0)), 0);
  v_desc BIGINT := greatest(round(coalesce((p->>'discount_cents')::numeric, 0)), 0);
  v_bruto_total BIGINT := 0;
  v_qtd_itens INTEGER;
  it JSONB; v_n INTEGER := 0;
  v_bruto BIGINT; v_fi BIGINT; v_oi BIGINT; v_di BIGINT;
  v_rf BIGINT; v_ro BIGINT; v_rd BIGINT;
  v_qtd NUMERIC; v_unit NUMERIC;
  v_id UUID;
BEGIN
  PERFORM public.compras_exige_completo();
  SELECT * INTO f FROM public.suppliers WHERE id = nullif(p->>'supplier_id', '')::uuid;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Escolha o fornecedor da nota.' USING ERRCODE = '23514';
  END IF;
  IF v_numero = '' THEN
    RAISE EXCEPTION 'Informe o número da nota.' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(p->'items') IS DISTINCT FROM 'array' OR jsonb_array_length(p->'items') = 0 THEN
    RAISE EXCEPTION 'Adicione pelo menos um item na nota.' USING ERRCODE = '23514';
  END IF;
  IF v_chave IS NOT NULL AND length(v_chave) <> 44 THEN
    RAISE EXCEPTION 'A chave de acesso deve ter exatamente 44 dígitos.' USING ERRCODE = '23514';
  END IF;
  IF v_chave IS NOT NULL AND EXISTS (SELECT 1 FROM public.purchase_invoices WHERE access_key = v_chave) THEN
    RAISE EXCEPTION 'Já existe uma nota com esta chave de acesso.' USING ERRCODE = '23505';
  END IF;
  IF v_dia > public.hoje_local() THEN
    RAISE EXCEPTION 'A data de emissão não pode ser no futuro.' USING ERRCODE = '23514';
  END IF;
  IF EXISTS (SELECT 1 FROM public.purchase_invoices n
              WHERE (n.supplier_id = f.id OR (public.so_digitos(f.document) IS NOT NULL AND n.supplier_document = public.so_digitos(f.document)))
                AND ltrim(n.number, '0') = ltrim(v_numero, '0') AND coalesce(ltrim(n.series, '0'), '') = coalesce(ltrim(v_serie, '0'), '')) THEN
    RAISE EXCEPTION 'Esta nota (nº % de %) já está cadastrada.', v_numero, f.name USING ERRCODE = '23505';
  END IF;

  v_qtd_itens := jsonb_array_length(p->'items');
  FOR it IN SELECT * FROM jsonb_array_elements(p->'items') LOOP
    v_qtd := (it->>'quantity')::numeric;
    v_unit := (it->>'unit_price_cents')::numeric;
    IF btrim(coalesce(it->>'description', '')) = '' THEN
      RAISE EXCEPTION 'Há um item sem descrição.' USING ERRCODE = '23514';
    END IF;
    IF v_qtd IS NULL OR v_qtd <= 0 OR v_unit IS NULL OR v_unit < 0 THEN
      RAISE EXCEPTION 'Quantidade ou valor inválido em "%".', it->>'description' USING ERRCODE = '23514';
    END IF;
    v_bruto_total := v_bruto_total + round(v_qtd * v_unit);
  END LOOP;

  INSERT INTO public.purchase_invoices (source, access_key, model, number, series, issued_at, supplier_id, supplier_name,
                                        supplier_document, supplier_phone, products_cents, freight_cents, other_cents,
                                        discount_cents, total_cents, has_items, created_by_name)
  VALUES ('manual', v_chave, '55', v_numero, v_serie, (v_dia + TIME '12:00') AT TIME ZONE 'America/Sao_Paulo', f.id, f.name,
          public.so_digitos(f.document), f.phone, v_bruto_total, v_frete, v_outras, v_desc,
          greatest(v_bruto_total + v_frete + v_outras - v_desc, 0), TRUE, public.vendas_ator_nome())
  RETURNING id INTO v_id;

  v_rf := v_frete; v_ro := v_outras; v_rd := v_desc;
  FOR it IN SELECT * FROM jsonb_array_elements(p->'items') LOOP
    v_n := v_n + 1;
    v_qtd := (it->>'quantity')::numeric;
    v_unit := (it->>'unit_price_cents')::numeric;
    v_bruto := round(v_qtd * v_unit);
    IF v_n = v_qtd_itens THEN
      v_fi := v_rf; v_oi := v_ro; v_di := v_rd;
    ELSIF v_bruto_total > 0 THEN
      v_fi := round(v_frete * v_bruto::numeric / v_bruto_total);
      v_oi := round(v_outras * v_bruto::numeric / v_bruto_total);
      v_di := round(v_desc * v_bruto::numeric / v_bruto_total);
    ELSE
      v_fi := round(v_frete::numeric / v_qtd_itens); v_oi := round(v_outras::numeric / v_qtd_itens); v_di := round(v_desc::numeric / v_qtd_itens);
    END IF;
    v_rf := v_rf - v_fi; v_ro := v_ro - v_oi; v_rd := v_rd - v_di;
    INSERT INTO public.purchase_invoice_items (invoice_id, line_number, supplier_code, description, unit, quantity, unit_price_cents,
                                               gross_cents, discount_cents, freight_cents, other_cents, total_cost_cents)
    VALUES (v_id, v_n, coalesce(nullif(btrim(coalesce(it->>'supplier_code', '')), ''), 'ITEM-' || v_n), btrim(it->>'description'),
            upper(coalesce(nullif(btrim(coalesce(it->>'unit', '')), ''), 'UN')), v_qtd, v_unit,
            v_bruto, v_di, v_fi, v_oi, greatest(v_bruto - v_di + v_fi + v_oi, 0));
  END LOOP;
  RETURN public.compra_nota_json(v_id);
END;
$$;

-- Focus (NF-e recebidas): grava os resumos que a busca trouxe. Só o servidor (Edge Function, service_role).
-- p = { "notas": [ { chave_nfe, nome_emitente, documento_emitente, valor_total, data_emissao, situacao,
--                    manifestacao_destinatario, nfe_completa, versao } ], "max_version": N }
CREATE OR REPLACE FUNCTION public.compra_focus_registrar(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  r JSONB;
  v_chave TEXT;
  n public.purchase_invoices%ROWTYPE;
  v_novas INTEGER := 0;
  v_atual INTEGER := 0;
  v_manif TEXT;
  v_cancelada BOOLEAN;
  v_agora TIMESTAMPTZ := NOW();
BEGIN
  FOR r IN SELECT * FROM jsonb_array_elements(coalesce(p->'notas', '[]'::jsonb)) LOOP
    v_chave := public.so_digitos(r->>'chave_nfe');
    CONTINUE WHEN v_chave IS NULL OR length(v_chave) <> 44;
    v_manif := CASE r->>'manifestacao_destinatario'
                 WHEN 'ciencia' THEN 'ciencia' WHEN 'confirmacao' THEN 'confirmacao'
                 WHEN 'desconhecimento' THEN 'desconhecimento' WHEN 'nao_realizada' THEN 'nao_realizada'
                 ELSE 'nenhuma' END;
    v_cancelada := r->>'situacao' = 'cancelada';
    SELECT * INTO n FROM public.purchase_invoices WHERE access_key = v_chave FOR UPDATE;
    IF FOUND THEN
      UPDATE public.purchase_invoices SET
        focus_version = greatest(coalesce(focus_version, 0), coalesce((r->>'versao')::bigint, 0)),
        focus_situation = r->>'situacao',
        manifestation = CASE WHEN v_manif = 'nenhuma' THEN manifestation ELSE v_manif END,
        issuer_cancelled_at = CASE WHEN v_cancelada THEN coalesce(issuer_cancelled_at, v_agora) ELSE issuer_cancelled_at END,
        -- Lançada continua lançada (o usuário desfaz a entrada); o motivo avisa
        status = CASE WHEN v_cancelada AND status IN ('pendente', 'ignorada') THEN 'cancelada_emissor' ELSE status END,
        status_reason = CASE WHEN v_cancelada AND status = 'lancada'
                               THEN 'O fornecedor cancelou esta nota na Receita. Confira e, se for o caso, desfaça a entrada.'
                             WHEN v_cancelada THEN coalesce(nullif(r->>'justificativa_cancelamento', ''), 'Cancelada pelo fornecedor na Receita.')
                             ELSE status_reason END
       WHERE id = n.id;
      v_atual := v_atual + 1;
    ELSE
      INSERT INTO public.purchase_invoices (source, status, manifestation, access_key, model, number, series, issued_at,
                                            supplier_id, supplier_name, supplier_document, total_cents, has_items,
                                            focus_version, focus_situation, issuer_cancelled_at, status_reason, created_by_name)
      VALUES ('focus', CASE WHEN v_cancelada THEN 'cancelada_emissor' ELSE 'pendente' END, v_manif, v_chave,
              substr(v_chave, 21, 2), coalesce(nullif(ltrim(substr(v_chave, 26, 9), '0'), ''), '0'),
              coalesce(nullif(ltrim(substr(v_chave, 23, 3), '0'), ''), '0'),
              coalesce(nullif(r->>'data_emissao', '')::timestamptz, v_agora),
              public.compra_fornecedor_pelo_documento(r->>'documento_emitente'),
              coalesce(nullif(btrim(coalesce(r->>'nome_emitente', '')), ''), 'Emitente não informado'),
              public.so_digitos(r->>'documento_emitente'),
              round(coalesce(nullif(r->>'valor_total', '')::numeric, 0) * 100), FALSE,
              nullif(r->>'versao', '')::bigint, r->>'situacao',
              CASE WHEN v_cancelada THEN v_agora END,
              CASE WHEN v_cancelada THEN coalesce(nullif(r->>'justificativa_cancelamento', ''), 'Cancelada pelo fornecedor na Receita.') END,
              'Focus');
      v_novas := v_novas + 1;
    END IF;
  END LOOP;
  UPDATE public.purchase_sync_state
     SET last_version = greatest(last_version, coalesce((p->>'max_version')::bigint, 0)), last_sync_at = v_agora;
  RETURN jsonb_build_object('novas', v_novas, 'atualizadas', v_atual, 'ultima_busca_em', v_agora,
                            'ultima_versao', (SELECT last_version FROM public.purchase_sync_state));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.compra_focus_registrar(JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.compra_focus_registrar(JSONB) TO service_role;

-- Focus: grava a manifestação feita na Receita. Só o servidor.
CREATE OR REPLACE FUNCTION public.compra_manifestacao_registrar(p_id UUID, p_tipo TEXT, p_justificativa TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF p_tipo NOT IN ('ciencia', 'confirmacao', 'desconhecimento', 'nao_realizada') THEN
    RAISE EXCEPTION 'Manifestação inválida.' USING ERRCODE = '23514';
  END IF;
  UPDATE public.purchase_invoices SET
    manifestation = p_tipo,
    status = CASE WHEN p_tipo IN ('desconhecimento', 'nao_realizada') AND status = 'pendente' THEN 'ignorada' ELSE status END,
    status_reason = CASE WHEN p_tipo IN ('desconhecimento', 'nao_realizada')
                         THEN coalesce(nullif(btrim(coalesce(p_justificativa, '')), ''),
                                       CASE p_tipo WHEN 'desconhecimento' THEN 'Desconhecimento da operação manifestado na Receita.'
                                                   ELSE 'Operação não realizada manifestada na Receita.' END)
                         ELSE status_reason END
   WHERE id = p_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nota de compra não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  RETURN public.compra_nota_json(p_id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.compra_manifestacao_registrar(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.compra_manifestacao_registrar(UUID, TEXT, TEXT) TO service_role;

-- ---------------------------------------------------------------------
-- 11. Notas de compra: entrada, desfazer, ignorar
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.compra_dar_entrada(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  n public.purchase_invoices%ROWTYPE;
  i public.purchase_invoice_items%ROWTYPE;
  e JSONB; novo JSONB; par JSONB;
  v_fornecedor UUID := nullif(p->>'supplier_id', '')::uuid;
  v_fornecedor_nome TEXT;
  v_doc TEXT;
  v_dia DATE := coalesce(nullif(p->>'entry_date', '')::date, public.hoje_local());
  v_quando TIMESTAMPTZ;
  v_categoria UUID := nullif(p->>'category_id', '')::uuid;
  v_ator TEXT := public.vendas_ator_nome();
  v_acao TEXT; v_fator NUMERIC; v_produto UUID; v_controla BOOLEAN; v_kind TEXT;
  v_qtd NUMERIC; v_custo BIGINT; v_codigo TEXT; v_preco NUMERIC;
  v_ref TEXT;
  v_total_parcelas INTEGER; v_k INTEGER := 0;
BEGIN
  PERFORM public.compras_exige_completo();
  SELECT * INTO n FROM public.purchase_invoices WHERE id = nullif(p->>'invoice_id', '')::uuid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nota de compra não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF n.status <> 'pendente' THEN
    RAISE EXCEPTION 'Somente notas pendentes podem receber entrada.' USING ERRCODE = '23514';
  END IF;
  IF NOT n.has_items THEN
    RAISE EXCEPTION 'A nota ainda não tem os itens. Abra "Dar entrada" de novo para buscar o XML completo.' USING ERRCODE = '23514';
  END IF;
  IF v_dia > public.hoje_local() THEN
    RAISE EXCEPTION 'A data da entrada não pode ser no futuro.' USING ERRCODE = '23514';
  END IF;
  -- Hora de agora no dia escolhido (a lista de movimentações fica na ordem certa)
  v_quando := (v_dia + (clock_timestamp() AT TIME ZONE 'America/Sao_Paulo')::time) AT TIME ZONE 'America/Sao_Paulo';

  -- 1. Fornecedor: o escolhido, o do mesmo CPF/CNPJ ou um novo com os dados da nota
  IF v_fornecedor IS NOT NULL THEN
    SELECT name INTO v_fornecedor_nome FROM public.suppliers WHERE id = v_fornecedor;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Fornecedor não encontrado.' USING ERRCODE = 'P0002';
    END IF;
  ELSE
    v_fornecedor := coalesce(n.supplier_id, public.compra_fornecedor_pelo_documento(n.supplier_document));
    IF v_fornecedor IS NULL THEN
      v_doc := public.so_digitos(n.supplier_document);
      INSERT INTO public.suppliers (name, person_type, document, phone)
      VALUES (n.supplier_name, CASE WHEN length(coalesce(v_doc, '')) = 11 THEN 'PF' ELSE 'PJ' END,
              CASE WHEN length(coalesce(v_doc, '')) = 14
                     THEN substr(v_doc, 1, 2) || '.' || substr(v_doc, 3, 3) || '.' || substr(v_doc, 6, 3) || '/' || substr(v_doc, 9, 4) || '-' || substr(v_doc, 13, 2)
                   WHEN length(coalesce(v_doc, '')) = 11
                     THEN substr(v_doc, 1, 3) || '.' || substr(v_doc, 4, 3) || '.' || substr(v_doc, 7, 3) || '-' || substr(v_doc, 10, 2)
                   ELSE v_doc END,
              n.supplier_phone)
      RETURNING id INTO v_fornecedor;
    END IF;
    SELECT name INTO v_fornecedor_nome FROM public.suppliers WHERE id = v_fornecedor;
  END IF;
  v_ref := 'NF ' || n.number || ' · ' || v_fornecedor_nome;

  -- 2. Itens: cada linha da nota precisa de uma decisão
  IF jsonb_typeof(p->'items') IS DISTINCT FROM 'array' THEN
    RAISE EXCEPTION 'Informe o que fazer com cada item.' USING ERRCODE = '23514';
  END IF;
  IF (SELECT count(*) FROM public.purchase_invoice_items x WHERE x.invoice_id = n.id)
     <> (SELECT count(DISTINCT x->>'item_id') FROM jsonb_array_elements(p->'items') x
          WHERE EXISTS (SELECT 1 FROM public.purchase_invoice_items y WHERE y.invoice_id = n.id AND y.id::text = x->>'item_id')) THEN
    RAISE EXCEPTION 'Informe o que fazer com cada item da nota.' USING ERRCODE = '23514';
  END IF;

  FOR i IN SELECT * FROM public.purchase_invoice_items WHERE invoice_id = n.id ORDER BY line_number LOOP
    SELECT x INTO e FROM jsonb_array_elements(p->'items') x WHERE x->>'item_id' = i.id::text LIMIT 1;
    v_acao := e->>'action';
    IF v_acao IS NULL OR v_acao NOT IN ('estoque', 'sem_estoque', 'ignorar') THEN
      RAISE EXCEPTION 'Ação inválida no item %.', i.line_number USING ERRCODE = '23514';
    END IF;
    IF v_acao = 'ignorar' THEN
      UPDATE public.purchase_invoice_items SET action = 'ignorar', catalog_item_id = NULL, conversion_factor = 1 WHERE id = i.id;
      CONTINUE;
    END IF;
    v_fator := (e->>'conversion_factor')::numeric;
    IF v_fator IS NULL OR v_fator <= 0 THEN
      RAISE EXCEPTION 'Informe um fator maior que zero no item %.', i.line_number USING ERRCODE = '23514';
    END IF;

    -- Produto: cadastrar agora ou o escolhido
    novo := e->'new_catalog_item';
    IF novo IS NOT NULL AND jsonb_typeof(novo) = 'object' THEN
      v_codigo := btrim(coalesce(novo->>'code', ''));
      IF v_codigo = '' OR btrim(coalesce(novo->>'name', '')) = '' THEN
        RAISE EXCEPTION 'Informe o código e o nome do produto novo no item %.', i.line_number USING ERRCODE = '23514';
      END IF;
      IF EXISTS (SELECT 1 FROM public.catalog_items c WHERE lower(btrim(c.code)) = lower(v_codigo)) THEN
        RAISE EXCEPTION 'Já existe um produto com o código "%" (item %). Escolha outro código ou vincule ao existente.', v_codigo, i.line_number
          USING ERRCODE = '23505';
      END IF;
      v_preco := greatest(coalesce((novo->>'sale_price_cents')::numeric, 0), 0);
      INSERT INTO public.catalog_items (code, barcode, name, kind, unit, sale_price_cents, controls_stock, ncm, type_reviewed, taxable_unit)
      VALUES (v_codigo, nullif(btrim(coalesce(novo->>'barcode', '')), ''), btrim(novo->>'name'), 'produto',
              upper(coalesce(nullif(btrim(coalesce(novo->>'unit', '')), ''), 'UN')), round(v_preco),
              coalesce((novo->>'controls_stock')::boolean, v_acao = 'estoque'),
              CASE WHEN public.so_digitos(novo->>'ncm') ~ '^[0-9]{8}$' THEN public.so_digitos(novo->>'ncm') END, TRUE,
              upper(coalesce(nullif(btrim(coalesce(novo->>'unit', '')), ''), 'UN')))
      RETURNING id INTO v_produto;
    ELSE
      v_produto := nullif(e->>'catalog_item_id', '')::uuid;
    END IF;
    SELECT c.kind, c.controls_stock INTO v_kind, v_controla FROM public.catalog_items c WHERE c.id = v_produto;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Escolha ou cadastre o produto do catálogo no item %.', i.line_number USING ERRCODE = '23514';
    END IF;
    IF v_kind <> 'produto' THEN
      RAISE EXCEPTION 'O item % está ligado a um serviço do catálogo. Ligue a um produto.', i.line_number USING ERRCODE = '23514';
    END IF;

    v_qtd := round(i.quantity * v_fator, 3);
    IF v_qtd <= 0 THEN
      RAISE EXCEPTION 'Quantidade convertida zerada no item % (confira o fator).', i.line_number USING ERRCODE = '23514';
    END IF;
    v_custo := round(i.total_cost_cents / v_qtd);

    -- Custo antes de somar o saldo (o médio pondera com o que já havia)
    IF coalesce((e->>'update_cost')::boolean, TRUE) AND v_custo > 0 THEN
      PERFORM public.estoque_custo_entrada(v_produto, v_qtd, v_custo, v_dia, v_acao = 'estoque');
    END IF;
    IF nullif(e->>'new_sale_price_cents', '') IS NOT NULL AND (e->>'new_sale_price_cents')::numeric > 0 THEN
      UPDATE public.catalog_items SET sale_price_cents = round((e->>'new_sale_price_cents')::numeric) WHERE id = v_produto;
    END IF;
    IF v_acao = 'estoque' THEN
      PERFORM public.estoque_movimentar(v_produto, 'entrada_nota', v_qtd, v_custo, v_ref, NULL, n.id, i.id, NULL, NULL, NULL, v_quando, v_ator);
    END IF;

    IF btrim(i.supplier_code) <> '' AND i.supplier_code !~ '^ITEM-[0-9]+$' THEN
      INSERT INTO public.supplier_item_links (supplier_id, supplier_code, catalog_item_id, conversion_factor)
      VALUES (v_fornecedor, btrim(i.supplier_code), v_produto, v_fator)
      ON CONFLICT (supplier_id, supplier_code) DO UPDATE
        SET catalog_item_id = EXCLUDED.catalog_item_id, conversion_factor = EXCLUDED.conversion_factor, updated_at = NOW();
    END IF;
    UPDATE public.purchase_invoice_items SET action = v_acao, catalog_item_id = v_produto, conversion_factor = v_fator WHERE id = i.id;
  END LOOP;

  -- 3. Contas a pagar (vazio = já paga ou sem cobrança; a tela confirma)
  IF v_categoria IS NULL THEN
    SELECT id INTO v_categoria FROM public.financial_categories WHERE system_key = 'compra_materiais';
  END IF;
  v_total_parcelas := coalesce(jsonb_array_length(CASE WHEN jsonb_typeof(p->'payables') = 'array' THEN p->'payables' END), 0);
  IF v_total_parcelas > 0 AND NOT EXISTS (SELECT 1 FROM public.financial_categories c WHERE c.id = v_categoria AND c.kind = 'despesa' AND c.active) THEN
    RAISE EXCEPTION 'Escolha uma categoria de despesa ativa para as contas a pagar.' USING ERRCODE = '23514';
  END IF;
  IF v_total_parcelas > 0 THEN
    FOR par IN SELECT * FROM jsonb_array_elements(p->'payables') LOOP
      v_k := v_k + 1;
      IF nullif(par->>'due_date', '') IS NULL OR coalesce((par->>'amount_cents')::numeric, 0) <= 0 THEN
        RAISE EXCEPTION 'Parcela % sem vencimento ou com valor zerado.', v_k USING ERRCODE = '23514';
      END IF;
      INSERT INTO public.payables (supplier_id, description, document_ref, purchase_invoice_id, category_id, due_date,
                                   amount_cents, installment_label, created_by_name)
      VALUES (v_fornecedor, 'Compra NF ' || n.number || ' — ' || v_fornecedor_nome, 'NF ' || n.number, n.id, v_categoria,
              (par->>'due_date')::date, round((par->>'amount_cents')::numeric),
              CASE WHEN v_total_parcelas > 1 THEN v_k || '/' || v_total_parcelas END, v_ator);
    END LOOP;
  END IF;

  UPDATE public.purchase_invoices
     SET status = 'lancada', supplier_id = v_fornecedor, entry_date = v_dia, category_id = v_categoria,
         entered_at = NOW(), entered_by = auth.uid(), entered_by_name = v_ator, status_reason = NULL
   WHERE id = n.id;
  RETURN public.compra_nota_json(n.id);
END;
$$;

CREATE OR REPLACE FUNCTION public.compra_desfazer_entrada(p_id UUID, p_motivo TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  n public.purchase_invoices%ROWTYPE;
  m RECORD;
  v_motivo TEXT := btrim(coalesce(p_motivo, ''));
BEGIN
  PERFORM public.compras_exige_completo();
  IF v_motivo = '' THEN
    RAISE EXCEPTION 'Informe o motivo para desfazer a entrada.' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO n FROM public.purchase_invoices WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nota de compra não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF n.status <> 'lancada' THEN
    RAISE EXCEPTION 'Somente notas lançadas podem ter a entrada desfeita.' USING ERRCODE = '23514';
  END IF;
  IF EXISTS (SELECT 1 FROM public.payables WHERE purchase_invoice_id = n.id AND status = 'paga') THEN
    RAISE EXCEPTION 'Existe parcela já paga para esta nota. Estorne o pagamento em Contas a pagar antes de desfazer a entrada.'
      USING ERRCODE = '23514';
  END IF;

  UPDATE public.payables
     SET status = 'cancelada', cancelled_at = NOW(), cancel_reason = 'Entrada da NF ' || n.number || ' desfeita: ' || v_motivo
   WHERE purchase_invoice_id = n.id AND status = 'aberta';

  -- Devolve o estoque (o custo do produto não volta)
  FOR m IN
    SELECT s.* FROM public.stock_movements s
     WHERE s.purchase_invoice_id = n.id AND s.kind = 'entrada_nota'
       AND NOT EXISTS (SELECT 1 FROM public.stock_movements e WHERE e.reverses_movement_id = s.id)
     ORDER BY s.created_at
  LOOP
    PERFORM public.estoque_movimentar(m.catalog_item_id, 'estorno_nota', -m.quantity, NULL,
                                      'NF ' || n.number || ' · ' || n.supplier_name, v_motivo, n.id, m.purchase_invoice_item_id,
                                      NULL, NULL, m.id);
  END LOOP;

  UPDATE public.purchase_invoices
     SET status = 'pendente', entry_date = NULL, entered_at = NULL, entered_by = NULL, entered_by_name = NULL,
         status_reason = CASE WHEN issuer_cancelled_at IS NOT NULL THEN status_reason END
   WHERE id = n.id;
  RETURN public.compra_nota_json(n.id);
END;
$$;

CREATE OR REPLACE FUNCTION public.compra_ignorar(p_id UUID, p_motivo TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_motivo TEXT := btrim(coalesce(p_motivo, ''));
BEGIN
  PERFORM public.compras_exige_completo();
  IF v_motivo = '' THEN
    RAISE EXCEPTION 'Informe o motivo para ignorar a nota.' USING ERRCODE = '23514';
  END IF;
  UPDATE public.purchase_invoices SET status = 'ignorada', status_reason = v_motivo WHERE id = p_id AND status = 'pendente';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Somente notas pendentes podem ser ignoradas.' USING ERRCODE = '23514';
  END IF;
  RETURN public.compra_nota_json(p_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.compra_voltar_pendente(p_id UUID)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  PERFORM public.compras_exige_completo();
  UPDATE public.purchase_invoices SET status = 'pendente', status_reason = NULL WHERE id = p_id AND status = 'ignorada';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Somente notas ignoradas podem voltar para pendente.' USING ERRCODE = '23514';
  END IF;
  RETURN public.compra_nota_json(p_id);
END;
$$;

-- ---------------------------------------------------------------------
-- 12. Estoque: saldo, movimentações, ajuste e contagem
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.estoque_item_json(p_id UUID, p_custo BOOLEAN)
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT jsonb_build_object(
           'catalog_item_id', c.id, 'code', c.code, 'name', c.name, 'unit', c.unit, 'category', c.category,
           'manufacturer', c.manufacturer, 'stock_quantity', c.stock_quantity, 'min_stock_quantity', c.min_stock_quantity,
           'status', public.estoque_situacao(c.stock_quantity, c.min_stock_quantity),
           'average_cost_cents', CASE WHEN p_custo THEN coalesce(k.average_cost_cents, k.cost_price_cents) END,
           'last_cost_cents', CASE WHEN p_custo THEN k.last_purchase_cost_cents END,
           'stock_value_cents', CASE WHEN p_custo THEN
                                  CASE WHEN c.stock_quantity > 0 THEN round(c.stock_quantity * coalesce(k.average_cost_cents, k.cost_price_cents, 0))::bigint
                                       ELSE 0 END END,
           'sale_price_cents', c.sale_price_cents,
           'last_entry_date', (SELECT (max(s.occurred_at) AT TIME ZONE 'America/Sao_Paulo')::date FROM public.stock_movements s
                                WHERE s.catalog_item_id = c.id AND s.quantity > 0),
           'last_exit_date', (SELECT (max(s.occurred_at) AT TIME ZONE 'America/Sao_Paulo')::date FROM public.stock_movements s
                               WHERE s.catalog_item_id = c.id AND s.quantity < 0))
    FROM public.catalog_items c
    LEFT JOIN public.catalog_item_costs k ON k.catalog_item_id = c.id
   WHERE c.id = p_id;
$$;
REVOKE EXECUTE ON FUNCTION public.estoque_item_json(UUID, BOOLEAN) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.estoque_listar(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_termo TEXT := public.sem_acento(btrim(coalesce(p->>'busca', '')));
  v_situacao TEXT := coalesce(nullif(p->>'situacao', ''), 'todos');
  v_categoria TEXT := nullif(btrim(coalesce(p->>'categoria', '')), '');
  v_pagina INTEGER := greatest(coalesce((p->>'pagina')::int, 0), 0);
  v_por INTEGER := least(greatest(coalesce((p->>'por_pagina')::int, 50), 1), 200);
  v_custo BOOLEAN := public.nivel_financeiro() = 'completo';
  v_res JSONB;
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  WITH filtrados AS (
    SELECT c.id, c.name, c.stock_quantity, k.average_cost_cents, k.cost_price_cents
      FROM public.catalog_items c
      LEFT JOIN public.catalog_item_costs k ON k.catalog_item_id = c.id
     WHERE c.kind = 'produto' AND c.controls_stock AND (c.active OR c.stock_quantity <> 0)
       AND (v_situacao = 'todos'
            OR (v_situacao = 'abaixo_minimo' AND public.estoque_situacao(c.stock_quantity, c.min_stock_quantity) IN ('baixo', 'zerado', 'negativo'))
            OR (v_situacao = 'zerados' AND c.stock_quantity = 0)
            OR (v_situacao = 'negativos' AND c.stock_quantity < 0))
       AND (v_categoria IS NULL OR c.category = v_categoria)
       AND (v_termo = '' OR c.busca LIKE '%' || v_termo || '%')
  )
  SELECT jsonb_build_object(
    'itens', coalesce((SELECT jsonb_agg(public.estoque_item_json(g.id, v_custo) ORDER BY g.name, g.id)
                         FROM (SELECT id, name FROM filtrados ORDER BY name, id OFFSET v_pagina * v_por LIMIT v_por) g), '[]'::jsonb),
    'total', (SELECT count(*) FROM filtrados),
    'total_value_cents', CASE WHEN v_custo THEN
        (SELECT coalesce(sum(CASE WHEN stock_quantity > 0 THEN round(stock_quantity * coalesce(average_cost_cents, cost_price_cents, 0)) ELSE 0 END), 0)::bigint
           FROM filtrados) END)
  INTO v_res;
  RETURN v_res;
END;
$$;

CREATE OR REPLACE FUNCTION public.estoque_categorias()
RETURNS TEXT[]
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  RETURN coalesce((SELECT array_agg(DISTINCT category ORDER BY category) FROM public.catalog_items
                    WHERE kind = 'produto' AND category IS NOT NULL AND btrim(category) <> ''), '{}');
END;
$$;

CREATE OR REPLACE FUNCTION public.estoque_salvar_minimo(p_id UUID, p_minimo NUMERIC)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  IF p_minimo IS NULL OR p_minimo < 0 THEN
    RAISE EXCEPTION 'O estoque mínimo não pode ser negativo.' USING ERRCODE = '23514';
  END IF;
  UPDATE public.catalog_items SET min_stock_quantity = round(p_minimo, 3) WHERE id = p_id AND kind = 'produto';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produto não encontrado no estoque.' USING ERRCODE = 'P0002';
  END IF;
  RETURN public.estoque_item_json(p_id, public.nivel_financeiro() = 'completo');
END;
$$;

CREATE OR REPLACE FUNCTION public.estoque_movimento_json(p_id UUID, p_custo BOOLEAN)
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT jsonb_build_object(
           'id', s.id, 'catalog_item_id', s.catalog_item_id, 'item_code', c.code, 'item_name', c.name, 'item_unit', c.unit,
           'kind', s.kind, 'quantity', s.quantity, 'balance_after', s.balance_after,
           'unit_cost_cents', CASE WHEN p_custo THEN s.unit_cost_cents END,
           'occurred_at', s.occurred_at, 'reference_label', s.reference_label, 'purchase_invoice_id', s.purchase_invoice_id,
           'sale_id', s.sale_id, 'reason', s.reason, 'created_by_name', s.created_by_name)
    FROM public.stock_movements s
    JOIN public.catalog_items c ON c.id = s.catalog_item_id
   WHERE s.id = p_id;
$$;
REVOKE EXECUTE ON FUNCTION public.estoque_movimento_json(UUID, BOOLEAN) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.estoque_movimentacoes(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_termo TEXT := public.sem_acento(btrim(coalesce(p->>'busca', '')));
  v_item UUID := nullif(p->>'catalog_item_id', '')::uuid;
  v_tipo TEXT := coalesce(nullif(p->>'tipo', ''), 'todos');
  v_ini DATE := nullif(p->>'data_inicio', '')::date;
  v_fim DATE := nullif(p->>'data_fim', '')::date;
  v_pagina INTEGER := greatest(coalesce((p->>'pagina')::int, 0), 0);
  v_por INTEGER := least(greatest(coalesce((p->>'por_pagina')::int, 50), 1), 200);
  v_custo BOOLEAN := public.nivel_financeiro() = 'completo';
  v_res JSONB;
BEGIN
  IF NOT public.eh_escritorio() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  WITH filtradas AS (
    SELECT s.id, s.occurred_at, s.created_at
      FROM public.stock_movements s
      JOIN public.catalog_items c ON c.id = s.catalog_item_id
     WHERE (v_item IS NULL OR s.catalog_item_id = v_item)
       AND (v_tipo = 'todos' OR s.kind = v_tipo)
       AND (v_ini IS NULL OR (s.occurred_at AT TIME ZONE 'America/Sao_Paulo')::date >= v_ini)
       AND (v_fim IS NULL OR (s.occurred_at AT TIME ZONE 'America/Sao_Paulo')::date <= v_fim)
       AND (v_termo = '' OR public.sem_acento(concat_ws(' ', c.code, c.name, s.reference_label, s.reason, s.created_by_name))
                              LIKE '%' || v_termo || '%')
  )
  SELECT jsonb_build_object(
    'itens', coalesce((SELECT jsonb_agg(public.estoque_movimento_json(g.id, v_custo) ORDER BY g.occurred_at DESC, g.created_at DESC)
                         FROM (SELECT * FROM filtradas ORDER BY occurred_at DESC, created_at DESC OFFSET v_pagina * v_por LIMIT v_por) g),
                      '[]'::jsonb),
    'total', (SELECT count(*) FROM filtradas))
  INTO v_res;
  RETURN v_res;
END;
$$;

CREATE OR REPLACE FUNCTION public.estoque_ajustar(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_item UUID := nullif(p->>'catalog_item_id', '')::uuid;
  v_delta NUMERIC := round((p->>'quantity_delta')::numeric, 3);
  v_motivo TEXT := btrim(coalesce(p->>'reason', ''));
  v_kind TEXT; v_controla BOOLEAN;
  v_id UUID;
BEGIN
  PERFORM public.compras_exige_completo();
  IF v_delta IS NULL OR v_delta = 0 THEN
    RAISE EXCEPTION 'Informe uma diferença diferente de zero.' USING ERRCODE = '23514';
  END IF;
  IF v_motivo = '' THEN
    RAISE EXCEPTION 'Informe o motivo do ajuste.' USING ERRCODE = '23514';
  END IF;
  SELECT kind, controls_stock INTO v_kind, v_controla FROM public.catalog_items WHERE id = v_item;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Produto não encontrado.' USING ERRCODE = 'P0002';
  END IF;
  IF v_kind <> 'produto' OR NOT v_controla THEN
    RAISE EXCEPTION 'Este produto ainda não controla estoque. Use a contagem para começar.' USING ERRCODE = '23514';
  END IF;
  v_id := public.estoque_movimentar(v_item, 'ajuste', v_delta, NULL, 'Ajuste avulso', v_motivo);
  RETURN public.estoque_movimento_json(v_id, TRUE);
END;
$$;

CREATE OR REPLACE FUNCTION public.estoque_produtos_contagem(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_termo TEXT := public.sem_acento(btrim(coalesce(p->>'busca', '')));
  v_categoria TEXT := nullif(btrim(coalesce(p->>'categoria', '')), '');
  v_so_controlados BOOLEAN := coalesce((p->>'apenas_controlados')::boolean, TRUE);
BEGIN
  PERFORM public.compras_exige_completo();
  RETURN coalesce((
    SELECT jsonb_agg(jsonb_build_object('catalog_item_id', c.id, 'code', c.code, 'name', c.name, 'unit', c.unit,
                                        'category', c.category, 'controls_stock', c.controls_stock, 'stock_quantity', c.stock_quantity)
                     ORDER BY c.name, c.id)
      FROM public.catalog_items c
     WHERE c.kind = 'produto' AND (c.active OR c.stock_quantity <> 0)
       AND (NOT v_so_controlados OR c.controls_stock)
       AND (v_categoria IS NULL OR c.category = v_categoria)
       AND (v_termo = '' OR c.busca LIKE '%' || v_termo || '%')), '[]'::jsonb);
END;
$$;

CREATE OR REPLACE FUNCTION public.estoque_aplicar_contagem(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_motivo TEXT := btrim(coalesce(p->>'reason', ''));
  l JSONB;
  v_item UUID; v_contado NUMERIC;
  c public.catalog_items%ROWTYPE;
  v_n INTEGER := 0;
  v_ator TEXT := public.vendas_ator_nome();
BEGIN
  PERFORM public.compras_exige_completo();
  IF v_motivo = '' THEN
    RAISE EXCEPTION 'Informe o motivo da contagem.' USING ERRCODE = '23514';
  END IF;
  IF jsonb_typeof(p->'lines') IS DISTINCT FROM 'array' OR jsonb_array_length(p->'lines') = 0 THEN
    RAISE EXCEPTION 'Informe a quantidade contada de pelo menos um produto.' USING ERRCODE = '23514';
  END IF;
  FOR l IN SELECT * FROM jsonb_array_elements(p->'lines') LOOP
    v_item := nullif(l->>'catalog_item_id', '')::uuid;
    v_contado := round((l->>'counted_quantity')::numeric, 3);
    IF v_contado IS NULL OR v_contado < 0 THEN
      RAISE EXCEPTION 'Quantidade contada inválida.' USING ERRCODE = '23514';
    END IF;
    SELECT * INTO c FROM public.catalog_items WHERE id = v_item FOR UPDATE;
    IF NOT FOUND OR c.kind <> 'produto' THEN
      RAISE EXCEPTION 'Produto não encontrado na contagem.' USING ERRCODE = 'P0002';
    END IF;
    CONTINUE WHEN c.controls_stock AND v_contado = c.stock_quantity;
    PERFORM public.estoque_movimentar(v_item, 'contagem', v_contado - c.stock_quantity, NULL, v_motivo, v_motivo,
                                      NULL, NULL, NULL, NULL, NULL, NULL, v_ator);
    v_n := v_n + 1;
  END LOOP;
  RETURN jsonb_build_object('atualizados', v_n);
END;
$$;

-- ---------------------------------------------------------------------
-- 13. Contas a pagar
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.contas_pagar_listar(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_termo TEXT := public.sem_acento(btrim(coalesce(p->>'busca', '')));
  v_situacao TEXT := coalesce(nullif(p->>'situacao', ''), 'abertas');
  v_ini DATE := nullif(p->>'data_inicio', '')::date;
  v_fim DATE := nullif(p->>'data_fim', '')::date;
  v_fornecedor UUID := nullif(p->>'fornecedor_id', '')::uuid;
  v_categoria UUID := nullif(p->>'categoria_id', '')::uuid;
  v_pagina INTEGER := greatest(coalesce((p->>'pagina')::int, 0), 0);
  v_por INTEGER := least(greatest(coalesce((p->>'por_pagina')::int, 50), 1), 200);
  v_hoje DATE := public.hoje_local();
  v_res JSONB;
BEGIN
  PERFORM public.compras_exige_completo();
  WITH filtradas AS (
    SELECT c.id, c.due_date, c.created_at, c.paid_date,
           CASE WHEN c.status = 'paga' THEN coalesce(c.paid_amount_cents, c.amount_cents) ELSE c.amount_cents END AS valor
      FROM public.payables c
      LEFT JOIN public.suppliers f ON f.id = c.supplier_id
      LEFT JOIN public.financial_categories k ON k.id = c.category_id
     WHERE CASE v_situacao
             WHEN 'abertas' THEN c.status = 'aberta'
             WHEN 'vencidas' THEN c.status = 'aberta' AND c.due_date < v_hoje
             WHEN 'proximos_7' THEN c.status = 'aberta' AND c.due_date BETWEEN v_hoje AND v_hoje + 7
             WHEN 'pagas' THEN c.status = 'paga'
             WHEN 'canceladas' THEN c.status = 'cancelada'
             ELSE TRUE END
       AND (v_fornecedor IS NULL OR c.supplier_id = v_fornecedor)
       AND (v_categoria IS NULL OR c.category_id = v_categoria)
       AND (v_ini IS NULL OR CASE WHEN v_situacao = 'pagas' THEN c.paid_date ELSE c.due_date END >= v_ini)
       AND (v_fim IS NULL OR CASE WHEN v_situacao = 'pagas' THEN c.paid_date ELSE c.due_date END <= v_fim)
       AND (v_termo = '' OR public.sem_acento(concat_ws(' ', c.description, f.name, c.document_ref, k.name, c.notes))
                              LIKE '%' || v_termo || '%')
  ),
  pagina AS (
    SELECT * FROM filtradas
     ORDER BY CASE WHEN v_situacao = 'pagas' THEN coalesce(paid_date, due_date) END DESC NULLS LAST,
              CASE WHEN v_situacao <> 'pagas' THEN due_date END, created_at, id
     OFFSET v_pagina * v_por LIMIT v_por
  )
  SELECT jsonb_build_object(
    'itens', coalesce((SELECT jsonb_agg(public.conta_pagar_json(g.id)
                                        ORDER BY CASE WHEN v_situacao = 'pagas' THEN coalesce(g.paid_date, g.due_date) END DESC NULLS LAST,
                                                 CASE WHEN v_situacao <> 'pagas' THEN g.due_date END, g.created_at, g.id)
                         FROM pagina g), '[]'::jsonb),
    'total', (SELECT count(*) FROM filtradas),
    'total_cents', (SELECT coalesce(sum(valor), 0) FROM filtradas))
  INTO v_res;
  RETURN v_res;
END;
$$;

CREATE OR REPLACE FUNCTION public.conta_pagar_buscar(p_id UUID)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v JSONB;
BEGIN
  PERFORM public.compras_exige_completo();
  v := public.conta_pagar_json(p_id);
  IF v IS NULL THEN
    RAISE EXCEPTION 'Conta a pagar não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  RETURN v;
END;
$$;

-- Confere categoria e fornecedor de uma conta. Uso interno.
CREATE OR REPLACE FUNCTION public.conta_pagar_conferir(p_categoria UUID, p_fornecedor UUID)
RETURNS VOID
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.financial_categories WHERE id = p_categoria AND kind = 'despesa' AND active) THEN
    RAISE EXCEPTION 'Escolha uma categoria de despesa ativa.' USING ERRCODE = '23514';
  END IF;
  IF p_fornecedor IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.suppliers WHERE id = p_fornecedor) THEN
    RAISE EXCEPTION 'Fornecedor não encontrado.' USING ERRCODE = 'P0002';
  END IF;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.conta_pagar_conferir(UUID, UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.conta_pagar_criar(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_desc TEXT := btrim(coalesce(p->>'description', ''));
  v_doc TEXT := nullif(btrim(coalesce(p->>'document_ref', '')), '');
  v_categoria UUID := nullif(p->>'category_id', '')::uuid;
  v_fornecedor UUID := nullif(p->>'supplier_id', '')::uuid;
  v_valor BIGINT := round(coalesce((p->>'amount_cents')::numeric, 0));
  v_venc DATE := nullif(p->>'first_due_date', '')::date;
  v_parcelas INTEGER := greatest(coalesce((p->>'installments')::int, 1), 1);
  v_meses INTEGER := greatest(coalesce((p->>'repeat_months')::int, 1), 1);
  v_obs TEXT := nullif(btrim(coalesce(p->>'notes', '')), '');
  v_ator TEXT := public.vendas_ator_nome();
  v_grupo UUID;
  v_base BIGINT; v_resto BIGINT; v_parcela BIGINT;
  v_ids UUID[] := '{}';
  v_id UUID;
  k INTEGER;
BEGIN
  PERFORM public.compras_exige_completo();
  IF v_desc = '' THEN
    RAISE EXCEPTION 'Informe a descrição da conta.' USING ERRCODE = '23514';
  END IF;
  IF v_valor <= 0 THEN
    RAISE EXCEPTION 'Informe um valor maior que zero.' USING ERRCODE = '23514';
  END IF;
  IF v_venc IS NULL THEN
    RAISE EXCEPTION 'Informe a data do 1º vencimento.' USING ERRCODE = '23514';
  END IF;
  IF v_parcelas > 1 AND v_meses > 1 THEN
    RAISE EXCEPTION 'Escolha ou parcelada ou repetir todo mês.' USING ERRCODE = '23514';
  END IF;
  IF v_parcelas > 60 OR v_meses > 60 THEN
    RAISE EXCEPTION 'No máximo 60 parcelas ou meses.' USING ERRCODE = '23514';
  END IF;
  PERFORM public.conta_pagar_conferir(v_categoria, v_fornecedor);

  IF v_meses > 1 THEN
    v_grupo := gen_random_uuid();
    FOR k IN 0 .. v_meses - 1 LOOP
      INSERT INTO public.payables (supplier_id, description, document_ref, category_id, due_date, amount_cents, installment_label,
                                   recurrence_group_id, notes, created_by_name)
      VALUES (v_fornecedor, v_desc, v_doc, v_categoria, (v_venc + make_interval(months => k))::date, v_valor,
              (k + 1) || '/' || v_meses, v_grupo, v_obs, v_ator)
      RETURNING id INTO v_id;
      v_ids := v_ids || v_id;
    END LOOP;
  ELSE
    -- Divide o total; os centavos que sobram vão na primeira (mesma regra de dividirEmParcelas)
    v_base := v_valor / v_parcelas;
    v_resto := v_valor - v_base * v_parcelas;
    FOR k IN 0 .. v_parcelas - 1 LOOP
      v_parcela := v_base + CASE WHEN k < v_resto THEN 1 ELSE 0 END;
      INSERT INTO public.payables (supplier_id, description, document_ref, category_id, due_date, amount_cents, installment_label,
                                   notes, created_by_name)
      VALUES (v_fornecedor, v_desc, v_doc, v_categoria, (v_venc + make_interval(months => k))::date, v_parcela,
              CASE WHEN v_parcelas > 1 THEN (k + 1) || '/' || v_parcelas END, v_obs, v_ator)
      RETURNING id INTO v_id;
      v_ids := v_ids || v_id;
    END LOOP;
  END IF;
  RETURN (SELECT jsonb_agg(public.conta_pagar_json(x) ORDER BY o) FROM unnest(v_ids) WITH ORDINALITY AS u(x, o));
END;
$$;

CREATE OR REPLACE FUNCTION public.conta_pagar_editar(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_id UUID := nullif(p->>'id', '')::uuid;
  v_desc TEXT := btrim(coalesce(p->>'description', ''));
  v_categoria UUID := nullif(p->>'category_id', '')::uuid;
  v_fornecedor UUID := nullif(p->>'supplier_id', '')::uuid;
  v_valor BIGINT := round(coalesce((p->>'amount_cents')::numeric, 0));
  v_venc DATE := nullif(p->>'due_date', '')::date;
BEGIN
  PERFORM public.compras_exige_completo();
  IF v_desc = '' THEN
    RAISE EXCEPTION 'Informe a descrição da conta.' USING ERRCODE = '23514';
  END IF;
  IF v_valor <= 0 THEN
    RAISE EXCEPTION 'Informe um valor maior que zero.' USING ERRCODE = '23514';
  END IF;
  IF v_venc IS NULL THEN
    RAISE EXCEPTION 'Informe o vencimento.' USING ERRCODE = '23514';
  END IF;
  PERFORM public.conta_pagar_conferir(v_categoria, v_fornecedor);
  UPDATE public.payables
     SET description = v_desc, document_ref = nullif(btrim(coalesce(p->>'document_ref', '')), ''), category_id = v_categoria,
         supplier_id = v_fornecedor, due_date = v_venc, amount_cents = v_valor, notes = nullif(btrim(coalesce(p->>'notes', '')), '')
   WHERE id = v_id AND status = 'aberta';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Somente contas em aberto podem ser editadas.' USING ERRCODE = '23514';
  END IF;
  RETURN public.conta_pagar_json(v_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.conta_pagar_pagar(p JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  c public.payables%ROWTYPE;
  a public.financial_accounts%ROWTYPE;
  v_data DATE := coalesce(nullif(p->>'paid_date', '')::date, public.hoje_local());
  v_forma TEXT := p->>'method';
  v_juros BIGINT := greatest(round(coalesce((p->>'interest_cents')::numeric, 0)), 0);
  v_desconto BIGINT := greatest(round(coalesce((p->>'discount_cents')::numeric, 0)), 0);
  v_valor BIGINT;
  v_mov UUID;
BEGIN
  PERFORM public.compras_exige_completo();
  SELECT * INTO c FROM public.payables WHERE id = nullif(p->>'id', '')::uuid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conta a pagar não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF c.status <> 'aberta' THEN
    RAISE EXCEPTION 'Somente contas em aberto podem ser pagas.' USING ERRCODE = '23514';
  END IF;
  IF v_data > public.hoje_local() THEN
    RAISE EXCEPTION 'A data do pagamento não pode ser no futuro.' USING ERRCODE = '23514';
  END IF;
  IF v_forma IS NULL OR v_forma NOT IN ('dinheiro', 'pix', 'debito', 'credito', 'boleto', 'transferencia', 'cheque') THEN
    RAISE EXCEPTION 'Forma de pagamento inválida.' USING ERRCODE = '23514';
  END IF;
  v_valor := c.amount_cents + v_juros - v_desconto;
  IF v_valor <= 0 THEN
    RAISE EXCEPTION 'O valor pago precisa ser maior que zero.' USING ERRCODE = '23514';
  END IF;
  -- Mesmas regras do extrato: conta de dinheiro só hoje e sem passar do saldo; dinheiro só no caixa
  a := public.financeiro_conferir_conta(nullif(p->>'account_id', '')::uuid, v_data, v_valor);
  IF (a.kind = 'caixa') <> (v_forma = 'dinheiro') THEN
    RAISE EXCEPTION 'Dinheiro sai só pela conta de caixa, e a conta de caixa só aceita dinheiro.' USING ERRCODE = '23514';
  END IF;

  INSERT INTO public.financial_movements (occurred_date, direction, amount_cents, account_id, category_id, method, origin_type,
                                          supplier_id, payable_id, description, created_by_name, created_at)
  VALUES (v_data, 'saida', v_valor, a.id, c.category_id, v_forma, 'conta_pagar', c.supplier_id, c.id,
          'Pagamento: ' || c.description || coalesce(' (' || c.installment_label || ')', ''), public.vendas_ator_nome(), clock_timestamp())
  RETURNING id INTO v_mov;

  UPDATE public.payables
     SET status = 'paga', paid_date = v_data, paid_amount_cents = v_valor, interest_cents = v_juros, discount_cents = v_desconto,
         payment_account_id = a.id, payment_method = v_forma, movement_id = v_mov
   WHERE id = c.id;
  RETURN public.conta_pagar_json(c.id);
END;
$$;

CREATE OR REPLACE FUNCTION public.conta_pagar_estornar(p_id UUID, p_motivo TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  c public.payables%ROWTYPE;
  m public.financial_movements%ROWTYPE;
  v_motivo TEXT := btrim(coalesce(p_motivo, ''));
BEGIN
  PERFORM public.compras_exige_completo();
  IF v_motivo = '' THEN
    RAISE EXCEPTION 'Informe o motivo do estorno.' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO c FROM public.payables WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conta a pagar não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF c.status <> 'paga' THEN
    RAISE EXCEPTION 'Somente contas pagas podem ter o pagamento estornado.' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO m FROM public.financial_movements WHERE id = c.movement_id;
  IF EXISTS (SELECT 1 FROM public.financial_movements e WHERE e.reverses_movement_id = m.id) THEN
    RAISE EXCEPTION 'Este pagamento já foi estornado.' USING ERRCODE = '23514';
  END IF;
  INSERT INTO public.financial_movements (occurred_date, direction, amount_cents, account_id, category_id, method, origin_type,
                                          supplier_id, payable_id, description, reverses_movement_id, reversal_reason,
                                          created_by_name, created_at)
  VALUES (public.hoje_local(), 'entrada', m.amount_cents, m.account_id, m.category_id, m.method, 'conta_pagar', m.supplier_id, c.id,
          'Estorno: ' || m.description, m.id, v_motivo, public.vendas_ator_nome(), clock_timestamp());
  UPDATE public.payables
     SET status = 'aberta', paid_date = NULL, paid_amount_cents = NULL, interest_cents = 0, discount_cents = 0,
         payment_account_id = NULL, payment_method = NULL, movement_id = NULL,
         notes = concat_ws(E'\n', notes, 'Estorno do pagamento: ' || v_motivo)
   WHERE id = c.id;
  RETURN public.conta_pagar_json(c.id);
END;
$$;

CREATE OR REPLACE FUNCTION public.conta_pagar_cancelar(p_id UUID, p_motivo TEXT, p_alcance TEXT DEFAULT 'esta')
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  c public.payables%ROWTYPE;
  v_motivo TEXT := btrim(coalesce(p_motivo, ''));
BEGIN
  PERFORM public.compras_exige_completo();
  IF v_motivo = '' THEN
    RAISE EXCEPTION 'Informe o motivo do cancelamento.' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO c FROM public.payables WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Conta a pagar não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF c.status <> 'aberta' THEN
    RAISE EXCEPTION 'Somente contas em aberto podem ser canceladas.' USING ERRCODE = '23514';
  END IF;
  UPDATE public.payables SET status = 'cancelada', cancel_reason = v_motivo, cancelled_at = NOW()
   WHERE status = 'aberta'
     AND (id = c.id
          OR (p_alcance = 'proximas' AND c.recurrence_group_id IS NOT NULL
              AND recurrence_group_id = c.recurrence_group_id AND due_date >= c.due_date));
  RETURN public.conta_pagar_json(c.id);
END;
$$;

CREATE OR REPLACE FUNCTION public.contas_pagar_resumo()
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE v_hoje DATE := public.hoje_local();
BEGIN
  PERFORM public.compras_exige_completo();
  RETURN (
    SELECT jsonb_build_object(
             'overdue_count', count(*) FILTER (WHERE due_date < v_hoje),
             'overdue_cents', coalesce(sum(amount_cents) FILTER (WHERE due_date < v_hoje), 0),
             'due_today_count', count(*) FILTER (WHERE due_date = v_hoje),
             'due_today_cents', coalesce(sum(amount_cents) FILTER (WHERE due_date = v_hoje), 0),
             'next_7_days_count', count(*) FILTER (WHERE due_date BETWEEN v_hoje AND v_hoje + 7),
             'next_7_days_cents', coalesce(sum(amount_cents) FILTER (WHERE due_date BETWEEN v_hoje AND v_hoje + 7), 0))
      FROM public.payables WHERE status = 'aberta');
END;
$$;

-- ---------------------------------------------------------------------
-- 14. Extrato: o movimento da conta paga mostra a conta como origem
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.movimento_json(p_id UUID, p_saldo BIGINT DEFAULT NULL)
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT jsonb_build_object(
           'id', m.id, 'occurred_date', m.occurred_date, 'created_at', m.created_at, 'direction', m.direction,
           'amount_cents', m.amount_cents, 'account_id', m.account_id, 'account_name', a.name,
           'category_id', m.category_id, 'category_name', c.name, 'method', m.method, 'origin_type', m.origin_type,
           'origin_id', coalesce(m.sale_id, m.service_order_id, m.payable_id),
           'origin_label', coalesce(
               (SELECT s.number FROM public.sales s WHERE s.id = m.sale_id),
               (SELECT 'OS ' || o.number FROM public.service_orders o WHERE o.id = m.service_order_id),
               (SELECT coalesce(pg.document_ref, 'Conta a pagar') || coalesce(' ' || pg.installment_label, '')
                  FROM public.payables pg WHERE pg.id = m.payable_id)),
           'supplier_id', m.supplier_id, 'supplier_name', f.name, 'customer_name', m.customer_name,
           'description', m.description, 'created_by_name', m.created_by_name,
           'is_reversal', m.reverses_movement_id IS NOT NULL,
           'reverses_movement_id', m.reverses_movement_id,
           'reverses_description', (SELECT o.description FROM public.financial_movements o WHERE o.id = m.reverses_movement_id),
           'reversed_by_movement_id', e.id,
           'reversal_reason', coalesce(m.reversal_reason, e.reversal_reason),
           'transfer_pair_id', m.transfer_pair_id,
           'reversible', m.reverses_movement_id IS NULL AND e.id IS NULL AND m.origin_type IN ('avulso', 'transferencia'),
           'running_balance_cents', p_saldo)
    FROM public.financial_movements m
    JOIN public.financial_accounts a ON a.id = m.account_id
    LEFT JOIN public.financial_categories c ON c.id = m.category_id
    LEFT JOIN public.suppliers f ON f.id = m.supplier_id
    LEFT JOIN public.financial_movements e ON e.reverses_movement_id = m.id
   WHERE m.id = p_id;
$$;
REVOKE EXECUTE ON FUNCTION public.movimento_json(UUID, BIGINT) FROM PUBLIC, anon, authenticated;

-- ---------------------------------------------------------------------
-- 15. Relatório "Despesas do mês"
-- ---------------------------------------------------------------------
-- Despesa = saída do extrato com categoria de despesa, sem o movimento estornado e sem o estorno
-- (fica de fora transferência e ajuste de caixa, que não têm categoria).
CREATE OR REPLACE FUNCTION public.relatorio_despesas(p_mes DATE)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_ini DATE := date_trunc('month', coalesce(p_mes, public.hoje_local()))::date;
  v_fim DATE := (date_trunc('month', coalesce(p_mes, public.hoje_local())) + INTERVAL '1 month')::date - 1;
  v_ant_ini DATE := (date_trunc('month', coalesce(p_mes, public.hoje_local())) - INTERVAL '1 month')::date;
  v_ano_ini DATE := (date_trunc('month', coalesce(p_mes, public.hoje_local())) - INTERVAL '1 year')::date;
  v_res JSONB;
BEGIN
  PERFORM public.compras_exige_completo();
  WITH despesas AS (
    SELECT m.*, c.name AS categoria
      FROM public.financial_movements m
      JOIN public.financial_categories c ON c.id = m.category_id AND c.kind = 'despesa'
     WHERE m.direction = 'saida' AND m.reverses_movement_id IS NULL
       AND NOT EXISTS (SELECT 1 FROM public.financial_movements e WHERE e.reverses_movement_id = m.id)
       AND m.occurred_date >= v_ano_ini AND m.occurred_date <= v_fim
  ),
  por_categoria AS (
    SELECT d.category_id, d.categoria,
           coalesce(sum(d.amount_cents) FILTER (WHERE d.occurred_date BETWEEN v_ini AND v_fim), 0)::bigint AS mes,
           coalesce(sum(d.amount_cents) FILTER (WHERE d.occurred_date >= v_ant_ini AND d.occurred_date < v_ini), 0)::bigint AS anterior,
           coalesce(sum(d.amount_cents) FILTER (WHERE d.occurred_date >= v_ano_ini
                                                  AND d.occurred_date < (v_ano_ini + INTERVAL '1 month')::date), 0)::bigint AS ano_anterior
      FROM despesas d
     GROUP BY d.category_id, d.categoria
  ),
  a_pagar AS (
    SELECT p.category_id, count(*) AS qtd, sum(p.amount_cents)::bigint AS valor
      FROM public.payables p
     WHERE p.status = 'aberta' AND p.due_date BETWEEN v_ini AND v_fim
     GROUP BY p.category_id
  ),
  total AS (SELECT coalesce(sum(mes), 0)::bigint AS mes, coalesce(sum(anterior), 0)::bigint AS anterior,
                   coalesce(sum(ano_anterior), 0)::bigint AS ano_anterior FROM por_categoria)
  SELECT jsonb_build_object(
    'mes', to_char(v_ini, 'YYYY-MM'),
    'data_inicio', v_ini, 'data_fim', v_fim,
    'total_pago_cents', (SELECT mes FROM total),
    'total_mes_anterior_cents', (SELECT anterior FROM total),
    'total_ano_anterior_cents', (SELECT ano_anterior FROM total),
    'a_pagar_count', coalesce((SELECT sum(qtd) FROM a_pagar), 0),
    'a_pagar_cents', coalesce((SELECT sum(valor) FROM a_pagar), 0),
    'a_pagar_vencidas_count', (SELECT count(*) FROM public.payables p
                                WHERE p.status = 'aberta' AND p.due_date BETWEEN v_ini AND v_fim AND p.due_date < public.hoje_local()),
    'categorias', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
               'category_id', x.category_id, 'category_name', x.nome,
               'pago_cents', x.mes, 'percentual', CASE WHEN t.mes > 0 THEN round(x.mes * 100.0 / t.mes, 1) ELSE 0 END,
               'mes_anterior_cents', x.anterior, 'ano_anterior_cents', x.ano_anterior,
               'a_pagar_count', x.qtd, 'a_pagar_cents', x.valor)
             ORDER BY x.mes DESC, x.valor DESC, x.nome)
        FROM (SELECT coalesce(pc.category_id, ap.category_id) AS category_id,
                     coalesce(pc.categoria, (SELECT name FROM public.financial_categories WHERE id = ap.category_id)) AS nome,
                     coalesce(pc.mes, 0) AS mes, coalesce(pc.anterior, 0) AS anterior, coalesce(pc.ano_anterior, 0) AS ano_anterior,
                     coalesce(ap.qtd, 0) AS qtd, coalesce(ap.valor, 0) AS valor
                FROM por_categoria pc
                FULL JOIN a_pagar ap ON ap.category_id = pc.category_id) x
        CROSS JOIN total t
       WHERE x.mes > 0 OR x.anterior > 0 OR x.ano_anterior > 0 OR x.qtd > 0), '[]'::jsonb),
    'itens', coalesce((
      SELECT jsonb_agg(jsonb_build_object(
               'movement_id', d.id, 'occurred_date', d.occurred_date, 'category_id', d.category_id, 'category_name', d.categoria,
               'supplier_name', f.name, 'description', d.description, 'account_name', a.name, 'method', d.method,
               'origin_type', d.origin_type, 'amount_cents', d.amount_cents)
             ORDER BY d.occurred_date, d.created_at)
        FROM despesas d
        JOIN public.financial_accounts a ON a.id = d.account_id
        LEFT JOIN public.suppliers f ON f.id = d.supplier_id
       WHERE d.occurred_date BETWEEN v_ini AND v_fim), '[]'::jsonb),
    'a_pagar', coalesce((
      SELECT jsonb_agg(public.conta_pagar_json(p.id) ORDER BY p.due_date, p.created_at)
        FROM public.payables p WHERE p.status = 'aberta' AND p.due_date BETWEEN v_ini AND v_fim), '[]'::jsonb))
  INTO v_res;
  RETURN v_res;
END;
$$;

-- ---------------------------------------------------------------------
-- 16. Permissões das funções chamadas pelas telas
-- ---------------------------------------------------------------------
DO $permissoes$
DECLARE f TEXT;
BEGIN
  FOREACH f IN ARRAY ARRAY[
    'compras_notas_listar(jsonb)', 'compra_nota_buscar(uuid)', 'compras_chaves_existentes(text[])', 'compras_ultima_busca()',
    'compras_produtos_vinculo(text, uuid[])', 'compra_importar_xml(jsonb)', 'compra_criar_manual(jsonb)',
    'compra_dar_entrada(jsonb)', 'compra_desfazer_entrada(uuid, text)', 'compra_ignorar(uuid, text)', 'compra_voltar_pendente(uuid)',
    'estoque_listar(jsonb)', 'estoque_categorias()', 'estoque_salvar_minimo(uuid, numeric)', 'estoque_movimentacoes(jsonb)',
    'estoque_ajustar(jsonb)', 'estoque_produtos_contagem(jsonb)', 'estoque_aplicar_contagem(jsonb)',
    'contas_pagar_listar(jsonb)', 'conta_pagar_buscar(uuid)', 'conta_pagar_criar(jsonb)', 'conta_pagar_editar(jsonb)',
    'conta_pagar_pagar(jsonb)', 'conta_pagar_estornar(uuid, text)', 'conta_pagar_cancelar(uuid, text, text)',
    'contas_pagar_resumo()', 'relatorio_despesas(date)'] LOOP
    EXECUTE format('REVOKE EXECUTE ON FUNCTION public.%s FROM PUBLIC, anon', f);
    EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO authenticated', f);
  END LOOP;
  -- Funções de apoio sem dado sensível
  REVOKE EXECUTE ON FUNCTION public.so_digitos(TEXT) FROM PUBLIC, anon;
  REVOKE EXECUTE ON FUNCTION public.estoque_situacao(NUMERIC, NUMERIC) FROM PUBLIC, anon;
  GRANT EXECUTE ON FUNCTION public.so_digitos(TEXT) TO authenticated;
  GRANT EXECUTE ON FUNCTION public.estoque_situacao(NUMERIC, NUMERIC) TO authenticated;
END
$permissoes$;

COMMIT;
