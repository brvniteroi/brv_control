-- =====================================================================
-- NFS-e nacional emitida pelo sistema, pela Focus NFe (2026-12-17, pedido do usuário: "emissão de notas unificada,
-- serviços e produtos, de forma mais fácil"). Fase 1 = NFS-e (obrigatória com IBS/CBS a partir de 01/01/2027 para o
-- Simples); a fase 2 (NFC-e/NF-e, até 01/03/2027) usa a mesma configuração e o mesmo botão.
--
-- Como funciona:
--   * fiscal_config (uma linha)       ambiente (homologação/produção), CNPJ, inscrição municipal, série da DPS, regras do
--                                     Simples e de IBS/CBS. Lê quem vende; altera só o admin. Nasce DESLIGADA.
--   * fiscal_aliquotas_simples        alíquota efetiva do Simples de cada mês (o contador manda todo mês). Sem a do mês
--                                     da venda, a NFS-e não sai.
--   * catalog_items                   service_code vira o "código de tributação nacional" (6 dígitos, ex. 140601) e
--                                     ganha nbs_code (9 dígitos) e operation_indicator (6 dígitos). Serviço sem código
--                                     não emite.
--   * fiscal_dps_numeracao            último número de DPS por ambiente e série (só as funções mexem).
--   * sale_documents                  ganha a referência na Focus, ambiente, série/número da DPS, código de verificação,
--                                     competência e o JSON enviado. XML e PDF continuam fora do banco (só o link).
--   * nfse_previa(venda)              confere tudo e mostra o que vai na nota (sem reservar número).
--   * nfse_iniciar(venda)             reserva o número da DPS, marca a nota "emitindo" e devolve o JSON para a Edge
--                                     Function `notas-fiscais`, que envia à Focus.
--   * nfse_registrar_resultado(...)   SÓ service_role (a Edge Function): grava autorizada, recusada, cancelada.
--   * nfse_consulta_dados / nfse_cancelamento_iniciar   conferem a permissão antes de a Edge Function consultar ou
--                                     cancelar na Focus.
-- Regras: emite quem vende (pode_vender); cancela só o acesso financeiro completo. Uma NFS-e por venda: serviços com
-- códigos fiscais diferentes na mesma venda bloqueiam (pendente com o contador). IBS/CBS vão na nota a partir da
-- competência configurada (padrão 01/01/2027).
--
-- Colar no SQL Editor do projeto BRV Control (e, na instalação do cliente, no banco dele também).
-- Verificação: supabase/verificacao/nfse_focus.sql
-- =====================================================================
BEGIN;

-- ---------------------------------------------------------------------
-- 1. Configuração fiscal (uma linha só)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fiscal_config (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  nfse_ativa BOOLEAN NOT NULL DEFAULT FALSE,
  ambiente TEXT NOT NULL DEFAULT 'homologacao' CHECK (ambiente IN ('homologacao', 'producao')),
  cnpj TEXT CHECK (cnpj IS NULL OR cnpj ~ '^[0-9A-Z]{12}[0-9]{2}$'),
  inscricao_municipal TEXT CHECK (inscricao_municipal IS NULL OR inscricao_municipal ~ '^[0-9A-Za-z]{1,15}$'),
  codigo_municipio TEXT NOT NULL DEFAULT '3303302' CHECK (codigo_municipio ~ '^[0-9]{7}$'),   -- IBGE (Niterói)
  -- Simples Nacional: 1 = não optante, 2 = MEI, 3 = ME/EPP
  opcao_simples SMALLINT NOT NULL DEFAULT 3 CHECK (opcao_simples IN (1, 2, 3)),
  -- Regime de apuração do Simples: 1 = tudo pelo SN; 2 = federais pelo SN e ISS pela NFS-e; 3 = tudo pela NFS-e
  regime_apuracao_simples SMALLINT NOT NULL DEFAULT 1 CHECK (regime_apuracao_simples IN (1, 2, 3)),
  regime_especial SMALLINT NOT NULL DEFAULT 0 CHECK (regime_especial BETWEEN 0 AND 9),
  -- Série da DPS pelo sistema próprio: 1 a 49999 (as séries do emissor web do governo são outras)
  serie_dps TEXT NOT NULL DEFAULT '1' CHECK (serie_dps ~ '^[0-9]{1,5}$' AND serie_dps::INTEGER BETWEEN 1 AND 49999),
  -- IBS/CBS: a partir de que competência vão na NFS-e (contador: 01/01/2027; até 31/12/2026 a nota vai sem)
  ibs_cbs_a_partir DATE NOT NULL DEFAULT DATE '2027-01-01',
  ibs_cbs_cst TEXT NOT NULL DEFAULT '000' CHECK (ibs_cbs_cst ~ '^[0-9]{3}$'),
  ibs_cbs_class TEXT NOT NULL DEFAULT '000001' CHECK (ibs_cbs_class ~ '^[0-9]{6}$'),
  consumidor_final SMALLINT NOT NULL DEFAULT 1 CHECK (consumidor_final IN (0, 1)),
  informacoes_complementares TEXT CHECK (informacoes_complementares IS NULL OR length(informacoes_complementares) <= 1000),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE SET NULL,
  CONSTRAINT fiscal_config_ativa_completa CHECK (NOT nfse_ativa OR cnpj IS NOT NULL)
);
INSERT INTO public.fiscal_config (id) VALUES (TRUE) ON CONFLICT (id) DO NOTHING;

