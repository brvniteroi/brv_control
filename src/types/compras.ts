// Tipos dos módulos Compras (notas de compra), Estoque e Contas a pagar (2026-12-20).
// Plano e decisões: docs/compras-estoque.md. Telas: docs/gemini/compras-estoque-briefing.md.
// Nomes em inglês no padrão do banco; comentários em português; dinheiro sempre em centavos inteiros (`*_cents`);
// dia sempre `AAAA-MM-DD` local (nunca `toISOString().slice(0, 10)`).
//
// ESTE ARQUIVO É O CONTRATO entre as telas e o banco: o Claude escreveu antes das telas. Se faltar campo, peça ao Claude
// (não mude o significado de um campo existente).

import type { FinancialPaymentMethod } from './financeiro';

// ============================================================================
// NOTAS DE COMPRA (NF-e recebidas pela empresa)
// ============================================================================

/** De onde a nota veio: buscada na Receita pela Focus (NF-e recebidas), arquivo XML enviado ou digitada à mão. */
export type PurchaseInvoiceSource = 'focus' | 'xml' | 'manual';

/**
 * Situação da nota no sistema:
 * - `pendente`: chegou e ainda não teve entrada;
 * - `lancada`: entrada feita (estoque, custo e contas a pagar gerados);
 * - `ignorada`: não é compra de mercadoria para estoque/pagar (ex.: remessa, devolução, nota de outra coisa), com motivo;
 * - `cancelada_emissor`: o fornecedor cancelou a nota na Receita (só aparece nas notas buscadas pela Focus).
 */
export type PurchaseInvoiceStatus = 'pendente' | 'lancada' | 'ignorada' | 'cancelada_emissor';

/** Manifestação do destinatário na Receita (só para notas da Focus). `nenhuma` = ainda não manifestada. */
export type RecipientManifestation = 'nenhuma' | 'ciencia' | 'confirmacao' | 'desconhecimento' | 'nao_realizada';

/** Nota de compra na lista (`purchase_invoices`). */
export interface PurchaseInvoice {
  id: string;
  source: PurchaseInvoiceSource;
  status: PurchaseInvoiceStatus;
  manifestation: RecipientManifestation;
  /** Chave de acesso de 44 dígitos (nula só na nota digitada sem chave). */
  access_key: string | null;
  number: string;
  series: string | null;
  /** Data e hora de emissão (ISO com fuso). */
  issued_at: string;
  supplier_id: string | null;
  /** Nome e CPF/CNPJ do emitente como vieram na nota (não mudam se o cadastro do fornecedor mudar). */
  supplier_name: string;
  supplier_document: string | null;
  total_cents: number;
  /**
   * A nota está completa (com os itens)? Nota da Focus sem manifestação traz só o resumo (emitente, valor, chave):
   * os itens só chegam depois da "ciência da operação", que o sistema faz ao abrir "Dar entrada".
   */
  has_items: boolean;
  items_count: number;
  /** Entrada: quando e quem (nulo se não lançada). */
  entered_at: string | null;
  entered_by_name: string | null;
  /** Motivo de `ignorada`, ou da manifestação de desconhecimento/operação não realizada. */
  status_reason: string | null;
  /** Quantas parcelas a pagar a entrada gerou e quantas ainda estão em aberto. */
  payables_count: number;
  payables_open_count: number;
  created_at: string;
}

/** O que fazer com um item da nota na entrada. */
export type PurchaseItemAction =
  /** Produto do catálogo que controla estoque: soma no estoque e atualiza o custo. */
  | 'estoque'
  /** Produto do catálogo sem controle de estoque: só atualiza o custo (ex.: material de consumo vendido avulso). */
  | 'sem_estoque'
  /** Não entra no catálogo (ex.: frete destacado como item, brinde, material de uso da loja). Só conta no valor da nota. */
  | 'ignorar';

