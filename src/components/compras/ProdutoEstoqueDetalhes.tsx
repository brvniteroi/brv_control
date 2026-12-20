import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, Check, Loader2, SlidersHorizontal } from 'lucide-react';
import type { StockItem, StockMovement } from '../../types/compras';
import { formatarReais } from '../../utils/dinheiro';
import { formatarData } from '../../utils/ordens';
import AjustarEstoqueModal from './AjustarEstoqueModal';
import { CORES_SITUACAO_ESTOQUE } from './cores';
import {
  listarEstoque,
  listarMovimentacoesEstoque,
  salvarEstoqueMinimo,
} from './fonteDeDados';
import { formatarQuantidade, parseNumeroPtBr } from './regrasCompras';
import TabelaMovimentacoesEstoque from './TabelaMovimentacoesEstoque';

interface ProdutoEstoqueDetalhesProps {
  produtoInicial: StockItem;
  ehCompleto: boolean;
  onFechar: () => void;
  onAtualizado: () => void;
}

export default function ProdutoEstoqueDetalhes({
  produtoInicial,
  ehCompleto,
  onFechar,
  onAtualizado,
}: ProdutoEstoqueDetalhesProps) {
  const [produto, setProduto] = useState<StockItem>(produtoInicial);
  const [minimoTexto, setMinimoTexto] = useState(() =>
    formatarQuantidade(produtoInicial.min_stock_quantity),
  );
  const [salvandoMinimo, setSalvandoMinimo] = useState(false);
  const [minimoSalvo, setMinimoSalvo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const [movimentacoes, setMovimentacoes] = useState<StockMovement[]>([]);
  const [carregandoMov, setCarregandoMov] = useState(true);
  const [modalAjustar, setModalAjustar] = useState(false);

  const carregar = useCallback(async () => {
    setCarregandoMov(true);
    setErro(null);
    try {
      const [est, mov] = await Promise.all([
        listarEstoque({ busca: produtoInicial.code }),
        listarMovimentacoesEstoque({ catalogItemId: produtoInicial.catalog_item_id }),
      ]);
      const encontrado = est.itens.find(
        (i) => i.catalog_item_id === produtoInicial.catalog_item_id,
      );
      if (encontrado) {
        setProduto(encontrado);
        setMinimoTexto(formatarQuantidade(encontrado.min_stock_quantity));
      }
      setMovimentacoes(mov.itens);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar as movimentações.');
    } finally {
      setCarregandoMov(false);
    }
  }, [produtoInicial.catalog_item_id, produtoInicial.code]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void carregar();
    }, 0);
    return () => clearTimeout(timer);
  }, [carregar]);

  useEffect(() => {
    const aoEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !modalAjustar) onFechar();
    };
    window.addEventListener('keydown', aoEsc);
    return () => window.removeEventListener('keydown', aoEsc);
  }, [onFechar, modalAjustar]);

  const handleSalvarMinimo = async () => {
    setErro(null);
    const num = parseNumeroPtBr(minimoTexto);
    if (num === null || num < 0) {
      setErro('Informe um estoque mínimo válido (zero ou maior).');
      return;
    }
    setSalvandoMinimo(true);
    try {
      const atualizado = await salvarEstoqueMinimo(produto.catalog_item_id, num);
      setProduto(atualizado);
      setMinimoTexto(formatarQuantidade(atualizado.min_stock_quantity));
      setMinimoSalvo(true);
      setTimeout(() => setMinimoSalvo(false), 1800);
      onAtualizado();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar o mínimo.');
    } finally {
      setSalvandoMinimo(false);
    }
  };

  const estiloSit = CORES_SITUACAO_ESTOQUE[produto.status];

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onFechar}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft size={14} />
              Voltar
            </button>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-slate-500">{produto.code}</span>
                <h1 className="text-base font-bold text-slate-900 sm:text-lg">{produto.name}</h1>
              </div>
              <p className="text-xs text-slate-500">
                Unidade: {produto.unit}
                {produto.category ? ` · ${produto.category}` : ''}
                {produto.manufacturer ? ` · ${produto.manufacturer}` : ''}
              </p>
            </div>
          </div>

          {ehCompleto && (
            <button
              type="button"
              onClick={() => setModalAjustar(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              <SlidersHorizontal size={14} />
              Ajustar
            </button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-5 px-4 py-5 sm:px-6">
        {erro && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
            {erro}
          </div>
        )}

        {/* Dados principais do produto */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <span className="text-xs text-slate-500">Saldo atual</span>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-3xl font-bold tabular-nums text-slate-900">
                  {formatarQuantidade(produto.stock_quantity)}
                </span>
                <span className="text-sm font-semibold text-slate-500">{produto.unit}</span>
              </div>
              <div className="mt-1.5">
                {produto.status === 'ok' ? (
                  <span className="text-xs font-semibold text-emerald-700">OK</span>
                ) : (
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${estiloSit.classe}`}
                  >
                    {estiloSit.rotulo}
                  </span>
                )}
              </div>
            </div>

            <div>
              <span className="text-xs text-slate-500">Estoque mínimo ({produto.unit})</span>
              {ehCompleto ? (
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="text"
                    inputMode="decimal"
                    value={minimoTexto}
                    aria-label="Estoque mínimo"
                    onChange={(e) => setMinimoTexto(e.target.value)}
                    className="w-24 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm font-semibold tabular-nums text-slate-800 focus:border-blue-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    disabled={salvandoMinimo}
                    onClick={() => void handleSalvarMinimo()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    {salvandoMinimo ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : minimoSalvo ? (
                      <Check size={13} className="text-emerald-600" />
                    ) : null}
                    {minimoSalvo ? 'Salvo' : 'Salvar'}
                  </button>
                </div>
              ) : (
                <p className="mt-1.5 text-lg font-bold tabular-nums text-slate-900">
                  {formatarQuantidade(produto.min_stock_quantity)} {produto.unit}
                </p>
              )}
              <p className="mt-2 text-[11px] text-slate-500">
                Última entrada: {formatarData(produto.last_entry_date)} · Última saída:{' '}
                {formatarData(produto.last_exit_date)}
              </p>
            </div>

            {ehCompleto && (
              <>
                <div>
                  <span className="text-xs text-slate-500">Custo médio / Último custo</span>
                  <p className="mt-1.5 text-lg font-bold tabular-nums text-slate-900">
                    {produto.average_cost_cents !== null
                      ? formatarReais(produto.average_cost_cents)
                      : '—'}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-slate-500">
                    Último:{' '}
                    {produto.last_cost_cents !== null
                      ? formatarReais(produto.last_cost_cents)
                      : '—'}
                  </p>
                </div>

                <div>
                  <span className="text-xs text-slate-500">Valor em estoque / Preço de venda</span>
                  <p className="mt-1.5 text-lg font-bold tabular-nums text-slate-900">
                    {produto.stock_value_cents !== null
                      ? formatarReais(produto.stock_value_cents)
                      : '—'}
                  </p>
                  <p className="mt-1 text-xs tabular-nums text-slate-500">
                    Venda: {formatarReais(produto.sale_price_cents)}
                  </p>
                </div>
              </>
            )}
          </div>
        </section>

        {/* Movimentações do produto */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
          <div className="border-b border-slate-100 px-4 py-3">
            <h2 className="text-sm font-bold text-slate-900">
              Movimentações ({movimentacoes.length})
            </h2>
          </div>

          {carregandoMov ? (
            <div className="flex items-center justify-center py-12 text-slate-500">
              <Loader2 size={18} className="mr-2 animate-spin text-blue-600" />
              <span className="text-xs font-medium">Carregando movimentações...</span>
            </div>
          ) : movimentacoes.length === 0 ? (
            <p className="px-4 py-10 text-center text-xs text-slate-500">
              Nenhuma movimentação registrada para este produto.
            </p>
          ) : (
            <TabelaMovimentacoesEstoque
              movimentacoes={movimentacoes}
              mostrarProduto={false}
              mostrarCusto={ehCompleto}
              podeAbrirNota={ehCompleto}
            />
          )}
        </section>
      </main>

      {ehCompleto && (
        <AjustarEstoqueModal
          aberto={modalAjustar}
          produtoInicial={produto}
          onFechar={() => setModalAjustar(false)}
          onAjustado={() => {
            setModalAjustar(false);
            void carregar();
            onAtualizado();
          }}
        />
      )}
    </div>
  );
}
