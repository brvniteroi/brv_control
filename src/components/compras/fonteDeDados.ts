// Camada de dados de demonstração dos módulos Compras (notas de compra), Estoque e Contas a pagar.
// Todas as funções são assíncronas e operam sobre cópias em memória clonadas de `dadosDemo.ts`.
// TODO(Claude): quando as migrations e `src/services/compras.ts` / `estoque.ts` / `contasPagar.ts` estiverem prontos,
// trocar `FONTE_DADOS_COMPRAS_DEMO` para `false` e ligar os corpos destas funções ao Supabase sem alterar as telas.

import type {
  ApplyStockCountInput,
  CatalogLinkCandidate,
  CreateManualPurchaseInput,
  CreatePayableInput,
  EnterPurchaseInvoiceInput,
  PayPayableInput,
  Payable,
  PayableFilter,
  PayableListResult,
  PayablesSummary,
  PurchaseInvoice,
  PurchaseInvoiceDetail,
  PurchaseInvoiceFilter,
  PurchaseInvoiceItem,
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
} from '../../types/compras';
import type { FinancialAccessLevel, Supplier } from '../../types/financeiro';
import { somarCentavos, subtrairCentavos } from '../../utils/dinheiro';
import type { NotaXmlNfe } from '../../utils/xmlNfe';
import {
  listarCategorias,
  listarContas,
  listarFornecedores,
  obterNivelFinanceiroDemoSobrescrito,
} from '../financeiro/fonteDeDados';
import {
  CONTAS_PAGAR_INICIAIS_DEMO,
  DE_PARA_INICIAL_DEMO,
  FORNECEDORES_COMPRAS_DEMO,
  ITENS_FOCUS_COMPLETAR_DEMO,
  MOVIMENTACOES_INICIAIS_DEMO,
  NOTAS_COMPRA_INICIAIS_DEMO,
  PRODUTOS_ESTOQUE_DEMO,
  type ProdutoEstoqueInternoDemo,
} from './dadosDemo';
import {
  ITENS_COMPRAS_POR_PAGINA,
  custoPorUnidade,
  deslocarDiaLocalCompras,
  diaLocalCompras,
  dividirEmParcelas,
  extrairDiaLocalCompras,
  semAcentoCompras,
  situacaoContaPagar,
  situacaoEstoque,
  somarMeses,
} from './regrasCompras';
import * as real from '../../services/compras';

// Banco ligado em 2026-12-20 (migration 20261220100000_compras_estoque.sql). `true` volta para a demonstração.
export const FONTE_DADOS_COMPRAS_DEMO = false;

function clonar<T>(valor: T): T {
  return JSON.parse(JSON.stringify(valor)) as T;
}

const atraso = (ms = 80) => new Promise<void>((resolve) => setTimeout(resolve, ms));

// Sincroniza o nível financeiro atual da tela para a demo omitir custos quando não for `completo`
let nivelAtualDemo: FinancialAccessLevel = 'completo';

export function sincronizarNivelComprasDemo(nivel: FinancialAccessLevel): void {
  nivelAtualDemo = nivel;
}

function podeVerCustoAtual(): boolean {
  const sobrescrito = obterNivelFinanceiroDemoSobrescrito();
  const efetivo = sobrescrito ?? nivelAtualDemo;
  return efetivo === 'completo';
}

// ============================================================================
// ESTADO EM MEMÓRIA DA DEMONSTRAÇÃO
// ============================================================================

let produtosMemoria: ProdutoEstoqueInternoDemo[] = clonar([...PRODUTOS_ESTOQUE_DEMO]);
let notasMemoria: PurchaseInvoiceDetail[] = clonar([...NOTAS_COMPRA_INICIAIS_DEMO]);
let movimentacoesMemoria: StockMovement[] = clonar([...MOVIMENTACOES_INICIAIS_DEMO]);
let contasPagarMemoria: Payable[] = clonar([...CONTAS_PAGAR_INICIAIS_DEMO]);
let fornecedoresLocaisMemoria: Supplier[] = clonar([...FORNECEDORES_COMPRAS_DEMO]);
const deParaMemoria: Record<string, { catalog_item_id: string; conversion_factor: number }> = clonar({
  ...DE_PARA_INICIAL_DEMO,
});

let ultimaBuscaEmMemoria: string | null = new Date(Date.now() - 1000 * 60 * 95).toISOString();
let syncExecutadaCount = 0;
let seqNota = 100;
let seqMov = 300;
let seqConta = 200;
let seqProd = 100;

/** Sincroniza os contadores `payables_count`, `payables_open_count` e `payables` de uma nota. */
function enriquecerNota(nota: PurchaseInvoiceDetail): PurchaseInvoiceDetail {
  const contasDaNota = contasPagarMemoria
    .filter((c) => c.purchase_invoice_id === nota.id)
    .sort((a, b) => a.due_date.localeCompare(b.due_date));
  const ativas = contasDaNota.filter((c) => c.status !== 'cancelada');
  const abertas = ativas.filter((c) => c.status === 'aberta');
  return {
    ...nota,
    payables_count: ativas.length,
    payables_open_count: abertas.length,
    payables: clonar(contasDaNota),
  };
}

function resumirNota(nota: PurchaseInvoiceDetail): PurchaseInvoice {
  const e = enriquecerNota(nota);
  return {
    id: e.id,
    source: e.source,
    status: e.status,
    manifestation: e.manifestation,
    access_key: e.access_key,
    number: e.number,
    series: e.series,
    issued_at: e.issued_at,
    supplier_id: e.supplier_id,
    supplier_name: e.supplier_name,
    supplier_document: e.supplier_document,
    total_cents: e.total_cents,
    has_items: e.has_items,
    items_count: e.items_count,
    entered_at: e.entered_at,
    entered_by_name: e.entered_by_name,
    status_reason: e.status_reason,
    payables_count: e.payables_count,
    payables_open_count: e.payables_open_count,
    created_at: e.created_at,
  };
}

function sugerirVinculoItem(
  fornecedorId: string | null,
  codigoFornecedor: string,
  codigoBarras: string | null,
): {
  produto: ProdutoEstoqueInternoDemo | null;
  fator: number;
  origem: 'lembrado' | 'codigo_barras' | 'nenhum';
} {
  if (fornecedorId && codigoFornecedor) {
    const salvo = deParaMemoria[`${fornecedorId}|${codigoFornecedor}`];
    if (salvo) {
      const prod = produtosMemoria.find((p) => p.catalog_item_id === salvo.catalog_item_id) ?? null;
      if (prod) return { produto: prod, fator: salvo.conversion_factor, origem: 'lembrado' };
    }
  }
  if (codigoBarras) {
    const prod = produtosMemoria.find((p) => p.barcode === codigoBarras) ?? null;
    if (prod) return { produto: prod, fator: 1, origem: 'codigo_barras' };
  }
  return { produto: null, fator: 1, origem: 'nenhum' };
}

/** Lista fornecedores combinando `listarFornecedores()` do Financeiro com os fictícios da demo. */
export async function listarFornecedoresParaCompras(): Promise<Supplier[]> {
  let doFinanceiro: Supplier[] = [];
  try {
    doFinanceiro = await listarFornecedores();
  } catch {
    doFinanceiro = [];
  }
  if (!FONTE_DADOS_COMPRAS_DEMO) return doFinanceiro;
  const vistos = new Set<string>();
  const combinados: Supplier[] = [];
  for (const f of [...fornecedoresLocaisMemoria, ...doFinanceiro]) {
    const chaveDoc = f.document ? f.document.replace(/\D/g, '') : '';
    const chave = chaveDoc || f.id;
    if (vistos.has(chave)) continue;
    vistos.add(chave);
    combinados.push(f);
  }
  return clonar(combinados);
}

// ============================================================================
// NOTAS DE COMPRA
// ============================================================================