/** Item da nota (`purchase_invoice_items`), como veio do fornecedor + o vínculo com o catálogo. */
export interface PurchaseInvoiceItem {
  id: string;
  invoice_id: string;
  /** Número do item na nota (1, 2, 3...). */
  line_number: number;
  /** Código do produto no fornecedor (`cProd`). */
  supplier_code: string;
  /** Código de barras (`cEAN`), nulo quando "SEM GTIN". */
  barcode: string | null;
  description: string;
  ncm: string | null;
  cfop: string | null;
  /** Unidade comercial do fornecedor (CX, UN, M, RL...). */
  unit: string;
  /** Quantidade na unidade do fornecedor (pode ter casas decimais). */
  quantity: number;
  unit_price_cents: number;
  /** Valor do item (quantidade x preço), antes de desconto e acréscimos. */
  gross_cents: number;
  discount_cents: number;
  /** Frete, seguro e outras despesas rateados pelo fornecedor neste item (`vFrete`, `vSeg`, `vOutro`). */
  freight_cents: number;
  insurance_cents: number;
  other_cents: number;
  /** Impostos que somam no custo de quem é do Simples: IPI e ICMS-ST do item. */
  ipi_cents: number;
  icms_st_cents: number;
  /**
   * Custo total do item = bruto − desconto + frete + seguro + outras + IPI + ICMS-ST.
   * É o que a BRV de fato pagou por esta linha (o Simples não aproveita crédito de ICMS).
   */
  total_cost_cents: number;
  // --- Vínculo (sugerido pelo sistema; na nota lançada, o que foi usado) ---
  catalog_item_id: string | null;
  catalog_item_code: string | null;
  catalog_item_name: string | null;
  catalog_item_unit: string | null;
  action: PurchaseItemAction;
  /** Quantas unidades do catálogo vêm em 1 unidade do fornecedor (ex.: caixa com 10 = 10; rolo de 15 m em "M" = 15). */
  conversion_factor: number;
  /** Como o vínculo foi achado: lembrado de outra nota do mesmo fornecedor, pelo código de barras, ou nenhum. */
  link_source: 'lembrado' | 'codigo_barras' | 'nenhum';
}

/** Duplicata (parcela) informada pelo fornecedor na nota (`cobr/dup`). Base das contas a pagar. */
export interface PurchaseInvoiceInstallment {
  /** Número da duplicata ("001", "1/3"...). */
  number: string;
  /** Vencimento `AAAA-MM-DD`. */
  due_date: string;
  amount_cents: number;
}

/** Nota completa, para a tela de entrada. */
export interface PurchaseInvoiceDetail extends PurchaseInvoice {
  model: '55' | '65' | null;
  supplier_trade_name: string | null;
  supplier_state_registration: string | null;
  supplier_phone: string | null;
  /** Endereço do emitente em uma linha. */
  supplier_address: string | null;
  /** Totais da nota (`ICMSTot`). */
  products_cents: number;
  freight_cents: number;
  insurance_cents: number;
  other_cents: number;
  discount_cents: number;
  ipi_cents: number;
  icms_st_cents: number;
  /** Informações complementares da nota (texto do fornecedor). */
  additional_info: string | null;
  items: PurchaseInvoiceItem[];
  installments: PurchaseInvoiceInstallment[];
  /** Data da entrada no estoque (`AAAA-MM-DD`), se lançada. */
  entry_date: string | null;
  /** Contas a pagar geradas (na nota lançada). */
  payables: Payable[];
}

export interface PurchaseInvoiceFilter {
  pagina?: number;
  busca?: string;
  /** `todas` inclui ignoradas e canceladas. */
  situacao?: 'pendentes' | 'lancadas' | 'ignoradas' | 'canceladas' | 'todas';
  /** Período pela data de emissão. */
  dataInicio?: string;
  dataFim?: string;
  fornecedorId?: string;
}

export interface PurchaseInvoiceListResult {
  itens: PurchaseInvoice[];
  total: number;
  total_cents: number;
}

/** Resultado de "Buscar notas novas" (Focus). */
export interface PurchaseSyncResult {
  novas: number;
  atualizadas: number;
  /** Data e hora da última busca bem-sucedida. */
  ultima_busca_em: string;
}

