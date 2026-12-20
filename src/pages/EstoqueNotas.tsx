import { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  CloudDownload,
  FileCode2,
  FilePenLine,
  FileUp,
  Loader2,
  RefreshCw,
  Search,
} from 'lucide-react';
import FiltroPeriodo from '../components/comum/FiltroPeriodo';
import { CORES_SITUACAO_NOTA, ROTULO_ORIGEM_NOTA } from '../components/compras/cores';
import DigitarNotaModal from '../components/compras/DigitarNotaModal';
import {
  listarFornecedoresParaCompras,
  listarNotasCompra,
  sincronizarNotasRecebidas,
  ultimaBuscaNotas,
} from '../components/compras/fonteDeDados';
import ImportarXmlModal from '../components/compras/ImportarXmlModal';
import NotaCompraDetalhes from '../components/compras/NotaCompraDetalhes';
import {
  ITENS_COMPRAS_POR_PAGINA,
  diaLocalCompras,
  diferencaDiasLocais,
  extrairDiaLocalCompras,
  formatarDiaHoraCurta,
} from '../components/compras/regrasCompras';
import SeletorNivelDemo from '../components/compras/SeletorNivelDemo';
import { useNivelFinanceiro } from '../components/financeiro/fonteDeDados';
import { useAuth } from '../contexts/useAuth';
import type {
  PurchaseInvoiceFilter,
  PurchaseInvoiceListResult,
  PurchaseInvoiceSource,
} from '../types/compras';
import type { Supplier } from '../types/financeiro';
import { formatarReais } from '../utils/dinheiro';
import { formatarDocumento } from '../utils/documento';
import { formatarData } from '../utils/ordens';

const ABAS_SITUACAO: readonly {
  id: NonNullable<PurchaseInvoiceFilter['situacao']>;
  rotulo: string;
}[] = [
  { id: 'pendentes', rotulo: 'Pendentes' },
  { id: 'lancadas', rotulo: 'Lançadas' },
  { id: 'ignoradas', rotulo: 'Ignoradas' },
  { id: 'todas', rotulo: 'Todas' },
];

function IconeOrigem({ origem }: { origem: PurchaseInvoiceSource }) {
  const titulo = ROTULO_ORIGEM_NOTA[origem];
  if (origem === 'focus') {
    return (
      <span title={titulo} className="inline-flex items-center text-blue-600">
        <CloudDownload size={15} />
      </span>
    );
  }
  if (origem === 'xml') {
    return (
      <span title={titulo} className="inline-flex items-center text-slate-600">
        <FileCode2 size={15} />
      </span>
    );
  }
  return (
    <span title={titulo} className="inline-flex items-center text-slate-500">
      <FilePenLine size={15} />
    </span>
  );
}

