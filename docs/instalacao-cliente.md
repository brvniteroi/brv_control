# Vender o BRV Control para outra empresa: instalação separada (plano de 2026-12-03)

## Decisões do usuário (2026-12-03)
- **Muda a decisão de 2026-11-17** ("o BRV Control fica só para a BRV"; ver `docs/multiempresa.md`): há um cliente interessado no **FSM** e
  ele será atendido pelo **próprio BRV Control**.
- **Arquitetura: instalação separada.** Mesmo código e mesmo repositório; o cliente tem **banco Supabase próprio** e **endereço próprio**.
  A BRV não é tocada. Módulos e marca viram **configuração da instalação**. (Multiempresa num banco só fica para quando houver vários clientes.)
- **O cliente leva só o núcleo + o APK** (resposta de 2026-12-03): clientes, equipamentos, OS, linha do tempo (e calendário), app de campo,
  mapa, equipe e relatórios. **Fora:** Vendas, Financeiro, Placas, Oficina, PMOC, Portal do cliente, códigos de erro com IA, Estoque,
  relatório "Garantia BRV" e painel do backup.
- **Nome do produto: "Split Control"** (id da instalação: `split`).
- **Ramo do cliente:** ar-condicionado/refrigeração, como a BRV (tipos de serviço, formulários e textos servem quase como estão).
- **Dados:** o cliente **começa do zero** (sem importação).
- ~~Em estudo pelo usuário (custos): endereço/domínio (pergunta 3) e quem paga o Supabase (pergunta 4).~~ **Decidido em 2026-12-10:**
  - **Domínio `control.emp.br`** (o usuário vai registrar; `.emp.br` no registro.br exige CNPJ). Proposta do Claude: o sistema do cliente num
    subdomínio (`<cliente>.control.emp.br`) e o `www` para o site do produto, para os próximos clientes caberem no mesmo domínio.
  - **Hospedagem na Hostinger** (não na HostGator da BRV): app, `upload.php` e fotos do cliente ficam lá.
  - **Supabase pago (Pro)**. A organização (nova, só do Split, ou a da BRV) está em aberto.

## Por que instalação separada (e o que ela custa)
- Rápido e sem risco para a BRV: o banco da BRV não ganha `empresa_id` nem regras novas de acesso.
- **O mesmo schema nos dois bancos:** o banco do cliente recebe **todas** as migrations, na mesma ordem (as tabelas de vendas/financeiro/placas ficam
  vazias e escondidas). Assim **toda migration nova serve aos dois** e não há duas versões do sistema.
- Custo: **cada migration nova é colada nos dois bancos** e cada Edge Function é publicada nos dois. Com 1 a 3 clientes é aceitável; acima disso,
  migrar para multiempresa.

## Fases

### 1. Instalação configurável (no código da BRV, sem mudar nada para a BRV)
- `src/config/instalacao.ts`: escolhida por `VITE_INSTALACAO` (padrão `brv`). Guarda:
  - **empresa:** nome do sistema, nome curto, razão social, CNPJ, e-mail, telefone/WhatsApp, endereço, logo, cidade padrão e coordenadas
    (clima, mapa, ponto de saída da roteirização);
  - **módulos:** vendas, financeiro, placas, oficina, pmoc, portal, backup (painel do backup no PC da empresa), relatórios ligados a eles.
- Trocar o que está fixo como BRV no núcleo (~30 arquivos: menu, login, cabeçalho, app de campo, avaliação, PMOC, portal, páginas públicas,
  `EMPRESA_BRV`, "Niterói" no cadastro de endereço, no mapa e no clima) pela empresa da instalação.
- Menu, rotas e Dashboard obedecem aos módulos (rota de módulo desligado não abre).
- Ajuda F1: tópicos de módulo desligado somem; "BRV" nos textos vira o nome da empresa.
- Itens só da BRV saem da instalação do cliente: relatório "Garantia BRV", Relatório de vendas/produtos, histórico do SicWeb, painel do backup.
- Edge Functions: a lista de origens (CORS) passa a vir de segredo, não fixa em `control.brvniteroi.com.br`.

**Estado da fase 1 (2026-12-03): feita.** Builds conferidas: `npm run build` (BRV, sem mudança) e `VITE_INSTALACAO=split` (título, ícone,
manifesto e marca "Split Control"; typecheck e lint ok).
- `src/config/instalacoes.ts` (dados puros, também lido pelo `vite.config.ts`): `INSTALACOES.brv` (tudo ligado) e `INSTALACOES.split`
  (só o núcleo). Id desconhecido em `VITE_INSTALACAO` para o build. **Dados da empresa do cliente ainda em branco** (razão social, CNPJ,
  e-mail, telefone, endereço, cidade e coordenadas: hoje Niterói provisório).
