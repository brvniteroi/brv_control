import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, Loader2, RefreshCw, Search, Trash2 } from 'lucide-react';
import {
  aplicarContagem,
  listarCategoriasEstoque,
  listarProdutosParaContagem,
} from '../components/compras/fonteDeDados';
import {
  diaLocalCompras,
  formatarQuantidade,
  parseNumeroPtBr,
} from '../components/compras/regrasCompras';
import SeletorNivelDemo from '../components/compras/SeletorNivelDemo';
import { useNivelFinanceiro } from '../components/financeiro/fonteDeDados';
import ModalDialogoVendas from '../components/vendas/ModalDialogoVendas';
import { useAuth } from '../contexts/useAuth';
import type { StockCountCandidate } from '../types/compras';
import { formatarData } from '../utils/ordens';

const CHAVE_RASCUNHO = 'brv_estoque_contagem_rascunho_v1';

interface RascunhoContagem {
  valores: Record<string, string>;
  controlar: Record<string, boolean>;
  motivo: string;
}

function lerRascunho(motivoPadrao: string): RascunhoContagem {
  try {
    const bruto = localStorage.getItem(CHAVE_RASCUNHO);
    if (!bruto) return { valores: {}, controlar: {}, motivo: motivoPadrao };
    const parsed = JSON.parse(bruto) as Partial<RascunhoContagem>;
    return {
      valores: parsed.valores ?? {},
      controlar: parsed.controlar ?? {},
      motivo: parsed.motivo || motivoPadrao,
    };
  } catch {
    return { valores: {}, controlar: {}, motivo: motivoPadrao };
  }
}