DROP TRIGGER IF EXISTS set_updated_at ON public.fiscal_config;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.fiscal_config
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.fiscal_config ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fiscal_config FROM anon;
DROP POLICY IF EXISTS "Quem vende lê" ON public.fiscal_config;
CREATE POLICY "Quem vende lê" ON public.fiscal_config FOR SELECT TO authenticated
  USING ((SELECT public.pode_vender()) OR (SELECT public.nivel_financeiro()) = 'completo');
DROP POLICY IF EXISTS "Só admin altera" ON public.fiscal_config;
CREATE POLICY "Só admin altera" ON public.fiscal_config FOR UPDATE TO authenticated
  USING ((SELECT public.eh_admin())) WITH CHECK ((SELECT public.eh_admin()));
-- Sem INSERT/DELETE: a linha é criada aqui e nunca sai

-- ---------------------------------------------------------------------
-- 2. Alíquota efetiva do Simples por mês
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fiscal_aliquotas_simples (
  competencia DATE PRIMARY KEY CHECK (extract(day FROM competencia) = 1),
  aliquota NUMERIC(7,4) NOT NULL CHECK (aliquota > 0 AND aliquota <= 33),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by_name TEXT
);
DROP TRIGGER IF EXISTS set_updated_at ON public.fiscal_aliquotas_simples;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.fiscal_aliquotas_simples
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.fiscal_aliquota_quem()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  NEW.updated_by_name := public.vendas_ator_nome();
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS fiscal_aliquota_quem ON public.fiscal_aliquotas_simples;
CREATE TRIGGER fiscal_aliquota_quem BEFORE INSERT OR UPDATE ON public.fiscal_aliquotas_simples
  FOR EACH ROW EXECUTE FUNCTION public.fiscal_aliquota_quem();

ALTER TABLE public.fiscal_aliquotas_simples ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fiscal_aliquotas_simples FROM anon;
DROP POLICY IF EXISTS "Quem vende lê" ON public.fiscal_aliquotas_simples;
CREATE POLICY "Quem vende lê" ON public.fiscal_aliquotas_simples FOR SELECT TO authenticated
  USING ((SELECT public.pode_vender()) OR (SELECT public.nivel_financeiro()) = 'completo');
DROP POLICY IF EXISTS "Financeiro completo informa" ON public.fiscal_aliquotas_simples;
CREATE POLICY "Financeiro completo informa" ON public.fiscal_aliquotas_simples FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.nivel_financeiro()) = 'completo');
DROP POLICY IF EXISTS "Financeiro completo corrige" ON public.fiscal_aliquotas_simples;
CREATE POLICY "Financeiro completo corrige" ON public.fiscal_aliquotas_simples FOR UPDATE TO authenticated
  USING ((SELECT public.nivel_financeiro()) = 'completo') WITH CHECK ((SELECT public.nivel_financeiro()) = 'completo');
DROP POLICY IF EXISTS "Financeiro completo exclui" ON public.fiscal_aliquotas_simples;
CREATE POLICY "Financeiro completo exclui" ON public.fiscal_aliquotas_simples FOR DELETE TO authenticated
  USING ((SELECT public.nivel_financeiro()) = 'completo');

-- ---------------------------------------------------------------------
-- 3. Códigos fiscais do serviço no catálogo
-- ---------------------------------------------------------------------
-- service_code era texto livre ("14.01"); passa a ser o código de tributação nacional, 6 dígitos (14.06.01 -> 140601)
UPDATE public.catalog_items SET service_code = NULLIF(regexp_replace(service_code, '[^0-9]', '', 'g'), '')
 WHERE service_code IS NOT NULL;
UPDATE public.catalog_items SET service_code = NULL WHERE service_code IS NOT NULL AND service_code !~ '^[0-9]{6}$';
ALTER TABLE public.catalog_items DROP CONSTRAINT IF EXISTS catalog_items_service_code_check;
ALTER TABLE public.catalog_items ADD CONSTRAINT catalog_items_service_code_check
  CHECK (service_code IS NULL OR service_code ~ '^[0-9]{6}$');

ALTER TABLE public.catalog_items ADD COLUMN IF NOT EXISTS nbs_code TEXT;
ALTER TABLE public.catalog_items DROP CONSTRAINT IF EXISTS catalog_items_nbs_code_check;
ALTER TABLE public.catalog_items ADD CONSTRAINT catalog_items_nbs_code_check
  CHECK (nbs_code IS NULL OR nbs_code ~ '^[0-9]{9}$');
ALTER TABLE public.catalog_items ADD COLUMN IF NOT EXISTS operation_indicator TEXT;
ALTER TABLE public.catalog_items DROP CONSTRAINT IF EXISTS catalog_items_operation_indicator_check;
ALTER TABLE public.catalog_items ADD CONSTRAINT catalog_items_operation_indicator_check
  CHECK (operation_indicator IS NULL OR operation_indicator ~ '^[0-9]{6}$');