- `src/config/instalacao.ts`: `INSTALACAO`, `EMPRESA`, `EH_BRV`, `temModulo()`, `rotaDisponivel()` (prefixos de rota por módulo) e
  `textoDaInstalacao()` (troca "BRV Control"/"BRV Niterói"/"BRV"/"Niterói" nos textos da ajuda).
- Obedecem aos módulos: rotas (`SoModulosLigados` em `App.tsx` manda para `/`), menu (`Sidebar.tsx`), Dashboard (PMOC, backup,
  orçamentos aprovados), cadastro do cliente (abas Vendas/Orçamentos, Portal, itens na oficina), OS (Na oficina), app de campo (botão
  "Erros", cartão "Levar para a loja", checklist PMOC), `podeVender`, `temAcessoPlacas`, nível financeiro e a ajuda F1 (tópicos de módulo
  desligado somem; `MODULO_DO_TOPICO` em `topicos.ts` para tópico de módulo fora da seção dele; "Endereço antigo no Field" só na BRV).
- Marca/local da instalação: login, carregando, menu, cabeçalho e GPS do app de campo, página de avaliação, mensagem de avaliação pelo
  WhatsApp, formulário impresso, manual `/ajuda`, clima (Linha do Tempo), centro do Mapa, cidade/UF padrão do endereço e ponto de saída da
  roteirização. Título, ícone e manifesto pelo plugin `marcaDaInstalacao` do `vite.config.ts`.
- **Logotipo definitivo (2026-12-15):** original em `assets/split/logo-origem.jpg` (fundo azul, com o nome); o emblema recortado vira `public/split/logo.png`, `icone-192/512.png`, `favicon.png` e `assets/split/icon-only.png` (1024, para o ícone do APK do Split, fase 4). Não há versão com fundo transparente.
- Edge Functions `gerenciar-usuario`, `roteiro-tempos` e `apoio-tecnico`: segredo opcional `ORIGENS_PERMITIDAS` (vírgula); sem ele, os
  endereços da BRV (a BRV não precisa republicar nada).
- **Ficaram com "BRV" só telas de módulos desligados no Split** (placas, oficina, PMOC, vendas, páginas públicas deles, `EMPRESA_BRV`).
  Se um desses módulos for vendido depois, trocar `EMPRESA_BRV` por `EMPRESA` nele antes.
- Textos de tópicos do núcleo da ajuda ainda citam de passagem coisas de módulos (ex.: o tópico "Relatórios" lista "Garantia BRV"):
  revisar na fase 5.

**Configurações > Dados da empresa (2026-12-03, pedido do usuário):** o próprio cliente preenche nome fantasia, razão social, CNPJ, inscrições,
telefone, WhatsApp, e-mail, site, endereço (CEP preenche o resto; o endereço é localizado no mapa ao salvar), **logo** (enviada pelo `upload.php`,
reduzida a 512 px mantendo a transparência) e **chave PIX** (tipo, chave conferida e titular). Só admin; módulo `dadosEmpresa` (ligado no Split,
**desligado na BRV**, cujos documentos de PMOC/placas/orçamentos ainda usam `EMPRESA_BRV` fixo).
- Banco: migration `20261203120000_dados_empresa.sql` (tabela `empresa_dados` de uma linha; `empresa_publica()` para anon, sem PIX) + verificação
  `supabase/verificacao/dados_empresa.sql`. **Aplicada e verificada no banco da BRV em 2026-12-03** (o schema é o mesmo nos dois); falta no do cliente.
- App: `services/empresa.ts` guarda os dados no aparelho e os aplica em `EMPRESA` antes da primeira tela (`config/empresaInicial.ts`, primeiro
  import do `main.tsx`); campo vazio = dado fixo da instalação; `useVersaoEmpresa()` redesenha login, menu, app de campo e avaliação quando chegam do banco.
- Tela `pages/Configuracoes.tsx` (`/configuracoes`, menu "Configurações"); ajuda F1 `dados-empresa` (seção "Configurações").
- A chave PIX ainda não aparece em nenhuma tela além das Configurações (fica pronta para recibo/cobrança no futuro).

