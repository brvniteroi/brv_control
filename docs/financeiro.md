# Módulo financeiro: plano e decisões

Situação: **planejado, ainda não iniciado** (adiado pelo usuário em 2026-11-04). Nada deste documento existe no código nem no banco.
Ao retomar: ler este arquivo, conferir se algo mudou com o usuário e começar pela Etapa A.

Objetivo: substituir o SicWeb no financeiro, amarrado ao **recebimento dos serviços do dia a dia** (OS) e às **vendas da loja**.
Faz parte da "Plataforma completa / sair do SicWeb" (CLAUDE.md, Pendente item 3).

## Quem é quem (define as permissões)

- **Braulio** (sócio): técnico, equipe de campo, compras, estoque, reparo de placas; responsável técnico. Login `admin`.
- **Adriana** (sócia): diretora financeira e administrativa, ponte com contabilidade e jurídico; às vezes atende. Login `escritorio`.
- **Jéssica** (funcionária): atendimento, agendamento e **recebimento**. Ainda sem login no BRV Control.
- **Pedro** (filho dos sócios, à tarde): atendimento, separação de materiais, estoque; às vezes agenda e faz orçamentos. Ainda sem login.
- **Técnicos**: recebem do cliente em **dinheiro ou cartão (maquininha)** no local do serviço.

## Decisões tomadas

### Permissões: nível de acesso no perfil, não papel novo
O prompt original pedia um papel `financeiro`. **Não usar**: cada usuário tem um papel só, a Adriana precisa continuar com OS e agenda,
e um papel novo quebraria telas e regras que liberam só `admin`/`escritorio` (ProtectedRoute, páginas, RLS via `eh_escritorio()`, a lista
`PAPEIS` da Edge Function `gerenciar-usuario`). Em vez disso, campo no perfil `financial_access` (ou `acesso_financeiro`), escolhido pelo admin
na aba Usuários:

| Nível | Quem | Pode |
|---|---|---|
| **completo** | Adriana, Braulio (admin sempre tem) | Tudo: receber, pagar, saldos, transferências, estornos, cancelamentos, relatórios, cadastros (contas, categorias, fornecedores, maquininhas) |
| **caixa** | Jéssica, Pedro | Registrar recebimento (OS e venda de balcão), conferir recebimentos dos técnicos, ver o recebido no dia. **Não** vê contas a pagar, saldos de banco nem relatórios; **não** estorna |
| **nenhum** | técnicos e demais | Nada do financeiro |

`tecnico`, `cliente` e `anon` nunca têm acesso, qualquer que seja o campo. Todo lançamento grava automaticamente quem lançou e quando.

### Como o dinheiro entra
- **Técnico (dinheiro ou cartão)**: o técnico **não** tem acesso ao financeiro. Na conclusão da atividade, o app pergunta "Recebeu do cliente?"
  (valor, forma: dinheiro / débito / crédito com parcelas). Isso vira um **recebimento a conferir** ligado à OS (técnico, hora, GPS da
  conclusão), não um lançamento. Na volta, Jéssica ou Adriana conferem e confirmam: dinheiro entra no Caixa BRV quando é entregue na loja;
  cartão entra na conta da maquininha quando o comprovante bate. Painel para a Adriana: "dinheiro com técnicos ainda não entregue".
- **PIX**: o escritório envia a chave; quando o cliente paga, quem tem nível caixa registra o recebimento na OS escolhendo o banco.
- **Boleto**: raro. Título com vencimento e baixa manual. Emissão de boleto pelo sistema fica para a fase do PIX/boleto automático.
- **Venda de balcão (loja)**: sem esperar o catálogo de produtos, recebimento sem OS, cliente opcional ("Consumidor final"), categoria
  "Venda loja". Quando o catálogo existir, a venda com itens vira outra origem do título.
- **Recebimento à vista em um passo**: uma RPC cria título + parcela + baixa juntos (a maioria dos serviços e vendas é à vista).
  O caminho completo (parcelas e vencimentos) fica para o que é a prazo.

### Contas e maquininhas
- Contas iniciais: **Caixa BRV** (dinheiro), **Itaú**, **Caixa Econômica**, **Nubank**. Outras podem ser criadas pela tela.
- Maquininhas: **Rede** ("laranjinha", do Itaú) e **InfinitePay**. Crédito cai no **dia seguinte** (antecipação), no **Itaú**.
  **Conferir com o usuário**: a InfinitePay costuma depositar na conta da própria InfinitePay; se for o caso, ela vira uma quinta conta.
- Cadastro de maquininhas com a conta de liquidação e as taxas (débito, crédito à vista, crédito parcelado). Ao confirmar um recebimento
  em cartão: lança o **valor bruto** na conta da maquininha com data no **dia útil seguinte** e a **taxa como tarifa** (calculada pelo
  percentual, ajustável na hora). Assim o saldo do Itaú bate com o extrato.

### Modelo e regras (do prompt original, mantidos)
- Dinheiro em `numeric(14,2)`, nunca `float`. Datas de competência, vencimento e pagamento separadas (tipo `date`).
- Soma das parcelas = total do título (diferença de centavos na última parcela).
- Lançamentos (movimentos) **não se editam nem se apagam** (trigger); correção só por estorno, e não se estorna duas vezes.
- Saldo da conta e valor pago calculados a partir dos movimentos, nunca gravados.
- **Situação do título calculada** (ajuste nosso ao prompt): grava só ativo/cancelado; "em aberto", "parcial", "pago" e "vencido" saem de
  uma view a partir das parcelas e movimentos.
- Baixa parcial, juros, multa, desconto e tarifa; impede baixa acima do saldo em aberto.
- Transferência = dois movimentos ligados, fora de receita e despesa.
- Título com movimento não se exclui: cancela, e o cancelamento é bloqueado enquanto houver baixa não estornada.
- **Forma de pagamento em cada movimento** (ajuste nosso): dinheiro, PIX, débito, crédito, boleto, transferência, cheque.
- **Origens com chave estrangeira de verdade** (ajuste nosso): `financial_title_origins` com colunas próprias (`service_order_id`, depois
  `sale_id`) e CHECK de exatamente uma preenchida, em vez de "tipo + id" em texto. Um título pode cobrir várias OS e uma OS pode ter vários títulos.
