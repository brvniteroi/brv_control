// Compras (notas de compra), Estoque e Contas a pagar no Supabase (migration 20261220100000_compras_estoque.sql).
// Tudo pelas funções do banco: notas, contagem, ajuste e contas a pagar só no nível financeiro completo; saldo e
// movimentações também para o escritório, sem custo. A busca na Focus, o XML completo e a manifestação passam pela
// Edge Function `notas-recebidas` (o XML não é guardado: a tela lê e grava só os dados).

import { EMPRESA } from '../config/instalacao';
import { supabase } from './supabase';
import { avisosXmlNfe, lerXmlNfe, type NotaXmlNfe } from '../utils/xmlNfe';
import type {
  ApplyStockCountInput,
  CatalogLinkCandidate,
  CreateManualPurchaseInput,
  CreatePayableInput,
  EnterPurchaseInvoiceInput,
  ExpenseReport,
  PayPayableInput,
  Payable,
  PayableFilter,
  PayableListResult,
  PayablesSummary,
  PurchaseInvoice,
  PurchaseInvoiceDetail,
  PurchaseInvoiceFilter,
  PurchaseInvoiceListResult,
  PurchaseSyncResult,
  StockAdjustmentInput,
  StockCountCandidate,
  StockFilter,
  StockItem,
  StockListResult,
  StockMovement,
  StockMovementFilter,
  StockMovementListResult,
  UpdatePayableInput,
} from '../types/compras';

async function chamar<T>(funcao: string, parametros?: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.rpc(funcao, parametros);
  if (error) throw new Error(error.message);
  return data as T;
}

async function chamarFocus<T>(corpo: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('notas-recebidas', { body: corpo });
  if (error) {
    const resposta = (error as { context?: Response }).context;
    const detalhe = resposta ? await resposta.json().catch(() => null) : null;
    if (resposta?.status === 404) throw new Error('A busca de notas ainda não foi publicada no Supabase (função notas-recebidas).');
    throw new Error(detalhe?.erro ?? 'Não foi possível falar com a Focus agora. Tente de novo.');
  }
  if ((data as { erro?: string })?.erro) throw new Error((data as { erro: string }).erro);
  return data as T;
}

// ============================================================================
// NOTAS DE COMPRA
// ============================================================================

export const listarNotasCompra = (filtro: PurchaseInvoiceFilter = {}) =>
  chamar<PurchaseInvoiceListResult>('compras_notas_listar', {
    p: {
      pagina: filtro.pagina ?? 0,
      busca: filtro.busca ?? '',
      situacao: filtro.situacao ?? 'pendentes',
      data_inicio: filtro.dataInicio ?? '',
      data_fim: filtro.dataFim ?? '',
      fornecedor_id: filtro.fornecedorId ?? '',
    },
  });

export const buscarNotaCompra = (id: string) => chamar<PurchaseInvoiceDetail>('compra_nota_buscar', { p_id: id });

export const ultimaBuscaNotas = () => chamar<string | null>('compras_ultima_busca');

export async function verificarChavesExistentes(chaves: string[]): Promise<Set<string>> {
  if (chaves.length === 0) return new Set();
  const lista = await chamar<string[]>('compras_chaves_existentes', { p_chaves: chaves });
  return new Set(lista ?? []);
}

/** Grava uma nota lida do XML (com os avisos da leitura). Nota da Focus só com o resumo é completada. */
function importarUma(nota: NotaXmlNfe): Promise<PurchaseInvoiceDetail> {
  const avisos = avisosXmlNfe(nota, EMPRESA.cnpj.replace(/\D/g, ''));
  return chamar<PurchaseInvoiceDetail>('compra_importar_xml', { p: { ...nota, avisos } });
}

