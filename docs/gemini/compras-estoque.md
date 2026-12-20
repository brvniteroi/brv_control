# Resumo da Entrega — Notas de compra, Estoque e Contas a pagar (`docs/gemini/compras-estoque.md`)

Documentação de entrega e auditoria das telas descritas em `docs/gemini/compras-estoque-briefing.md`, seguindo integralmente o padrão visual obrigatório do `GEMINI.md` (regras 1 a 8) e o contrato de tipos de `src/types/compras.ts`.

---

## 1. Arquivos criados e alterados

### Arquivos criados
- `src/components/compras/regrasCompras.ts` — Regras puras do front-end com JSDoc: `situacaoContaPagar`, `dividirEmParcelas`, `somarMeses`, `custoPorUnidade`, `margemPercentual`, `situacaoEstoque`, além de utilitários de data local (`diaLocalCompras`, `extrairDiaLocalCompras`, `deslocarDiaLocalCompras`, `diferencaDiasLocais`, `formatarDiaHoraCurta`) e formatação (`formatarChaveAcesso`, `formatarQuantidade`, `parseNumeroPtBr`, `semAcentoCompras`).
- `src/components/compras/cores.ts` — Selos de situação e rótulos no padrão de `STATUS_OS` (`src/utils/ordens.ts`): `CORES_SITUACAO_NOTA`, `ROTULO_ORIGEM_NOTA`, `ROTULO_MANIFESTACAO`, `ROTULO_ACAO_ITEM_NOTA`, `CORES_SITUACAO_ESTOQUE`, `CORES_TIPO_MOVIMENTACAO`, `CORES_SITUACAO_CONTA_PAGAR` e `MOTIVOS_AJUSTE_ESTOQUE`.
- `src/components/compras/dadosDemo.ts` — Dados fictícios em memória (CNPJs sintéticos válidos, datas relativas ao dia local, valores em centavos): 3 fornecedores fictícios, 8 notas de compra (4 pendentes, 2 lançadas, 1 ignorada, 1 cancelada pelo fornecedor), 30 produtos com controle de estoque (+ 5 sem controle para a Contagem), 62 movimentações em ~3 meses cobrindo todos os 6 tipos, 15 contas a pagar (incluindo aluguel repetido por 6 meses) e mapa inicial de de-para lembrado.
- `src/components/compras/fonteDeDados.ts` — Camada assíncrona em memória (`FONTE_DADOS_COMPRAS_DEMO = true`) com todas as funções do contrato da seção 8 do briefing e `TODO(Claude)` nos pontos de integração com a Focus/banco.
- `src/components/compras/SeletorNivelDemo.tsx` — Controle discreto `"Ver como: completo / caixa / nenhum"` exibido somente enquanto `FONTE_DADOS_COMPRAS_DEMO === true` (mesmo padrão visual de `NavegacaoVendas.tsx`, conectado a `useNivelFinanceiro` de `components/financeiro/fonteDeDados.ts`).
- `src/components/compras/SeletorFornecedor.tsx` — Campo de busca de fornecedor com navegação pelas setas do teclado (`useNavegacaoLista`).
- `src/components/compras/SeletorProdutoNota.tsx` — Busca de produto do catálogo dentro de cada linha da nota (`useNavegacaoLista`), com selos `"lembrado"` / `"cód. barras"` e opção `"+ Cadastrar este produto"`.
- `src/components/compras/ImportarXmlModal.tsx` — Modal de importação de múltiplos arquivos `.xml` com drag-and-drop, leitura via `lerXmlNfe` e `avisosXmlNfe` (`src/utils/xmlNfe.ts`) e checagem de chave duplicada.
- `src/components/compras/DigitarNotaModal.tsx` — Modal para cadastro manual de nota sem XML (tabela compacta de itens, frete, desconto, outras despesas e total).
- `src/components/compras/NotaCompraDetalhes.tsx` — Painel por cima (`fixed inset-0 z-50 overflow-y-auto bg-slate-50`) para conferência/entrada de nota pendente, busca de itens na Receita (Focus resumo), vínculo/cadastro de produtos, geração de parcelas, ignorar, manifestar (`Desconhecer` / `Operação não realizada`), voltar para pendente e desfazer entrada.
- `src/components/compras/TabelaMovimentacoesEstoque.tsx` — Tabela imutável de movimentações compartilhada entre `/estoque/movimentacoes` e o painel do produto (links para nota e venda).
- `src/components/compras/AjustarEstoqueModal.tsx` — Modal pequeno de ajuste avulso (busca de produto com setas, controle segmentado `Nova quantidade / Diferença`, motivo obrigatório).
- `src/components/compras/ProdutoEstoqueDetalhes.tsx` — Painel por cima com saldo grande, edição de estoque mínimo (só `completo`), custos (só `completo`), botão `"Ajustar"` e histórico de movimentações do produto.
- `src/components/compras/NovaContaPagarModal.tsx` — Modal de cadastro de conta a pagar (`Única`, `Parcelada` com prévia de divisão, `Repetir todo mês` com prévia das datas).
- `src/components/compras/PagarContaModal.tsx` — Modal pequeno de pagamento de conta (juros/multa, desconto, valor pago em destaque e regra da conta de caixa = hoje + dinheiro).
- `src/components/compras/ContaPagarDetalhes.tsx` — Painel por cima de detalhes, histórico curto, edição (só aberta), pagamento, cancelamento (com opção `"Só esta"` / `"Esta e as próximas"` quando repetida) e estorno de pagamento.
- `src/pages/EstoqueNotas.tsx` — Tela `/estoque/notas` (suporta `?nota=<id>`).
- `src/pages/EstoqueMovimentacoes.tsx` — Tela `/estoque/movimentacoes`.
- `src/pages/EstoqueContagem.tsx` — Tela `/estoque/contagem` (com rascunho em `localStorage` e Enter descendo de campo).
- `src/pages/FinanceiroContasPagar.tsx` — Tela `/financeiro/contas-a-pagar` (suporta `?situacao=...`, `?de=...&ate=...` e `?conta=<id>`).
- `docs/gemini/nota-compra-exemplo.xml` — XML fictício de NF-e válida (destinatário CNPJ `07320361000164` da BRV, 3 itens, frete, IPI e 2 duplicatas) para testar o `"Importar XML"`.
- `docs/gemini/compras-estoque.md` — Este resumo de entrega.

