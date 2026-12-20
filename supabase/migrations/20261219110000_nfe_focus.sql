-- =====================================================================
-- NFC-e e NF-e emitidas pelo sistema, pela Focus NFe (fase 2; 2026-12-19, pedido do usuário). Depende da
-- 20261217100000_nfse_focus.sql (configuração fiscal, colunas de emissão em sale_documents).
--
-- Como funciona (igual à NFS-e):
--   * fiscal_config ganha a parte dos produtos: liga/desliga (nfe_ativa, nasce DESLIGADA), natureza da operação,
--     CSOSN padrão, CST de PIS/COFINS, código do PIX, informações adicionais e IBS/CBS dos produtos (data e alíquotas,
--     que o contador informa; sem elas, a partir da data, a nota não sai).
--   * Número e série: a Focus numera (série configurada no painel da Focus, diferente da do SicWeb). O sistema só
--     guarda a referência de cada tentativa (fiscal_ref_seq).
--   * nfe_previa(venda, modelo)      confere tudo e mostra o que vai na nota.
--   * nfe_iniciar(venda, modelo)     marca a nota "emitindo" e devolve o JSON para a Edge Function `notas-fiscais`.
--   * nfe_registrar_resultado(...)   SÓ service_role (a Edge Function): autorizada, recusada, cancelada.
--   * nfse_consulta_dados / nfse_cancelamento_iniciar passam a devolver o modelo (servem às três notas).
-- Regras: só produto do catálogo com NCM; NF-e exige CPF/CNPJ e endereço completo do cliente; venda para outro estado
-- ainda não sai pelo sistema (DIFAL, falar com o contador). Desconto geral e frete são repartidos entre os itens; os
-- pagamentos, na proporção do valor da nota de produtos na venda (o que falta pagar vai como "a receber").
--
-- Colar no SQL Editor do projeto BRV Control (e no banco do cliente, na instalação dele).
-- Verificação: supabase/verificacao/nfe_focus.sql
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- 1. Configuração dos produtos
-- ---------------------------------------------------------------------
ALTER TABLE public.fiscal_config ADD COLUMN IF NOT EXISTS nfe_ativa BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE public.fiscal_config ADD COLUMN IF NOT EXISTS natureza_operacao TEXT NOT NULL DEFAULT 'Venda de mercadoria';
ALTER TABLE public.fiscal_config ADD COLUMN IF NOT EXISTS csosn_padrao TEXT NOT NULL DEFAULT '102';
ALTER TABLE public.fiscal_config ADD COLUMN IF NOT EXISTS pis_cofins_cst TEXT NOT NULL DEFAULT '49';
ALTER TABLE public.fiscal_config ADD COLUMN IF NOT EXISTS forma_pagamento_pix TEXT NOT NULL DEFAULT '20';
ALTER TABLE public.fiscal_config ADD COLUMN IF NOT EXISTS informacoes_nota_produtos TEXT;
-- IBS/CBS nos produtos: a partir de que dia (NULL = não vão) e as alíquotas (%), informadas pelo contador
ALTER TABLE public.fiscal_config ADD COLUMN IF NOT EXISTS ibs_cbs_produtos_a_partir DATE DEFAULT DATE '2027-03-01';
ALTER TABLE public.fiscal_config ADD COLUMN IF NOT EXISTS cbs_aliquota_produtos NUMERIC(7,4);
ALTER TABLE public.fiscal_config ADD COLUMN IF NOT EXISTS ibs_uf_aliquota_produtos NUMERIC(7,4);
ALTER TABLE public.fiscal_config ADD COLUMN IF NOT EXISTS ibs_mun_aliquota_produtos NUMERIC(7,4);

ALTER TABLE public.fiscal_config DROP CONSTRAINT IF EXISTS fiscal_config_natureza_operacao_check;
ALTER TABLE public.fiscal_config ADD CONSTRAINT fiscal_config_natureza_operacao_check
  CHECK (length(btrim(natureza_operacao)) BETWEEN 1 AND 60);
ALTER TABLE public.fiscal_config DROP CONSTRAINT IF EXISTS fiscal_config_csosn_padrao_check;
ALTER TABLE public.fiscal_config ADD CONSTRAINT fiscal_config_csosn_padrao_check
  CHECK (csosn_padrao IN ('101', '102', '103', '300', '400', '500', '900'));
ALTER TABLE public.fiscal_config DROP CONSTRAINT IF EXISTS fiscal_config_pis_cofins_cst_check;
ALTER TABLE public.fiscal_config ADD CONSTRAINT fiscal_config_pis_cofins_cst_check
  CHECK (pis_cofins_cst ~ '^[0-9]{2}$');
ALTER TABLE public.fiscal_config DROP CONSTRAINT IF EXISTS fiscal_config_forma_pagamento_pix_check;
ALTER TABLE public.fiscal_config ADD CONSTRAINT fiscal_config_forma_pagamento_pix_check
  CHECK (forma_pagamento_pix IN ('17', '20'));