-- A visão da lista do catálogo expande c.* na criação: refeita para trazer as colunas novas (mesmo texto de antes)
DROP VIEW IF EXISTS public.catalogo_itens;
CREATE VIEW public.catalogo_itens WITH (security_invoker = true) AS
SELECT c.*,
       (EXISTS (SELECT 1 FROM public.quote_items qi WHERE qi.catalog_item_id = c.id)
        OR EXISTS (SELECT 1 FROM public.sale_items si WHERE si.catalog_item_id = c.id)) AS has_usage,
       (c.active AND c.kind = 'produto' AND NOT c.type_reviewed AND public.catalogo_parece_servico(c.name)) AS sugere_servico
  FROM public.catalog_items c;
REVOKE ALL ON public.catalogo_itens FROM anon;
GRANT SELECT ON public.catalogo_itens TO authenticated;

-- Preenche só o que o contador já respondeu (27/11/2026), nos serviços domésticos ainda sem código:
--   instalação/desinstalação = 14.06.01, NBS 1.0106.32.00, indicador 020201 (fixado no imóvel);
--   manutenção, limpeza, carga de gás, conserto e visita = 14.01.01, NBS 1.0106.32.00, indicador 050102 (endereço de
--   quem paga). Sistema central, splitão e cortina de ar ficam em branco (outro NBS), como andaime, elétrica, tubulação
--   e placa (pergunta 5 do contador).
UPDATE public.catalog_items
   SET service_code = '140601', nbs_code = '101063200', operation_indicator = '020201'
 WHERE kind = 'servico' AND service_code IS NULL
   AND public.sem_acento(name) ~ '(^|[^a-z])(des|re)?instala'
   AND public.sem_acento(name) !~ '(central|splitao|cortina|[0-9] ?tr\M)';
UPDATE public.catalog_items
   SET service_code = '140101', nbs_code = '101063200', operation_indicator = '050102'
 WHERE kind = 'servico' AND service_code IS NULL
   AND public.sem_acento(name) ~ '(manut|limpeza|carga de gas|visita|troca de|soldagem|reparo em motor|conserto)'
   AND public.sem_acento(name) !~ '(central|splitao|cortina|[0-9] ?tr\M|placa)';

-- ---------------------------------------------------------------------
-- 4. Numeração da DPS e dados da emissão na nota da venda
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.fiscal_dps_numeracao (
  ambiente TEXT NOT NULL CHECK (ambiente IN ('homologacao', 'producao')),
  serie TEXT NOT NULL,
  ultimo_numero BIGINT NOT NULL DEFAULT 0 CHECK (ultimo_numero >= 0),
  PRIMARY KEY (ambiente, serie)
);
ALTER TABLE public.fiscal_dps_numeracao ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.fiscal_dps_numeracao FROM anon, authenticated;
-- Sem política: só as funções (SECURITY DEFINER) leem e gravam

ALTER TABLE public.sale_documents ADD COLUMN IF NOT EXISTS provider TEXT;
ALTER TABLE public.sale_documents ADD COLUMN IF NOT EXISTS provider_ref TEXT;
ALTER TABLE public.sale_documents ADD COLUMN IF NOT EXISTS environment TEXT;
ALTER TABLE public.sale_documents ADD COLUMN IF NOT EXISTS dps_series TEXT;
ALTER TABLE public.sale_documents ADD COLUMN IF NOT EXISTS dps_number BIGINT;
ALTER TABLE public.sale_documents ADD COLUMN IF NOT EXISTS verification_code TEXT;
ALTER TABLE public.sale_documents ADD COLUMN IF NOT EXISTS competence_date DATE;
ALTER TABLE public.sale_documents ADD COLUMN IF NOT EXISTS request_payload JSONB;
ALTER TABLE public.sale_documents ADD COLUMN IF NOT EXISTS sent_at TIMESTAMPTZ;
ALTER TABLE public.sale_documents ADD COLUMN IF NOT EXISTS checked_at TIMESTAMPTZ;
ALTER TABLE public.sale_documents DROP CONSTRAINT IF EXISTS sale_documents_environment_check;
ALTER TABLE public.sale_documents ADD CONSTRAINT sale_documents_environment_check
  CHECK (environment IS NULL OR environment IN ('homologacao', 'producao'));
CREATE UNIQUE INDEX IF NOT EXISTS sale_documents_provider_ref_key ON public.sale_documents (provider_ref)
  WHERE provider_ref IS NOT NULL;

-- Venda com nota em processamento na prefeitura não pode ser cancelada (a nota pode sair autorizada logo depois)
CREATE OR REPLACE FUNCTION public.sales_bloqueia_cancelar_nota_emitindo()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NEW.status = 'cancelada' AND OLD.status <> 'cancelada'
     AND EXISTS (SELECT 1 FROM public.sale_documents d WHERE d.sale_id = NEW.id AND d.status = 'emitindo') THEN
    RAISE EXCEPTION 'A nota fiscal desta venda ainda está em processamento. Atualize a situação da nota antes de cancelar a venda.'
      USING ERRCODE = '23514';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS sales_bloqueia_cancelar_nota_emitindo ON public.sales;
CREATE TRIGGER sales_bloqueia_cancelar_nota_emitindo BEFORE UPDATE OF status ON public.sales
  FOR EACH ROW EXECUTE FUNCTION public.sales_bloqueia_cancelar_nota_emitindo();