### Arquivos alterados
- `src/pages/Estoque.tsx` — Substituído o `EmConstrucao` pela tela completa de Saldo de Estoque (`/estoque`).
- `src/pages/FinanceiroVisaoGeral.tsx` — Adicionado somente o cartão `"A pagar"` (para nível `completo`, com Vencidas, Hoje e Próximos 7 dias linkados para `/financeiro/contas-a-pagar`), consumindo `resumoContasPagar()`. Restante da página intocado.
- `src/components/Sidebar.tsx` — Item solto `"Estoque"` transformado no grupo `"Estoque"` (Saldo, Movimentações, Notas de compra, Contagem) no mesmo lugar após Placas; adicionado `"Contas a pagar"` no grupo `"Financeiro"` logo depois de `"Movimentos"`; adicionado `rota === '/estoque'` no `end` do `NavLink`.
- `src/App.tsx` — Registradas as rotas `/estoque/movimentacoes`, `/estoque/notas`, `/estoque/contagem` e `/financeiro/contas-a-pagar` (além da `/estoque` já existente).

> **Fora do escopo (intocados):** `supabase/`, `src/services/`, `src/contexts/`, `ProtectedRoute`, `src/types/compras.ts`, `src/utils/xmlNfe.ts`, `src/config/instalacao.ts`, `src/ajuda/`, `components/campo/`, `pages/campo/`, `public/sw.js`, `android/`, `scripts/`.

---

## 2. Telas e rotas (quem abre, por nível)

Todas as rotas ficam dentro de `<Route element={<ProtectedRoute />}>` → `<Route element={<Layout />}>` e já estão cobertas por `ROTAS_DO_MODULO` (`/estoque` e `/financeiro`).

