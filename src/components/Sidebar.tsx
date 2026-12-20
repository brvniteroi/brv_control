import { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  CalendarRange,
  ChartColumn,
  ChevronDown,
  CircleHelp,
  ClipboardCheck,
  ClipboardList,
  Cpu,
  DollarSign,
  FileBarChart,
  FileCheck2,
  FileArchive,
  FileText,
  FolderOpen,
  Hammer,
  Layers,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Map as MapaIcone,
  Package,
  ReceiptText,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Snowflake,
  Tag,
  UserCog,
  Users,
  Wallet,
  Wrench,
  X,
  type LucideIcon,
  CalendarClock,
} from 'lucide-react';
import { EMPRESA, rotaDisponivel } from '../config/instalacao';
import { useVersaoEmpresa } from '../hooks/useVersaoEmpresa';
import { useAuth } from '../contexts/useAuth';
import { podeVerFinanceiroPlacas } from '../utils/acessoPlacas';
import { podeVender } from '../utils/acessoVendas';
import { useNivelFinanceiro } from './financeiro/fonteDeDados';

interface ItemMenu {
  rota: string;
  rotulo: string;
  icone: LucideIcon;
  apenasEscritorio?: boolean;
  /** Visível também para o papel 'oficina' (que só vê estes itens) */
  oficina?: boolean;
  /** Visível SÓ para o papel 'oficina' (o escritório já tem o item equivalente em outro grupo) */
  soBancada?: boolean;
  /** Visível apenas para quem tem `podeVerFinanceiroPlacas(profile)` */
  financeiroPlacas?: boolean;
  /** Visível apenas para quem tem nível financeiro `completo` (Adriana/Braulio) */
  financeiroCompleto?: boolean;
  /** Visível só para vendedores e admin */
  vendas?: boolean;
  apenasAdmin?: boolean;
}

interface GrupoMenu {
  rotulo: string;
  icone: LucideIcon;
  itens: ItemMenu[];
}

type EntradaMenu = ItemMenu | GrupoMenu;

const ehGrupo = (e: EntradaMenu): e is GrupoMenu => 'itens' in e;

/**
 * O módulo Placas ainda usa dados de demonstração (`components/placas/fonteDeDados.ts`, `FONTE_DADOS_DEMO`).
 * Enquanto for `false`, o grupo "Placas" fica fora do menu (as rotas `/placas...` seguem abrindo por URL para testar).
 * Virar `true` junto com `FONTE_DADOS_DEMO = false`, quando o banco das placas estiver ligado.
 */
const MOSTRAR_MENU_PLACAS = true;

/** Grupo "Vendas" (liberado em 2026-11-26). Quem não é vendedor nem admin não vê os itens. */
const MOSTRAR_MENU_VENDAS = true;

/** Grupo "Financeiro" (liberado em 2026-11-26). Os itens seguem o nível financeiro da pessoa. */
const MOSTRAR_MENU_FINANCEIRO = true;

/**
 * Grupo "Estoque" e o item "Contas a pagar" (docs/compras-estoque.md). Ligados ao banco em 2026-12-20
 * (migration 20261220100000_compras_estoque.sql); `false` esconde de novo, sem apagar nada.
 */
const MOSTRAR_MENU_ESTOQUE = true;

