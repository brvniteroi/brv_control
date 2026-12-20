import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import AjustarEstoqueModal from '../components/compras/AjustarEstoqueModal';
import { CORES_SITUACAO_ESTOQUE } from '../components/compras/cores';
import {
  listarCategoriasEstoque,
  listarEstoque,
  sincronizarNivelComprasDemo,
} from '../components/compras/fonteDeDados';
import ProdutoEstoqueDetalhes from '../components/compras/ProdutoEstoqueDetalhes';
import {
  ITENS_COMPRAS_POR_PAGINA,
  formatarQuantidade,
} from '../components/compras/regrasCompras';
import SeletorNivelDemo from '../components/compras/SeletorNivelDemo';
import { useNivelFinanceiro } from '../components/financeiro/fonteDeDados';
import { useAuth } from '../contexts/useAuth';
import type { StockFilter, StockItem, StockListResult } from '../types/compras';
import { formatarReais } from '../utils/dinheiro';
import { formatarData } from '../utils/ordens';

const ABAS_ESTOQUE: readonly {
  id: NonNullable<StockFilter['situacao']>;
  rotulo: string;
}[] = [
  { id: 'todos', rotulo: 'Todos' },
  { id: 'abaixo_minimo', rotulo: 'Abaixo do mínimo' },
  { id: 'zerados', rotulo: 'Zerados' },
  { id: 'negativos', rotulo: 'Negativos' },
];