| Grupo no menu | Item | Rota | `admin` / `escritorio` (`completo`) | `escritorio` (`caixa` ou `nenhum`) | Outros (`tecnico`, `oficina`) |
|---|---|---|---|---|---|
| Estoque | Saldo | `/estoque` | Consulta + custos + `"Ajustar"` + editar mínimo | Só consulta (colunas de custo ocultas, sem `"Ajustar"` e sem editar mínimo) | Acesso restrito |
| Estoque | Movimentações | `/estoque/movimentacoes` | Consulta + coluna `"Custo un."` + link para nota | Só consulta (sem `"Custo un."`, sem link para nota) | Acesso restrito |
| Estoque | Notas de compra | `/estoque/notas` (e `?nota=<id>`) | Acesso completo | Acesso restrito (fora do menu) | Acesso restrito |
| Estoque | Contagem | `/estoque/contagem` | Acesso completo | Acesso restrito (fora do menu) | Acesso restrito |
| Financeiro | Contas a pagar | `/financeiro/contas-a-pagar` (e `?conta=<id>`, `?situacao=...`) | Acesso completo | Acesso restrito (fora do menu) | Acesso restrito |

**Rotas novas para o Claude ligar em `src/ajuda/telaDaRota`:**
- `/estoque`
- `/estoque/movimentacoes`
- `/estoque/notas`
- `/estoque/contagem`
- `/financeiro/contas-a-pagar`

---

## 3. Funções do contrato implementadas e suposições além dos tipos

Todas as funções especificadas na seção 8 do briefing foram implementadas em `src/components/compras/fonteDeDados.ts`:

- **Notas de compra:** `listarNotasCompra`, `buscarNotaCompra`, `sincronizarNotasRecebidas`, `ultimaBuscaNotas`, `importarNotasXml`, `criarNotaManual`, `prepararEntradaNotaCompra`, `buscarProdutosParaVinculo`, `darEntradaNotaCompra`, `desfazerEntradaNotaCompra`, `ignorarNotaCompra`, `voltarNotaParaPendente`, `manifestarNotaCompra`.
- **Estoque:** `listarEstoque`, `salvarEstoqueMinimo`, `listarMovimentacoesEstoque`, `ajustarEstoque`, `listarProdutosParaContagem`, `aplicarContagem`.
- **Contas a pagar:** `listarContasPagar`, `buscarContaPagar`, `criarContaPagar`, `editarContaPagar`, `pagarContaPagar`, `estornarPagamentoConta`, `cancelarContaPagar`, `resumoContasPagar`.

### Funções auxiliares acrescentadas na camada de demonstração (além da tabela da seção 8)
1. `sincronizarNivelComprasDemo(nivel)` — Sincroniza o nível financeiro atual na camada em memória para que `listarEstoque`, `listarMovimentacoesEstoque` e `buscarProdutosParaVinculo` devolvam `null` nos campos de custo quando não for `completo` (no banco, o Postgres faz isso com `nivel_financeiro()`).
2. `listarFornecedoresParaCompras()` — Chama `listarFornecedores()` de `components/financeiro/fonteDeDados.ts` e, enquanto `FONTE_DADOS_COMPRAS_DEMO === true`, mescla com os 3 fornecedores fictícios de `dadosDemo.ts` (evitando duplicata por CNPJ) para a demo funcionar mesmo sem os fornecedores fictícios cadastrados no Supabase.
3. `verificarChavesExistentes(chaves)` — Consulta prévia usada no modal `"Importar XML"` para marcar imediatamente `"Já importada"` antes de clicar no botão de importar.
4. `listarCategoriasEstoque()` — Lista distinta das categorias dos produtos em estoque para popular o `<select>` de filtro de `/estoque` e `/estoque/contagem`.

### Parâmetro extra opcional na demo
- `darEntradaNotaCompra(dados, atorNome?)`, `desfazerEntradaNotaCompra(id, motivo, atorNome?)`, `ajustarEstoque(dados, atorNome?)`, `aplicarContagem(dados, atorNome?)`, `criarContaPagar(dados, atorNome?)` aceitam `atorNome` opcional na demo; no banco o autor vem da sessão (`auth.uid()`).

---

## 4. Regras implementadas no front, uma a uma

Todas em `src/components/compras/regrasCompras.ts` (funções puras) e aplicadas nas telas:

1. **`situacaoContaPagar(conta, hoje)`**: retorna `'paga'` ou `'cancelada'` quando gravadas assim; quando `'aberta'`, compara `due_date` (`AAAA-MM-DD` local) com `hoje` (`<` → `'vencida'`, `===` → `'vence_hoje'`, `>` → `'a_vencer'`).
2. **`dividirEmParcelas(totalCentavos, n)`**: divide em centavos inteiros colocando o resto da divisão na **primeira** parcela (`3x R$ 1.000,00` → `333,34 / 333,33 / 333,33`); a soma sempre bate com o total.
3. **`somarMeses(dataAAAAMMDD, n)`**: soma `n` meses no calendário local; se o dia original não existe no mês de destino, ajusta para o último dia daquele mês (`31/01 + 1` → `28/02` ou `29/02`).
4. **`custoPorUnidade(item, fator)`**: `Math.round(total_cost_cents / (quantity * fator))`, devolvendo `0` se o denominador não for positivo.
5. **`margemPercentual(precoVendaCentavos, custoCentavos)`**: `((preço − custo) / preço) * 100` arredondado a 1 casa; devolve `null` quando `precoVendaCentavos <= 0`.
6. **`situacaoEstoque(saldo, minimo)`**: `< 0` → `'negativo'`, `=== 0` → `'zerado'`, `minimo > 0 && saldo <= minimo` → `'baixo'`, senão `'ok'`.
7. **Sem `toISOString().slice(0, 10)`**: todas as datas de entrada, contagem, vencimento, pagamento e filtros usam `diaLocalCompras()` e `extrairDiaLocalCompras()` em horário local.
8. **Regra do caixa em `PagarContaModal.tsx` e `pagarContaPagar`**: ao escolher conta do tipo `caixa`, trava a data em hoje e a forma em `Dinheiro`; em contas bancárias, remove `Dinheiro` das opções (mesma regra de `FinanceiroMovimentos.tsx`).
9. **Desfazer entrada bloqueado com parcela paga**: na interface (`NotaCompraDetalhes.tsx`) e em `desfazerEntradaNotaCompra`, bloqueia o desfazimento se houver parcela com `status === 'paga'`, exibindo aviso orientando estornar o pagamento antes. Ao desfazer, devolve o estoque (`estorno_nota`) e cancela parcelas em aberto sem alterar o custo do produto.
10. **Entrada sem parcelas**: pede confirmação explícita `"Nenhuma conta a pagar será criada. A compra já foi paga?"` antes de lançar.
11. **Contagem em `localStorage`**: persiste valores digitados, marcações de `"Controlar estoque"` e motivo na chave `brv_estoque_contagem_rascunho_v1` até aplicar ou clicar `"Limpar contagem"`; tecla `Enter` move o foco para o próximo campo `"Contado"`.
12. **Setas do teclado (`useNavegacaoLista`)**: aplicadas em `SeletorFornecedor`, `SeletorProdutoNota` e na busca de produto de `AjustarEstoqueModal`.

---

## 5. Premissas e decisões tomadas

- **Seletor `"Ver como"` próprio (`SeletorNivelDemo.tsx`):** `NavegacaoVendas.tsx` atualmente retorna `null` porque `FONTE_DADOS_DEMO` em `components/vendas/fonteDeDados.ts` já foi desligado (`false`). Para não mexer nos arquivos de Vendas (seção 10) e manter o `"Ver como"` ativo enquanto `FONTE_DADOS_COMPRAS_DEMO === true`, foi criado `SeletorNivelDemo.tsx` com a mesma aparência e usando o mesmo `useNivelFinanceiro` de `components/financeiro/fonteDeDados.ts`.
- **Links de `"A pagar"` na Visão geral do Financeiro:**
  - `Vencidas` → `/financeiro/contas-a-pagar?situacao=vencidas`
  - `Hoje` → `/financeiro/contas-a-pagar?situacao=abertas&de=AAAA-MM-DD&ate=AAAA-MM-DD`
  - `Próximos 7 dias` → `/financeiro/contas-a-pagar?situacao=proximos_7`
  O cabeçalho de `FinanceiroContasPagar.tsx` lê esses parâmetros na abertura e na navegação por link.