- Auditoria em `financial_audit_log` por trigger (usuário, data/hora, tabela, registro, ação, antes e depois), sem edição por usuário.
- RLS em todas as tabelas novas; funções `security definer` com `search_path` fixo e conferência do nível de acesso dentro da função.

Tabelas previstas: `financial_accounts`, `card_machines` (maquininhas), `financial_categories`, `suppliers`, `financial_titles`,
`financial_title_origins`, `financial_installments`, `financial_movements`, `field_receipts` (recebimentos a conferir) e `financial_audit_log`.

## Etapas

**Etapa A (base, sem mexer em OS, linha do tempo, app de campo nem portal):**
- Migration única (colar no SQL Editor): nível de acesso no perfil, tabelas acima, triggers de imutabilidade/estorno/excesso de baixa,
  views de situação e saldo, RPCs transacionais (criar título com parcelas, baixar, estornar, transferir, cancelar, recebimento à vista,
  confirmar recebimento a conferir) e contas iniciais.
- Script SQL de verificação em transação com `ROLLBACK` (acesso por nível/papel, parcelas, baixa parcial, excesso de baixa, estorno duplicado,
  imutabilidade, transferência, cartão com tarifa).
- `src/types/financeiro.ts`, `src/services/financeiro.ts`, escolha do nível na aba Usuários, item do menu **oculto**.
- `docs/gemini/financeiro-briefing.md` (telas, campos, filtros, estados, ações) com dados de demonstração no modelo do PMOC (`dadosDemo`).
- Tudo numa branch `financeiro`, **sem push na `main`**; rodar typecheck, lint e build; revisar a RLS; aguardar revisão do usuário.
- A migration vai para o banco de produção quando colada: só acrescenta e nada aparece no menu, então é segura.

**Etapa B (depois da A aprovada e testada):**
- Botão "Registrar recebimento" na OS (nível caixa ou completo).
- Passo "Recebeu do cliente?" na conclusão do app do técnico.
- Painel de recebimentos a conferir e "dinheiro com técnicos".
- Etiqueta "Pago" automática quando a OS fica totalmente recebida.

**Depois (fases seguintes):** abertura e fechamento do caixa físico da loja, PIX/boleto automático com baixa por webhook, conciliação OFX,
catálogo e vendas com itens, NF-e/NFS-e, estoque. Fora do escopo das etapas A e B: importação do SicWeb e dados financeiros reais.

## Pendências para retomar
- ~~Confirmar onde cai o dinheiro da **InfinitePay**~~ **Resolvido em 2026-11-25:** a InfinitePay tem plataforma própria e funciona como conta bancária; criada a conta
  **InfinitePay** (banco) e a maquininha InfinitePay liquida nela. A Rede continua no Itaú.
- Taxas atuais de cada maquininha (débito, crédito à vista, crédito parcelado).
- Quantas maquininhas existem e com quem ficam (uma por técnico? uma na loja?).
- Criar os logins da Jéssica e do Pedro (Equipe > Usuários, papel Escritório) antes de usar o nível caixa.
- Ajustes propostos considerados aprovados (forma de pagamento, recebimento à vista, venda de balcão, situação calculada, origens com FK);
  o usuário não se opôs, mas confirmar ao retomar.

## Uso real do SicWeb (medido no backup SICNET de 2026-11-24) e plano de virada

Medido no banco restaurado, últimos 12 meses (25/11/2025 a 24/11/2026). Serve para decidir **o que o Control precisa ter antes da virada**.

| O que o SicWeb faz | Volume | Peso para a virada |
|---|---|---|
| Vendas (balcão e serviços) | 1.190 vendas, R$ 793 mil (~100 por mês) | **Alto**: precisa de venda com itens, cliente e forma de pagamento |
| Forma de pagamento das vendas | PIX 687 (R$ 406 mil), crédito 374 (R$ 311 mil), dinheiro 89 (R$ 62 mil), débito 25, cobrança bancária 7, a prazo 4 | PIX e crédito são quase tudo; **a prazo e boleto quase não existem** |
| Orçamentos | 616 | **Alto**: usado todo dia; hoje o plano diz que "orçamento continua no SicWeb" |
| Caixa (livro) | 789 lançamentos | Médio |
| Cartão integrado (NSU/TID/paymentid) | 365 | Médio: há integração com adquirente/gateway; **descobrir qual** |
| NFC-e (cupom fiscal de consumidor) | 104 em 2026 (38 em 2025; 546 em 2018) | **Alto e arriscado**: emissão fiscal exige provedor/certificado |
| NF-e | 2 em 2026 (113 desde o início) | Baixo volume, mas obrigatório quando acontece |
| Contas a receber | 14 lançadas em 12 meses; R$ 1,03 mi em aberto é lixo sem baixa | **Quase não se usa**; ficou para depois (decisão do usuário, 2026-11-24) |
| Contas a pagar | 267 no total; abertos são de 2015-16 | **Não se usa** |
| Compras (entrada de mercadoria) | 20 em 12 meses | Baixo |
| Produtos | 829 (790 ativos, 259 com estoque) | Catálogo precisa existir; estoque é leve |
| Cheques, recibos | poucos / último recibo em 02/2026 | Baixo |

**Leitura:** o SicWeb na prática é um **PDV de balcão + orçamentos + caixa + emissão fiscal**. Contas a pagar/receber (o miolo da Etapa A deste plano:
títulos, parcelas, baixas) quase não são usadas. Por isso a ordem proposta abaixo começa por caixa e venda, não por títulos.