export async function listarNotasCompra(
  filtro: PurchaseInvoiceFilter = {},
): Promise<PurchaseInvoiceListResult> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.listarNotasCompra(filtro);
  await atraso(70);
  const pagina = Math.max(0, filtro.pagina ?? 0);
  const termo = semAcentoCompras(filtro.busca ?? '');
  const situacao = filtro.situacao ?? 'pendentes';
  const dataIni = (filtro.dataInicio ?? '').trim();
  const dataFim = (filtro.dataFim ?? '').trim();
  const fornecedorId = (filtro.fornecedorId ?? '').trim();

  const filtradas = notasMemoria.filter((n) => {
    if (situacao === 'pendentes' && n.status !== 'pendente') return false;
    if (situacao === 'lancadas' && n.status !== 'lancada') return false;
    if (situacao === 'ignoradas' && n.status !== 'ignorada') return false;
    if (situacao === 'canceladas' && n.status !== 'cancelada_emissor') return false;

    if (fornecedorId && n.supplier_id !== fornecedorId) return false;

    const diaEmissao = extrairDiaLocalCompras(n.issued_at);
    if (dataIni && diaEmissao < dataIni) return false;
    if (dataFim && diaEmissao > dataFim) return false;

    if (termo) {
      const itensTexto = n.items.map((i) => `${i.description} ${i.supplier_code} ${i.catalog_item_name ?? ''}`).join(' ');
      const alvo = semAcentoCompras(
        `${n.number} ${n.series ?? ''} ${n.supplier_name} ${n.supplier_document ?? ''} ${n.access_key ?? ''} ${itensTexto}`,
      );
      if (!alvo.includes(termo)) return false;
    }
    return true;
  });

  const ordenadas = filtradas
    .slice()
    .sort((a, b) => b.issued_at.localeCompare(a.issued_at) || b.created_at.localeCompare(a.created_at));

  const totalCents = ordenadas.reduce((acc, n) => somarCentavos(acc, n.total_cents), 0);
  const inicio = pagina * ITENS_COMPRAS_POR_PAGINA;
  const paginadas = ordenadas.slice(inicio, inicio + ITENS_COMPRAS_POR_PAGINA).map(resumirNota);

  return {
    itens: clonar(paginadas),
    total: ordenadas.length,
    total_cents: totalCents,
  };
}

export async function buscarNotaCompra(id: string): Promise<PurchaseInvoiceDetail> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.buscarNotaCompra(id);
  await atraso(50);
  const nota = notasMemoria.find((n) => n.id === id);
  if (!nota) throw new Error('Nota de compra não encontrada.');
  return clonar(enriquecerNota(nota));
}

export async function ultimaBuscaNotas(): Promise<string | null> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.ultimaBuscaNotas();
  await atraso(20);
  return ultimaBuscaEmMemoria;
}

/**
 * TODO(Claude): ligar na Edge Function da Focus ("NF-e recebidas") com busca incremental por `versao`.
 * Na demonstração, aguarda 1 s e devolve contagens fictícias (adicionando 2 notas na primeira busca).
 */
export async function sincronizarNotasRecebidas(): Promise<PurchaseSyncResult> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.sincronizarNotasRecebidas();
  await atraso(1000);
  const agora = new Date().toISOString();
  ultimaBuscaEmMemoria = agora;
  syncExecutadaCount += 1;

  if (syncExecutadaCount === 1) {
    const hoje = diaLocalCompras();
    const novasNotas: PurchaseInvoiceDetail[] = [
      {
        id: `nf-sync-${++seqNota}`,
        source: 'focus',
        status: 'pendente',
        manifestation: 'nenhuma',
        access_key: '33261211222333000181550010000514051918273645',
        number: '51405',
        series: '1',
        issued_at: `${hoje}T08:40:00-03:00`,
        supplier_id: 'forn-compra-1',
        supplier_name: 'ClimaSul Distribuidora de Refrigeração Ltda',
        supplier_document: '11222333000181',
        supplier_trade_name: 'ClimaSul Refrigeração',
        supplier_state_registration: '78123456',
        supplier_phone: '2130114020',
        supplier_address: 'Av. Brasil, 18400, Irajá, Rio de Janeiro - RJ, CEP 21235-001',
        model: '55',
        total_cents: 89400,
        products_cents: 89400,
        freight_cents: 0,
        insurance_cents: 0,
        other_cents: 0,
        discount_cents: 0,
        ipi_cents: 0,
        icms_st_cents: 0,
        additional_info: null,
        has_items: false,
        items_count: 0,
        items: [],
        installments: [],
        entry_date: null,
        entered_at: null,
        entered_by_name: null,
        status_reason: null,
        payables_count: 0,
        payables_open_count: 0,
        payables: [],
        created_at: agora,
      },
      {
        id: `nf-sync-${++seqNota}`,
        source: 'focus',
        status: 'pendente',
        manifestation: 'nenhuma',
        access_key: '33261233444555000181550010000361101554433221',
        number: '36110',
        series: '1',
        issued_at: `${hoje}T09:15:00-03:00`,
        supplier_id: 'forn-compra-3',
        supplier_name: 'Polar Peças e Gases Técnicos Ltda',
        supplier_document: '33444555000181',
        supplier_trade_name: 'Polar Gases',
        supplier_state_registration: '77401122',
        supplier_phone: '2127195500',
        supplier_address: 'Av. Feliciano Sodré, 620, Centro, Niterói - RJ, CEP 24030-012',
        model: '55',
        total_cents: 64000,
        products_cents: 64000,
        freight_cents: 0,
        insurance_cents: 0,
        other_cents: 0,
        discount_cents: 0,
        ipi_cents: 0,
        icms_st_cents: 0,
        additional_info: null,
        has_items: false,
        items_count: 0,
        items: [],
        installments: [],
        entry_date: null,
        entered_at: null,
        entered_by_name: null,
        status_reason: null,
        payables_count: 0,
        payables_open_count: 0,
        payables: [],
        created_at: agora,
      },
    ];
    notasMemoria = [...novasNotas, ...notasMemoria];
    return { novas: 2, atualizadas: 1, ultima_busca_em: agora };
  }

  return { novas: 0, atualizadas: 0, ultima_busca_em: agora };
}

/** Verifica rapidamente se uma chave de acesso já existe na base (usado pelo modal de Importar XML). */
export async function verificarChavesExistentes(chaves: string[]): Promise<Set<string>> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.verificarChavesExistentes(chaves);
  await atraso(20);
  const existentes = new Set(notasMemoria.map((n) => n.access_key).filter((k): k is string => !!k));
  const encontradas = new Set<string>();
  for (const c of chaves) {
    if (existentes.has(c)) encontradas.add(c);
  }
  return encontradas;
}

export async function importarNotasXml(notas: NotaXmlNfe[]): Promise<PurchaseInvoice[]> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.importarNotasXml(notas);
  await atraso(120);
  if (notas.length === 0) throw new Error('Nenhuma nota válida para importar.');

  const fornecedores = await listarFornecedoresParaCompras();
  const criadas: PurchaseInvoice[] = [];
  const agora = new Date().toISOString();

  for (const xml of notas) {
    if (notasMemoria.some((n) => n.access_key === xml.chave)) {
      throw new Error(`A nota ${xml.numero} (chave ${xml.chave.slice(0, 12)}...) já foi importada.`);
    }

    const docEmit = xml.emitente.documento.replace(/\D/g, '');
    const forn = fornecedores.find((f) => (f.document ?? '').replace(/\D/g, '') === docEmit) ?? null;
    const notaId = `nf-xml-${++seqNota}`;

    const itens: PurchaseInvoiceItem[] = xml.itens.map((it, idx) => {
      const sug = sugerirVinculoItem(forn?.id ?? null, it.codigo, it.codigoBarras);
      return {
        id: `${notaId}-it-${idx + 1}`,
        invoice_id: notaId,
        line_number: it.numero,
        supplier_code: it.codigo,
        barcode: it.codigoBarras,
        description: it.descricao,
        ncm: it.ncm,
        cfop: it.cfop,
        unit: it.unidade,
        quantity: it.quantidade,
        unit_price_cents: it.valorUnitarioCentavos,
        gross_cents: it.brutoCentavos,
        discount_cents: it.descontoCentavos,
        freight_cents: it.freteCentavos,
        insurance_cents: it.seguroCentavos,
        other_cents: it.outrasCentavos,
        ipi_cents: it.ipiCentavos,
        icms_st_cents: it.icmsStCentavos,
        total_cost_cents: it.custoTotalCentavos,
        catalog_item_id: sug.produto?.catalog_item_id ?? null,
        catalog_item_code: sug.produto?.code ?? null,
        catalog_item_name: sug.produto?.name ?? null,
        catalog_item_unit: sug.produto?.unit ?? null,
        action: sug.produto ? (sug.produto.controls_stock ? 'estoque' : 'sem_estoque') : 'estoque',
        conversion_factor: sug.fator,
        link_source: sug.origem,
      };
    });

    const nova: PurchaseInvoiceDetail = {
      id: notaId,
      source: 'xml',
      status: 'pendente',
      manifestation: 'nenhuma',
      access_key: xml.chave,
      number: xml.numero,
      series: xml.serie || null,
      issued_at: xml.emitidaEm || agora,
      supplier_id: forn?.id ?? null,
      supplier_name: xml.emitente.nome,
      supplier_document: docEmit || null,
      supplier_trade_name: xml.emitente.fantasia,
      supplier_state_registration: xml.emitente.inscricaoEstadual,
      supplier_phone: xml.emitente.telefone,
      supplier_address: xml.emitente.endereco,
      model: xml.modelo,
      total_cents: xml.totais.notaCentavos,
      products_cents: xml.totais.produtosCentavos,
      freight_cents: xml.totais.freteCentavos,
      insurance_cents: xml.totais.seguroCentavos,
      other_cents: xml.totais.outrasCentavos,
      discount_cents: xml.totais.descontoCentavos,
      ipi_cents: xml.totais.ipiCentavos,
      icms_st_cents: xml.totais.icmsStCentavos,
      additional_info: xml.informacoesComplementares,
      has_items: true,
      items_count: itens.length,
      items: itens,
      installments: xml.duplicatas.map((d) => ({
        number: d.numero,
        due_date: d.vencimento,
        amount_cents: d.valorCentavos,
      })),
      entry_date: null,
      entered_at: null,
      entered_by_name: null,
      status_reason: null,
      payables_count: 0,
      payables_open_count: 0,
      payables: [],
      created_at: agora,
    };

    notasMemoria = [nova, ...notasMemoria];
    criadas.push(resumirNota(nova));
  }

  return clonar(criadas);
}

