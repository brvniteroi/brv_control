/**
 * Conteúdo da ajuda do operador (F1). Só o escritório e o admin veem.
 *
 * Ao mudar uma tela (nome de botão, regra, campo), atualizar o tópico aqui no mesmo commit.
 *
 * Formato do `texto`, uma linha por item:
 *   "1. ..."  passo numerado          "- ..."  item de lista
 *   "> ..."   dica (caixa azul)       "! ..."  atenção (caixa amarela)
 *   "## ..."  subtítulo               outra linha = parágrafo
 *   **negrito** dentro da linha (use para nomes de botões e menus)
 */

import { EH_BRV, temModulo, textoDaInstalacao, type Modulo } from '../config/instalacao';

export type TelaAjuda =
  | 'geral'
  | 'dashboard'
  | 'clientes'
  | 'cliente'
  | 'os-lista'
  | 'os'
  | 'nova-atividade'
  | 'linha-do-tempo'
  | 'calendario'
  | 'mapa'
  | 'equipamentos'
  | 'cadastros'
  | 'relatorios'
  | 'relatorio-vendas'
  | 'relatorio-produtos'
  | 'relatorio-despesas'
  | 'manutencao-oferecer'
  | 'vendas-sicweb'
  | 'equipe'
  | 'oficina'
  | 'item-oficina'
  | 'placas'
  | 'placa'
  | 'placas-clientes'
  | 'placas-financeiro'
  | 'placas-fichas'
  | 'placas-erros'
  | 'placas-manuais'
  | 'pmoc'
  | 'pmoc-plano'
  | 'pmoc-modelo'
  | 'catalogo'
  | 'orcamentos'
  | 'orcamentos-sicweb'
  | 'orcamento'
  | 'vendas'
  | 'venda'
  | 'financeiro'
  | 'financeiro-caixa'
  | 'financeiro-movimentos'
  | 'financeiro-cadastros'
  | 'financeiro-contas-pagar'
  | 'financeiro-notas-fiscais'
  | 'estoque'
  | 'estoque-movimentacoes'
  | 'estoque-notas'
  | 'estoque-contagem'
  | 'vendedores'
  | 'configuracao-fiscal'
  | 'configuracoes';

export interface Topico {
  id: string;
  titulo: string;
  /** Grupo do manual completo. */
  secao: string;
  /** Telas em que o F1 mostra este tópico (na ordem da lista). */
  telas: TelaAjuda[];
  /** Sinônimos para a busca (o que o operador digitaria). */
  palavras?: string;
  texto: string;
  /** Ids de tópicos relacionados. */
  veja?: string[];
}

/** Ordem das seções no manual completo. */
export const SECOES = [
  'Primeiros passos',
  'Clientes',
  'Ordens de serviço',
  'Agenda dos técnicos',
  'Avaliação do cliente',
  'Vendas',
  'Financeiro',
  'Estoque',
  'Oficina',
  'Placas',
  'PMOC',
  'Cadastros',
  'Relatórios',
  'Equipe e acessos',
  'Configurações',
  'Dúvidas comuns',
];

export const NOME_TELA: Record<TelaAjuda, string> = {
  geral: 'Ajuda',
  dashboard: 'Dashboard',
  clientes: 'Clientes',
  cliente: 'Cadastro do cliente',
  'os-lista': 'Ordens de Serviço',
  os: 'Ordem de serviço',
  'nova-atividade': 'Nova atividade',
  'linha-do-tempo': 'Linha do tempo',
  calendario: 'Calendário',
  mapa: 'Mapa',
  equipamentos: 'Equipamentos',
  cadastros: 'Cadastros',
  relatorios: 'Relatórios',
  'relatorio-vendas': 'Relatório de vendas',
  'relatorio-produtos': 'Produtos vendidos',
  'relatorio-despesas': 'Despesas do mês',
  'manutencao-oferecer': 'Manutenção a oferecer',
  'vendas-sicweb': 'Vendas antigas',
  equipe: 'Equipe',
  oficina: 'Oficina',
  'item-oficina': 'Item na oficina',
  placas: 'Placas (Kanban)',
  placa: 'Placa',
  'placas-clientes': 'Clientes de placas',
  'placas-financeiro': 'Financeiro das placas',
  'placas-fichas': 'Fichas técnicas',
  'placas-erros': 'Códigos de erro',
  'placas-manuais': 'Manuais',
  pmoc: 'PMOC',
  'pmoc-plano': 'Plano PMOC',
  'pmoc-modelo': 'Modelo de tarefas PMOC',
  catalogo: 'Catálogo',
  orcamentos: 'Orçamentos',
  'orcamentos-sicweb': 'Orçamentos antigos',
  orcamento: 'Orçamento',
  vendas: 'Vendas',
  venda: 'Venda',
  financeiro: 'Visão geral do Financeiro',
  'financeiro-caixa': 'Caixa da loja',
  'financeiro-movimentos': 'Movimentos',
  'financeiro-cadastros': 'Cadastros do financeiro',
  'financeiro-contas-pagar': 'Contas a pagar',
  'financeiro-notas-fiscais': 'Notas fiscais do mês',
  estoque: 'Saldo do estoque',
  'estoque-movimentacoes': 'Movimentações do estoque',
  'estoque-notas': 'Notas de compra',
  'estoque-contagem': 'Contagem do estoque',
  vendedores: 'Vendedores',
  'configuracao-fiscal': 'Configuração fiscal',
  configuracoes: 'Dados da empresa',
};

