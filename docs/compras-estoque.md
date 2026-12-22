# Compras, Estoque e Contas a pagar: plano e decisões (2026-12-20)

Pedido do usuário (2026-12-20): "como irá funcionar a entrada de notas de compras? temos como anexar pelo XML?" e, em seguida, "vamos começar a criação
desses módulos": entrada de notas de compra (sem digitar), estoque e contas a pagar. Telas com o Gemini (briefing `docs/gemini/compras-estoque-briefing.md`),
banco, services e ajuda F1 com o Claude, no mesmo método do PMOC, das Placas e de Vendas/Financeiro.

## Decisões do usuário (2026-12-20)
1. **Quem dá entrada em nota, ajusta e conta o estoque:** só quem tem **financeiro completo** (Braulio e Adriana; admin é sempre completo). Os demais do
   escritório **só consultam o saldo** (sem custo). Contas a pagar: só completo.
2. **Baixa automática do estoque: só pela venda.** Ao concluir a venda, baixa os produtos que controlam estoque; cancelar a venda devolve. Material de
   instalação passa pela venda (orçamento -> venda), por isso a OS **não** baixa estoque (evita baixar duas vezes).
3. **Contas a pagar** nascem da nota de compra (duplicatas) **e** podem ser cadastradas à mão, com **repetição mensal** (aluguel, luz, internet, contador).

## Como a nota de compra chega (sem digitar)
1. **Focus "NF-e recebidas"** (`docs/focusnfe-api-docs/docs/07-api-documentos-recebidos/`): com o certificado A1 já cadastrado, a Focus consulta na Receita
   toda NF-e emitida contra o CNPJ da BRV e guarda os arquivos. Sem manifestação vem só o **resumo** (emitente, valor, chave); a **ciência da operação**
   libera o XML completo; depois, **confirmação** (ou desconhecimento / operação não realizada, com justificativa). Busca incremental pelo campo `versao`
   (guardar o maior por CNPJ). **Custo (confirmado pelo usuário com a Focus em 2026-12-20):** está no plano; o plano cobre 100 notas por mês e o excedente custa R$ 0,11 por nota, seja de saída (emitida) ou de entrada (recebida).
2. **Arquivo XML** que o fornecedor manda por e-mail (obrigação dele): lido no navegador por `src/utils/xmlNfe.ts` (`lerXmlNfe`, `avisosXmlNfe`; testado em
   2026-12-20 com nota de exemplo: itens, frete, IPI, ICMS-ST, duplicatas e total conferem).
3. **Digitar** só para o caso raro de compra sem NF-e em nome da BRV.

A mesma leitura serve para a Focus: a Edge Function traz o XML e o navegador o lê com `lerXmlNfe` (o Deno não tem DOMParser). **O XML não vai para o banco**
(regra do projeto): guardam-se os dados lidos e a chave; o arquivo fica na Focus (que o guarda) ou é o próprio arquivo do fornecedor.

## O que a entrada faz
- **Fornecedor:** liga pelo CNPJ ao cadastro (`suppliers`); se não existir, cadastra com os dados da nota.
- **Itens:** cada linha vai para um produto do catálogo (ou "cadastrar agora", ou "ignorar"). **De-para lembrado** por fornecedor + código do fornecedor
  (tabela nova), com **fator de conversão** (caixa com 10 = 10 UN; rolo de 15 m = 15 M). Código de barras também acha o produto.
- **Custo do item** = bruto − desconto + frete + seguro + outras + IPI + ICMS-ST (Simples Nacional não aproveita crédito de ICMS). Custo por unidade do
  catálogo = custo do item / (quantidade x fator). Atualiza o **custo médio ponderado** e o **último custo** (só nível completo vê).
- **Estoque:** soma no saldo dos produtos que controlam estoque (movimentação `entrada_nota`).
- **Contas a pagar:** uma por duplicata (editáveis antes de lançar), categoria "Compra de materiais".
- **Manifestação:** na nota da Focus, a entrada confirma a operação na Receita.
- **Desfazer entrada** (só completo, com motivo): devolve o estoque (`estorno_nota`) e cancela as contas em aberto; bloqueia se alguma já foi paga. O custo
  do produto não volta.

## Estoque
- Saldo em `catalog_items.stock_quantity` (já existe, com `controls_stock` e `min_stock_quantity`); **toda mudança passa por movimentação imutável**
  (`stock_movements`: entrada de nota, estorno de nota, saída por venda, estorno de venda, ajuste, contagem).
- **Contagem (inventário):** digita o contado, o sistema grava a diferença. Serve também para o **estoque inicial** (o SicWeb tem estoque de ~259 itens, que
  **não** foi importado; ver se vale importar a `TABEST1` na virada ou contar).
- Venda deixa o saldo ficar negativo (aviso, não bloqueia; regra já combinada em Vendas).
- **Composição de produto (ideia de 2026-12-20; o usuário deixou PARA DEPOIS, fora da primeira versão):** produto fabricado na loja (ex.: suporte de condensadora feito de cantoneira de alumínio
  comprada em KG, barras de 6 m) tem uma "receita" (`catalog_item_components`: material + quantidade por unidade). Vender o produto baixa os materiais
  (`saida_venda` de cada componente; cancelar a venda devolve); o custo do produto é a soma do custo médio dos materiais (só nível completo vê).
  Bloco "Composição" no cadastro do produto. Sem quantidade preenchida, o produto não baixa nada. O usuário vai pesar a cantoneira para saber quanto
  vai em cada suporte. Baixa na venda, não na fabricação; registro de "fabricação" (estoque de suportes prontos) fica para depois, se fizer falta.