const MENU: EntradaMenu[] = [
  { rota: '/', rotulo: 'Dashboard', icone: LayoutDashboard },
  {
    rotulo: 'Serviços',
    icone: Wrench,
    itens: [
      { rota: '/linha-do-tempo', rotulo: 'Linha do Tempo', icone: CalendarRange, apenasEscritorio: true },
      { rota: '/calendario', rotulo: 'Calendário', icone: CalendarDays, apenasEscritorio: true },
      { rota: '/mapa', rotulo: 'Mapa', icone: MapaIcone, apenasEscritorio: true },
      { rota: '/ordens-de-servico', rotulo: 'Ordens de Serviço', icone: ClipboardList },
      // PMOC ligado ao banco na fase 1 (docs/pmoc.md, 2026-11-16)
      { rota: '/pmoc', rotulo: 'PMOC', icone: FileCheck2, apenasEscritorio: true },
    ],
  },
  {
    rotulo: 'Vendas',
    icone: ShoppingBag,
    itens: [
      { rota: '/orcamentos', rotulo: 'Orçamentos', icone: FileText, vendas: true },
      { rota: '/vendas', rotulo: 'Vendas', icone: ShoppingBag, vendas: true },
      { rota: '/catalogo', rotulo: 'Catálogo', icone: Package, vendas: true },
      { rota: '/vendas/vendedores', rotulo: 'Vendedores', icone: UserCog, apenasAdmin: true },
    ],
  },
  // Logo abaixo de Vendas: o caminho do dinheiro fica junto (decisão do Braulio, 2026-11-24)
  {
    rotulo: 'Financeiro',
    icone: DollarSign,
    itens: [
      { rota: '/financeiro', rotulo: 'Visão geral', icone: DollarSign, apenasEscritorio: true },
      { rota: '/financeiro/caixa', rotulo: 'Caixa', icone: Wallet, apenasEscritorio: true },
      // "Recebimentos" dos técnicos volta ao menu quando existir no banco (RECEBIMENTOS_DE_CAMPO_DISPONIVEIS)
      { rota: '/financeiro/movimentos', rotulo: 'Movimentos', icone: FileBarChart, apenasEscritorio: true, financeiroCompleto: true },
      { rota: '/financeiro/contas-a-pagar', rotulo: 'Contas a pagar', icone: ReceiptText, apenasEscritorio: true, financeiroCompleto: true },
      { rota: '/financeiro/notas-fiscais', rotulo: 'Notas fiscais', icone: FileArchive, apenasEscritorio: true, financeiroCompleto: true },
      { rota: '/financeiro/cadastros', rotulo: 'Cadastros', icone: FolderOpen, apenasEscritorio: true, financeiroCompleto: true },
    ],
  },
  {
    rotulo: 'Cadastros',
    icone: FolderOpen,
    itens: [
      { rota: '/clientes', rotulo: 'Clientes', icone: Users },
      { rota: '/equipamentos', rotulo: 'Equipamentos', icone: Snowflake },
      { rota: '/tipos-de-servico', rotulo: 'Tipos de Serviço', icone: ListChecks, apenasEscritorio: true },
      { rota: '/etiquetas', rotulo: 'Etiquetas', icone: Tag, apenasEscritorio: true },
      { rota: '/cargos', rotulo: 'Cargos', icone: BriefcaseBusiness, apenasEscritorio: true },
      { rota: '/formularios', rotulo: 'Modelos de Formulários', icone: FileText, apenasEscritorio: true },
      { rota: '/equipe', rotulo: 'Equipe', icone: UserCog },
    ],
  },
  {
    rotulo: 'Relatórios',
    icone: FileBarChart,
    itens: [
      { rota: '/relatorios/vendas', rotulo: 'Vendas', icone: DollarSign, apenasAdmin: true },
      { rota: '/relatorios/produtos', rotulo: 'Produtos vendidos', icone: Package, apenasAdmin: true },
      { rota: '/relatorios/despesas', rotulo: 'Despesas', icone: ReceiptText, apenasEscritorio: true, financeiroCompleto: true },
      { rota: '/relatorios/manutencao-a-oferecer', rotulo: 'Manutenção a oferecer', icone: CalendarClock, apenasEscritorio: true },
      { rota: '/relatorios/atividades', rotulo: 'Atividades', icone: ClipboardCheck, apenasEscritorio: true },
      { rota: '/relatorios/graficos', rotulo: 'Gráficos', icone: ChartColumn, apenasEscritorio: true },
      { rota: '/relatorios/tipos-de-servico', rotulo: 'Tipos de Serviços', icone: Layers, apenasEscritorio: true },
      { rota: '/relatorios/garantia-brv', rotulo: 'Garantia BRV', icone: ShieldCheck, apenasEscritorio: true },
    ],
  },
  { rota: '/oficina', rotulo: 'Oficina', icone: Hammer, oficina: true },
  { rota: '/codigos-de-erro', rotulo: 'Códigos de erro', icone: AlertTriangle, oficina: true, soBancada: true },
  {
    rotulo: 'Placas',
    icone: Cpu,
    itens: [
      { rota: '/placas', rotulo: 'Reparos (Kanban)', icone: Cpu, apenasEscritorio: true },
      { rota: '/placas/clientes', rotulo: 'Clientes de placas', icone: Users, apenasEscritorio: true },
      { rota: '/placas/financeiro', rotulo: 'Financeiro das placas', icone: DollarSign, financeiroPlacas: true },
      { rota: '/placas/fichas', rotulo: 'Fichas técnicas', icone: BookOpen, apenasEscritorio: true },
      { rota: '/placas/erros', rotulo: 'Códigos de erro', icone: AlertTriangle, apenasEscritorio: true },
      { rota: '/placas/manuais', rotulo: 'Manuais', icone: FolderOpen, apenasEscritorio: true },
    ],
  },
  {
    rotulo: 'Estoque',
    icone: Package,
    itens: [
      { rota: '/estoque', rotulo: 'Saldo', icone: Package, apenasEscritorio: true },
      { rota: '/estoque/movimentacoes', rotulo: 'Movimentações', icone: ArrowLeftRight, apenasEscritorio: true },
      { rota: '/estoque/notas', rotulo: 'Notas de compra', icone: FileText, apenasEscritorio: true, financeiroCompleto: true },
      { rota: '/estoque/contagem', rotulo: 'Contagem', icone: ClipboardCheck, apenasEscritorio: true, financeiroCompleto: true },
    ],
  },
  // Só nas instalações com o módulo 'dadosEmpresa' (rotaDisponivel); na BRV não aparece
  { rota: '/configuracoes', rotulo: 'Configurações', icone: Settings, apenasAdmin: true },
  { rota: '/ajuda', rotulo: 'Ajuda (F1)', icone: CircleHelp, apenasEscritorio: true },
];