const TODOS_OS_TOPICOS: Topico[] = [
  // ───────────── Primeiros passos ─────────────
  {
    id: 'usar-ajuda',
    titulo: 'Como usar esta ajuda',
    secao: 'Primeiros passos',
    telas: ['geral'],
    palavras: 'f1 manual tutorial',
    texto: `
Aperte **F1** em qualquer tela para abrir a ajuda daquela tela. O botão **Ajuda** (ícone ?) no alto da página faz o mesmo.
- Os tópicos da tela onde você está aparecem primeiro.
- Digite na busca para achar qualquer assunto, por exemplo "e-mail", "cancelar" ou "foto".
- **Esc** fecha a ajuda.
- **Manual completo** mostra todos os tópicos numa página só, para ler ou imprimir.
`,
  },
  {
    id: 'ditado-voz',
    titulo: 'Ditar texto pelo microfone',
    secao: 'Primeiros passos',
    telas: ['geral'],
    palavras: 'voz microfone ditar falar digitar texto diagnostico relato observacao',
    texto: `
Em qualquer campo de texto grande (diagnóstico de bancada, relato, observações, parecer...) aparece um **microfone** no canto do campo quando você clica nele.
1. Clique no campo, no ponto onde o texto deve entrar.
2. Clique no **microfone** (fica vermelho enquanto ouve) e fale.
3. Clique no **quadrado** vermelho para parar. O texto entra onde estava o cursor, e você pode corrigir digitando.
- Funciona no Chrome e no Edge, com internet. Na primeira vez o navegador pede permissão para usar o microfone: clique em **Permitir**.
- Pontuação não vem sozinha: diga o texto e acrescente vírgulas e pontos digitando.
! No Chrome o áudio é processado pelo serviço de voz do Google. Não dite dados sensíveis do cliente (CPF, senhas).
- Se o microfone não aparece, o navegador não tem esse recurso. No app Android dos técnicos, use o microfone do próprio teclado do celular.
`,
  },
  {
    id: 'setas-teclado',
    titulo: 'Escolher na lista com as setas do teclado',
    secao: 'Primeiros passos',
    telas: ['geral'],
    palavras: 'teclado setas seta enter esc atalho selecionar escolher lista busca cliente produto material',
    texto: `
Nas buscas que abrem uma lista para escolher (cliente da OS, da oficina, do PMOC, do orçamento e da venda; produtos e materiais do catálogo; OS ou cliente da nova atividade; cliente da nova placa; etiquetas; busca desta ajuda), dá para escolher sem o mouse:
- **↓** e **↑** andam pela lista; o item marcado fica azul.
- **Enter** escolhe o item marcado. Assim que você digita, o primeiro da lista já vem marcado.
- **Esc** fecha a lista sem escolher.
- Nas **etiquetas**, o Enter marca ou desmarca a etiqueta escolhida pelas setas; sem usar as setas, o Enter cria a etiqueta com o nome digitado.
- Nas caixas de seleção comuns (Técnico, Tipo de serviço, Situação...), as setas também funcionam: clique na caixa ou chegue nela com **Tab** e use ↓ e ↑.
`,
  },
  {
    id: 'menu',
    titulo: 'O menu e as telas do sistema',
    secao: 'Primeiros passos',
    telas: ['geral', 'dashboard'],
    palavras: 'navegar onde fica menu lateral',
    texto: `
O menu fica à esquerda. No celular, toque no ícone ☰ no alto para abrir.
- **Dashboard**: resumo do dia, com OS em aberto, atividades de hoje e o que precisa de atenção.
- **Serviços**: **Linha do Tempo**, **Calendário**, **Mapa** e **Ordens de Serviço**.
- **Cadastros**: **Clientes**, **Equipamentos**, **Tipos de Serviço**, **Etiquetas**, **Cargos**, **Modelos de Formulários** e **Equipe** (funcionários e, para o administrador, os usuários do sistema).
- **Relatórios**: atividades por técnico, gráficos, tipos de serviço e Garantia BRV.
- **Oficina**: equipamentos recolhidos para conserto na loja, da entrada à devolução.
- **Placas**: reparo de placas eletrônicas do laboratório (Kanban, clientes de placas e, só para quem tem acesso, o financeiro) e o apoio técnico (fichas, códigos de erro e manuais).
- **Vendas** e **Financeiro**: orçamentos, vendas, caixa e, para o acesso completo, **Movimentos**, **Contas a pagar**, **Notas fiscais** do mês (XMLs para o contador) e **Cadastros**.
- **Estoque**: **Saldo** e **Movimentações** dos produtos; para o acesso financeiro completo, também **Notas de compra** e **Contagem**.
Clique no nome de um grupo (Serviços, Cadastros, Relatórios, Placas, Estoque) para abrir ou fechar a lista.
`,
  },
  {
    id: 'senha',
    titulo: 'Trocar a minha senha',
    secao: 'Primeiros passos',
    telas: ['geral'],
    palavras: 'senha alterar mudar login',
    texto: `
1. No alto da página, clique em **Senha**.
2. Digite a **Senha atual**, a **Nova senha** (mínimo 8 caracteres) e repita a nova senha.
3. Confirme.
> Esqueceu a senha? Peça ao administrador: ele gera uma senha temporária em **Equipe > Usuários e acessos**.
`,
  },
  {
    id: 'dashboard',
    titulo: 'O que o Dashboard mostra',
    secao: 'Primeiros passos',
    telas: ['dashboard'],
    palavras: 'inicio painel resumo hoje',
    texto: `
- **Cartões do alto**: clique em um cartão (OS em aberto, Em andamento etc.) para abrir a lista de OS já filtrada.
- **Atividades de Hoje**: todas as visitas do dia. Nas concluídas aparecem as estrelas da avaliação, por onde o cliente respondeu (e-mail ou WhatsApp) e o comentário. Quando o cliente ainda não respondeu, aparece "Avaliação pedida..., aguardando".
- **Precisam de Atenção**: OS em aberto com o prazo vencido. Clique para abrir.
> A página se atualiza sozinha a cada 2 minutos e quando você volta para a aba.
## Backup do sistema (só administrador)
No fim do Dashboard, o administrador vê o cartão **Backup do sistema**:
- **Último backup concluído**: data, hora e se foi o **agendado** (segunda a sexta, 9h) ou **pedido pelo botão**. Fica vermelho se o último falhou ou se passou de 4 dias sem backup.
- **PC da empresa online/offline**: o backup roda no PC da empresa e só funciona com ele ligado.
- **Fazer backup agora**: pede um backup na hora (banco e fotos). O botão mostra **Aguardando o PC...** e depois **Backup em andamento...**; o resultado aparece sozinho, em geral em menos de um minuto. Só um pedido por vez.
- Se falhar, use **Ver detalhes da falha** e avise o suporte.
! O arquivo do backup fica no PC da empresa (pasta de backups). Este botão não envia o arquivo para outro lugar.
`,
  },

  // ───────────── Clientes ─────────────
  {
    id: 'cadastrar-cliente',
    titulo: 'Cadastrar um cliente',
    secao: 'Clientes',
    telas: ['clientes', 'cliente'],
    palavras: 'novo cliente incluir criar cadastro',
    texto: `
1. No menu, clique em **Cadastros > Clientes**.
2. Clique em **Adicionar cliente**.
3. Escolha pessoa física ou jurídica e preencha **Nome** (obrigatório) e CPF/CNPJ.
4. Preencha o **Endereço Principal do Cliente**. O CEP completa a rua, o bairro e a cidade.
5. Em **Ponto de Referência para o Técnico**, escreva o que ajuda a achar o local (interfone, portaria, loja ao lado).
6. Em contatos, clique em **Adicionar contato** e informe telefone e **e-mail**.
7. Clique em **Salvar**.
! Sempre peça o e-mail. Sem e-mail, o cliente não recebe o pedido de avaliação quando o serviço termina.
> O CPF/CNPJ é conferido ao salvar. Se aparecer erro, revise os números.
`,
    veja: ['contatos-cliente', 'enderecos-cliente'],
  },
  {
    id: 'buscar-cliente',
    titulo: 'Encontrar um cliente',
    secao: 'Clientes',
    telas: ['clientes'],
    palavras: 'procurar pesquisar localizar',
    texto: `
1. Em **Cadastros > Clientes**, digite na busca: nome, nome fantasia, e-mail, telefone, CPF/CNPJ ou **endereço** (rua, número, bairro, CEP ou o apelido do endereço).
2. Clique em **Abrir** na linha do cliente.
- A busca ignora acentos: "joao" encontra "João".
- Pelo endereço, digite um pedaço e/ou várias palavras em qualquer ordem: "tavares 121" ou "icarai macedo". O cliente aparece se **qualquer** um dos endereços dele (inclusive o antigo) combinar.
- Para ver o endereço sem abrir o cadastro, **passe o mouse sobre a linha do cliente**: aparece a dica com o endereço (se houver mais de um, todos, o principal primeiro).
- Os filtros **Ativos**, **Arquivados** e **Todos** mudam quais clientes aparecem.
`,
  },
  {
    id: 'contatos-cliente',
    titulo: 'Contatos do cliente (telefone e e-mail)',
    secao: 'Clientes',
    telas: ['cliente'],
    palavras: 'telefone email whatsapp contato principal editar',
    texto: `
1. No cadastro do cliente, aba **Geral**, vá até os contatos.
2. Clique em **Adicionar contato**, ou no lápis (**Editar contato**) para mudar um contato que já existe.
3. Informe o nome (ex.: "Karina, zeladora"), o tipo (Celular, WhatsApp, Comercial...), o telefone e/ou o e-mail. Basta um dos dois.
4. Marque **Definir como contato principal** se for a pessoa que responde pelo cliente.
5. Clique em **Salvar contato** e depois em **Salvar** no alto do cadastro.
- O telefone e o e-mail do contato principal são os usados pelo sistema: WhatsApp de confirmação e e-mail de avaliação.
- Se o principal não tiver e-mail, o pedido de avaliação vai para o e-mail de outro contato do cliente.
`,
  },
  {
    id: 'enderecos-cliente',
    titulo: 'Cliente com mais de um endereço',
    secao: 'Clientes',
    telas: ['cliente', 'os', 'nova-atividade'],
    palavras: 'endereco outro local filial casa praia',
    texto: `
1. Abra o cadastro do cliente.
2. Em **Outros endereços de atendimento**, clique em **Adicionar endereço**.
3. Preencha e clique em **Salvar endereço**.
- Ao criar uma OS ou uma atividade para esse cliente, o sistema pergunta em qual endereço é o serviço.
- **Desativar** esconde o endereço das próximas OS sem apagar o histórico.
> O mapa do cadastro mostra a localização dos endereços. Se o alfinete ficou no lugar errado, confira o número e o CEP.
`,
  },
  {
    id: 'historico-cliente',
    titulo: 'Ver os atendimentos de um cliente',
    secao: 'Clientes',
    telas: ['cliente'],
    palavras: 'historico os anteriores servicos feitos aba atendimento',
    texto: `
1. Abra o cadastro do cliente.
2. Clique na aba **Atendimento**.
3. Aparecem todas as OS do cliente, com o relato do técnico e as avaliações.
4. Clique em uma OS para abrir. Ela abre por cima do cadastro; ao fechar, você volta para o cliente.
`,
  },
  {
    id: 'vendas-cliente',
    titulo: 'Ver as vendas e os orçamentos de um cliente',
    secao: 'Clientes',
    telas: ['cliente'],
    palavras: 'vendas compras historico sicweb comprou produtos valor pagamento balcao orcamentos notas fiscais a receber',
    texto: `
As abas **Vendas** e **Orçamentos** do cadastro aparecem para os **vendedores** e o administrador.
- **Vendas**, no alto: as vendas feitas no sistema, com valor, situação, quanto falta receber, as **notas fiscais** (com o PDF) e a OS e o orçamento de origem. O total vendido e o que está a receber ficam logo abaixo do título.
- **Orçamentos**, no alto: os orçamentos feitos no sistema, com a situação e a OS e a venda que geraram.
- Clique no número da venda ou do orçamento para abrir numa **aba nova**; clique na **OS** para abrir por cima do cadastro.

**Histórico do SicWeb** (abaixo dos do sistema):
1. Na aba **Vendas**, só o **administrador** vê as vendas feitas no SicWeb até 24/11/2026: data, tipo, nota, valor, quanto foi pago e se foi cancelada.
2. Clique em uma venda para ver os **itens** (produto ou serviço, quantidade e valor) e a **forma de pagamento**.
3. Se o cliente tem mais de um endereço (casa e consultório, por exemplo), a lista mostra em qual **endereço** cada venda foi feita.
4. Na aba **Orçamentos**, os orçamentos antigos do SicWeb (veja "Consultar orçamentos antigos").
! Vendas antigas do SicWeb não têm a forma de pagamento registrada: aparecem só com os itens.
> As vendas de balcão (cliente avulso) ficam no cadastro **Cliente Balcão**, que está arquivado: abra Clientes > Arquivados. Ele mostra só as 300 vendas mais recentes.
`,
  },
  {
    id: 'arquivar-cliente',
    titulo: 'Arquivar ou reativar um cliente',
    secao: 'Clientes',
    telas: ['cliente', 'clientes'],
    palavras: 'excluir apagar desativar inativo',
    texto: `
1. Abra o cadastro do cliente.
2. Clique em **Arquivar** no alto. Para trazer de volta, abra pelo filtro **Arquivados** e clique em **Reativar**.
- Arquivar tira o cliente da lista do dia a dia, mas mantém todo o histórico de OS e fotos.
`,
  },
  {
    id: 'field-antigo',
    titulo: '"Endereço antigo no Field" e observações antigas',
    secao: 'Clientes',
    telas: ['cliente'],
    palavras: 'field control importado antigo',
    texto: `
Os clientes vieram do sistema antigo (Field Control). No cadastro, o bloco **Endereço antigo no Field** mostra o endereço e as observações exatamente como estavam lá.
- Serve só para consulta. Se algo ali estiver mais correto, copie para os campos do cadastro e salve.
`,
  },

  // ───────────── Ordens de serviço ─────────────
  {
    id: 'criar-os',
    titulo: 'Abrir uma ordem de serviço (OS)',
    secao: 'Ordens de serviço',
    telas: ['os-lista', 'os'],
    palavras: 'nova os abrir chamado servico',
    texto: `
Jeito mais rápido: pela **Linha do Tempo**, em **Nova atividade**. Ali você cria a OS e já agenda o técnico de uma vez (veja "Agendar um técnico").
Pela lista de OS:
1. No menu, clique em **Serviços > Ordens de Serviço**.
2. Clique em **Nova OS**.
3. Escolha o **Cliente** (busque pelo nome, CPF/CNPJ ou telefone).
4. Se o cliente tiver mais de um endereço, escolha o **Endereço do atendimento**.
5. Escolha o **Tipo de OS** e, se quiser, o **Prazo**. Ao lado da Situação aparece o **Telefone do cliente** (o do contato principal; para mudar, use **Abrir cadastro do cliente**).
6. Em **Solicitação do cliente / descrição**, escreva o que o cliente pediu. O técnico vê esse texto.
7. Em **Observações internas**, escreva o que só o escritório deve ver.
8. Clique em **Salvar**. Depois de salva, aparece o botão **Nova atividade** para agendar o técnico.
`,
    veja: ['agendar', 'situacao-os'],
  },
  {
    id: 'os-trocar-cliente',
    titulo: 'Trocar o cliente de uma OS',
    secao: 'Ordens de serviço',
    telas: ['os'],
    palavras: 'trocar mudar cliente errado os agendada corrigir nome',
    texto: `
Abriu a OS no cliente errado? Enquanto ela estiver **agendada** e o técnico **não tiver iniciado** a atividade, dá para trocar:
1. Abra a OS e, no campo **Cliente**, escolha o cliente certo.
2. O **Endereço do atendimento** passa para o endereço principal do novo cliente. Confira e mude se for outro.
3. Clique em **Salvar**. A atividade continua agendada, com o mesmo técnico e horário, agora no novo cliente.
- O campo fica travado (com o motivo embaixo) quando a OS já começou, foi concluída ou cancelada, ou está ligada a equipamentos do cliente, item da Oficina, placa, PMOC, orçamento ou venda. Nesses casos, crie uma OS nova para o cliente certo.
> Se a atividade é de hoje, avise o técnico: o nome e o endereço mudam no app dele quando a agenda atualiza, mas ele não recebe notificação.
`,
    veja: ['criar-os', 'situacao-os'],
  },
  {
    id: 'os-venda-notas',
    titulo: 'Orçamento, venda e notas da OS',
    secao: 'Ordens de serviço',
    telas: ['os'],
    palavras: 'venda cobrada paga a receber nota fiscal nfse nfce orcamento faturado cobrar pagamento os',
    texto: `
Quando a OS veio de um orçamento ou tem uma venda ligada, aparece o quadro **Orçamento, venda e notas**. Só os vendedores e o administrador veem.
- **Venda**: número, data, valor, situação (**Paga**, **Parcial**, **Aberta** ou **Cancelada**), quanto **falta** receber e as **notas fiscais**: cada nota mostra o modelo (NFS-e, NFC-e, NF-e), o número e a situação (**Pendente**, **Emitida**, **Cancelada**...), com o **PDF** quando houver. Nota de teste aparece com "(teste)".
- **Orçamento**: número, valor e situação.
- Clique no número da venda ou do orçamento para abrir numa **aba nova** (a OS continua aberta).
- Se o quadro mostra o orçamento mas avisa que **não há venda**, o serviço ainda não foi cobrado pelo sistema: abra o orçamento e clique em **Converter em venda**.
> As OS antigas, cobradas no SicWeb, não têm o quadro.
`,
    veja: ['orcamento-converter', 'venda-notas'],
  },
  {
    id: 'buscar-os',
    titulo: 'Encontrar uma OS',
    secao: 'Ordens de serviço',
    telas: ['os-lista'],
    palavras: 'procurar pesquisar filtro numero',
    texto: `
1. Em **Serviços > Ordens de Serviço**, digite na busca o **número da OS** ou o **nome do cliente**.
2. Use os filtros de situação, tipo e etiqueta para restringir a lista.
3. Clique na OS para abrir.
> Para buscar por telefone ou CPF, procure o cliente em **Clientes** e veja a aba **Atendimento**.
`,
  },
  {
    id: 'situacao-os',
    titulo: 'Situação da OS: por que mudou sozinha?',
    secao: 'Ordens de serviço',
    telas: ['os', 'os-lista'],
    palavras: 'status situacao agendada andamento concluida automatica',
    texto: `
A situação da OS segue a atividade do técnico. Você não precisa mudar à mão:
- Técnico **a caminho** ou **em execução**: OS **Em andamento**.
- Atividade **agendada**: OS **Agendada**.
- Atividade **impedida** (o técnico foi ao local e não conseguiu atender): OS **Impedida**, até você reagendar (veja "Visita impedida").
- Atividade **concluída**: OS **Concluída**.
O único caso que é sempre manual é o cancelamento (veja "Cancelar uma OS").
`,
    veja: ['cancelar-os', 'visita-impedida'],
  },
  {
    id: 'visita-impedida',
    titulo: 'Visita impedida (cliente ausente)',
    secao: 'Ordens de serviço',
    telas: ['os', 'os-lista', 'linha-do-tempo', 'calendario'],
    palavras: 'impedida impedimento cliente ausente nao atendeu portao fechado remarcar reagendar',
    texto: `
Quando o técnico vai ao local e não consegue atender (cliente saiu, portão fechado...):
1. No celular, na atividade, o técnico toca em **Não consegui atender** e escreve o **motivo**.
2. A atividade fica **Impedida** (vermelho-rosado) na Linha do tempo e no Calendário, com o tempo da visita. Passe o mouse para ver o motivo; na OS o motivo aparece na atividade.
3. A OS também fica **Impedida**, e a agenda do técnico segue para a próxima atividade.

Pelo escritório: no lápis da atividade, **Situação = Impedida** e preencha o **Motivo do impedimento** (obrigatório).

Para reagendar: no lápis da atividade, mude a **Situação** para **Agendada** e escolha a nova data, hora e técnico (o motivo é apagado). Só o escritório tira a atividade de Impedida.
! Impedida não é concluída: não entra nos relatórios de atividades realizadas e não gera pedido de avaliação. Para desistir do atendimento, cancele a atividade e a OS.
`,
    veja: ['situacao-os', 'cancelar-os'],
  },
  {
    id: 'cancelar-os',
    titulo: 'Cancelar uma OS',
    secao: 'Ordens de serviço',
    telas: ['os'],
    palavras: 'cancelamento desistiu cliente cancelou',
    texto: `
1. Abra a OS.
2. Em **Situação**, escolha **Cancelada**.
3. Preencha o **Motivo do cancelamento** (obrigatório).
4. Clique em **Salvar**.
! Cancelar a OS não cancela a atividade do técnico. Se havia visita marcada, cancele também a atividade (lápis na atividade, Situação = cancelada), senão ela continua na agenda do técnico.
`,
  },
  {
    id: 'etiquetas-os',
    titulo: 'Etiquetas na OS (ex.: "Aguardando pagamento")',
    secao: 'Ordens de serviço',
    telas: ['os', 'os-lista', 'cadastros'],
    palavras: 'etiqueta tag marcar pago pagamento',
    texto: `
1. Abra a OS e clique em **Adicionar etiqueta** (ou **Alterar**, se já tiver alguma).
2. Marque as etiquetas. Para criar uma nova, digite o nome e clique em **Criar**.
3. Para tirar, clique no × da etiqueta.
- As etiquetas aparecem na lista de OS (com filtro), na linha do tempo e no calendário.
- Só o escritório vê. O técnico e o cliente não veem.
`,
  },
  {
    id: 'fotos-os',
    titulo: 'Fotos da OS',
    secao: 'Ordens de serviço',
    telas: ['os'],
    palavras: 'foto imagem anexo galeria',
    texto: `
- As fotos que o técnico tira no celular aparecem sozinhas na OS.
- Para incluir fotos pelo escritório, use **Tirar foto** (abre a câmera do celular) ou **Galeria** (dá para escolher várias de uma vez; só imagens).
- Clique numa foto para ampliar. Use as setas para passar as fotos.
- Só o administrador pode excluir foto (X vermelho). Não dá para desfazer.
`,
  },
  {
    id: 'comentarios-os',
    titulo: 'Comentários internos da OS',
    secao: 'Ordens de serviço',
    telas: ['os'],
    palavras: 'comentario anotacao recado',
    texto: `
Use os comentários para recados entre o pessoal do escritório sobre aquela OS (ex.: "cliente pediu para ligar antes").
- Só o escritório vê. O técnico não recebe estes comentários.
- Para passar uma instrução ao técnico, use **Instruções para o técnico** na atividade ou a **Solicitação do cliente** da OS.
`,
  },
  {
    id: 'historico-os',
    titulo: 'Histórico de atendimentos (dentro da OS)',
    secao: 'Ordens de serviço',
    telas: ['os'],
    palavras: 'historico anteriores voltou garantia',
    texto: `
1. Na OS, clique em **Histórico de atendimentos**, logo abaixo do número.
2. Aparecem as outras OS do mesmo cliente, com o relato do técnico.
- Se o cliente tem **mais de um endereço**, a lista ganha a coluna **Endereço** com o apelido de cada um (ou rua e bairro, se não tiver apelido). Dá o mesmo na aba **Atendimento** do cadastro do cliente. Dê apelidos curtos aos endereços (ex.: Icaraí, Pendotiba) em **Endereços adicionais**.
3. Abrir outra OS dali não perde o que você estava editando: **Voltar** ou **Esc** retorna à OS de origem.
`,
  },
  {
    id: 'cliente-pela-os',
    titulo: 'Corrigir o cadastro do cliente sem sair da OS',
    secao: 'Ordens de serviço',
    telas: ['os'],
    palavras: 'cadastro cliente email aviso sem email',
    texto: `
- Clique em **Abrir cadastro do cliente**, ao lado do campo Cliente. O cadastro abre por cima da OS.
- Se aparecer o aviso amarelo **Cliente sem e-mail cadastrado**, clique em **Cadastrar e-mail**, inclua o e-mail num contato e salve. Ao fechar, o aviso some.
! O cliente de uma OS já salva não pode ser trocado. Se foi aberta para o cliente errado, cancele e abra outra.
`,
  },
  {
    id: 'formularios-os',
    titulo: 'Formulários preenchidos (orçamento, carga de gás...)',
    secao: 'Ordens de serviço',
    telas: ['os'],
    palavras: 'formulario laudo orcamento pdf imprimir',
    texto: `
- O técnico preenche os formulários no celular. Eles aparecem na OS, junto da atividade.
- Clique no formulário para ver. Dá para imprimir ou salvar como PDF pelo navegador.
- Se o técnico adicionou o formulário errado, o escritório pode excluir pela lixeira.
`,
  },

  // ───────────── Agenda dos técnicos ─────────────
  {
    id: 'agendar',
    titulo: 'Agendar um técnico (nova atividade)',
    secao: 'Agenda dos técnicos',
    telas: ['linha-do-tempo', 'calendario', 'nova-atividade', 'os'],
    palavras: 'agendar marcar visita tecnico atividade nova',
    texto: `
1. No menu, clique em **Serviços > Linha do Tempo** e depois em **Nova atividade**.
2. Em **Ordem de serviço ou cliente**, digite o número da OS ou o nome do cliente:
- **OS 1234 · cliente**: agenda numa OS que ainda não tem atividade.
- **Nova OS para (cliente)**: cria a OS junto. Escolha o **Tipo de serviço** e, se houver mais de um, o **Endereço do serviço**.
- **Cadastrar "..." como novo cliente**: cliente que ainda não existe. Abre o cadastro completo.
3. Preencha **Título**, **Técnico**, **Data**, **Hora de início** e **Duração prevista (min)**.
4. Se quiser, preencha **Solicitação do cliente** e **Observações internas**.
5. Clique em **Criar atividade**.
- Dentro de uma OS, o botão **Nova atividade** faz o mesmo para aquela OS.
- Se a atividade for para hoje, o técnico recebe aviso no celular.
`,
    veja: ['uma-atividade', 'confirmar-whatsapp'],
  },
  {
    id: 'uma-atividade',
    titulo: 'Retorno ou segundo técnico: por que não aparece "Nova atividade"?',
    secao: 'Agenda dos técnicos',
    telas: ['os', 'nova-atividade', 'linha-do-tempo'],
    palavras: 'retorno voltar segunda visita dois tecnicos outra atividade',
    texto: `
Cada OS tem **uma atividade só**. Por isso o botão **Nova atividade** some da OS depois que ela já tem uma.
- **Retorno** (voltar outro dia): abra uma **OS nova** para o cliente.
- **Dois técnicos**: uma OS para cada técnico.
- Atividade **cancelada** não conta: dá para reagendar na mesma OS.
`,
  },
  {
    id: 'linha-do-tempo',
    titulo: 'Usar a Linha do Tempo',
    secao: 'Agenda dos técnicos',
    telas: ['linha-do-tempo'],
    palavras: 'agenda dia grade timeline arrastar',
    texto: `
Cada linha é um técnico e cada barra é uma atividade, na cor da situação.
- Use as setas ou o campo de data para mudar o dia. **Hoje** volta para o dia atual.
- **Técnicos** filtra quem aparece. **Canceladas** mostra ou esconde as canceladas.
- As lupas aumentam ou diminuem o zoom das horas.
- **Clique** numa barra para abrir a OS.
- **Arraste** a barra para mudar o horário ou passar para outro técnico. Arraste a ponta da barra para mudar a duração. **Esc** cancela o arraste.
- Hoje, a bolinha ao lado do nome do técnico indica se o app dele está online (verde) ou não (cinza). Passe o mouse para ver há quanto tempo.
> Na atividade concluída, arrastar corrige o horário real de início e término. Atividade a caminho ou em execução não pode ser passada para outro técnico.
`,
    veja: ['agendar', 'remarcar', 'bloquear-periodo', 'previsao-tempo'],
  },
  {
    id: 'bloquear-periodo',
    titulo: 'Bloquear a manhã, a tarde ou o dia de um técnico',
    secao: 'Agenda dos técnicos',
    telas: ['linha-do-tempo'],
    palavras: 'bloquear bloqueio manha tarde folga indisponivel medico dentista periodo tecnico ausente',
    texto: `
Use quando o técnico não pode atender num período (médico, folga, serviço interno).
1. Na **Linha do Tempo**, abra o dia.
2. Na caixinha embaixo do nome do técnico, escolha **Bloq. manhã** (até 12h), **Bloq. tarde** (a partir das 12h) ou **Bloq. dia**.
3. O período fica riscado de vermelho na linha dele.
- Com o período bloqueado, ninguém consegue agendar o técnico ali: nem em **Nova atividade**, nem arrastando, nem passando de outro técnico. Aparece o aviso do bloqueio.
- Para liberar, volte a caixinha para **Disponível**.
- Só dá para bloquear um período **sem atividade em aberto**. Se houver, o aviso diz quais OS: mova ou cancele antes.
- Dias que já passaram não podem ser bloqueados.
`,
    veja: ['linha-do-tempo', 'remarcar'],
  },
  {
    id: 'sugerir-roteiro',
    titulo: 'Sugerir roteiro (menos tempo de carro)',
    secao: 'Agenda dos técnicos',
    telas: ['linha-do-tempo'],
    palavras: 'roteiro rota roteirizacao otimizar deslocamento carro transito distancia ordem distribuir tecnicos desfazer',
    texto: `
Reorganiza as atividades **agendadas** de um dia entre os técnicos para eles rodarem menos de carro. Nada muda até você aplicar, e dá para desfazer.
1. Na **Linha do Tempo**, abra o dia (hoje ou um dia futuro) e clique em **Sugerir roteiro**.
2. Escolha quanto o **horário marcado** pode mudar: manter os horários (só troca o técnico), até 1 hora antes ou depois, no mesmo período (manhã ou tarde) ou qualquer horário da jornada.
3. Marque se pode **passar atividade de um técnico para outro**.
4. Para cada técnico: **Participa**, **Não mexer** (a agenda dele fica como está) ou **Fora hoje** (as atividades dele vão para quem participa).
5. No lápis ao lado do técnico, ajuste **de onde ele sai** (em branco = a loja) e a **jornada** (padrão 08:00 às 18:00).
6. Clique em **Calcular roteiro**. Aparece o tempo de carro de hoje e o da sugestão, e cada técnico com a nova ordem. O que muda fica **em amarelo**, com o horário e o técnico de antes.
7. Se gostar, **Aplicar** e confirme. Se não, **Fechar sem aplicar**.
- Depois de aplicar, um aviso azul no topo da Linha do Tempo mostra o roteiro com o botão **Desfazer roteiro**: as atividades voltam ao técnico e horário de antes. A que foi mexida depois do roteiro fica como está.
- **Hoje**: atividade a caminho, em execução, concluída ou impedida não muda; o cálculo começa de agora, de onde o técnico está. Os técnicos recebem o aviso das atividades de hoje que mudarem.
- Atividade com endereço **sem localização no mapa** fica no horário marcado (aparece em "Ficam como estão"). Para entrar no cálculo, salve de novo o endereço no cadastro do cliente.
- O bloqueio de manhã, tarde ou dia do técnico é respeitado.
- Confirme com o cliente quando o horário mudar bastante.
- Se aparecer "Tempos estimados em linha reta", o serviço de mapas não respondeu: a sugestão é só uma orientação.
`,
    veja: ['linha-do-tempo', 'bloquear-periodo', 'remarcar'],
  },
  {
    id: 'previsao-tempo',
    titulo: 'Previsão do tempo na Linha do Tempo',
    secao: 'Agenda dos técnicos',
    telas: ['linha-do-tempo'],
    palavras: 'tempo clima chuva previsao temperatura sol nublado open-meteo instalacao',
    texto: `
Logo abaixo dos horários, a faixa **Tempo · Niterói** mostra a previsão hora a hora do dia que está aberto: ícone, temperatura e chance de chuva.
- O fundo da hora fica **azul claro** quando a chance de chuva passa de 30% e **azul mais forte** acima de 60%. Bom para decidir instalação e serviço em área externa.
- Passe o mouse numa hora para ver a descrição, a temperatura, a chance de chuva e os milímetros previstos.
- A previsão vai até **16 dias** à frente. Para dias mais distantes, ou sem internet, a faixa não aparece.
- É uma previsão só, para Niterói (vale para São Gonçalo e a região). Atualiza sozinha a cada 30 minutos.
- Os dados vêm do Open-Meteo, um serviço gratuito. Aparece só no escritório, não no app dos técnicos.
`,
  },
  {
    id: 'remarcar',
    titulo: 'Remarcar, trocar o técnico ou cancelar uma atividade',
    secao: 'Agenda dos técnicos',
    telas: ['linha-do-tempo', 'os', 'calendario'],
    palavras: 'remarcar mudar horario trocar tecnico cancelar visita',
    texto: `
Jeito rápido: na **Linha do Tempo**, arraste a barra para o novo horário ou para a linha de outro técnico.
Pela OS:
1. Abra a OS e clique no lápis da atividade.
2. Mude **Técnico**, **Data**, **Hora** ou **Situação** (para cancelar, escolha cancelada).
3. Clique em **Salvar atividade**.
- Se a mudança envolver hoje, o técnico recebe aviso no celular.
> Técnico iniciou por engano? Abra a atividade e volte a **Situação** para agendada. Os horários reais são apagados.
`,
  },
  {
    id: 'confirmar-whatsapp',
    titulo: 'Confirmar o agendamento pelo WhatsApp',
    secao: 'Agenda dos técnicos',
    telas: ['os'],
    palavras: 'confirmar whatsapp avisar cliente mensagem',
    texto: `
1. Abra a OS. Na atividade agendada, clique em **Confirmar pelo WhatsApp**.
2. O WhatsApp abre com a mensagem pronta (saudação, data e serviço) para o celular do cliente.
3. Confira e envie.
- O número usado é o do contato principal. Se estiver errado, corrija em **Abrir cadastro do cliente**.
`,
  },
  {
    id: 'calendario',
    titulo: 'Usar o Calendário',
    secao: 'Agenda dos técnicos',
    telas: ['calendario'],
    palavras: 'mes semana calendario',
    texto: `
O Calendário mostra o mês inteiro, com as atividades de cada dia.
- Clique num dia para ver a lista e criar uma **Nova atividade** naquela data.
- Do dia aberto dá para ir direto para a **Linha do Tempo** daquele dia.
- Use **Buscar cliente** para achar em que dia está a visita de alguém.
`,
  },
  {
    id: 'mapa',
    titulo: 'Usar o Mapa',
    secao: 'Agenda dos técnicos',
    telas: ['mapa'],
    palavras: 'mapa gps localizacao onde esta tecnico',
    texto: `
- Os alfinetes são os atendimentos do dia: a cor é a situação, o contorno é a cor do técnico e o número é a ordem da visita no dia.
- O ícone de cada técnico mostra a última posição enviada pelo celular dele.
- Ao lado do nome: **Online** (app aberto há menos de 3 min) ou **Offline · há X**.
- Posição com mais de 15 minutos aparece apagada: o técnico pode ter fechado o app ou apagado a tela.
- Use o filtro de técnico e o botão de enquadrar para ver todos os pontos.
`,
  },
  {
    id: 'ordem-execucao',
    titulo: '"Não consigo iniciar ou concluir a atividade"',
    secao: 'Agenda dos técnicos',
    telas: ['linha-do-tempo', 'os'],
    palavras: 'erro bloqueado nao deixa iniciar concluir anterior ordem',
    texto: `
O técnico faz as visitas **na ordem do dia**. Uma atividade só sai de agendada (a caminho, em execução ou concluída) quando a **anterior do mesmo técnico, no mesmo dia, está concluída ou cancelada**. Essa regra vale também para o escritório.
1. Veja na **Linha do Tempo** qual atividade do técnico vem antes.
2. Conclua ou cancele essa atividade, ou arraste-a para depois.
3. Tente de novo.
- O técnico só consegue iniciar atividades de **hoje**.
`,
  },

  // ───────────── Avaliação do cliente ─────────────
  {
    id: 'avaliacao',
    titulo: 'Como funciona a avaliação do cliente',
    secao: 'Avaliação do cliente',
    telas: ['os', 'dashboard'],
    palavras: 'avaliacao estrelas nota email pesquisa satisfacao',
    texto: `
Quando a OS é concluída, o sistema **manda sozinho um e-mail** pedindo a avaliação (de avaliacao@brvniteroi.com.br). O cliente dá as estrelas e um comentário, sem precisar de login.
O e-mail **não** é enviado quando:
- o cliente não tem e-mail em nenhum contato;
- a OS já foi avaliada ou já teve pedido por e-mail;
- o cliente já recebeu um pedido (e-mail ou WhatsApp) nas últimas 72 horas, mesmo de outra OS;
- a OS foi concluída há mais de 24 horas.
No quadro **Avaliação do cliente** da OS aparece o que aconteceu: enviado, falhou ou não enviado, com o motivo.
`,
    veja: ['avaliacao-whatsapp', 'cliente-pela-os'],
  },
  {
    id: 'avaliacao-whatsapp',
    titulo: 'Pedir a avaliação pelo WhatsApp',
    secao: 'Avaliação do cliente',
    telas: ['os'],
    palavras: 'avaliacao whatsapp link copiar',
    texto: `
Use quando o cliente não tem e-mail ou não respondeu.
1. Abra a OS concluída.
2. No quadro **Avaliação do cliente**, clique em **Enviar avaliação pelo WhatsApp** (ou **Copiar link** para mandar por outro meio).
3. O WhatsApp abre com a mensagem e o link. Envie.
- Depois de um e-mail, esses botões ficam bloqueados por 72 horas, para não incomodar o cliente. Depois disso aparece **Pedir de novo pelo WhatsApp**.
- A resposta aparece na OS, na aba Atendimento do cliente, no Dashboard e na média do técnico em Equipe.
`,
  },

  // ───────────── Cadastros ─────────────
  {
    id: 'tipos-servico',
    titulo: 'Tipos de serviço',
    secao: 'Cadastros',
    telas: ['cadastros'],
    palavras: 'tipo servico instalacao manutencao limpeza garantia',
    texto: `
1. No menu, clique em **Cadastros > Tipos de Serviço**.
2. Clique em **Novo tipo**, dê o nome e, se quiser, a duração padrão. Ela já vem preenchida ao agendar.
- Tipo que não se usa mais: edite e desmarque ativo, em vez de excluir, para não afetar as OS antigas.
! Não renomeie o tipo **"Garantia BRV"**: o relatório de Garantia BRV reconhece o tipo por esse nome.
- **No relatório Manutenção a oferecer, conta como**: marque **Instalação de ar-condicionado** ou **Manutenção (limpeza periódica)** nos tipos que entram nesse relatório. Conserto, visita e garantia ficam como **Não conta**. A coluna **Conta como** da lista mostra a marcação.
`,
    veja: ['manutencao-oferecer'],
  },
  {
    id: 'etiquetas',
    titulo: 'Cadastro de etiquetas',
    secao: 'Cadastros',
    telas: ['cadastros'],
    palavras: 'etiqueta cor tag',
    texto: `
1. No menu, clique em **Cadastros > Etiquetas**.
2. Clique em **Nova etiqueta**, dê o nome, escolha a cor e salve.
- Também dá para criar direto na OS, em **Adicionar etiqueta**.
- Só o administrador exclui etiqueta do catálogo.
`,
    veja: ['etiquetas-os'],
  },
  {
    id: 'modelos-formularios',
    titulo: 'Modelos de formulários',
    secao: 'Cadastros',
    telas: ['cadastros'],
    palavras: 'formulario modelo pergunta checklist',
    texto: `
Os modelos definem os formulários que o técnico preenche no celular (orçamento, carga de gás etc.).
1. No menu, clique em **Cadastros > Modelos de Formulários**.
2. Clique em **Novo modelo** ou abra um que já existe para editar as perguntas.
- Mudar um modelo não altera os formulários já preenchidos: cada resposta guarda uma cópia das perguntas.
`,
  },
  {
    id: 'equipamentos',
    titulo: 'Equipamentos dos clientes',
    secao: 'Cadastros',
    telas: ['equipamentos', 'cliente'],
    palavras: 'equipamento ar condicionado aparelho modelo serie',
    texto: `
1. No menu, clique em **Cadastros > Equipamentos**.
2. Clique em **Novo equipamento**, escolha o cliente e o endereço e preencha marca, modelo e número de série.
- Os equipamentos do cliente também aparecem no cadastro dele, em **Equipamentos Instalados**.
- Equipamento retirado: marque como inativo. Não exclua, para manter o histórico.
`,
  },

  // ───────────── Oficina ─────────────
  {
    id: 'oficina-como-funciona',
    titulo: 'Como funciona a Oficina',
    secao: 'Oficina',
    telas: ['oficina', 'item-oficina'],
    palavras: 'oficina bancada kanban conserto recolhido evaporadora condensadora janela acj etapas',
    texto: `
A **Oficina** acompanha o equipamento (ou parte dele) que a equipe trouxe do cliente para consertar na loja.
O item usa o **número da OS** em que foi recolhido: "OS 17300". Se saiu mais de uma peça da mesma OS: "OS 17300 · item 2".
## As etapas (aba Em andamento)
1. **Em trânsito**: o técnico recolheu e ainda está trazendo. Ele registra no app de campo, na atividade, pelo botão **Recolher equipamento** (com o que levou, defeito e fotos). O item aparece sozinho nesta coluna.
2. **Entrada / Diagnóstico** (uma coluna só): chegou na loja (imprima a etiqueta) e o técnico da oficina analisa e registra o que precisa ser feito. Ao arrastar um item em trânsito para cá ele entra como **Entrada**; os demais, como **Diagnóstico**. Para voltar um item a **Entrada**, abra o item e use **Mover etapa**.
3. **Aguardando peça / Reparo** (uma coluna só): conserto em andamento. Ao arrastar, o item entra em **Em reparo**; para marcar **Aguardando peça**, abra o item e use **Mover etapa**.
4. **Pronto**: pronto para voltar ao cliente (consertado ou recusado sem conserto).
A coluna **Aguardando orçamento** fica sempre visível: arraste para lá o equipamento que o atendimento precisa orçar no SicWeb (vale direto da Entrada). **Aguardando cliente** só aparece se ainda houver itens nela (a aprovação do cliente não é exigida).
Depois de entregue, descartado ou cancelado, o item vai para a aba **Finalizados**.
- Arraste o cartão para outra coluna ou abra o item e use **Mover etapa**. No celular, use **Mover para...** no cartão.
- **Cartão com fundo azul claro** = entrada de balcão (o cliente trouxe à loja, sem técnico de retirada). Os outros foram recolhidos em campo: passe o mouse no cartão para ver o técnico que recolheu.
- No computador, para ver as colunas que ficam à direita, **segure o botão do mouse num espaço vazio do quadro** (fora dos cartões) e **arraste para o lado**: o quadro anda junto, como uma mãozinha.
- A coluna fica apagada quando o item não pode ir para ela, e o motivo aparece (ex.: "Falta registrar a aprovação do cliente").
- **Garantia**: retorno de serviço anterior. Não passa por orçamento.
- Cartão com os dias em **vermelho**: está há 15 dias ou mais na loja.
> Tudo o que muda fica no **Histórico** do item: quem fez, quando e o que estava antes. Ninguém apaga o histórico.
`,
    veja: ['oficina-nova-entrada', 'oficina-orcamento', 'oficina-devolucao'],
  },
  {
    id: 'oficina-nova-entrada',
    titulo: 'Registrar a entrada de um equipamento',
    secao: 'Oficina',
    telas: ['oficina'],
    palavras: 'entrada receber chegou recolher balcao cliente trouxe nova',
    texto: `
1. Em **Oficina**, clique em **Nova entrada**.
2. Escolha a origem:
- **Da OS**: o equipamento saiu de uma visita. Digite o **Número da OS** e clique em **Buscar OS**. Cliente, técnico e relato vêm sozinhos.
- **Balcão (sem visita)**: o cliente trouxe na loja. Escolha o **Cliente** e o **Endereço do cliente**. Cliente novo: digite o nome na busca e clique em **Cadastrar "nome" como novo cliente**; ao salvar o cadastro, ele já volta selecionado. O sistema cria a OS junto.
3. Preencha **Tipo de equipamento**, **O que veio** (evaporadora, condensadora, as duas, aparelho inteiro), marca, modelo, tensão, **Acessórios** (controle, suporte...) e o **Defeito relatado**.
4. Em **Conferência na chegada**, anote o estado em que chegou (amassado, sem tampa...).
5. Deixe **Já chegou na loja** marcado se o equipamento está aqui. Desmarcado, ele fica **Em trânsito**.
6. Marque **Retorno em garantia** se for o caso.
7. Clique em **Salvar entrada**. O item abre com a etiqueta pronta para imprimir.
- Item **Em trânsito** que chegou: abra e clique em **Receber na loja (Entrada)**, ou arraste para **Entrada**.
! Balcão só para o escritório. O técnico da oficina registra apenas pela OS.
`,
    veja: ['oficina-etiqueta'],
  },
  {
    id: 'oficina-etiqueta',
    titulo: 'Imprimir a etiqueta na Elgin',
    secao: 'Oficina',
    telas: ['oficina', 'item-oficina'],
    palavras: 'etiqueta impressora elgin imprimir zpl qr code segunda via termica',
    texto: `
1. Abra o item e clique em **Etiqueta**.
2. Confira a pré-visualização. Escolha a **Largura da etiqueta** (**100 mm (padrão)** ou **80 mm**) e as **Cópias**.
3. Clique em **Imprimir na Elgin**. A situação aparece na tela: "Na fila..." → "Imprimindo..." → "Impressa".
- Dá para imprimir de qualquer lugar, até do celular fora da loja: o pedido vai para o servidor da loja, que imprime.
- O **QR** da etiqueta abre o item no sistema (pede login).
- No alto da tela Oficina: **Elgin pronta** (bolinha verde) ou **Servidor da loja sem sinal** (cinza).
- Sem sinal, use **Imprimir pelo navegador**. No Chrome, em **Margens** escolha **Nenhuma**.
- Pedido que fica mais de 30 minutos na fila (servidor desligado) não sai mais: peça de novo.
- **Histórico de impressões deste item**: quem pediu e quando. **Cancelar** tira da fila um pedido que ainda não saiu.
> Para conferir a impressora sem um item: botão **...** no alto da tela Oficina > **Imprimir etiqueta de teste**.
`,
    veja: ['oficina-elgin-sem-sinal'],
  },
  {
    id: 'oficina-comprovante',
    titulo: 'Comprovante de entrada e link para o cliente',
    secao: 'Oficina',
    telas: ['item-oficina', 'oficina'],
    palavras: 'comprovante recibo entrada whatsapp link acompanhamento cliente imprimir a4 balcao',
    texto: `
Administrador e escritório: abra o item e clique em **Comprovante**.
- A folha A4 traz o cliente, o telefone, o equipamento (tipo, marca, modelo, série, BTU, tensão), os acessórios, o defeito relatado, a conferência da entrada, o link de acompanhamento, as condições de guarda e garantia e as linhas de assinatura.
- **Imprimir**: para entregar no balcão e o cliente assinar.
- **Enviar o link pelo WhatsApp**: abre o WhatsApp no telefone do cadastro do cliente com a mensagem pronta e o link. Cliente sem telefone: o WhatsApp abre para você escolher o contato.
- **Copiar link**: para mandar por outro meio.
O cliente abre o link no celular, sem senha, e vê a etapa atual, a linha do tempo e, depois de devolvido, a garantia de 90 dias. Ele **não** vê diagnóstico, valores, observações internas nem fotos.
> O link de cada item é fixo: pode reenviar o mesmo quantas vezes precisar. Item cancelado não tem página.
`,
  },
  {
    id: 'oficina-bancada',
    titulo: 'Diagnóstico, conserto, fotos e anotações',
    secao: 'Oficina',
    telas: ['item-oficina', 'oficina'],
    palavras: 'diagnostico bancada peca conserto reparo foto anotacao historico gustavo',
    texto: `
Abra o item clicando no cartão.
- **Equipamento**: corrija os dados do aparelho e clique em **Salvar equipamento**.
- **Oficina**: **Técnico da oficina**, **Situação das peças**, **Diagnóstico**, **Peças necessárias** e **Serviço executado**. Clique em **Salvar oficina**.
- No celular, os botões **Salvar** aparecem também no fim de cada parte, e os textos longos (como o relato do técnico de campo) abrem inteiros.
- **Fotos**: use **Tirar foto** (câmera do celular) ou **Galeria** (pode escolher várias). A **Categoria das próximas fotos** já vem sugerida pela etapa (antes na chegada, depois no conserto).
- **Histórico**: escreva em **Anotar no histórico** e clique em **Salvar anotação**. Em uma alteração, **Ver antes e depois** mostra o valor antigo.
- Diagnóstico pronto: mova para **Aguardando orçamento**. O atendimento é avisado pelo quadro.
> O técnico da oficina não mexe em orçamento, resposta do cliente, descarte, devolução nem cancelamento. Isso é do escritório.
`,
  },
  {
    id: 'oficina-orcamento',
    titulo: 'Orçamento e resposta do cliente',
    secao: 'Oficina',
    telas: ['item-oficina', 'oficina'],
    palavras: 'orcamento sicweb valor aprovado recusado aprovar cliente respondeu whatsapp',
    texto: `
> **Por enquanto esta fase está desligada** (2026-11-10): o item segue do diagnóstico direto para **Em reparo** ou **Aguardando peça**, sem registrar orçamento nem resposta do cliente, e a oficina também faz esse passo. O orçamento continua sendo feito no SicWeb, fora do sistema. Os botões abaixo voltam quando a fase for religada.

O orçamento é feito no **SicWeb**. No sistema fica só a referência e a resposta do cliente.
1. Abra o item e, em **Orçamento e cliente**, clique em **Registrar orçamento**.
2. Preencha o **Nº do orçamento no SicWeb** e o **Valor do orçamento (R$)**. Com **Já enviado ao cliente** marcado, o item vai para **Aguardando cliente**.
3. **Avisar pelo WhatsApp** abre a conversa com o cliente já com o texto do orçamento.
4. Quando o cliente responder, clique em **Registrar resposta do cliente**:
- **Aprovado**: marque **Falta peça?** se precisar comprar. O item vai para **Aguardando peça** ou **Em reparo**.
- **Recusado**: o item vai para **Pronto**, para devolver sem conserto.
5. Escolha o **Canal da resposta** (WhatsApp, telefone, pessoalmente, e-mail), escreva uma observação se quiser e clique em **Salvar resposta**.
- Fica registrado quem anotou a resposta e quando.
`,
    veja: ['oficina-descarte'],
  },
  {
    id: 'oficina-descarte',
    titulo: 'Cliente autorizou o descarte',
    secao: 'Oficina',
    telas: ['item-oficina'],
    palavras: 'descarte descartar jogar fora sucata recusou autorizou',
    texto: `
Quando o cliente não quer o conserto e **autoriza** a BRV a descartar o equipamento:
1. Abra o item e clique em **Cliente autorizou o descarte**.
2. Escolha o **Canal da autorização** e escreva em **Quem autorizou e como** (ex.: "O próprio cliente, João, por WhatsApp às 14h").
3. Se tiver, anexe o print da conversa em **Anexar print da conversa**.
4. Clique em **Confirmar descarte**.
! Não pode ser desfeito. A autorização fica registrada no item, no histórico e como comentário na **OS de origem**.
- Sem autorização do cliente, não descarte: registre a recusa e devolva (o item vai para **Pronto**).
`,
  },
  {
    id: 'oficina-devolucao',
    titulo: 'Devolver ao cliente (OS de devolução)',
    secao: 'Oficina',
    telas: ['item-oficina', 'oficina', 'os'],
    palavras: 'devolver devolucao entregar instalar levar buscou loja entregue',
    texto: `
Com o item em **Pronto**, abra-o e veja a parte **Devolução**:
- **Criar OS de devolução**: a equipe leva e instala. Escolha o **Tipo de serviço**, marque outros itens prontos da mesma OS para irem juntos e clique em **Criar OS de devolução**. A OS nasce sem atividade: **agende a visita pela Linha do Tempo**.
- Quando a atividade da OS de devolução for **concluída**, o item passa para **Entregue** sozinho.
- **Cliente buscou na loja**: marca como **Entregue** na hora, sem OS de devolução.
- **Dar baixa (já devolvido)** (só administrador): para equipamento que já foi devolvido ao cliente fora do sistema. Passa para **Entregue** e anota no histórico.
- Na OS, o bloco **Na oficina** mostra os itens recolhidos nela (ou "Devolução de: OS X · item Y"). Clique em **Ver na oficina** para abrir.
- No cadastro do cliente, aba **Atendimento**, o bloco **Oficina** lista tudo o que já passou pela loja.
`,
    veja: ['agendar'],
  },
  {
    id: 'oficina-cancelar',
    titulo: 'Entrada errada: cancelar ou reabrir',
    secao: 'Oficina',
    telas: ['item-oficina'],
    palavras: 'cancelar errado engano reabrir desfazer finalizado',
    texto: `
- **Cancelar entrada** (escritório): para registro feito por engano. Informe o **Motivo do cancelamento** e clique em **Confirmar cancelamento**.
- **Reabrir** (só administrador): item entregue, descartado ou cancelado volta para **Pronto**.
- Item finalizado fica só para consulta, mas a **Etiqueta** continua disponível para segunda via.
- Etapa errada: mova de volta. O histórico guarda as duas mudanças.
`,
  },
  {
    id: 'oficina-elgin-sem-sinal',
    titulo: 'A etiqueta não saiu na Elgin',
    secao: 'Dúvidas comuns',
    telas: ['oficina', 'item-oficina', 'geral'],
    palavras: 'etiqueta nao imprimiu impressora elgin servidor sem sinal travou papel',
    texto: `
- **Servidor da loja sem sinal**: o computador servidor da loja está desligado ou sem internet. Ligue e espere 1 minuto. Enquanto isso, use **Imprimir pelo navegador**.
- **Não imprimiu: <motivo>**: leia o motivo. Os mais comuns: Elgin desligada, sem etiqueta ou com a tampa aberta. Resolva e clique em **Tentar de novo**.
- **O servidor da loja não respondeu**: o pedido ficou na fila. Confira o servidor e peça de novo.
- Etiqueta saiu cortada ou torta: confira o rolo (100 x 50 mm) e teste a largura **80 mm**.
> Para testar sem um item: botão **...** no alto da tela Oficina > **Imprimir etiqueta de teste**.
`,
  },

  // ───────────── Placas ─────────────
  {
    id: 'placas-como-funciona',
    titulo: 'Como funciona o reparo de placas',
    secao: 'Placas',
    telas: ['placas', 'placa'],
    palavras: 'placas laboratorio eletronica reparo kanban simulador instalador parceiro etapas numero os',
    texto: `
O menu **Placas** cuida das placas eletrônicas de ar-condicionado que chegam ao laboratório, quase sempre de **instaladores parceiros**.
Cada placa tem um número próprio com a data de entrada, por exemplo **OS-101126-001** (dia 10/11/26, primeira do dia). Esse número não é o da OS do Split Control: só placas retiradas pela equipe de campo têm também uma OS do Control.
## As etapas
1. **Em trânsito (retirada em campo)**: o técnico tirou a placa no cliente e registrou pelo app (**Retirar placa eletrônica**); ela ainda está com ele, a caminho da loja. O cartão mostra **Com <técnico>**.
2. **Entrada / Triagem**: a placa chegou; confira, registre e imprima o comprovante.
3. **Diagnóstico / Orçamento**: análise na bancada e orçamento para o cliente.
4. **Em Reparo / Aguardando Peça**: a placa está na bancada, inclusive quando espera uma peça (o teste no simulador faz parte desta etapa).
5. **Pronto para Entrega**.
Depois de **Entregue / Faturado** ou **Sem Conserto / Devolvido**, a placa vai para a aba **Finalizadas**.
- Arraste o cartão para outra coluna, use as setas ← → do cartão ou abra a placa. No celular, mostra uma coluna por vez.
- No computador, para ver as colunas que ficam à direita, **segure o botão do mouse num espaço vazio do quadro** (fora dos cartões) e **arraste para o lado**: o quadro anda junto, como uma mãozinha. A barra de rolagem de baixo também funciona.
- **Parceiro** ou **Final** no cartão diz o tipo de cliente. **Garantia** é retorno de um reparo anterior.
- **Encalhada**: a placa está em aberto há **4 dias ou mais desde a entrada** (a contagem não zera quando muda de etapa).
! O banco não deixa seguir para **Em Reparo / Aguardando Peça**, **Pronto** ou **Entregue** sem o **orçamento aprovado** (exceto garantia e **Placa sem defeito**). Só uma placa em **Pronto** pode ser entregue.
## Placa sem defeito
Testou em bancada e a placa **não tem defeito**? Abra a placa (ainda em **Entrada** ou **Diagnóstico**) e clique em **Placa sem defeito**:
1. Digite o **valor da avaliação em bancada** (retorno em garantia não cobra).
2. Clique em **Liberar em Pronto e avisar no WhatsApp**.
A placa vai **direto para Pronto**, sem orçamento e sem aprovação do cliente, e o WhatsApp abre com a mensagem: a placa não apresentou defeito, o valor da avaliação e que já pode ser retirada. O cartão ganha o selo **Sem defeito** e o valor fica como sugestão ao registrar a saída. Se a aba do WhatsApp não abrir, use **Reenviar mensagem pelo WhatsApp** na própria placa. Para voltar atrás (achou defeito depois), mova a placa de volta para **Diagnóstico**: a marca some e o orçamento normal volta a valer.
> Tudo o que muda fica no **Histórico** da placa (quem fez, quando e o que mudou). Ninguém apaga o histórico.
`,
    veja: ['placas-retirada-campo', 'placas-nova-entrada', 'placas-orcamento', 'placas-finalizar'],
  },
  {
    id: 'placas-retirada-campo',
    titulo: 'Placa retirada pelo técnico (Em trânsito)',
    secao: 'Placas',
    telas: ['placas', 'placa'],
    palavras: 'em transito retirada campo tecnico app chegou chegada confirmar retirar placa caminho loja fotos atendimento relato visita',
    texto: `
Quando o técnico tira uma placa eletrônica no cliente, ele registra no app, na atividade: **Retirar placa eletrônica** (marca e modelo do aparelho, código da placa, defeito, código de erro, o que foi junto e fotos).
- A placa aparece na hora na coluna **Em trânsito**, já com o número próprio (OS-DDMMAA-NNN), ligada à OS e ao cliente da atividade. O cartão mostra **Com <técnico>**.
- **Não cadastre de novo** em **Nova placa**: quando a placa chegar à loja, confira e clique na seta **Chegou na loja** do cartão (ou arraste para **Entrada / Triagem**). Daí em diante segue o fluxo normal.
- De **Em trânsito** a placa só vai para **Entrada**. Nenhuma placa volta para **Em trânsito**.
- Registrada por engano? Abra a placa e cancele a entrada, com o motivo.
- Os dias da placa (e o selo **Encalhada**) contam desde a retirada: placa esquecida no carro aparece no quadro.
- No detalhe da placa, a seção **Atendimento de campo · OS N** mostra o que o técnico registrou na visita: técnico, horário, solicitação do cliente, **relato** e as **fotos tiradas pela atividade** (Antes, Depois, Placa, Outros). Clique numa foto para ver em tamanho real. Vale para toda placa ligada a uma OS do Control, também as cadastradas pela loja.
> O técnico só anexa fotos enquanto a placa está **Em trânsito**. Depois, as fotos são do laboratório.
`,
    veja: ['placas-como-funciona', 'placas-nova-entrada'],
  },
  {
    id: 'placas-nova-entrada',
    titulo: 'Registrar a entrada de uma placa',
    secao: 'Placas',
    telas: ['placas'],
    palavras: 'nova placa entrada receber cadastrar balcao portador campo retirada comprovante foto',
    texto: `
1. Em **Placas**, clique em **Nova placa**.
2. Escolha a origem:
- **Balcão / portador**: o parceiro trouxe a placa. Escolha o **Cliente de placas**; se ainda não existe, clique em **Novo cliente** e **Salvar e selecionar cliente**.
- **Retirada pela equipe de campo**: digite o **Número da OS no Split Control** e clique em **Buscar OS**. O cliente, o endereço e o relato do técnico vêm da OS. Se já existe placa nessa OS, aparece um aviso. Se o técnico já registrou a retirada pelo app, a placa está na coluna **Em trânsito**: não cadastre de novo, só confirme a chegada.
3. Preencha **Tipo de equipamento**, **Marca / modelo**, **Código da placa (part number)**, **Defeito reclamado** e, se souber, o **Código de erro**.
4. Em **Periféricos / acessórios entregues junto** anote o que veio com a placa (sensores, display, chicote, motor).
5. Marque **Sem defeito aparente** se foi deixada só para teste. Marque **Retorno em garantia** e escolha a **Placa original entregue** se for garantia.
6. Use **Tirar foto** ou **Galeria** para as fotos da entrada.
7. Clique em **Registrar entrada e gerar comprovante**.
A placa entra na coluna **Entrada / Triagem** e o **Comprovante de entrada** abre para imprimir ou enviar o link ao cliente.
> Placa de parceiro **não cria OS** no Split Control. O cliente de placas é um cadastro à parte dos clientes do sistema.
`,
    veja: ['placas-comprovante', 'placas-clientes'],
  },
  {
    id: 'placas-orcamento',
    titulo: 'Fazer e enviar o orçamento da placa',
    secao: 'Placas',
    telas: ['placa'],
    palavras: 'orcamento valor proposta pdf whatsapp link aprovar aprovado recusado resposta cliente parecer validade',
    texto: `
O orçamento da placa é feito aqui no sistema (diferente dos equipamentos, que usam o SicWeb).
1. Abra a placa e vá em **Orçamento**.
2. Preencha **Valor do orçamento (R$)**, **Validade (dias corridos)**, **CPF / CNPJ no orçamento**, **Endereço do cliente (para o PDF)** e o **Parecer técnico para a proposta**.
3. Clique em **Salvar orçamento**.
4. **Ver/Imprimir orçamento** mostra a proposta em A4: use **Imprimir / Salvar PDF** se quiser o arquivo.
5. **Enviar pelo WhatsApp (link para aprovar)** abre a conversa com o resumo do orçamento e um **link**, e marca a placa como **Orçamento enviado**. Não é preciso anexar nada.
6. Pelo link, o cliente vê o mesmo orçamento, salva em PDF e clica em **Aprovar orçamento** (informa o nome e marca que concorda com as condições). A placa passa para **Aprovado** sozinha, com o canal **Link do orçamento** e o nome no histórico.
7. Se o cliente responder de outro jeito (mensagem, telefone, balcão), clique em **Registrar resposta**: **Aprovado** ou **Recusado**, o **Canal da resposta** e **Salvar resposta**.
- **Aprovado**: a placa pode seguir para **Em Reparo / Aguardando Peça** e as próximas etapas.
- **Recusado**: finalize como **Sem Conserto / Devolvido**.
! O link só aceita aprovação dentro da **validade** (conta a partir do envio). Vencido, o cliente vê o aviso e fala com a BRV; reenvie o orçamento para renovar a data.
! Pelo link o cliente só aprova. Recusa e dúvidas chegam pelo WhatsApp (botão na página) e você registra em **Registrar resposta**.
- Quando o cliente aprova o orçamento pelo link, o quadro atualiza sozinho: a placa ganha borda verde e o selo **Aprovado, iniciar reparo** (enquanto estiver em Entrada ou Diagnóstico). Ao mover para o reparo, o destaque some.
! O link do orçamento é diferente do link de acompanhamento do comprovante: o de acompanhamento não mostra valores.
! Retorno em **garantia** não tem orçamento.
! Só administrador e escritório veem o orçamento e o valor.
`,
    veja: ['placas-finalizar'],
  },
  {
    id: 'placas-finalizar',
    titulo: 'Entregar, finalizar sem conserto, arquivar ou cancelar',
    secao: 'Placas',
    telas: ['placa'],
    palavras: 'entregue faturado sem conserto devolvido arquivar cancelar reabrir pronto saida',
    texto: `
No rodapé da placa:
- **Entregue / Faturado**: só com a placa em **Pronto**. Informe a data de saída (hoje, por padrão; dá para escolher um dia anterior, desde a entrada da placa, mas não um dia futuro). A garantia de 90 dias conta daqui. Quem tem acesso ao caixa informa também o **Valor do conserto (R$)**: ao confirmar, abre o recebimento, que gera a venda da placa (veja "Receber a placa e emitir a NFS-e"); depois abre o termo de garantia.
- **Sem Conserto / Devolvido**: o cliente recusou o orçamento ou não há conserto. Informe o **motivo**. Sem conserto **não gera reembolso**.
- **Arquivar**: tira da lista sem apagar o histórico.
- **Cancelar entrada**: registro feito por engano. Informe o motivo.
- **Reabrir** (só administrador): placa finalizada volta para **Pronto** (entregue) ou **Diagnóstico** (sem conserto).
- Placa finalizada fica só para consulta.
> Na aba **Finalizadas** há filtro por desfecho (**Entregue / Faturado**, **Sem Conserto / Devolvido**) e por **Ano**.
`,
  },
  {
    id: 'placas-recebimento',
    titulo: 'Receber a placa e emitir a NFS-e (venda da placa)',
    secao: 'Placas',
    telas: ['placa'],
    palavras: 'receber pagamento sinal 50% venda nota fiscal nfse servico caixa pix cartao saldo a receber faturar',
    texto: `
O conserto da placa é recebido por uma **venda**: o dinheiro entra no caixa ou no banco certo (PIX, cartão, dinheiro) e a **NFS-e** sai pela venda, como nas outras vendas. Fica na seção **Recebimento e nota fiscal** da placa, para quem tem acesso ao caixa (nível caixa ou completo).
- **Receber sinal de 50%**: aparece com o orçamento **aprovado** acima de R$ 250. Gera a venda com o **total do orçamento** e o sinal como primeiro pagamento (dá para receber mais que 50%, até o total). O resto fica **a receber** até a entrega.
- **Receber e gerar venda**: informe o **Valor do conserto (R$)** (em branco, vale o do orçamento) e as formas de pagamento. Se receber menos que o total, o resto fica a receber na venda.
- Na **entrega**, o recebimento abre sozinho: gera a venda (se ainda não há) ou recebe o **saldo** da venda do sinal.
- Com a venda feita, a seção mostra **Venda**, **Total**, **Recebido**, **Falta** e a situação da NFS-e, com **Receber saldo** e **Abrir venda (nota fiscal)**. Emita a NFS-e na venda, em **Notas fiscais**, depois de receber tudo.
- A linha da venda sai como "Conserto de placa eletrônica - <aparelho> <marca e modelo>, código <código> (placa OS-...)"; na placa sem defeito, "Avaliação de placa eletrônica em bancada". É esse texto que vai na nota, com o código de serviço do item **SRV-PLACA** do catálogo (não excluir nem trocar o código dele).
- O cliente da nota é o do **cadastro de Clientes** ligado ao cliente de placas (ou o da OS, na placa retirada em campo), com CPF/CNPJ, endereço com CEP e e-mail. A seção avisa o que falta (**ligar ao cadastro de Clientes**, **CPF/CNPJ**, **endereço com CEP**) e deixa ligar, criar ou completar o cadastro ali mesmo (veja "Clientes de placas"). Dá para receber assim mesmo: sem ligação, vale o nome e o CPF/CNPJ do cadastro das placas; sem CPF/CNPJ, a nota sai com o tomador não identificado.
! Uma placa tem **uma venda valendo**. Valor errado: cancele a venda em **Vendas** (o recebimento é estornado) e receba de novo pela placa.
> A venda aparece na lista de Vendas com a origem **Placa**, e o valor cobrado do Financeiro das placas passa a ser o total dela.
`,
    veja: ['placas-finalizar', 'venda-notas', 'nfse-emitir', 'venda-receber-cancelar'],
  },
  {
    id: 'placas-garantia',
    titulo: 'Garantia de 90 dias e retorno em garantia',
    secao: 'Placas',
    telas: ['placa'],
    palavras: 'garantia termo 90 dias retorno voltou defeito de novo validade',
    texto: `
- Toda placa **entregue** tem **garantia de 90 dias** a contar da data de saída. A validade aparece na placa (**Garantia vigente** ou **Garantia expirada**) e na página de acompanhamento do cliente.
- **Termo de garantia**: abre o termo em A4 com os componentes trocados, a validade e as condições. Ao confirmar a entrega, ele **abre sozinho** pronto para imprimir (e fica no botão depois). Use **Imprimir termo** e entregue na retirada, com a assinatura do cliente (o termo não vai pelo WhatsApp).
- Preencha **Componentes trocados (sai no Termo de Garantia)** na seção Bancada antes de entregar.
- Se a placa voltar dentro do prazo, registre uma **Nova placa** marcando **Retorno em garantia** e escolhendo a **Placa original entregue** (vale para cliente de balcão e para placa retirada em campo, depois de consultar a OS). Ela não passa por orçamento, e a original abre pelo link **Abrir placa original**.
! Só aparecem placas **entregues com a garantia vigente**. Garantia vencida, ou sem a placa original, entra como placa normal, com orçamento: desmarque **Retorno em garantia**.
! Retorno em garantia é definido na entrada e não muda depois.
- Quando a placa que voltou em garantia é entregue de novo, o serviço refeito ganha **novos 90 dias** a partir da nova saída; o termo dela sai como **Isento (retorno em garantia)** e cita a placa original.
`,
  },
  {
    id: 'placas-comprovante',
    titulo: 'Comprovante de entrada, etiqueta e link de acompanhamento',
    secao: 'Placas',
    telas: ['placa', 'placas'],
    palavras: 'comprovante etiqueta link acompanhamento parceiro pagina publica qr elgin novo link',
    texto: `
Na placa, no alto: **Comprovante** e **Etiqueta**.
- **Comprovante**: documento A4 com os dados da entrada, os termos e o **link de acompanhamento**. **Imprimir comprovante** ou **Enviar o link pelo WhatsApp**.
- **Etiqueta**: escolha **100 × 50 mm** ou **80 × 50 mm**, a **Quantidade de cópias** e clique em **Imprimir na Elgin**. A tela mostra se a Elgin está pronta e, depois, **Etiqueta impressa** ou o motivo da falha. A etiqueta leva o número, o cliente, o telefone, o equipamento, o modelo, o código da placa, o defeito e um QR que abre a placa.
- Sem sinal do servidor da loja (computador desligado ou sem internet), use **Imprimir pelo navegador** (no Chrome, em Margens, escolha **Nenhuma**).
## Link de acompanhamento do parceiro
Na seção **Acompanhamento do cliente**: **Copiar link**, **Enviar pelo WhatsApp**, **Abrir página pública** e **Gerar novo link**.
- O parceiro abre o link, **sem senha**, e vê o número, o equipamento, a etapa atual com as datas, as fotos e a situação do orçamento. **Não** vê valores, diagnóstico interno nem reembolso.
- **Gerar novo link** faz o link antigo parar de funcionar (use se o link foi para a pessoa errada).
> Etiqueta saiu cortada, torta ou com etiqueta em branco no meio? Veja o tópico "A etiqueta não saiu na Elgin" nas Dúvidas comuns.
`,
  },
  {
    id: 'placas-fotos-historico',
    titulo: 'Fotos e histórico da placa',
    secao: 'Placas',
    telas: ['placa'],
    palavras: 'foto anexar antes depois historico nota anotar diagnostico bancada',
    texto: `
- **Fotos**: **Anexar fotos** (várias de uma vez) e filtre por **Antes (entrada)**, **Depois (reparo/teste)** e **Outros**. Clique na foto para ampliar. Cada foto guarda a etapa em que foi tirada.
- **Bancada**: **Código de erro**, **Diagnóstico técnico de bancada** e **Componentes trocados**. Clique em **Salvar bancada**.
- **Histórico**: linha do tempo com tudo o que aconteceu. Use **Anotar no histórico** para escrever uma nota. Notas não podem ser apagadas.
`,
  },
  {
    id: 'placas-clientes',
    titulo: 'Clientes de placas',
    secao: 'Placas',
    telas: ['placas-clientes'],
    palavras: 'cliente parceiro instalador final cadastro telefone excluir',
    texto: `
Cadastro **à parte** dos clientes do sistema, para os instaladores parceiros e os clientes finais do laboratório.
- Busque pelo nome ou telefone (sem acento) e filtre por **Todos**, **Parceiros** ou **Cliente final**.
- **Novo cliente**: nome, telefone, tipo, cidade, CPF/CNPJ, endereço e observações. **Cadastrar cliente** salva; **Salvar alterações** grava a edição.
- **Ver placas** mostra todas as placas do cliente; **Abrir placa** leva ao detalhe.
- **Excluir cadastro** só funciona se o cliente não tiver nenhuma placa.
## Cadastro para a nota fiscal
Para a NFS-e sair com CPF/CNPJ, endereço com CEP e e-mail, o cliente de placas (técnico parceiro ou cliente final) é **ligado a um cliente de Clientes**, onde ficam esses dados. Na lista, quem ainda não está ligado tem o selo **Sem cadastro p/ nota**.
- Clique no nome do cliente. Em **Cadastro para a nota fiscal**, o sistema mostra quem **pode ser o mesmo** no cadastro (mesmo CPF/CNPJ, telefone ou nome): clique em **Ligar**.
- Não achou? **Buscar no cadastro de Clientes** (nome, telefone ou CPF/CNPJ) e **Ligar**, ou **Criar no cadastro de Clientes**: cria o cliente com o nome, o telefone e o CPF/CNPJ daqui e abre o cadastro para completar o **endereço com CEP** e o **e-mail**.
- Ligado: **Abrir cadastro (endereço, CPF/CNPJ, e-mail)** para corrigir os dados; **Desligar** desfaz a ligação.
- Um cliente de Clientes liga a um só cliente de placas.
> Nada é obrigatório no cadastro: a placa avisa o que falta na hora de receber. Ligar ou completar depois atualiza a venda da placa enquanto a NFS-e não foi emitida.
`,
  },
  {
    id: 'placas-financeiro',
    titulo: 'Financeiro das placas e reembolso',
    secao: 'Placas',
    telas: ['placas-financeiro', 'placa'],
    palavras: 'financeiro faturamento ticket reembolso bancada encalhadas ano mes valor cobrado',
    texto: `
Só quem tem acesso ao financeiro das placas vê esta parte (hoje, só o Braulio). Para os demais, o item **Financeiro das placas** (no menu Placas) não aparece e o valor cobrado e o reembolso ficam escondidos.
## Na tela Financeiro das placas
- Escolha o **Ano de competência**.
- Cartões: **Faturamento do mês**, **Ticket médio do mês**, **Valor na bancada (em aberto)**, **Placas encalhadas** e **Total do ano**.
- O gráfico mostra o faturamento mês a mês; clique num mês e **Ver placas** para ver as placas entregues e os reembolsos daquele mês.
- Rankings das **marcas** e dos **defeitos** mais comuns.
## Na placa
- **Valor efetivamente cobrado (R$)** e **Salvar valor cobrado**: é o que entra no faturamento (sem ele vale o valor do orçamento). Quando a placa tem venda (veja "Receber a placa e emitir a NFS-e"), o valor cobrado é o total da venda e não se edita aqui.
- **Reembolsada (desconta do faturamento líquido)**: marque e informe **Valor reembolsado (R$)**, **Data do reembolso** e **Motivo do reembolso**; clique em **Salvar reembolso**.
! Reembolso é a devolução do dinheiro que o cliente pagou. **Sem conserto não gera reembolso.**
`,
  },
  {
    id: 'placas-fichas',
    titulo: 'Fichas técnicas dos splits',
    secao: 'Placas',
    telas: ['placas-fichas'],
    palavras: 'ficha tecnica split fabricante linha btu gas cobre eletrica imprimir cadastrar ia',
    texto: `
Consulta de fichas técnicas por fabricante, linha, modelo ou capacidade (BTUs). Digite na busca (não precisa de acento) e use os filtros.
- **Abrir ficha completa** mostra as seções **Identificação**, **Linha frigorífica**, **Elétrica** e **Notas**. Campo sem dado aparece como "—".
- **Abrir manual original** abre o arquivo de onde a ficha saiu. **Imprimir ficha A4** imprime a ficha.
- **Cadastrar ficha com IA** (administrador e escritório): **Escolher manual e ler com IA**, envie o PDF ou TXT do manual, **revise** os campos marcados **conferir** e as lacunas, e clique em **Confirmar revisão e salvar ficha**.
- **Editar** e **Excluir** só o administrador.
! Esta tela ainda mostra **fichas de exemplo**. As fichas reais e a leitura por IA entram na próxima etapa.
`,
  },
  {
    id: 'placas-erros',
    titulo: 'Códigos de erro',
    secao: 'Placas',
    telas: ['placas-erros'],
    palavras: 'codigo erro e1 ch05 led piscadas significado causa verificar marca modelo',
    texto: `
1. Preencha **Marca**, o **Modelo (opcional)** e o **Código ou sintoma** (ex.: "E1 Midea Inverter", "CH05 LG").
2. Clique em **Pesquisar código**.
O resultado traz o significado, as causas prováveis, o que verificar, os componentes envolvidos e o aviso de segurança. O selo diz a fonte: **Manual do fabricante** ou **Pesquisa da IA**.
! **Sugestão da IA: confirme na bancada.** Nunca troque componente só pelo que a IA disse.
## Quem pode consultar
- **Administrador e escritório**: em **Placas > Códigos de erro**, até **40 consultas por hora** por pessoa.
- **Técnico da oficina (Gustavo)**: item **Códigos de erro** no menu, até **6 consultas por hora**.
- **Técnicos de campo**: botão **Erros** no alto do app de campo, até **6 consultas por hora**. Precisa de internet (não funciona offline).
Ao atingir o limite, aparece o aviso e a consulta volta a funcionar na hora seguinte.
`,
  },
  {
    id: 'placas-manuais',
    titulo: 'Manuais de fabricantes',
    secao: 'Placas',
    telas: ['placas-manuais'],
    palavras: 'manual pdf txt fabricante enviar texto extraido excluir',
    texto: `
Lista dos manuais usados nas consultas de erro e no cadastro de fichas. Busque por fabricante ou título.
- **Enviar manual** (administrador e escritório): escolha o PDF ou TXT, o fabricante e o título.
- Selo **Texto extraído**: o sistema leu o conteúdo e a consulta de erros pode usá-lo. **Sem texto extraído**: o arquivo só serve para abrir.
- **Abrir em nova aba** mostra o arquivo. **Excluir** só o administrador.
`,
  },

  // ───────────── Relatórios ─────────────
  {
    id: 'relatorios',
    titulo: 'Relatórios',
    secao: 'Relatórios',
    telas: ['relatorios'],
    palavras: 'relatorio produtividade grafico mes tecnico garantia',
    texto: `
No menu **Relatórios**:
- **Vendas** (só administrador): histórico de vendas ano a ano. Veja o tópico próprio.
- **Produtos vendidos** (só administrador): quantidade e valor por produto, para as compras. Veja o tópico próprio.
- **Manutenção a oferecer**: clientes com a última instalação ou manutenção de ar há um ano ou mais, para oferecer a limpeza. Veja o tópico próprio.
- **Atividades**: por técnico no mês, com atividades realizadas, dias trabalhados, média por dia e média das avaliações.
- **Gráficos**: atividades dos últimos 12 meses, com tabela.
- **Tipos de Serviços**: quantas de cada tipo no mês e a porcentagem do total.
- **Garantia BRV**: ranking de técnicos em atendimentos de garantia, por mês ou por ano.
- Conta como realizada a atividade **concluída**, no dia em que terminou. Dia trabalhado é o dia com pelo menos uma concluída.
- A avaliação conta no mês em que o cliente respondeu.
`,
  },

  {
    id: 'manutencao-oferecer',
    titulo: 'Manutenção a oferecer (clientes para ligar)',
    secao: 'Relatórios',
    telas: ['manutencao-oferecer', 'relatorios'],
    palavras: 'manutencao preventiva limpeza higienizacao oferecer ligar cliente antigo um ano instalacao periodica fora da temporada inverno whatsapp crm retorno campanha reativar',
    texto: `
Em **Relatórios > Manutenção a oferecer**. Lista os clientes cuja **última instalação ou manutenção de ar** foi há um ano ou mais, para oferecer a limpeza periódica, principalmente fora da temporada de calor.
- O sistema olha as **OS concluídas** (pelos tipos marcados em **Cadastros > Tipos de Serviço**) e as **vendas** de instalação e manutenção (as antigas do SicWeb e as do sistema).
- **Instalado em**: o cliente instalou e nunca fez manutenção depois. **Manutenção em**: data da última manutenção.
- **Aparelhos** é uma estimativa: a maior quantidade de instalação ou manutenção vendida de uma vez. Sem venda, aparece **—**.
- Ficam de fora os clientes **inativos**, os com **PMOC vigente** e os que já têm **OS de instalação ou manutenção em aberto**.
- Use **Sem serviço há pelo menos** e **até** para escolher a faixa (por exemplo, de 12 meses a 3 anos). Clientes muito antigos respondem menos.
- **Só com celular** deixa só quem pode receber WhatsApp. Busque por nome, bairro, cidade ou telefone.
- Clique no nome do cliente para abrir o cadastro dele por cima.
- **Baixar planilha (CSV)** leva a lista da aba aberta, com os filtros.
`,
    veja: ['manutencao-contato', 'tipos-servico'],
  },
  {
    id: 'manutencao-contato',
    titulo: 'Oferecer pelo WhatsApp e registrar o contato',
    secao: 'Relatórios',
    telas: ['manutencao-oferecer'],
    palavras: 'whatsapp mensagem ligar telefone retorno retornar depois agendou nao quer numero errado contato registrar historico',
    texto: `
1. Na linha do cliente, clique em **WhatsApp**. A conversa abre com a mensagem pronta, citando a data da instalação ou da última manutenção. Revise e envie.
2. O contato fica registrado sozinho como **Mensagem enviada** e o cliente passa para a aba **Aguardando resposta**.
3. Quando o cliente responder (ou depois de ligar), clique em **Registrar contato**, escolha **por onde** e o **resultado** e salve.
- **Agendou**: crie a OS na Linha do Tempo. Com a OS em aberto, o cliente sai da lista.
- **Retornar depois**: informe a data (há atalhos de 7 dias, 30 dias e abril, quando acaba o calor). No dia, o cliente aparece na aba **Retornar hoje**.
- **Não quer agora**: o cliente vai para **Outros** e volta para **A contatar** depois de 6 meses.
- **Não respondeu / Mensagem enviada**: depois de 90 dias sem novo registro, o cliente volta para **A contatar**.
- **Número errado**: fica em **Outros** até corrigir o telefone no cadastro e registrar um novo contato.
- A janela mostra os **contatos anteriores** com quem fez e quando. Quem registrou (ou o administrador) pode apagar um registro errado na lixeira.
- O WhatsApp usa o **celular** do cliente: o do contato principal ou, se ele for fixo, o primeiro celular entre os contatos.
`,
    veja: ['manutencao-oferecer'],
  },

  {
    id: 'relatorio-vendas',
    titulo: 'Relatório de vendas ano a ano',
    secao: 'Relatórios',
    telas: ['relatorio-vendas', 'relatorios'],
    palavras: 'vendas faturamento ano mes projecao comparacao historico valor medio produtos servicos clientes planilha csv excel',
    texto: `
Em **Relatórios > Vendas** (só administrador). Soma as vendas do **SicWeb antes da virada** com as do **Split Control a partir dela**, sem as canceladas.
- Os cartões do alto comparam o ano atual com o **mesmo período** do ano anterior, até o dia da última venda registrada.
- Escolha **Faturamento**, **Número de vendas** ou **Valor médio por venda**. A escolha vale para o gráfico e para o quadro mês a mês.
- **Até dia/mês em cada ano** corta todos os anos no mesmo dia, para comparar o ano em andamento com os outros.
- No quadro **mês a mês**, quanto mais escuro, maior o valor. Serve para ver os meses fortes e fracos.
- **De onde vem a receita**: produtos e serviços, os 20 itens de cada que mais faturam e os 20 clientes que mais compram. Vendas de balcão aparecem à parte.
- **Baixar planilha (CSV)** gera o mês a mês para abrir no Excel.
! **2008 e 2009 não têm valores** no SicWeb e **2010 está incompleto**. Não use esses anos em projeções.
! Em **Produtos e serviços**, **Sem classificação** são itens de produtos apagados do cadastro do SicWeb.
- O relatório mostra o que foi **vendido**, não o dinheiro recebido nem o lucro.
`,
    veja: ['vendas-sicweb', 'calor-vendas'],
  },
  {
    id: 'calor-vendas',
    titulo: 'Calor e vendas (temperatura x faturamento)',
    secao: 'Relatórios',
    telas: ['relatorio-vendas'],
    palavras: 'calor temperatura clima tempo verao chuva vendas faturamento estacao dezembro open-meteo',
    texto: `
No **Relatório de vendas**, a seção **Calor e vendas** cruza as vendas com o histórico do tempo em Niterói (desde 2011).
- **Por faixa de calor**: agrupa os meses pela média das temperaturas máximas e mostra quanto eles venderam acima ou abaixo da **média mensal do próprio ano**. Comparar com a média do ano tira o efeito do crescimento da loja.
- **O mesmo mês em cada ano**: escolha o mês (por exemplo, Dezembro) e veja, ano a ano, a máxima média, os **dias com 32 °C ou mais**, a chuva, o faturamento, o número de vendas e a comparação com a média daquele ano.
- Verde = acima da média do ano; vermelho = abaixo.
- O mês em andamento fica de fora das contas, porque está incompleto.
! O tempo vem de um modelo meteorológico (Open-Meteo), não de um termômetro de rua: serve para comparar meses e anos, mas pode diferir alguns graus do que a rua marcou.
- O histórico do tempo fica guardado no navegador: na primeira vez leva alguns segundos; depois só as semanas mais recentes são buscadas de novo, uma vez por dia. Se o Open-Meteo falhar num período, aparece um aviso e o resto continua.
`,
  },
  {
    id: 'relatorio-produtos',
    titulo: 'Produtos vendidos (apoio às compras)',
    secao: 'Relatórios',
    telas: ['relatorio-produtos', 'relatorios'],
    palavras: 'produto mais vendido compra compras reposicao quantidade valor media mensal estoque fornecedor categoria fabricante planilha',
    texto: `
Em **Relatórios > Produtos vendidos** (só administrador).
- Escolha o **período**. Os períodos prontos contam a partir da **última venda registrada**.
- Clique em **Quantidade**, **Valor** ou **Nº de vendas** para mudar a ordem.
- **Média por mês**: quantidade dividida pelos meses do período. Serve de ponto de partida para a compra.
- **Ano anterior**: quantidade no mesmo período um ano antes. Ajuda a ver a época do ano.
- Produto com quantidade **zero** vendeu no ano anterior e não vendeu agora (cartão **Sem venda no período**; eles ficam no fim da lista).
- Filtre por **categoria** ou busque por produto, fabricante ou código. **Baixar planilha (CSV)** leva a lista filtrada.
- **Nº de vendas** mostra a frequência: muita quantidade em poucas vendas pode ter sido um serviço grande e não se repetir.
! **O estoque não é considerado** nesta lista: confira o saldo em **Estoque > Saldo** (aba **Abaixo do mínimo**) antes de comprar.
! Se um **serviço** aparecer na lista, ele está marcado como produto. Corrija o tipo em **Vendas > Catálogo**.
- Itens de produtos apagados do SicWeb não têm nome e ficam fora (o valor aparece abaixo da lista).
`,
    veja: ['relatorio-vendas', 'estoque-como-funciona'],
  },
  {
    id: 'relatorio-despesas',
    titulo: 'Despesas do mês',
    secao: 'Relatórios',
    telas: ['relatorio-despesas', 'financeiro-contas-pagar', 'relatorios'],
    palavras: 'despesas gastos mes categoria pago a pagar contas comparar mes anterior ano passado fornecedor planilha csv',
    texto: `
Em **Relatórios > Despesas**, só para o acesso financeiro **completo**. Mostra o que a empresa gastou no mês, por categoria.
- Escolha o mês com as setas ou no campo do mês. Abre no mês atual.
- Os cartões trazem o **pago** no mês (com a variação contra o mês anterior e o mesmo mês do ano passado), o que ainda está **a pagar** no mês (e quantas contas já venceram) e o **total** dos dois.
- A tabela de categorias mostra **Pago**, **% do mês**, **Mês anterior**, **Mesmo mês, ano passado** e **A pagar no mês**. Clique numa categoria para ver só os pagamentos dela; clique de novo para voltar a todas.
- **Pagamentos do mês**: cada saída, com data, fornecedor, descrição, conta e forma. **A pagar no mês**: as contas em aberto que vencem no mês (vencida em vermelho).
- **Baixar planilha (CSV)** leva os pagamentos e as contas a pagar que estão na tela.
- Entram as saídas com **categoria de despesa**: contas pagas, despesas avulsas de **Movimentos** e tarifas de cartão. Ficam fora as transferências entre contas, os ajustes do caixa e os pagamentos estornados.
! Retirada do Caixa (sangria) não tem categoria e não aparece aqui. Para a despesa contar no relatório, lance-a em **Contas a pagar** ou como lançamento avulso em **Movimentos**.
`,
    veja: ['contas-pagar', 'financeiro-movimentos'],
  },
  {
    id: 'vendas-sicweb',
    titulo: 'Consultar vendas antigas (SicWeb)',
    secao: 'Vendas',
    telas: ['vendas-sicweb', 'vendas'],
    palavras: 'venda antiga sicweb historico consulta cliente produto numero itens pagamento',
    texto: `
Em **Vendas**, clique em **Antigas (SicWeb)** (só administrador). É o histórico de vendas desde 2008, só para consulta.
- Busque por **cliente**, **produto ou serviço** ou **número da venda**. Com várias palavras, todas precisam aparecer.
- Use o **Período** para limitar as datas.
- No alto aparecem a quantidade e o valor de todas as vendas encontradas. Ao buscar um produto, o valor é o das vendas inteiras que têm esse produto.
- Clique na venda para ver os **itens** e o **pagamento**. Vendas antigas podem não ter pagamento registrado.
- As vendas de um cliente também ficam na aba **Vendas** do cadastro dele.
`,
    veja: ['relatorio-vendas'],
  },

  // ───────────── Equipe ─────────────
  {
    id: 'colaboradores',
    titulo: 'Cadastrar um funcionário',
    secao: 'Equipe e acessos',
    telas: ['equipe'],
    palavras: 'tecnico colaborador funcionario mecanico cor contratar',
    texto: `
1. No menu, clique em **Equipe**, aba **Funcionários**.
2. Clique em **Novo funcionário**.
3. Preencha **Nome completo** e escolha o **Cargo**. Se o cargo não existir, crie antes em **Cadastros > Cargos**.
4. Escolha a **Cor na linha do tempo** e preencha telefone e e-mail.
5. Em **Login de acesso ao app**, ligue o login do técnico. Sem login, ele aparece na agenda mas não usa o app.
6. Clique em **Salvar**.
- Quem tem cargo da categoria **Atende em campo** aparece na linha do tempo e na escolha do técnico.
- Para criar o login, use a aba **Usuários e acessos** (só o administrador).
- Funcionário que saiu da empresa: desmarque **Ativo**. O histórico de atendimentos e avaliações continua.
`,
    veja: ['cargos', 'dados-pessoais'],
  },
  {
    id: 'dados-pessoais',
    titulo: 'Dados pessoais do funcionário (CPF, endereço, carteira de trabalho)',
    secao: 'Equipe e acessos',
    telas: ['equipe'],
    palavras: 'cpf rg endereco ctps carteira trabalho pis nis admissao nascimento cft registro lgpd',
    texto: `
Só o **administrador** vê e preenche estes dados. O escritório e o técnico não enxergam (LGPD).
1. Em **Equipe > Funcionários**, clique no funcionário.
2. Na parte **Dados pessoais**, preencha o que tiver: CPF, RG, nascimento, admissão, PIS/NIS, carteira de trabalho, registro profissional e endereço.
3. Digite o **CEP** para a rua, o bairro e a cidade virem preenchidos.
4. Clique em **Salvar**.
- **Carteira de trabalho digital** (desde 2019): o número é o próprio CPF. Deixe número e série em branco.
- **Registro profissional**: por exemplo, o CFT do responsável técnico, usado no PMOC.
- O CPF é conferido ao salvar e não pode se repetir entre funcionários.
`,
  },
  {
    id: 'cargos',
    titulo: 'Cadastro de cargos',
    secao: 'Cadastros',
    telas: ['cadastros', 'equipe'],
    palavras: 'cargo funcao mecanico refrigeracao ajudante eletricista categoria',
    texto: `
1. No menu, clique em **Cadastros > Cargos**.
2. Clique em **Novo cargo** e dê o nome (ex.: "Mecânico de Refrigeração", "Ajudante", "Eletricista").
3. Escolha a **Categoria**:
- **Atende em campo**: aparece na linha do tempo, na agenda e nos relatórios de técnicos.
- **Atende na oficina**: trabalha na oficina da loja. Não aparece na linha do tempo nem nos relatórios de técnicos.
- **Auxiliar**, **Supervisão** ou **Administrativo**: não recebe atividades próprias.
4. Clique em **Salvar**. O cargo passa a aparecer no cadastro do funcionário.
- Mudar a categoria de um cargo muda todos os funcionários dele.
- Cargo que não se usa mais: desmarque **Ativo**. Só dá para excluir cargo sem funcionários (e só o administrador).
`,
    veja: ['colaboradores'],
  },
  {
    id: 'usuarios',
    titulo: 'Criar usuário, bloquear ou redefinir senha (administrador)',
    secao: 'Equipe e acessos',
    telas: ['equipe'],
    palavras: 'usuario login acesso senha bloquear permissao papel',
    texto: `
Só o administrador vê a aba **Usuários e acessos** em **Equipe**.
1. Clique em **Novo usuário**.
2. Preencha **Nome**, **E-mail** (é o login), **Papel** e, para técnico, o **Colaborador ligado a este login**.
3. Defina a **Senha temporária**, clique em **Criar usuário** e passe a senha para a pessoa. Ela não aparece de novo.
Papéis:
- **Administrador**: tudo, inclusive excluir.
- **Escritório**: clientes, OS, agenda e relatórios.
- **Técnico**: só o app de campo, com as próprias atividades.
- **Oficina**: só a tela **Oficina**. Não vê clientes, OS nem telefones.
- **Bloquear**: abra o usuário e desmarque **Ativo**.
- **Esqueceu a senha**: abra o usuário e clique em **Redefinir senha**.
`,
  },

  // ───────────── Configurações ─────────────
  {
    id: 'dados-empresa',
    titulo: 'Dados da empresa: nome, logo, CNPJ, endereço e PIX (administrador)',
    secao: 'Configurações',
    telas: ['configuracoes', 'geral'],
    palavras: 'configuracoes empresa logo logotipo cnpj razao social endereco pix chave telefone whatsapp site inscricao',
    texto: `
Em **Configurações** (só o administrador) ficam os dados da sua empresa. Preencha uma vez e clique em **Salvar**.
- **Logo**: clique em **Enviar logo** e escolha um PNG, JPG ou WEBP (PNG com fundo transparente fica melhor). Ela aparece no menu, no login, no app dos técnicos e na página de avaliação. A logo nova só vale depois de **Salvar**.
- **Identificação**: nome fantasia (como os clientes conhecem a empresa), razão social, CNPJ e inscrições.
- **Contato**: telefone, WhatsApp, e-mail e site.
- **Endereço**: digite o **CEP** e a rua, o bairro e a cidade vêm sozinhos. O endereço também é o ponto de saída dos técnicos no **Sugerir roteiro** e o local da previsão do tempo da Linha do Tempo.
- **Chave PIX**: escolha o **Tipo** (CNPJ, CPF, e-mail, celular ou chave aleatória), digite a **Chave** e o **Nome do titular**. Só os usuários do sistema veem a chave; ela não aparece em páginas públicas.
> Campo deixado em branco usa o padrão do sistema. Os outros usuários veem a troca ao abrir o sistema de novo.
! O CNPJ e a chave PIX são conferidos antes de salvar. Se aparecer aviso, confira os números.
`,
  },

  // ───────────── Dúvidas comuns ─────────────
  {
    id: 'tecnico-nao-recebeu',
    titulo: 'O técnico não viu a atividade nova',
    secao: 'Dúvidas comuns',
    telas: ['linha-do-tempo', 'os', 'geral'],
    palavras: 'notificacao aviso celular nao chegou push',
    texto: `
- O app de campo mostra só as atividades de **hoje**. Atividade de amanhã aparece amanhã.
- Com o app aberto, a atividade nova aparece destacada com bipe. Com o app fechado, chega uma notificação, se o técnico ativou.
- Em celular Xiaomi, libere o Chrome em bateria "Sem restrições" e em "Início automático".
- Peça ao técnico para fechar e abrir o app de novo.
- Confira se a atividade está no **técnico certo** e na **data certa**.
`,
  },
  {
    id: 'um-aparelho',
    titulo: '"Login usado em 2 aparelhos" e técnico que saiu sozinho do app',
    secao: 'Dúvidas comuns',
    telas: ['mapa', 'equipe', 'geral'],
    palavras: 'senha compartilhada dois celulares aparelho saiu deslogou login outro celular seguranca',
    texto: `
Cada técnico usa o sistema em **um celular só**. Quando ele entra num celular novo, o aparelho anterior sai sozinho em até 1 minuto, com o aviso "Seu login foi aberto em outro aparelho".
- No **Mapa**, o alerta **Login usado em 2 aparelhos nas últimas 24 h** aparece ao lado do técnico.
- Se ele **trocou de celular** ou reinstalou o app, o alerta é normal e some em 24 horas.
- Se **não** trocou, a senha pode ter sido passada para outra pessoa:
1. Fale com o técnico.
2. O administrador troca a senha em **Equipe > Usuários e acessos**, abrindo o usuário e clicando em **Redefinir senha**.
3. Passe a senha nova só para o técnico.
! O navegador (Chrome) e o app Split Control no mesmo celular contam como **dois aparelhos**. O técnico deve usar só o app.
`,
  },
  {
    id: 'sem-internet-tecnico',
    titulo: 'Técnico sem internet no local',
    secao: 'Dúvidas comuns',
    telas: ['geral', 'mapa'],
    palavras: 'sem sinal offline internet fila pendente',
    texto: `
O app de campo funciona sem sinal: iniciar, concluir e as fotos ficam guardados no celular e sobem sozinhos quando a internet volta.
- Até subir, o escritório não vê a mudança. A OS e o Mapa podem parecer atrasados.
- Os formulários precisam de internet.
`,
  },
  {
    id: 'nao-acho',
    titulo: 'Não encontro uma tela ou um botão',
    secao: 'Dúvidas comuns',
    telas: ['geral'],
    palavras: 'sumiu nao aparece permissao acesso restrito',
    texto: `
- Algumas telas e botões aparecem só para certos papéis. Excluir foto, excluir etiqueta e a aba de usuários são só do administrador.
- Se aparecer **Acesso restrito**, seu usuário não tem permissão para aquela tela.
- No celular, o menu fica escondido no ícone ☰.
- Se uma tela parecer desatualizada, aperte **F5** para recarregar.
`,
  },

  // ───────────── Vendas (catálogo e orçamentos ligados ao banco em 2026-11-25) ─────────────
  {
    id: 'catalogo-como-funciona',
    titulo: 'Catálogo de produtos e serviços',
    secao: 'Vendas',
    telas: ['catalogo'],
    palavras: 'catalogo produto servico preco codigo barras estoque inativar reativar duplicar frequente fabricante custo',
    texto: `
Cada item do catálogo é **Produto** (sai na nota de produto, NFC-e ou NF-e) ou **Serviço** (sai na NFS-e). O orçamento e a venda separam os dois sozinhos.
- **Novo item**: código, nome, tipo, unidade, categoria, **Preço de venda (R$)**, **Fabricante** e **Observações (uso interno)**. O campo **Custo (R$)** só aparece para quem tem acesso financeiro completo.
- Abas **Todos**, **Produtos**, **Serviços** e **Inativos**, e o filtro de categoria. A busca acha por código, código de barras, nome, categoria, fabricante ou observação, sem acento.
- Na linha do item: o lápis edita, **Duplicar** copia e **Inativar** tira o item das buscas do orçamento e da venda. Item nunca se exclui (pode já estar em orçamentos); **Reativar** traz de volta.
- **Item frequente** vira atalho na Nova venda.
- O código não pode repetir (maiúsculas e minúsculas contam como iguais).
! **Não use "mão de obra" nem "M.O"** no nome do item nem na descrição de notas: a contabilidade orientou, por causa do Simples Nacional. Escreva o serviço ("Instalação de ...", "Serviço de ...").
- Para serviço sem item próprio, use **Serviço de manutenção e conserto de ar-condicionado** ou **Serviço de instalação de ar-condicionado**. São separados porque o código da nota de serviço é diferente.
- Quando o preço de venda muda, o sistema guarda a data do reajuste.
- **Controla estoque** (só produto): o saldo passa a ser contado. O **Estoque atual** aparece só para leitura: ele muda pela nota de compra, pela venda, por ajuste ou pela contagem (menu **Estoque**). O **Estoque mínimo** pode ser mudado aqui.
`,
    veja: ['catalogo-revisar-tipos', 'catalogo-dados-fiscais', 'estoque-como-funciona'],
  },
  {
    id: 'catalogo-revisar-tipos',
    titulo: 'Revisar tipos: produto que na verdade é serviço',
    secao: 'Vendas',
    telas: ['catalogo'],
    palavras: 'revisar tipos mao de obra m.o instalacao converter servico',
    texto: `
O botão **Revisar tipos (N)** aparece quando há produtos com nome de serviço (instalação, manutenção, visita ou os antigos "M.O ...").
1. Clique em **Revisar tipos**: a lista já vem toda marcada.
2. Desmarque o que for produto de verdade.
3. Clique em **Converter em Serviço**.
- A unidade "UN" vira "SRV". Os códigos da NFS-e ficam em branco até serem preenchidos em **Dados fiscais** do item.
`,
    veja: ['catalogo-dados-fiscais'],
  },
  {
    id: 'catalogo-dados-fiscais',
    titulo: 'Dados fiscais do item',
    secao: 'Vendas',
    telas: ['catalogo'],
    palavras: 'ncm cfop csosn origem codigo de servico tributacao nacional nbs indicador operacao nfse nfce nfe fiscal nota',
    texto: `
Ficam em **Dados fiscais**, no cadastro do item.
- **Produto**: NCM (8 dígitos), **CFOP**, **CSOSN** (no item novo vêm sugeridos 5102 e 102, Simples Nacional), **Origem da mercadoria** e **Unidade tributável**. No item que já existe, campo em branco continua em branco.
- **Serviço** (NFS-e): **Tributação nacional** (6 dígitos), **NBS** (9 dígitos), **Indicador da operação** (6 dígitos) e **Descrição para a NFS-e**. Serviço sem os três códigos não emite NFS-e.
  - Instalação e desinstalação: 14.06.01, NBS 1.0106.32.00, indicador 020201.
  - Manutenção, limpeza, carga de gás, conserto e visita: 14.01.01, NBS 1.0106.32.00, indicador 050102.
  - Andaime, elétrica, tubulação, placa, cortina de ar e sistema central: aguardando o contador.
- O triângulo amarelo na lista avisa que falta dado fiscal.
- Produto **sem NCM** não emite NFC-e/NF-e. A Configuração fiscal lista quais faltam. Produto sem CSOSN usa o CSOSN padrão da Configuração fiscal.
! A NFS-e usa a alíquota do Simples do mês (Configuração fiscal), não uma alíquota por item.
`,
    veja: ['configuracao-fiscal', 'nfse-emitir', 'nfce-nfe-emitir'],
  },
  {
    id: 'orcamentos-lista',
    titulo: 'Lista de orçamentos e situações',
    secao: 'Vendas',
    telas: ['orcamentos'],
    palavras: 'orcamento lista situacao rascunho enviado aprovado recusado convertido vencido filtro periodo vendedor',
    texto: `
- Situações: **Rascunho** (ainda não foi ao cliente), **Enviado**, **Aprovado**, **Recusado**, **Convertido** (virou venda ou OS) e **Vencido** (enviado com a validade passada).
- Filtros: situação, vendedor, **Produtos e serviços** / **Com serviço** / **Com produto** e o **Período** (data em que o orçamento foi feito).
- A busca acha por número, cliente, contato, vendedor ou nome de item.
- A numeração vai de **ORC-30001** em diante (o SicWeb parou no 28.092: os números nunca se cruzam).
- O total no rodapé soma os orçamentos do filtro.
`,
    veja: ['orcamento-criar'],
  },
  {
    id: 'orcamento-criar',
    titulo: 'Fazer um orçamento',
    secao: 'Vendas',
    telas: ['orcamentos', 'orcamento'],
    palavras: 'novo orcamento item avulso desconto frete validade condicao pagamento textos padrao observacoes vendedor',
    texto: `
1. **Novo orçamento**.
2. **Cliente**: busque pelo nome, CPF/CNPJ ou telefone (setas ↓/↑ e Enter) ou marque **Consumidor final**. O endereço vem do cadastro.
3. **Contato**, **Telefone / WhatsApp** e **Vendedor(a)** (já vem você).
4. **Itens**: na linha de inclusão, digite primeiro a **quantidade** (vazio = 1) e tecle Enter; depois digite código ou nome, escolha com ↓/↑ e Enter. O cursor volta para a quantidade. **Item avulso** para o que não está no catálogo.
5. **Validade (dias)** (padrão 10), **Desconto geral (R$)**, **Frete (R$)** e **Condição de pagamento**.
6. **Observações**: **Textos padrão** insere as observações prontas. **Observações internas (só o escritório)** nunca vão para o cliente.
7. **Salvar**.
- O sistema refaz as contas de cada item e do total ao salvar.
- As observações prontas se cadastram em **Textos padrão**, na lista de orçamentos.
`,
    veja: ['orcamento-enviar-aprovar', 'setas-teclado'],
  },
  {
    id: 'orcamento-enviar-aprovar',
    titulo: 'Enviar pelo WhatsApp e aprovação do cliente',
    secao: 'Vendas',
    telas: ['orcamento'],
    palavras: 'whatsapp link aprovar aprovacao cliente registrar resposta recusado pdf imprimir novo link',
    texto: `
- **Enviar pelo WhatsApp** abre a conversa com o link do orçamento. Ele passa a **Enviado** e a validade conta a partir de hoje.
- O cliente abre o link sem senha, vê o orçamento, pode **Salvar em PDF / Imprimir** e aprova em **Aprovar orçamento**, digitando o nome. O orçamento fica **Aprovado** e o histórico registra quem aprovou.
- Orçamento vencido não se aprova pelo link: o cliente vê o aviso para falar com a BRV.
- Resposta por telefone, WhatsApp ou pessoalmente: **Registrar resposta** (Aprovado ou Recusado, canal e observação).
- **Novo link** troca o link; o anterior para de abrir.
- **Imprimir / PDF** gera a folha A4.
- Quando o cliente aprova pelo link, quem está com o sistema aberto recebe um aviso na tela (veja "Aviso de orçamento aprovado").
`,
    veja: ['orcamento-aviso-aprovado', 'orcamento-alterar', 'orcamento-converter'],
  },
  {
    id: 'orcamento-aviso-aprovado',
    titulo: 'Aviso de orçamento aprovado',
    secao: 'Vendas',
    telas: ['dashboard', 'orcamentos', 'orcamento'],
    palavras: 'aviso notificacao alerta aprovado aprovou cliente link bipe som dashboard',
    texto: `
Quando o cliente aprova o orçamento pelo link, todo vendedor (e o administrador) que estiver com o Split Control aberto recebe um aviso no canto de baixo da tela, em qualquer página:
- O aviso mostra o número, o cliente, o valor e a hora, toca um bipe e fica na tela até você fechar. Com a aba do navegador em segundo plano, o título da aba também avisa.
- **Abrir orçamento** leva direto a ele, para gerar a OS ou a venda.
- Quem estava com o sistema fechado vê no **Dashboard**, no cartão **Orçamentos aprovados**: os aprovados que ainda não viraram OS nem venda. Clique numa linha para abrir.
- Aprovação registrada pelo escritório (**Registrar resposta**) não gera aviso, porque quem registrou já sabe; ela aparece no cartão do Dashboard.
- O navegador só toca o bipe depois que você clicou em alguma coisa na página.
`,
    veja: ['orcamento-enviar-aprovar', 'orcamento-converter'],
  },
  {
    id: 'orcamento-alterar',
    titulo: 'Alterar, duplicar ou excluir um orçamento',
    secao: 'Vendas',
    telas: ['orcamento'],
    palavras: 'reabrir editar duplicar excluir anotar historico',
    texto: `
- Orçamento enviado ou aprovado não se altera: **Reabrir para editar** volta para rascunho e troca o link (o que o cliente recebeu para de abrir).
- Orçamento convertido não reabre: use **Duplicar**, que cria outro número em rascunho com os mesmos itens.
- **Excluir** só existe no rascunho.
- **Anotar** grava uma nota no **Histórico** (quem e quando). O histórico também registra criação, envio, respostas e conversões.
`,
  },
  {
    id: 'orcamento-converter',
    titulo: 'Converter em venda ou gerar OS',
    secao: 'Vendas',
    telas: ['orcamento'],
    palavras: 'gerar os ordem de servico converter venda convertido agendar cobrar receber pagar depois do servico',
    texto: `
- **Gerar OS** cria uma OS agendada, ainda sem atividade, com os serviços na **Solicitação do cliente**. Depois agende o técnico pela **Linha do tempo** (Nova atividade).
- O tipo de serviço da OS sai do nome dos serviços: instalação, manutenção ou desinstalação, de split ou de janela conforme o item, e entre os parecidos o mais usado (ex.: "Instalação de ar-condicionado split" vira **Instalação de Split**). Confira na OS e troque se precisar.
- Precisa de cliente cadastrado (Consumidor final não tem OS) e de pelo menos um item de serviço.
- **Converter em venda** abre a Nova venda já com os itens do orçamento, para receber do cliente.
- **Convertido** quer dizer que o orçamento já virou OS ou venda: os itens e valores ficam só para consulta, mas os dois caminhos continuam:
  - **Orçamento → OS → o técnico faz o serviço → o cliente paga**: abra o orçamento e clique em **Converter em venda**. A venda fica ligada à OS.
  - **Cliente paga antes do serviço**: faça a venda e depois **Gerar OS**; a venda passa a apontar para a OS.
- Cada orçamento vira uma venda e uma OS, no máximo. Se a venda for cancelada, o orçamento pode virar venda de novo.
`,
    veja: ['criar-os'],
  },
  {
    id: 'venda-nova',
    titulo: 'Fazer uma venda',
    secao: 'Vendas',
    telas: ['vendas', 'venda'],
    palavras: 'nova venda balcao pdv carrinho pagamento pix cartao dinheiro troco parcelas maquininha a receber consumidor final cpf na nota frete desconto',
    texto: `
1. **Nova venda**.
2. Inclua os itens: digite a **quantidade** (vazio = 1), Enter, e depois o código ou o nome. Com o leitor, é só ler o código de barras no próprio campo da quantidade (entra 1 unidade; para várias, leia de novo ou mude a quantidade na linha). **Item avulso** para o que não está no catálogo.
3. **Cliente**: vazio é **Consumidor final**; para pôr o CPF ou CNPJ na nota, use **CPF/CNPJ na nota**.
4. **Pagamento**: use os atalhos de forma de pagamento ou **Adicionar forma** para dividir. No cartão escolha a **Maquininha** e as **Parcelas** (aparecem só as parcelas com taxa cadastrada na maquininha); no PIX, boleto, transferência ou cheque, a **Conta de destino**; no dinheiro, informe o **Recebido (R$)** e veja o troco.
5. **Concluir venda**.
- Venda sem pagamento (**A receber**) ou paga em parte exige cliente cadastrado.
- Registrar pagamento exige acesso financeiro (caixa ou completo). Desconto acima de **10%** exige acesso completo.
- Venda que vem de orçamento traz os itens, o desconto e o frete, e o orçamento fica **Convertido**.
- A venda **baixa o estoque** dos produtos que controlam estoque; cancelar a venda devolve. Falta de saldo não impede a venda (o saldo fica negativo).
`,
    veja: ['venda-receber-cancelar', 'venda-notas', 'setas-teclado'],
  },
  {
    id: 'venda-lista',
    titulo: 'Lista de vendas',
    secao: 'Vendas',
    telas: ['vendas'],
    palavras: 'lista vendas filtro periodo a receber canceladas situacao forma origem nota',
    texto: `
- Abas **Todas**, **A receber** e **Canceladas**; filtros por situação, forma de pagamento, origem, notas e **Período**. A origem **Placa** é a venda gerada pelo recebimento de uma placa (Placas > placa > Recebimento e nota fiscal).
- A busca acha por número, cliente, vendedor, item, orçamento, OS ou número da nota.
- A numeração vai de **VND-30001** em diante.
- As vendas feitas no SicWeb não entram nesta lista: ficam na aba **Vendas** do cadastro do cliente.
`,
    veja: ['venda-nova', 'vendas-cliente'],
  },
  {
    id: 'venda-receber-cancelar',
    titulo: 'Receber o saldo ou cancelar uma venda',
    secao: 'Vendas',
    telas: ['venda'],
    palavras: 'receber saldo parcial cancelar venda estorno motivo recibo imprimir',
    texto: `
- **Receber saldo**: informe uma ou mais formas de pagamento. Pode usar a data de um dia anterior; data futura não é aceita.
- **Cancelar venda** (só acesso financeiro completo): pede o motivo e estorna os lançamentos. Os pagamentos continuam no histórico.
- Venda com nota registrada só cancela depois de a nota ser cancelada.
- O orçamento de uma venda cancelada continua **Convertido**: para vender de novo, **Duplicar** o orçamento ou fazer **Nova venda**.
- **Recibo** abre a folha para imprimir.
! Pagamento no cartão entra na conta no dia útil seguinte (feriado não é considerado), com a taxa da maquininha lançada como tarifa.
`,
    veja: ['venda-nova', 'financeiro-cadastros'],
  },
  {
    id: 'venda-notas',
    titulo: 'Notas fiscais da venda',
    secao: 'Vendas',
    telas: ['venda'],
    palavras: 'nota fiscal nfce nfe nfse registrar numero portal preparar cancelar nota produtos servicos',
    texto: `
Uma venda com produtos e serviços tem **duas notas**: produtos em NFC-e ou NF-e, serviços em NFS-e.
- **Serviços (NFS-e)**: com a emissão ligada em **Configuração fiscal**, o botão **Emitir NFS-e** emite pelo sistema (veja "Emitir a NFS-e pelo sistema"). Sem ela, **Preparar para o portal** mostra tomador, descrição e valor, com botão **Copiar** em cada um; depois de emitir no portal, informe o número e clique em **Registrar NFS-e**.
- **Produtos (NFC-e ou NF-e)**: escolha o modelo no cartão. Com a emissão de produtos ligada em **Configuração fiscal**, o botão **Emitir NFC-e** (ou **Emitir NF-e**) emite pelo sistema (veja "Emitir a NFC-e ou a NF-e pelo sistema"). Sem ela, emita no emissor atual e clique em **Registrar número da nota**.
- **Emitir as duas notas**: com as duas emissões ligadas e as duas notas pendentes, a faixa azul acima dos cartões emite produtos e serviços de uma vez, com um resumo só.
- O desconto geral é repartido entre as duas notas e o frete vai na de produtos: somadas, dão o total da venda.
- **Cancelar nota** (acesso completo): a nota emitida pelo sistema é cancelada na prefeitura ou na SEFAZ; a nota registrada à mão só é marcada como cancelada (o cancelamento fiscal é feito onde ela foi emitida).
`,
    veja: ['nfse-emitir', 'nfce-nfe-emitir', 'venda-receber-cancelar', 'notas-fiscais-contador'],
  },
  {
    id: 'nfse-emitir',
    titulo: 'Emitir a NFS-e pelo sistema',
    secao: 'Vendas',
    telas: ['venda', 'vendas'],
    palavras: 'nfse nota de servico emitir focus prefeitura homologacao teste atualizar situacao cancelar codigo verificacao pdf danfse recusada',
    texto: `
1. Na venda, aba das notas, cartão **Serviços (NFS-e)**: clique em **Emitir NFS-e**.
2. Confira o resumo: tomador, endereço, valor, competência (dia da venda), código do serviço, alíquota do Simples e descrição.
   - Em vermelho, o que impede a emissão (por exemplo, serviço sem código fiscal no catálogo ou falta da alíquota do mês).
   - Em amarelo, avisos (por exemplo, cliente sem CPF/CNPJ: a nota sai sem identificar o tomador).
3. **Confirmar e emitir**. Em poucos segundos a nota volta **Emitida**, com número, código de verificação e o **PDF**.
- **Emitindo**: a prefeitura ainda está processando. Clique em **Atualizar situação** depois de alguns instantes. Enquanto isso, a venda não pode ser cancelada.
- **Com erro**: a mensagem da prefeitura aparece no cartão. Corrija (cadastro do cliente, catálogo ou Configuração fiscal) e clique em **Tentar de novo**: sai com um número de DPS novo.
- **Cancelar nota** (acesso completo): pede o motivo, de 15 a 255 caracteres, e cancela na prefeitura.
- **Instalação** (serviço ligado ao imóvel): com IBS/CBS, a nota leva o endereço do local do serviço. A venda precisa de cliente com endereço completo (CEP, rua e bairro); venda de balcão sem endereço não emite NFS-e de instalação.
- Uma venda sai com **uma NFS-e**. Se ela tiver serviços com códigos diferentes (instalação e manutenção), emita pelo portal ou faça duas vendas.
- O texto da nota usa a **Descrição para a NFS-e** do catálogo (ou o nome do item) e termina com o número da venda e da OS.
! Com a configuração em **homologação**, a nota é de TESTE e não tem valor fiscal (aparece um aviso amarelo no cartão).
`,
    veja: ['configuracao-fiscal', 'catalogo-dados-fiscais'],
  },
  {
    id: 'nfce-nfe-emitir',
    titulo: 'Emitir a NFC-e ou a NF-e pelo sistema',
    secao: 'Vendas',
    telas: ['venda', 'vendas'],
    palavras: 'nfce nfe nota de produto cupom danfe danfce sefaz emitir focus homologacao chave de acesso ncm cancelar 30 minutos 24 horas recusada rejeitada',
    texto: `
1. Na venda, aba das notas, cartão **Produtos**: escolha **NFC-e** (consumidor, balcão) ou **NF-e** (empresa, ou quando o cliente pede) e clique em **Emitir NFC-e** / **Emitir NF-e**.
2. Confira o resumo: destinatário, endereço (só na NF-e), itens com NCM, quantidade e valor, formas de pagamento e se vai IBS/CBS.
   - Em vermelho, o que impede a emissão. Exemplos: produto sem NCM no catálogo, produto avulso (não tem NCM), CPF/CNPJ incompleto, NF-e sem CPF/CNPJ ou sem endereço completo, cliente de outro estado.
   - Em amarelo, avisos. Exemplo: cliente com CNPJ numa NFC-e (confira se não é caso de NF-e).
3. **Confirmar e emitir**. A NFC-e volta na hora; a NF-e leva alguns segundos. Emitida, o cartão mostra número, série, **chave de acesso** (com **Copiar**), o **PDF** (DANFE/DANFCe) e o **XML**.
- **Emitindo**: a SEFAZ ainda está processando. Clique em **Atualizar situação** depois de alguns instantes. Enquanto isso, a venda não pode ser cancelada.
- **Com erro**: a mensagem da SEFAZ aparece no cartão. Corrija (catálogo, cadastro do cliente ou Configuração fiscal) e clique em **Tentar de novo**. Dá para trocar de NFC-e para NF-e antes de tentar de novo.
- A parte da venda ainda não paga vai na nota como **a receber**.
- NFC-e de R$ 10.000,00 ou mais exige CPF/CNPJ do cliente.
- **Cancelar nota** (acesso completo): pede o motivo (15 a 255 caracteres). A SEFAZ só aceita cancelar a **NFC-e até 30 minutos** e a **NF-e até 24 horas** depois de autorizada; depois disso, fale com o contador.
! Com a configuração em **homologação**, a nota é de TESTE e não tem valor fiscal. A numeração (série) e o CSC da NFC-e ficam no painel da Focus NFe.
`,
    veja: ['venda-notas', 'configuracao-fiscal', 'catalogo-dados-fiscais'],
  },
  {
    id: 'configuracao-fiscal',
    titulo: 'Configuração fiscal (notas)',
    secao: 'Vendas',
    telas: ['configuracao-fiscal', 'vendas'],
    palavras: 'configuracao fiscal nfse nfce nfe focus aliquota simples efetiva mes cnpj inscricao municipal serie dps homologacao producao ibs cbs cst cclasstrib natureza operacao csosn pis cofins pix ncm',
    texto: `
Em **Vendas > Configuração fiscal** (administrador e acesso financeiro completo).
- **Alíquota efetiva do Simples**: o contador manda todo mês. Escolha o mês, digite a alíquota (ex.: 7,97) e **Gravar**. Sem a alíquota do mês da venda, a NFS-e não sai. Quem tem acesso financeiro completo grava e corrige.
- **Empresa, ambiente e NFS-e** (só o administrador): liga ou desliga a emissão da NFS-e, escolhe **Homologação** (teste) ou **Produção** (vale para todas as notas), CNPJ, inscrição municipal (opcional: em branco, a nota vai sem ela, para quando o Emissor Nacional não a tem cadastrada), município (Niterói = 3303302) e a série da DPS.
- **Simples Nacional e IBS/CBS**: valores combinados com o contador (ME/EPP, tudo pelo Simples, CST 000, cClassTrib 000001). IBS/CBS vão nas notas com competência a partir da data informada (01/03/2027 para o Simples, conforme a Receita).
- **Emissão da NFC-e e da NF-e** (só o administrador): liga ou desliga a emissão de produtos, natureza da operação, **CSOSN padrão** (102 no Simples), **CST de PIS/COFINS** (49), como o **PIX** aparece na nota, a data a partir da qual vai **IBS/CBS** nos produtos (01/03/2027) com as três alíquotas, e o texto que vai em toda nota de produto.
- **Serviços sem código fiscal** e **Produtos sem NCM**: as listas mostram o que ainda não emite. Preencha no **Catálogo**.
! Comece sempre em **Homologação**. Só passe para **Produção** depois de emitir e cancelar notas de teste sem problema. O certificado digital fica no painel da Focus NFe, nunca no sistema.
`,
    veja: ['nfse-emitir', 'nfce-nfe-emitir', 'catalogo-dados-fiscais'],
  },
  {
    id: 'financeiro-visao-geral',
    titulo: 'Visão geral do Financeiro',
    secao: 'Financeiro',
    telas: ['financeiro'],
    palavras: 'visao geral resumo saldo contas recebido hoje mes periodo grafico maquininha cartao a cair a receber fiado',
    texto: `
- **Saldos das contas** (acesso completo): o que há em cada conta até hoje. Clique numa conta para ver o extrato.
- **Recebido hoje** e **no período**: o que os clientes pagaram, por forma. Venda no cartão conta no dia da compra, mesmo que o dinheiro caia depois. Venda cancelada não conta; transferência, reforço e retirada também não.
- **Maquininhas (a liquidar)**: cartão que ainda vai cair no banco, já sem a taxa, com a próxima data. Ainda não está no saldo.
- **Vendas a receber**: as mais antigas com saldo em aberto. **Receber** registra o pagamento.
- Quem tem acesso **caixa** vê o recebido hoje, as vendas a receber e o atalho do Caixa.
- Recebimento sem venda não se lança aqui: faça a **venda de balcão**.
`,
    veja: ['financeiro-caixa', 'financeiro-movimentos'],
  },
  {
    id: 'financeiro-caixa',
    titulo: 'Caixa da loja: abrir, lançar e fechar',
    secao: 'Financeiro',
    telas: ['financeiro-caixa', 'venda'],
    palavras: 'caixa abrir fechar gaveta dinheiro reforco retirada sangria suprimento diferenca falta sobra troco fechamento',
    texto: `
É o dinheiro em espécie da gaveta. Abre quem tem acesso **caixa** ou **completo**; há **um caixa aberto por vez**.
1. **Abrir caixa**, antes da primeira venda: conte a gaveta e digite o valor. O sistema mostra quanto espera; se for diferente, escreva o motivo. Na primeira abertura, o valor contado vira o saldo inicial.
2. Com o caixa aberto, **venda em dinheiro** e **cancelamento** aparecem sozinhos na lista. Não lance de novo. No troco, entra só o valor da venda.
3. **Reforço** é dinheiro que você coloca na gaveta (ex.: troco). **Retirada (sangria)** é o que sai (ex.: depósito no banco, compra pequena). Os dois pedem o motivo.
4. **Fechar caixa**, no fim do dia: conte a gaveta e digite o valor. Se não bater, a justificativa é obrigatória.
- PIX, cartão e cheque não passam pelo caixa.
- Diferença na abertura ou no fechamento gera um **ajuste**, para o saldo do Caixa BRV ficar igual à gaveta.
- Recebimento lançado com data anterior não entra no caixa aberto.
- Reforço, retirada e ajuste não contam como receita nem despesa.
- **Depósito no banco** não é retirada: quem tem acesso completo usa **Movimentos > Transferir**, que tira do caixa e põe no banco. Fazer os dois tira o dinheiro duas vezes.
! Lançamento não se edita nem se apaga. Errou um reforço? Faça uma retirada do mesmo valor, com o motivo.
`,
    veja: ['venda-nova', 'financeiro-cadastros'],
  },
  {
    id: 'financeiro-movimentos',
    titulo: 'Movimentos: extrato, lançamentos, transferência e estorno',
    secao: 'Financeiro',
    telas: ['financeiro-movimentos'],
    palavras: 'extrato movimentos saldo conta lancamento avulso despesa receita pagar conta de luz transferir transferencia deposito estorno estornar exportar csv previsto cartao',
    texto: `
Todo o dinheiro que entra e sai das contas, só para o acesso **completo**. Escolha uma conta no filtro para ver o **saldo linha a linha**.
- **Lançamento avulso**: despesa ou receita que não é venda (ex.: energia da loja). Informe data, valor, conta, categoria, forma e descrição; o fornecedor é opcional.
- **Transferir**: dinheiro entre contas da empresa, como o **depósito do caixa no banco**. Não é receita nem despesa. Não faça também a retirada no Caixa.
- Na conta **Caixa BRV** a forma é sempre dinheiro e a data é a de hoje; a saída não pode passar do saldo. Nos bancos, a data não pode ser futura.
- **Previsto**: venda no cartão que ainda vai cair no banco. Só entra no saldo atual no dia.
- **Exportar CSV** baixa o que está filtrado.
**Estorno.** Nada se edita nem se apaga: o **Estornar** cria o lançamento contrário, com o motivo, uma única vez. Na transferência, as duas contas voltam.
- **Pela venda**: para desfazer, cancele a venda.
- **No Caixa** (reforço, retirada, ajuste): corrija com um reforço ou uma retirada.
! Despesa paga com dinheiro da gaveta: registre **uma vez só**. Pelo lançamento avulso ela fica com categoria; pela retirada do Caixa, não.
`,
    veja: ['financeiro-caixa', 'financeiro-cadastros'],
  },
  {
    id: 'financeiro-cadastros',
    titulo: 'Contas, maquininhas, categorias e fornecedores',
    secao: 'Financeiro',
    telas: ['financeiro-cadastros', 'venda'],
    palavras: 'conta banco caixa saldo inicial maquininha taxa debito credito parcelado prazo categoria fornecedor',
    texto: `
Ficam nos cadastros do Financeiro, só para o acesso completo. Nada se exclui: desative o que não usar.
- **Contas**: dinheiro vai para a conta do tipo caixa; PIX, boleto, transferência e cheque, para um banco.
- **Maquininhas**: **Conta de liquidação**, **Prazo (dias úteis)** e as taxas de débito, crédito à vista e de cada número de parcelas. Na venda, o crédito só oferece as parcelas com taxa preenchida: deixe em 0 as que a loja não faz (ex.: acima de 3x).
! As maquininhas começam com **taxa zero**. Cadastre as taxas reais antes de registrar vendas no cartão: a venda já lançada não é recalculada.
`,
    veja: ['venda-nova'],
  },
  {
    id: 'contas-pagar',
    titulo: 'Contas a pagar: cadastrar, pagar e estornar',
    secao: 'Financeiro',
    telas: ['financeiro-contas-pagar', 'financeiro'],
    palavras: 'contas a pagar boleto fornecedor vencimento vencida pagar parcela parcelada repetir todo mes aluguel luz agua internet estornar cancelar juros multa desconto',
    texto: `
Em **Financeiro > Contas a pagar**, só para o acesso **completo**. As parcelas das notas de compra caem aqui sozinhas, quando a nota é lançada.
- Abas **Abertas**, **Vencidas**, **Próximos 7 dias**, **Pagas**, **Canceladas** e **Todas**. Os selos mostram **A vencer**, **Vence hoje**, **Vencida** (há quantos dias) e **Paga** (com a data).
**Nova conta**
1. Clique em **Nova conta** e escolha: **Única**, **Parcelada** (divide o **Valor total** pelo **Nº de parcelas**, um mês de distância entre elas) ou **Repetir todo mês** (aluguel, luz, internet: o mesmo **Valor de cada mês** pelo **Nº de meses**).
2. Preencha **Descrição**, **Categoria**, valor e **1º vencimento**. **Fornecedor (opcional)**, **Documento** e **Observação** ajudam a achar depois.
3. **Salvar conta**.
**Pagar**
1. Na linha da conta, **Pagar**.
2. Escolha a **Conta de saída** (banco ou Caixa BRV) e a **Forma**. Informe **Juros / multa (R$)** ou **Desconto (R$)**, se houver: o **Valor pago** é recalculado.
3. **Confirmar pagamento**. O pagamento entra em **Movimentos**, com a categoria da conta, e aparece no relatório **Despesas**.
- Pelo Caixa BRV, a forma é **Dinheiro** e a data é a de hoje. Nos bancos, a data não pode ser futura.
- **Estornar pagamento** desfaz um pagamento feito por engano: o extrato ganha o lançamento contrário e a conta volta a ficar em aberto. Pede o motivo.
- **Cancelar** tira a conta da lista sem pagar (ex.: boleto em duplicidade). Na conta repetida, escolha **Só esta** ou **Esta e as próximas**.
- **Editar** muda descrição, categoria, valor e vencimento de uma conta em aberto.
- Na **Visão geral** do Financeiro, o cartão **A pagar** mostra as vencidas, as de hoje e as dos próximos 7 dias.
! Conta paga não se apaga: para corrigir, estorne e pague de novo.
`,
    veja: ['relatorio-despesas', 'compras-lancar-nota', 'financeiro-movimentos'],
  },
  {
    id: 'notas-fiscais-contador',
    titulo: 'Notas fiscais do mês e XMLs para o contador',
    secao: 'Financeiro',
    telas: ['financeiro-notas-fiscais', 'financeiro', 'venda'],
    palavras: 'contador contabilidade xml zip pacote mes notas emitidas canceladas nfce nfe nfse compra fechamento mensal baixar enviar',
    texto: `
Em **Financeiro > Notas fiscais**, só para o acesso **completo**. Mostra as notas do mês e monta o pacote de XMLs para mandar ao contador.
- Escolha o mês com as setas ou no campo do mês. Abre no mês atual; para o fechamento, volte uma vez para o mês passado.
- Os cartões trazem o total de **NFC-e**, **NF-e** e **NFS-e** emitidas (sem as canceladas) e quantas foram canceladas; com **Incluir as notas de compra**, também as compras do mês.
- **Notas de venda**: as emitidas no mês e as **canceladas no mês**, mesmo se emitidas antes. A nota cancelada continua na lista mesmo quando a venda emitiu outra no lugar dela. **Notas de compra**: as que os fornecedores emitiram no mês, em qualquer situação.
1. Confira a lista.
2. Clique em **Baixar XMLs do mês (ZIP)**. Os XMLs são buscados na Focus na hora (pode levar alguns segundos).
3. Mande o arquivo **notas-fiscais-AAAA-MM.zip** ao contador (e-mail ou WhatsApp).
- Dentro do ZIP: uma pasta por tipo (**NFC-e**, **NF-e**, **NFS-e**, **Compras**), o XML do **cancelamento** junto de cada nota cancelada e as planilhas **resumo-notas-de-venda.csv** e **resumo-notas-de-compra.csv**, com a coluna **XML no pacote**.
- Se algum XML ficar de fora, a tela mostra a lista com o motivo, em amarelo.
! Nota **registrada à mão** (emitida no portal ou no SicWeb) e nota de compra **importada de arquivo** não têm XML no sistema: entram só na planilha. Mande esses XMLs à parte.
- **Incluir notas de teste (homologação)** mostra e baixa as notas de teste, numa pasta separada "TESTE sem valor fiscal". Não mande essa pasta ao contador.
- O painel da Focus também guarda um backup mensal das NF-e e NFC-e (a partir do dia 2), mas sem as NFS-e: por aqui vão as três.
`,
    veja: ['venda-notas', 'compras-lancar-nota', 'relatorio-despesas'],
  },
  // ───────────── Estoque e notas de compra (2026-12-20, docs/compras-estoque.md) ─────────────
  {
    id: 'estoque-como-funciona',
    titulo: 'Como o estoque funciona',
    secao: 'Estoque',
    telas: ['estoque', 'estoque-movimentacoes', 'catalogo'],
    palavras: 'estoque saldo quantidade minimo abaixo zerado negativo controla estoque baixa venda entrada nota custo medio',
    texto: `
O saldo de cada produto **só muda por quatro caminhos**: a **nota de compra** lançada (entra), a **venda** (sai), o **ajuste** e a **contagem**. Não se digita o saldo no Catálogo.
- Só conta estoque o produto com **Controla estoque** marcado no Catálogo. Serviço nunca tem estoque.
- A **venda** baixa o saldo na hora em que é concluída; **cancelar a venda** devolve.
- O saldo pode ficar **negativo**: a venda nunca é barrada por falta de estoque. O negativo avisa que falta lançar uma nota ou fazer a contagem.
- **Estoque > Saldo**: abas **Todos**, **Abaixo do mínimo**, **Zerados** e **Negativos**; selos **OK**, **Baixo**, **Zerado** e **Negativo**. Clique no produto para ver as últimas movimentações e mudar o **Estoque mínimo**.
- **Estoque > Movimentações**: tudo o que entrou e saiu, com o tipo (**Entrada de nota**, **Estorno de nota**, **Saída por venda**, **Estorno de venda**, **Ajuste**, **Contagem**), quem fez e quando.
- Todo o escritório consulta o saldo. Custo, nota de compra, ajuste e contagem são só do acesso financeiro **completo**.
> **Custo médio**: a cada nota lançada com **Atualizar custo** marcado, o custo do produto vira a média entre o que havia no estoque e o que chegou. O custo de compra inclui frete, IPI e ICMS-ST da nota, menos o desconto.
`,
    veja: ['estoque-ajuste-contagem', 'compras-lancar-nota'],
  },
  {
    id: 'compras-buscar-notas',
    titulo: 'Notas de compra: buscar na Receita, importar XML ou digitar',
    secao: 'Estoque',
    telas: ['estoque-notas'],
    palavras: 'nota de compra nfe recebida fornecedor xml importar buscar receita focus digitar manual chave acesso pendente lancada ignorada resumo',
    texto: `
Em **Estoque > Notas de compra**, só para o acesso **completo**. A nota entra de três jeitos, sem digitar item por item:
- **Buscar notas novas**: traz da Receita (pela Focus NFe) as notas emitidas para o CNPJ da empresa. Chegam como **Resumo** (fornecedor, valor e data); os itens vêm quando você clica em **Dar entrada**.
- **Importar XML**: escolha um ou vários arquivos XML que o fornecedor mandou por e-mail. Nota já importada aparece como **Já importada** e não entra de novo.
- **Digitar nota**: para compra sem nota eletrônica (recibo, nota de papel). Informe fornecedor, número, emissão e os itens.
- Abas **Pendentes** (falta lançar), **Lançadas**, **Ignoradas** e **Todas**. A mesma nota nunca entra duas vezes: a chave de acesso é única.
- **Ignorar** é para nota que não mexe no estoque nem no financeiro (ex.: remessa, conserto, compra pessoal). Pede o motivo; **Voltar para pendente** desfaz.
- **Mais > Desconhecer** (não reconheço esta compra) e **Operação não realizada** avisam a Receita. A justificativa tem de 15 a 255 caracteres.
- Selo **Cancelada pelo fornecedor**: a nota foi cancelada na Receita e fica só para consulta.
> A busca na Receita conta no pacote da Focus NFe (100 notas por mês, somando as emitidas e as recebidas).
`,
    veja: ['compras-lancar-nota'],
  },
  {
    id: 'compras-lancar-nota',
    titulo: 'Dar entrada numa nota de compra',
    secao: 'Estoque',
    telas: ['estoque-notas'],
    palavras: 'dar entrada lancar nota vincular produto catalogo fator caixa unidade conversao custo preco venda parcelas boleto contas a pagar desfazer entrada fornecedor novo ncm fiscal',
    texto: `
1. Abra a nota pendente e clique em **Dar entrada** (na nota vinda da Receita, o sistema busca os itens; leva alguns segundos).
2. **Fornecedor**: se o CNPJ ainda não está cadastrado, aparece **Fornecedor novo: será cadastrado**. **Trocar fornecedor** escolhe outro.
3. Em cada linha, escolha o **Produto do catálogo**. O sistema sugere pelo que você usou da última vez com o mesmo fornecedor (selo **lembrado**) ou pelo código de barras (**cód. barras**). Produto que não existe: **+ Cadastrar este produto**.
4. **Ação**: **Estoque** (entra no saldo), **Sem estoque** (custo, sem saldo: material de consumo) ou **Ignorar** (fica fora da entrada).
5. **Fator**: quantas unidades do catálogo vêm em cada unidade da nota. Ex.: a nota diz 2 CX e cada caixa tem 15 peças: fator **15**, entram 30.
6. **Atualizar custo** recalcula o custo médio. **Novo preço** muda o preço de venda já na entrada (opcional).
7. **Contas a pagar**: as parcelas vêm do XML. Confira **Vencimento** e **Valor (R$)**, use **+ Parcela** para acrescentar e escolha a categoria (**Compra de materiais**). Sem parcela, o sistema pergunta se a compra já foi paga.
8. **Lançar nota**. Marque **Confirmar a operação na Receita** para avisar que a compra foi recebida.
- A soma das parcelas tem de bater com o valor da nota.
- **NCM**: se o produto do catálogo ainda não tem NCM, ao lançar a nota ele recebe o NCM que veio do fornecedor. Um NCM já preenchido nunca é trocado.
- **Desfazer entrada** (pede o motivo): o estoque volta e as contas em aberto são canceladas. O custo do produto **não** volta. Se alguma parcela já foi paga, estorne o pagamento em **Contas a pagar** antes.
`,
    veja: ['compras-buscar-notas', 'contas-pagar', 'estoque-como-funciona'],
  },
  {
    id: 'estoque-ajuste-contagem',
    titulo: 'Ajustar o estoque e fazer a contagem',
    secao: 'Estoque',
    telas: ['estoque', 'estoque-contagem'],
    palavras: 'ajuste ajustar perda quebra uso na loja achado contagem inventario balanco conferencia contar prateleira',
    texto: `
Ajuste e contagem são só do acesso financeiro **completo**.
**Ajuste** (um produto, um motivo)
1. Em **Estoque > Saldo**, clique em **Ajustar**.
2. Escolha o **Produto** e informe a **Nova quantidade** (o que há de fato) ou a **Diferença** (+ entra, − sai).
3. Escolha o **Motivo** (**Perda**, **Quebra**, **Uso na loja**, **Achado na conferência**, **Correção de lançamento** ou **Outro**) e **Salvar ajuste**.
**Contagem** (vários produtos de uma vez, o inventário)
1. Em **Estoque > Contagem**, escolha **Só os que controlam estoque** ou **Todos os produtos** e filtre por categoria, se quiser contar por partes.
2. Digite o **Contado** de cada produto. Linha em branco não muda nada.
3. **Aplicar contagem**, informe o motivo e **Confirmar e aplicar**. Só os produtos com diferença ganham movimentação.
- Produto que ainda não controla estoque passa a controlar quando é contado (caixa **Controlar estoque**).
- **Limpar contagem** apaga o que foi digitado, sem mexer no estoque.
! Ajuste e contagem não se desfazem: errou, faça outro ajuste com o motivo **Correção de lançamento**.
`,
    veja: ['estoque-como-funciona'],
  },
  {
    id: 'orcamentos-sicweb',
    titulo: 'Consultar orçamentos antigos (SicWeb)',
    secao: 'Vendas',
    telas: ['orcamentos-sicweb', 'orcamentos', 'cliente'],
    palavras: 'orcamento antigo sicweb consulta historico numero itens preco anterior',
    texto: `
Os orçamentos feitos no SicWeb de **24/11/2025 a 24/11/2026**, só para consulta. Quem vê: **vendedores** e administradores.
- **De um cliente**: abra o cadastro e clique na aba **Orçamentos** (os antigos ficam abaixo dos feitos no sistema).
- **Todos**: em **Orçamentos**, clique em **Antigos (SicWeb)** e procure pelo número, nome ou contato.
- Clique no orçamento para ver os **itens**, os preços da época e as observações.
- **ligado pelo nome**: no SicWeb o orçamento não tinha cliente; foi ligado porque há um único cliente com o mesmo nome. Confira antes de usar.
! **Orçamento de balcão** (sem cliente no SicWeb) fica no cadastro **Cliente Balcão**, com o nome que foi digitado. Se não aparecer no cadastro do cliente, procure pelo nome na busca geral.
- São os preços da época. Para um orçamento novo, use os **Modelos** ou o catálogo.
`,
    veja: ['vendas-cliente'],
  },
  {
    id: 'vendedores',
    titulo: 'Vendedores: quem acessa as vendas',
    secao: 'Vendas',
    telas: ['vendedores', 'vendas', 'orcamentos', 'catalogo'],
    palavras: 'vendedor vendedores acesso restrito permissao nivel caixa completo liberar bloquear quem vende orcamento catalogo nome',
    texto: `
Só **vendedores** e administradores entram em **Orçamentos**, **Vendas** e **Catálogo**. Quem cadastra é o administrador, em **Vendas > Vendedores** (também há o botão **Vendedores** na tela de Vendas).
1. Na linha do login, marque **Vendedor(a)**. Antes de marcar, confira o **Nome no orçamento**: é ele que sai no documento.
2. Escolha o **Nível**: **caixa** (orçamentos, vendas e pagamentos) ou **completo** (também vê custo, cancela venda, dá desconto acima de 10% e mexe nos cadastros do financeiro).
- Desmarcar tira o acesso na hora. Orçamentos e vendas já feitos continuam com o nome de quem vendeu.
- O campo **Vendedor(a)** lista só quem está marcado. O administrador sempre entra; marque-o se o nome dele deve aparecer na lista.
- O login precisa existir antes: crie em **Cadastros > Equipe > Usuários**, com o papel escritório.
! Depois de liberar, a pessoa precisa recarregar a página (F5) para o acesso aparecer.
`,
    veja: ['orcamento-modelos', 'venda-nova'],
  },
  {
    id: 'orcamento-modelos',
    titulo: 'Modelos de orçamento e de venda',
    secao: 'Vendas',
    telas: ['orcamento', 'venda', 'orcamentos', 'vendas'],
    palavras: 'modelo modelos botao pronto instalacao split 9000 12000 18000 kit preencher automatico itens salvar como modelo excluir quantidade em branco',
    texto: `
Os botões em **Modelos**, acima dos itens, incluem de uma vez a lista pronta de um serviço, com o **preço atual do catálogo**.
1. Clique no modelo (ex.: **Inst 9.000**). As quantidades ficam **em branco** (campo amarelo); o serviço de instalação já vem preenchido.
2. Digite a quantidade e tecle **Enter**: o cursor pula para a próxima em branco.
3. Ao salvar o orçamento ou concluir a venda, os itens que continuaram em branco **ficam de fora** (o sistema mostra quais e pede confirmação).
- Item que já estava na tela não é repetido.
- **Criar um modelo**: monte os itens e clique em **Salvar como modelo**. Produtos são guardados sem quantidade; serviços guardam a quantidade da tela. Usar o nome de um modelo existente substitui os itens dele.
- **Excluir modelo**: clique no botão e depois no modelo. Orçamentos já feitos não mudam.
- Item avulso não entra no modelo, e item inativado no catálogo fica de fora com um aviso.
`,
    veja: ['venda-nova', 'vendedores'],
  },
  // ───────────── PMOC ─────────────
  {
    id: 'pmoc-o-que-e',
    titulo: 'O que é o PMOC no sistema',
    secao: 'PMOC',
    telas: ['pmoc', 'pmoc-plano'],
    palavras: 'plano manutencao operacao controle lei 13589 contrato anual climatizacao',
    texto: `
O **PMOC** (Plano de Manutenção, Operação e Controle) é o plano anual de manutenção dos aparelhos de ar-condicionado de um local, exigido pela Lei 13.589/2018 e pela Portaria 3.523/1998. A BRV vende como contrato: o plano vale 12 meses e, todo mês, o técnico faz o checklist de cada aparelho.
No sistema, cada plano tem:
1. **Geral**: cliente, endereço atendido, vigência, situação, responsável técnico e o termo TRT.
2. **Ambientes**: as salas climatizadas (nome, sigla, ocupantes e área).
3. **Equipamentos**: os aparelhos de cada ambiente.
4. **Cronograma**: as tarefas de cada aparelho e de quanto em quanto tempo são feitas.
5. **Execução** e **Documento**: o acompanhamento mês a mês e o documento para imprimir.
Todo mês o escritório gera a **OS do mês** (aba **PMOC do mês**), o técnico preenche o checklist no celular e o cliente recebe o relatório por link. Cada aparelho tem uma etiqueta com QR Code.
`,
    veja: ['pmoc-novo-plano', 'pmoc-lista', 'pmoc-do-mes'],
  },
  {
    id: 'pmoc-lista',
    titulo: 'Lista de planos PMOC',
    secao: 'PMOC',
    telas: ['pmoc'],
    palavras: 'vigente vencendo vencido rascunho encerrado proxima visita atrasada filtro',
    texto: `
Menu **Serviços > PMOC**. Cada plano mostra o cliente, a vigência, quantos aparelhos tem e a próxima visita.
- **Rascunho**: ainda em preparação, pode ser salvo incompleto.
- **Vigente**: contrato em andamento. **Vence em até 60 dias** aparece em amarelo, para lembrar a renovação; **Vencido** em vermelho.
- **Encerrado**: contrato terminado.
- **Visitas atrasadas**: meses que já passaram sem a manutenção registrada.
Use **Novo plano** para criar e **Modelo de tarefas** para mudar as tarefas padrão de cada tipo de aparelho.
`,
  },
  {
    id: 'pmoc-novo-plano',
    titulo: 'Criar um plano PMOC',
    secao: 'PMOC',
    telas: ['pmoc', 'pmoc-plano'],
    palavras: 'novo plano cadastrar contrato pmoc salvar vigente rascunho',
    texto: `
1. Em **PMOC**, clique em **Novo plano**.
2. Aba **Geral**: escolha o cliente e o **endereço atendido**. A vigência vem com 12 meses a partir de hoje (dá para mudar). O **responsável técnico** já vem preenchido.
3. Aba **Ambientes**: **Adicionar ambiente** para cada sala. A **sigla** (2 ou 3 letras, ex.: SR para Sala de Reunião) forma o código dos aparelhos.
4. Aba **Equipamentos**: **Adicionar equipamento do cliente** (aparelhos já cadastrados) ou **Adicionar linha manual** (aparelho novo). Escolha o ambiente de cada um.
5. Aba **Cronograma**: as tarefas de cada aparelho já vêm do modelo do tipo dele. Ajuste se precisar.
6. Clique em **Salvar**. O plano ganha o número **PMOC-AAAA-NNNN**.
Para o plano ficar **Vigente**, o sistema exige: endereço, responsável técnico com nome, CPF e registro, número do **TRT** e todos os aparelhos ativos com ambiente. Enquanto faltar algo, deixe como **Rascunho**.
> O plano é gravado inteiro de uma vez: se der erro, nada fica pela metade. Corrija o que a mensagem pedir e salve de novo.
`,
    veja: ['pmoc-responsavel', 'pmoc-equipamentos'],
  },
  {
    id: 'pmoc-responsavel',
    titulo: 'Responsável técnico e TRT',
    secao: 'PMOC',
    telas: ['pmoc-plano'],
    palavras: 'responsavel tecnico cpf registro cft crea trt art termo anexo pdf',
    texto: `
- O responsável técnico é escolhido na lista de funcionários. O **CPF** e o **registro profissional** vêm do cadastro dele (**Equipe**, dados pessoais, que só o administrador edita). Se estiverem vazios, peça ao administrador para preencher lá.
- Registro **CFT** usa o termo **TRT**; registro **CREA** usa **ART**. O nome do termo muda sozinho conforme a escolha.
- Informe o **número do TRT** e anexe o arquivo do termo (**PDF** de até 10 MB ou imagem). Na última página do documento sai um cartão com o nome do arquivo e o número do TRT: se for **imagem**, ela aparece inteira; se for **PDF**, o conteúdo **não** é impresso junto (o arquivo fica guardado no plano). Envie o PDF do TRT ao cliente em separado.
> O nome, o CPF e o registro ficam guardados no plano como estavam ao salvar. Se o cadastro do funcionário mudar depois, escolha o responsável de novo no plano.
`,
  },
  {
    id: 'pmoc-equipamentos',
    titulo: 'Ambientes e equipamentos do plano',
    secao: 'PMOC',
    telas: ['pmoc-plano'],
    palavras: 'ambiente sigla identificador ar-sr-0001 aparelho equipamento remover desativar foto',
    texto: `
- O aparelho do PMOC é o mesmo do **cadastro do cliente** (menu **Equipamentos**). Aparelho incluído por **Adicionar linha manual** é criado no cadastro do cliente ao salvar; mudar tipo, marca, modelo, série ou BTU no plano também atualiza o cadastro.
- O **identificador** (ex.: **AR-SR-0001**) é montado pela sigla do ambiente. Pode ser trocado à mão, mas não pode repetir no plano.
- Ao **remover um ambiente**, os aparelhos dele ficam com o aviso **Escolha o ambiente**.
- Aparelho que **já teve manutenção registrada** não pode ser removido: desative-o (ele sai do cronograma e do documento, mas o histórico fica).
- A **foto** do aparelho aparece na tabela de equipamentos do documento.
- **Etiqueta com QR Code**: marque os aparelhos e clique em **Imprimir etiquetas**. Ela sai na impressora Elgin da loja (mesmo rolo da oficina, 100 × 50 mm) com o identificador, o ambiente e o QR. O QR abre a **ficha pública do aparelho** (\`/equipamento/...\`): cliente e fiscal veem o plano vigente, o responsável técnico e as últimas manutenções, sem dados pessoais. A impressora precisa estar ligada (servidor da loja).
`,
  },
  {
    id: 'pmoc-cronograma',
    titulo: 'Cronograma e modelo de tarefas',
    secao: 'PMOC',
    telas: ['pmoc-plano', 'pmoc-modelo'],
    palavras: 'tarefa periodicidade mensal trimestral semestral anual inicia em medicao corrente temperatura modelo',
    texto: `
- Cada aparelho tem a sua lista de tarefas, com **periodicidade** (mensal, bimestral, trimestral, semestral ou anual) e o mês em que **inicia**.
- Tarefas que pedem **medição** (corrente, temperaturas de insuflamento, retorno e ambiente) terão os campos para o técnico preencher no celular.
- Tarefa desativada fica riscada e não entra no documento nem nas visitas.
- O **Modelo de tarefas** (botão na lista de planos) guarda a lista padrão de cada tipo de aparelho (Split Hi-Wall, Cassete, Split Piso-Teto, VRF). Aparelho novo no plano recebe o modelo do tipo dele; tipo sem modelo recebe o do Split Hi-Wall.
> Mudar o modelo **não** muda os planos já criados: vale para os aparelhos incluídos depois.
`,
  },
  {
    id: 'pmoc-documento',
    titulo: 'Documento PMOC e relatório do mês',
    secao: 'PMOC',
    telas: ['pmoc-plano'],
    palavras: 'imprimir pdf documento capa relatorio mensal execucao visita atrasada',
    texto: `
- Aba **Documento** > **Imprimir / PDF**: na janela do navegador, escolha **Salvar como PDF** (A4 retrato). Sai a capa, a identificação do cliente e do responsável, os ambientes, os equipamentos, o cronograma, as recomendações e o TRT anexado.
- Aba **Execução**: a grade mostra, por aparelho e por mês, o que está previsto, feito ou atrasado. **Gerar OS** cria a OS do mês e **Relatório do mês** abre o relatório (imprimir, enviar pelo WhatsApp ou copiar o link).
`,
    veja: ['pmoc-do-mes', 'pmoc-relatorio-link'],
  },
  {
    id: 'pmoc-do-mes',
    titulo: 'PMOC do mês e Gerar OS',
    secao: 'PMOC',
    telas: ['pmoc', 'pmoc-plano'],
    palavras: 'pmoc do mes gerar os agendar tecnico data hora duracao sem os agendada executada atrasada dashboard painel',
    texto: `
Em **PMOC**, a aba **PMOC do mês** lista os planos vigentes com visita prevista no mês escolhido e a situação de cada um:
- **Sem OS**: ainda não foi gerada a OS do mês. Clique em **Gerar OS**.
- **OS agendada**: a OS existe e a visita está marcada. Mostra quantos aparelhos já foram feitos.
- **Executada**: todos os aparelhos foram feitos (ou justificados) e a visita foi concluída. Já dá para **Abrir relatório**, **WhatsApp** ou **Copiar link**.
- **Atrasada**: o mês passou sem a visita concluída.
O **Dashboard** mostra um cartão com o resumo do mês (só para admin e escritório).
**Gerar OS**: escolha o **técnico**, a **data e hora** e a **duração** (o sistema sugere 30 min por aparelho). O sistema cria a OS do tipo **PMOC**, já com os aparelhos do mês, e agenda a atividade na linha do tempo. É **uma OS por plano por mês**: se já existe, o botão abre a OS. Se a OS for cancelada, dá para gerar outra.
> Aparelho sem tarefa prevista no mês não entra na visita. Se nenhum aparelho tem tarefa no mês, o sistema avisa e não gera.
`,
    veja: ['pmoc-checklist-campo', 'pmoc-relatorio-link'],
  },
  {
    id: 'pmoc-checklist-campo',
    titulo: 'Checklist do PMOC no celular do técnico',
    secao: 'PMOC',
    telas: ['pmoc', 'pmoc-plano', 'os'],
    palavras: 'checklist tecnico celular campo aparelho tarefa medicao corrente temperatura foto nao atendido acompanhou concluir',
    texto: `
Na atividade de PMOC, o técnico vê o bloco **Checklist PMOC** com a lista de aparelhos da visita. Em cada aparelho ele:
1. marca cada tarefa como **Feito**, **Não feito** (com observação) ou **Não se aplica**;
2. preenche as **medições** pedidas (corrente e temperaturas) e tira as **fotos**;
3. toca em **Salvar aparelho**. Se não deu para atender (aparelho desligado, sem acesso), marca **Não foi possível atender** e escreve o motivo.
Para **concluir a atividade** todos os aparelhos precisam estar salvos e o técnico informa o **nome de quem acompanhou a visita** no cliente (não há assinatura). O nome sai no relatório.
- O checklist **precisa de internet**: se faltar sinal, salve quando a rede voltar. A conclusão da atividade também espera a internet.
- Medição muito fora do comum (corrente acima de 100 A, temperatura fora de -10 a 60 °C) só gera um aviso amarelo para conferir a digitação.
> O escritório também consegue abrir e preencher o checklist pela atividade, se precisar corrigir.
`,
  },
  {
    id: 'pmoc-relatorio-link',
    titulo: 'Relatório do mês por link (WhatsApp)',
    secao: 'PMOC',
    telas: ['pmoc', 'pmoc-plano'],
    palavras: 'relatorio mensal link publico whatsapp enviar copiar pdf cliente token',
    texto: `
Depois da visita, o relatório do mês fica disponível por **link público** (o cliente abre sem login, no celular ou no computador, e pode **Imprimir / Salvar PDF**).
- No **PMOC do mês** (ou na aba **Execução** do plano, **Relatório do mês**), use **WhatsApp** para abrir a conversa com o telefone do cliente e o link pronto, ou **Copiar link**.
- O relatório mostra o plano, o responsável técnico, os aparelhos atendidos (tarefas, medições e fotos), os não atendidos com o motivo e quem acompanhou a visita. **Não** mostra CPF/CNPJ do cliente.
- O link do mês é sempre o mesmo: reenviar não gera outro. Quem tem o link consegue ver o relatório, então envie só para o cliente.
`,
  },
];

