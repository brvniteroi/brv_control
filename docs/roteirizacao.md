# Roteirização da Linha do Tempo ("Sugerir roteiro")

Pedido do usuário em 2026-12-03, a partir do `docs/roteirizacao.zip` (exemplo em MySQL/Express que não roda no Control).
**Em teste e reversível.** O botão só aparece com `ROTEIRIZACAO_DISPONIVEL = true` em `src/services/roteirizacao.ts`.
Migration aplicada e verificada em 2026-12-03; tela ligada no mesmo dia. Falta publicar a função `roteiro-tempos` com o segredo `ORS_KEY` (passos 3 e 4).

## O que faz

Na Linha do Tempo (hoje ou dia futuro), **Sugerir roteiro** reorganiza as atividades **agendadas** do dia entre os técnicos
para gastar menos tempo de carro. Mostra antes x depois; só grava com **Aplicar**, e o aviso azul oferece **Desfazer roteiro**.

- Opções: quanto o horário pode mudar (manter / ±1 h / mesmo período / livre), se pode trocar de técnico, e por técnico
  "Participa", "Não mexer" ou "Fora hoje" (as atividades dele vão para os outros).
- Ponto de saída e jornada por técnico (`roteiro_tecnicos`; sem linha = loja, 08:00 às 18:00). A jornada vale para a chegada
  no primeiro cliente (como a agenda já é montada).
- Hoje: a caminho, em execução, concluída e impedida não mudam; o técnico parte de onde está (última concluída ou a em
  andamento) e não antes de agora. Agendada que já devia ter começado entra nas próximas 2 h.
- Atividade sem coordenadas no endereço fica no horário (vira período ocupado do técnico). O que não couber em lugar
  nenhum fica como está.
- Bloqueio de período: o técnico não recebe nada no período; o banco também recusa ao aplicar.

## Peças

| Parte | Arquivo |
|---|---|
| Otimizador (puro, sem rede) | `src/utils/roteirizacao.ts` (inserção mais barata + melhoria local, 30 tentativas) |
| Montagem do problema, tempos, aplicar/desfazer | `src/services/roteirizacao.ts` |
| Telas | `components/linhaDoTempo/RoteiroModal.tsx`, `AvisoRoteiroAplicado.tsx`; botão em `pages/LinhaDoTempo.tsx` |
| Banco | `supabase/migrations/20261203110000_roteirizacao.sql` + `supabase/verificacao/roteirizacao.sql` |
| Tempo de carro pelas ruas | Edge Function `supabase/functions/roteiro-tempos` (OpenRouteService, matriz `driving-car`) |
| Ajuda F1 | tópico `sugerir-roteiro` |

O exemplo do zip usava o otimizador do OpenRouteService (VROOM), mas o plano gratuito aceita **no máximo 3 veículos** por
pedido; por isso o cálculo é feito no navegador e do ORS só se usa a **matriz de tempos** (até 59 pontos por pedido).
Sem a função publicada ou sem a chave, a tela usa estimativa em linha reta (ruas 40% mais longas, 25 km/h, +3 min) e avisa.
Não usa IA (o "agente" do zip fica para depois, se fizer falta).

## Como ligar (passo a passo)

1. Colar `supabase/migrations/20261203110000_roteirizacao.sql` no SQL Editor e rodar.
2. Colar `supabase/verificacao/roteirizacao.sql` e rodar: deve terminar em erro "TUDO CERTO".
3. Criar a chave gratuita do OpenRouteService (https://openrouteservice.org/dev/#/signup) e, no Supabase, criar o segredo
   `ORS_KEY` (Edge Functions > Secrets).
4. Publicar a função: Edge Functions > Deploy a new function > nome `roteiro-tempos`, colar
   `supabase/functions/roteiro-tempos/index.ts`, **Verify JWT ligado**.
5. Trocar `ROTEIRIZACAO_DISPONIVEL` para `true`, commit e push.

Os passos 3 e 4 são opcionais para um primeiro teste (sem eles, a estimativa em linha reta).

## Como reverter

- **Um roteiro aplicado**: botão **Desfazer roteiro** no aviso azul da Linha do Tempo (só o último do dia, e só hoje ou dia futuro).
- **Esconder o recurso**: `ROTEIRIZACAO_DISPONIVEL = false` (o banco fica, sem efeito nenhum).
- **Remover de vez**: desfazer os roteiros que quiser voltar, rodar `supabase/reverter/remover_roteirizacao.sql`
  (apaga as 2 tabelas e as 2 funções; as atividades ficam como estiverem), apagar a função `roteiro-tempos` e o segredo
  `ORS_KEY`, e `git revert` dos commits da roteirização.

A migration não altera nenhuma tabela, função ou trigger existente; só acrescenta.
