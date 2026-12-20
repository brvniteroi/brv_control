-- =============================================================================
-- NCM pela nota de compra (2026-12-20, pedido do usuário).
-- Ao lançar uma nota (status passa a 'lancada'), o produto do catálogo ligado a um item da nota que ainda não tem
-- NCM recebe o NCM que veio no XML do fornecedor (8 dígitos). Nunca troca um NCM já preenchido.
-- Gatilho, para não refazer compra_dar_entrada: ela grava os itens (catalog_item_id) antes de mudar a situação da nota.
-- =============================================================================
BEGIN;

CREATE OR REPLACE FUNCTION public.purchase_invoices_preenche_ncm()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  UPDATE public.catalog_items c
     SET ncm = x.ncm
    FROM (SELECT DISTINCT ON (i.catalog_item_id) i.catalog_item_id, public.so_digitos(i.ncm) AS ncm
            FROM public.purchase_invoice_items i
           WHERE i.invoice_id = NEW.id
             AND i.catalog_item_id IS NOT NULL
             AND i.action <> 'ignorar'
             AND public.so_digitos(i.ncm) ~ '^[0-9]{8}$'
           ORDER BY i.catalog_item_id, i.line_number) x
   WHERE c.id = x.catalog_item_id
     AND c.kind = 'produto'
     AND nullif(btrim(coalesce(c.ncm, '')), '') IS NULL;
  RETURN NULL;
END;
$$;
REVOKE EXECUTE ON FUNCTION public.purchase_invoices_preenche_ncm() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS purchase_invoices_preenche_ncm ON public.purchase_invoices;
CREATE TRIGGER purchase_invoices_preenche_ncm
  AFTER UPDATE OF status ON public.purchase_invoices
  FOR EACH ROW
  WHEN (NEW.status = 'lancada' AND OLD.status IS DISTINCT FROM 'lancada')
  EXECUTE FUNCTION public.purchase_invoices_preenche_ncm();

COMMIT;