// ---------------------------------------------------------------------------
// Instalação (2026-12-03, docs/instalacao-cliente.md): numa instalação sem um módulo, os tópicos dele somem do F1 e do
// manual, e o texto escrito para a BRV troca o nome pelo da empresa da instalação. Na BRV nada muda.
// ---------------------------------------------------------------------------

/** Seção inteira de um módulo. */
const MODULO_DA_SECAO: Record<string, Modulo> = {
  Vendas: 'vendas',
  Financeiro: 'financeiro',
  Estoque: 'estoque',
  Oficina: 'oficina',
  Placas: 'placas',
  PMOC: 'pmoc',
  Configurações: 'dadosEmpresa',
};

/** Tópicos de um módulo que estão em outra seção. Tópico novo de módulo fora da seção dele: incluir aqui. */
const MODULO_DO_TOPICO: Record<string, Modulo> = {
  'vendas-cliente': 'vendas',
  'os-venda-notas': 'vendas',
  'relatorio-vendas': 'vendas',
  'calor-vendas': 'vendas',
  'relatorio-produtos': 'vendas',
  'relatorio-despesas': 'financeiro',
  'oficina-elgin-sem-sinal': 'oficina',
};

/** Só faz sentido na BRV (histórico do Field Control). */
const SO_NA_BRV = new Set(['field-antigo']);

function topicoNaInstalacao(t: Topico): boolean {
  if (SO_NA_BRV.has(t.id) && !EH_BRV) return false;
  const m = MODULO_DO_TOPICO[t.id] ?? MODULO_DA_SECAO[t.secao];
  return !m || temModulo(m);
}

const VISIVEIS = TODOS_OS_TOPICOS.filter(topicoNaInstalacao);
const IDS_VISIVEIS = new Set(VISIVEIS.map((t) => t.id));

export const TOPICOS: Topico[] = EH_BRV
  ? TODOS_OS_TOPICOS
  : VISIVEIS.map((t) => ({
      ...t,
      titulo: textoDaInstalacao(t.titulo),
      texto: textoDaInstalacao(t.texto),
      veja: t.veja?.filter((id) => IDS_VISIVEIS.has(id)),
    }));

export const topicoPorId = (id: string) => TOPICOS.find((t) => t.id === id);