ALTER TABLE public.fiscal_config DROP CONSTRAINT IF EXISTS fiscal_config_informacoes_nota_produtos_check;
ALTER TABLE public.fiscal_config ADD CONSTRAINT fiscal_config_informacoes_nota_produtos_check
  CHECK (informacoes_nota_produtos IS NULL OR length(informacoes_nota_produtos) <= 2000);
ALTER TABLE public.fiscal_config DROP CONSTRAINT IF EXISTS fiscal_config_aliquotas_produtos_check;
ALTER TABLE public.fiscal_config ADD CONSTRAINT fiscal_config_aliquotas_produtos_check
  CHECK (coalesce(cbs_aliquota_produtos, 0) BETWEEN 0 AND 30 AND coalesce(ibs_uf_aliquota_produtos, 0) BETWEEN 0 AND 30
         AND coalesce(ibs_mun_aliquota_produtos, 0) BETWEEN 0 AND 30);
ALTER TABLE public.fiscal_config DROP CONSTRAINT IF EXISTS fiscal_config_ativa_completa;
ALTER TABLE public.fiscal_config ADD CONSTRAINT fiscal_config_ativa_completa
  CHECK ((NOT nfse_ativa AND NOT nfe_ativa) OR cnpj IS NOT NULL);

-- Referência de cada tentativa na Focus (a Focus numera a nota; a referência só identifica o envio)
CREATE SEQUENCE IF NOT EXISTS public.fiscal_ref_seq;
REVOKE ALL ON SEQUENCE public.fiscal_ref_seq FROM PUBLIC, anon, authenticated;

-- UF pelo código IBGE do município (2 primeiros dígitos)
CREATE OR REPLACE FUNCTION public.fiscal_uf_do_ibge(p_codigo TEXT)
RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT CASE left(coalesce(p_codigo, ''), 2)
    WHEN '11' THEN 'RO' WHEN '12' THEN 'AC' WHEN '13' THEN 'AM' WHEN '14' THEN 'RR' WHEN '15' THEN 'PA'
    WHEN '16' THEN 'AP' WHEN '17' THEN 'TO' WHEN '21' THEN 'MA' WHEN '22' THEN 'PI' WHEN '23' THEN 'CE'
    WHEN '24' THEN 'RN' WHEN '25' THEN 'PB' WHEN '26' THEN 'PE' WHEN '27' THEN 'AL' WHEN '28' THEN 'SE'
    WHEN '29' THEN 'BA' WHEN '31' THEN 'MG' WHEN '32' THEN 'ES' WHEN '33' THEN 'RJ' WHEN '35' THEN 'SP'
    WHEN '41' THEN 'PR' WHEN '42' THEN 'SC' WHEN '43' THEN 'RS' WHEN '50' THEN 'MS' WHEN '51' THEN 'MT'
    WHEN '52' THEN 'GO' WHEN '53' THEN 'DF' END;
$$;

-- ---------------------------------------------------------------------
-- 2. Montagem da NFC-e / NF-e (a prévia e o envio usam a mesma conta)
-- ---------------------------------------------------------------------
-- Devolve { erros[], avisos[], payload, nota_id, modelo, cep_destinatario, resumo }. Não confere permissão.
CREATE OR REPLACE FUNCTION public.nfe_montar(p_venda UUID, p_modelo TEXT)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  s public.sales%ROWTYPE;
  d public.sale_documents%ROWTYPE;
  c public.fiscal_config%ROWTYPE;
  cli public.customers%ROWTYPE;
  e public.customer_addresses%ROWTYPE;
  it RECORD;
  pg RECORD;
  v_nome_modelo TEXT := CASE p_modelo WHEN 'nfe' THEN 'NF-e' ELSE 'NFC-e' END;
  v_erros TEXT[] := ARRAY[]::TEXT[];
  v_avisos TEXT[] := ARRAY[]::TEXT[];
  v_hoje DATE := public.hoje_local();
  v_uf_empresa TEXT;
  v_doc TEXT;
  v_tel TEXT;
  v_cep TEXT;
  v_ie TEXT;
  v_ind_ie INTEGER := 9;
  v_tem_endereco BOOLEAN := FALSE;
  v_sem_ncm TEXT;
  v_avulsos TEXT;
  v_itens JSONB := '[]'::jsonb;
  v_resumo_itens JSONB := '[]'::jsonb;
  v_pags JSONB := '[]'::jsonb;
  v_resumo_pags JSONB := '[]'::jsonb;
  v_n INTEGER;
  v_i INTEGER := 0;
  v_soma_itens BIGINT;
  v_desc_geral BIGINT;
  v_frete BIGINT;
  v_desc_acum BIGINT := 0;
  v_frete_acum BIGINT := 0;
  v_desc_i BIGINT;
  v_frete_i BIGINT;
  v_bruto BIGINT;
  v_liquido BIGINT;
  v_item JSONB;
  v_ibs BOOLEAN;
  v_cbs_v NUMERIC; v_uf_v NUMERIC; v_mun_v NUMERIC;
  v_tot_base NUMERIC := 0; v_tot_cbs NUMERIC := 0; v_tot_uf NUMERIC := 0; v_tot_mun NUMERIC := 0;
  v_pago_nota BIGINT;
  v_pg_acum BIGINT := 0;
  v_pg_n INTEGER;
  v_pg_i INTEGER := 0;
  v_pg_v BIGINT;
  v_forma TEXT;
  v_os INTEGER;
  v_info TEXT;
  v_p JSONB;
