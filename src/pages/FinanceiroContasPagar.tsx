import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Loader2,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import FiltroPeriodo from '../components/comum/FiltroPeriodo';
import ContaPagarDetalhes from '../components/compras/ContaPagarDetalhes';
import { CORES_SITUACAO_CONTA_PAGAR } from '../components/compras/cores';
import {
  listarContasPagar,
  listarFornecedoresParaCompras,
} from '../components/compras/fonteDeDados';
import NovaContaPagarModal from '../components/compras/NovaContaPagarModal';
import PagarContaModal from '../components/compras/PagarContaModal';
import {
  ITENS_COMPRAS_POR_PAGINA,
  diaLocalCompras,
  diferencaDiasLocais,
  situacaoContaPagar,
} from '../components/compras/regrasCompras';
import SeletorNivelDemo from '../components/compras/SeletorNivelDemo';
import {
  listarCategorias,
  listarContas,
  useNivelFinanceiro,
} from '../components/financeiro/fonteDeDados';
import { useAuth } from '../contexts/useAuth';
import type {
  Payable,
  PayableFilter,
  PayableListResult,
} from '../types/compras';
import type { FinancialAccount, FinancialCategory, Supplier } from '../types/financeiro';
import { formatarReais } from '../utils/dinheiro';
import { formatarData } from '../utils/ordens';

type SituacaoAba = NonNullable<PayableFilter['situacao']>;

const ABAS_CONTAS: readonly { id: SituacaoAba; rotulo: string }[] = [
  { id: 'abertas', rotulo: 'Abertas' },
  { id: 'vencidas', rotulo: 'Vencidas' },
  { id: 'proximos_7', rotulo: 'Próximos 7 dias' },
  { id: 'pagas', rotulo: 'Pagas' },
  { id: 'canceladas', rotulo: 'Canceladas' },
  { id: 'todas', rotulo: 'Todas' },
];

const SITUACOES_VALIDAS = new Set<SituacaoAba>([
  'abertas',
  'vencidas',
  'proximos_7',
  'pagas',
  'canceladas',
  'todas',
]);