- **Filtro `"Abaixo do mínimo"` em `/estoque`:** inclui itens `baixo`, `zerado` e `negativo` (todos que estão iguais ou abaixo do mínimo quando há reposição necessária), enquanto `"Zerados"` e `"Negativos"` filtram exclusivamente esses estados.
- **Fornecedor novo em `NotaCompraDetalhes.tsx`:** quando `supplier_id === null`, mostra o bloco `"Fornecedor novo: será cadastrado"` com nome, CNPJ e telefone da nota, e já exibe o `SeletorFornecedor` logo abaixo para permitir vincular a um fornecedor existente sem cliques extras.
- **"+ Novo fornecedor" em `NovaContaPagarModal.tsx`:** conforme sugerido na seção 5.2 (*"se for simples reaproveitar, senão deixe só a busca"*), o cadastro de fornecedor de `FinanceiroCadastros.tsx` é interno à página; manteve-se apenas a busca com `SeletorFornecedor`.
- **Taxa/aviso de soma na nota pendente:** `NotaCompraDetalhes.tsx` calcula o aviso de divergência entre a soma dos itens e o total da nota diretamente sobre `nota.items` e `nota.total_cents`, exibindo-o na seção de avisos (ex.: na nota demo `NF 10488`).

---

## 6. Pendências e o que não foi testado

- **Teste visual interativo em navegador:** o app não foi aberto no navegador durante esta etapa; foram validados compilação TypeScript (`tsc`), lint (`oxlint`) e bundle de produção (`vite build`), além de conferência estática das regras e cálculos do XML de exemplo.
- **Integração real com Supabase e Focus NFe:** todas as funções em `src/components/compras/fonteDeDados.ts` rodam em memória (`FONTE_DADOS_COMPRAS_DEMO = true`). Quando o Claude ligar ao banco:
  - Em `FinanceiroVisaoGeral.tsx`, o cartão `"A pagar"` passará a refletir dados reais de `payables`.
  - Em `PagarContaModal.tsx` / `pagarContaPagar`, o movimento real no extrato (`financial_movements`, origem `conta_pagar`) será gerado pela RPC do banco.
  - Em `NotaCompraDetalhes.tsx`, `sincronizarNotasRecebidas`, `prepararEntradaNotaCompra` e `manifestarNotaCompra` serão ligados à Edge Function da Focus.
- **Ajuda F1 (`src/ajuda/`):** não alterada conforme instrução; rotas listadas na seção 2 e textos/botões na seção 10.

---

## 7. Saída exata de `typecheck`, `lint` e `build`

*(No Windows PowerShell com política de execução restrita para `.ps1`, os comandos foram executados via `npm.cmd`.)*

### `npm run typecheck` (`npm.cmd run typecheck`)
```text
> brv-control@0.1.0 typecheck
> tsc -p tsconfig.json
```
Exit code: `0` (0 erros).

### `npm run lint` (`npm.cmd run lint`)
```text
> brv-control@0.1.0 lint
> oxlint

Found 0 warnings and 0 errors.
Finished in 326ms on 369 files with 116 rules using 28 threads.
```
Exit code: `0` (0 avisos, 0 erros).

### `npm run build` (`npm.cmd run build`)
```text
> brv-control@0.1.0 build
> tsc -p tsconfig.json && vite build

(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - import "./src/config/instalacoes" without a file extension (vite.config.ts:6:50). Add the file extension
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.
vite v8.3.5 building client environment for production...
transforming...
✓ 2356 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                     0.84 kB │ gzip:   0.40 kB
dist/assets/index-ii5-TMdb.css    118.77 kB │ gzip:  18.87 kB
dist/assets/index-k1dR_CTH.js   2,934.36 kB │ gzip: 688.29 kB

[plugin builtin:vite-reporter] 
(!) Some chunks are larger than 500 kB after minification. Consider:
- Using dynamic import() to code-split the application
- Use build.rolldownOptions.output.codeSplitting to improve chunking: https://rolldown.rs/reference/OutputOptions.codeSplitting
- Adjust chunk size limit for this warning via build.chunkSizeWarningLimit.
✓ built in 20.60s
```
Exit code: `0`.

---

## 8. Como testar

1. **Testar os 3 níveis pelo `"Ver como"` (no cabeçalho de qualquer tela de Estoque ou Contas a pagar):**
   - **`completo`:** vê todos os itens do grupo **Estoque** (`Saldo`, `Movimentações`, `Notas de compra`, `Contagem`) e **Contas a pagar** no grupo **Financeiro**; vê colunas de custo e valor em estoque, botão `"Ajustar"`, edição de mínimo e o cartão `"A pagar"` na Visão geral (`/financeiro`).
   - **`caixa`:** no grupo **Estoque**, vê apenas `Saldo` e `Movimentações` (sem colunas de custo, sem `"Ajustar"`, sem editar mínimo); `Notas de compra`, `Contagem` e `Contas a pagar` somem do menu e mostram `"Acesso restrito"` se abertas pela URL; cartão `"A pagar"` some da Visão geral.
   - **`nenhum`:** (com login de escritório/admin) continua consultando `Saldo` e `Movimentações` sem custos; não acessa `Notas de compra`, `Contagem` nem `Contas a pagar`.