export async function criarNotaManual(
  dados: CreateManualPurchaseInput,
): Promise<PurchaseInvoiceDetail> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.criarNotaManual(dados);
  await atraso(100);
  if (!dados.supplier_id) throw new Error('Escolha o fornecedor da nota.');
  if (!dados.number.trim()) throw new Error('Informe o número da nota.');
  if (dados.items.length === 0) throw new Error('Adicione pelo menos um item na nota.');

  const chaveLimpa = dados.access_key ? dados.access_key.replace(/\D/g, '') : null;
  if (chaveLimpa && chaveLimpa.length !== 44) {
    throw new Error('A chave de acesso deve ter exatamente 44 dígitos.');
  }
  if (chaveLimpa && notasMemoria.some((n) => n.access_key === chaveLimpa)) {
    throw new Error('Já existe uma nota cadastrada com esta chave de acesso.');
  }

  const fornecedores = await listarFornecedoresParaCompras();
  const forn = fornecedores.find((f) => f.id === dados.supplier_id);
  if (!forn) throw new Error('Fornecedor não encontrado.');

  const notaId = `nf-man-${++seqNota}`;
  const brutoTotal = dados.items.reduce(
    (acc, it) => somarCentavos(acc, Math.round(it.quantity * it.unit_price_cents)),
    0,
  );
  const totalNota = Math.max(
    0,
    subtrairCentavos(
      somarCentavos(brutoTotal, dados.freight_cents, dados.other_cents),
      dados.discount_cents,
    ),
  );

  // Rateia frete, outras e desconto proporcionalmente nos itens para o custo total de cada linha
  let freteRestante = dados.freight_cents;
  let outrasRestante = dados.other_cents;
  let descRestante = dados.discount_cents;

  const itens: PurchaseInvoiceItem[] = dados.items.map((it, idx) => {
    const bruto = Math.round(it.quantity * it.unit_price_cents);
    const ultimo = idx === dados.items.length - 1;
    const peso = brutoTotal > 0 ? bruto / brutoTotal : 1 / dados.items.length;
    const freteItem = ultimo ? freteRestante : Math.round(dados.freight_cents * peso);
    const outrasItem = ultimo ? outrasRestante : Math.round(dados.other_cents * peso);
    const descItem = ultimo ? descRestante : Math.round(dados.discount_cents * peso);
    freteRestante -= freteItem;
    outrasRestante -= outrasItem;
    descRestante -= descItem;

    const codForn = (it.supplier_code ?? '').trim() || `ITEM-${idx + 1}`;
    const sug = sugerirVinculoItem(forn.id, codForn, null);

    return {
      id: `${notaId}-it-${idx + 1}`,
      invoice_id: notaId,
      line_number: idx + 1,
      supplier_code: codForn,
      barcode: null,
      description: it.description.trim(),
      ncm: null,
      cfop: null,
      unit: (it.unit || 'UN').trim().toUpperCase(),
      quantity: it.quantity,
      unit_price_cents: it.unit_price_cents,
      gross_cents: bruto,
      discount_cents: descItem,
      freight_cents: freteItem,
      insurance_cents: 0,
      other_cents: outrasItem,
      ipi_cents: 0,
      icms_st_cents: 0,
      total_cost_cents: Math.max(0, bruto - descItem + freteItem + outrasItem),
      catalog_item_id: sug.produto?.catalog_item_id ?? null,
      catalog_item_code: sug.produto?.code ?? null,
      catalog_item_name: sug.produto?.name ?? null,
      catalog_item_unit: sug.produto?.unit ?? null,
      action: sug.produto ? (sug.produto.controls_stock ? 'estoque' : 'sem_estoque') : 'estoque',
      conversion_factor: sug.fator,
      link_source: sug.origem,
    };
  });

  const agora = new Date().toISOString();
  const dataEmissaoIso = `${extrairDiaLocalCompras(dados.issued_date || diaLocalCompras())}T12:00:00-03:00`;

  const nova: PurchaseInvoiceDetail = {
    id: notaId,
    source: 'manual',
    status: 'pendente',
    manifestation: 'nenhuma',
    access_key: chaveLimpa,
    number: dados.number.trim(),
    series: dados.series?.trim() || null,
    issued_at: dataEmissaoIso,
    supplier_id: forn.id,
    supplier_name: forn.name,
    supplier_document: forn.document,
    supplier_trade_name: null,
    supplier_state_registration: null,
    supplier_phone: forn.phone,
    supplier_address: null,
    model: '55',
    total_cents: totalNota,
    products_cents: brutoTotal,
    freight_cents: dados.freight_cents,
    insurance_cents: 0,
    other_cents: dados.other_cents,
    discount_cents: dados.discount_cents,
    ipi_cents: 0,
    icms_st_cents: 0,
    additional_info: null,
    has_items: true,
    items_count: itens.length,
    items: itens,
    installments: [],
    entry_date: null,
    entered_at: null,
    entered_by_name: null,
    status_reason: null,
    payables_count: 0,
    payables_open_count: 0,
    payables: [],
    created_at: agora,
  };

  notasMemoria = [nova, ...notasMemoria];
  return clonar(nova);
}

/**
 * TODO(Claude): na Focus, envia a manifestação de ciência da operação e baixa o XML completo da Receita.
 * Na demonstração, aguarda 1 s e devolve a nota preenchida com itens e vínculos sugeridos.
 */
export async function prepararEntradaNotaCompra(id: string): Promise<PurchaseInvoiceDetail> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.prepararEntradaNotaCompra(id);
  await atraso(1000);
  const idx = notasMemoria.findIndex((n) => n.id === id);
  if (idx === -1) throw new Error('Nota de compra não encontrada.');

  const nota = notasMemoria[idx];
  if (nota.has_items) return clonar(enriquecerNota(nota));

  const pronto = ITENS_FOCUS_COMPLETAR_DEMO[nota.id];
  if (pronto) {
    notasMemoria[idx] = {
      ...nota,
      has_items: true,
      manifestation: nota.manifestation === 'nenhuma' ? 'ciencia' : nota.manifestation,
      items_count: pronto.items.length,
      items: clonar(pronto.items),
      installments: clonar(pronto.installments),
      products_cents: pronto.products_cents,
      freight_cents: pronto.freight_cents,
      ipi_cents: pronto.ipi_cents,
    };
  } else {
    // Para notas geradas pelo "Buscar notas novas" da demo
    const prod = produtosMemoria[0];
    const itemSintetico: PurchaseInvoiceItem = {
      id: `${nota.id}-it-1`,
      invoice_id: nota.id,
      line_number: 1,
      supplier_code: 'REF-001',
      barcode: prod.barcode,
      description: prod.name.toUpperCase(),
      ncm: '74111010',
      cfop: '5102',
      unit: 'UN',
      quantity: 2,
      unit_price_cents: Math.round(nota.total_cents / 2),
      gross_cents: nota.total_cents,
      discount_cents: 0,
      freight_cents: 0,
      insurance_cents: 0,
      other_cents: 0,
      ipi_cents: 0,
      icms_st_cents: 0,
      total_cost_cents: nota.total_cents,
      catalog_item_id: prod.catalog_item_id,
      catalog_item_code: prod.code,
      catalog_item_name: prod.name,
      catalog_item_unit: prod.unit,
      action: 'estoque',
      conversion_factor: 1,
      link_source: 'codigo_barras',
    };
    notasMemoria[idx] = {
      ...nota,
      has_items: true,
      manifestation: nota.manifestation === 'nenhuma' ? 'ciencia' : nota.manifestation,
      items_count: 1,
      items: [itemSintetico],
      installments: [
        { number: '001', due_date: deslocarDiaLocalCompras(diaLocalCompras(), 30), amount_cents: nota.total_cents },
      ],
    };
  }

  return clonar(enriquecerNota(notasMemoria[idx]));
}

