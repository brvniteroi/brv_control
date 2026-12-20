# Tarefa para o Gemini: Notas de compra, Estoque e Contas a pagar (telas)

Leia antes: `GEMINI.md` (**padrão visual obrigatório, regras 1 a 8**), `CLAUDE.md`, `docs/compras-estoque.md` (plano e decisões: **fonte da verdade**) e
`docs/gemini/vendas-financeiro-r2-auditoria.md` (o que foi corrigido na última rodada, para não repetir). Português em tudo. **Não mexa em** `supabase/`,
`src/services/`, `src/contexts/`, `ProtectedRoute`, `components/campo/`, `pages/campo/`, `public/sw.js`, `android/`, `scripts/`, `src/ajuda/` (a ajuda F1 é do Claude).
`npm run typecheck`, `npm run lint` e `npm run build` sem erro nem aviso; **sem commit nem push** (o Claude revisa e commita).

**Método (igual a Vendas/Financeiro, PMOC e Placas):** o banco destes módulos **ainda não existe**. Você faz as telas contra uma **camada de demonstração**
em `src/components/compras/fonteDeDados.ts` (`FONTE_DADOS_COMPRAS_DEMO = true`, dados em memória clonados de `src/components/compras/dadosDemo.ts`). Depois o
Claude cria o banco e troca o corpo dessas funções **sem mexer nas telas**.

**O contrato já está escrito pelo Claude e você NÃO o altera:**
- `src/types/compras.ts`: todos os tipos (notas de compra, estoque, contas a pagar). Use-os como estão; se faltar algo, anote no resumo (seção 9).
- `src/utils/xmlNfe.ts`: leitor do XML da NF-e (`lerXmlNfe`, `avisosXmlNfe`, `ErroXmlNfe`). Use-o no "Importar XML" (seção 3.3). Não reescreva.
- `src/types/financeiro.ts` ganhou a origem `conta_pagar` (pagamento de conta) e `components/financeiro/cores.ts` o rótulo "Conta a pagar".

## 1. O negócio
A BRV (Simples Nacional) compra peças e materiais de refrigeração e elétrica (tubo de cobre, esponjoso, fita PVC, suporte, parafusos, cabo PP, disjuntor,
gás, capacitor, placas...) de distribuidores. **Toda compra vem com NF-e** e o XML chega por e-mail; a Focus NFe também traz sozinha as notas emitidas contra o
CNPJ da BRV. Hoje isso fica no SicWeb; no Control **ninguém digita nota**: escolhe a nota, confere os itens e lança.

**Decisões do usuário (2026-12-20):**
1. **Lançar nota, ajustar e contar estoque, e Contas a pagar:** só quem tem **nível financeiro `completo`** (Braulio e Adriana). O resto do escritório
   (admin e escritório com nível `caixa` ou `nenhum`) **só consulta** o saldo e as movimentações, **sem ver custo** (campos de custo vêm `null` do contrato e
   a coluna some).
2. O estoque **só baixa pela venda** (o Claude faz no banco). Nenhuma tela de "baixa por OS".
3. Contas a pagar nascem das notas **e** à mão, com **"Repetir todo mês"** (aluguel, luz, internet, contador).

## 2. Menu e rotas (`components/Sidebar.tsx`)
O item solto "Estoque" vira **grupo "Estoque"** (mesmo lugar no menu, depois de Placas). Contas a pagar entra no grupo Financeiro, **depois de Movimentos**.

| Grupo | Item | Rota | Quem vê |
|---|---|---|---|
| Estoque | Saldo | `/estoque` | admin e escritório (`apenasEscritorio`) |
| Estoque | Movimentações | `/estoque/movimentacoes` | admin e escritório |
| Estoque | Notas de compra | `/estoque/notas` | só nível `completo` (`financeiroCompleto: true`) |
| Estoque | Contagem | `/estoque/contagem` | só nível `completo` |
| Financeiro | Contas a pagar | `/financeiro/contas-a-pagar` | só nível `completo` |