BEGIN
  IF p_modelo IS NULL OR p_modelo NOT IN ('nfce', 'nfe') THEN
    RAISE EXCEPTION 'Modelo de nota de produtos inválido.' USING ERRCODE = '22023';
  END IF;
  SELECT * INTO s FROM public.sales WHERE id = p_venda;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO c FROM public.fiscal_config WHERE id;
  SELECT * INTO d FROM public.sale_documents WHERE sale_id = p_venda AND "group" = 'produtos';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('erros', jsonb_build_array('Esta venda não tem produtos: não há NFC-e/NF-e a emitir.'),
                              'avisos', '[]'::jsonb);
  END IF;
  v_uf_empresa := public.fiscal_uf_do_ibge(c.codigo_municipio);

  IF s.status = 'cancelada' THEN
    v_erros := array_append(v_erros, 'Venda cancelada não recebe nota.');
  END IF;
  IF d.status = 'emitida' THEN
    v_erros := array_append(v_erros, format('A nota de produtos desta venda já foi emitida (%s nº %s).', upper(d.model), d.number));
  ELSIF d.status = 'emitindo' THEN
    v_erros := array_append(v_erros, 'A nota de produtos desta venda está em processamento. Use "Atualizar situação".');
  END IF;
  IF NOT c.nfe_ativa THEN
    v_erros := array_append(v_erros, 'A emissão de NFC-e/NF-e pelo sistema está desligada (Vendas > Configuração fiscal).');
  END IF;
  IF c.cnpj IS NULL THEN
    v_erros := array_append(v_erros, 'Falta o CNPJ da empresa (Vendas > Configuração fiscal).');
  END IF;
  IF d.amount_cents <= 0 THEN
    v_erros := array_append(v_erros, 'O valor dos produtos desta venda é zero.');
  END IF;

  -- Produtos: só do catálogo e com NCM
  SELECT string_agg(DISTINCT i.name, ', ') INTO v_avulsos
    FROM public.sale_items i
   WHERE i.sale_id = p_venda AND i.kind = 'produto' AND i.catalog_item_id IS NULL;
  IF v_avulsos IS NOT NULL THEN
    v_erros := array_append(v_erros, format('Produto avulso (fora do catálogo) não tem NCM: %s. Cadastre no catálogo e refaça a venda, ou registre a nota emitida fora do sistema.', v_avulsos));
  END IF;
  SELECT string_agg(DISTINCT i.name, ', ') INTO v_sem_ncm
    FROM public.sale_items i
    JOIN public.catalog_items ci ON ci.id = i.catalog_item_id
   WHERE i.sale_id = p_venda AND i.kind = 'produto' AND ci.ncm IS NULL;
  IF v_sem_ncm IS NOT NULL THEN
    v_erros := array_append(v_erros, format('Falta o NCM no catálogo: %s.', v_sem_ncm));
  END IF;

  -- Destinatário
  IF s.customer_id IS NOT NULL THEN
    SELECT * INTO cli FROM public.customers WHERE id = s.customer_id;
  END IF;
  v_doc := upper(regexp_replace(coalesce(nullif(s.invoice_document, ''), s.customer_document, ''), '[^0-9A-Za-z]', '', 'g'));
  IF v_doc <> '' AND length(v_doc) NOT IN (11, 14) THEN
    v_erros := array_append(v_erros, 'O CPF/CNPJ da nota está incompleto.');
  END IF;
  IF s.address_id IS NOT NULL THEN
    SELECT * INTO e FROM public.customer_addresses WHERE id = s.address_id;
  ELSIF s.customer_id IS NOT NULL THEN
    SELECT * INTO e FROM public.customer_addresses
     WHERE customer_id = s.customer_id AND active ORDER BY is_primary DESC, created_at LIMIT 1;
  END IF;
  v_tem_endereco := e.id IS NOT NULL AND length(btrim(coalesce(e.street, ''))) >= 2 AND length(btrim(coalesce(e.district, ''))) >= 2
                    AND length(btrim(coalesce(e.city, ''))) >= 2 AND e.state IS NOT NULL;
  v_cep := regexp_replace(coalesce(e.zip_code, ''), '[^0-9]', '', 'g');
  IF length(v_cep) <> 8 THEN
    v_cep := NULL;
  END IF;
  v_tel := regexp_replace(coalesce(cli.phone, ''), '[^0-9]', '', 'g');
  IF length(v_tel) NOT BETWEEN 10 AND 11 THEN
    v_tel := NULL;
  END IF;
  -- Inscrição estadual: só vale se o documento da nota é o do cadastro do cliente
  IF v_doc <> '' AND v_doc = upper(coalesce(cli.document, '')) AND length(v_doc) = 14 THEN
    IF public.sem_acento(lower(coalesce(cli.state_registration, ''))) LIKE 'isent%' THEN
      v_ind_ie := 2;
    ELSIF regexp_replace(coalesce(cli.state_registration, ''), '[^0-9]', '', 'g') ~ '^[0-9]{2,14}$' THEN
      v_ind_ie := 1;
      v_ie := regexp_replace(cli.state_registration, '[^0-9]', '', 'g');
    END IF;
  END IF;

  IF p_modelo = 'nfe' THEN
    IF v_doc = '' THEN
      v_erros := array_append(v_erros, 'A NF-e precisa do CPF/CNPJ do cliente.');
    END IF;
    IF NOT v_tem_endereco THEN
      v_erros := array_append(v_erros, 'A NF-e precisa do endereço completo do cliente (rua, bairro, cidade e UF).');
    ELSIF e.state <> v_uf_empresa THEN
      v_erros := array_append(v_erros, format('Cliente de outro estado (%s): a NF-e interestadual ainda não sai pelo sistema. Fale com o contador.', e.state));
    END IF;
  ELSE
    IF v_doc = '' AND d.amount_cents >= 1000000 THEN
      v_erros := array_append(v_erros, 'NFC-e de R$ 10.000,00 ou mais precisa do CPF/CNPJ do cliente.');
    END IF;
    IF length(v_doc) = 14 THEN
      v_avisos := array_append(v_avisos, 'Cliente com CNPJ: confirme se não é o caso de NF-e.');
    END IF;
  END IF;

  -- Itens: desconto geral e frete repartidos na proporção do valor de cada item (o último leva a sobra)
  SELECT count(*), coalesce(sum(i.total_cents), 0) INTO v_n, v_soma_itens
    FROM public.sale_items i WHERE i.sale_id = p_venda AND i.kind = 'produto';
  v_frete := CASE WHEN s.products_subtotal_cents > 0 THEN s.freight_cents ELSE 0 END;
  v_desc_geral := greatest(v_soma_itens + v_frete - d.amount_cents, 0);
  v_ibs := c.ibs_cbs_produtos_a_partir IS NOT NULL AND v_hoje >= c.ibs_cbs_produtos_a_partir;
  IF v_ibs AND (c.cbs_aliquota_produtos IS NULL OR c.ibs_uf_aliquota_produtos IS NULL OR c.ibs_mun_aliquota_produtos IS NULL) THEN
    v_erros := array_append(v_erros, format('A partir de %s a nota de produtos leva IBS/CBS: faltam as alíquotas (Vendas > Configuração fiscal; o contador informa).',
                                    to_char(c.ibs_cbs_produtos_a_partir, 'DD/MM/YYYY')));
  END IF;

  FOR it IN
    SELECT i.*, ci.code AS c_code, ci.ncm, ci.cfop, ci.csosn, ci.origin, ci.invoice_description
      FROM public.sale_items i
      LEFT JOIN public.catalog_items ci ON ci.id = i.catalog_item_id
     WHERE i.sale_id = p_venda AND i.kind = 'produto'
     ORDER BY i.sort_order, i.id
  LOOP
    v_i := v_i + 1;
    IF v_i = v_n THEN
      v_desc_i := v_desc_geral - v_desc_acum;
      v_frete_i := v_frete - v_frete_acum;
    ELSE
      v_desc_i := CASE WHEN v_soma_itens = 0 THEN 0 ELSE round(v_desc_geral * it.total_cents::numeric / v_soma_itens) END;
      v_frete_i := CASE WHEN v_soma_itens = 0 THEN 0 ELSE round(v_frete * it.total_cents::numeric / v_soma_itens) END;
    END IF;
    v_desc_acum := v_desc_acum + v_desc_i;
    v_frete_acum := v_frete_acum + v_frete_i;
    v_bruto := it.total_cents + it.discount_cents;
    v_desc_i := v_desc_i + it.discount_cents;
    v_liquido := v_bruto - v_desc_i + v_frete_i;

    v_item := jsonb_build_object(
      'numero_item', v_i,
      'codigo_produto', left(coalesce(nullif(btrim(it.c_code), ''), it.code), 60),
      'descricao', left(coalesce(nullif(btrim(it.invoice_description), ''), it.name), 120),
      'codigo_ncm', it.ncm,
      'cfop', coalesce(it.cfop, '5102'),
      'unidade_comercial', left(upper(btrim(it.unit)), 6),
      'quantidade_comercial', it.quantity,
      'valor_unitario_comercial', round(it.unit_price_cents / 100.0, 2),
      'valor_bruto', round(v_bruto / 100.0, 2),
      'valor_desconto', CASE WHEN v_desc_i > 0 THEN round(v_desc_i / 100.0, 2) END,
      'valor_frete', CASE WHEN v_frete_i > 0 THEN round(v_frete_i / 100.0, 2) END,
      'icms_origem', coalesce(it.origin, 0)::text,
      'icms_situacao_tributaria', coalesce(it.csosn, c.csosn_padrao),
      'pis_situacao_tributaria', c.pis_cofins_cst,
      'cofins_situacao_tributaria', c.pis_cofins_cst);
    IF v_ibs THEN
      v_cbs_v := round(v_liquido / 100.0 * coalesce(c.cbs_aliquota_produtos, 0) / 100.0, 2);
      v_uf_v := round(v_liquido / 100.0 * coalesce(c.ibs_uf_aliquota_produtos, 0) / 100.0, 2);
      v_mun_v := round(v_liquido / 100.0 * coalesce(c.ibs_mun_aliquota_produtos, 0) / 100.0, 2);
      v_item := v_item || jsonb_build_object(
        'ibs_cbs_situacao_tributaria', c.ibs_cbs_cst,
        'ibs_cbs_classificacao_tributaria', c.ibs_cbs_class,
        'ibs_cbs_base_calculo', round(v_liquido / 100.0, 2),
        'cbs_aliquota', c.cbs_aliquota_produtos, 'cbs_valor', v_cbs_v,
        'ibs_uf_aliquota', c.ibs_uf_aliquota_produtos, 'ibs_uf_valor', v_uf_v,
        'ibs_mun_aliquota', c.ibs_mun_aliquota_produtos, 'ibs_mun_valor', v_mun_v,
        'ibs_valor_total', v_uf_v + v_mun_v,
        'valor_total_item', round(v_liquido / 100.0, 2));
      v_tot_base := v_tot_base + round(v_liquido / 100.0, 2);
      v_tot_cbs := v_tot_cbs + v_cbs_v;
      v_tot_uf := v_tot_uf + v_uf_v;
      v_tot_mun := v_tot_mun + v_mun_v;
    END IF;
    v_itens := v_itens || jsonb_build_array(jsonb_strip_nulls(v_item));
    v_resumo_itens := v_resumo_itens || jsonb_build_array(jsonb_build_object(
      'descricao', left(coalesce(nullif(btrim(it.invoice_description), ''), it.name), 120),
      'ncm', it.ncm, 'quantidade', it.quantity, 'unidade', it.unit, 'valor_cents', v_liquido));
  END LOOP;

  -- Pagamentos na proporção da nota de produtos na venda; o que falta pagar vai como "a receber"
  v_pago_nota := CASE WHEN s.total_cents <= 0 THEN 0
                      WHEN s.paid_cents >= s.total_cents THEN d.amount_cents
                      ELSE least(d.amount_cents, round(s.paid_cents::numeric * d.amount_cents / s.total_cents)) END;
  SELECT count(*) INTO v_pg_n FROM public.sale_payments WHERE sale_id = p_venda;
  FOR pg IN SELECT * FROM public.sale_payments WHERE sale_id = p_venda ORDER BY paid_at, id LOOP
    v_pg_i := v_pg_i + 1;
    v_pg_v := CASE WHEN v_pg_i = v_pg_n THEN v_pago_nota - v_pg_acum
                   ELSE least(v_pago_nota - v_pg_acum, round(pg.amount_cents::numeric * d.amount_cents / greatest(s.total_cents, 1))) END;
    CONTINUE WHEN v_pg_v <= 0;
    v_pg_acum := v_pg_acum + v_pg_v;
    v_forma := CASE pg.method WHEN 'dinheiro' THEN '01' WHEN 'cheque' THEN '02' WHEN 'credito' THEN '03' WHEN 'debito' THEN '04'
                              WHEN 'boleto' THEN '15' WHEN 'pix' THEN c.forma_pagamento_pix WHEN 'transferencia' THEN '18' ELSE '99' END;
    v_pags := v_pags || jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
      'indicador_pagamento', 0,
      'forma_pagamento', v_forma,
      'valor_pagamento', round(v_pg_v / 100.0, 2),
      'tipo_integracao', CASE WHEN v_forma IN ('03', '04', '17') THEN 2 END,
      'descricao_pagamento', CASE WHEN v_forma = '99' THEN 'Outros' END)));
    v_resumo_pags := v_resumo_pags || jsonb_build_array(jsonb_build_object('forma', pg.method, 'valor_cents', v_pg_v));
  END LOOP;
  IF d.amount_cents - v_pg_acum > 0 THEN
    v_pags := v_pags || jsonb_build_array(jsonb_build_object(
      'indicador_pagamento', 1, 'forma_pagamento', '99', 'descricao_pagamento', 'A receber',
      'valor_pagamento', round((d.amount_cents - v_pg_acum) / 100.0, 2)));
    v_resumo_pags := v_resumo_pags || jsonb_build_array(jsonb_build_object('forma', 'a_receber', 'valor_cents', d.amount_cents - v_pg_acum));
    IF p_modelo = 'nfce' THEN
      v_avisos := array_append(v_avisos, 'Venda ainda não paga por inteiro: a parte em aberto vai na nota como "a receber".');
    END IF;
  END IF;

  -- Informações adicionais: texto da configuração + a venda (e a OS) de origem
  SELECT o.number INTO v_os FROM public.service_orders o WHERE o.id = s.service_order_id;
  v_info := left(concat_ws(E'\n', nullif(btrim(coalesce(c.informacoes_nota_produtos, '')), ''),
                           'Referente à venda ' || s.number || CASE WHEN v_os IS NOT NULL THEN ' (OS ' || v_os || ')' ELSE '' END), 2000);

  v_p := jsonb_build_object(
    'natureza_operacao', c.natureza_operacao,
    'cnpj_emitente', c.cnpj,
    'local_destino', 1,
    'consumidor_final', 1,
    'presenca_comprador', 1,
    'modalidade_frete', CASE WHEN v_frete > 0 THEN 0 ELSE 9 END,
    'informacoes_adicionais_contribuinte', v_info,
    'items', v_itens,
    'formas_pagamento', v_pags);
  IF p_modelo = 'nfe' THEN
    v_p := v_p || jsonb_build_object('tipo_documento', 1, 'finalidade_emissao', 1);
  END IF;
  IF v_doc <> '' THEN
    v_p := v_p || jsonb_build_object(
      CASE WHEN length(v_doc) = 11 THEN 'cpf_destinatario' ELSE 'cnpj_destinatario' END, v_doc,
      'nome_destinatario', left(s.customer_name, 60));
  END IF;
  IF p_modelo = 'nfe' THEN
    v_p := v_p || jsonb_build_object(
      'indicador_inscricao_estadual_destinatario', v_ind_ie,
      'inscricao_estadual_destinatario', v_ie,
      'telefone_destinatario', v_tel,
      'email_destinatario', CASE WHEN length(btrim(coalesce(cli.email, ''))) BETWEEN 1 AND 60 THEN btrim(cli.email) END);
    IF v_tem_endereco THEN
      v_p := v_p || jsonb_build_object(
        'logradouro_destinatario', left(btrim(e.street), 60),
        'numero_destinatario', left(coalesce(nullif(btrim(e.number), ''), 'S/N'), 60),
        'complemento_destinatario', left(nullif(btrim(coalesce(e.complement, '')), ''), 60),
        'bairro_destinatario', left(btrim(e.district), 60),
        'municipio_destinatario', left(btrim(e.city), 60),
        'uf_destinatario', e.state,
        'cep_destinatario', v_cep);
    END IF;
  END IF;
  IF v_ibs THEN
    v_p := v_p || jsonb_build_object(
      'ibs_cbs_base_calculo', v_tot_base, 'cbs_valor_total', v_tot_cbs, 'ibs_uf_valor_total', v_tot_uf,
      'ibs_mun_valor_total', v_tot_mun, 'ibs_valor_total', v_tot_uf + v_tot_mun);
  END IF;

  RETURN jsonb_build_object(
    'erros', to_jsonb(v_erros),
    'avisos', to_jsonb(v_avisos),
    'payload', jsonb_strip_nulls(v_p),
    'nota_id', d.id,
    'modelo', p_modelo,
    'cep_destinatario', CASE WHEN p_modelo = 'nfe' AND v_tem_endereco THEN v_cep END,
    'resumo', jsonb_build_object(
      'ambiente', c.ambiente,
      'modelo', p_modelo,
      'destinatario', CASE WHEN v_doc <> '' THEN s.customer_name ELSE 'Consumidor não identificado' END,
      'documento', nullif(v_doc, ''),
      'endereco', CASE WHEN p_modelo = 'nfe' AND v_tem_endereco THEN
                    concat_ws(', ', e.street, coalesce(nullif(btrim(e.number), ''), 'S/N'), nullif(btrim(coalesce(e.complement, '')), ''),
                              e.district, e.city || '/' || e.state, CASE WHEN v_cep IS NOT NULL THEN 'CEP ' || v_cep END) END,
      'valor_cents', d.amount_cents,
      'natureza', c.natureza_operacao,
      'ibs_cbs', v_ibs,
      'itens', v_resumo_itens,
      'pagamentos', v_resumo_pags));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfe_montar(UUID, TEXT) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.nfe_previa(p_venda UUID, p_modelo TEXT)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT public.pode_vender() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  RETURN public.nfe_montar(p_venda, p_modelo) - 'cep_destinatario';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfe_previa(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nfe_previa(UUID, TEXT) TO authenticated;

-- Marca "emitindo" e devolve o JSON. Chamada pela Edge Function com o login de quem clicou.
CREATE OR REPLACE FUNCTION public.nfe_iniciar(p_venda UUID, p_modelo TEXT)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  c public.fiscal_config%ROWTYPE;
  v_m JSONB;
  v_nota UUID;
  v_ref TEXT;
  v_p JSONB;
  v_texto TEXT;
  v_agora TEXT;
BEGIN
  IF NOT public.pode_vender() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  PERFORM 1 FROM public.sales WHERE id = p_venda FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  PERFORM 1 FROM public.sale_documents WHERE sale_id = p_venda AND "group" = 'produtos' FOR UPDATE;

  v_m := public.nfe_montar(p_venda, p_modelo);
  IF jsonb_array_length(v_m->'erros') > 0 THEN
    SELECT string_agg(x, ' ') INTO v_texto FROM jsonb_array_elements_text(v_m->'erros') AS x;
    RAISE EXCEPTION '%', v_texto USING ERRCODE = '23514';
  END IF;
  v_nota := (v_m->>'nota_id')::uuid;

  SELECT * INTO c FROM public.fiscal_config WHERE id;
  v_ref := format('%s%s-%s', CASE c.ambiente WHEN 'producao' THEN '' ELSE 'teste-' END, p_modelo, nextval('public.fiscal_ref_seq'));
  -- Emissão 1 minuto antes de agora: a SEFAZ recusa nota com horário à frente do relógio dela
  v_agora := to_char((now() - interval '1 minute') AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SS') || '-03:00';
  v_p := (v_m->'payload') || jsonb_build_object('data_emissao', v_agora);
  IF p_modelo = 'nfe' THEN
    v_p := v_p || jsonb_build_object('data_entrada_saida', v_agora);
  END IF;

  UPDATE public.sale_documents
     SET model = p_modelo, status = 'emitindo', provider = 'focus', provider_ref = v_ref, environment = c.ambiente,
         dps_series = NULL, dps_number = NULL, competence_date = public.hoje_local(),
         request_payload = v_p, sent_at = NOW(), checked_at = NULL,
         number = NULL, series = NULL, access_key = NULL, verification_code = NULL, xml_url = NULL, pdf_url = NULL,
         error_message = NULL, cancel_reason = NULL, issued_at = NULL, cancelled_at = NULL
   WHERE id = v_nota;
  PERFORM public.venda_evento(p_venda, format('%s enviada para autorização%s.',
    CASE p_modelo WHEN 'nfe' THEN 'NF-e' ELSE 'NFC-e' END,
    CASE WHEN c.ambiente = 'homologacao' THEN ' em ambiente de TESTE, sem valor fiscal' ELSE '' END));

  RETURN jsonb_build_object('nota_id', v_nota, 'ref', v_ref, 'ambiente', c.ambiente, 'modelo', p_modelo, 'payload', v_p,
                            'cep_destinatario', v_m->'cep_destinatario');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfe_iniciar(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nfe_iniciar(UUID, TEXT) TO authenticated;

-- Resultado vindo da Focus. SÓ a Edge Function (service_role) grava.
-- p_resultado: { situacao: autorizado | processando | erro | cancelado | erro_cancelamento,
--                numero, serie, chave, url_pdf, url_xml, data_emissao, mensagem, motivo, payload, ator_nome }
CREATE OR REPLACE FUNCTION public.nfe_registrar_resultado(p_nota UUID, p_ref TEXT, p_resultado JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  d public.sale_documents%ROWTYPE;
  v_sit TEXT := p_resultado->>'situacao';
  v_ator TEXT := coalesce(nullif(p_resultado->>'ator_nome', ''), 'Sistema');
  v_msg TEXT := left(coalesce(nullif(btrim(p_resultado->>'mensagem'), ''), 'A SEFAZ recusou a nota, sem detalhar o motivo.'), 2000);
  v_amb TEXT;
  v_nome TEXT;
BEGIN
  SELECT * INTO d FROM public.sale_documents WHERE id = p_nota FOR UPDATE;
  IF NOT FOUND OR d.provider_ref IS DISTINCT FROM p_ref OR d."group" <> 'produtos' THEN
    RETURN jsonb_build_object('ignorado', TRUE);
  END IF;
  v_amb := CASE WHEN d.environment = 'homologacao' THEN ' (TESTE)' ELSE '' END;
  v_nome := CASE d.model WHEN 'nfe' THEN 'NF-e' ELSE 'NFC-e' END;

  IF p_resultado ? 'payload' AND jsonb_typeof(p_resultado->'payload') = 'object' AND d.status = 'emitindo' THEN
    UPDATE public.sale_documents SET request_payload = p_resultado->'payload' WHERE id = p_nota;
  END IF;

  IF v_sit = 'autorizado' THEN
    IF d.status IN ('emitindo', 'erro') THEN
      UPDATE public.sale_documents
         SET status = 'emitida', number = left(p_resultado->>'numero', 60), series = left(p_resultado->>'serie', 10),
             access_key = left(p_resultado->>'chave', 60),
             pdf_url = CASE WHEN p_resultado->>'url_pdf' ~ '^https://' THEN p_resultado->>'url_pdf' END,
             xml_url = CASE WHEN p_resultado->>'url_xml' ~ '^https://' THEN p_resultado->>'url_xml' END,
             issued_at = coalesce((p_resultado->>'data_emissao')::timestamptz, NOW()),
             error_message = NULL, checked_at = NOW()
       WHERE id = p_nota;
      INSERT INTO public.sale_events (sale_id, description, actor_name, created_at)
      VALUES (d.sale_id, format('%s nº %s autorizada%s.', v_nome, p_resultado->>'numero', v_amb), v_ator, clock_timestamp());
      PERFORM public.venda_atualiza_busca(d.sale_id);
    END IF;
  ELSIF v_sit = 'processando' THEN
    UPDATE public.sale_documents SET checked_at = NOW() WHERE id = p_nota;
  ELSIF v_sit = 'erro' THEN
    IF d.status = 'emitindo' THEN
      UPDATE public.sale_documents SET status = 'erro', error_message = v_msg, checked_at = NOW() WHERE id = p_nota;
      INSERT INTO public.sale_events (sale_id, description, actor_name, created_at)
      VALUES (d.sale_id, format('%s recusada%s: %s', v_nome, v_amb, left(v_msg, 400)), v_ator, clock_timestamp());
    END IF;
  ELSIF v_sit = 'cancelado' THEN
    IF d.status <> 'cancelada' THEN
      UPDATE public.sale_documents
         SET status = 'cancelada', cancel_reason = coalesce(nullif(p_resultado->>'motivo', ''), d.cancel_reason, 'Cancelada na SEFAZ.'),
             cancelled_at = NOW(), checked_at = NOW()
       WHERE id = p_nota;
      INSERT INTO public.sale_events (sale_id, description, actor_name, created_at)
      VALUES (d.sale_id, format('%s nº %s cancelada%s. Motivo: %s', v_nome, coalesce(d.number, '?'), v_amb,
                                coalesce(nullif(p_resultado->>'motivo', ''), 'não informado')), v_ator, clock_timestamp());
    END IF;
  ELSIF v_sit = 'erro_cancelamento' THEN
    INSERT INTO public.sale_events (sale_id, description, actor_name, created_at)
    VALUES (d.sale_id, format('Pedido de cancelamento da %s nº %s recusado: %s', v_nome, coalesce(d.number, '?'), left(v_msg, 400)),
            v_ator, clock_timestamp());
  ELSE
    RAISE EXCEPTION 'Situação desconhecida: %', v_sit USING ERRCODE = '22023';
  END IF;

  RETURN jsonb_build_object('sale_id', d.sale_id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfe_registrar_resultado(UUID, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nfe_registrar_resultado(UUID, TEXT, JSONB) TO service_role;

-- ---------------------------------------------------------------------
-- 3. Consulta e cancelamento servem às três notas: devolvem o modelo
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.nfse_consulta_dados(p_nota UUID)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  d public.sale_documents%ROWTYPE;
BEGIN
  IF NOT public.pode_vender() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO d FROM public.sale_documents WHERE id = p_nota;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nota fiscal não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF d.provider_ref IS NULL THEN
    RAISE EXCEPTION 'Esta nota não foi emitida pelo sistema.' USING ERRCODE = '23514';
  END IF;
  RETURN jsonb_build_object('nota_id', d.id, 'ref', d.provider_ref, 'ambiente', d.environment, 'status', d.status,
                            'modelo', d.model);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfse_consulta_dados(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nfse_consulta_dados(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION public.nfse_cancelamento_iniciar(p_nota UUID, p_motivo TEXT)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  d public.sale_documents%ROWTYPE;
  v_motivo TEXT := btrim(regexp_replace(coalesce(p_motivo, ''), '\s+', ' ', 'g'));
BEGIN
  IF NOT public.pode_vender() OR public.nivel_financeiro() <> 'completo' THEN
    RAISE EXCEPTION 'Só o acesso financeiro completo cancela nota.' USING ERRCODE = '42501';
  END IF;
  IF length(v_motivo) < 15 OR length(v_motivo) > 255 THEN
    RAISE EXCEPTION 'Explique o motivo do cancelamento com 15 a 255 caracteres.' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO d FROM public.sale_documents WHERE id = p_nota;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nota fiscal não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF d.status <> 'emitida' OR d.provider_ref IS NULL THEN
    RAISE EXCEPTION 'Só uma nota emitida pelo sistema é cancelada por aqui.' USING ERRCODE = '23514';
  END IF;
  RETURN jsonb_build_object('nota_id', d.id, 'ref', d.provider_ref, 'ambiente', d.environment, 'motivo', v_motivo,
                            'ator_nome', public.vendas_ator_nome(), 'modelo', d.model);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfse_cancelamento_iniciar(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nfse_cancelamento_iniciar(UUID, TEXT) TO authenticated;

COMMIT;