export async function importarNotasXml(notas: NotaXmlNfe[]): Promise<PurchaseInvoice[]> {
  if (notas.length === 0) throw new Error('Nenhuma nota válida para importar.');
  const criadas: PurchaseInvoice[] = [];
  for (const nota of notas) criadas.push(await importarUma(nota));
  return criadas;
}

export const criarNotaManual = (dados: CreateManualPurchaseInput) =>
  chamar<PurchaseInvoiceDetail>('compra_criar_manual', { p: dados });

/** Busca na Focus as notas emitidas contra a empresa desde a última busca. */
export async function sincronizarNotasRecebidas(): Promise<PurchaseSyncResult> {
  return chamarFocus<PurchaseSyncResult>({ acao: 'buscar' });
}

/**
 * Nota da Focus só com o resumo: faz a ciência da operação, baixa o XML completo, lê e grava os itens.
 * Nota que já tem os itens volta como está.
 */
export async function prepararEntradaNotaCompra(id: string): Promise<PurchaseInvoiceDetail> {
  const atual = await buscarNotaCompra(id);
  if (atual.has_items) return atual;
  const resposta = await chamarFocus<{ xml?: string; pendente?: boolean; mensagem?: string }>({ acao: 'xml', nota_id: id });
  if (!resposta.xml) throw new Error(resposta.mensagem ?? 'A Receita ainda não liberou o XML completo. Tente de novo em alguns minutos.');
  const lida = lerXmlNfe(resposta.xml);
  if (lida.chave !== atual.access_key) throw new Error('O XML recebido é de outra nota. Tente de novo.');
  return importarUma(lida);
}

/** Produtos para vincular a um item (busca pelo texto). */
export const buscarProdutosParaVinculo = (texto: string) =>
  chamar<CatalogLinkCandidate[]>('compras_produtos_vinculo', { p_texto: texto, p_ids: null });

/** Os produtos de uma lista de ids (para mostrar custo e preço dos itens já vinculados). */
export const buscarProdutosPorIds = (ids: string[]) =>
  ids.length === 0
    ? Promise.resolve([] as CatalogLinkCandidate[])
    : chamar<CatalogLinkCandidate[]>('compras_produtos_vinculo', { p_texto: '', p_ids: ids });

export async function darEntradaNotaCompra(dados: EnterPurchaseInvoiceInput): Promise<PurchaseInvoiceDetail> {
  const lancada = await chamar<PurchaseInvoiceDetail>('compra_dar_entrada', { p: dados });
  // Confirmar a operação na Receita (nota da Focus). Se a Focus falhar, a entrada continua feita; a nota fica com
  // a ciência e a confirmação pode ser feita depois.
  if (lancada.source === 'focus' && dados.confirm_operation && lancada.manifestation !== 'confirmacao') {
    try {
      const r = await chamarFocus<{ nota: PurchaseInvoiceDetail }>({ acao: 'manifestar', nota_id: lancada.id, tipo: 'confirmacao' });
      return r.nota;
    } catch (e) {
      console.warn('Entrada feita, mas a confirmação na Receita falhou:', e);
    }
  }
  return lancada;
}

export const desfazerEntradaNotaCompra = (id: string, motivo: string) =>
  chamar<PurchaseInvoiceDetail>('compra_desfazer_entrada', { p_id: id, p_motivo: motivo.trim() });

export const ignorarNotaCompra = (id: string, motivo: string) =>
  chamar<PurchaseInvoiceDetail>('compra_ignorar', { p_id: id, p_motivo: motivo.trim() });

export const voltarNotaParaPendente = (id: string) => chamar<PurchaseInvoiceDetail>('compra_voltar_pendente', { p_id: id });

export async function manifestarNotaCompra(
  id: string,
  tipo: 'desconhecimento' | 'nao_realizada',
  justificativa: string,
): Promise<PurchaseInvoiceDetail> {
  const r = await chamarFocus<{ nota: PurchaseInvoiceDetail }>({
    acao: 'manifestar',
    nota_id: id,
    tipo,
    justificativa: justificativa.trim() || null,
  });
  return r.nota;
}