## Contas a pagar
- `payables` (uma linha por parcela): aberta / paga / cancelada; na tela, "Vencida" e "Vence hoje" pela data.
- **Pagar** gera a saída no extrato (`financial_movements`, origem nova `conta_pagar`), com juros/multa e desconto. **Estornar pagamento** estorna esse
  movimento e reabre a conta. Editar só a aberta; cancelar com motivo.
- Visão geral do Financeiro ganha o resumo "A pagar" (vencidas, hoje, próximos 7 dias).
- **Relatório "Despesas do mês" (pedido do usuário, 2026-12-20; entra nesta etapa):** Relatórios > Despesas, só admin e nível financeiro completo.
  Por categoria (valor, % do total, comparação com o mês anterior e o mesmo mês do ano anterior); pago no mês x a pagar no mês (contas abertas que
  vencem no mês); lista detalhada (data, fornecedor, descrição, conta de saída, forma); CSV. Despesa = saída do extrato com categoria de despesa
  (origens `conta_pagar` e `avulso`), sem transferência, ajuste de caixa nem estorno (e sem o movimento estornado). Até a virada mostra pouco: as
  despesas antigas estão no SicWeb (`TABCP*`, não importadas). Ajuda F1 junto.

## Ordem de trabalho
1. ~~Contrato de dados (`src/types/compras.ts`) e leitor de XML (`src/utils/xmlNfe.ts`)~~ (Claude, 2026-12-20).
2. Telas com dados de demonstração (Gemini; briefing `docs/gemini/compras-estoque-briefing.md`, resumo de volta em `docs/gemini/compras-estoque.md`).
3. Auditoria do Claude (`docs/gemini/compras-estoque-auditoria.md`).
4. Migration `20261220100000_compras_estoque.sql` + verificação `supabase/verificacao/compras_estoque.sql` (escritas em 2026-12-20;
   ensaio local em banco vazio passou: TUDO CERTO; inclui a função do relatório de despesas e as funções que a Edge Function da Focus vai
   chamar, `compra_focus_registrar` e `compra_manifestacao_registrar`, só service_role). **Aplicada pelo usuário em 2026-12-20, verificação TUDO CERTO.**
   A venda baixa o estoque por gatilho (`sale_items_baixa_estoque`, `sales_devolve_estoque`): as funções `venda_*` não mudaram.
   O saldo no catálogo deixa de ser editável (gatilho `catalog_items_protege_saldo`): a tela do catálogo mostra o saldo só para leitura.
5. ~~Services e ligação das telas~~ (2026-12-20): `src/services/compras.ts`; `FONTE_DADOS_COMPRAS_DEMO = false` em `components/compras/fonteDeDados.ts`
   (`true` volta à demonstração). Edge Function `supabase/functions/notas-recebidas` (ações `buscar`, `xml` e `manifestar`; **publicar com Verify JWT ligado**;
   usa o token de **produção** da Focus, segredo `FOCUS_TOKEN_PRODUCAO`, porque em homologação não há notas recebidas de verdade; para testar em
   homologação, segredo `FOCUS_RECEBIDAS_AMBIENTE=homologacao`; o CNPJ vem da Configuração fiscal). Sem a função publicada, **Buscar notas novas** avisa
   e o resto (XML, digitar, estoque, contas a pagar) funciona.
6. ~~Relatório "Despesas do mês"~~ (2026-12-20): `pages/RelatorioDespesas.tsx`, rota `/relatorios/despesas` (módulo `financeiro`), menu Relatórios > Despesas.
7. ~~Ajuda F1~~ (2026-12-20): seção Estoque (`estoque-como-funciona`, `compras-buscar-notas`, `compras-lancar-nota`, `estoque-ajuste-contagem`),
   `contas-pagar` e `relatorio-despesas`; tópicos do catálogo e da venda atualizados. Menu ligado (`MOSTRAR_MENU_ESTOQUE = true`).
   **Falta:** publicar a Edge Function e o teste do usuário (lançar uma nota real por XML, conferir saldo, custo e contas a pagar).
8. **Busca pela Focus vazia (2026-12-21): chamado aberto no suporte da Focus.** A função `notas-recebidas` está publicada e funciona: a busca chega
   à Focus, que aceita token e CNPJ (só dígitos em `fiscal_config.cnpj`) e responde 200 com **lista vazia** (`purchase_sync_state.last_version` = 0;
   última busca em 2026-12-21 20:53). Painel da Focus conferido com o usuário: Documentos fiscais > **Recebimento de NFes ligado**, data de início
   **01/12/2026** (travada depois de salva; notas anteriores são descartadas e não cobradas), **(MDE) filtro de destinatário ligado**, certificado
   sem "Exclusivo" (a BRV tem um CNPJ só). O painel não mostra as notas baixadas (tudo vai pela API). Prova de que a Focus deveria ter achado:
   NF-e 1388 da ADELPE ALUMINIO, chave `33261205638943000168550100000013881000184999`, emitida em 11/12/2026, produção, autorizada, destinatária a BRV.
   Perguntado também se a conta em período de teste faz o recebimento em produção. **Aguardando resposta.** Enquanto isso, notas por **Importar XML**
   (a busca reconhece pela chave e não duplica). A NF 1388 é alumínio em kg (matéria-prima das cantoneiras): importar depende da composição, que ficou para depois.