export async function buscarProdutosParaVinculo(texto: string): Promise<CatalogLinkCandidate[]> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.buscarProdutosParaVinculo(texto);
  await atraso(30);
  const termo = semAcentoCompras(texto);
  const verCusto = podeVerCustoAtual();

  const filtrados = produtosMemoria.filter((p) => {
    if (!termo) return true;
    const alvo = semAcentoCompras(`${p.code} ${p.name} ${p.barcode ?? ''} ${p.category ?? ''} ${p.manufacturer ?? ''}`);
    return alvo.includes(termo);
  });

  return filtrados.slice(0, 25).map((p) => ({
    catalog_item_id: p.catalog_item_id,
    code: p.code,
    name: p.name,
    unit: p.unit,
    controls_stock: p.controls_stock,
    stock_quantity: p.stock_quantity,
    cost_cents: verCusto ? p.last_cost_cents : null,
    sale_price_cents: p.sale_price_cents,
  }));
}

/** Produtos de uma lista de ids (custo e preço dos itens já vinculados, sem trazer o catálogo inteiro). */
export async function buscarProdutosPorIds(ids: string[]): Promise<CatalogLinkCandidate[]> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.buscarProdutosPorIds(ids);
  const todos = await buscarProdutosParaVinculo('');
  return todos.filter((p) => ids.includes(p.catalog_item_id));
}

export async function darEntradaNotaCompra(
  dados: EnterPurchaseInvoiceInput,
  atorNome = 'Usuário',
): Promise<PurchaseInvoiceDetail> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.darEntradaNotaCompra(dados);
  await atraso(150);
  const idx = notasMemoria.findIndex((n) => n.id === dados.invoice_id);
  if (idx === -1) throw new Error('Nota de compra não encontrada.');
  const nota = notasMemoria[idx];
  if (nota.status !== 'pendente') {
    throw new Error('Somente notas pendentes podem receber entrada.');
  }

  // 1. Fornecedor: vincula escolhido ou cadastra automaticamente a partir da nota
  let supplierId = dados.supplier_id;
  let supplierName = nota.supplier_name;
  if (supplierId) {
    const listaForn = await listarFornecedoresParaCompras();
    const escolhido = listaForn.find((f) => f.id === supplierId);
    if (escolhido) supplierName = escolhido.name;
  } else {
    const novoFornecedor: Supplier = {
      id: `forn-nota-${Date.now()}`,
      name: nota.supplier_name,
      person_type: (nota.supplier_document?.replace(/\D/g, '').length ?? 14) <= 11 ? 'PF' : 'PJ',
      document: nota.supplier_document,
      phone: nota.supplier_phone,
      email: null,
      active: true,
    };
    fornecedoresLocaisMemoria = [novoFornecedor, ...fornecedoresLocaisMemoria];
    supplierId = novoFornecedor.id;
    supplierName = novoFornecedor.name;
  }

  const entryDate = extrairDiaLocalCompras(dados.entry_date || diaLocalCompras());
  const agora = new Date().toISOString();
  const itensAtualizados: PurchaseInvoiceItem[] = [];

  // 2. Valida e aplica cada item (estoque, custo, de-para, novo produto)
  for (const itemNota of nota.items) {
    const entrada = dados.items.find((i) => i.item_id === itemNota.id);
    if (!entrada) {
      throw new Error(`Configuração ausente para o item ${itemNota.line_number}.`);
    }

    if (entrada.action === 'ignorar') {
      itensAtualizados.push({
        ...itemNota,
        action: 'ignorar',
        catalog_item_id: null,
        catalog_item_code: null,
        catalog_item_name: null,
        catalog_item_unit: null,
        conversion_factor: 1,
      });
      continue;
    }

    if (!Number.isFinite(entrada.conversion_factor) || entrada.conversion_factor <= 0) {
      throw new Error(`Informe um fator maior que zero no item ${itemNota.line_number}.`);
    }

    let produto: ProdutoEstoqueInternoDemo | undefined;
    if (entrada.new_catalog_item) {
      const novo = entrada.new_catalog_item;
      if (!novo.name.trim()) {
        throw new Error(`Informe o nome do produto novo no item ${itemNota.line_number}.`);
      }
      const custoUnit = custoPorUnidade(itemNota, entrada.conversion_factor);
      const criado: ProdutoEstoqueInternoDemo = {
        catalog_item_id: `cat-novo-${++seqProd}`,
        code: novo.code.trim() || `PRD-${seqProd}`,
        name: novo.name.trim(),
        unit: novo.unit.trim().toUpperCase() || 'UN',
        category: 'Diversos',
        manufacturer: null,
        controls_stock: novo.controls_stock,
        barcode: novo.barcode?.trim() || null,
        stock_quantity: 0,
        min_stock_quantity: 0,
        status: 'zerado',
        average_cost_cents: custoUnit,
        last_cost_cents: custoUnit,
        stock_value_cents: 0,
        sale_price_cents: Math.max(0, Math.round(novo.sale_price_cents || 0)),
        last_entry_date: null,
        last_exit_date: null,
      };
      produtosMemoria = [criado, ...produtosMemoria];
      produto = criado;
    } else if (entrada.catalog_item_id) {
      produto = produtosMemoria.find((p) => p.catalog_item_id === entrada.catalog_item_id);
    }

    if (!produto) {
      throw new Error(`Escolha ou cadastre o produto do catálogo no item ${itemNota.line_number}.`);
    }

    const qtdEntrada = Math.round(itemNota.quantity * entrada.conversion_factor * 1000) / 1000;
    const custoUnit = custoPorUnidade(itemNota, entrada.conversion_factor);

    // Atualiza custo médio ponderado e último custo
    if (entrada.update_cost && custoUnit > 0) {
      const saldoAtualPositivo = Math.max(0, produto.stock_quantity);
      const custoAnterior = produto.average_cost_cents ?? custoUnit;
      const totalQtd = saldoAtualPositivo + qtdEntrada;
      const novoMedio =
        totalQtd > 0
          ? Math.round((saldoAtualPositivo * custoAnterior + qtdEntrada * custoUnit) / totalQtd)
          : custoUnit;
      produto.average_cost_cents = novoMedio;
      produto.last_cost_cents = custoUnit;
    }

    if (entrada.new_sale_price_cents !== null && entrada.new_sale_price_cents > 0) {
      produto.sale_price_cents = Math.round(entrada.new_sale_price_cents);
    }

    // Atualiza saldo e gera movimentação se ação = estoque
    if (entrada.action === 'estoque') {
      produto.controls_stock = true;
      produto.stock_quantity = Math.round((produto.stock_quantity + qtdEntrada) * 1000) / 1000;
      produto.status = situacaoEstoque(produto.stock_quantity, produto.min_stock_quantity);
      produto.stock_value_cents =
        produto.stock_quantity > 0 && produto.average_cost_cents !== null
          ? Math.round(produto.stock_quantity * produto.average_cost_cents)
          : 0;
      produto.last_entry_date = entryDate;

      const mov: StockMovement = {
        id: `mov-est-${++seqMov}`,
        catalog_item_id: produto.catalog_item_id,
        item_code: produto.code,
        item_name: produto.name,
        item_unit: produto.unit,
        kind: 'entrada_nota',
        quantity: qtdEntrada,
        balance_after: produto.stock_quantity,
        unit_cost_cents: custoUnit,
        occurred_at: `${entryDate}T${new Date().toTimeString().slice(0, 8)}-03:00`,
        reference_label: `NF ${nota.number} · ${supplierName}`,
        purchase_invoice_id: nota.id,
        sale_id: null,
        reason: null,
        created_by_name: atorNome,
      };
      movimentacoesMemoria = [mov, ...movimentacoesMemoria];
    }

    // Salva de-para lembrado por fornecedor + código do fornecedor
    if (supplierId && itemNota.supplier_code) {
      deParaMemoria[`${supplierId}|${itemNota.supplier_code}`] = {
        catalog_item_id: produto.catalog_item_id,
        conversion_factor: entrada.conversion_factor,
      };
    }

    itensAtualizados.push({
      ...itemNota,
      action: entrada.action,
      catalog_item_id: produto.catalog_item_id,
      catalog_item_code: produto.code,
      catalog_item_name: produto.name,
      catalog_item_unit: produto.unit,
      conversion_factor: entrada.conversion_factor,
    });
  }

  // 3. Contas a pagar a partir das parcelas informadas
  let nomeCategoria = 'Compra de materiais';
  if (dados.category_id) {
    try {
      const cats = await listarCategorias();
      const cat = cats.find((c) => c.id === dados.category_id);
      if (cat) nomeCategoria = cat.name;
    } catch {
      // mantém padrão
    }
  }

  const totalParcelas = dados.payables.length;
  const novasContas: Payable[] = dados.payables.map((p, i) => ({
    id: `cp-nf-${++seqConta}`,
    status: 'aberta',
    supplier_id: supplierId,
    supplier_name: supplierName,
    description: `Compra NF ${nota.number} — ${supplierName}`,
    document_ref: `NF ${nota.number}`,
    purchase_invoice_id: nota.id,
    category_id: dados.category_id,
    category_name: nomeCategoria,
    due_date: extrairDiaLocalCompras(p.due_date),
    amount_cents: Math.round(p.amount_cents),
    installment_label: totalParcelas > 1 ? `${i + 1}/${totalParcelas}` : null,
    recurrence_group_id: null,
    notes: null,
    paid_date: null,
    paid_amount_cents: null,
    interest_cents: 0,
    discount_cents: 0,
    payment_account_id: null,
    payment_account_name: null,
    payment_method: null,
    movement_id: null,
    cancel_reason: null,
    created_by_name: atorNome,
    created_at: agora,
  }));

  contasPagarMemoria = [...novasContas, ...contasPagarMemoria];

  notasMemoria[idx] = {
    ...nota,
    status: 'lancada',
    supplier_id: supplierId,
    supplier_name: supplierName,
    manifestation:
      nota.source === 'focus' && dados.confirm_operation ? 'confirmacao' : nota.manifestation,
    items: itensAtualizados,
    entry_date: entryDate,
    entered_at: agora,
    entered_by_name: atorNome,
    status_reason: null,
  };

  return clonar(enriquecerNota(notasMemoria[idx]));
}