/** Item da nota na hora de dar entrada (o que o usuário decidiu para cada linha). */
export interface EnterPurchaseItemInput {
  item_id: string;
  action: PurchaseItemAction;
  /** Produto do catálogo (obrigatório se a ação não for `ignorar` e não houver `new_catalog_item`). */
  catalog_item_id: string | null;
  /** Cadastrar o produto agora, a partir do item da nota (nome, unidade, NCM e código de barras vêm sugeridos). */
  new_catalog_item?: {
    code: string;
    name: string;
    unit: string;
    ncm: string | null;
    barcode: string | null;
    sale_price_cents: number;
    controls_stock: boolean;
  } | null;
  conversion_factor: number;
  /** Atualizar o custo do produto com o custo desta nota (padrão: sim). */
  update_cost: boolean;
  /** Novo preço de venda, se o usuário quiser reajustar agora (nulo = não mexe). */
  new_sale_price_cents: number | null;
}

/** Parcela a pagar gerada pela entrada (vem das duplicatas e pode ser editada antes de lançar). */
export interface EnterPurchasePayableInput {
  due_date: string;
  amount_cents: number;
}

export interface EnterPurchaseInvoiceInput {
  invoice_id: string;
  /** Fornecedor do cadastro; nulo = cadastrar a partir dos dados da nota (CNPJ, nome, telefone). */
  supplier_id: string | null;
  /** Dia em que a mercadoria entrou na loja (`AAAA-MM-DD`, padrão hoje). */
  entry_date: string;
  items: EnterPurchaseItemInput[];
  /** Parcelas a pagar; vazio = compra já paga ou sem cobrança (pede confirmação na tela). */
  payables: EnterPurchasePayableInput[];
  /** Categoria das contas a pagar (padrão "Compra de materiais"). */
  category_id: string | null;
  /** Confirmar a operação na Receita junto (só nota da Focus; padrão: sim). */
  confirm_operation: boolean;
}

/** Nota digitada à mão (sem XML). */
export interface CreateManualPurchaseInput {
  supplier_id: string;
  number: string;
  series: string | null;
  /** Chave de 44 dígitos, opcional (se informada e a nota existir na Focus, a busca completa os itens). */
  access_key: string | null;
  issued_date: string;
  freight_cents: number;
  discount_cents: number;
  other_cents: number;
  items: {
    description: string;
    supplier_code: string | null;
    unit: string;
    quantity: number;
    unit_price_cents: number;
  }[];
}

/** Sugestão de produto do catálogo para um item da nota (busca pelo nome/código, para vincular). */
export interface CatalogLinkCandidate {
  catalog_item_id: string;
  code: string;
  name: string;
  unit: string;
  controls_stock: boolean;
  stock_quantity: number;
  /** Último custo conhecido (nulo para quem não tem nível financeiro completo). */
  cost_cents: number | null;
  sale_price_cents: number;
}

// ============================================================================
// ESTOQUE
// ============================================================================

/** Situação do saldo, calculada: `negativo` < 0, `zerado` = 0, `baixo` <= mínimo (com mínimo > 0), senão `ok`. */
export type StockLevelStatus = 'ok' | 'baixo' | 'zerado' | 'negativo';

/** Produto que controla estoque, com o saldo (`catalog_items` + custo). */
export interface StockItem {
  catalog_item_id: string;
  code: string;
  name: string;
  unit: string;
  category: string | null;
  manufacturer: string | null;
  stock_quantity: number;
  min_stock_quantity: number;
  status: StockLevelStatus;
  /** Custo médio ponderado por unidade (nulo sem nível completo). */
  average_cost_cents: number | null;
  /** Custo da última compra por unidade (nulo sem nível completo ou sem compra). */
  last_cost_cents: number | null;
  /** Saldo x custo médio (nulo sem nível completo; zero se o saldo for negativo). */
  stock_value_cents: number | null;
  sale_price_cents: number;
  last_entry_date: string | null;
  last_exit_date: string | null;
}

export interface StockFilter {
  pagina?: number;
  busca?: string;
  situacao?: 'todos' | 'abaixo_minimo' | 'zerados' | 'negativos';
  categoria?: string;
}