export default function EstoqueNotas() {
  const { profile } = useAuth();
  const { nivel } = useNivelFinanceiro(profile);
  const [searchParams, setSearchParams] = useSearchParams();

  const notaParamId = searchParams.get('nota');

  const [busca, setBusca] = useState('');
  const [situacao, setSituacao] =
    useState<NonNullable<PurchaseInvoiceFilter['situacao']>>('pendentes');
  const [dataInicio, setDataInicio] = useState('');
  const [dataFim, setDataFim] = useState('');
  const [fornecedorId, setFornecedorId] = useState('');
  const [pagina, setPagina] = useState(0);

  const [fornecedores, setFornecedores] = useState<Supplier[]>([]);
  const [resultado, setResultado] = useState<PurchaseInvoiceListResult>({
    itens: [],
    total: 0,
    total_cents: 0,
  });
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const [ultimaBusca, setUltimaBusca] = useState<string | null>(null);
  const [sincronizando, setSincronizando] = useState(false);
  const [avisoSync, setAvisoSync] = useState<string | null>(null);

  const [modalXml, setModalXml] = useState(false);
  const [modalDigitar, setModalDigitar] = useState(false);

  const pedidoAtual = useRef(0);

  useEffect(() => {
    if (nivel !== 'completo') return;
    let ativo = true;
    Promise.all([listarFornecedoresParaCompras(), ultimaBuscaNotas()])
      .then(([forns, ultima]) => {
        if (!ativo) return;
        setFornecedores(forns);
        setUltimaBusca(ultima);
      })
      .catch(() => {
        // segue sem travar a tela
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
      const res = await listarNotasCompra({
        pagina,
        busca,
        situacao,
        dataInicio: dataInicio || undefined,
        dataFim: dataFim || undefined,
        fornecedorId: fornecedorId || undefined,
      });
      if (pedido !== pedidoAtual.current) return;
      setResultado(res);
    } catch (e) {
      if (pedido !== pedidoAtual.current) return;
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar as notas de compra.');
    } finally {
      if (pedido === pedidoAtual.current) setCarregando(false);
    }
  }, [pagina, busca, situacao, dataInicio, dataFim, fornecedorId]);

  useEffect(() => {
    if (nivel !== 'completo') return;
    const timer = setTimeout(() => {
      void carregar();
    }, 180);
    return () => clearTimeout(timer);
  }, [carregar, nivel]);

  const abrirNota = (id: string) => {
    const proximo = new URLSearchParams(searchParams);
    proximo.set('nota', id);
    setSearchParams(proximo, { replace: true });
  };

  const fecharNota = () => {
    const proximo = new URLSearchParams(searchParams);
    proximo.delete('nota');
    setSearchParams(proximo, { replace: true });
  };

  const handleSincronizar = async () => {
    setSincronizando(true);
    setAvisoSync(null);
    setErro(null);
    try {
      const res = await sincronizarNotasRecebidas();
      setUltimaBusca(res.ultima_busca_em);
      if (res.novas === 0 && res.atualizadas === 0) {
        setAvisoSync('Nenhuma nota nova');
      } else {
        const partes: string[] = [];
        if (res.novas > 0) {
          partes.push(res.novas === 1 ? '1 nota nova' : `${res.novas} notas novas`);
        }
        if (res.atualizadas > 0) {
          partes.push(
            res.atualizadas === 1 ? '1 atualizada' : `${res.atualizadas} atualizadas`,
          );
        }
        setAvisoSync(partes.join(', '));
      }
      await carregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível buscar notas novas.');
    } finally {
      setSincronizando(false);
    }
  };

  if (nivel !== 'completo') {
    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notas de compra</h1>
            <p className="mt-1 text-xs text-slate-500">
              Entrada de notas fiscais de fornecedores no estoque e no financeiro.
            </p>
          </div>
          <SeletorNivelDemo />
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <p className="text-base font-bold text-slate-800">Acesso restrito</p>
          <p className="mt-1 text-xs text-slate-500">
            Notas de compra estão disponíveis apenas para o acesso financeiro completo.
          </p>
        </div>
      </div>
    );
  }

  const hoje = diaLocalCompras();
  const totalPaginas = Math.max(1, Math.ceil(resultado.total / ITENS_COMPRAS_POR_PAGINA));

  return (
    <div className="space-y-6">
      {/* Cabeçalho (Regra 1 do GEMINI.md) */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notas de compra</h1>
          <p className="mt-1 text-xs text-slate-500">
            Última busca: {formatarDiaHoraCurta(ultimaBusca)}
            {avisoSync ? ` · ${avisoSync}` : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <SeletorNivelDemo />

          <button
            type="button"
            disabled={sincronizando}
            onClick={() => void handleSincronizar()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {sincronizando ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <CloudDownload size={16} />
            )}
            Buscar notas novas
          </button>

          <button
            type="button"
            onClick={() => setModalXml(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <FileUp size={16} />
            Importar XML
          </button>

          <button
            type="button"
            onClick={() => setModalDigitar(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
          >
            Digitar nota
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
            placeholder="Buscar fornecedor, número, chave, produto..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3.5 pl-9 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
          {ABAS_SITUACAO.map((op) => (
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

        <FiltroPeriodo
          idPrefixo="notas-compra"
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
          className="max-w-56 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
        >
          <option value="">Todos os fornecedores</option>
          {fornecedores.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name}
            </option>
          ))}
        </select>
      </div>

      {/* Tabela */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {carregando ? (
          <div className="flex items-center justify-center py-16 text-slate-500">
            <Loader2 size={20} className="mr-2 animate-spin text-blue-600" />
            <span className="text-sm font-medium">Carregando notas...</span>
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
            {situacao === 'pendentes' ? 'Nenhuma nota pendente' : 'Nenhuma nota encontrada'}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-4 py-3">Emissão</th>
                    <th className="px-3 py-3">Número / Série</th>
                    <th className="px-3 py-3">Fornecedor</th>
                    <th className="px-3 py-3 text-right">Valor</th>
                    <th className="px-3 py-3">Situação</th>
                    <th className="px-3 py-3 text-center">Origem</th>
                    <th className="px-3 py-3">Itens</th>
                    <th className="px-4 py-3">Contas a pagar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {resultado.itens.map((n) => {
                    const diasPendente =
                      n.status === 'pendente'
                        ? diferencaDiasLocais(extrairDiaLocalCompras(n.issued_at), hoje)
                        : 0;
                    return (
                      <tr
                        key={n.id}
                        onClick={() => abrirNota(n.id)}
                        className="cursor-pointer hover:bg-slate-50/80"
                      >
                        <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                          <span>{formatarData(n.issued_at)}</span>
                          {diasPendente > 30 && (
                            <span className="ml-1.5 font-semibold text-amber-700">
                              há {diasPendente} dias
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap font-semibold text-slate-900 tabular-nums">
                          {n.number}
                          {n.series ? `/${n.series}` : ''}
                        </td>
                        <td className="px-3 py-3">
                          <p className="font-semibold text-slate-900">{n.supplier_name}</p>
                          {n.supplier_document && (
                            <p className="text-[11px] tabular-nums text-slate-500">
                              {formatarDocumento(
                                n.supplier_document,
                                n.supplier_document.replace(/\D/g, '').length <= 11 ? 'PF' : 'PJ',
                              )}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right font-semibold whitespace-nowrap tabular-nums text-slate-900">
                          {formatarReais(n.total_cents)}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${CORES_SITUACAO_NOTA[n.status].classe}`}
                          >
                            {CORES_SITUACAO_NOTA[n.status].rotulo}
                          </span>
                        </td>
                        <td className="px-3 py-3 text-center">
                          <IconeOrigem origem={n.source} />
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap text-slate-600">
                          {n.has_items
                            ? n.items_count === 1
                              ? '1 item'
                              : `${n.items_count} itens`
                            : 'Resumo'}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-slate-600">
                          {n.payables_count > 0
                            ? `${n.payables_count} ${n.payables_count === 1 ? 'parcela' : 'parcelas'} · ${n.payables_open_count} ${n.payables_open_count === 1 ? 'aberta' : 'abertas'}`
                            : '—'}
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
                {resultado.total} {resultado.total === 1 ? 'nota' : 'notas'} · Total{' '}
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

      {/* Painel da nota por cima */}
      {notaParamId && (
        <NotaCompraDetalhes
          notaId={notaParamId}
          onFechar={fecharNota}
          onAtualizado={() => void carregar()}
        />
      )}

      {/* Modal: Importar XML */}
      <ImportarXmlModal
        aberto={modalXml}
        onFechar={() => setModalXml(false)}
        onImportado={() => {
          setModalXml(false);
          setSituacao('pendentes');
          setPagina(0);
          void carregar();
        }}
      />

      {/* Modal: Digitar nota */}
      <DigitarNotaModal
        aberto={modalDigitar}
        fornecedores={fornecedores}
        onFechar={() => setModalDigitar(false)}
        onCriada={(nova) => {
          setModalDigitar(false);
          setSituacao('pendentes');
          setPagina(0);
          void carregar();
          abrirNota(nova.id);
        }}
      />
    </div>
  );
}