### 2. Banco do cliente
- Projeto Supabase novo, numa organização própria do cliente (**plano Pro recomendado, ~US$ 25/mês**: backup diário e sem pausa; entra no preço).
- Aplicar as migrations em ordem e **revisar as que gravam dados da BRV** (formulários do Field, cargos, tipos de serviço, textos de orçamento,
  modelos PMOC, data da virada do SicWeb, renomeações do catálogo): o que for da BRV não vai, ou vai como padrão editável.
- Primeiro administrador, Realtime, `push_config`, Edge Functions (`gerenciar-usuario`, `notificar-tecnico`, `roteiro-tempos`; `apoio-tecnico`
  só se os códigos de erro entrarem) e segredos.
- Avaliação por e-mail: remetente do cliente (domínio dele, SPF/DKIM) ou desligada no início.
- Verificação SQL de ponta a ponta no banco novo.

**Revisão das migrations (2026-12-10): feita, e o banco do cliente já tem montador e ensaio.**
- As 80 migrations rodam **sem mudança nenhuma** (schema igual ao da BRV). Os dados da BRV que elas gravam são desfeitos depois, por
  `scripts/instalacao/pos-instalacao.sql`. Tudo vai num arquivo só, numa transação: se algo falhar, nada fica gravado.
- O que as migrations gravam e o que acontece no cliente:

  | Migration | Grava | No cliente |
  |---|---|---|
  | `formularios` | 3 formulários do Field (Orçamento de instalação, Carga de gás, Instalação de split) | **ficam** (ramo igual; editáveis) |
  | `funcionarios_cargos` | Mecânico de Refrigeração, Auxiliar, Supervisor, Administrativo | **ficam** |
  | `oficina_base` | cargos Ajudante/Mecânico de Oficina e o tipo "Oficina (balcão)" | saem |
  | `pmoc_execucao_qr` | tipo de serviço "PMOC" | sai |
  | `pmoc_base` | 4 modelos de tarefas do PMOC | ficam, sem "BRV Niterói" na descrição |
  | `catalogo_orcamentos` | 4 observações de orçamento da BRV | saem |
  | `vendas_financeiro_base` | contas Caixa BRV/Itaú/Caixa/Nubank, maquininhas Rede/InfinitePay, 7 categorias | contas e maquininhas saem; categorias ficam (genéricas) |
  | `vendedores_modelos` | modelo "Instalação split 9.000" (vazio no cliente) e vendedores pelo nome (nenhum no cliente) | modelo sai |
  | `notificacoes_push` | `push_config` com o endereço do projeto da BRV | trocado pelo do projeto do cliente |
  | `avaliacao_por_email` | `avaliacao_config` com o endereço da BRV | trocado pelo do cliente, **desligada** |
  | `acesso_financeiro_placas` | marca o login do Braulio | não acha ninguém (nada a fazer) |
  | demais `UPDATE`/`DELETE` (status, OS 17565, horários) | acertos de dados antigos | tabelas vazias: não fazem nada |
- Tipos de serviço: na BRV vieram do Field, não de migration. O cliente ganha 7 iniciais (Instalação de Split, Manutenção Preventiva,
  Manutenção Corretiva, Higienização, Visita Técnica, Carga de Gás, Desinstalação): **conferir a lista com o cliente** antes de rodar.
- A numeração das OS começa em **1** (se o cliente quiser outro número inicial, ajustar a sequência depois).
- Ficam com "Niterói" só valores de reserva: a cidade padrão do endereço no banco (`customer_addresses.city` e `salvar_cliente`, usada
  só se a tela mandar a cidade em branco, e a tela já preenche com a da instalação), `pmoc_plans.elaborated_by` e mensagens de módulos
  desligados. Não atrapalham; se um dia incomodar, nova migration lendo `empresa_dados` (vale para os dois bancos).
- A pós-instalação confere no fim: nenhum dado com BRV/Niterói, `push_config` com o projeto certo, avaliação desligada, banco vazio,
  gatilho de login novo, Realtime das telas do núcleo, **nenhuma permissão para anon** e RLS em todas as tabelas.

**Ensaio local (sem internet nem psql, serve no PC de casa):** `scripts/instalacao/ensaiar-local.mjs` roda o arquivo montado num Postgres
em memória (PGlite, dependência de desenvolvimento) imitando o que o Supabase traz pronto. **Ensaiado em 2026-12-10: passou** (85 tabelas,
205 funções, todas as conferências e o primeiro administrador).