Rotas novas em `App.tsx` (troque o `EmConstrucao` de `pages/Estoque.tsx`). Quem não tem acesso e abre a URL vê "Acesso restrito" como em
`components/RotaRestrita.tsx`/`utils/acessoVendas.ts` (veja como `/financeiro/movimentos` faz). Os prefixos `/estoque` e `/financeiro` já estão em
`ROTAS_DO_MODULO` (`src/config/instalacao.ts`): não mexa. Em `src/ajuda/telaDaRota` **não mexa**: liste as rotas no resumo e o Claude liga a ajuda.
Navegação só pelo menu lateral (regra 6). Seletor "Ver como: completo / caixa / nenhum" só enquanto `FONTE_DADOS_COMPRAS_DEMO`, reaproveitando o de
`components/vendas/NavegacaoVendas.tsx` (o nível vem de `useNivelFinanceiro` de `components/financeiro/fonteDeDados.ts`).

## 3. Notas de compra (`/estoque/notas`)

### 3.1 Lista
Cabeçalho: "Notas de compra", botões **"Buscar notas novas"** (Focus; mostra "Última busca: DD/MM HH:MM" ao lado, discreto), **"Importar XML"** e
**"Digitar nota"** (este último menor, secundário). Barra de filtros: busca (fornecedor, número, chave, produto), controle segmentado
**Pendentes · Lançadas · Ignoradas · Todas** (`situacao`; "Todas" inclui `canceladas`), `FiltroPeriodo` (emissão), fornecedor (`<select>` ou busca com
`useNavegacaoLista`). Tabela: emissão, número/série, fornecedor (nome + CNPJ com `utils/documento.ts`), valor, situação (selo), origem (ícone pequeno
Focus/XML/digitada), itens ("12 itens" ou "Resumo" quando `has_items = false`), contas a pagar ("2 parcelas · 1 aberta"). Rodapé: "N notas · Total R$". Clique
na linha abre o painel (3.2). Paginada (50). Estados: carregando, erro com "Tentar de novo", vazio ("Nenhuma nota pendente").
Selos (formato de `STATUS_OS`): Pendente (âmbar), Lançada (verde), Ignorada (cinza), Cancelada pelo fornecedor (vermelho). Nota pendente com mais de 30 dias
desde a emissão ganha o texto "há N dias" em âmbar ao lado da data.

### 3.2 Painel da nota (por cima, molde `OrdemDetalhes.tsx`; também por `/estoque/notas?nota=<id>`)
**Topo:** "NF 12345 · série 1", fornecedor, emissão, valor, situação, chave (copiável, em grupos de 4 dígitos). Botões conforme a situação:
- **Pendente:** **"Dar entrada"** (principal), "Ignorar" (motivo obrigatório), e só para nota da Focus: "Desconhecer" (não reconheço a compra) e
  "Operação não realizada" (justificativa de 15 a 255 caracteres). Os dois últimos ficam num menu "Mais" (são raros).
- **Lançada:** "Desfazer entrada" (motivo; aviso: "As contas em aberto serão canceladas e o estoque volta. O custo do produto não volta."). Se alguma conta
  já foi paga, o botão avisa que é preciso estornar o pagamento antes (o banco também bloqueia).
- **Ignorada:** "Voltar para pendente".
- **Cancelada pelo fornecedor:** só leitura, faixa vermelha no topo.

Nota da Focus com `has_items = false`: ao clicar "Dar entrada", chame `prepararEntradaNotaCompra(id)` (demo: espera 1 s e devolve a nota com itens; no banco
faz a ciência na Receita e busca o XML); mostre "Buscando os itens na Receita..." com o `Loader2`.

**Seções da entrada (modo edição, nota pendente):**
1. **Fornecedor:** se `supplier_id` veio preenchido, mostra o nome do cadastro; se não, "Fornecedor novo: será cadastrado" com nome, CNPJ e telefone da nota,
   e a opção de escolher um fornecedor já cadastrado (busca com `useNavegacaoLista` sobre `listarFornecedores()` do financeiro).