2. **Notas de compra (`/estoque/notas`):**
   - Clicar `"Buscar notas novas"` → após 1 s aparecem 2 novas notas da Focus e a linha `"2 notas novas, 1 atualizada"`.
   - Abrir a nota `NF 51290` (`Resumo`, Focus) → clicar `"Dar entrada"` → aparece `"Buscando os itens na Receita..."` e carrega os 4 itens e 2 parcelas.
   - Abrir a nota `NF 94112` (6 itens, 3 `"lembrado"`, 1 `"cód. barras"`, 2 sem vínculo destacados em âmbar) → testar busca por setas, `"+ Cadastrar este produto"`, ajuste de fator (`1 RL = 100 M`), alteração de parcelas e `"Lançar nota"`.
   - Abrir a nota `NF 10488` → conferir o aviso de divergência na soma dos itens e `"Fornecedor novo: será cadastrado"`.
   - Verificar a nota `NF 33812` com selo âmbar `"há 38 dias"` na lista de pendentes.
   - Em `Lançadas`: abrir `NF 48120` (1 parcela paga) → clicar `"Desfazer entrada"` e conferir o bloqueio; abrir `NF 91304` (2 parcelas abertas) → clicar `"Desfazer entrada"`, informar motivo e conferir que volta para `Pendentes`, cancela parcelas e gera `Estorno de nota`.
   - Em `Ignoradas`: abrir `NF 35901` → testar `"Voltar para pendente"`. Em `Todas`: abrir `NF 49980` → conferir faixa vermelha e modo somente leitura.
   - Clicar `"Importar XML"` e soltar/escolher **`docs/gemini/nota-compra-exemplo.xml`** (`NF 51999`, ClimaSul, R$ 1.179,25, 3 itens com frete e IPI, 2 duplicatas) → conferir `"Pronta para importar"` sem avisos, importar, e tentar importar novamente o mesmo arquivo para ver `"Já importada"`.
   - Clicar `"Digitar nota"` → preencher fornecedor, número e itens e salvar para abrir direto no painel de entrada.
3. **Estoque (`/estoque`, `/estoque/movimentacoes`, `/estoque/contagem`):**
   - Em `/estoque`: filtrar `Abaixo do mínimo`, `Zerados` (`SUP-INOX`, `BOM-DRE`), `Negativos` (`DIS-25A`, `POR-038`); abrir um produto, alterar o mínimo e testar `"Ajustar"` (`Nova quantidade` ↔ `Diferença`).
   - Em `/estoque/movimentacoes`: filtrar por tipo e período; clicar no link de uma nota (`NF 48120`) para abrir `/estoque/notas?nota=...`.
   - Em `/estoque/contagem`: alternar para `"Todos os produtos"`, digitar valores usando `Enter` para descer entre linhas, recarregar a página para confirmar a persistência no `localStorage`, e aplicar a contagem.
4. **Contas a pagar (`/financeiro/contas-a-pagar` e `/financeiro`):**
   - Em `/financeiro`: conferir o cartão `"A pagar"` e clicar em `Vencidas`, `Hoje` e `Próximos 7 dias` para abrir a lista já filtrada.
   - Em `/financeiro/contas-a-pagar`: clicar `"Nova conta"` e testar `Parcelada` (ex.: R$ 1.000,00 em 3x → `333,34 / 333,33 / 333,33`) e `Repetir todo mês` com dia `31/01` (conferir ajuste para `28/02`).
   - Pagar uma conta escolhendo `Caixa BRV (Loja)` (conferir data travada em hoje e forma travada em `Dinheiro`) vs conta bancária.
   - Abrir uma conta de aluguel (`3/6`) e testar `"Cancelar"` escolhendo `"Só esta"` ou `"Esta e as próximas"`.
   - Abrir uma conta paga e testar `"Estornar pagamento"`.

---

## 9. O que faltou no contrato (`src/types/compras.ts`)