export default function EstoqueContagem() {
  const { profile } = useAuth();
  const atorNome = profile?.full_name || 'Usuário';
  const { nivel } = useNivelFinanceiro(profile);

  const motivoPadrao = `Contagem de ${formatarData(diaLocalCompras())}`;
  const inicial = useMemo(() => lerRascunho(motivoPadrao), [motivoPadrao]);

  const [busca, setBusca] = useState('');
  const [categoria, setCategoria] = useState('');
  const [apenasControlados, setApenasControlados] = useState(true);

  const [categorias, setCategorias] = useState<string[]>([]);
  const [produtos, setProdutos] = useState<StockCountCandidate[]>([]);
  const [todosProdutos, setTodosProdutos] = useState<StockCountCandidate[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [valores, setValores] = useState<Record<string, string>>(inicial.valores);
  const [controlar, setControlar] = useState<Record<string, boolean>>(inicial.controlar);
  const [motivo, setMotivo] = useState(inicial.motivo);

  const [modalConfirmar, setModalConfirmar] = useState(false);
  const [aplicando, setAplicando] = useState(false);
  const [mensagemSucesso, setMensagemSucesso] = useState<string | null>(null);

  const pedidoAtual = useRef(0);

  // Persiste o rascunho no localStorage para não perder contagens longas
  useEffect(() => {
    try {
      const temAlgo =
        Object.keys(valores).length > 0 || Object.keys(controlar).length > 0;
      if (!temAlgo) {
        localStorage.removeItem(CHAVE_RASCUNHO);
      } else {
        localStorage.setItem(
          CHAVE_RASCUNHO,
          JSON.stringify({ valores, controlar, motivo } satisfies RascunhoContagem),
        );
      }
    } catch {
      // storage indisponível
    }
  }, [valores, controlar, motivo]);

  const carregar = useCallback(async () => {
    const pedido = ++pedidoAtual.current;
    setCarregando(true);
    setErro(null);
    try {
      const [visiveis, todos, cats] = await Promise.all([
        listarProdutosParaContagem({
          busca,
          categoria: categoria || undefined,
          apenasControlados,
        }),
        listarProdutosParaContagem({ apenasControlados: false }),
        listarCategoriasEstoque(),
      ]);
      if (pedido !== pedidoAtual.current) return;
      setProdutos(visiveis);
      setTodosProdutos(todos);
      setCategorias(cats);
    } catch (e) {
      if (pedido !== pedidoAtual.current) return;
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar os produtos.');
    } finally {
      if (pedido === pedidoAtual.current) setCarregando(false);
    }
  }, [busca, categoria, apenasControlados]);

  useEffect(() => {
    if (nivel !== 'completo') return;
    const timer = setTimeout(() => {
      void carregar();
    }, 150);
    return () => clearTimeout(timer);
  }, [carregar, nivel]);

  const resumo = useMemo(() => {
    const linhasMudam: {
      produto: StockCountCandidate;
      contado: number;
      diferenca: number;
      passaAControlar: boolean;
    }[] = [];
    let contados = 0;

    for (const p of todosProdutos) {
      const texto = valores[p.catalog_item_id] ?? '';
      if (!texto.trim()) continue;
      const num = parseNumeroPtBr(texto);
      if (num === null || num < 0) continue;
      const vaiControlar = p.controls_stock || !!controlar[p.catalog_item_id];
      if (!vaiControlar) continue;

      contados += 1;
      const dif = Math.round((num - p.stock_quantity) * 1000) / 1000;
      const passaAControlar = !p.controls_stock;
      if (dif !== 0 || passaAControlar) {
        linhasMudam.push({
          produto: p,
          contado: num,
          diferenca: dif,
          passaAControlar,
        });
      }
    }

    return { contados, linhasMudam };
  }, [todosProdutos, valores, controlar]);

  const handleLimpar = () => {
    setValores({});
    setControlar({});
    setMotivo(`Contagem de ${formatarData(diaLocalCompras())}`);
    setMensagemSucesso(null);
    setErro(null);
    try {
      localStorage.removeItem(CHAVE_RASCUNHO);
    } catch {
      // ignora
    }
  };

  const handleAplicar = async () => {
    setErro(null);
    if (!motivo.trim()) {
      setErro('Informe o motivo da contagem.');
      setModalConfirmar(false);
      return;
    }
    if (resumo.linhasMudam.length === 0) {
      setModalConfirmar(false);
      return;
    }

    setAplicando(true);
    try {
      const res = await aplicarContagem(
        {
          reason: motivo.trim(),
          lines: resumo.linhasMudam.map((l) => ({
            catalog_item_id: l.produto.catalog_item_id,
            counted_quantity: l.contado,
          })),
        },
        atorNome,
      );
      setModalConfirmar(false);
      handleLimpar();
      setMensagemSucesso(
        res.atualizados === 1
          ? 'Contagem aplicada: 1 produto atualizado.'
          : `Contagem aplicada: ${res.atualizados} produtos atualizados.`,
      );
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível aplicar a contagem.');
      setModalConfirmar(false);
    } finally {
      setAplicando(false);
    }
  };

  if (nivel !== 'completo') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Contagem</h1>
            <p className="mt-1 text-xs text-slate-500">
              Inventário e conferência de saldo em estoque.
            </p>
          </div>
          <SeletorNivelDemo />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-800">Acesso restrito</p>
          <p className="mt-1 text-xs text-slate-500">
            A contagem de estoque está disponível apenas para o acesso financeiro completo.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Cabeçalho (Regra 1 do GEMINI.md) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Contagem</h1>
          <p className="mt-1 text-xs text-slate-500">
            Inventário e estoque inicial: preencha o contado e aplique as diferenças.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SeletorNivelDemo />
          {resumo.contados > 0 && (
            <button
              type="button"
              onClick={handleLimpar}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Trash2 size={14} />
              Limpar contagem
            </button>
          )}
        </div>
      </div>

      {mensagemSucesso && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          <Check size={15} />
          {mensagemSucesso}
        </div>
      )}

      {erro && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {erro}
        </div>
      )}

      {/* Barra de filtros única */}
      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="relative min-w-52 flex-1">
          <Search
            size={16}
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar produto por código ou nome..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <select
          value={categoria}
          aria-label="Filtrar por categoria"
          onChange={(e) => setCategoria(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="">Todas as categorias</option>
          {categorias.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setApenasControlados(true)}
            className={`rounded-lg px-3 py-1.5 transition ${
              apenasControlados
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Só os que controlam estoque
          </button>
          <button
            type="button"
            onClick={() => setApenasControlados(false)}
            className={`rounded-lg px-3 py-1.5 transition ${
              !apenasControlados
                ? 'bg-white text-slate-900 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todos os produtos
          </button>
        </div>
      </div>

      {/* Tabela compacta */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {carregando ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 size={20} className="mr-2 animate-spin text-blue-600" />
            <span className="text-sm font-medium">Carregando produtos...</span>
          </div>
        ) : erro && produtos.length === 0 ? (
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
        ) : produtos.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Nenhum produto encontrado.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
                  <th className="w-28 px-4 py-3">Código</th>
                  <th className="px-3 py-3">Produto</th>
                  <th className="w-16 px-3 py-3">Unid.</th>
                  <th className="w-28 px-3 py-3 text-right">No sistema</th>
                  <th className="w-32 px-3 py-3 text-right">Contado</th>
                  <th className="w-28 px-3 py-3 text-right">Diferença</th>
                  {!apenasControlados && <th className="w-36 px-4 py-3">Controle</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {produtos.map((p, idx) => {
                  const texto = valores[p.catalog_item_id] ?? '';
                  const num = texto.trim() ? parseNumeroPtBr(texto) : null;
                  const dif =
                    num !== null ? Math.round((num - p.stock_quantity) * 1000) / 1000 : null;
                  const marcadoControlar = p.controls_stock || !!controlar[p.catalog_item_id];

                  return (
                    <tr key={p.catalog_item_id} className="hover:bg-slate-50/60">
                      <td className="px-4 py-2 font-mono text-[11px] text-slate-500">{p.code}</td>
                      <td className="px-3 py-2 font-medium text-slate-900">{p.name}</td>
                      <td className="px-3 py-2 text-slate-600">{p.unit}</td>
                      <td className="px-3 py-2 text-right tabular-nums text-slate-600">
                        {p.controls_stock ? formatarQuantidade(p.stock_quantity) : '—'}
                      </td>
                      <td className="px-3 py-2">
                        <input
                          id={`contagem-qtd-${idx}`}
                          type="text"
                          inputMode="decimal"
                          value={texto}
                          aria-label={`Quantidade contada de ${p.name}`}
                          placeholder="—"
                          onChange={(e) => {
                            const val = e.target.value;
                            setValores((prev) => {
                              const proximo = { ...prev };
                              if (!val.trim()) delete proximo[p.catalog_item_id];
                              else proximo[p.catalog_item_id] = val;
                              return proximo;
                            });
                            if (!p.controls_stock && val.trim()) {
                              setControlar((prev) => ({ ...prev, [p.catalog_item_id]: true }));
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              const proximo = document.getElementById(
                                `contagem-qtd-${idx + 1}`,
                              ) as HTMLInputElement | null;
                              proximo?.focus();
                              proximo?.select();
                            }
                          }}
                          className="block w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-right text-xs font-semibold tabular-nums text-slate-900 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none"
                        />
                      </td>
                      <td
                        className={`px-3 py-2 text-right font-bold tabular-nums ${
                          dif === null
                            ? 'text-slate-400'
                            : dif > 0
                              ? 'text-emerald-700'
                              : dif < 0
                                ? 'text-red-700'
                                : 'text-slate-500'
                        }`}
                      >
                        {dif === null
                          ? '—'
                          : dif === 0
                            ? '0'
                            : `${dif > 0 ? '+' : '−'}${formatarQuantidade(Math.abs(dif))}`}
                      </td>
                      {!apenasControlados && (
                        <td className="px-4 py-2">
                          {p.controls_stock ? (
                            <span className="text-[11px] text-slate-400">Já controla</span>
                          ) : (
                            <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-700">
                              <input
                                type="checkbox"
                                checked={marcadoControlar}
                                onChange={(e) =>
                                  setControlar((prev) => ({
                                    ...prev,
                                    [p.catalog_item_id]: e.target.checked,
                                  }))
                                }
                                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                              />
                              Controlar estoque
                            </label>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Rodapé com resumo, motivo e Aplicar contagem */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-slate-200 bg-slate-50/70 px-4 py-3.5">
          <div className="space-y-1 text-xs">
            <p className="font-semibold tabular-nums text-slate-800">
              {resumo.contados} {resumo.contados === 1 ? 'produto contado' : 'produtos contados'} ·{' '}
              {resumo.linhasMudam.length} com diferença
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label
                htmlFor="contagem-motivo"
                className="block text-[11px] font-semibold text-slate-600"
              >
                Motivo
              </label>
              <input
                id="contagem-motivo"
                type="text"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                className="mt-1 w-64 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <button
              type="button"
              disabled={resumo.linhasMudam.length === 0 || aplicando}
              onClick={() => setModalConfirmar(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {aplicando && <Loader2 size={14} className="animate-spin" />}
              Aplicar contagem
            </button>
          </div>
        </div>
      </div>

      {/* Modal de confirmação */}
      <ModalDialogoVendas
        aberto={modalConfirmar}
        onFechar={() => {
          if (!aplicando) setModalConfirmar(false);
        }}
        titulo="Aplicar contagem"
        larguraMax="max-w-md"
      >
        <div className="space-y-4 text-xs text-slate-700">
          <p className="text-sm text-slate-800">
            {resumo.linhasMudam.length === 1
              ? '1 produto terá o saldo atualizado:'
              : `${resumo.linhasMudam.length} produtos terão o saldo atualizado:`}
          </p>

          <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200">
            <ul className="divide-y divide-slate-100">
              {resumo.linhasMudam.map((l) => (
                <li
                  key={l.produto.catalog_item_id}
                  className="flex items-center justify-between gap-2 px-3 py-2"
                >
                  <span className="truncate font-medium text-slate-900">
                    {l.produto.code} — {l.produto.name}
                    {l.passaAControlar ? ' (passa a controlar)' : ''}
                  </span>
                  <span
                    className={`shrink-0 font-bold tabular-nums ${
                      l.diferenca > 0
                        ? 'text-emerald-700'
                        : l.diferenca < 0
                          ? 'text-red-700'
                          : 'text-slate-600'
                    }`}
                  >
                    {formatarQuantidade(l.contado)} {l.produto.unit}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <p className="text-slate-500">Motivo: {motivo}</p>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={aplicando}
              onClick={() => setModalConfirmar(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              disabled={aplicando}
              onClick={() => void handleAplicar()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {aplicando && <Loader2 size={14} className="animate-spin" />}
              Confirmar e aplicar
            </button>
          </div>
        </div>
      </ModalDialogoVendas>
    </div>
  );
}