2. **Avisos** (só se houver, de `avisosXmlNfe`/do contrato): em vermelho/âmbar, uma linha cada. Ex.: nota para outro CNPJ, soma dos itens não bate.
3. **Itens** (tabela compacta, regra 8, uma linha por item da nota): nº, código do fornecedor, descrição do fornecedor, qtd + unidade do fornecedor,
   custo total do item; depois os campos editáveis: **Produto do catálogo** (busca com setas sobre `buscarProdutosParaVinculo(texto)`; selo pequeno
   "lembrado"/"cód. barras" de `link_source`; opção "+ Cadastrar este produto" que abre um modal pequeno com código, nome, unidade, NCM, código de barras,
   preço de venda e "controla estoque" já sugeridos a partir da nota), **Ação** (`<select>`: Estoque / Sem estoque / Ignorar), **Fator** (número; ao lado,
   em texto pequeno: "2 RL = 30 M"), **Custo por unidade** calculado (custo do item / (qtd x fator)) e, só para quem é `completo`, o custo anterior e a margem
   com o preço de venda atual ("margem 48% → 41%"). Campo opcional **Novo preço de venda** (vazio = não muda) e caixa **Atualizar custo** (marcada).
   Linha sem produto e com ação ≠ Ignorar fica destacada (borda âmbar) e bloqueia "Lançar".
4. **Contas a pagar:** tabela compacta com as parcelas pré-preenchidas das duplicatas (`installments`): vencimento e valor editáveis, remover, "+ Parcela".
   Categoria (`<select>` das categorias de despesa, padrão "Compra de materiais"). Linha de total: "Parcelas R$ X de R$ Y da nota"; se diferente, aviso âmbar
   (não bloqueia). Sem parcelas: ao lançar, pergunte "Nenhuma conta a pagar será criada. A compra já foi paga?".
5. **Data da entrada** (padrão hoje, local) e, só nota da Focus, caixa **"Confirmar a operação na Receita"** (marcada).
6. Botão **"Lançar nota"** → `darEntradaNotaCompra(dados)` → fecha o painel e mostra a nota como Lançada.

**Nota lançada (leitura):** os mesmos blocos sem edição, com quem lançou e quando, os itens com o produto usado e as contas a pagar geradas (situação de
cada uma, link "Abrir em Contas a pagar").

### 3.3 Importar XML (modal)
Área para soltar arquivos `.xml` (vários de uma vez) ou botão "Escolher arquivos". Para cada arquivo: ler o texto (`File.text()`), `lerXmlNfe(texto)` e
mostrar uma linha com número, fornecedor, valor e o resultado: "Pronta para importar", erro em português (`ErroXmlNfe.message`) ou "Já importada" (a
chave já existe). Avisos de `avisosXmlNfe(nota, cnpjDaEmpresa)` em âmbar (o CNPJ vem de `EMPRESA.cnpj` de `config/instalacao.ts`, só dígitos). Botão
**"Importar N notas"** → `importarNotasXml(notas)` (recebe os objetos já lidos, `NotaXmlNfe[]`, e devolve as `PurchaseInvoice` criadas). Depois, abre a
lista em Pendentes.

### 3.4 Digitar nota (modal maior)
Fornecedor (busca nos cadastrados, obrigatório), número, série, chave (opcional, 44 dígitos, valida só o tamanho), data de emissão, itens em tabela
compacta (descrição, código do fornecedor, unidade, qtd, valor unitário, total da linha), frete, desconto, outras despesas, total. "Salvar" →
`criarNotaManual(dados)` → abre o painel da nota pendente para dar entrada.

### 3.5 Buscar notas novas
`sincronizarNotasRecebidas()` (demo: 1 s e "2 notas novas"). Resultado numa linha curta no cabeçalho ("2 notas novas, 1 atualizada"), sem toast grande.

## 4. Estoque

