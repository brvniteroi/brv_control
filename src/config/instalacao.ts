// Instalação em uso neste build (VITE_INSTALACAO; sem ela = 'brv'). Ver src/config/instalacoes.ts.
import { instalacaoPorId, type Modulo } from './instalacoes';

export type { Modulo } from './instalacoes';

export const INSTALACAO = instalacaoPorId(import.meta.env.VITE_INSTALACAO);
export const EMPRESA = INSTALACAO.empresa;
export const EH_BRV = INSTALACAO.id === 'brv';

export function temModulo(m: Modulo): boolean {
  return INSTALACAO.modulos[m];
}

/**
 * Rotas de cada módulo (prefixos; a ordem importa: o mais específico primeiro).
 * Rota de módulo desligado não abre (App.tsx) e some do menu (Sidebar.tsx).
 */
const ROTAS_DO_MODULO: [string, Modulo][] = [
  ['/orcamento-placa/', 'placas'],
  ['/orcamento/', 'vendas'],
  ['/orcamentos', 'vendas'],
  ['/vendas', 'vendas'],
  ['/catalogo', 'vendas'],
  ['/relatorios/vendas', 'vendas'],
  ['/relatorios/produtos', 'vendas'],
  ['/relatorios/despesas', 'financeiro'],
  ['/relatorios/garantia-brv', 'garantiaBrv'],
  ['/financeiro', 'financeiro'],
  ['/placas', 'placas'],
  ['/placa/', 'placas'],
  ['/oficina', 'oficina'],
  ['/acompanhar-oficina/', 'oficina'],
  ['/pmoc', 'pmoc'],
  ['/relatorio-pmoc/', 'pmoc'],
  ['/equipamento/', 'pmoc'],
  ['/portal', 'portal'],
  ['/codigos-de-erro', 'codigosErro'],
  ['/campo/erros', 'codigosErro'],
  ['/estoque', 'estoque'],
  ['/configuracoes', 'dadosEmpresa'],
];

export function moduloDaRota(pathname: string): Modulo | null {
  return ROTAS_DO_MODULO.find(([prefixo]) => pathname.startsWith(prefixo))?.[1] ?? null;
}

/** A rota existe nesta instalação? (rota do núcleo: sempre) */
export function rotaDisponivel(pathname: string): boolean {
  const m = moduloDaRota(pathname);
  return m === null || temModulo(m);
}

/**
 * Troca a BRV pela empresa da instalação num texto escrito para a BRV (ajuda F1). Na BRV, devolve o mesmo texto.
 * Ordem: nomes compostos antes do "BRV" solto.
 */
export function textoDaInstalacao(texto: string): string {
  // Na BRV só o nome do produto muda (a empresa continua BRV Niterói).
  if (EH_BRV) return texto.replaceAll('BRV Control', EMPRESA.sistema);
  return texto
    .replaceAll('BRV Control', EMPRESA.sistema)
    .replaceAll('BRV Niterói', EMPRESA.nomeCurto)
    .replace(/\bBRV\b/g, EMPRESA.nomeCurto)
    .replaceAll('Niterói', EMPRESA.local.nome);
}
