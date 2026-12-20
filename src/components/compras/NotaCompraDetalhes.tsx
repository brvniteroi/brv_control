import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  Copy,
  ExternalLink,
  Loader2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../../contexts/useAuth';
import type {
  CatalogLinkCandidate,
  EnterPurchaseItemInput,
  PurchaseInvoiceDetail,
  PurchaseInvoiceItem,
  PurchaseItemAction,
} from '../../types/compras';
import type { FinancialCategory, Supplier } from '../../types/financeiro';
import {
  centavosParaTextoInput,
  converterTextoParaCentavos,
  formatarReais,
  somarCentavos,
} from '../../utils/dinheiro';
import { formatarDocumento } from '../../utils/documento';
import { formatarData, formatarDataHora } from '../../utils/ordens';
import { formatarTelefone } from '../../utils/telefone';
import { listarCategorias } from '../financeiro/fonteDeDados';
import { UNIDADES_CATALOGO } from '../vendas/cores';
import ModalDialogoVendas from '../vendas/ModalDialogoVendas';
import {
  CORES_SITUACAO_CONTA_PAGAR,
  CORES_SITUACAO_NOTA,
  ROTULO_ACAO_ITEM_NOTA,
  ROTULO_MANIFESTACAO,
  ROTULO_ORIGEM_NOTA,
} from './cores';
import {
  buscarNotaCompra,
  buscarProdutosPorIds,
  darEntradaNotaCompra,
  desfazerEntradaNotaCompra,
  ignorarNotaCompra,
  listarFornecedoresParaCompras,
  manifestarNotaCompra,
  prepararEntradaNotaCompra,
  voltarNotaParaPendente,
} from './fonteDeDados';
import {
  custoPorUnidade,
  diaLocalCompras,
  formatarChaveAcesso,
  formatarQuantidade,
  margemPercentual,
  parseNumeroPtBr,
  semAcentoCompras,
  situacaoContaPagar,
} from './regrasCompras';
import SeletorFornecedor from './SeletorFornecedor';
import SeletorProdutoNota from './SeletorProdutoNota';

interface NotaCompraDetalhesProps {
  notaId: string;
  onFechar: () => void;
  onAtualizado: () => void;
}

interface EstadoItemEntrada {
  item: PurchaseInvoiceItem;
  action: PurchaseItemAction;
  produto: CatalogLinkCandidate | null;
  produtoNovo: EnterPurchaseItemInput['new_catalog_item'];
  linkSource: 'lembrado' | 'codigo_barras' | 'nenhum';
  fatorTexto: string;
  updateCost: boolean;
  novoPrecoTexto: string;
}

interface ParcelaEntrada {
  uid: string;
  due_date: string;
  amountTexto: string;
}

const INPUT =
  'mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none';

const CAMPO_CELULA =
  'block w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 focus:border-blue-500 focus:outline-none';