-- ---------------------------------------------------------------------
-- 5. Montagem da NFS-e (a prévia e o envio usam a mesma conta)
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.fiscal_quantidade_texto(p NUMERIC)
RETURNS TEXT
LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$
  SELECT replace(rtrim(rtrim(to_char(coalesce(p, 0), 'FM999999990.999'), '0'), '.'), '.', ',');
$$;

-- Devolve { erros[], avisos[], payload, cep_tomador, cep_prestacao, resumo }. Não confere permissão (quem chama confere).
CREATE OR REPLACE FUNCTION public.nfse_montar(p_venda UUID)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  s public.sales%ROWTYPE;
  d public.sale_documents%ROWTYPE;
  c public.fiscal_config%ROWTYPE;
  cli public.customers%ROWTYPE;
  e public.customer_addresses%ROWTYPE;
  v_erros TEXT[] := ARRAY[]::TEXT[];
  v_avisos TEXT[] := ARRAY[]::TEXT[];
  v_comp DATE;
  v_aliq NUMERIC;
  v_sem_codigo TEXT;
  v_combinacoes INTEGER;
  v_cod TEXT;
  v_nbs TEXT;
  v_ind TEXT;
  v_doc TEXT;
  v_tel TEXT;
  v_cep TEXT;
  v_desc TEXT;
  v_os INTEGER;
  v_ibs BOOLEAN;
  v_p JSONB;