export async function desfazerEntradaNotaCompra(
  id: string,
  motivo: string,
  atorNome = 'Usuário',
): Promise<PurchaseInvoiceDetail> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.desfazerEntradaNotaCompra(id, motivo);
  await atraso(130);
  const motivoLimpo = motivo.trim();
  if (!motivoLimpo) throw new Error('Informe o motivo para desfazer a entrada.');

  const idx = notasMemoria.findIndex((n) => n.id === id);
  if (idx === -1) throw new Error('Nota de compra não encontrada.');
  const nota = notasMemoria[idx];
  if (nota.status !== 'lancada') {
    throw new Error('Somente notas lançadas podem ter a entrada desfeita.');
  }

  const contasNota = contasPagarMemoria.filter((c) => c.purchase_invoice_id === nota.id);
  const temPaga = contasNota.some((c) => c.status === 'paga');
  if (temPaga) {
    throw new Error(
      'Existe parcela já paga para esta nota. Estorne o pagamento em Contas a pagar antes de desfazer a entrada.',
    );
  }

  // Cancela contas em aberto da nota
  contasPagarMemoria = contasPagarMemoria.map((c) =>
    c.purchase_invoice_id === nota.id && c.status === 'aberta'
      ? { ...c, status: 'cancelada', cancel_reason: `Entrada da NF ${nota.number} desfeita: ${motivoLimpo}` }
      : c,
  );

  // Devolve o estoque (custo do produto não volta)
  const agora = new Date().toISOString();
  for (const item of nota.items) {
    if (item.action !== 'estoque' || !item.catalog_item_id) continue;
    const prod = produtosMemoria.find((p) => p.catalog_item_id === item.catalog_item_id);
    if (!prod) continue;

    const qtdEstorno = Math.round(item.quantity * item.conversion_factor * 1000) / 1000;
    prod.stock_quantity = Math.round((prod.stock_quantity - qtdEstorno) * 1000) / 1000;
    prod.status = situacaoEstoque(prod.stock_quantity, prod.min_stock_quantity);
    prod.stock_value_cents =
      prod.stock_quantity > 0 && prod.average_cost_cents !== null
        ? Math.round(prod.stock_quantity * prod.average_cost_cents)
        : 0;

    const mov: StockMovement = {
      id: `mov-est-${++seqMov}`,
      catalog_item_id: prod.catalog_item_id,
      item_code: prod.code,
      item_name: prod.name,
      item_unit: prod.unit,
      kind: 'estorno_nota',
      quantity: -qtdEstorno,
      balance_after: prod.stock_quantity,
      unit_cost_cents: null,
      occurred_at: agora,
      reference_label: `NF ${nota.number} · ${nota.supplier_name}`,
      purchase_invoice_id: nota.id,
      sale_id: null,
      reason: motivoLimpo,
      created_by_name: atorNome,
    };
    movimentacoesMemoria = [mov, ...movimentacoesMemoria];
  }

  notasMemoria[idx] = {
    ...nota,
    status: 'pendente',
    entry_date: null,
    entered_at: null,
    entered_by_name: null,
    status_reason: null,
  };

  return clonar(enriquecerNota(notasMemoria[idx]));
}

export async function ignorarNotaCompra(id: string, motivo: string): Promise<PurchaseInvoiceDetail> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.ignorarNotaCompra(id, motivo);
  await atraso(80);
  const motivoLimpo = motivo.trim();
  if (!motivoLimpo) throw new Error('Informe o motivo para ignorar a nota.');
  const idx = notasMemoria.findIndex((n) => n.id === id);
  if (idx === -1) throw new Error('Nota de compra não encontrada.');
  if (notasMemoria[idx].status !== 'pendente') {
    throw new Error('Somente notas pendentes podem ser ignoradas.');
  }
  notasMemoria[idx] = {
    ...notasMemoria[idx],
    status: 'ignorada',
    status_reason: motivoLimpo,
  };
  return clonar(enriquecerNota(notasMemoria[idx]));
}

export async function voltarNotaParaPendente(id: string): Promise<PurchaseInvoiceDetail> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.voltarNotaParaPendente(id);
  await atraso(80);
  const idx = notasMemoria.findIndex((n) => n.id === id);
  if (idx === -1) throw new Error('Nota de compra não encontrada.');
  if (notasMemoria[idx].status !== 'ignorada') {
    throw new Error('Somente notas ignoradas podem voltar para pendente.');
  }
  notasMemoria[idx] = {
    ...notasMemoria[idx],
    status: 'pendente',
    status_reason: null,
  };
  return clonar(enriquecerNota(notasMemoria[idx]));
}

/**
 * TODO(Claude): enviar manifestação na Focus (`desconhecimento` ou `nao_realizada`).
 */
export async function manifestarNotaCompra(
  id: string,
  tipo: 'desconhecimento' | 'nao_realizada',
  justificativa: string,
): Promise<PurchaseInvoiceDetail> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.manifestarNotaCompra(id, tipo, justificativa);
  await atraso(300);
  const idx = notasMemoria.findIndex((n) => n.id === id);
  if (idx === -1) throw new Error('Nota de compra não encontrada.');
  const nota = notasMemoria[idx];
  if (nota.source !== 'focus') {
    throw new Error('A manifestação na Receita só está disponível para notas vindas da Focus.');
  }
  const texto = justificativa.trim();
  if (tipo === 'nao_realizada' && (texto.length < 15 || texto.length > 255)) {
    throw new Error('A justificativa de operação não realizada deve ter entre 15 e 255 caracteres.');
  }

  notasMemoria[idx] = {
    ...nota,
    manifestation: tipo,
    status: 'ignorada',
    status_reason:
      texto ||
      (tipo === 'desconhecimento'
        ? 'Desconhecimento da operação manifestado na Receita.'
        : 'Operação não realizada manifestada na Receita.'),
  };
  return clonar(enriquecerNota(notasMemoria[idx]));
}

// ============================================================================
// ESTOQUE
// ============================================================================