// ============================================================================
// ESTOQUE
// ============================================================================

export const listarEstoque = (filtro: StockFilter = {}) =>
  chamar<StockListResult>('estoque_listar', {
    p: {
      pagina: filtro.pagina ?? 0,
      busca: filtro.busca ?? '',
      situacao: filtro.situacao ?? 'todos',
      categoria: filtro.categoria ?? '',
    },
  });

export async function listarCategoriasEstoque(): Promise<string[]> {
  return (await chamar<string[]>('estoque_categorias')) ?? [];
}

export const salvarEstoqueMinimo = (id: string, minimo: number) =>
  chamar<StockItem>('estoque_salvar_minimo', { p_id: id, p_minimo: minimo });

export const listarMovimentacoesEstoque = (filtro: StockMovementFilter = {}) =>
  chamar<StockMovementListResult>('estoque_movimentacoes', {
    p: {
      pagina: filtro.pagina ?? 0,
      busca: filtro.busca ?? '',
      catalog_item_id: filtro.catalogItemId ?? '',
      tipo: filtro.tipo ?? 'todos',
      data_inicio: filtro.dataInicio ?? '',
      data_fim: filtro.dataFim ?? '',
    },
  });

export const ajustarEstoque = (dados: StockAdjustmentInput) => chamar<StockMovement>('estoque_ajustar', { p: dados });

export const listarProdutosParaContagem = (
  filtro: { busca?: string; categoria?: string; apenasControlados?: boolean } = {},
) =>
  chamar<StockCountCandidate[]>('estoque_produtos_contagem', {
    p: { busca: filtro.busca ?? '', categoria: filtro.categoria ?? '', apenas_controlados: filtro.apenasControlados ?? true },
  });

export const aplicarContagem = (dados: ApplyStockCountInput) =>
  chamar<{ atualizados: number }>('estoque_aplicar_contagem', { p: dados });

// ============================================================================
// CONTAS A PAGAR
// ============================================================================

export const listarContasPagar = (filtro: PayableFilter = {}) =>
  chamar<PayableListResult>('contas_pagar_listar', {
    p: {
      pagina: filtro.pagina ?? 0,
      busca: filtro.busca ?? '',
      situacao: filtro.situacao ?? 'abertas',
      data_inicio: filtro.dataInicio ?? '',
      data_fim: filtro.dataFim ?? '',
      fornecedor_id: filtro.fornecedorId ?? '',
      categoria_id: filtro.categoriaId ?? '',
    },
  });

export const buscarContaPagar = (id: string) => chamar<Payable>('conta_pagar_buscar', { p_id: id });

export const criarContaPagar = (dados: CreatePayableInput) => chamar<Payable[]>('conta_pagar_criar', { p: dados });

export const editarContaPagar = (dados: UpdatePayableInput) => chamar<Payable>('conta_pagar_editar', { p: dados });

export const pagarContaPagar = (dados: PayPayableInput) => chamar<Payable>('conta_pagar_pagar', { p: dados });

export const estornarPagamentoConta = (id: string, motivo: string) =>
  chamar<Payable>('conta_pagar_estornar', { p_id: id, p_motivo: motivo.trim() });

export const cancelarContaPagar = (id: string, motivo: string, alcance: 'esta' | 'proximas' = 'esta') =>
  chamar<Payable>('conta_pagar_cancelar', { p_id: id, p_motivo: motivo.trim(), p_alcance: alcance });

export const resumoContasPagar = () => chamar<PayablesSummary>('contas_pagar_resumo');

// ============================================================================
// RELATÓRIO "DESPESAS DO MÊS"
// ============================================================================

/** `mes` no formato `AAAA-MM`. */
export const relatorioDespesas = (mes: string) => chamar<ExpenseReport>('relatorio_despesas', { p_mes: `${mes}-01` });