export interface StockListResult {
  itens: StockItem[];
  total: number;
  /** Valor do estoque inteiro do filtro (nulo sem nível completo). */
  total_value_cents: number | null;
}

/** Tipo da movimentação de estoque. */
export type StockMovementKind =
  /** Entrada pela nota de compra. */
  | 'entrada_nota'
  /** Entrada da nota desfeita (devolve o que entrou). */
  | 'estorno_nota'
  /** Saída pela venda concluída. */
  | 'saida_venda'
  /** Venda cancelada: a quantidade volta. */
  | 'estorno_venda'
  /** Ajuste avulso (perda, quebra, achado, correção), com motivo. */
  | 'ajuste'
  /** Contagem (inventário): o saldo passa a ser o contado. */
  | 'contagem';

/** Movimentação de estoque (`stock_movements`; imutável, como o extrato financeiro). */
export interface StockMovement {
  id: string;
  catalog_item_id: string;
  item_code: string;
  item_name: string;
  item_unit: string;
  kind: StockMovementKind;
  /** Quantidade com sinal: positiva entra, negativa sai. */
  quantity: number;
  /** Saldo do produto logo depois desta movimentação. */
  balance_after: number;
  /** Custo por unidade nesta movimentação (entrada de nota); nulo sem nível completo. */
  unit_cost_cents: number | null;
  occurred_at: string;
  /** Texto da origem: "NF 12345 · Frigelar", "VND-30012", "Contagem de 31/12/2026"... */
  reference_label: string | null;
  purchase_invoice_id: string | null;
  sale_id: string | null;
  reason: string | null;
  created_by_name: string;
}

export interface StockMovementFilter {
  pagina?: number;
  busca?: string;
  catalogItemId?: string;
  tipo?: 'todos' | StockMovementKind;
  dataInicio?: string;
  dataFim?: string;
}

export interface StockMovementListResult {
  itens: StockMovement[];
  total: number;
}

/** Ajuste avulso de um produto. Informe a quantidade nova OU a diferença. */
export interface StockAdjustmentInput {
  catalog_item_id: string;
  /** Diferença com sinal (+ entra, − sai). */
  quantity_delta: number;
  reason: string;
}

/** Linha da contagem (inventário): produto e quantidade contada. */
export interface StockCountLineInput {
  catalog_item_id: string;
  counted_quantity: number;
}

export interface ApplyStockCountInput {
  /** Texto que vai em cada movimentação (padrão "Contagem de DD/MM/AAAA"). */
  reason: string;
  lines: StockCountLineInput[];
}

/** Produto para a tela de contagem (inclui os que ainda não controlam estoque, para passar a controlar). */
export interface StockCountCandidate {
  catalog_item_id: string;
  code: string;
  name: string;
  unit: string;
  category: string | null;
  controls_stock: boolean;
  stock_quantity: number;
}

// ============================================================================
// CONTAS A PAGAR
// ============================================================================

/** Situação gravada da conta. A tela mostra também "Vencida"/"Vence hoje" pela data (situacaoContaPagar). */
export type PayableStatus = 'aberta' | 'paga' | 'cancelada';

/** Conta a pagar (`payables`): uma parcela. */
export interface Payable {
  id: string;
  status: PayableStatus;
  supplier_id: string | null;
  supplier_name: string | null;
  description: string;
  /** Documento de origem: "NF 12345", "Boleto", "Contrato"... */
  document_ref: string | null;
  purchase_invoice_id: string | null;
  category_id: string | null;
  category_name: string | null;
  /** Vencimento `AAAA-MM-DD`. */
  due_date: string;
  amount_cents: number;
  /** Parcela "2/3" (nulo se for única). */
  installment_label: string | null;
  /** Contas criadas juntas por "Repetir todo mês" compartilham este id. */
  recurrence_group_id: string | null;
  notes: string | null;
  // --- Pagamento (preenchido quando paga) ---
  paid_date: string | null;
  paid_amount_cents: number | null;
  interest_cents: number;
  discount_cents: number;
  payment_account_id: string | null;
  payment_account_name: string | null;
  payment_method: FinancialPaymentMethod | null;
  /** Movimento de saída no extrato (estornar o pagamento estorna este movimento). */
  movement_id: string | null;
  cancel_reason: string | null;
  created_by_name: string;
  created_at: string;
}

