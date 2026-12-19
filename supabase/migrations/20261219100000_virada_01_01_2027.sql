-- =====================================================================
-- Nova data da virada do SicWeb: 01/01/2027 (decisão do usuário, 2026-12-19; antes era 10/01/2027).
-- Backup do SICNET e importação no fim do dia 31/12/2026; vendas e caixa no Control a partir de 01/01/2027.
-- Só muda virada_sicweb(): o Relatório de vendas e o de Produtos vendidos usam o SicWeb ANTES desse dia
-- e o Control A PARTIR dele.
--
-- Colar no SQL Editor do projeto BRV Control. Depois, rodar supabase/verificacao/virada_01_01_2027.sql.
-- =====================================================================
BEGIN;

CREATE OR REPLACE FUNCTION public.virada_sicweb()
RETURNS DATE LANGUAGE sql IMMUTABLE SET search_path = ''
AS $$ SELECT DATE '2027-01-01' $$;
REVOKE EXECUTE ON FUNCTION public.virada_sicweb() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.virada_sicweb() TO authenticated;

COMMIT;
