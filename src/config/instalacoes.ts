// Instalações do sistema (2026-12-03; plano em docs/instalacao-cliente.md).
//
// O mesmo código atende a BRV e cada cliente que comprou o sistema. Cada instalação tem banco Supabase e endereço próprios;
// aqui ficam só a marca, os dados da empresa e os módulos ligados. A instalação é escolhida no build por VITE_INSTALACAO
// (sem ela = 'brv'). Arquivo puro (sem import.meta): o vite.config.ts também o lê, para o título, o ícone e o manifesto.
//
// REGRA: nada da BRV fica fixo no núcleo (clientes, equipamentos, OS, agenda, app de campo, mapa, equipe, relatórios):
// use EMPRESA e temModulo() de `src/config/instalacao.ts`.

/** Módulos que podem ser desligados numa instalação. O núcleo está sempre ligado. */
export type Modulo =
  | 'vendas' // orçamentos, vendas, catálogo, vendedores, relatórios de vendas e produtos, histórico do SicWeb
  | 'financeiro'
  | 'placas'
  | 'oficina'
  | 'pmoc'
  | 'portal' // portal do cliente
  | 'codigosErro' // consulta de códigos de erro com IA (Gemini) no app de campo e na oficina
  | 'estoque'
  | 'garantiaBrv' // relatório "Garantia BRV" (reconhece o tipo de serviço pelo nome)
  | 'backup' // painel do backup feito no PC da BRV
  // Configurações > Dados da empresa: o próprio cliente preenche nome, logo, CNPJ, contatos, endereço e PIX (tabela
  // empresa_dados). Desligado na BRV enquanto os documentos dos módulos (PMOC, placas, orçamentos) usam EMPRESA_BRV fixo.
  | 'dadosEmpresa';

export interface EnderecoInstalacao {
  street: string;
  number: string;
  district?: string;
  city: string;
  state: string;
  zip_code: string;
}

export interface EmpresaInstalacao {
  /** Nome do sistema (título da aba, login, app). */
  sistema: string;
  /** Nome do sistema em duas partes, para o logotipo em texto do menu ("BRV" + "Control"). */
  marca: [string, string];
  /** Como a empresa aparece para o cliente final (mensagens, avaliação, documentos). */
  nomeCurto: string;
  /** Ramo, abaixo do nome na página de avaliação (vazio = não mostra). */
  ramo: string;
  razaoSocial: string;
  cnpj: string;
  email: string;
  telefone: string;
  whatsapp?: string;
  site?: string;
  /** Endereço em uma linha, para documentos. */
  endereco: string;
  /** Mesmo endereço em partes: ponto de saída padrão dos técnicos na roteirização. */
  enderecoBase: EnderecoInstalacao;
  logoUrl: string;
  /** A logo veio dos dados da empresa (enviada pelo cliente): vai numa caixa branca sobre fundo escuro. */
  logoPersonalizada?: boolean;
  favicon: string;
  icone192: string;
  icone512: string;
  /** Cor do tema do navegador/app. */
  corTema: string;
  /** Cidade e UF que vêm preenchidas num endereço novo. */
  cidadePadrao: string;
  ufPadrao: string;
  /** Ponto de referência: previsão do tempo e centro do mapa quando não há pontos. */
  local: { nome: string; latitude: number; longitude: number };
  /** Descrição do app (manifesto do navegador). */
  descricaoApp: string;
}

export interface Instalacao {
  id: string;
  empresa: EmpresaInstalacao;
  modulos: Record<Modulo, boolean>;
}

const TODOS_LIGADOS: Record<Modulo, boolean> = {
  vendas: true,
  financeiro: true,
  placas: true,
  oficina: true,
  pmoc: true,
  portal: true,
  codigosErro: true,
  estoque: true,
  garantiaBrv: true,
  backup: true,
  dadosEmpresa: true,
};

const SO_NUCLEO: Record<Modulo, boolean> = Object.fromEntries(
  Object.keys(TODOS_LIGADOS).map((m) => [m, false]),
) as Record<Modulo, boolean>;

export const INSTALACOES: Record<string, Instalacao> = {
  brv: {
    id: 'brv',
    empresa: {
      sistema: 'BRV Control',
      marca: ['BRV', 'Control'],
      nomeCurto: 'BRV Niterói',
      ramo: 'Climatização e elétrica',
      razaoSocial: 'BRV Niterói Elétrica e Refrigeração Ltda',
      cnpj: '07.320.361/0001-64',
      email: 'brvniteroi@gmail.com',
      telefone: '(21) 99925-4178',
      endereco: 'Estrada Francisco da Cruz Nunes 10112, Niterói - RJ, CEP 24340-000',
      enderecoBase: {
        street: 'Estrada Francisco da Cruz Nunes',
        number: '10112',
        city: 'Niterói',
        state: 'RJ',
        zip_code: '24340-000',
      },
      logoUrl: '/logobrvcontrol.png',
      favicon: '/favicon-brv.png',
      icone192: '/icone-192.png',
      icone512: '/icone-512.png',
      corTema: '#1E4F8F',
      cidadePadrao: 'Niterói',
      ufPadrao: 'RJ',
      // Ponto fixo em Niterói (decisão do usuário: o tempo varia pouco entre Niterói e São Gonçalo)
      local: { nome: 'Niterói', latitude: -22.8833, longitude: -43.1036 },
      descricaoApp: 'Agenda e execução das atividades dos técnicos da BRV Niterói',
    },
    modulos: { ...TODOS_LIGADOS, dadosEmpresa: false },
  },

  // Cliente de 2026-12-03 (ar-condicionado): só o núcleo + APK. Nome do produto decidido pelo usuário: "Split Control".
  // A PREENCHER com os dados da empresa do cliente: nomeCurto, razão social, CNPJ, contatos, endereço, cidade e coordenadas.
  split: {
    id: 'split',
    empresa: {
      sistema: 'Split Control',
      marca: ['Split', 'Control'],
      nomeCurto: 'Split Control',
      ramo: 'Ar-condicionado',
      razaoSocial: '',
      cnpj: '',
      email: '',
      telefone: '',
      endereco: '',
      enderecoBase: { street: '', number: '', city: 'Niterói', state: 'RJ', zip_code: '' },
      logoUrl: '/split/logo.png',
      favicon: '/split/favicon.png',
      icone192: '/split/icone-192.png',
      icone512: '/split/icone-512.png',
      corTema: '#0B1E3F',
      cidadePadrao: 'Niterói',
      ufPadrao: 'RJ',
      local: { nome: 'Niterói', latitude: -22.8833, longitude: -43.1036 },
      descricaoApp: 'Agenda e execução das atividades dos técnicos',
    },
    modulos: { ...SO_NUCLEO, dadosEmpresa: true },
  },
};

/** A instalação pelo id; id desconhecido é erro (nunca publicar a BRV no lugar do cliente por engano). */
export function instalacaoPorId(id: string | undefined): Instalacao {
  const chave = id?.trim() || 'brv';
  const inst = INSTALACOES[chave];
  if (!inst) throw new Error(`Instalação desconhecida: VITE_INSTALACAO=${chave}. Use uma de: ${Object.keys(INSTALACOES).join(', ')}.`);
  return inst;
}