BEGIN
  SELECT * INTO s FROM public.sales WHERE id = p_venda;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  SELECT * INTO c FROM public.fiscal_config WHERE id;
  SELECT * INTO d FROM public.sale_documents WHERE sale_id = p_venda AND "group" = 'servicos';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('erros', jsonb_build_array('Esta venda não tem serviços: não há NFS-e a emitir.'),
                              'avisos', '[]'::jsonb);
  END IF;

  IF s.status = 'cancelada' THEN
    v_erros := array_append(v_erros, 'Venda cancelada não recebe nota.');
  END IF;
  IF d.status = 'emitida' THEN
    v_erros := array_append(v_erros, format('A NFS-e desta venda já foi emitida (nº %s).', d.number));
  ELSIF d.status = 'emitindo' THEN
    v_erros := array_append(v_erros, 'A NFS-e desta venda está em processamento. Use "Atualizar situação".');
  END IF;
  IF NOT c.nfse_ativa THEN
    v_erros := array_append(v_erros, 'A emissão da NFS-e pelo sistema está desligada (Vendas > Configuração fiscal).');
  END IF;
  -- A inscrição municipal é opcional: a Focus pede para omiti-la onde ela não está registrada no Emissor Nacional.
  IF c.cnpj IS NULL THEN
    v_erros := array_append(v_erros, 'Falta o CNPJ da empresa (Vendas > Configuração fiscal).');
  END IF;
  IF d.amount_cents <= 0 THEN
    v_erros := array_append(v_erros, 'O valor dos serviços desta venda é zero.');
  END IF;

  -- Competência = dia da venda em Niterói; alíquota do Simples desse mês
  v_comp := (s.created_at AT TIME ZONE 'America/Sao_Paulo')::date;
  SELECT a.aliquota INTO v_aliq FROM public.fiscal_aliquotas_simples a
   WHERE a.competencia = date_trunc('month', v_comp)::date;
  IF v_aliq IS NULL THEN
    v_erros := array_append(v_erros, format('Falta a alíquota do Simples de %s (Vendas > Configuração fiscal). O contador informa todo mês.',
                                 to_char(v_comp, 'MM/YYYY')));
  END IF;

  -- Códigos fiscais: vêm do catálogo; item avulso segue os demais serviços da venda
  SELECT string_agg(DISTINCT i.name, ', ')
    INTO v_sem_codigo
    FROM public.sale_items i
    JOIN public.catalog_items ci ON ci.id = i.catalog_item_id
   WHERE i.sale_id = p_venda AND i.kind = 'servico'
     AND (ci.service_code IS NULL OR ci.nbs_code IS NULL OR ci.operation_indicator IS NULL);
  IF v_sem_codigo IS NOT NULL THEN
    v_erros := array_append(v_erros, format('Falta o código fiscal (tributação nacional, NBS e indicador da operação) no catálogo: %s.', v_sem_codigo));
  END IF;
  SELECT count(DISTINCT (ci.service_code, ci.nbs_code, ci.operation_indicator)),
         min(ci.service_code), min(ci.nbs_code), min(ci.operation_indicator)
    INTO v_combinacoes, v_cod, v_nbs, v_ind
    FROM public.sale_items i
    JOIN public.catalog_items ci ON ci.id = i.catalog_item_id
   WHERE i.sale_id = p_venda AND i.kind = 'servico'
     AND ci.service_code IS NOT NULL AND ci.nbs_code IS NOT NULL AND ci.operation_indicator IS NOT NULL;
  IF v_combinacoes > 1 THEN
    v_erros := array_append(v_erros, ('Os serviços desta venda têm códigos fiscais diferentes (por exemplo, instalação e manutenção). '
                           || 'Por enquanto sai uma NFS-e por venda: emita pelo portal ou separe em duas vendas.'));
  ELSIF v_combinacoes = 0 AND v_sem_codigo IS NULL THEN
    v_erros := array_append(v_erros, 'Os serviços desta venda são avulsos (fora do catálogo): não há código fiscal para a NFS-e.');
  END IF;

  -- Tomador
  IF s.customer_id IS NOT NULL THEN
    SELECT * INTO cli FROM public.customers WHERE id = s.customer_id;
  END IF;
  v_doc := upper(regexp_replace(coalesce(nullif(s.invoice_document, ''), s.customer_document, ''), '[^0-9A-Za-z]', '', 'g'));
  IF v_doc <> '' AND length(v_doc) NOT IN (11, 14) THEN
    v_erros := array_append(v_erros, 'O CPF/CNPJ da nota está incompleto.');
  ELSIF v_doc = '' THEN
    v_avisos := array_append(v_avisos, 'Nota sem CPF/CNPJ: o tomador fica como não identificado.');
  END IF;

  IF s.address_id IS NOT NULL THEN
    SELECT * INTO e FROM public.customer_addresses WHERE id = s.address_id;
  ELSIF s.customer_id IS NOT NULL THEN
    SELECT * INTO e FROM public.customer_addresses
     WHERE customer_id = s.customer_id AND active ORDER BY is_primary DESC, created_at LIMIT 1;
  END IF;
  v_cep := regexp_replace(coalesce(e.zip_code, ''), '[^0-9]', '', 'g');
  IF length(v_cep) <> 8 THEN
    v_cep := NULL;
  END IF;
  IF v_doc <> '' AND v_cep IS NULL THEN
    v_avisos := array_append(v_avisos, 'Endereço do cliente sem CEP: a nota sai sem o endereço do tomador.');
  END IF;
  v_tel := regexp_replace(coalesce(cli.phone, ''), '[^0-9]', '', 'g');
  IF length(v_tel) NOT BETWEEN 10 AND 11 THEN
    v_tel := NULL;
  END IF;

  -- Descrição: um serviço por linha + a venda (e a OS) de origem. Nunca "mão de obra" (orientação do contador):
  -- o texto vem do catálogo (descrição para a NFS-e ou o nome).
  SELECT string_agg(format('%s %s - %s', public.fiscal_quantidade_texto(i.quantity), i.unit,
                           coalesce(nullif(btrim(ci.invoice_description), ''), i.name)), E'\n' ORDER BY i.sort_order)
    INTO v_desc
    FROM public.sale_items i
    LEFT JOIN public.catalog_items ci ON ci.id = i.catalog_item_id
   WHERE i.sale_id = p_venda AND i.kind = 'servico';
  SELECT o.number INTO v_os FROM public.service_orders o WHERE o.id = s.service_order_id;
  v_desc := left(coalesce(v_desc, '') || E'\n' || 'Referente à venda ' || s.number
                 || CASE WHEN v_os IS NOT NULL THEN ' (OS ' || v_os || ')' ELSE '' END, 1000);

  v_ibs := v_comp >= c.ibs_cbs_a_partir;

  v_p := jsonb_build_object(
    'data_competencia', to_char(v_comp, 'YYYY-MM-DD'),
    'codigo_municipio_emissora', c.codigo_municipio,
    'emitente_dps', 1,
    'cnpj_prestador', c.cnpj,
    'inscricao_municipal_prestador', c.inscricao_municipal,
    'codigo_opcao_simples_nacional', c.opcao_simples,
    'regime_especial_tributacao', c.regime_especial,
    'codigo_municipio_prestacao', c.codigo_municipio,
    'codigo_tributacao_nacional_iss', v_cod,
    'codigo_nbs', v_nbs,
    'descricao_servico', v_desc,
    'valor_servico', round(d.amount_cents / 100.0, 2),
    'tributacao_iss', 1,
    'tipo_retencao_iss', 1,
    'informacoes_complementares', nullif(btrim(coalesce(c.informacoes_complementares, '')), ''));
  IF c.opcao_simples = 3 THEN
    v_p := v_p || jsonb_build_object('regime_tributario_simples_nacional', c.regime_apuracao_simples,
                                     'percentual_total_tributos_simples_nacional', round(v_aliq, 2));
  END IF;
  IF v_doc <> '' THEN
    v_p := v_p || jsonb_build_object(
      CASE WHEN length(v_doc) = 11 THEN 'cpf_tomador' ELSE 'cnpj_tomador' END, v_doc,
      'razao_social_tomador', left(s.customer_name, 150),
      'email_tomador', CASE WHEN length(btrim(coalesce(cli.email, ''))) BETWEEN 1 AND 80 THEN btrim(cli.email) END,
      'telefone_tomador', v_tel);
    IF v_cep IS NOT NULL THEN
      v_p := v_p || jsonb_build_object(
        'logradouro_tomador', left(e.street, 255),
        'numero_tomador', left(coalesce(nullif(btrim(e.number), ''), 'S/N'), 60),
        'complemento_tomador', left(nullif(btrim(coalesce(e.complement, '')), ''), 156),
        'bairro_tomador', left(coalesce(nullif(btrim(e.district), ''), 'Não informado'), 60),
        'cep_tomador', v_cep);
    END IF;
  END IF;
  IF v_ibs THEN
    v_p := v_p || jsonb_build_object(
      'ibs_cbs_situacao_tributaria', c.ibs_cbs_cst,
      'ibs_cbs_classificacao_tributaria', c.ibs_cbs_class,
      'finalidade_emissao', 0,
      'consumidor_final', c.consumidor_final,
      'indicador_destinatario', 0,
      'codigo_indicador_operacao', v_ind);
  END IF;

  RETURN jsonb_build_object(
    'erros', to_jsonb(v_erros),
    'avisos', to_jsonb(v_avisos),
    'payload', jsonb_strip_nulls(v_p),
    'nota_id', d.id,
    'cep_tomador', CASE WHEN v_doc <> '' THEN v_cep END,
    -- local da prestação: o endereço do atendimento; sem CEP, o município da empresa
    'cep_prestacao', v_cep,
    'resumo', jsonb_build_object(
      'ambiente', c.ambiente,
      'tomador', CASE WHEN v_doc <> '' THEN s.customer_name ELSE 'Tomador não identificado' END,
      'documento', nullif(v_doc, ''),
      'endereco', CASE WHEN v_cep IS NOT NULL AND v_doc <> '' THEN
                    concat_ws(', ', e.street, coalesce(nullif(btrim(e.number), ''), 'S/N'), nullif(btrim(coalesce(e.complement, '')), ''),
                              e.district, e.city || '/' || e.state, 'CEP ' || v_cep) END,
      'valor_cents', d.amount_cents,
      'competencia', to_char(v_comp, 'YYYY-MM-DD'),
      'aliquota_simples', v_aliq,
      'codigo_tributacao', v_cod,
      'codigo_nbs', v_nbs,
      'indicador_operacao', v_ind,
      'ibs_cbs', v_ibs,
      'descricao', v_desc));
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfse_montar(UUID) FROM PUBLIC, anon, authenticated;