### 4.1 Saldo (`/estoque`)
Cabeçalho "Estoque" + botão **"Ajustar"** (só `completo`; abre o modal 4.4 sem produto escolhido). Filtros: busca (código, nome, fabricante), controle
segmentado **Todos · Abaixo do mínimo · Zerados · Negativos**, categoria (`<select>`). Tabela: código, produto, categoria, saldo + unidade, mínimo, situação
(selo: OK verde só como texto discreto, Baixo âmbar, Zerado cinza, Negativo vermelho), última entrada, última saída e, **só `completo`**, custo médio,
último custo e valor em estoque. Rodapé: "N produtos" e, só `completo`, "Valor em estoque R$". Clique na linha abre o painel do produto (4.2).
Só produtos que controlam estoque aparecem aqui (os outros entram pela Contagem).

### 4.2 Painel do produto (por cima)
Código, nome, unidade, saldo grande, mínimo (editável só `completo`, `salvarEstoqueMinimo(id, minimo)`), custos (só `completo`), e a lista das
movimentações do produto (a mesma tabela de 4.3, filtrada por `catalogItemId`), com "Ajustar" (só `completo`).

### 4.3 Movimentações (`/estoque/movimentacoes`)
Filtros: busca (produto, nota, venda), tipo (`<select>`: Todos, Entrada de nota, Estorno de nota, Saída por venda, Estorno de venda, Ajuste, Contagem),
`FiltroPeriodo`. Tabela: data/hora, produto, tipo (selo), quantidade (+ verde / − vermelho, com a unidade), saldo depois, origem (`reference_label`, link
para a nota ou a venda quando houver id), motivo, quem. Custo por unidade só `completo`. Paginada. **Movimentação não se edita nem se apaga** (sem botões).

### 4.4 Ajustar estoque (modal pequeno, só `completo`)
Produto (busca com setas, só os que controlam estoque), saldo atual, **Nova quantidade** ou **Diferença** (controle segmentado; um calcula o outro),
motivo obrigatório (`<select>` com Perda, Quebra, Uso na loja, Achado na conferência, Correção de lançamento, Outro + texto). → `ajustarEstoque(dados)`.

### 4.5 Contagem (`/estoque/contagem`, só `completo`)
Serve para o inventário e para o **estoque inicial** da virada. Filtros: busca, categoria, **Só os que controlam estoque / Todos os produtos**. Tabela
compacta: código, produto, unidade, saldo no sistema, campo **Contado** (vazio = não mexe), diferença calculada (+/−, colorida). Produto que não controla
estoque mostra a caixa "Controlar estoque" (marcar ao digitar o contado). Teclado: Enter desce para o próximo "Contado". Rodapé: "N produtos contados ·
N com diferença". Campo **Motivo** (padrão "Contagem de DD/MM/AAAA") e **"Aplicar contagem"** com confirmação listando quantos produtos mudam →
`aplicarContagem(dados)` (o banco liga "controla estoque" nos marcados). O que foi digitado fica guardado no navegador (`localStorage`) até aplicar, para
não perder a contagem longa se a página fechar; botão "Limpar contagem".

## 5. Contas a pagar (`/financeiro/contas-a-pagar`, só `completo`)

### 5.1 Lista
Cabeçalho "Contas a pagar" + **"Nova conta"**. Filtros: busca (descrição, fornecedor, documento), controle segmentado
**Abertas · Vencidas · Próximos 7 dias · Pagas · Canceladas · Todas**, `FiltroPeriodo` (vencimento; nas pagas, data do pagamento), fornecedor, categoria.
Tabela: vencimento, descrição (+ "2/3" e o documento em cinza), fornecedor, categoria, valor, situação (selo calculado por `situacaoContaPagar`: A vencer
azul claro, Vence hoje âmbar, Vencida vermelho com "há N dias", Paga verde com a data, Cancelada cinza), ações na linha (**Pagar**). Rodapé: "N contas · Total R$".
Clique abre o painel (5.3). Conta que veio de nota mostra "NF 12345" com link para o painel da nota.

