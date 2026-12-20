-- =====================================================================
-- Nota cancelada não some quando a venda emite outra (2026-12-20)
--
-- Cada venda tem UMA linha em sale_documents por grupo (produtos/serviços). Ao emitir de novo depois de cancelar,
-- nfe_iniciar/nfse_iniciar (e o registro à mão) reaproveitam a linha e limpam número, chave e links: a nota
-- cancelada sumia da tela "Notas fiscais" do Financeiro e do pacote de XMLs do contador.
--
-- Agora, antes de uma linha cancelada mudar de situação, o gatilho guarda a nota cancelada em
-- sale_documents_canceladas (cópia fiel, nunca alterada). A tela e a Edge Function leem as duas tabelas.
-- Leitura: quem lê sale_documents (pode_vender()). Escrita: só o gatilho.
-- =====================================================================
BEGIN;

CREATE TABLE IF NOT EXISTS public.sale_documents_canceladas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL,                   -- a linha de sale_documents de onde veio (que hoje é outra nota)
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  "group" TEXT NOT NULL,
  model TEXT NOT NULL,
  amount_cents BIGINT NOT NULL,
  number TEXT,
  series TEXT,
  access_key TEXT,
  verification_code TEXT,
  xml_url TEXT,
  pdf_url TEXT,
  cancel_reason TEXT,
  issued_at TIMESTAMPTZ,
  cancelled_at TIMESTAMPTZ,
  provider TEXT,
  provider_ref TEXT,
  environment TEXT,
  dps_series TEXT,
  dps_number BIGINT,
  competence_date DATE,
  archived_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS sale_documents_canceladas_venda_idx ON public.sale_documents_canceladas (sale_id);
CREATE INDEX IF NOT EXISTS sale_documents_canceladas_emissao_idx ON public.sale_documents_canceladas (issued_at);
CREATE INDEX IF NOT EXISTS sale_documents_canceladas_cancelamento_idx ON public.sale_documents_canceladas (cancelled_at);

ALTER TABLE public.sale_documents_canceladas ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.sale_documents_canceladas FROM anon;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.sale_documents_canceladas FROM authenticated;
GRANT SELECT ON public.sale_documents_canceladas TO authenticated;
DROP POLICY IF EXISTS "Escritório lê" ON public.sale_documents_canceladas;
CREATE POLICY "Escritório lê" ON public.sale_documents_canceladas FOR SELECT TO authenticated
  USING ((SELECT public.pode_vender()));
-- Nenhuma política de escrita: só o gatilho abaixo grava

CREATE OR REPLACE FUNCTION public.sale_documents_guarda_cancelada()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  -- Só nota que existiu de fato (tem número): a linha "cancelada" sem número não é nota
  IF OLD.number IS NOT NULL THEN
    INSERT INTO public.sale_documents_canceladas (
      document_id, sale_id, "group", model, amount_cents, number, series, access_key, verification_code, xml_url, pdf_url,
      cancel_reason, issued_at, cancelled_at, provider, provider_ref, environment, dps_series, dps_number, competence_date)
    VALUES (
      OLD.id, OLD.sale_id, OLD."group", OLD.model, OLD.amount_cents, OLD.number, OLD.series, OLD.access_key, OLD.verification_code,
      OLD.xml_url, OLD.pdf_url, OLD.cancel_reason, OLD.issued_at, coalesce(OLD.cancelled_at, NOW()), OLD.provider, OLD.provider_ref,
      OLD.environment, OLD.dps_series, OLD.dps_number, OLD.competence_date);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.sale_documents_guarda_cancelada() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS sale_documents_guarda_cancelada ON public.sale_documents;
CREATE TRIGGER sale_documents_guarda_cancelada BEFORE UPDATE ON public.sale_documents
  FOR EACH ROW
  WHEN (OLD.status = 'cancelada' AND NEW.status IS DISTINCT FROM 'cancelada')
  EXECUTE FUNCTION public.sale_documents_guarda_cancelada();

COMMIT;