-- Prévia para a tela (não reserva número nem muda nada)
CREATE OR REPLACE FUNCTION public.nfse_previa(p_venda UUID)
RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF NOT public.pode_vender() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  RETURN public.nfse_montar(p_venda) - 'cep_tomador' - 'cep_prestacao';
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfse_previa(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nfse_previa(UUID) TO authenticated;

-- Reserva o número da DPS e marca "emitindo". Chamada pela Edge Function com o login de quem clicou.
CREATE OR REPLACE FUNCTION public.nfse_iniciar(p_venda UUID)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  c public.fiscal_config%ROWTYPE;
  s public.sales%ROWTYPE;
  v_m JSONB;
  v_nota UUID;
  v_num BIGINT;
  v_ref TEXT;
  v_p JSONB;
  v_texto TEXT;
BEGIN
  IF NOT public.pode_vender() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO s FROM public.sales WHERE id = p_venda FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  PERFORM 1 FROM public.sale_documents WHERE sale_id = p_venda AND "group" = 'servicos' FOR UPDATE;

  v_m := public.nfse_montar(p_venda);
  IF jsonb_array_length(v_m->'erros') > 0 THEN
    SELECT string_agg(x, ' ') INTO v_texto FROM jsonb_array_elements_text(v_m->'erros') AS x;
    RAISE EXCEPTION '%', v_texto USING ERRCODE = '23514';
  END IF;
  v_nota := (v_m->>'nota_id')::uuid;

  SELECT * INTO c FROM public.fiscal_config WHERE id;
  INSERT INTO public.fiscal_dps_numeracao AS n (ambiente, serie, ultimo_numero) VALUES (c.ambiente, c.serie_dps, 1)
  ON CONFLICT (ambiente, serie) DO UPDATE SET ultimo_numero = n.ultimo_numero + 1
  RETURNING ultimo_numero INTO v_num;
  v_ref := format('%s-%s-%s', CASE c.ambiente WHEN 'producao' THEN 'nfse' ELSE 'teste-nfse' END, c.serie_dps, v_num);

  -- Emissão 1 minuto antes de agora: a Receita recusa DPS com horário à frente do relógio dela
  v_p := (v_m->'payload') || jsonb_build_object(
    'data_emissao', to_char((now() - interval '1 minute') AT TIME ZONE 'America/Sao_Paulo', 'YYYY-MM-DD"T"HH24:MI:SS') || '-03:00',
    'serie_dps', c.serie_dps,
    'numero_dps', v_num::text);

  UPDATE public.sale_documents
     SET model = 'nfse', status = 'emitindo', provider = 'focus', provider_ref = v_ref, environment = c.ambiente,
         dps_series = c.serie_dps, dps_number = v_num, competence_date = (v_p->>'data_competencia')::date,
         request_payload = v_p, sent_at = NOW(), checked_at = NULL,
         number = NULL, series = NULL, access_key = NULL, verification_code = NULL, xml_url = NULL, pdf_url = NULL,
         error_message = NULL, cancel_reason = NULL, issued_at = NULL, cancelled_at = NULL
   WHERE id = v_nota;
  PERFORM public.venda_evento(p_venda, format('NFS-e enviada para autorização (DPS série %s nº %s)%s.',
    c.serie_dps, v_num, CASE WHEN c.ambiente = 'homologacao' THEN ' em ambiente de TESTE, sem valor fiscal' ELSE '' END));

  RETURN jsonb_build_object('nota_id', v_nota, 'ref', v_ref, 'ambiente', c.ambiente, 'payload', v_p,
                            'cep_tomador', v_m->'cep_tomador', 'cep_prestacao', v_m->'cep_prestacao');
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfse_iniciar(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nfse_iniciar(UUID) TO authenticated;

-- Dados para consultar a situação na Focus (confere a permissão de quem pediu)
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
  RETURN jsonb_build_object('nota_id', d.id, 'ref', d.provider_ref, 'ambiente', d.environment, 'status', d.status);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfse_consulta_dados(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nfse_consulta_dados(UUID) TO authenticated;

-- Confere quem pode cancelar e o motivo (a Receita pede de 15 a 255 caracteres)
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
                            'ator_nome', public.vendas_ator_nome());
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfse_cancelamento_iniciar(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nfse_cancelamento_iniciar(UUID, TEXT) TO authenticated;

-- Resultado vindo da Focus. SÓ a Edge Function (service_role) grava: ninguém marca nota como autorizada pela API.
-- p_resultado: { situacao: autorizado | processando | erro | cancelado | erro_cancelamento,
--                numero, codigo_verificacao, chave, url_pdf, url_xml, data_emissao, mensagem, motivo, payload, ator_nome }
CREATE OR REPLACE FUNCTION public.nfse_registrar_resultado(p_nota UUID, p_ref TEXT, p_resultado JSONB)
RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  d public.sale_documents%ROWTYPE;
  v_sit TEXT := p_resultado->>'situacao';
  v_ator TEXT := coalesce(nullif(p_resultado->>'ator_nome', ''), 'Sistema');
  v_msg TEXT := left(coalesce(nullif(btrim(p_resultado->>'mensagem'), ''), 'A prefeitura recusou a nota, sem detalhar o motivo.'), 2000);
  v_amb TEXT;
BEGIN
  SELECT * INTO d FROM public.sale_documents WHERE id = p_nota FOR UPDATE;
  IF NOT FOUND OR d.provider_ref IS DISTINCT FROM p_ref THEN
    -- Resposta de uma tentativa antiga: ignora
    RETURN jsonb_build_object('ignorado', TRUE);
  END IF;
  v_amb := CASE WHEN d.environment = 'homologacao' THEN ' (TESTE)' ELSE '' END;

  IF p_resultado ? 'payload' AND jsonb_typeof(p_resultado->'payload') = 'object' AND d.status = 'emitindo' THEN
    UPDATE public.sale_documents SET request_payload = p_resultado->'payload' WHERE id = p_nota;
  END IF;

  IF v_sit = 'autorizado' THEN
    IF d.status IN ('emitindo', 'erro') THEN
      UPDATE public.sale_documents
         SET status = 'emitida', number = left(p_resultado->>'numero', 60), series = d.dps_series,
             verification_code = left(p_resultado->>'codigo_verificacao', 60), access_key = left(p_resultado->>'chave', 60),
             pdf_url = CASE WHEN p_resultado->>'url_pdf' ~ '^https://' THEN p_resultado->>'url_pdf' END,
             xml_url = CASE WHEN p_resultado->>'url_xml' ~ '^https://' THEN p_resultado->>'url_xml' END,
             issued_at = coalesce((p_resultado->>'data_emissao')::timestamptz, NOW()),
             error_message = NULL, checked_at = NOW()
       WHERE id = p_nota;
      INSERT INTO public.sale_events (sale_id, description, actor_name, created_at)
      VALUES (d.sale_id, format('NFS-e nº %s autorizada%s.', p_resultado->>'numero', v_amb), v_ator, clock_timestamp());
      PERFORM public.venda_atualiza_busca(d.sale_id);
    END IF;
  ELSIF v_sit = 'processando' THEN
    UPDATE public.sale_documents SET checked_at = NOW() WHERE id = p_nota;
  ELSIF v_sit = 'erro' THEN
    IF d.status = 'emitindo' THEN
      UPDATE public.sale_documents SET status = 'erro', error_message = v_msg, checked_at = NOW() WHERE id = p_nota;
      INSERT INTO public.sale_events (sale_id, description, actor_name, created_at)
      VALUES (d.sale_id, format('NFS-e recusada%s: %s', v_amb, left(v_msg, 400)), v_ator, clock_timestamp());
    END IF;
  ELSIF v_sit = 'cancelado' THEN
    IF d.status <> 'cancelada' THEN
      UPDATE public.sale_documents
         SET status = 'cancelada', cancel_reason = coalesce(nullif(p_resultado->>'motivo', ''), d.cancel_reason, 'Cancelada na prefeitura.'),
             cancelled_at = NOW(), checked_at = NOW()
       WHERE id = p_nota;
      INSERT INTO public.sale_events (sale_id, description, actor_name, created_at)
      VALUES (d.sale_id, format('NFS-e nº %s cancelada%s. Motivo: %s', coalesce(d.number, '?'), v_amb,
                                coalesce(nullif(p_resultado->>'motivo', ''), 'não informado')), v_ator, clock_timestamp());
    END IF;
  ELSIF v_sit = 'erro_cancelamento' THEN
    INSERT INTO public.sale_events (sale_id, description, actor_name, created_at)
    VALUES (d.sale_id, format('Pedido de cancelamento da NFS-e nº %s recusado: %s', coalesce(d.number, '?'), left(v_msg, 400)),
            v_ator, clock_timestamp());
  ELSE
    RAISE EXCEPTION 'Situação desconhecida: %', v_sit USING ERRCODE = '22023';
  END IF;

  RETURN jsonb_build_object('sale_id', d.sale_id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.nfse_registrar_resultado(UUID, TEXT, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nfse_registrar_resultado(UUID, TEXT, JSONB) TO service_role;

-- ---------------------------------------------------------------------
-- 6. Nota registrada à mão e "marcar como cancelada" respeitam a emissão pelo sistema
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.venda_registrar_nota(p_id UUID, p_modelo TEXT, p_numero TEXT)
RETURNS VOID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  s public.sales%ROWTYPE;
  d public.sale_documents%ROWTYPE;
  v_grupo TEXT := CASE WHEN p_modelo = 'nfse' THEN 'servicos' ELSE 'produtos' END;
  v_numero TEXT := left(btrim(coalesce(p_numero, '')), 60);
BEGIN
  IF NOT public.pode_vender() THEN
    RAISE EXCEPTION 'Sem permissão.' USING ERRCODE = '42501';
  END IF;
  IF p_modelo IS NULL OR p_modelo NOT IN ('nfce', 'nfe', 'nfse') THEN
    RAISE EXCEPTION 'Modelo de nota inválido.' USING ERRCODE = '23514';
  END IF;
  IF v_numero = '' THEN
    RAISE EXCEPTION 'Informe o número da nota fiscal emitida.' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO s FROM public.sales WHERE id = p_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venda não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF s.status = 'cancelada' THEN
    RAISE EXCEPTION 'Venda cancelada não recebe nota.' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO d FROM public.sale_documents WHERE sale_id = p_id AND "group" = v_grupo FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Esta venda não tem itens para essa nota.' USING ERRCODE = '23514';
  END IF;
  IF d.status = 'emitida' THEN
    RAISE EXCEPTION 'Já há uma nota registrada (nº %). Cancele-a antes de registrar outra.', d.number USING ERRCODE = '23514';
  END IF;
  IF d.status = 'emitindo' THEN
    RAISE EXCEPTION 'A nota desta venda está em processamento pelo sistema. Atualize a situação antes de registrar outra.'
      USING ERRCODE = '23514';
  END IF;

  UPDATE public.sale_documents SET model = p_modelo, status = 'emitida', number = v_numero, series = NULL,
         access_key = NULL, xml_url = NULL, pdf_url = NULL, error_message = NULL, cancel_reason = NULL,
         issued_at = NOW(), cancelled_at = NULL,
         provider = NULL, provider_ref = NULL, environment = NULL, dps_series = NULL, dps_number = NULL,
         verification_code = NULL, request_payload = NULL
   WHERE id = d.id;
  PERFORM public.venda_evento(p_id, format('Registrada a %s nº %s, emitida fora do sistema.',
    CASE p_modelo WHEN 'nfse' THEN 'NFS-e' WHEN 'nfe' THEN 'NF-e' ELSE 'NFC-e' END, v_numero));
  PERFORM public.venda_atualiza_busca(p_id);
END;
$$;
REVOKE EXECUTE ON FUNCTION public.venda_registrar_nota(UUID, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.venda_registrar_nota(UUID, TEXT, TEXT) TO authenticated;

CREATE OR REPLACE FUNCTION public.venda_cancelar_nota(p_nota UUID, p_motivo TEXT)
RETURNS UUID
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  d public.sale_documents%ROWTYPE;
  v_motivo TEXT := btrim(coalesce(p_motivo, ''));
BEGIN
  IF NOT public.pode_vender() OR public.nivel_financeiro() <> 'completo' THEN
    RAISE EXCEPTION 'Só o acesso financeiro completo cancela nota.' USING ERRCODE = '42501';
  END IF;
  IF v_motivo = '' THEN
    RAISE EXCEPTION 'Informe o motivo do cancelamento da nota fiscal.' USING ERRCODE = '23514';
  END IF;
  SELECT * INTO d FROM public.sale_documents WHERE id = p_nota FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Nota fiscal não encontrada.' USING ERRCODE = 'P0002';
  END IF;
  IF d.status <> 'emitida' THEN
    RAISE EXCEPTION 'Só uma nota emitida pode ser cancelada.' USING ERRCODE = '23514';
  END IF;
  IF d.provider_ref IS NOT NULL THEN
    RAISE EXCEPTION 'Esta nota foi emitida pelo sistema: o cancelamento é feito na prefeitura pelo botão "Cancelar nota".'
      USING ERRCODE = '23514';
  END IF;
  UPDATE public.sale_documents SET status = 'cancelada', cancel_reason = v_motivo, cancelled_at = NOW() WHERE id = p_nota;
  PERFORM public.venda_evento(d.sale_id, format('%s nº %s marcada como cancelada. Motivo: %s',
    CASE d.model WHEN 'nfse' THEN 'NFS-e' WHEN 'nfe' THEN 'NF-e' ELSE 'NFC-e' END, d.number, v_motivo));
  RETURN d.sale_id;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.venda_cancelar_nota(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.venda_cancelar_nota(UUID, TEXT) TO authenticated;

COMMIT;