### 5.2 Nova conta (modal)
Fornecedor (opcional, busca com setas; "+ Novo fornecedor" abre o cadastro do financeiro se for simples reaproveitar, senão deixe só a busca), descrição,
documento, categoria (despesa), valor, 1º vencimento, controle segmentado **Única · Parcelada · Repetir todo mês** (parcelada: nº de parcelas, o valor é o
TOTAL dividido, mostre a prévia "3x R$ 333,34 / 333,33 / 333,33"; repetir: nº de meses, cada mês com o valor; prévia das datas, dia 31 vira o último dia do
mês), observação. → `criarContaPagar(dados)`.

### 5.3 Painel da conta
Dados, histórico curto (criada por, paga por, cancelada por). Ações: **Pagar** (modal 5.4), **Editar** (só aberta: vencimento, valor, descrição, categoria,
fornecedor, observação), **Cancelar** (só aberta, motivo; se é de repetição, pergunte "Só esta" ou "Esta e as próximas" → `cancelarContaPagar(id, motivo,
'esta' | 'proximas')`), **Estornar pagamento** (só paga, motivo; "O pagamento será estornado no extrato e a conta volta a ficar em aberto").

### 5.4 Pagar (modal pequeno)
Data do pagamento (padrão hoje, local), conta de saída (`listarContas()` do financeiro, ativas), forma (`<select>`), valor da conta, juros/multa, desconto,
**valor pago** calculado em destaque. Conta de caixa só com data de hoje e forma dinheiro (mesma regra do extrato). → `pagarContaPagar(dados)`.

## 6. Visão geral do Financeiro (`pages/FinanceiroVisaoGeral.tsx`)
Só para `completo`: um cartão a mais no molde dos que já existem, **"A pagar"**, com Vencidas (vermelho, qtd e valor), Hoje e Próximos 7 dias, cada um com
link para a lista já filtrada. Dados de `resumoContasPagar()`. Não mexa no resto da tela.

## 7. Regras no front (`src/components/compras/regrasCompras.ts`, funções puras com comentário)
- `situacaoContaPagar(conta, hoje)`: `'a_vencer' | 'vence_hoje' | 'vencida' | 'paga' | 'cancelada'` (datas `AAAA-MM-DD` locais).
- `dividirEmParcelas(totalCentavos, n)`: centavos que sobram vão na **primeira** parcela (soma sempre igual ao total).
- `somarMeses(dataAAAAMMDD, n)`: dia que não existe no mês vira o último dia (31/01 + 1 = 28 ou 29/02).
- `custoPorUnidade(item, fator)`: `Math.round(total_cost_cents / (quantity * fator))`.
- `margemPercentual(precoVendaCentavos, custoCentavos)`: `(preço − custo) / preço`, nulo se preço 0.
- `situacaoEstoque(saldo, minimo)`: mesma regra do comentário de `StockLevelStatus`.
- Dinheiro sempre com `utils/dinheiro.ts` (centavos, `formatarReais`, parse de "1.234,56").

## 8. Contrato: funções de `src/components/compras/fonteDeDados.ts`
Todas assíncronas; na demo, em memória. Tipos de `src/types/compras.ts`.