export async function listarEstoque(filtro: StockFilter = {}): Promise<StockListResult> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.listarEstoque(filtro);
  await atraso(60);
  const pagina = Math.max(0, filtro.pagina ?? 0);
  const termo = semAcentoCompras(filtro.busca ?? '');
  const situacao = filtro.situacao ?? 'todos';
  const categoria = (filtro.categoria ?? '').trim();
  const verCusto = podeVerCustoAtual();

  const controlados = produtosMemoria.filter((p) => p.controls_stock);
  const filtrados = controlados.filter((p) => {
    const sit = situacaoEstoque(p.stock_quantity, p.min_stock_quantity);
    if (situacao === 'abaixo_minimo' && sit !== 'baixo' && sit !== 'zerado' && sit !== 'negativo') {
      return false;
    }
    if (situacao === 'zerados' && sit !== 'zerado') return false;
    if (situacao === 'negativos' && sit !== 'negativo') return false;
    if (categoria && (p.category ?? '') !== categoria) return false;
    if (termo) {
      const alvo = semAcentoCompras(`${p.code} ${p.name} ${p.manufacturer ?? ''} ${p.category ?? ''}`);
      if (!alvo.includes(termo)) return false;
    }
    return true;
  });

  const ordenados = filtrados.slice().sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));

  const totalValorCents = verCusto
    ? ordenados.reduce(
        (acc, p) =>
          somarCentavos(
            acc,
            p.stock_quantity > 0 && p.average_cost_cents !== null
              ? Math.round(p.stock_quantity * p.average_cost_cents)
              : 0,
          ),
        0,
      )
    : null;

  const inicio = pagina * ITENS_COMPRAS_POR_PAGINA;
  const paginados: StockItem[] = ordenados.slice(inicio, inicio + ITENS_COMPRAS_POR_PAGINA).map((p) => ({
    catalog_item_id: p.catalog_item_id,
    code: p.code,
    name: p.name,
    unit: p.unit,
    category: p.category,
    manufacturer: p.manufacturer,
    stock_quantity: p.stock_quantity,
    min_stock_quantity: p.min_stock_quantity,
    status: situacaoEstoque(p.stock_quantity, p.min_stock_quantity),
    average_cost_cents: verCusto ? p.average_cost_cents : null,
    last_cost_cents: verCusto ? p.last_cost_cents : null,
    stock_value_cents: verCusto
      ? p.stock_quantity > 0 && p.average_cost_cents !== null
        ? Math.round(p.stock_quantity * p.average_cost_cents)
        : 0
      : null,
    sale_price_cents: p.sale_price_cents,
    last_entry_date: p.last_entry_date,
    last_exit_date: p.last_exit_date,
  }));

  return {
    itens: clonar(paginados),
    total: ordenados.length,
    total_value_cents: totalValorCents,
  };
}

export async function listarCategoriasEstoque(): Promise<string[]> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.listarCategoriasEstoque();
  await atraso(20);
  const set = new Set<string>();
  for (const p of produtosMemoria) {
    if (p.category) set.add(p.category);
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b, 'pt-BR'));
}

export async function salvarEstoqueMinimo(id: string, minimo: number): Promise<StockItem> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.salvarEstoqueMinimo(id, minimo);
  await atraso(70);
  if (!Number.isFinite(minimo) || minimo < 0) {
    throw new Error('O estoque mínimo não pode ser negativo.');
  }
  const prod = produtosMemoria.find((p) => p.catalog_item_id === id);
  if (!prod) throw new Error('Produto não encontrado no estoque.');
  prod.min_stock_quantity = Math.round(minimo * 1000) / 1000;
  prod.status = situacaoEstoque(prod.stock_quantity, prod.min_stock_quantity);
  const verCusto = podeVerCustoAtual();
  return clonar({
    catalog_item_id: prod.catalog_item_id,
    code: prod.code,
    name: prod.name,
    unit: prod.unit,
    category: prod.category,
    manufacturer: prod.manufacturer,
    stock_quantity: prod.stock_quantity,
    min_stock_quantity: prod.min_stock_quantity,
    status: prod.status,
    average_cost_cents: verCusto ? prod.average_cost_cents : null,
    last_cost_cents: verCusto ? prod.last_cost_cents : null,
    stock_value_cents: verCusto ? prod.stock_value_cents : null,
    sale_price_cents: prod.sale_price_cents,
    last_entry_date: prod.last_entry_date,
    last_exit_date: prod.last_exit_date,
  });
}

export async function listarMovimentacoesEstoque(
  filtro: StockMovementFilter = {},
): Promise<StockMovementListResult> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.listarMovimentacoesEstoque(filtro);
  await atraso(60);
  const pagina = Math.max(0, filtro.pagina ?? 0);
  const termo = semAcentoCompras(filtro.busca ?? '');
  const catalogItemId = (filtro.catalogItemId ?? '').trim();
  const tipo = filtro.tipo ?? 'todos';
  const dataIni = (filtro.dataInicio ?? '').trim();
  const dataFim = (filtro.dataFim ?? '').trim();
  const verCusto = podeVerCustoAtual();

  const filtradas = movimentacoesMemoria.filter((m) => {
    if (catalogItemId && m.catalog_item_id !== catalogItemId) return false;
    if (tipo !== 'todos' && m.kind !== tipo) return false;
    const dia = extrairDiaLocalCompras(m.occurred_at);
    if (dataIni && dia < dataIni) return false;
    if (dataFim && dia > dataFim) return false;
    if (termo) {
      const alvo = semAcentoCompras(
        `${m.item_code} ${m.item_name} ${m.reference_label ?? ''} ${m.reason ?? ''} ${m.created_by_name}`,
      );
      if (!alvo.includes(termo)) return false;
    }
    return true;
  });

  const ordenadas = filtradas.slice().sort((a, b) => b.occurred_at.localeCompare(a.occurred_at));
  const inicio = pagina * ITENS_COMPRAS_POR_PAGINA;
  const paginadas = ordenadas.slice(inicio, inicio + ITENS_COMPRAS_POR_PAGINA).map((m) => ({
    ...m,
    unit_cost_cents: verCusto ? m.unit_cost_cents : null,
  }));

  return {
    itens: clonar(paginadas),
    total: ordenadas.length,
  };
}

export async function ajustarEstoque(
  dados: StockAdjustmentInput,
  atorNome = 'Usuário',
): Promise<StockMovement> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.ajustarEstoque(dados);
  await atraso(90);
  if (!dados.catalog_item_id) throw new Error('Escolha o produto.');
  if (!Number.isFinite(dados.quantity_delta) || dados.quantity_delta === 0) {
    throw new Error('Informe uma diferença diferente de zero.');
  }
  const motivo = dados.reason.trim();
  if (!motivo) throw new Error('Informe o motivo do ajuste.');

  const prod = produtosMemoria.find((p) => p.catalog_item_id === dados.catalog_item_id);
  if (!prod) throw new Error('Produto não encontrado.');
  if (!prod.controls_stock) throw new Error('Este produto ainda não controla estoque.');

  const delta = Math.round(dados.quantity_delta * 1000) / 1000;
  prod.stock_quantity = Math.round((prod.stock_quantity + delta) * 1000) / 1000;
  prod.status = situacaoEstoque(prod.stock_quantity, prod.min_stock_quantity);
  prod.stock_value_cents =
    prod.stock_quantity > 0 && prod.average_cost_cents !== null
      ? Math.round(prod.stock_quantity * prod.average_cost_cents)
      : 0;
  if (delta > 0) prod.last_entry_date = diaLocalCompras();
  else prod.last_exit_date = diaLocalCompras();

  const mov: StockMovement = {
    id: `mov-est-${++seqMov}`,
    catalog_item_id: prod.catalog_item_id,
    item_code: prod.code,
    item_name: prod.name,
    item_unit: prod.unit,
    kind: 'ajuste',
    quantity: delta,
    balance_after: prod.stock_quantity,
    unit_cost_cents: null,
    occurred_at: new Date().toISOString(),
    reference_label: 'Ajuste avulso',
    purchase_invoice_id: null,
    sale_id: null,
    reason: motivo,
    created_by_name: atorNome,
  };

  movimentacoesMemoria = [mov, ...movimentacoesMemoria];
  return clonar(mov);
}

export async function listarProdutosParaContagem(filtro: {
  busca?: string;
  categoria?: string;
  apenasControlados?: boolean;
} = {}): Promise<StockCountCandidate[]> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.listarProdutosParaContagem(filtro);
  await atraso(50);
  const termo = semAcentoCompras(filtro.busca ?? '');
  const categoria = (filtro.categoria ?? '').trim();
  const apenasControlados = filtro.apenasControlados ?? true;

  const filtrados = produtosMemoria.filter((p) => {
    if (apenasControlados && !p.controls_stock) return false;
    if (categoria && (p.category ?? '') !== categoria) return false;
    if (termo) {
      const alvo = semAcentoCompras(`${p.code} ${p.name} ${p.category ?? ''}`);
      if (!alvo.includes(termo)) return false;
    }
    return true;
  });

  return filtrados
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'))
    .map((p) => ({
      catalog_item_id: p.catalog_item_id,
      code: p.code,
      name: p.name,
      unit: p.unit,
      category: p.category,
      controls_stock: p.controls_stock,
      stock_quantity: p.stock_quantity,
    }));
}