O contrato de `src/types/compras.ts` atendeu a praticamente tudo sem alterações. Apenas 3 pontos para o Claude avaliar ao criar o banco/services:

1. **Verificação de chaves já importadas antes de enviar o lote:** no modal `"Importar XML"`, para mostrar `"Já importada"` em cada arquivo antes de clicar em `"Importar N notas"`, ajuda expor uma função leve `verificarChavesExistentes(chaves: string[]): Promise<Set<string>>` (ou consulta `in('access_key', chaves)`).
2. **Avisos salvos na nota (`PurchaseInvoiceDetail`):** o tipo `PurchaseInvoiceDetail` não traz um campo `warnings?: string[]` (por exemplo, para preservar o aviso de nota emitida para outro CNPJ ou sem protocolo depois de salva no banco). Hoje a tela recalcula apenas a divergência entre a soma dos itens e `total_cents`.
3. **Categorias distintas do estoque:** para popular o filtro `<select>` de categoria em `/estoque` e `/estoque/contagem`, foi criada a função auxiliar `listarCategoriasEstoque(): Promise<string[]>`.

---

## 10. Nomes exatos de botões, abas, campos, selos e mensagens de erro (para a ajuda F1)

### Menu lateral
- Grupo **Estoque**: `Saldo`, `Movimentações`, `Notas de compra`, `Contagem`
- Grupo **Financeiro**: `Visão geral`, `Caixa`, `Movimentos`, `Contas a pagar`, `Cadastros`

### Notas de compra (`/estoque/notas`)
- **Botões (lista):** `Buscar notas novas`, `Importar XML`, `Digitar nota`, `Tentar de novo`, `Anterior`, `Próxima`
- **Controle segmentado (abas):** `Pendentes`, `Lançadas`, `Ignoradas`, `Todas`
- **Campos de filtro:** busca (`Buscar fornecedor, número, chave, produto...`), `Período` (`De` / `até`), fornecedor (`Todos os fornecedores`)
- **Selos de situação:** `Pendente`, `Lançada`, `Ignorada`, `Cancelada pelo fornecedor`
- **Selos auxiliares:** `Focus NFe`, `XML`, `Digitada`, `lembrado`, `cód. barras`, `novo`, `Resumo`, `há N dias`
- **Botões (painel da nota):** `Voltar`, `Copiar chave` (`Copiada`), `Dar entrada`, `Lançar nota`, `Ignorar`, `Mais` (`Desconhecer`, `Operação não realizada`), `Desfazer entrada`, `Voltar para pendente`, `Trocar fornecedor`, `+ Cadastrar este produto`, `+ Parcela`, `Abrir em Contas a pagar`
- **Campos (entrada):** `Fornecedor`, `Produto do catálogo`, `Ação` (`Estoque`, `Sem estoque`, `Ignorar`), `Fator`, `Novo preço`, caixa `Atualizar custo`, `Parcela`, `Vencimento`, `Valor (R$)`, categoria (`Compra de materiais`), `Data da entrada`, caixa `Confirmar a operação na Receita`
- **Campos (Importar XML):** `Escolher arquivos`, `Importar 1 nota` / `Importar N notas` (estados: `Pronta para importar`, `Já importada`)
- **Campos (Digitar nota):** `Fornecedor`, `Número`, `Série`, `Emissão`, `Chave de acesso (opcional, 44 dígitos)`, tabela (`Descrição`, `Cód. forn.`, `Unid.`, `Qtd`, `Unitário (R$)`, `Total`), `Adicionar item`, `Frete (R$)`, `Desconto (R$)`, `Outras despesas (R$)`, `Salvar`
- **Mensagens de erro / bloqueio / aviso:**
  - `Nenhuma nota pendente` / `Nenhuma nota encontrada`
  - `Buscando os itens na Receita...`
  - `Fornecedor novo: será cadastrado`
  - `Vincule ou cadastre um produto do catálogo em todas as linhas não ignoradas.`
  - `Nenhuma conta a pagar será criada. A compra já foi paga?`
  - `Soma das parcelas diferente do valor da nota`
  - `As contas em aberto serão canceladas e o estoque volta. O custo do produto não volta.`
  - `Esta nota tem parcela já paga. Estorne o pagamento em Contas a pagar antes de desfazer a entrada.`
  - `Nota cancelada pelo fornecedor na Receita. Disponível apenas para consulta.`
  - `A chave de acesso deve ter exatamente 44 dígitos.`
  - `A justificativa deve ter entre 15 e 255 caracteres.`
  - `Notas de compra estão disponíveis apenas para o acesso financeiro completo.`

