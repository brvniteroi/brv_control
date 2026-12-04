# Vender o BRV Control para outra empresa: instalação separada (plano de 2026-12-03)

## Decisões do usuário (2026-12-03)
- **Muda a decisão de 2026-11-17** ("o BRV Control fica só para a BRV"; ver `docs/multiempresa.md`): há um cliente interessado no **FSM** e
  ele será atendido pelo **próprio BRV Control**.
- **Arquitetura: instalação separada.** Mesmo código e mesmo repositório; o cliente tem **banco Supabase próprio** e **endereço próprio**.
  A BRV não é tocada. Módulos e marca viram **configuração da instalação**. (Multiempresa num banco só fica para quando houver vários clientes.)
- **Fora do cliente:** Vendas, Financeiro e Placas. **A confirmar:** PMOC, Oficina, Portal do cliente e APK (ver "Perguntas").
- **Ramo do cliente:** ar-condicionado/refrigeração, como a BRV (tipos de serviço, formulários e textos servem quase como estão).
- **Dados:** o cliente **começa do zero** (sem importação).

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

### 2. Banco do cliente
- Projeto Supabase novo, numa organização própria do cliente (**plano Pro recomendado, ~US$ 25/mês**: backup diário e sem pausa; entra no preço).
- Aplicar as migrations em ordem e **revisar as que gravam dados da BRV** (formulários do Field, cargos, tipos de serviço, textos de orçamento,
  modelos PMOC, data da virada do SicWeb, renomeações do catálogo): o que for da BRV não vai, ou vai como padrão editável.
- Primeiro administrador, Realtime, `push_config`, Edge Functions (`gerenciar-usuario`, `notificar-tecnico`, `roteiro-tempos`; `apoio-tecnico`
  só se os códigos de erro entrarem) e segredos.
- Avaliação por e-mail: remetente do cliente (domínio dele, SPF/DKIM) ou desligada no início.
- Verificação SQL de ponta a ponta no banco novo.

### 3. Hospedagem e deploy
- Endereço do cliente (domínio ou subdomínio dele, ou um subdomínio do produto).
- Fotos: `upload.php` numa hospedagem com pasta própria do cliente (nunca a pasta da BRV).
- GitHub Actions: o deploy compila uma vez por instalação, cada uma com os seus secrets (`VITE_INSTALACAO`, URL/chave do Supabase, FTP).
- Chaves de mapa: Google Maps (referenciador do domínio do cliente) e OpenRouteService.

### 4. App Android (só se entrar)
- App próprio: nome, ícone, `appId` e projeto Firebase do cliente; workflow do APK por instalação.

### 5. Implantação e operação
- Cadastro inicial (tipos de serviço, funcionários, logins), treinamento, ajuda F1 sem BRV.
- Rotina: toda migration nova aplicada **na BRV e no cliente** (o CLAUDE.md passa a registrar o estado de cada banco).
- Contrato, LGPD (a BRV vira operadora dos dados do cliente), suporte e cobrança.

## Perguntas em aberto
1. **Módulos:** na resposta de 2026-12-03 ficou "não entrará mais nada além do que falei". Entendi que o cliente leva **tudo, menos Vendas,
   Financeiro e Placas** (então PMOC, Oficina e Portal entram). Ou leva só o núcleo (clientes, equipamentos, OS, linha do tempo, calendário,
   app de campo pelo navegador, mapa, equipe, relatórios, avaliações)? E o **APK**?
2. **Nome e marca:** o sistema aparece para o cliente como "BRV Control", com a marca dele, ou com um nome de produto?
3. **Endereço:** domínio do cliente ou um subdomínio nosso?
4. **Supabase:** quem paga o projeto do cliente (recomendado: Pro na organização dele, ou na nossa e repassado no preço)?
5. **Tamanho:** quantos técnicos e usuários de escritório? (Preço, limites e se o APK compensa.)
6. **Preço e contrato:** referência do Field Control: R$ 5.850/ano (~R$ 487/mês) para um FSM completo.