export async function aplicarContagem(
  dados: ApplyStockCountInput,
  atorNome = 'Usuário',
): Promise<{ atualizados: number }> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.aplicarContagem(dados);
  await atraso(140);
  const motivo = dados.reason.trim();
  if (!motivo) throw new Error('Informe o motivo da contagem.');
  if (dados.lines.length === 0) throw new Error('Informe a quantidade contada de pelo menos um produto.');

  const agora = new Date().toISOString();
  const hoje = diaLocalCompras();
  let atualizados = 0;

  for (const linha of dados.lines) {
    const prod = produtosMemoria.find((p) => p.catalog_item_id === linha.catalog_item_id);
    if (!prod) continue;
    const contado = Math.round(linha.counted_quantity * 1000) / 1000;
    const naoControlava = !prod.controls_stock;
    const delta = Math.round((contado - prod.stock_quantity) * 1000) / 1000;

    if (!naoControlava && delta === 0) continue;

    prod.controls_stock = true;
    prod.stock_quantity = contado;
    prod.status = situacaoEstoque(prod.stock_quantity, prod.min_stock_quantity);
    prod.stock_value_cents =
      prod.stock_quantity > 0 && prod.average_cost_cents !== null
        ? Math.round(prod.stock_quantity * prod.average_cost_cents)
        : 0;
    if (delta > 0) prod.last_entry_date = hoje;
    else if (delta < 0) prod.last_exit_date = hoje;

    const mov: StockMovement = {
      id: `mov-est-${++seqMov}`,
      catalog_item_id: prod.catalog_item_id,
      item_code: prod.code,
      item_name: prod.name,
      item_unit: prod.unit,
      kind: 'contagem',
      quantity: delta,
      balance_after: prod.stock_quantity,
      unit_cost_cents: null,
      occurred_at: agora,
      reference_label: motivo,
      purchase_invoice_id: null,
      sale_id: null,
      reason: motivo,
      created_by_name: atorNome,
    };
    movimentacoesMemoria = [mov, ...movimentacoesMemoria];
    atualizados += 1;
  }

  return { atualizados };
}

// ============================================================================
// CONTAS A PAGAR
// ============================================================================

export async function listarContasPagar(
  filtro: PayableFilter = {},
): Promise<PayableListResult> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.listarContasPagar(filtro);
  await atraso(60);
  const hoje = diaLocalCompras();
  const limite7 = deslocarDiaLocalCompras(hoje, 7);
  const pagina = Math.max(0, filtro.pagina ?? 0);
  const termo = semAcentoCompras(filtro.busca ?? '');
  const situacao = filtro.situacao ?? 'abertas';
  const dataIni = (filtro.dataInicio ?? '').trim();
  const dataFim = (filtro.dataFim ?? '').trim();
  const fornecedorId = (filtro.fornecedorId ?? '').trim();
  const categoriaId = (filtro.categoriaId ?? '').trim();

  const filtradas = contasPagarMemoria.filter((c) => {
    const sit = situacaoContaPagar(c, hoje);
    if (situacao === 'abertas' && c.status !== 'aberta') return false;
    if (situacao === 'vencidas' && sit !== 'vencida') return false;
    if (situacao === 'proximos_7') {
      if (c.status !== 'aberta') return false;
      const venc = extrairDiaLocalCompras(c.due_date);
      if (venc < hoje || venc > limite7) return false;
    }
    if (situacao === 'pagas' && c.status !== 'paga') return false;
    if (situacao === 'canceladas' && c.status !== 'cancelada') return false;

    if (fornecedorId && c.supplier_id !== fornecedorId) return false;
    if (categoriaId && c.category_id !== categoriaId) return false;

    // Nas pagas, o filtro de período compara pela data do pagamento; nas demais, pelo vencimento
    const dataRef =
      situacao === 'pagas' && c.paid_date
        ? extrairDiaLocalCompras(c.paid_date)
        : extrairDiaLocalCompras(c.due_date);
    if (dataIni && dataRef < dataIni) return false;
    if (dataFim && dataRef > dataFim) return false;

    if (termo) {
      const alvo = semAcentoCompras(
        `${c.description} ${c.supplier_name ?? ''} ${c.document_ref ?? ''} ${c.category_name ?? ''}`,
      );
      if (!alvo.includes(termo)) return false;
    }
    return true;
  });

  const ordenadas = filtradas.slice().sort((a, b) => {
    if (situacao === 'pagas') {
      return (b.paid_date ?? b.due_date).localeCompare(a.paid_date ?? a.due_date);
    }
    return a.due_date.localeCompare(b.due_date) || a.created_at.localeCompare(b.created_at);
  });

  const totalCents = ordenadas.reduce(
    (acc, c) => somarCentavos(acc, c.status === 'paga' ? (c.paid_amount_cents ?? c.amount_cents) : c.amount_cents),
    0,
  );
  const inicio = pagina * ITENS_COMPRAS_POR_PAGINA;
  const paginadas = ordenadas.slice(inicio, inicio + ITENS_COMPRAS_POR_PAGINA);

  return {
    itens: clonar(paginadas),
    total: ordenadas.length,
    total_cents: totalCents,
  };
}

export async function buscarContaPagar(id: string): Promise<Payable> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.buscarContaPagar(id);
  await atraso(40);
  const conta = contasPagarMemoria.find((c) => c.id === id);
  if (!conta) throw new Error('Conta a pagar não encontrada.');
  return clonar(conta);
}

export async function criarContaPagar(
  dados: CreatePayableInput,
  atorNome = 'Usuário',
): Promise<Payable[]> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.criarContaPagar(dados);
  await atraso(100);
  const desc = dados.description.trim();
  if (!desc) throw new Error('Informe a descrição da conta.');
  if (!dados.category_id) throw new Error('Escolha a categoria de despesa.');
  if (!Number.isFinite(dados.amount_cents) || dados.amount_cents <= 0) {
    throw new Error('Informe um valor maior que zero.');
  }
  if (!dados.first_due_date) throw new Error('Informe a data do 1º vencimento.');

  const parcelas = Math.max(1, Math.floor(dados.installments || 1));
  const meses = Math.max(1, Math.floor(dados.repeat_months || 1));
  if (parcelas > 1 && meses > 1) {
    throw new Error('Escolha ou parcelada ou repetir todo mês.');
  }

  let supplierName: string | null = null;
  if (dados.supplier_id) {
    const fornecedores = await listarFornecedoresParaCompras();
    supplierName = fornecedores.find((f) => f.id === dados.supplier_id)?.name ?? null;
  }

  let categoryName: string | null = null;
  try {
    const cats = await listarCategorias();
    categoryName = cats.find((c) => c.id === dados.category_id)?.name ?? null;
  } catch {
    categoryName = null;
  }

  const agora = new Date().toISOString();
  const criadas: Payable[] = [];
  const primeiroVenc = extrairDiaLocalCompras(dados.first_due_date);

  if (meses > 1) {
    const grupoId = `rec-${Date.now()}`;
    for (let i = 0; i < meses; i++) {
      criadas.push({
        id: `cp-man-${++seqConta}`,
        status: 'aberta',
        supplier_id: dados.supplier_id,
        supplier_name: supplierName,
        description: desc,
        document_ref: dados.document_ref?.trim() || null,
        purchase_invoice_id: null,
        category_id: dados.category_id,
        category_name: categoryName,
        due_date: somarMeses(primeiroVenc, i),
        amount_cents: Math.round(dados.amount_cents),
        installment_label: `${i + 1}/${meses}`,
        recurrence_group_id: grupoId,
        notes: dados.notes?.trim() || null,
        paid_date: null,
        paid_amount_cents: null,
        interest_cents: 0,
        discount_cents: 0,
        payment_account_id: null,
        payment_account_name: null,
        payment_method: null,
        movement_id: null,
        cancel_reason: null,
        created_by_name: atorNome,
        created_at: agora,
      });
    }
  } else {
    const valores = dividirEmParcelas(dados.amount_cents, parcelas);
    for (let i = 0; i < valores.length; i++) {
      criadas.push({
        id: `cp-man-${++seqConta}`,
        status: 'aberta',
        supplier_id: dados.supplier_id,
        supplier_name: supplierName,
        description: desc,
        document_ref: dados.document_ref?.trim() || null,
        purchase_invoice_id: null,
        category_id: dados.category_id,
        category_name: categoryName,
        due_date: somarMeses(primeiroVenc, i),
        amount_cents: valores[i],
        installment_label: valores.length > 1 ? `${i + 1}/${valores.length}` : null,
        recurrence_group_id: null,
        notes: dados.notes?.trim() || null,
        paid_date: null,
        paid_amount_cents: null,
        interest_cents: 0,
        discount_cents: 0,
        payment_account_id: null,
        payment_account_name: null,
        payment_method: null,
        movement_id: null,
        cancel_reason: null,
        created_by_name: atorNome,
        created_at: agora,
      });
    }
  }

  contasPagarMemoria = [...criadas, ...contasPagarMemoria];
  return clonar(criadas);
}