export default function Estoque() {
  const { profile } = useAuth();
  const ehEscritorio = profile?.role === 'admin' || profile?.role === 'escritorio';
  const { nivel } = useNivelFinanceiro(profile);
  const ehCompleto = nivel === 'completo';

  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState<NonNullable<StockFilter['situacao']>>('todos');
  const [categoria, setCategoria] = useState('');
  const [pagina, setPagina] = useState(0);

  const [categorias, setCategorias] = useState<string[]>([]);
  const [resultado, setResultado] = useState<StockListResult>({
    itens: [],
    total: 0,
    total_value_cents: null,
  });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [produtoAberto, setProdutoAberto] = useState<StockItem | null>(null);
  const [modalAjustar, setModalAjustar] = useState(false);

  const pedidoAtual = useRef(0);

  useEffect(() => {
    sincronizarNivelComprasDemo(nivel);
  }, [nivel]);

  useEffect(() => {
    if (!ehEscritorio) return;
    let ativo = true;
    listarCategoriasEstoque()
      .then((cats) => {
        if (ativo) setCategorias(cats);
      })
      .catch(() => {
        // segue sem travar
      });
    return () => {
      ativo = false;
    };
  }, [ehEscritorio]);

  const carregar = useCallback(async () => {
    const pedido = ++pedidoAtual.current;
    setCarregando(true);
    setErro(null);
    try {
      sincronizarNivelComprasDemo(nivel);
      const res = await listarEstoque({
        pagina,
        busca,
        situacao,
        categoria: categoria || undefined,
      });
      if (pedido !== pedidoAtual.current) return;
      setResultado(res);
    } catch (e) {
      if (pedido !== pedidoAtual.current) return;
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar o estoque.');
    } finally {
      if (pedido === pedidoAtual.current) setCarregando(false);
    }
  }, [pagina, busca, situacao, categoria, nivel]);

  useEffect(() => {
    if (!ehEscritorio) return;
    const timer = setTimeout(() => {
      void carregar();
    }, 180);
    return () => clearTimeout(timer);
  }, [carregar, ehEscritorio]);

  if (!ehEscritorio) {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Estoque</h1>
            <p className="mt-1 text-xs text-slate-500">Saldo atual de peças e materiais.</p>
          </div>
          <SeletorNivelDemo />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-800">Acesso restrito</p>
          <p className="mt-1 text-xs text-slate-500">
            A consulta de estoque está disponível apenas para o escritório e administradores.
          </p>
        </div>
      </div>
    );
  }

  const totalPaginas = Math.max(1, Math.ceil(resultado.total / ITENS_COMPRAS_POR_PAGINA));

  return (
    <div className="space-y-6">
      {/* Cabeçalho (Regra 1 do GEMINI.md) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Estoque</h1>
          <p className="mt-1 text-xs text-slate-500">
            Saldo atual de peças e materiais que controlam estoque.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SeletorNivelDemo />
          {ehCompleto && (
            <button
              type="button"
              onClick={() => setModalAjustar(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <SlidersHorizontal size={16} />
              Ajustar
            </button>
          )}
        </div>
      </div>

      {/* Barra de filtros única (Regra 2 do GEMINI.md) */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative min-w-52 flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={busca}
            onChange={(e) => {
              setBusca(e.target.value);
              setPagina(0);
            }}
            placeholder="Buscar por código, nome ou fabricante..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          {ABAS_ESTOQUE.map((op) => (
            <button
              key={op.id}
              type="button"
              onClick={() => {
                setSituacao(op.id);
                setPagina(0);
              }}
              className={`rounded-lg px-3 py-1.5 transition ${
                situacao === op.id
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {op.rotulo}
            </button>
          ))}
        </div>

        <select
          value={categoria}
          aria-label="Filtrar por categoria"
          onChange={(e) => {
            setCategoria(e.target.value);
            setPagina(0);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="">Todas as categorias</option>
          {categorias.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      {/* Tabela */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {carregando ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 size={20} className="mr-2 animate-spin text-blue-600" />
            <span className="text-sm font-medium">Carregando estoque...</span>
          </div>
        ) : erro ? (
          <div className="p-8 text-center">
            <p className="text-sm font-semibold text-red-700">{erro}</p>
            <button
              type="button"
              onClick={() => void carregar()}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} />
              Tentar de novo
            </button>
          </div>
        ) : resultado.itens.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Nenhum produto encontrado com esses filtros.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Código</th>
                    <th className="px-3 py-3">Produto</th>
                    <th className="px-3 py-3">Categoria</th>
                    <th className="px-3 py-3 text-right">Saldo</th>
                    <th className="px-3 py-3 text-right">Mínimo</th>
                    <th className="px-3 py-3">Situação</th>
                    <th className="px-3 py-3">Última entrada</th>
                    <th className="px-3 py-3">Última saída</th>
                    {ehCompleto && (
                      <>
                        <th className="px-3 py-3 text-right">Custo médio</th>
                        <th className="px-3 py-3 text-right">Último custo</th>
                        <th className="px-4 py-3 text-right">Valor em estoque</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {resultado.itens.map((p) => {
                    const estiloSit = CORES_SITUACAO_ESTOQUE[p.status];
                    return (
                      <tr
                        key={p.catalog_item_id}
                        onClick={() => setProdutoAberto(p)}
                        className="cursor-pointer hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3 font-mono text-[11px] whitespace-nowrap text-slate-500">
                          {p.code}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-slate-900">{p.name}</p>
                          {p.manufacturer && (
                            <p className="text-[11px] text-slate-500">{p.manufacturer}</p>
                          )}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                          {p.category ?? '—'}
                        </td>
                        <td
                          className={`px-3 py-3 text-right font-bold whitespace-nowrap tabular-nums ${
                            p.status === 'negativo' ? 'text-red-700' : 'text-slate-900'
                          }`}
                        >
                          {formatarQuantidade(p.stock_quantity)} {p.unit}
                        </td>
                        <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums text-slate-600">
                          {p.min_stock_quantity > 0
                            ? `${formatarQuantidade(p.min_stock_quantity)} ${p.unit}`
                            : '—'}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          {p.status === 'ok' ? (
                            <span className="font-semibold text-emerald-700">OK</span>
                          ) : (
                            <span
                              className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${estiloSit.classe}`}
                            >
                              {estiloSit.rotulo}
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap tabular-nums text-slate-600">
                          {formatarData(p.last_entry_date)}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap tabular-nums text-slate-600">
                          {formatarData(p.last_exit_date)}
                        </td>
                        {ehCompleto && (
                          <>
                            <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums text-slate-700">
                              {p.average_cost_cents !== null
                                ? formatarReais(p.average_cost_cents)
                                : '—'}
                            </td>
                            <td className="px-3 py-3 text-right whitespace-nowrap tabular-nums text-slate-700">
                              {p.last_cost_cents !== null ? formatarReais(p.last_cost_cents) : '—'}
                            </td>
                            <td className="px-4 py-3 text-right font-semibold whitespace-nowrap tabular-nums text-slate-900">
                              {p.stock_value_cents !== null
                                ? formatarReais(p.stock_value_cents)
                                : '—'}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Rodapé + Paginação */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-xs text-slate-600">
              <span className="font-semibold tabular-nums text-slate-800">
                {resultado.total} {resultado.total === 1 ? 'produto' : 'produtos'}
                {ehCompleto && resultado.total_value_cents !== null
                  ? ` · Valor em estoque ${formatarReais(resultado.total_value_cents)}`
                  : ''}
              </span>

              {totalPaginas > 1 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={pagina === 0}
                    onClick={() => setPagina((p) => Math.max(0, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft size={14} />
                    Anterior
                  </button>
                  <span className="tabular-nums">
                    Página {pagina + 1} de {totalPaginas}
                  </span>
                  <button
                    type="button"
                    disabled={pagina + 1 >= totalPaginas}
                    onClick={() => setPagina((p) => p + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Próxima
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {/* Painel do produto por cima */}
      {produtoAberto && (
        <ProdutoEstoqueDetalhes
          produtoInicial={produtoAberto}
          ehCompleto={ehCompleto}
          onFechar={() => setProdutoAberto(null)}
          onAtualizado={() => void carregar()}
        />
      )}

      {/* Modal: Ajustar estoque (só nível completo) */}
      {ehCompleto && (
        <AjustarEstoqueModal
          aberto={modalAjustar}
          onFechar={() => setModalAjustar(false)}
          onAjustado={() => {
            setModalAjustar(false);
            void carregar();
          }}
        />
      )}
    </div>
  );
}
