-- =====================================================================
-- NFS-e: grupo do imóvel no formato que o Ambiente Nacional de homologação aceita (2026-12-19, segundo teste).
-- Depende da 20261219120000_nfse_imovel.sql (refaz só a função interna nfse_montar).
--
-- Na VND-30005 a nota foi com cep_imovel, logradouro_imovel... (nomes da página de campos de PRODUÇÃO da Focus) e o
-- Ambiente Nacional respondeu de novo E0932: a Focus em homologação ignora esses nomes. A página de campos de
-- HOMOLOGAÇÃO (NT 009) traz o grupo assim: codigo_municipio_imovel (cMun) na raiz e a coleção unidades_imobiliarias
-- com inscricao_imobiliaria, codigo_cib, cep, logradouro, numero, complemento e bairro. Agora vão os dois formatos.
--
-- Colar no SQL Editor do projeto BRV Control (e no banco do cliente, na instalação dele).
-- Verificação: supabase/verificacao/nfse_imovel.sql (a mesma, atualizada)
-- =====================================================================
BEGIN;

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
  v_imovel BOOLEAN;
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
  -- Serviço ligado a imóvel (indicador da operação 02xxxx, ex.: instalação 020201): o Ambiente Nacional exige o grupo do
  -- imóvel (erro E0932), com o endereço do local do serviço (o endereço da venda)
  v_imovel := v_ibs AND left(coalesce(v_ind, ''), 2) = '02';
  IF v_imovel AND (v_cep IS NULL OR length(btrim(coalesce(e.street, ''))) < 2 OR length(btrim(coalesce(e.district, ''))) < 2) THEN
    v_erros := array_append(v_erros, 'Serviço ligado ao imóvel (instalação): a NFS-e precisa do endereço do local do serviço com CEP, rua e bairro. '
                                     || 'Escolha na venda o cliente e o endereço do atendimento.');
  END IF;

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
    -- indDest: obrigatório no leiaute novo (NT 009), mesmo sem IBS/CBS; 0 = o destinatário é o próprio tomador
    'indicador_destinatario', 0,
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
      'codigo_indicador_operacao', v_ind);
    IF v_imovel THEN
      -- Dois formatos: o da página de campos de homologação da Focus (NT 009: município do imóvel + lista
      -- unidades_imobiliarias com o endereço), que é o que o Ambiente Nacional exige hoje, e o da página de produção
      -- (campos *_imovel). Campo que a Focus não conhece é ignorado. O município sai da configuração e a Edge
      -- Function troca pelo do CEP (ViaCEP), como faz com o tomador.
      v_p := v_p || jsonb_build_object(
        'codigo_municipio_imovel', c.codigo_municipio,
        'unidades_imobiliarias', jsonb_build_array(jsonb_strip_nulls(jsonb_build_object(
          'cep', v_cep,
          'logradouro', left(btrim(e.street), 255),
          'numero', left(coalesce(nullif(btrim(e.number), ''), 'S/N'), 60),
          'complemento', left(nullif(btrim(coalesce(e.complement, '')), ''), 156),
          'bairro', left(btrim(e.district), 60)))),
        'cep_imovel', v_cep,
        'logradouro_imovel', left(btrim(e.street), 255),
        'numero_imovel', left(coalesce(nullif(btrim(e.number), ''), 'S/N'), 60),
        'complemento_imovel', left(nullif(btrim(coalesce(e.complement, '')), ''), 156),
        'bairro_imovel', left(btrim(e.district), 60));
    END IF;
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

COMMIT;