export interface PayableFilter {
  pagina?: number;
  busca?: string;
  /** `abertas` = todas em aberto; `vencidas` = abertas com vencimento antes de hoje; `proximos_7` = abertas que vencem de hoje a 7 dias. */
  situacao?: 'abertas' | 'vencidas' | 'proximos_7' | 'pagas' | 'canceladas' | 'todas';
  /** Período pela data de vencimento (nas pagas, pela data do pagamento). */
  dataInicio?: string;
  dataFim?: string;
  fornecedorId?: string;
  categoriaId?: string;
}

export interface PayableListResult {
  itens: Payable[];
  total: number;
  /** Soma do valor das contas do filtro (nas pagas, o valor pago). */
  total_cents: number;
}

/** Nova conta a pagar (uma ou várias parcelas, ou repetida todo mês). */
export interface CreatePayableInput {
  supplier_id: string | null;
  description: string;
  document_ref: string | null;
  category_id: string;
  /** Valor de cada conta (parcelas: o valor TOTAL é dividido; repetição: cada mês tem este valor). */
  amount_cents: number;
  first_due_date: string;
  /** Dividir em N parcelas mensais (1 = única). Não combina com `repeat_months`. */
  installments: number;
  /** Repetir o mesmo valor por N meses (1 = não repete), ex.: aluguel. Não combina com `installments`. */
  repeat_months: number;
  notes: string | null;
}

export interface UpdatePayableInput {
  id: string;
  description: string;
  document_ref: string | null;
  category_id: string;
  supplier_id: string | null;
  due_date: string;
  amount_cents: number;
  notes: string | null;
}

export interface PayPayableInput {
  id: string;
  paid_date: string;
  account_id: string;
  method: FinancialPaymentMethod;
  /** Juros/multa somados e desconto abatido: valor pago = valor + juros − desconto. */
  interest_cents: number;
  discount_cents: number;
}

/** Resumo para a Visão geral do Financeiro (só nível completo). */
export interface PayablesSummary {
  overdue_count: number;
  overdue_cents: number;
  due_today_count: number;
  due_today_cents: number;
  next_7_days_count: number;
  next_7_days_cents: number;
}

// ============================================================================
// RELATÓRIO "DESPESAS DO MÊS" (função relatorio_despesas; só nível financeiro completo)
// ============================================================================

/** Uma categoria de despesa no mês. */
export interface ExpenseReportCategory {
  category_id: string;
  category_name: string;
  /** Pago no mês (saídas do extrato, sem estornos). */
  pago_cents: number;
  /** % do total pago no mês. */
  percentual: number;
  mes_anterior_cents: number;
  /** Mesmo mês do ano anterior. */
  ano_anterior_cents: number;
  /** Contas em aberto que vencem no mês. */
  a_pagar_count: number;
  a_pagar_cents: number;
}

/** Uma saída do mês (pagamento de conta, despesa avulsa, tarifa de cartão). */
export interface ExpenseReportItem {
  movement_id: string;
  occurred_date: string;
  category_id: string;
  category_name: string;
  supplier_name: string | null;
  description: string;
  account_name: string;
  method: FinancialPaymentMethod;
  origin_type: string;
  amount_cents: number;
}

export interface ExpenseReport {
  /** `AAAA-MM` */
  mes: string;
  data_inicio: string;
  data_fim: string;
  total_pago_cents: number;
  total_mes_anterior_cents: number;
  total_ano_anterior_cents: number;
  a_pagar_count: number;
  a_pagar_cents: number;
  /** Das contas a pagar do mês, quantas já venceram. */
  a_pagar_vencidas_count: number;
  categorias: ExpenseReportCategory[];
  itens: ExpenseReportItem[];
  /** Contas em aberto que vencem no mês. */
  a_pagar: Payable[];
}