export default function FinanceiroContasPagar() {
  const { profile } = useAuth();
  const { nivel } = useNivelFinanceiro(profile);
  const [searchParams, setSearchParams] = useSearchParams();

  const contaParamId = searchParams.get('conta');
  const sitParamRaw = searchParams.get('situacao') as SituacaoAba | null;
  const situacaoInicial: SituacaoAba =
    sitParamRaw && SITUACOES_VALIDAS.has(sitParamRaw) ? sitParamRaw : 'abertas';

  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] = useState<SituacaoAba>(situacaoInicial);
  const [dataInicio, setDataInicio] = useState(() => searchParams.get('de') ?? '');
  const [dataFim, setDataFim] = useState(() => searchParams.get('ate') ?? '');
  const [fornecedorId, setFornecedorId] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [pagina, setPagina] = useState(0);

  const [fornecedores, setFornecedores] = useState<Supplier[]>([]);
  const [categorias, setCategorias] = useState<FinancialCategory[]>([]);
  const [contasFinanceiras, setContasFinanceiras] = useState<FinancialAccount[]>([]);

  const [resultado, setResultado] = useState<PayableListResult>({
    itens: [],
    total: 0,
    total_cents: 0,
  });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [modalNova, setModalNova] = useState(false);
  const [contaPagarRapido, setContaPagarRapido] = useState<Payable | null>(null);

  const pedidoAtual = useRef(0);

  // Sincroniza quando o usuário chega por link filtrado da Visão geral
  const chaveFiltroUrl = `${searchParams.get('situacao') ?? ''}|${searchParams.get('de') ?? ''}|${searchParams.get('ate') ?? ''}`;
  const [chaveFiltroUrlAnterior, setChaveFiltroUrlAnterior] = useState(chaveFiltroUrl);
  if (chaveFiltroUrl !== chaveFiltroUrlAnterior) {
    setChaveFiltroUrlAnterior(chaveFiltroUrl);
    const s = searchParams.get('situacao') as SituacaoAba | null;
    if (s && SITUACOES_VALIDAS.has(s)) {
      setSituacao(s);
      setPagina(0);
    }
    const de = searchParams.get('de');
    const ate = searchParams.get('ate');
    if (de !== null || ate !== null) {
      setDataInicio(de ?? '');
      setDataFim(ate ?? '');
      setPagina(0);
    }
  }

  useEffect(() => {
    if (nivel !== 'completo') return;
    let ativo = true;
    Promise.all([
      listarFornecedoresParaCompras(),
      listarCategorias().catch(() => [] as FinancialCategory[]),
      listarContas().catch(() => [] as FinancialAccount[]),
    ]).then(([forns, cats, contas]) => {
      if (!ativo) return;
      setFornecedores(forns);
      setCategorias(cats);
      setContasFinanceiras(contas);
    });
    return () => {
      ativo = false;
    };
  }, [nivel]);

  const carregar = useCallback(async () => {
    const pedido = ++pedidoAtual.current;
    setCarregando(true);
    setErro(null);
    try {
      const res = await listarContasPagar({
        pagina,
        busca,
        situacao,
        dataInicio: dataInicio || undefined,
        dataFim: dataFim || undefined,
        fornecedorId: fornecedorId || undefined,
        categoriaId: categoriaId || undefined,
      });
      if (pedido !== pedidoAtual.current) return;
      setResultado(res);
    } catch (e) {
      if (pedido !== pedidoAtual.current) return;
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar as contas a pagar.');
    } finally {
      if (pedido === pedidoAtual.current) setCarregando(false);
    }
  }, [pagina, busca, situacao, dataInicio, dataFim, fornecedorId, categoriaId]);

  useEffect(() => {
    if (nivel !== 'completo') return;
    const timer = setTimeout(() => {
      void carregar();
    }, 180);
    return () => clearTimeout(timer);
  }, [carregar, nivel]);

  const abrirConta = (id: string) => {
    const proximo = new URLSearchParams(searchParams);
    proximo.set('conta', id);
    setSearchParams(proximo, { replace: true });
  };

  const fecharConta = () => {
    const proximo = new URLSearchParams(searchParams);
    proximo.delete('conta');
    setSearchParams(proximo, { replace: true });
  };

  if (nivel !== 'completo') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Contas a pagar</h1>
            <p className="mt-1 text-xs text-slate-500">
              Boletos, compras de fornecedores e despesas fixas mensais.
            </p>
          </div>
          <SeletorNivelDemo />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-800">Acesso restrito</p>
          <p className="mt-1 text-xs text-slate-500">
            Contas a pagar estão disponíveis apenas para o acesso financeiro completo.
          </p>
        </div>
      </div>
    );
  }

  const hoje = diaLocalCompras();
  const totalPaginas = Math.max(1, Math.ceil(resultado.total / ITENS_COMPRAS_POR_PAGINA));
  const categoriasDespesa = categorias.filter((c) => c.active && c.kind === 'despesa');

  return (
    <div className="space-y-6">
      {/* Cabeçalho (Regra 1 do GEMINI.md) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Contas a pagar</h1>
          <p className="mt-1 text-xs text-slate-500">
            Parcelas de notas de compra e despesas mensais da empresa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <SeletorNivelDemo />
          <button
            type="button"
            onClick={() => setModalNova(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus size={16} />
            Nova conta
          </button>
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
            placeholder="Buscar descrição, fornecedor ou documento..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          {ABAS_CONTAS.map((op) => (
            <button
              key={op.id}
              type="button"
              onClick={() => {
                setSituacao(op.id);
                setPagina(0);
              }}
              className={`rounded-lg px-2.5 py-1.5 transition ${
                situacao === op.id
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {op.rotulo}
            </button>
          ))}
        </div>

        <FiltroPeriodo
          idPrefixo="contas-pagar"
          dataInicio={dataInicio}
          dataFim={dataFim}
          onMudar={(ini, fim) => {
            setDataInicio(ini);
            setDataFim(fim);
            setPagina(0);
          }}
          classe="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
        />

        <select
          value={fornecedorId}
          aria-label="Filtrar por fornecedor"
          onChange={(e) => {
            setFornecedorId(e.target.value);
            setPagina(0);
          }}
          className="max-w-48 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="">Todos os fornecedores</option>
          {fornecedores.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>

        <select
          value={categoriaId}
          aria-label="Filtrar por categoria"
          onChange={(e) => {
            setCategoriaId(e.target.value);
            setPagina(0);
          }}
          className="max-w-48 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="">Todas as categorias</option>
          {categoriasDespesa.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Tabela */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {carregando ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 size={20} className="mr-2 animate-spin text-blue-600" />
            <span className="text-sm font-medium">Carregando contas a pagar...</span>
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
            Nenhuma conta encontrada com esses filtros.
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Vencimento</th>
                    <th className="px-3 py-3">Descrição</th>
                    <th className="px-3 py-3">Fornecedor</th>
                    <th className="px-3 py-3">Categoria</th>
                    <th className="px-3 py-3 text-right">Valor</th>
                    <th className="px-3 py-3">Situação</th>
                    <th className="px-4 py-3 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {resultado.itens.map((c) => {
                    const sit = situacaoContaPagar(c, hoje);
                    const estiloSit = CORES_SITUACAO_CONTA_PAGAR[sit];
                    const diasAtraso =
                      sit === 'vencida' ? diferencaDiasLocais(c.due_date, hoje) : 0;

                    return (
                      <tr
                        key={c.id}
                        onClick={() => abrirConta(c.id)}
                        className="cursor-pointer hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3 whitespace-nowrap tabular-nums font-medium text-slate-800">
                          {formatarData(c.due_date)}
                        </td>
                        <td className="px-3 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-900">{c.description}</span>
                            {c.installment_label && (
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                                {c.installment_label}
                              </span>
                            )}
                          </div>
                          {c.document_ref && (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {c.purchase_invoice_id ? (
                                <Link
                                  to={`/estoque/notas?nota=${c.purchase_invoice_id}`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="font-semibold text-blue-600 hover:underline"
                                >
                                  {c.document_ref}
                                </Link>
                              ) : (
                                c.document_ref
                              )}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-3 text-slate-700">{c.supplier_name ?? '—'}</td>
                        <td className="px-3 py-3 text-slate-600">{c.category_name ?? '—'}</td>
                        <td className="px-3 py-3 text-right font-semibold whitespace-nowrap tabular-nums text-slate-900">
                          {formatarReais(
                            c.status === 'paga'
                              ? (c.paid_amount_cents ?? c.amount_cents)
                              : c.amount_cents,
                          )}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${estiloSit.classe}`}
                          >
                            {estiloSit.rotulo}
                            {sit === 'vencida' && diasAtraso > 0
                              ? ` · há ${diasAtraso} ${diasAtraso === 1 ? 'dia' : 'dias'}`
                              : ''}
                            {sit === 'paga' && c.paid_date ? ` · ${formatarData(c.paid_date)}` : ''}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          {c.status === 'aberta' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setContaPagarRapido(c);
                              }}
                              className="rounded-lg bg-blue-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-blue-700"
                            >
                              Pagar
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Rodapé + Paginação */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/50 px-4 py-3 text-xs text-slate-600">
              <span className="font-semibold tabular-nums text-slate-800">
                {resultado.total} {resultado.total === 1 ? 'conta' : 'contas'} · Total{' '}
                {formatarReais(resultado.total_cents)}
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

      {/* Painel da conta por cima */}
      {contaParamId && (
        <ContaPagarDetalhes
          contaId={contaParamId}
          fornecedores={fornecedores}
          categorias={categorias}
          contasFinanceiras={contasFinanceiras}
          onFechar={fecharConta}
          onAtualizado={() => void carregar()}
        />
      )}

      {/* Modal: Nova conta */}
      <NovaContaPagarModal
        aberto={modalNova}
        fornecedores={fornecedores}
        categorias={categorias}
        onFechar={() => setModalNova(false)}
        onCriada={() => {
          setModalNova(false);
          void carregar();
        }}
      />

      {/* Modal: Pagar da linha */}
      <PagarContaModal
        conta={contaPagarRapido}
        contasFinanceiras={contasFinanceiras}
        onFechar={() => setContaPagarRapido(null)}
        onPago={() => {
          setContaPagarRapido(null);
          void carregar();
        }}
      />
    </div>
  );
}
