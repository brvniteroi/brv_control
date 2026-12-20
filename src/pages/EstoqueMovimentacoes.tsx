import { useCallback, useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, RefreshCw, Search } from 'lucide-react';
import FiltroPeriodo from '../components/comum/FiltroPeriodo';
import {
  listarMovimentacoesEstoque,
  sincronizarNivelComprasDemo,
} from '../components/compras/fonteDeDados';
import { ITENS_COMPRAS_POR_PAGINA } from '../components/compras/regrasCompras';
import SeletorNivelDemo from '../components/compras/SeletorNivelDemo';
import TabelaMovimentacoesEstoque from '../components/compras/TabelaMovimentacoesEstoque';
import { useNivelFinanceiro } from '../components/financeiro/fonteDeDados';
import { useAuth } from '../contexts/useAuth';
import type {
  StockMovementFilter,
  StockMovementListResult,
} from '../types/compras';

export default function EstoqueMovimentacoes() {
  const { profile } = useAuth();
  const ehEscritorio = profile?.role === 'admin' || profile?.role === 'escritorio';
  const { nivel } = useNivelFinanceiro(profile);
  const ehCompleto = nivel === 'completo';

  const [busca, setBusca] = useState('');
  const [tipo, setTipo] = useState<NonNullable<StockMovementFilter['tipo']>>('todos');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [pagina, setPagina] = useState(0);

  const [resultado, setResultado] = useState<StockMovementListResult>({
    itens: [],
    total: 0,
  });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const pedidoAtual = useRef(0);

  useEffect(() => {
    sincronizarNivelComprasDemo(nivel);
  }, [nivel]);

  const carregar = useCallback(async () => {
    const pedido = ++pedidoAtual.current;
    setCarregando(true);
    setErro(null);
    try {
      sincronizarNivelComprasDemo(nivel);
      const res = await listarMovimentacoesEstoque({
        pagina,
        busca,
        tipo,
        dataInicio: dataInicio || undefined,
        dataFim: dataFim || undefined,
      });
      if (pedido !== pedidoAtual.current) return;
      setResultado(res);
    } catch (e) {
      if (pedido !== pedidoAtual.current) return;
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar as movimentações.');
    } finally {
      if (pedido === pedidoAtual.current) setCarregando(false);
    }
  }, [pagina, busca, tipo, dataInicio, dataFim, nivel]);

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
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Movimentações</h1>
            <p className="mt-1 text-xs text-slate-500">Histórico imutável de entradas e saídas.</p>
          </div>
          <SeletorNivelDemo />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-800">Acesso restrito</p>
          <p className="mt-1 text-xs text-slate-500">
            As movimentações de estoque estão disponíveis apenas para o escritório e administradores.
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Movimentações</h1>
          <p className="mt-1 text-xs text-slate-500">
            Entradas de nota, saídas por venda, ajustes e contagens.
          </p>
        </div>
        <SeletorNivelDemo />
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
            placeholder="Buscar produto, nota ou venda..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <select
          value={tipo}
          aria-label="Filtrar por tipo de movimentação"
          onChange={(e) => {
            setTipo(e.target.value as NonNullable<StockMovementFilter['tipo']>);
            setPagina(0);
          }}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="todos">Todos os tipos</option>
          <option value="entrada_nota">Entrada de nota</option>
          <option value="estorno_nota">Estorno de nota</option>
          <option value="saida_venda">Saída por venda</option>
          <option value="estorno_venda">Estorno de venda</option>
          <option value="ajuste">Ajuste</option>
          <option value="contagem">Contagem</option>
        </select>

        <FiltroPeriodo
          idPrefixo="mov-estoque"
          dataInicio={dataInicio}
          dataFim={dataFim}
          onMudar={(ini, fim) => {
            setDataInicio(ini);
            setDataFim(fim);
            setPagina(0);
          }}
          classe="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
        />
      </div>

      {/* Tabela */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {carregando ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 size={20} className="mr-2 animate-spin text-blue-600" />
            <span className="text-sm font-medium">Carregando movimentações...</span>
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
            Nenhuma movimentação encontrada.
          </div>
        ) : (
          <>
            <TabelaMovimentacoesEstoque
              movimentacoes={resultado.itens}
              mostrarProduto
              mostrarCusto={ehCompleto}
              podeAbrirNota={ehCompleto}
            />

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-xs text-slate-600">
              <span className="font-semibold tabular-nums text-slate-800">
                {resultado.total}{' '}
                {resultado.total === 1 ? 'movimentação' : 'movimentações'}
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
    </div>
  );
}