**Roteiro do banco do cliente (quando o projeto Pro existir):**
1. Projeto novo no Supabase, região São Paulo. Anotar o *Reference ID*, a senha do banco e a URL do *Session pooler*.
2. Montar o ensaio: `node scripts/instalacao/montar-banco-cliente.mjs --ref <ref> --url https://<endereço do app> --ensaio`
   e ensaiar local: `node scripts/instalacao/ensaiar-local.mjs scripts/instalacao/saida/banco-<ref>-ensaio.sql scripts/instalacao/primeiro-admin.sql`.
3. No PC da empresa (tem psql): rodar o arquivo de ensaio **no projeto do cliente**
   (`/c/PostgreSQL17/bin/psql "<url do cliente>" -v ON_ERROR_STOP=1 -f <arquivo>`); deve terminar com "TUDO CERTO" e nada gravado.
   O arquivo recusa rodar num banco que já tem as tabelas (o da BRV).
4. Montar sem `--ensaio` e rodar de verdade. (Pelo SQL Editor também dá, mas o arquivo tem ~700 KB: o psql é mais seguro.)
5. Conferir que o schema ficou igual ao da BRV: `pg_dump --schema-only --no-owner -n public` dos dois e comparar
   (`git diff --no-index brv.sql cliente.sql`); só podem aparecer diferenças de dados, nunca de tabela, função, política ou permissão.
6. Authentication > Users > Add user do administrador do cliente e colar `scripts/instalacao/primeiro-admin.sql` (trocando e-mail e nome).
   Desligar o cadastro aberto (Authentication > Sign In / Providers > "Allow new users to sign up").
7. Chaves VAPID: `node --env-file=.env.split scripts/configurar-push.mjs` (o `.env.split` tem a URL e a service_role do projeto do cliente; fica fora do git).
8. Edge Functions no projeto do cliente: `gerenciar-usuario` (Verify JWT ligado), `notificar-tecnico` (Verify JWT desligado) e `roteiro-tempos` (Verify JWT ligado).
   Segredos: `ORIGENS_PERMITIDAS` (endereço do app do cliente), `FIREBASE_SERVICE_ACCOUNT` (Firebase do Split, fase 4) e `ORS_KEY`
   (chave própria do OpenRouteService, opcional).

### 3. Hospedagem e deploy
- Endereço do cliente (domínio ou subdomínio dele, ou um subdomínio do produto).
- Fotos: `upload.php` numa hospedagem com pasta própria do cliente (nunca a pasta da BRV).
- GitHub Actions: o deploy compila uma vez por instalação, cada uma com os seus secrets (`VITE_INSTALACAO`, URL/chave do Supabase, FTP).
- Chaves de mapa: Google Maps (referenciador do domínio do cliente) e OpenRouteService.

### 4. App Android (entra: decisão de 2026-12-03)
- App próprio "Split Control": nome, ícone (PNG), `appId` próprio (ex.: `br.com.splitcontrol.app`), `server.url` no endereço do cliente,
  projeto Firebase próprio (push) e chave de assinatura própria (guardar cópia como a da BRV); workflow do APK por instalação.

### 5. Implantação e operação
- Cadastro inicial (tipos de serviço, funcionários, logins), treinamento, ajuda F1 sem BRV.
- Rotina: toda migration nova aplicada **na BRV e no cliente** (o CLAUDE.md passa a registrar o estado de cada banco).
- Contrato, LGPD (a BRV vira operadora dos dados do cliente), suporte e cobrança.

## Perguntas em aberto
1. ~~Módulos~~ **Respondido em 2026-12-03:** só o núcleo + APK.
2. ~~Nome e marca~~ **Respondido em 2026-12-03:** "Split Control". Falta o logotipo definitivo e os dados da empresa do cliente.
3. ~~Endereço~~ **Respondido em 2026-12-10:** domínio `control.emp.br`, hospedado na Hostinger. Falta: subdomínio do cliente ou o `www`.
4. ~~Supabase~~ **Respondido em 2026-12-10:** plano pago (Pro). Falta: organização nova só do Split (~US$ 25/mês) ou a da BRV passar a Pro
   (~US$ 25 + ~US$ 10 por projeto a mais, e a BRV ganha backup diário; o Equipamentos teria de ser apagado antes, senão também é cobrado).
   Região: São Paulo (`sa-east-1`).
7. **Hostinger:** conferir no plano contratado PHP, `.htaccess`, FTP (de preferência FTPS, como no deploy da BRV) e conta de e-mail
   (remetente da avaliação por e-mail, se for ligada).
5. **Tamanho:** quantos técnicos e usuários de escritório? (Preço, limites e se o APK compensa.)
6. **Preço e contrato:** referência do Field Control: R$ 5.850/ano (~R$ 487/mês) para um FSM completo.