### Estoque (`/estoque`, `/estoque/movimentacoes`, `/estoque/contagem`)
- **Botões:** `Ajustar`, `Salvar` (mínimo no painel do produto), `Salvar ajuste`, `Limpar contagem`, `Aplicar contagem`, `Confirmar e aplicar`, `Voltar`, `Tentar de novo`
- **Controle segmentado (Saldo):** `Todos`, `Abaixo do mínimo`, `Zerados`, `Negativos`
- **Controle segmentado (Ajustar):** `Nova quantidade`, `Diferença`
- **Controle segmentado (Contagem):** `Só os que controlam estoque`, `Todos os produtos`
- **Campos:** busca (`Buscar por código, nome ou fabricante...`, `Buscar produto, nota ou venda...`, `Buscar produto por código ou nome...`), `Todas as categorias`, `Todos os tipos`, `Período`, `Estoque mínimo`, `Produto`, `Nova quantidade` / `Diferença (+ entra, − sai)`, `Motivo` (`Perda`, `Quebra`, `Uso na loja`, `Achado na conferência`, `Correção de lançamento`, `Outro`), `Contado`, caixa `Controlar estoque`
- **Selos de situação do saldo:** `OK`, `Baixo`, `Zerado`, `Negativo`
- **Selos de tipo de movimentação:** `Entrada de nota`, `Estorno de nota`, `Saída por venda`, `Estorno de venda`, `Ajuste`, `Contagem`
- **Mensagens de erro / bloqueio:**
  - `Escolha o produto.`
  - `Informe um valor que altere o saldo atual.`
  - `Informe o motivo do ajuste.`
  - `Informe um estoque mínimo válido (zero ou maior).`
  - `Informe o motivo da contagem.`
  - `A contagem de estoque está disponível apenas para o acesso financeiro completo.`

### Contas a pagar (`/financeiro/contas-a-pagar`) e Visão geral (`/financeiro`)
- **Cartão na Visão geral:** `A pagar` (links `Vencidas (N)`, `Hoje (N)`, `Próximos 7 dias (N)`)
- **Botões:** `Nova conta`, `Pagar`, `Editar`, `Cancelar`, `Estornar pagamento`, `Salvar conta`, `Salvar alterações`, `Confirmar pagamento`, `Cancelar conta`, `Voltar`, `Tentar de novo`
- **Controle segmentado (lista):** `Abertas`, `Vencidas`, `Próximos 7 dias`, `Pagas`, `Canceladas`, `Todas`
- **Controle segmentado (Nova conta):** `Única`, `Parcelada`, `Repetir todo mês`
- **Controle segmentado (Cancelar conta repetida):** `Só esta`, `Esta e as próximas`
- **Campos:** `Fornecedor (opcional)`, `Descrição`, `Documento`, `Categoria`, `Valor (R$)` / `Valor total (R$)` / `Valor de cada mês (R$)`, `1º vencimento`, `Nº de parcelas`, `Nº de meses`, `Observação`, `Conta de saída`, `Forma`, `Data do pagamento`, `Valor da conta`, `Juros / multa (R$)`, `Desconto (R$)`, `Valor pago`, `Motivo`
- **Selos de situação:** `A vencer`, `Vence hoje`, `Vencida` (`· há N dias`), `Paga` (`· DD/MM/AAAA`), `Cancelada`
- **Mensagens de erro / aviso:**
  - `Informe a descrição da conta.`
  - `Escolha a categoria de despesa.`
  - `Informe um valor maior que zero.`
  - `Informe a data do 1º vencimento.`
  - `Escolha a conta de saída.`
  - `O valor pago precisa ser maior que zero.`
  - `Pagamento pelo caixa da loja só pode ser registrado com a data de hoje.`
  - `No caixa da loja a forma de pagamento deve ser Dinheiro.`
  - `O pagamento será estornado no extrato e a conta volta a ficar em aberto.`
  - `Informe o motivo do cancelamento.`
  - `Informe o motivo do estorno.`
  - `Contas a pagar estão disponíveis apenas para o acesso financeiro completo.`