export default function NotaCompraDetalhes({
  notaId,
  onFechar,
  onAtualizado,
}: NotaCompraDetalhesProps) {
  const { profile } = useAuth();
  const atorNome = profile?.full_name || 'Usuário';

  const [nota, setNota] = useState<PurchaseInvoiceDetail | null>(null);
  const [fornecedores, setFornecedores] = useState<Supplier[]>([]);
  const [categorias, setCategorias] = useState<FinancialCategory[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [preparandoFocus, setPreparandoFocus] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [chaveCopiada, setChaveCopiada] = useState(false);

  // Estado da entrada (nota pendente com itens)
  const [fornecedorEscolhido, setFornecedorEscolhido] = useState<Supplier | null>(null);
  const [escolhendoFornecedor, setEscolhendoFornecedor] = useState(false);
  const [linhas, setLinhas] = useState<EstadoItemEntrada[]>([]);
  const [parcelas, setParcelas] = useState<ParcelaEntrada[]>([]);
  const [categoriaId, setCategoriaId] = useState('');
  const [dataEntrada, setDataEntrada] = useState(() => diaLocalCompras());
  const [confirmarReceita, setConfirmarReceita] = useState(true);
  const [salvando, setSalvando] = useState(false);

  // Menu "Mais" (Focus)
  const [menuMaisAberto, setMenuMaisAberto] = useState(false);

  // Modais auxiliares
  const [modalIgnorar, setModalIgnorar] = useState(false);
  const [motivoIgnorar, setMotivoIgnorar] = useState('');
  const [modalDesfazer, setModalDesfazer] = useState(false);
  const [motivoDesfazer, setMotivoDesfazer] = useState('');
  const [modalManifestar, setModalManifestar] = useState<'desconhecimento' | 'nao_realizada' | null>(null);
  const [justificativaManifestar, setJustificativaManifestar] = useState('');
  const [modalConfirmarSemParcelas, setModalConfirmarSemParcelas] = useState(false);

  // Modal "+ Cadastrar este produto"
  const [itemCadastrandoId, setItemCadastrandoId] = useState<string | null>(null);
  const [novoProdCodigo, setNovoProdCodigo] = useState('');
  const [novoProdNome, setNovoProdNome] = useState('');
  const [novoProdUnidade, setNovoProdUnidade] = useState('UN');
  const [novoProdNcm, setNovoProdNcm] = useState('');
  const [novoProdBarras, setNovoProdBarras] = useState('');
  const [novoProdPrecoTexto, setNovoProdPrecoTexto] = useState('');
  const [novoProdControlaEstoque, setNovoProdControlaEstoque] = useState(true);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const inicializarEdicao = useCallback(
    async (
      detalhe: PurchaseInvoiceDetail,
      listaFornecedores: Supplier[],
      listaCategorias: FinancialCategory[],
    ) => {
      const forn = detalhe.supplier_id
        ? (listaFornecedores.find((f) => f.id === detalhe.supplier_id) ?? null)
        : null;
      setFornecedorEscolhido(forn);
      setEscolhendoFornecedor(false);
      setDataEntrada(detalhe.entry_date ?? diaLocalCompras());
      setConfirmarReceita(detalhe.source === 'focus');

      // Carrega candidatos atuais para preencher custo anterior e preço de venda dos itens já vinculados
      const idsVinculados = [...new Set(detalhe.items.map((it) => it.catalog_item_id).filter((id): id is string => !!id))];
      const catalogo = await buscarProdutosPorIds(idsVinculados);
      const mapaCatalogo = new Map(catalogo.map((c) => [c.catalog_item_id, c]));

      setLinhas(
        detalhe.items.map((it) => {
          const prod = it.catalog_item_id
            ? (mapaCatalogo.get(it.catalog_item_id) ?? {
                catalog_item_id: it.catalog_item_id,
                code: it.catalog_item_code ?? '',
                name: it.catalog_item_name ?? '',
                unit: it.catalog_item_unit ?? it.unit,
                controls_stock: it.action === 'estoque',
                stock_quantity: 0,
                cost_cents: null,
                sale_price_cents: 0,
              })
            : null;
          return {
            item: it,
            action: it.action,
            produto: prod,
            produtoNovo: null,
            linkSource: it.link_source,
            fatorTexto: formatarQuantidade(it.conversion_factor || 1),
            updateCost: true,
            novoPrecoTexto: '',
          };
        }),
      );

      setParcelas(
        detalhe.installments.map((inst, idx) => ({
          uid: `parc-${idx}-${inst.number}`,
          due_date: inst.due_date,
          amountTexto: centavosParaTextoInput(inst.amount_cents),
        })),
      );

      const despesas = listaCategorias.filter((c) => c.active && c.kind === 'despesa');
      const padrao =
        despesas.find((c) => semAcentoCompras(c.name).includes('compra de mater')) ??
        despesas.find((c) => semAcentoCompras(c.name).includes('compra de pec')) ??
        despesas[0];
      setCategoriaId(padrao?.id ?? '');
    },
    [],
  );

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const [detalhe, forns, cats] = await Promise.all([
        buscarNotaCompra(notaId),
        listarFornecedoresParaCompras(),
        listarCategorias().catch(() => [] as FinancialCategory[]),
      ]);
      setNota(detalhe);
      setFornecedores(forns);
      setCategorias(cats);
      if (detalhe.status === 'pendente' && detalhe.has_items) {
        await inicializarEdicao(detalhe, forns, cats);
      }
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar a nota.');
    } finally {
      setCarregando(false);
    }
  }, [notaId, inicializarEdicao]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void carregar();
    }, 0);
    return () => clearTimeout(timer);
  }, [carregar]);

  useEffect(() => {
    const aoEsc = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        !modalIgnorar &&
        !modalDesfazer &&
        !modalManifestar &&
        !modalConfirmarSemParcelas &&
        !itemCadastrandoId
      ) {
        onFechar();
      }
    };
    window.addEventListener('keydown', aoEsc);
    return () => window.removeEventListener('keydown', aoEsc);
  }, [
    onFechar,
    modalIgnorar,
    modalDesfazer,
    modalManifestar,
    modalConfirmarSemParcelas,
    itemCadastrandoId,
  ]);

  const handlePrepararEntradaFocus = async () => {
    if (!nota) return;
    setPreparandoFocus(true);
    setErro(null);
    try {
      const completa = await prepararEntradaNotaCompra(nota.id);
      setNota(completa);
      await inicializarEdicao(completa, fornecedores, categorias);
      onAtualizado();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível buscar os itens na Receita.');
    } finally {
      setPreparandoFocus(false);
    }
  };

  const copiarChave = async () => {
    if (!nota?.access_key) return;
    try {
      await navigator.clipboard.writeText(nota.access_key);
      setChaveCopiada(true);
      setTimeout(() => setChaveCopiada(false), 1800);
    } catch {
      // navegador sem permissão de área de transferência
    }
  };

  // Avisos da nota (ex.: soma dos itens não bate com o total da nota)
  const avisosNota = useMemo(() => {
    if (!nota || !nota.has_items || nota.items.length === 0) return [];
    const lista: string[] = [];
    const somaItens = nota.items.reduce((acc, i) => somarCentavos(acc, i.total_cost_cents), 0);
    if (Math.abs(somaItens - nota.total_cents) > nota.items.length) {
      lista.push(
        `A soma dos itens (${formatarReais(somaItens)}) não bate com o total da nota (${formatarReais(nota.total_cents)}): confira frete, descontos e impostos antes de lançar.`,
      );
    }
    return lista;
  }, [nota]);

  const atualizarLinha = (itemId: string, parcial: Partial<EstadoItemEntrada>) => {
    setLinhas((prev) => prev.map((l) => (l.item.id === itemId ? { ...l, ...parcial } : l)));
  };

  const abrirModalNovoProduto = (linha: EstadoItemEntrada) => {
    setErroModal(null);
    setItemCadastrandoId(linha.item.id);
    setNovoProdCodigo(linha.item.supplier_code || '');
    setNovoProdNome(linha.item.description);
    setNovoProdUnidade(
      UNIDADES_CATALOGO.includes(linha.item.unit) ? linha.item.unit : 'UN',
    );
    setNovoProdNcm(linha.item.ncm ?? '');
    setNovoProdBarras(linha.item.barcode ?? '');
    // Preço de venda em branco: quem decide é o usuário (nada de margem inventada)
    setNovoProdPrecoTexto('');
    setNovoProdControlaEstoque(linha.action === 'estoque');
  };

  const salvarNovoProdutoNaLinha = (e: FormEvent) => {
    e.preventDefault();
    setErroModal(null);
    if (!itemCadastrandoId) return;
    if (!novoProdNome.trim()) {
      setErroModal('Informe o nome do produto.');
      return;
    }
    const preco = converterTextoParaCentavos(novoProdPrecoTexto) ?? 0;
    atualizarLinha(itemCadastrandoId, {
      produto: null,
      produtoNovo: {
        code: novoProdCodigo.trim() || `PRD-${Date.now().toString().slice(-4)}`,
        name: novoProdNome.trim(),
        unit: novoProdUnidade.trim().toUpperCase() || 'UN',
        ncm: novoProdNcm.trim() || null,
        barcode: novoProdBarras.trim() || null,
        sale_price_cents: Math.max(0, preco),
        controls_stock: novoProdControlaEstoque,
      },
      action: novoProdControlaEstoque ? 'estoque' : 'sem_estoque',
    });
    setItemCadastrandoId(null);
  };

  const itensSemVinculo = linhas.filter(
    (l) => l.action !== 'ignorar' && !l.produto && !l.produtoNovo,
  );

  const totalParcelasCents = parcelas.reduce(
    (acc, p) => somarCentavos(acc, Math.max(0, converterTextoParaCentavos(p.amountTexto) ?? 0)),
    0,
  );

  const executarEntrada = async () => {
    if (!nota) return;
    setErro(null);

    if (itensSemVinculo.length > 0) {
      setErro('Vincule ou cadastre um produto do catálogo em todas as linhas não ignoradas.');
      return;
    }

    const itensInput: EnterPurchaseItemInput[] = [];
    for (const l of linhas) {
      const fator = parseNumeroPtBr(l.fatorTexto);
      if (l.action !== 'ignorar' && (fator === null || fator <= 0)) {
        setErro(`Informe um fator maior que zero no item ${l.item.line_number}.`);
        return;
      }
      const novoPreco = l.novoPrecoTexto.trim()
        ? converterTextoParaCentavos(l.novoPrecoTexto)
        : null;
      if (l.novoPrecoTexto.trim() && (novoPreco === null || novoPreco <= 0)) {
        setErro(`Preço de venda inválido no item ${l.item.line_number}.`);
        return;
      }
      itensInput.push({
        item_id: l.item.id,
        action: l.action,
        catalog_item_id: l.action === 'ignorar' ? null : (l.produto?.catalog_item_id ?? null),
        new_catalog_item: l.action === 'ignorar' ? null : l.produtoNovo,
        conversion_factor: l.action === 'ignorar' ? 1 : (fator ?? 1),
        update_cost: l.updateCost,
        new_sale_price_cents: novoPreco,
      });
    }

    const parcelasValidas: { due_date: string; amount_cents: number }[] = [];
    for (let i = 0; i < parcelas.length; i++) {
      const p = parcelas[i];
      const valor = converterTextoParaCentavos(p.amountTexto);
      if (!p.due_date) {
        setErro(`Informe o vencimento da parcela ${i + 1}.`);
        return;
      }
      if (valor === null || valor <= 0) {
        setErro(`Informe o valor maior que zero na parcela ${i + 1}.`);
        return;
      }
      parcelasValidas.push({ due_date: p.due_date, amount_cents: valor });
    }

    setSalvando(true);
    try {
      await darEntradaNotaCompra(
        {
          invoice_id: nota.id,
          supplier_id: fornecedorEscolhido?.id ?? null,
          entry_date: dataEntrada || diaLocalCompras(),
          items: itensInput,
          payables: parcelasValidas,
          category_id: categoriaId || null,
          confirm_operation: nota.source === 'focus' ? confirmarReceita : false,
        },
        atorNome,
      );
      setModalConfirmarSemParcelas(false);
      onAtualizado();
      onFechar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível lançar a nota.');
    } finally {
      setSalvando(false);
    }
  };

  const handleCliqueLancar = () => {
    setErro(null);
    if (itensSemVinculo.length > 0) {
      setErro('Vincule ou cadastre um produto do catálogo em todas as linhas não ignoradas.');
      return;
    }
    if (parcelas.length === 0) {
      setModalConfirmarSemParcelas(true);
      return;
    }
    void executarEntrada();
  };

  const handleIgnorar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nota) return;
    if (!motivoIgnorar.trim()) {
      setErroModal('Informe o motivo para ignorar a nota.');
      return;
    }
    setSalvando(true);
    setErroModal(null);
    try {
      const atualizada = await ignorarNotaCompra(nota.id, motivoIgnorar.trim());
      setNota(atualizada);
      setModalIgnorar(false);
      setMotivoIgnorar('');
      onAtualizado();
    } catch (err) {
      setErroModal(err instanceof Error ? err.message : 'Erro ao ignorar nota.');
    } finally {
      setSalvando(false);
    }
  };

  const handleVoltarPendente = async () => {
    if (!nota) return;
    setSalvando(true);
    setErro(null);
    try {
      const atualizada = await voltarNotaParaPendente(nota.id);
      setNota(atualizada);
      if (atualizada.has_items) {
        await inicializarEdicao(atualizada, fornecedores, categorias);
      }
      onAtualizado();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Erro ao voltar a nota para pendente.');
    } finally {
      setSalvando(false);
    }
  };

  const handleDesfazerEntrada = async (e: FormEvent) => {
    e.preventDefault();
    if (!nota) return;
    if (!motivoDesfazer.trim()) {
      setErroModal('Informe o motivo para desfazer a entrada.');
      return;
    }
    setSalvando(true);
    setErroModal(null);
    try {
      const atualizada = await desfazerEntradaNotaCompra(nota.id, motivoDesfazer.trim(), atorNome);
      setNota(atualizada);
      setModalDesfazer(false);
      setMotivoDesfazer('');
      if (atualizada.has_items) {
        await inicializarEdicao(atualizada, fornecedores, categorias);
      }
      onAtualizado();
    } catch (err) {
      setErroModal(err instanceof Error ? err.message : 'Erro ao desfazer a entrada.');
    } finally {
      setSalvando(false);
    }
  };

  const handleManifestar = async (e: FormEvent) => {
    e.preventDefault();
    if (!nota || !modalManifestar) return;
    const texto = justificativaManifestar.trim();
    if (modalManifestar === 'nao_realizada' && (texto.length < 15 || texto.length > 255)) {
      setErroModal('A justificativa deve ter entre 15 e 255 caracteres.');
      return;
    }
    setSalvando(true);
    setErroModal(null);
    try {
      const atualizada = await manifestarNotaCompra(nota.id, modalManifestar, texto);
      setNota(atualizada);
      setModalManifestar(null);
      setJustificativaManifestar('');
      onAtualizado();
    } catch (err) {
      setErroModal(err instanceof Error ? err.message : 'Erro ao manifestar na Receita.');
    } finally {
      setSalvando(false);
    }
  };

  const temContaPaga = nota?.payables.some((p) => p.status === 'paga') ?? false;
  const categoriasDespesa = categorias.filter((c) => c.active && c.kind === 'despesa');
  const hoje = diaLocalCompras();

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50">
      {/* Barra superior (molde OrdemDetalhes.tsx) */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onFechar}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft size={14} />
              Voltar
            </button>

            {nota && (
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                    NF {nota.number}
                    {nota.series ? ` · série ${nota.series}` : ''}
                  </h1>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${CORES_SITUACAO_NOTA[nota.status].classe}`}
                  >
                    {CORES_SITUACAO_NOTA[nota.status].rotulo}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {ROTULO_ORIGEM_NOTA[nota.source]}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  {nota.supplier_name} · Emissão {formatarData(nota.issued_at)} ·{' '}
                  <strong className="tabular-nums text-slate-700">
                    {formatarReais(nota.total_cents)}
                  </strong>
                </p>
              </div>
            )}
          </div>

          {nota && (
            <div className="flex flex-wrap items-center gap-2">
              {nota.status === 'pendente' && (
                <>
                  {!nota.has_items ? (
                    <button
                      type="button"
                      disabled={preparandoFocus}
                      onClick={() => void handlePrepararEntradaFocus()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {preparandoFocus && <Loader2 size={14} className="animate-spin" />}
                      Dar entrada
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={salvando || itensSemVinculo.length > 0}
                      onClick={handleCliqueLancar}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {salvando && <Loader2 size={14} className="animate-spin" />}
                      Lançar nota
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      setErroModal(null);
                      setMotivoIgnorar('');
                      setModalIgnorar(true);
                    }}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Ignorar
                  </button>

                  {nota.source === 'focus' && (
                    <div className="relative">
                      <button
                        type="button"
                        onClick={() => setMenuMaisAberto((a) => !a)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        Mais
                        <ChevronDown size={14} />
                      </button>
                      {menuMaisAberto && (
                        <div className="absolute right-0 z-30 mt-1 w-52 rounded-xl border border-slate-200 bg-white py-1 shadow-sm">
                          <button
                            type="button"
                            onClick={() => {
                              setMenuMaisAberto(false);
                              setErroModal(null);
                              setJustificativaManifestar('');
                              setModalManifestar('desconhecimento');
                            }}
                            className="block w-full px-3 py-2 text-left text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            Desconhecer
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMenuMaisAberto(false);
                              setErroModal(null);
                              setJustificativaManifestar('');
                              setModalManifestar('nao_realizada');
                            }}
                            className="block w-full px-3 py-2 text-left text-xs font-medium text-red-700 hover:bg-red-50"
                          >
                            Operação não realizada
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}

              {nota.status === 'lancada' && (
                <button
                  type="button"
                  onClick={() => {
                    setErroModal(null);
                    setMotivoDesfazer('');
                    setModalDesfazer(true);
                  }}
                  className="rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Desfazer entrada
                </button>
              )}

              {nota.status === 'ignorada' && (
                <button
                  type="button"
                  disabled={salvando}
                  onClick={() => void handleVoltarPendente()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {salvando && <Loader2 size={14} className="animate-spin" />}
                  Voltar para pendente
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-5 sm:px-6">
        {carregando ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-500">
            <Loader2 size={20} className="mr-2 animate-spin text-blue-600" />
            <span className="text-sm font-medium">Carregando nota...</span>
          </div>
        ) : !nota ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-red-700">
              {erro ?? 'Nota não encontrada.'}
            </p>
          </div>
        ) : (
          <>
            {/* Faixa vermelha só para nota cancelada pelo fornecedor */}
            {nota.status === 'cancelada_emissor' && (
              <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-800">
                Nota cancelada pelo fornecedor na Receita. Disponível apenas para consulta.
              </div>
            )}

            {erro && (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                {erro}
              </div>
            )}

            {/* Dados da nota + chave copiável */}
            <section className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <span className="text-slate-500">Emissão</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {formatarDataHora(nota.issued_at)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Valor da nota</span>
                  <p className="mt-0.5 font-bold tabular-nums text-slate-900">
                    {formatarReais(nota.total_cents)}
                  </p>
                </div>
                {nota.source === 'focus' && (
                  <div>
                    <span className="text-slate-500">Manifestação na Receita</span>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {ROTULO_MANIFESTACAO[nota.manifestation]}
                    </p>
                  </div>
                )}
                {nota.status === 'lancada' && (
                  <div>
                    <span className="text-slate-500">Lançada em</span>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {formatarData(nota.entry_date)} · por {nota.entered_by_name ?? '—'}
                    </p>
                  </div>
                )}
                {nota.status_reason && (
                  <div className="sm:col-span-2 lg:col-span-4">
                    <span className="text-slate-500">Motivo</span>
                    <p className="mt-0.5 font-medium text-slate-800">{nota.status_reason}</p>
                  </div>
                )}
              </div>

              {nota.access_key && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div className="min-w-0 text-xs">
                    <span className="text-slate-500">Chave de acesso: </span>
                    <span className="font-mono text-slate-800">
                      {formatarChaveAcesso(nota.access_key)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void copiarChave()}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {chaveCopiada ? (
                      <>
                        <Check size={13} className="text-emerald-600" />
                        Copiada
                      </>
                    ) : (
                      <>
                        <Copy size={13} />
                        Copiar chave
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>

            {/* Nota Focus só com resumo */}
            {nota.status === 'pendente' && !nota.has_items && (
              <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
                {preparandoFocus ? (
                  <div className="flex flex-col items-center gap-2 text-slate-600">
                    <Loader2 size={24} className="animate-spin text-blue-600" />
                    <p className="text-sm font-semibold text-slate-800">
                      Buscando os itens na Receita...
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm font-semibold text-slate-800">
                      Nota recebida em resumo
                    </p>
                    <button
                      type="button"
                      onClick={() => void handlePrepararEntradaFocus()}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      Dar entrada
                    </button>
                  </div>
                )}
              </section>
            )}

            {/* ================================================================= */}
            {/* MODO EDIÇÃO: NOTA PENDENTE COM ITENS                              */}
            {/* ================================================================= */}
            {nota.status === 'pendente' && nota.has_items && (
              <>
                {/* 1. Fornecedor */}
                <section className="rounded-2xl border border-slate-200 bg-white p-4">
                  <h2 className="text-sm font-bold text-slate-900">Fornecedor</h2>
                  <div className="mt-2.5">
                    {fornecedorEscolhido && !escolhendoFornecedor ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div>
                          <p className="font-semibold text-slate-900">{fornecedorEscolhido.name}</p>
                          <p className="text-slate-500">
                            {fornecedorEscolhido.document
                              ? formatarDocumento(
                                  fornecedorEscolhido.document,
                                  fornecedorEscolhido.person_type,
                                )
                              : 'Sem CPF/CNPJ'}
                            {fornecedorEscolhido.phone
                              ? ` · ${formatarTelefone(fornecedorEscolhido.phone)}`
                              : ''}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEscolhendoFornecedor(true)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          Trocar fornecedor
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {!fornecedorEscolhido && (
                          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                            <p className="font-semibold">Fornecedor novo: será cadastrado</p>
                            <p className="mt-0.5 text-amber-800">
                              {nota.supplier_name}
                              {nota.supplier_document
                                ? ` · ${formatarDocumento(
                                    nota.supplier_document,
                                    nota.supplier_document.replace(/\D/g, '').length <= 11
                                      ? 'PF'
                                      : 'PJ',
                                  )}`
                                : ''}
                              {nota.supplier_phone
                                ? ` · ${formatarTelefone(nota.supplier_phone)}`
                                : ''}
                            </p>
                          </div>
                        )}
                        <div className="max-w-md">
                          <label className="block text-xs font-semibold text-slate-700">
                            Ou escolher fornecedor já cadastrado
                          </label>
                          <SeletorFornecedor
                            idPrefixo="entrada-nota-forn"
                            fornecedores={fornecedores}
                            valor={fornecedorEscolhido}
                            onEscolher={(f) => {
                              setFornecedorEscolhido(f);
                              if (f) setEscolhendoFornecedor(false);
                            }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </section>

                {/* 2. Avisos (só se houver) */}
                {avisosNota.length > 0 && (
                  <section className="space-y-1.5 rounded-2xl border border-amber-200 bg-amber-50 p-4">
                    {avisosNota.map((aviso, i) => (
                      <div key={i} className="flex items-start gap-2 text-xs font-medium text-amber-900">
                        <AlertTriangle size={15} className="mt-0.5 shrink-0 text-amber-600" />
                        <span>{aviso}</span>
                      </div>
                    ))}
                  </section>
                )}

                {/* 3. Itens (tabela compacta, regra 8) */}
                <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                  <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                    <h2 className="text-sm font-bold text-slate-900">
                      Itens ({linhas.length})
                    </h2>
                    {itensSemVinculo.length > 0 && (
                      <span className="text-xs font-semibold text-amber-700">
                        {itensSemVinculo.length}{' '}
                        {itensSemVinculo.length === 1 ? 'item sem produto' : 'itens sem produto'}
                      </span>
                    )}
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                          <th className="w-10 px-2.5 py-2.5 text-center">#</th>
                          <th className="min-w-48 px-2.5 py-2.5">Item na nota</th>
                          <th className="w-24 px-2.5 py-2.5 text-right">Qtd forn.</th>
                          <th className="w-24 px-2.5 py-2.5 text-right">Custo item</th>
                          <th className="min-w-60 px-2.5 py-2.5">Produto do catálogo</th>
                          <th className="w-28 px-2 py-2.5">Ação</th>
                          <th className="w-28 px-2 py-2.5">Fator</th>
                          <th className="w-36 px-2.5 py-2.5 text-right">Custo / Margem</th>
                          <th className="w-28 px-2 py-2.5 text-right">Novo preço</th>
                          <th className="w-16 px-2 py-2.5 text-center">Custo</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {linhas.map((l) => {
                          const fator = parseNumeroPtBr(l.fatorTexto) ?? 0;
                          const custoUnit = fator > 0 ? custoPorUnidade(l.item, fator) : 0;
                          const unidadeCat =
                            l.produto?.unit ?? l.produtoNovo?.unit ?? l.item.unit;
                          const semVinculo =
                            l.action !== 'ignorar' && !l.produto && !l.produtoNovo;
                          const precoAtual =
                            l.produto?.sale_price_cents ?? l.produtoNovo?.sale_price_cents ?? 0;
                          const custoAnt = l.produto?.cost_cents ?? null;
                          const margemAnt =
                            custoAnt !== null ? margemPercentual(precoAtual, custoAnt) : null;
                          const margemNova =
                            custoUnit > 0 ? margemPercentual(precoAtual, custoUnit) : null;

                          return (
                            <tr
                              key={l.item.id}
                              className={
                                semVinculo
                                  ? 'bg-amber-50/40 ring-1 ring-inset ring-amber-300'
                                  : l.action === 'ignorar'
                                    ? 'bg-slate-50/60 text-slate-400'
                                    : ''
                              }
                            >
                              <td className="px-2.5 py-2 text-center font-mono text-[11px] text-slate-500">
                                {l.item.line_number}
                              </td>
                              <td className="px-2.5 py-2">
                                <p className="font-medium text-slate-900">{l.item.description}</p>
                                <p className="font-mono text-[10px] text-slate-500">
                                  {l.item.supplier_code}
                                  {l.item.barcode ? ` · ${l.item.barcode}` : ''}
                                </p>
                              </td>
                              <td className="px-2.5 py-2 text-right tabular-nums text-slate-700">
                                {formatarQuantidade(l.item.quantity)} {l.item.unit}
                              </td>
                              <td className="px-2.5 py-2 text-right font-semibold tabular-nums text-slate-900">
                                {formatarReais(l.item.total_cost_cents)}
                              </td>
                              <td className="px-2.5 py-2">
                                <SeletorProdutoNota
                                  idPrefixo={`nota-prod-${l.item.id}`}
                                  produtoEscolhido={l.produto}
                                  produtoNovo={l.produtoNovo}
                                  origemVinculo={l.linkSource}
                                  desabilitado={l.action === 'ignorar'}
                                  onEscolher={(prod) =>
                                    atualizarLinha(l.item.id, {
                                      produto: prod,
                                      produtoNovo: null,
                                      linkSource: 'nenhum',
                                      action: prod
                                        ? prod.controls_stock
                                          ? 'estoque'
                                          : 'sem_estoque'
                                        : l.action,
                                    })
                                  }
                                  onAbrirCadastroNovo={() => abrirModalNovoProduto(l)}
                                  onLimparNovo={() =>
                                    atualizarLinha(l.item.id, { produtoNovo: null })
                                  }
                                />
                              </td>
                              <td className="px-2 py-2">
                                <select
                                  value={l.action}
                                  aria-label={`Ação do item ${l.item.line_number}`}
                                  onChange={(e) =>
                                    atualizarLinha(l.item.id, {
                                      action: e.target.value as PurchaseItemAction,
                                    })
                                  }
                                  className={CAMPO_CELULA}
                                >
                                  <option value="estoque">Estoque</option>
                                  <option value="sem_estoque">Sem estoque</option>
                                  <option value="ignorar">Ignorar</option>
                                </select>
                              </td>
                              <td className="px-2 py-2">
                                {l.action === 'ignorar' ? (
                                  <span className="text-slate-400">—</span>
                                ) : (
                                  <div>
                                    <input
                                      type="text"
                                      inputMode="decimal"
                                      value={l.fatorTexto}
                                      aria-label={`Fator do item ${l.item.line_number}`}
                                      onChange={(e) =>
                                        atualizarLinha(l.item.id, { fatorTexto: e.target.value })
                                      }
                                      className={`${CAMPO_CELULA} text-right tabular-nums`}
                                    />
                                    {fator > 0 && (
                                      <p className="mt-0.5 text-[10px] tabular-nums text-slate-500">
                                        {formatarQuantidade(l.item.quantity)} {l.item.unit} ={' '}
                                        {formatarQuantidade(l.item.quantity * fator)} {unidadeCat}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="px-2.5 py-2 text-right tabular-nums">
                                {l.action === 'ignorar' ? (
                                  <span className="text-slate-400">—</span>
                                ) : (
                                  <div>
                                    <p className="font-semibold text-slate-900">
                                      {formatarReais(custoUnit)}/{unidadeCat}
                                    </p>
                                    {custoAnt !== null && (
                                      <p className="text-[10px] text-slate-500">
                                        ant. {formatarReais(custoAnt)}
                                      </p>
                                    )}
                                    {margemNova !== null && (
                                      <p
                                        className={`text-[10px] font-medium ${
                                          margemNova < 20 ? 'text-amber-700' : 'text-slate-500'
                                        }`}
                                      >
                                        {margemAnt !== null
                                          ? `margem ${Math.round(margemAnt)}% → ${Math.round(margemNova)}%`
                                          : `margem ${Math.round(margemNova)}%`}
                                      </p>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="px-2 py-2">
                                {l.action === 'ignorar' ? (
                                  <span className="text-slate-400">—</span>
                                ) : (
                                  <input
                                    type="text"
                                    inputMode="decimal"
                                    value={l.novoPrecoTexto}
                                    aria-label={`Novo preço de venda do item ${l.item.line_number}`}
                                    onChange={(e) =>
                                      atualizarLinha(l.item.id, { novoPrecoTexto: e.target.value })
                                    }
                                    placeholder={
                                      precoAtual > 0
                                        ? centavosParaTextoInput(precoAtual)
                                        : '0,00'
                                    }
                                    className={`${CAMPO_CELULA} text-right tabular-nums`}
                                  />
                                )}
                              </td>
                              <td className="px-2 py-2 text-center">
                                {l.action !== 'ignorar' && (
                                  <input
                                    type="checkbox"
                                    checked={l.updateCost}
                                    title="Atualizar custo"
                                    aria-label={`Atualizar custo do item ${l.item.line_number}`}
                                    onChange={(e) =>
                                      atualizarLinha(l.item.id, { updateCost: e.target.checked })
                                    }
                                    className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                  />
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* 4. Contas a pagar */}
                <section className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="text-sm font-bold text-slate-900">Contas a pagar</h2>
                    <div className="flex flex-wrap items-center gap-2">
                      <select
                        value={categoriaId}
                        aria-label="Categoria das contas a pagar"
                        onChange={(e) => setCategoriaId(e.target.value)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
                      >
                        <option value="">Compra de materiais</option>
                        {categoriasDespesa.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          setParcelas((prev) => [
                            ...prev,
                            {
                              uid: `parc-${Date.now()}-${Math.random()}`,
                              due_date: diaLocalCompras(),
                              amountTexto: '',
                            },
                          ])
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Plus size={13} />
                        Parcela
                      </button>
                    </div>
                  </div>

                  {parcelas.length > 0 ? (
                    <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                            <th className="w-16 px-3 py-2">Parcela</th>
                            <th className="w-44 px-3 py-2">Vencimento</th>
                            <th className="w-40 px-3 py-2 text-right">Valor (R$)</th>
                            <th className="w-10 px-2 py-2" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {parcelas.map((p, idx) => (
                            <tr key={p.uid}>
                              <td className="px-3 py-1.5 font-medium text-slate-600">
                                {idx + 1}/{parcelas.length}
                              </td>
                              <td className="px-3 py-1.5">
                                <input
                                  type="date"
                                  value={p.due_date}
                                  onChange={(e) =>
                                    setParcelas((prev) =>
                                      prev.map((x) =>
                                        x.uid === p.uid ? { ...x, due_date: e.target.value } : x,
                                      ),
                                    )
                                  }
                                  className={CAMPO_CELULA}
                                />
                              </td>
                              <td className="px-3 py-1.5">
                                <input
                                  type="text"
                                  inputMode="decimal"
                                  value={p.amountTexto}
                                  onChange={(e) =>
                                    setParcelas((prev) =>
                                      prev.map((x) =>
                                        x.uid === p.uid ? { ...x, amountTexto: e.target.value } : x,
                                      ),
                                    )
                                  }
                                  placeholder="0,00"
                                  className={`${CAMPO_CELULA} text-right tabular-nums`}
                                />
                              </td>
                              <td className="px-2 py-1.5 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setParcelas((prev) => prev.filter((x) => x.uid !== p.uid))
                                  }
                                  aria-label="Remover parcela"
                                  className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="mt-3 text-xs text-slate-500">Nenhuma parcela informada.</p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-700 tabular-nums">
                      Parcelas {formatarReais(totalParcelasCents)} de{' '}
                      {formatarReais(nota.total_cents)} da nota
                    </span>
                    {parcelas.length > 0 && totalParcelasCents !== nota.total_cents && (
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <AlertTriangle size={13} />
                        Soma das parcelas diferente do valor da nota
                      </span>
                    )}
                  </div>
                </section>

                {/* 5. Data da entrada + Confirmação na Receita + Botão Lançar */}
                <section className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex flex-wrap items-end gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700">
                        Data da entrada
                      </label>
                      <input
                        type="date"
                        value={dataEntrada}
                        onChange={(e) => setDataEntrada(e.target.value)}
                        className="mt-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                      />
                    </div>

                    {nota.source === 'focus' && (
                      <label className="flex items-center gap-2 pb-2 text-xs font-medium text-slate-700">
                        <input
                          type="checkbox"
                          checked={confirmarReceita}
                          onChange={(e) => setConfirmarReceita(e.target.checked)}
                          className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                        />
                        Confirmar a operação na Receita
                      </label>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={salvando || itensSemVinculo.length > 0}
                    onClick={handleCliqueLancar}
                    className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {salvando && <Loader2 size={15} className="animate-spin" />}
                    Lançar nota
                  </button>
                </section>
              </>
            )}

            {/* ================================================================= */}
            {/* MODO LEITURA: NOTA LANÇADA, IGNORADA OU CANCELADA                 */}
            {/* ================================================================= */}
            {nota.status !== 'pendente' && (
              <>
                {nota.items.length > 0 && (
                  <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <h2 className="text-sm font-bold text-slate-900">
                        Itens ({nota.items.length})
                      </h2>
                    </div>
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                            <th className="w-10 px-3 py-2.5 text-center">#</th>
                            <th className="px-3 py-2.5">Item na nota</th>
                            <th className="px-3 py-2.5 text-right">Qtd forn.</th>
                            <th className="px-3 py-2.5 text-right">Custo item</th>
                            <th className="px-3 py-2.5">Produto usado</th>
                            <th className="px-3 py-2.5">Ação</th>
                            <th className="px-3 py-2.5 text-right">Fator</th>
                            <th className="px-3 py-2.5 text-right">Custo un.</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {nota.items.map((it) => {
                            const custoUn = custoPorUnidade(it, it.conversion_factor || 1);
                            return (
                              <tr key={it.id}>
                                <td className="px-3 py-2 text-center font-mono text-[11px] text-slate-500">
                                  {it.line_number}
                                </td>
                                <td className="px-3 py-2">
                                  <p className="font-medium text-slate-900">{it.description}</p>
                                  <p className="font-mono text-[10px] text-slate-500">
                                    {it.supplier_code}
                                  </p>
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                                  {formatarQuantidade(it.quantity)} {it.unit}
                                </td>
                                <td className="px-3 py-2 text-right font-semibold tabular-nums text-slate-900">
                                  {formatarReais(it.total_cost_cents)}
                                </td>
                                <td className="px-3 py-2">
                                  {it.catalog_item_name ? (
                                    <div>
                                      <span className="font-mono text-[10px] text-slate-500">
                                        {it.catalog_item_code}
                                      </span>
                                      <p className="font-medium text-slate-900">
                                        {it.catalog_item_name}
                                      </p>
                                    </div>
                                  ) : (
                                    <span className="text-slate-400">—</span>
                                  )}
                                </td>
                                <td className="px-3 py-2 text-slate-700">
                                  {ROTULO_ACAO_ITEM_NOTA[it.action]}
                                </td>
                                <td className="px-3 py-2 text-right tabular-nums text-slate-700">
                                  {it.action === 'ignorar'
                                    ? '—'
                                    : `${formatarQuantidade(it.conversion_factor)} (${formatarQuantidade(it.quantity * it.conversion_factor)} ${it.catalog_item_unit ?? it.unit})`}
                                </td>
                                <td className="px-3 py-2 text-right font-semibold tabular-nums text-slate-900">
                                  {it.action === 'ignorar' ? '—' : formatarReais(custoUn)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </section>
                )}

                {nota.status === 'lancada' && (
                  <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
                    <div className="border-b border-slate-100 px-4 py-3">
                      <h2 className="text-sm font-bold text-slate-900">Contas a pagar geradas</h2>
                    </div>
                    {nota.payables.length === 0 ? (
                      <p className="px-4 py-6 text-xs text-slate-500">
                        Nenhuma conta a pagar foi gerada para esta nota.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                              <th className="px-4 py-2.5">Vencimento</th>
                              <th className="px-3 py-2.5">Parcela</th>
                              <th className="px-3 py-2.5 text-right">Valor</th>
                              <th className="px-3 py-2.5">Situação</th>
                              <th className="px-4 py-2.5 text-right">Ação</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {nota.payables.map((c) => {
                              const sit = situacaoContaPagar(c, hoje);
                              return (
                                <tr key={c.id}>
                                  <td className="px-4 py-2.5 tabular-nums text-slate-700">
                                    {formatarData(c.due_date)}
                                  </td>
                                  <td className="px-3 py-2.5 text-slate-700">
                                    {c.installment_label ?? 'Única'}
                                  </td>
                                  <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                                    {formatarReais(c.amount_cents)}
                                  </td>
                                  <td className="px-3 py-2.5">
                                    <span
                                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${CORES_SITUACAO_CONTA_PAGAR[sit].classe}`}
                                    >
                                      {CORES_SITUACAO_CONTA_PAGAR[sit].rotulo}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2.5 text-right">
                                    <Link
                                      to={`/financeiro/contas-a-pagar?conta=${c.id}`}
                                      className="inline-flex items-center gap-1 font-semibold text-blue-600 hover:underline"
                                    >
                                      Abrir em Contas a pagar
                                      <ExternalLink size={12} />
                                    </Link>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                )}
              </>
            )}
          </>
        )}
      </main>

      {/* Modal: + Cadastrar este produto */}
      <ModalDialogoVendas
        aberto={itemCadastrandoId !== null}
        onFechar={() => setItemCadastrandoId(null)}
        titulo="Cadastrar produto"
        larguraMax="max-w-lg"
      >
        <form onSubmit={salvarNovoProdutoNaLinha} className="space-y-3">
          {erroModal && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {erroModal}
            </div>
          )}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Código</label>
              <input
                type="text"
                value={novoProdCodigo}
                onChange={(e) => setNovoProdCodigo(e.target.value)}
                className={INPUT}
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">Nome *</label>
              <input
                type="text"
                value={novoProdNome}
                onChange={(e) => setNovoProdNome(e.target.value)}
                className={INPUT}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Unidade</label>
              <select
                value={novoProdUnidade}
                onChange={(e) => setNovoProdUnidade(e.target.value)}
                className={INPUT}
              >
                {UNIDADES_CATALOGO.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">NCM</label>
              <input
                type="text"
                value={novoProdNcm}
                onChange={(e) => setNovoProdNcm(e.target.value)}
                placeholder="8 dígitos"
                className={INPUT}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">Preço de venda (R$)</label>
              <input
                type="text"
                inputMode="decimal"
                value={novoProdPrecoTexto}
                onChange={(e) => setNovoProdPrecoTexto(e.target.value)}
                placeholder="0,00"
                className={`${INPUT} text-right tabular-nums`}
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700">Código de barras</label>
              <input
                type="text"
                value={novoProdBarras}
                onChange={(e) => setNovoProdBarras(e.target.value)}
                className={INPUT}
              />
            </div>
          </div>

          <label className="flex items-center gap-2 pt-1 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={novoProdControlaEstoque}
              onChange={(e) => setNovoProdControlaEstoque(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
            />
            Controla estoque
          </label>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => setItemCadastrandoId(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
            >
              Usar este produto
            </button>
          </div>
        </form>
      </ModalDialogoVendas>

      {/* Modal: Confirmar lançamento sem parcelas */}
      <ModalDialogoVendas
        aberto={modalConfirmarSemParcelas}
        onFechar={() => setModalConfirmarSemParcelas(false)}
        titulo="Lançar sem contas a pagar?"
        larguraMax="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-700">
            Nenhuma conta a pagar será criada. A compra já foi paga?
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalConfirmarSemParcelas(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Voltar
            </button>
            <button
              type="button"
              disabled={salvando}
              onClick={() => void executarEntrada()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {salvando && <Loader2 size={14} className="animate-spin" />}
              Sim, lançar nota
            </button>
          </div>
        </div>
      </ModalDialogoVendas>

      {/* Modal: Ignorar nota */}
      <ModalDialogoVendas
        aberto={modalIgnorar}
        onFechar={() => setModalIgnorar(false)}
        titulo="Ignorar nota"
        larguraMax="max-w-md"
      >
        <form onSubmit={(e) => void handleIgnorar(e)} className="space-y-4">
          {erroModal && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {erroModal}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700">Motivo *</label>
            <textarea
              rows={3}
              value={motivoIgnorar}
              onChange={(e) => setMotivoIgnorar(e.target.value)}
              placeholder="Ex.: remessa em comodato, devolução, nota de uso interno..."
              className={INPUT}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalIgnorar(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {salvando && <Loader2 size={14} className="animate-spin" />}
              Ignorar nota
            </button>
          </div>
        </form>
      </ModalDialogoVendas>

      {/* Modal: Desfazer entrada */}
      <ModalDialogoVendas
        aberto={modalDesfazer}
        onFechar={() => setModalDesfazer(false)}
        titulo="Desfazer entrada"
        larguraMax="max-w-md"
      >
        <form onSubmit={(e) => void handleDesfazerEntrada(e)} className="space-y-4">
          {temContaPaga ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-3 text-xs font-medium text-red-800">
              Esta nota tem parcela já paga. Estorne o pagamento em Contas a pagar antes de desfazer a entrada.
            </div>
          ) : (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs font-medium text-amber-900">
              As contas em aberto serão canceladas e o estoque volta. O custo do produto não volta.
            </div>
          )}

          {erroModal && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {erroModal}
            </div>
          )}

          {!temContaPaga && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">Motivo *</label>
              <textarea
                rows={3}
                value={motivoDesfazer}
                onChange={(e) => setMotivoDesfazer(e.target.value)}
                placeholder="Informe o motivo do desfazimento"
                className={INPUT}
              />
            </div>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalDesfazer(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            {!temContaPaga && (
              <button
                type="submit"
                disabled={salvando}
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {salvando && <Loader2 size={14} className="animate-spin" />}
                Desfazer entrada
              </button>
            )}
          </div>
        </form>
      </ModalDialogoVendas>

      {/* Modal: Manifestar (Focus: Desconhecer / Operação não realizada) */}
      <ModalDialogoVendas
        aberto={modalManifestar !== null}
        onFechar={() => setModalManifestar(null)}
        titulo={
          modalManifestar === 'desconhecimento'
            ? 'Desconhecer operação'
            : 'Operação não realizada'
        }
        larguraMax="max-w-md"
      >
        <form onSubmit={(e) => void handleManifestar(e)} className="space-y-4">
          {erroModal && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {erroModal}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {modalManifestar === 'nao_realizada'
                ? 'Justificativa (15 a 255 caracteres) *'
                : 'Observação (opcional)'}
            </label>
            <textarea
              rows={3}
              maxLength={255}
              value={justificativaManifestar}
              onChange={(e) => setJustificativaManifestar(e.target.value)}
              placeholder={
                modalManifestar === 'desconhecimento'
                  ? 'Não reconheço esta compra'
                  : 'Descreva por que a operação não foi realizada'
              }
              className={INPUT}
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalManifestar(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {salvando && <Loader2 size={14} className="animate-spin" />}
              Enviar manifestação
            </button>
          </div>
        </form>
      </ModalDialogoVendas>
    </div>
  );
}