interface SidebarProps {
  aberta: boolean;
  onFechar: () => void;
}

const classeLink = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors ${
    isActive ? 'bg-brv-navy-light text-white' : 'text-slate-300 hover:bg-white/5 hover:text-white'
  }`;

export default function Sidebar({ aberta, onFechar }: SidebarProps) {
  const { profile, signOut } = useAuth();
  useVersaoEmpresa(); // logo e nome da empresa (Configurações)
  const { pathname } = useLocation();
  const [gruposAbertos, setGruposAbertos] = useState<Record<string, boolean>>({});
  const podeGerenciarFormularios = profile?.role === 'admin' || profile?.role === 'escritorio';
  const ehBancada = profile?.role === 'oficina';
  const temFinanceiroPlacas = podeVerFinanceiroPlacas(profile);
  const { nivel: nivelFin } = useNivelFinanceiro(profile);
  const visivel = (item: ItemMenu) => {
    // Módulo desligado nesta instalação (src/config/instalacoes.ts)
    if (!rotaDisponivel(item.rota)) return false;
    if (!MOSTRAR_MENU_ESTOQUE && item.rota === '/financeiro/contas-a-pagar') return false;
    if (item.vendas) return podeVender(profile);
    if (item.apenasAdmin) return profile?.role === 'admin';
    if (item.financeiroPlacas) return temFinanceiroPlacas;
    if (item.financeiroCompleto) return nivelFin === 'completo';
    if (item.rota.startsWith('/financeiro')) return nivelFin !== 'nenhum';
    if (item.soBancada) return ehBancada;
    return ehBancada ? !!item.oficina : !item.apenasEscritorio || podeGerenciarFormularios;
  };

  return (
    <>
      {/* Fundo escuro atrás do menu no celular */}
      {aberta && (
        <div className="fixed inset-0 z-30 bg-black/40 md:hidden" onClick={onFechar} aria-hidden />
      )}

      <aside
        className={`print:hidden fixed inset-y-0 left-0 z-40 flex w-60 flex-col bg-brv-navy text-white transition-transform md:static md:translate-x-0 ${
          aberta ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between px-5">
          <div className="flex items-center gap-3">
            <img
              src={EMPRESA.logoUrl}
              alt={`Logo ${EMPRESA.nomeCurto}`}
              className={
                EMPRESA.logoPersonalizada
                  ? 'h-8 w-8 rounded-md bg-white object-contain p-0.5'
                  : 'h-8 w-8 rounded-lg object-contain'
              }
            />
            <span className="text-lg font-bold tracking-wide">
              {EMPRESA.marca[0]} <span className="font-light text-sky-300">{EMPRESA.marca[1]}</span>
            </span>
          </div>
          <button type="button" onClick={onFechar} className="md:hidden" aria-label="Fechar menu">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 space-y-1 px-3 py-2">
          {MENU.filter(
            (e) =>
              (MOSTRAR_MENU_PLACAS || !(ehGrupo(e) && e.rotulo === 'Placas')) &&
              (MOSTRAR_MENU_VENDAS || !(ehGrupo(e) && e.rotulo === 'Vendas')) &&
              (MOSTRAR_MENU_FINANCEIRO || !(ehGrupo(e) && e.rotulo === 'Financeiro')) &&
              (MOSTRAR_MENU_ESTOQUE || !(ehGrupo(e) && e.rotulo === 'Estoque')),
          ).map((entrada) => {
            if (!ehGrupo(entrada)) {
              if (!visivel(entrada)) return null;
              const { rota, rotulo, icone: Icone } = entrada;
              return (
                <NavLink key={rota} to={rota} end={rota === '/'} onClick={onFechar} className={classeLink}>
                  <Icone size={18} />
                  {rotulo}
                </NavLink>
              );
            }

            const filhos = entrada.itens.filter(visivel);
            if (filhos.length === 0) return null;
            const GrupoIcone = entrada.icone;
            const temAtivo = filhos.some((f) => pathname.startsWith(f.rota));
            // Recolhido por padrão e aberto quando se está numa tela do grupo; o clique sempre manda
            const aberto = gruposAbertos[entrada.rotulo] ?? temAtivo;
            return (
              <div key={entrada.rotulo}>
                <button
                  type="button"
                  onClick={() => setGruposAbertos((g) => ({ ...g, [entrada.rotulo]: !aberto }))}
                  aria-expanded={aberto}
                  className="flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium text-slate-300 transition-colors hover:bg-white/5 hover:text-white"
                >
                  <GrupoIcone size={18} />
                  <span className="flex-1 text-left">{entrada.rotulo}</span>
                  <ChevronDown size={16} className={`transition-transform ${aberto ? '' : '-rotate-90'}`} />
                </button>
                {aberto && (
                  <div className="mt-1 ml-5 space-y-1 border-l border-white/10 pl-2">
                    {filhos.map(({ rota, rotulo, icone: Icone }) => (
                      <NavLink
                        key={rota}
                        to={rota}
                        end={rota === '/placas' || rota === '/financeiro' || rota === '/vendas' || rota === '/estoque'}
                        onClick={onFechar}
                        className={classeLink}
                      >
                        <Icone size={16} />
                        {rotulo}
                      </NavLink>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <button
            type="button"
            onClick={() => {
              onFechar();
              signOut();
            }}
            className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-xs font-medium text-slate-400 hover:bg-white/5 hover:text-red-400 transition"
          >
            <LogOut size={16} />
            Sair da conta
          </button>
          <div className="mt-1 px-3 text-[11px] text-slate-500">{EMPRESA.nomeCurto}</div>
        </div>
      </aside>
    </>
  );
}
