-- =====================================================================
-- REMOVE a roteirização (migration 20261203110000_roteirizacao.sql). Só usar se o usuário decidir tirar o recurso.
--
-- O que acontece:
--   * apaga as funções roteiro_aplicar e roteiro_desfazer e as tabelas roteiro_tecnicos e roteiro_aplicacoes
--     (pontos de saída/jornadas cadastrados e o registro dos roteiros aplicados);
--   * as ATIVIDADES ficam como estão agora. Para voltar um roteiro aplicado ao que era, use "Desfazer roteiro"
--     na Linha do Tempo ANTES de rodar este arquivo.
-- Junto: desligar a tela (ROTEIRIZACAO_DISPONIVEL = false em src/services/roteirizacao.ts, ou git revert dos commits)
-- e, se quiser, apagar a Edge Function roteiro-tempos e o segredo ORS_KEY no Supabase.
--
-- Colar no SQL Editor do projeto BRV Control.
-- =====================================================================
BEGIN;
DROP FUNCTION IF EXISTS public.roteiro_aplicar(DATE, JSONB, INTEGER, INTEGER);
DROP FUNCTION IF EXISTS public.roteiro_desfazer(UUID);
DROP TABLE IF EXISTS public.roteiro_aplicacoes;
DROP TABLE IF EXISTS public.roteiro_tecnicos;
COMMIT;