### Ordem proposta (a confirmar com o usuário)
1. **Base financeira enxuta**: nível de acesso (\`completo\`/\`caixa\`/\`nenhum\`), contas (Caixa BRV, Itaú, Caixa Econômica, Nubank), formas de pagamento,
   movimentos imutáveis com estorno, auditoria, RLS. Sem títulos e parcelas por enquanto (entram quando houver conta a prazo de verdade).
2. **Catálogo de produtos e serviços** (importar \`TABEST1\`, 829 itens) e **venda com itens** (balcão e serviço), pagamento PIX/cartão/dinheiro,
   cliente opcional (o "Cliente Balcão" inativo vira o "Consumidor final"). Daqui em diante a venda nasce no Control; o histórico fica em \`sicweb_vendas\`.
3. **Caixa**: abertura e fechamento, conferência do dinheiro com técnicos (Etapa B do plano original: "Recebeu do cliente?" no app de campo).
4. **Orçamentos** com aprovação do cliente (616 por ano): vira venda ou OS.
5. **Fiscal** (NFC-e e NF-e) por provedor de API: **é o que decide a data da virada**. Enquanto não existir, o SicWeb continua só para emitir nota.
6. **Virada**: congelar o SicWeb, gerar um **novo backup**, rodar os importadores de novo (são idempotentes: \`importar-clientes.mjs\`,
   \`importar-vendas.mjs\` com upsert por \`controle\`), trazer o que faltar (produtos e saldo de abertura do caixa), conferir totais contra o SICNET e passar a operar só no Control.
   O SicWeb fica guardado só para consulta.

### O que vem do SICNET e onde entra (conferido em 2026-11-24, antes da rodada 2 do Gemini)
O financeiro novo **não importa** os dados financeiros do SicWeb como dados vivos: contas a receber (R$ 1,03 mi sem baixa) e a pagar (abandonadas desde
2015-16) ficam só no backup; o histórico de vendas já está em `sicweb_vendas` (só admin). Por isso as telas da rodada 2 não dependem do SICNET. O que a
integração precisa, por tabela:
| SICNET | Destino no Control | Situação |
|---|---|---|
| `TABCLI` | `customers` + `customer_sicweb_codes` | importado (2026-11-24) |
| `TABEST3A/3B/3R` (vendas, itens, pagamentos) | `sicweb_vendas*` (histórico, só leitura) | importado; repetir na virada (idempotente) |
| `TABEST1` (829 produtos) | `catalog_items` + `catalog_item_costs` | importado (2026-11-25, `importar-produtos.mjs`; na virada, `--gravar --atualizar-precos`) |
| `TABEST7` (formas) | `FinancialPaymentMethod` | mapa: dinheiro, PIX, débito, crédito, cobrança bancária = `boleto`, cheque; "a prazo" = venda sem pagamento (a receber) |
| `TABCX1` (caixa) | só o **saldo de abertura** de cada conta no dia da virada (um movimento por conta) | na virada |
| `TABCR1/2`, `TABCP*`, `TABCHQ*`, `TABRECIB` | não entram (ficam no backup) | decidido |
| `TABCAR1` (NSU/TID/paymentid do cartão) | não importa; **sem campo de NSU/autorização** no pagamento em cartão (decisão do usuário, 2026-11-24) | decidido |
| `TABNFCE` | não entra; as notas novas nascem no provedor | decidido |

**Catálogo (`TABEST1`) precisa de campos que a rodada 1 não tem** (a tela de pesquisa do SicWeb mostra e busca por eles): **fabricante**, **código interno**
(a chave `controle`, para o importador ser repetível como o de vendas), **observações** do produto e **data do último reajuste** de preço. Entram na migration do
catálogo, com a coluna Fabricante e a busca por fabricante/observação na tela (Claude, na ligação ao banco). Antes de escrever o importador, conferir as colunas
reais da `TABEST1` no PC da empresa (`sqlcmd`) ou no `produtos.csv`: o estoque do SicWeb tem muito saldo negativo (ex.: -4154), então o saldo **não** é importado
como verdade (começa zerado ou por contagem).

### Decisões que dependem do usuário
- **Fiscal**: qual provedor de emissão (ou manter o SicWeb só para nota por um tempo)? Certificado digital A1 está com quem?
- **Cartão/PIX**: qual integração o SicWeb usa hoje (a tabela de cartão guarda NSU/TID/paymentid)? As maquininhas (Rede, InfinitePay) são as mesmas?
- Os 4 pontos da seção "Pendências para retomar" acima (InfinitePay, taxas, quantas maquininhas, logins da Jéssica e do Pedro).

## Notas fiscais (definido em 2026-11-24, conversa com o usuário)

**Como a BRV emite hoje**
- **NFC-e** (produto, balcão): módulo de emissão do próprio SicWeb, num PC da loja, a partir da venda registrada no SICNET ("última venda" ou "nº de pedido");
  usuário Jéssica. Configurações vistas: certificado digital com **validade até 01/09/2027** (senha só é pedida para A3, o campo está vazio: provavelmente A1 instalado
  no Windows; **confirmar e achar o `.pfx` com senha**), CSC com ID `000003` (o token do CSC **não** é guardado no repositório; vai só no cadastro do provedor),
  CFOP padrão 5.102 (tabela CSOSN→CFOP vazia), "Pedir CPF/CNPJ antes da emissão" ligado, "novos tributos da reforma tributária" desligado. O botão "Arquivos XML" guarda os XMLs.
- **NFS-e** (serviço): pelo **Emissor Nacional** (`nfse.gov.br/EmissorNacional`, Portal Contribuinte), digitada à mão; há rascunhos antigos parados no portal (03/09, 08/09, 27/10).
- **NF-e**: 2 em 2026 (113 desde o início).
- **Uma venda costuma gerar duas notas**: o orçamento mistura produtos (tubo de cobre, esponjoso, disjuntor...) e mão de obra ("M.O Instal Ar Cond split 12.000 btus"),
  que no SicWeb está cadastrada como produto comum.

**Desenho para o Control**
1. Cada item do catálogo é **Produto** ou **Serviço** (marca no cadastro). Dados fiscais: produto = NCM, CFOP, CSOSN (Simples Nacional, 102);
   serviço = código de serviço e alíquota de ISS. Na importação de `TABEST1`, listar os itens que parecem serviço ("M.O", "mão de obra", "instalação") para o usuário marcar.
2. Ao faturar, o Control **separa os itens sozinho**: produtos → **NFC-e** (consumidor final no balcão) ou **NF-e** (CNPJ, entrega ou pedido do cliente; regra padrão
   proposta, com escolha manual na venda); serviços → **NFS-e nacional**.
3. A venda guarda as **duas notas** (tabela própria: tipo, número, chave de acesso, status, XML, PDF), ligadas ao mesmo orçamento/venda; cancelar uma não mexe na outra.
4. Emissão por **provedor de API único** (NFC-e + NF-e + NFS-e nacional), chamado por Edge Function (chave do provedor só no servidor, como `consultar-os`).
   Motivos: volume baixo (~10 notas/mês), mudanças de regra (reforma tributária), nada de assinar XML nem contingência. Alternativa só para NFS-e: API direta do
   Emissor Nacional (gratuita, mas exige certificado A1 com mTLS e montar o XML); descartada porque NFC-e e NF-e ficariam sem solução.
5. **Etapa intermediária opcional**, antes do provedor: botão "Preparar NFS-e" na OS/venda, mostrando tomador, descrição e valor prontos para copiar no portal nacional,
   e registrando o número da nota emitida.
6. Guardar os XMLs antigos (5 anos pela lei): "Arquivos XML" do módulo de NFC-e entram no backup, mesmo depois da virada.

**O que falta (usuário e contador)**
- Achar o **certificado A1 (`.pfx`) e a senha**; renovar como A1 antes de 01/09/2027 se for A3 ou não exportável. Os provedores só aceitam A1.
- Quantas NFC-e, NF-e e NFS-e por mês (somando as do portal nacional).
- Contador: **código de serviço e alíquota de ISS** da instalação/manutenção de ar-condicionado em Niterói, e como tratar o **material cobrado junto com a mão de obra**
  (hoje vai em nota de produto, a mão de obra em NFS-e); regra de NFC-e x NF-e.
- Pesquisar provedores (preço, NFC-e do RJ, NFS-e nacional, aceitam o certificado existente) e escolher.
- Entender por que há rascunhos parados no portal da NFS-e (dado faltando? dúvida de enquadramento?) para o botão "Preparar NFS-e" resolver.
- Lançamento fiscal continua sendo o que decide a data da virada (ordem proposta, item 5).

### Emissão pelo sistema: Focus NFe (decidido em 2026-12-17)

**Decisões do usuário (2026-12-17):** provedor **Focus NFe**; **NFS-e primeiro** (IBS/CBS obrigatórios na NFS-e do Simples a partir de 01/01/2027),
NFC-e/NF-e depois (a obrigatoriedade de IBS/CBS nelas passou para 01/03/2027, Ato Conjunto RFB/CGIBS nº 7/2026: confirmar com o contador); o contador ainda
não respondeu a lista de 02/12, então as regras pendentes ficam **configuráveis** (Vendas > Configuração fiscal) e não fixas no código.

**Fase 1, NFS-e (escrita em 2026-12-17; falta aplicar e testar):**
- Migration `20261217100000_nfse_focus.sql` + verificação `supabase/verificacao/nfse_focus.sql` (passou no ensaio em memória, PGlite, no PC de casa;
  **falta o ensaio no banco real** com o psql do PC da empresa, ou colar direto: a verificação desfaz tudo).
  - `fiscal_config` (uma linha; nasce **desligada** e em **homologação**; só o admin altera), `fiscal_aliquotas_simples` (alíquota efetiva do mês; financeiro
    completo grava; sem a do mês da venda a NFS-e não sai), `fiscal_dps_numeracao` (por ambiente e série; série padrão 1, as do emissor web do governo são outras).
  - Catálogo: `service_code` passa a ser o **código de tributação nacional** (6 dígitos) e entram `nbs_code` e `operation_indicator`. A migration preenche os
    55 serviços domésticos já respondidos pelo contador (instalação 14.06.01/NBS 1.0106.32.00/020201; manutenção, limpeza, carga de gás, conserto, visita
    14.01.01/1.0106.32.00/050102). Ficam em branco (pergunta 5): andaime, elétrica, tubulação, dreno, placa, cortina de ar, central/splitão e sinal de serviço.
  - `nfse_previa` (prévia na tela) e `nfse_iniciar` usam a mesma montagem (`nfse_montar`); o resultado da prefeitura só entra por `nfse_registrar_resultado`
    (só service_role). Uma NFS-e por venda; serviços com códigos diferentes bloqueiam (perguntar ao contador se a nota pode ter mais de um serviço).
  - Competência = dia da venda; IBS/CBS (CST 000, cClassTrib 000001, consumidor final, indicador do item) a partir de `ibs_cbs_a_partir` (01/01/2027).
  - ISS não retido, tributação 1, opção 3 (ME/EPP), regime de apuração 1 (tudo pelo SN), regime especial 0: todos na Configuração fiscal.
- Edge Function `supabase/functions/notas-fiscais` (Verify JWT ligado): emitir, consultar e cancelar na Focus; município do tomador e do local do atendimento
  pelo CEP (ViaCEP); consulta algumas vezes depois de enviar. Segredos: `FOCUS_TOKEN_HOMOLOGACAO` e, depois, `FOCUS_TOKEN_PRODUCAO`.
- Tela: cartão "Serviços (NFS-e)" da venda (`NotasFiscaisVenda.tsx` + `EmissaoNfse.tsx`: **Emitir NFS-e** com prévia, **Atualizar situação**, **Tentar de novo**,
  cancelamento na prefeitura), **Vendas > Configuração fiscal** (`pages/ConfiguracaoFiscal.tsx`) e os três códigos no catálogo. Ajuda F1: `nfse-emitir`,
  `configuracao-fiscal`, `catalogo-dados-fiscais`, `venda-notas`.

**Roteiro para ligar (nesta ordem):**
1. Usuário: criar a conta na Focus NFe, cadastrar a empresa, subir o **certificado A1 (.pfx)** no painel da Focus e copiar o **token de homologação**.
   No painel (app-v2.focusnfe.com.br > Minhas empresas > editar > aba **Documentos Fiscais**): **habilitar "Ambiente da NFSe Nacional – Homologação"**
   (depois, "– Produção") e **deixar desligada a opção "NFSe"** (essa é a do padrão próprio da prefeitura). Niterói consta como **aderente** ao Ambiente
   Nacional na lista da Focus (conferido em 2026-12-19), então o endpoint certo é o `/v2/nfsen`, que é o que o sistema usa.
   Pedir à Focus, por escrito, a confirmação dos campos de IBS/CBS da NFS-e nacional para o Simples em 2027.
2. Colar a migration no SQL Editor e depois a verificação ("TUDO CERTO"). Só então publicar a tela (push na `main`).
3. Publicar a Edge Function `notas-fiscais` (Verify JWT ligado) e criar o segredo `FOCUS_TOKEN_HOMOLOGACAO`.
4. Vendas > Configuração fiscal: CNPJ, inscrição municipal **em branco** (a da BRV não está no Emissor Nacional: as notas reais saem com "-"), alíquota de 12/2026 (7,97%) e ligar a emissão em **homologação**.
5. Testar com vendas de teste: emitir, ver o PDF, emitir com erro (cliente sem CEP, serviço sem código), cancelar. Ajustar o que a prefeitura recusar.
6. Contador confirma os códigos e as regras; trocar para **produção** (segredo `FOCUS_TOKEN_PRODUCAO`) só depois disso, perto da virada.

**Conferido na documentação da Focus em 2026-12-19** (guia da reforma tributária, lista de campos da NFS-e nacional e guia do Ambiente Nacional): todos os
nomes de campo que o sistema envia existem com esse nome; na NFS-e nacional o emitente só informa CST e cClassTrib do IBS/CBS (não há campo de alíquota
nem de valor: o Ambiente Nacional calcula), como foi feito. Ajustes feitos na migration por causa disso (ainda não aplicada): inscrição municipal opcional
(a Focus avisa que em alguns municípios ela precisa ser omitida), percentual do Simples com 2 casas, nome do tomador até 150 caracteres e e-mail só até 80.
O guia da Focus diz que a emissão no Ambiente Nacional passa a ser obrigatória para ME/EPP do Simples a partir de novembro de 2026 (data sujeita a mudança).
Para a fase 2, o exemplo de NF-e do guia é de **regime normal** (com alíquotas de teste de CBS 0,9% e IBS 0,1%); para o Simples vai ser preciso a
documentação de campos da NF-e/NFC-e (campos.focusnfe.com.br/nfe/NotaFiscalXML.html) e a confirmação do contador.

**Conferido com duas NFS-e reais da BRV (16 e 17/12/2026, Emissor Nacional; PDFs em `docs/notafiscal1.pdf`/`2.pdf`, fora do git):**
- **Inscrição municipal: "-"** nas duas. A da BRV não está cadastrada no Emissor Nacional, então **deixar a inscrição municipal em branco** na
  Configuração fiscal (senão a nota é recusada).
- Opção do Simples ME/EPP, regime de apuração 1, ISS não retido, tributação 1 e percentual do Simples 7,97%: batem com a Configuração fiscal.
- Local da prestação = município do atendimento (São Gonçalo na nota da igreja) e ISS em Niterói: o sistema faz igual (local pelo CEP do endereço da venda).
- Informações complementares: "Garantia 3 meses" (preencher assim na Configuração fiscal).
- IBS/CBS em branco em dezembro de 2026 (facultativo em 2026). Em 2027 o sistema manda CST 000 / cClassTrib 000001.
- **Divergências que foram para o contador** (perguntas 25 a 28 em `docs/perguntas-contador.md`): NBS usado hoje é **1.2001.89.00** (o catálogo foi
  preenchido com 1.0106.32.00, pela parametrização); código municipal "001" (hoje o sistema não envia); série do emissor web 70000 (o sistema usa a 1);
  nota por parcela.

**Fase 2, NFC-e e NF-e (escrita em 2026-12-19 na branch `nfe-focus`, criada a partir da `nfse-focus`; falta aplicar e testar):**
- Migration `20261219110000_nfe_focus.sql` + verificação `supabase/verificacao/nfe_focus.sql` (ensaio no Postgres em memória com as 83 migrations: TUDO CERTO;
  sem ensaio no banco real, feito no PC de casa). Colar **depois** da `20261217100000_nfse_focus.sql`.
  - `fiscal_config` ganha: `nfe_ativa`, natureza da operação, CSOSN padrão (102), CST de PIS/COFINS (49), PIX na nota (20 estático / 17 dinâmico),
    informações adicionais, data do IBS/CBS nos produtos (01/03/2027) e as três alíquotas (CBS, IBS estadual, IBS municipal; sem elas a nota com IBS/CBS não sai).
  - `nfe_previa` (resumo e o que bloqueia), `nfe_iniciar` (marca `emitindo` e devolve o corpo para a Focus) e `nfe_registrar_resultado` (só a Edge Function).
  - Regras: produto sem NCM ou avulso bloqueia; NF-e exige CPF/CNPJ e endereço completo; cliente fora do RJ bloqueia (CFOP 6xxx/DIFAL não feitos);
    NFC-e de R$ 10.000 ou mais exige CPF/CNPJ; desconto geral e frete rateados pelos itens; pagamentos proporcionais à nota e o que falta pagar vai
    como "a receber" (forma 99); a Focus numera (série no painel dela); IE do cliente PJ vai quando está no cadastro ("isento" = indicador 2).
- Edge Function `notas-fiscais`: a mesma, com `tipo = 'produtos'` (NFC-e é síncrona; NF-e é assíncrona, a função consulta até 5 vezes e depois o
  "Atualizar situação" resolve). Consultar e cancelar servem às três notas.
- Tela: cartão Produtos com **Emitir NFC-e/NF-e**, resumo antes de emitir (`EmissaoNotas.tsx`, que substitui o `EmissaoNfse.tsx`), faixa **Emitir as duas
  notas** quando as duas emissões estão ligadas; Configuração fiscal com a seção de produtos e a lista de produtos sem NCM (132 de 716 em 2026-12-19).
  Ajuda F1: `nfce-nfe-emitir` (e `venda-notas`, `configuracao-fiscal`, `catalogo-dados-fiscais` atualizados).
- **Roteiro para ligar a fase 2** (depois da fase 1 funcionando em homologação):
  1. Painel da Focus, aba Documentos Fiscais: habilitar **NFC-e** e **NF-e** em homologação; cadastrar o **CSC de homologação** da SEFAZ-RJ (id e código;
     nunca no repositório) e escolher **séries diferentes das do SicWeb** (pergunta 31 ao contador).
  2. Colar a migration e a verificação (TUDO CERTO); merge da `nfe-focus` na `main`, push e republicar a Edge Function `notas-fiscais`.
  3. Configuração fiscal: conferir natureza, CSOSN, CST 49 e PIX; ligar "Emitir NFC-e e NF-e" em homologação; preencher o NCM que falta no catálogo.
  4. Testar: NFC-e no balcão (dinheiro, PIX, cartão, parte a receber), NF-e para empresa com IE, erro (produto sem NCM), cancelamento dentro do prazo
     (NFC-e 30 min, NF-e 24 h) e "Emitir as duas notas" numa venda com produto e serviço.
  5. Produção só depois das respostas 29 a 34 do contador (`docs/perguntas-contador.md`) e do CSC de produção.
- **Primeiro teste em homologação (2026-12-19, VND-30004, consumidor sem CPF):** NFC-e nº 1 série 10 **autorizada** (PDF e XML ok) e
  **cancelada** com sucesso. A NFS-e foi recusada duas vezes: (1) "Expected is one of (toma, indDest)": no leiaute novo (NT 009) o `indDest` é
  obrigatório em toda DPS, não só com IBS/CBS; (2) com a data do IBS/CBS antecipada para 01/12/2026 só para o teste, "E0932: É obrigatório o grupo
  de informações relativo ao imóvel ... quando o código indicador da operação for relacionado à imóvel" (instalação = 020201). Correção na migration
  `20261219120000_nfse_imovel.sql` + verificação `supabase/verificacao/nfse_imovel.sql`: `indicador_destinatario` = 0 sempre e, com IBS/CBS e
  indicador 02xxxx, o endereço da venda nos campos `cep_imovel`, `logradouro_imovel`, `numero_imovel`, `complemento_imovel` e `bairro_imovel`
  (nomes da página de campos de produção da Focus; a de homologação usa outros nomes, a conferir no teste). Instalação sem endereço com CEP, rua e
  bairro fica bloqueada na prévia. **Depois dos testes, voltar "IBS/CBS a partir de" para 01/01/2027.**
  Segundo teste (VND-30005, cliente com CPF e endereço): NFC-e nº 2 autorizada; NFS-e de novo E0932, porque a Focus em homologação ignora os
  nomes `*_imovel`. A página de campos de **homologação** (NT 009) usa `codigo_municipio_imovel` na raiz e a coleção `unidades_imobiliarias`
  (`inscricao_imobiliaria`, `codigo_cib`, `cep`, `logradouro`, `numero`, `complemento`, `bairro`). Migration `20261219130000_nfse_imovel_homologacao.sql`
  manda os dois formatos; a Edge Function troca o município do imóvel pelo do CEP (republicar).
  **Resultado (2026-12-19, 22:40): NFS-e nº 1 AUTORIZADA em homologação** (VND-30005, instalação com CPF e endereço, IBS/CBS CST 000 /
  cClassTrib 000001, indicador 020201 com o imóvel), junto com a NFC-e nº 2. Falta testar: cancelar a NFS-e, NFS-e de manutenção (050102),
  NF-e para empresa com IE e a NFS-e com competência de dezembro sem IBS/CBS (data de volta para 01/01/2027).
- **Mais testes (2026-12-19, 23:00):** NFS-e nº 1 **cancelada**. VND-30006 (consumidor final, sem cadastro): **NFS-e nº 2 autorizada sem tomador**
  ("Tomador não identificado"; o leiaute nacional permite, o grupo do tomador é opcional). Pergunta 35 ao contador: pode, ou toda NFS-e deve ter CPF/CNPJ?
  **NF-e nº 1, série 10, autorizada** (23:07): empresa com CNPJ de São Gonçalo **sem IE** (não contribuinte), 2 tubos de cobre, CSOSN 102, CFOP 5102,
  "Venda de mercadoria"; o DANFE já traz o quadro "Total do IBS/CBS/IS" zerado (produtos só com IBS/CBS a partir de 01/03/2027). **NF-e nº 2 autorizada** (23:13): empresa **com IE**
  (contribuinte, IE 85791982 no DANFE), CFOP 5102, R$ 549,70. NF-e testada nos dois casos.
  **NFS-e nº 4 autorizada** (23:15, manutenção 050102, cliente cadastrado com CPF): tomador completo (documento, endereço, telefone, e-mail),
  NBS 1.0106.32.00, 14.01.01; o Sistema Nacional calculou CBS 11,20% e IBS 0,05% + 0,05% (o sistema só manda CST/cClassTrib; pergunta 36 ao contador).
  **"IBS/CBS a partir de" de volta em 01/01/2027** e **NFS-e nº 5 autorizada** (23:20, competência 19/12/2026, R$ 420,00, com tomador): quadro do IBS/CBS
  vazio, como deve ser em 2026. O pedido levou o percentual do Simples (7,97%), mas o DANFSe imprime "Totais aproximados dos tributos: Federais: -"
  (texto montado pelo Sistema Nacional; conferir no XML se o `pTotTribSN` foi aceito, se o contador cobrar). **Testes de homologação concluídos.**
- **Logo das notas** (2026-12-19): fica no cadastro da empresa no painel da Focus (o sistema não manda imagem). A NFC-e a mostra no tamanho do
  arquivo; a original (242 x 250 px) ficava enorme no cupom. Trocada pelo usuário por `assets/brv/logo-notas-130.png` (126 x 130 px), aprovada
  (há também a de 100 px). Ao trocar de ambiente ou empresa na Focus, enviar a mesma.
- **Documentação offline da Focus** (2026-12-19, trazida pelo usuário): `docs/focusnfe-api-docs/` (README com índice; 202 páginas em
  `docs/`; o arquivo único `FOCUSNFE_API_COMPLETO.md` do pacote ficou de fora por repetir tudo). Consultar antes de mexer na integração.
  O que ela confirmou ou acrescentou:
  - Limite de **100 requisições por minuto por token** (HTTP 429); a consulta da Edge Function (até 5 vezes, a cada 2 s) cabe folgada no nosso volume.
    Webhook continua para depois.
  - **Simples Nacional obrigado ao Ambiente Nacional da NFS-e a partir de 01/11/2026**, em qualquer município (`/v2/nfsen`, como já fazemos).
  - NFS-e nacional: `codigo_verificacao` é a chave de 50 dígitos (é o que aparece na tela); cancelamento síncrono por DELETE com `justificativa`.
  - NFC-e/NF-e com IBS/CBS (CST 000 / cClassTrib 000001): campos `ibs_cbs_base_calculo`, `ibs_uf_aliquota`/`_valor`, `ibs_mun_aliquota`/`_valor`,
    `cbs_aliquota`/`_valor` (os que mandamos); `ibs_valor_total` a Focus calcula sozinha.
  - **Pendente:** a NFC-e lista como obrigatórios no item `quantidade_tributavel`, `valor_unitario_tributavel` e `unidade_tributavel`. Não mandamos
    (a Focus copia da unidade comercial: as NFC-e nº 1 e 2 saíram autorizadas). Mandar explicitamente se alguma nota for recusada por isso.
- Fica para depois: carta de correção da NF-e, venda para outro estado, devolução, webhook da Focus no lugar da consulta e baixa de estoque.
- **XMLs do mês para o contador (2026-12-20, pedido do usuário; função `notas-fiscais` republicada e ZIP testado e aprovado pelo usuário com as notas de teste de dezembro):** tela **Financeiro > Notas fiscais** (`/financeiro/notas-fiscais`,
  `pages/FinanceiroNotasFiscais.tsx`, `services/notasContador.ts`; só financeiro completo; ajuda `notas-fiscais-contador`). Lista as notas de venda
  emitidas ou canceladas no mês (horário de Brasília) e, opcionalmente, as notas de compra emitidas no mês; **Baixar XMLs do mês (ZIP)** chama a ação
  `pacote_contador` da Edge Function `notas-fiscais` (confere `nivel_financeiro() = 'completo'`; baixa só de endereços da Focus; nada é gravado),
  que devolve o texto dos XMLs: o da nota (`xml_url`), o do cancelamento (consulta na Focus, `caminho_xml_cancelamento`) e o das compras recebidas
  pela Focus (`/v2/nfes_recebidas/<chave>.xml`, token de produção). O ZIP é montado no navegador (`fflate`): pasta por tipo, notas de teste numa pasta
  "TESTE sem valor fiscal" (só com a opção marcada) e as planilhas `resumo-notas-de-venda.csv`/`resumo-notas-de-compra.csv` com a coluna "XML no
  pacote". Nota registrada à mão e compra importada de arquivo não têm XML no sistema (só na planilha). O backup mensal do painel da Focus cobre
  NF-e/NFC-e, mas não NFS-e. **Nota cancelada e emitida de novo na mesma venda:** a linha de `sale_documents` é reaproveitada
  (`nfe_iniciar`/`nfse_iniciar` limpam número e links); desde a migration `20261220130000_notas_canceladas_historico.sql` (+ verificação
  `supabase/verificacao/notas_canceladas_historico.sql`, ensaio local e no banco real TUDO CERTO; aplicada em 2026-12-20) o gatilho `sale_documents_guarda_cancelada` copia a nota
  cancelada (com número) para `sale_documents_canceladas` antes de ela mudar de situação; a tela e o pacote leem as duas tabelas (sem a tabela,
  seguem só com as atuais). Notas sobrescritas antes da migration não voltam.

## Data prevista da virada (2026-11-25)

**Onde paramos e o que falta:** ver o lembrete "continuar Vendas e Financeiro" no `CLAUDE.md` (é a lista que vale; a "Retomada" de 2026-11-24,
abaixo, ficou como registro).

**01/01/2027**, decidida pelo usuário em 2026-12-19 (antes: 10/01/2027, definida em 2026-11-27, e 05/12/2026). Backup do SICNET e importação **no fim do dia
31/12/2026**; vendas e caixa no Control a partir de 01/01/2027 (migration `20261219100000_virada_01_01_2027.sql`).

### Calendário até a virada (refeito em 2026-12-19 para a virada de 01/01/2027; o de 2026-11-27 ficou abaixo, como registro)

| Quando | O que fazer |
|---|---|
| 19 a 23/12 | **Usuário:** contratar a Focus (30 dias de teste), cadastrar a empresa, subir o certificado A1, habilitar "Ambiente da NFSe Nacional – Homologação" e copiar o token de homologação; colar as migrations `20261217100000_nfse_focus.sql` (branch `nfse-focus`) e `20261219100000_virada_01_01_2027.sql` com as verificações. **Claude:** merge da NFS-e, publicar a Edge Function e o segredo; fase 2 (NFC-e/NF-e). **Contador:** perguntas 25 a 28 (NBS principalmente). |
| 23 a 30/12 | Testes em **homologação** (NFS-e e, com a fase 2 pronta, NFC-e/NF-e: precisa do CSC de homologação da SEFAZ-RJ no painel da Focus). Equipe testa venda, caixa e movimentos. **Ensaio da importação** no PC da empresa (backup do SICNET do dia, simular os 4 importadores e conferir totais). |
| 30/12 | O Claude lista os dados de teste do Control (vendas, caixa, movimentos, orçamentos); **apagar só com a aprovação do usuário**. |
| 31/12, fim do dia (PC da empresa) | **Virada:** parar o SicWeb, gerar o `.bak`, "Fazer backup agora" no Control, restaurar o `.bak` (`WITH REPLACE`), simular e gravar `importar-clientes`, `importar-vendas`, `importar-produtos --atualizar-precos` e `importar-orcamentos`, conferir totais. |
| Primeiro dia de loja aberta em 2027 | Saldo inicial de cada banco (Cadastros do financeiro) e abertura do Caixa com o valor contado (motivo "saldo da virada"). Vendas só no Control. |
| Janeiro | NFS-e em **produção** pela Focus quando o contador confirmar o NBS (até lá, Emissor Nacional à mão e "Registrar nota" na venda). NFC-e/NF-e em produção quando testadas (até lá, SicWeb só para emitir). O teste da Focus acaba ~30 dias depois da contratação: escolher o plano antes. |

#### Calendário anterior (combinado em 2026-11-27, para a virada de 10/01)

Durante os testes, **vendas e caixa reais continuam só no SicWeb**. Cada problema encontrado: anotar com o número do orçamento ou da venda.

| Quando | O que fazer |
|---|---|
| Até 15/12 | **Contador:** concluir as perguntas (substituição tributária, IBS/CBS nas notas de produto, NFC-e para empresa). (A BRV **não** optou pelo regime regular de IBS/CBS, informado em 27/11: sem prazo de cancelamento em 20/12.) **SicWeb:** quando e como habilitar IBS/CBS. **BRV:** taxas da Rede e da InfinitePay, prazo da InfinitePay, validade do certificado, desativar o item de cortina de ar repetido. **Equipe:** testar orçamento, aprovação, OS, venda com cada forma de pagamento, cancelamento, caixa e movimentos. |
| 15 a 20/12 | **Ensaio da virada** (PC da empresa): backup novo do SicWeb, simular, importar e conferir totais. |
| 21 a 31/12 | Corrigir o que os testes mostrarem e treinar a equipe. |
| 01 a 09/01 | Conferir se as notas saem certas no SicWeb e no Emissor Nacional com as regras de 2027. Limpar os dados de teste (o Claude lista tudo antes; **apagar só com a aprovação do usuário**: mesmo canceladas, vendas e lançamentos de teste ficam no histórico e no extrato). |
| 10/01 | **Virada:** backup final, importação, saldos dos bancos e abertura do caixa. |
**Depende da resposta do contador** (docs/perguntas-contador.md). Enquanto o Control não emitir nota, o SicWeb continua só para isso.
No dia: roteiro do item "Virada" acima; o saldo da gaveta entra pela primeira abertura do Caixa e o saldo dos bancos pelo
saldo inicial de cada conta (Cadastros do financeiro). Antes, cancelar as vendas de teste.

## Retomada (2026-11-24, fim do dia no PC da empresa; continuar de casa)

**Onde paramos.** Plano de virada e de notas fiscais escritos (seções acima). Orçamentos do SicWeb medidos: 1.702 desde 2023 (293/393/496/520 por ano; ticket médio ~R$ 1.550 em 2026);
tabelas `TABEST4` (cabeçalho: cliente, contato, vendedor, total, `obs`) e `TABEST5` (itens: produto, quantidade, valor unitário, total), **sem status, sem validade e sem ligação com a venda**
(o botão "Vender" só converte). Mão de obra aparece como produto comum com nome "M.O Instal Ar Cond split N btus" (12k: 503 vezes; 9k: 403; 18k: 203; 24k: 80; 30k: 48...), "Desinstalação" e
afins: o prefixo "M.O" é a heurística para marcar Serviço no catálogo. Observações padrão se repetem (ver o briefing). **Nada de código novo ainda**: só documentos.

**Briefing pronto para o Gemini:** `docs/gemini/vendas-financeiro-briefing.md` (Catálogo, Orçamentos, Vendas e Financeiro, com camada de dados de demonstração, em **duas rodadas**:
1 = catálogo, orçamentos e vendas; 2 = financeiro). Ele devolve `docs/gemini/vendas-financeiro-r1.md` e `-r2.md` para o Claude auditar, igual PMOC e Placas.

**Roteiro de continuação (de casa ou da empresa):**
1. `git pull`. Passar o briefing ao Gemini (rodada 1). Ele não faz commit; quando entregar, o Claude audita (`typecheck`, `lint`, `build`, ler o resumo) e commita.
2. Claude, depois da auditoria da rodada 1: migrations novas (**nunca** editar as antigas; avisar que precisam ser coladas no SQL Editor): `catalog_items`, `quotes` (+ itens, eventos, textos padrão,
   `public_token`), `sales` (+ itens, pagamentos), `sale_documents` (notas) e funções públicas `orcamento_ver`/`orcamento_aprovar` (como `placa_orcamento_*`); `services/vendas.ts`; trocar o corpo do
   `components/vendas/fonteDeDados.ts` (`FONTE_DADOS_DEMO = false`); verificação com `ROLLBACK` em `supabase/verificacao/`; ajuda F1 (**regra fixa**: tópicos em `src/ajuda/topicos.ts`); ligar o menu (`MOSTRAR_MENU_VENDAS`).
3. **Importar o catálogo (`TABEST1`, 829 itens)**: precisa do SQL Server com o SICNET restaurado (**só o PC da empresa**) ou do `scripts/sicweb/dados/produtos.csv` (gitignored; copiar por pen drive/Drive).
   Fazer simulação primeiro, como `importar-clientes.mjs`; marcar serviço pelo prefixo "M.O"; deixar o dado fiscal (NCM/CFOP/CSOSN) para o contador revisar.
4. Rodada 2 do Gemini (financeiro) e, depois, a Etapa A do plano (migration financeira, nível de acesso no perfil e aba Usuários) como já descrita acima; Etapa B (recebimento na OS e no app do técnico) só depois.
5. **Fiscal por último** (decide a data da virada). Provedor ainda **não escolhido**: Focus NFe é a primeira opção (teste em homologação com o `.pfx` da BRV). Ver a seção "Notas fiscais".
6. Histórico de orçamentos do SicWeb: **decidido em 2026-11-24: manter só o último ano** (orçamentos com data a partir de 2025-11-24; o resto não é importado). Importar só para consulta (como `sicweb_vendas`, tabelas `sicweb_orcamentos`/`sicweb_orcamento_itens`, só admin lê), numa aba "Orçamentos" do cliente; não misturar com os orçamentos novos. Script no molde de `importar-vendas.mjs` (simula por padrão, `--gravar`, upsert por `controle`; liga ao cliente por `customer_sicweb_codes` via `TABEST4.lkcliente` -> `TABCLI.controle`; sem cliente vai para "Consumidor final"). Se o orçamento antigo ainda for útil depois, a data de corte fica numa constante do script.

**Decisões já tomadas nesta conversa:** venda/orçamento sem cliente = "Consumidor final" (o "Cliente Balcão" fica inativo); orçamento por **link de aprovação pelo WhatsApp** (sem e-mail, sem PDF anexo; mesmo
modelo das Placas); uma venda separa sozinha produtos (NFC-e/NF-e) e serviços (NFS-e nacional); histórico antigo fica em `sicweb_*` e não entra nas listas novas.

**Pendências do usuário:** achar o `.pfx` do certificado A1 e a senha (validade 01/09/2027); quantas notas por mês de cada tipo; perguntas ao contador (código de serviço e ISS da instalação/manutenção
de ar-condicionado em Niterói, material cobrado junto com a mão de obra, regra NFC-e x NF-e); escolher o provedor; as pendências da seção "Pendências para retomar" (InfinitePay, taxas, maquininhas, logins da Jéssica e do Pedro).
Em outro PC (casa): `.env` e `scripts/sicweb/dados/` **não vêm no `git pull`** (ver CLAUDE.md, "Trabalhar com o SicWeb em outro PC").