| Função | Faz |
|---|---|
| `listarNotasCompra(filtro)` / `buscarNotaCompra(id)` | lista paginada e nota completa (`PurchaseInvoiceDetail`) |
| `sincronizarNotasRecebidas()` | **TODO(Claude):** Focus NF-e recebidas; demo devolve contagens fictícias |
| `ultimaBuscaNotas()` | data/hora da última busca (ou nulo) |
| `importarNotasXml(notas: NotaXmlNfe[])` | cria as notas pendentes a partir do XML lido; recusa chave repetida |
| `criarNotaManual(dados)` | nota digitada |
| `prepararEntradaNotaCompra(id)` | **TODO(Claude):** ciência + XML da Focus; devolve a nota com itens e vínculos sugeridos |
| `buscarProdutosParaVinculo(texto)` | produtos do catálogo para vincular (`CatalogLinkCandidate[]`; custo nulo se não for `completo`) |
| `darEntradaNotaCompra(dados)` | lança: estoque, custo, de-para, fornecedor, contas a pagar, manifestação |
| `desfazerEntradaNotaCompra(id, motivo)` | desfaz (bloqueia com conta paga) |
| `ignorarNotaCompra(id, motivo)` / `voltarNotaParaPendente(id)` | ignorar e desfazer o ignorar |
| `manifestarNotaCompra(id, tipo: 'desconhecimento' \| 'nao_realizada', justificativa)` | **TODO(Claude):** Focus |
| `listarEstoque(filtro)` / `salvarEstoqueMinimo(id, minimo)` | saldo |
| `listarMovimentacoesEstoque(filtro)` | movimentações |
| `ajustarEstoque(dados)` | ajuste avulso (motivo obrigatório) |
| `listarProdutosParaContagem(filtro)` / `aplicarContagem(dados)` | contagem |
| `listarContasPagar(filtro)` / `buscarContaPagar(id)` | contas a pagar |
| `criarContaPagar(dados)` / `editarContaPagar(dados)` | cadastro (devolve as contas criadas) |
| `pagarContaPagar(dados)` / `estornarPagamentoConta(id, motivo)` | pagamento e estorno (na demo, só muda a conta; o extrato é do banco) |
| `cancelarContaPagar(id, motivo, alcance: 'esta' \| 'proximas')` | cancelamento |
| `resumoContasPagar()` | cartão da Visão geral |

Fornecedores, contas, categorias: use `listarFornecedores`, `listarContas`, `listarCategorias` que **já existem** em `components/financeiro/fonteDeDados.ts`
(não duplique). Busca de produto para a contagem/ajuste pode reaproveitar `buscarProdutosParaVinculo`.

## 9. Dados de demonstração (`dadosDemo.ts`)
Fictícios, sem dado real: 3 fornecedores fictícios (nomes inventados, CNPJ sintético válido), **~8 notas** (4 pendentes: uma da Focus só com resumo, uma
de XML com 6 itens dos quais 3 já "lembrados", uma com aviso de soma que não bate, uma com mais de 30 dias; 2 lançadas com parcelas, uma com parcela paga;
1 ignorada; 1 cancelada pelo fornecedor), **~30 produtos com estoque** (alguns abaixo do mínimo, um zerado, um negativo), **~60 movimentações** de todos os
tipos em 3 meses, **~15 contas a pagar** (aluguel repetido 6 meses, luz, internet, contador, parcelas de nota; vencidas, de hoje, futuras, pagas, uma
cancelada). Datas relativas a hoje (local). Valores em centavos. Para testar o "Importar XML", deixe em `docs/gemini/` **um** XML fictício de exemplo
(`nota-compra-exemplo.xml`, com o CNPJ da BRV como destinatário, 3 itens, frete, IPI e duas duplicatas) e cite-o no resumo.

## 10. O que NÃO fazer
Chamar a Focus, gravar no banco, migration, baixa de estoque por venda ou por OS (é do banco), mexer em Vendas/Catálogo além de importar o que já existe,
mexer no extrato (`FinanceiroMovimentos`), relatórios novos, textos da ajuda F1, "Recebimentos dos técnicos", leitura do SicWeb, editar `src/types/compras.ts`
ou `src/utils/xmlNfe.ts`. Nada de cartões de resumo fora da Visão geral (regra 3), nada de faixas explicativas no topo, nada de `toISOString().slice(0, 10)`.

## 11. Resumo para auditoria (entrega obrigatória): `docs/gemini/compras-estoque.md`
Como o `docs/gemini/vendas-financeiro-r2.md`: **1.** arquivos criados e alterados; **2.** telas e rotas (quem abre, por nível); **3.** funções do contrato
implementadas e o que você supôs além dos tipos; **4.** regras implementadas no front, uma a uma; **5.** premissas e decisões suas; **6.** pendências e o que
não testou; **7.** saída exata de `typecheck`, `lint` e `build`; **8.** como testar (os 3 níveis pelo "Ver como", as rotas, o XML de exemplo); **9.** o que
faltou no contrato; **10.** nomes exatos de botões, abas, campos, selos e mensagens de erro (para a ajuda F1). Seja exato e honesto sobre o que ficou incompleto.