export async function editarContaPagar(dados: UpdatePayableInput): Promise<Payable> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.editarContaPagar(dados);
  await atraso(80);
  const idx = contasPagarMemoria.findIndex((c) => c.id === dados.id);
  if (idx === -1) throw new Error('Conta a pagar não encontrada.');
  const atual = contasPagarMemoria[idx];
  if (atual.status !== 'aberta') throw new Error('Somente contas em aberto podem ser editadas.');
  if (!dados.description.trim()) throw new Error('Informe a descrição da conta.');
  if (!dados.category_id) throw new Error('Escolha a categoria.');
  if (!Number.isFinite(dados.amount_cents) || dados.amount_cents <= 0) {
    throw new Error('Informe um valor maior que zero.');
  }

  let supplierName = atual.supplier_name;
  if (dados.supplier_id !== atual.supplier_id) {
    if (dados.supplier_id) {
      const fornecedores = await listarFornecedoresParaCompras();
      supplierName = fornecedores.find((f) => f.id === dados.supplier_id)?.name ?? null;
    } else {
      supplierName = null;
    }
  }

  let categoryName = atual.category_name;
  try {
    const cats = await listarCategorias();
    categoryName = cats.find((c) => c.id === dados.category_id)?.name ?? atual.category_name;
  } catch {
    // mantém atual
  }

  const editada: Payable = {
    ...atual,
    description: dados.description.trim(),
    document_ref: dados.document_ref?.trim() || null,
    category_id: dados.category_id,
    category_name: categoryName,
    supplier_id: dados.supplier_id,
    supplier_name: supplierName,
    due_date: extrairDiaLocalCompras(dados.due_date),
    amount_cents: Math.round(dados.amount_cents),
    notes: dados.notes?.trim() || null,
  };
  contasPagarMemoria[idx] = editada;
  return clonar(editada);
}

export async function pagarContaPagar(dados: PayPayableInput): Promise<Payable> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.pagarContaPagar(dados);
  await atraso(100);
  const idx = contasPagarMemoria.findIndex((c) => c.id === dados.id);
  if (idx === -1) throw new Error('Conta a pagar não encontrada.');
  const atual = contasPagarMemoria[idx];
  if (atual.status !== 'aberta') throw new Error('Somente contas em aberto podem ser pagas.');
  if (!dados.account_id) throw new Error('Escolha a conta de saída.');

  let nomeConta = 'Conta financeira';
  let tipoConta: 'caixa' | 'banco' = 'banco';
  try {
    const contas = await listarContas();
    const c = contas.find((x) => x.id === dados.account_id);
    if (c) {
      nomeConta = c.name;
      tipoConta = c.kind;
    }
  } catch {
    // segue com fallback
  }

  const dataPg = extrairDiaLocalCompras(dados.paid_date || diaLocalCompras());
  const hoje = diaLocalCompras();
  if (tipoConta === 'caixa') {
    if (dataPg !== hoje) throw new Error('Pagamento pelo caixa da loja só pode ser registrado com a data de hoje.');
    if (dados.method !== 'dinheiro') throw new Error('No caixa da loja a forma de pagamento deve ser Dinheiro.');
  } else if (dados.method === 'dinheiro') {
    throw new Error('Pagamento em dinheiro deve sair da conta do caixa da loja.');
  }

  const juros = Math.max(0, Math.round(dados.interest_cents || 0));
  const desconto = Math.max(0, Math.round(dados.discount_cents || 0));
  const valorPago = subtrairCentavos(somarCentavos(atual.amount_cents, juros), desconto);
  if (valorPago <= 0) throw new Error('O valor pago precisa ser maior que zero.');

  const paga: Payable = {
    ...atual,
    status: 'paga',
    paid_date: dataPg,
    paid_amount_cents: valorPago,
    interest_cents: juros,
    discount_cents: desconto,
    payment_account_id: dados.account_id,
    payment_account_name: nomeConta,
    payment_method: dados.method,
    movement_id: `mov-cp-demo-${Date.now()}`,
  };
  contasPagarMemoria[idx] = paga;
  return clonar(paga);
}

export async function estornarPagamentoConta(id: string, motivo: string): Promise<Payable> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.estornarPagamentoConta(id, motivo);
  await atraso(90);
  if (!motivo.trim()) throw new Error('Informe o motivo do estorno.');
  const idx = contasPagarMemoria.findIndex((c) => c.id === id);
  if (idx === -1) throw new Error('Conta a pagar não encontrada.');
  const atual = contasPagarMemoria[idx];
  if (atual.status !== 'paga') throw new Error('Somente contas pagas podem ter o pagamento estornado.');

  const reaberta: Payable = {
    ...atual,
    status: 'aberta',
    paid_date: null,
    paid_amount_cents: null,
    interest_cents: 0,
    discount_cents: 0,
    payment_account_id: null,
    payment_account_name: null,
    payment_method: null,
    movement_id: null,
    notes: atual.notes
      ? `${atual.notes}\nEstorno do pagamento: ${motivo.trim()}`
      : `Estorno do pagamento: ${motivo.trim()}`,
  };
  contasPagarMemoria[idx] = reaberta;
  return clonar(reaberta);
}

export async function cancelarContaPagar(
  id: string,
  motivo: string,
  alcance: 'esta' | 'proximas' = 'esta',
): Promise<Payable> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.cancelarContaPagar(id, motivo, alcance);
  await atraso(90);
  const motivoLimpo = motivo.trim();
  if (!motivoLimpo) throw new Error('Informe o motivo do cancelamento.');
  const idx = contasPagarMemoria.findIndex((c) => c.id === id);
  if (idx === -1) throw new Error('Conta a pagar não encontrada.');
  const atual = contasPagarMemoria[idx];
  if (atual.status !== 'aberta') throw new Error('Somente contas em aberto podem ser canceladas.');

  if (alcance === 'proximas' && atual.recurrence_group_id) {
    const grupo = atual.recurrence_group_id;
    const dataAlvo = extrairDiaLocalCompras(atual.due_date);
    contasPagarMemoria = contasPagarMemoria.map((c) => {
      if (
        c.recurrence_group_id === grupo &&
        c.status === 'aberta' &&
        extrairDiaLocalCompras(c.due_date) >= dataAlvo
      ) {
        return { ...c, status: 'cancelada', cancel_reason: motivoLimpo };
      }
      return c;
    });
  } else {
    contasPagarMemoria[idx] = {
      ...atual,
      status: 'cancelada',
      cancel_reason: motivoLimpo,
    };
  }

  return clonar(contasPagarMemoria[idx]);
}

export async function resumoContasPagar(): Promise<PayablesSummary> {
  if (!FONTE_DADOS_COMPRAS_DEMO) return real.resumoContasPagar();
  await atraso(50);
  const hoje = diaLocalCompras();
  const limite7 = deslocarDiaLocalCompras(hoje, 7);

  let overdueCount = 0;
  let overdueCents = 0;
  let dueTodayCount = 0;
  let dueTodayCents = 0;
  let next7Count = 0;
  let next7Cents = 0;

  for (const c of contasPagarMemoria) {
    if (c.status !== 'aberta') continue;
    const venc = extrairDiaLocalCompras(c.due_date);
    if (venc < hoje) {
      overdueCount += 1;
      overdueCents = somarCentavos(overdueCents, c.amount_cents);
    } else if (venc === hoje) {
      dueTodayCount += 1;
      dueTodayCents = somarCentavos(dueTodayCents, c.amount_cents);
      next7Count += 1;
      next7Cents = somarCentavos(next7Cents, c.amount_cents);
    } else if (venc <= limite7) {
      next7Count += 1;
      next7Cents = somarCentavos(next7Cents, c.amount_cents);
    }
  }

  return {
    overdue_count: overdueCount,
    overdue_cents: overdueCents,
    due_today_count: dueTodayCount,
    due_today_cents: dueTodayCents,
    next_7_days_count: next7Count,
    next_7_days_cents: next7Cents,
  };
}

