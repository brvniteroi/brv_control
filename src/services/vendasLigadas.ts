// Orçamentos, vendas e notas do Control ligados a um cliente ou a uma OS (2026-12-24).
// Só leitura, direto das tabelas: a RLS de quotes, sales e sale_documents já libera só quem vende (pode_vender()).
// Quem não vende recebe listas vazias (a tela nem mostra os blocos para ele).
import { supabase } from './supabase';
import type { QuoteBaseStatus, SaleDocumentModel, SaleDocumentStatus } from '../types/vendas';

export interface NotaLigada {
  id: string;
  model: SaleDocumentModel;
  status: SaleDocumentStatus;
  number: string | null;
  series: string | null;
  pdf_url: string | null;
  environment: 'homologacao' | 'producao' | null;
  amount_cents: number;
  issued_at: string | null;
}

export interface VendaLigada {
  id: string;
  number: string;
  status: 'ativa' | 'cancelada';
  total_cents: number;
  paid_cents: number;
  created_at: string;
  seller_name: string | null;
  service_order_id: string | null;
  service_order_number: number | null;
  quote_id: string | null;
  quote_number: string | null;
  notas: NotaLigada[];
}

export interface OrcamentoLigado {
  id: string;
  number: string;
  status: QuoteBaseStatus;
  total_cents: number;
  created_at: string;
  valid_until: string;
  seller_name: string | null;
  converted_sale_id: string | null;
  converted_sale_number: string | null;
  converted_service_order_id: string | null;
  service_order_number: number | null;
}

const LIMITE = 200;

const COLUNAS_VENDA =
  'id, number, status, total_cents, paid_cents, created_at, seller_name, service_order_id, quote_id, ' +
  'sale_documents(id, model, status, number, series, pdf_url, environment, amount_cents, issued_at)';

const COLUNAS_ORCAMENTO =
  'id, number, status, total_cents, created_at, valid_until, seller_name, converted_sale_id, converted_sale_number, converted_service_order_id';

function semRepetir(ids: (string | null | undefined)[]): string[] {
  return [...new Set(ids.filter((x): x is string => !!x))];
}

/** Número de cada OS (o embed por FK seria ambíguo entre as tabelas de vendas e orçamentos). */
async function numerosDasOS(ids: string[]): Promise<Map<string, number>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await supabase.from('service_orders').select('id, number').in('id', ids);
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map((o) => [o.id as string, Number(o.number)]));
}

async function numerosDosOrcamentos(ids: string[]): Promise<Map<string, string>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await supabase.from('quotes').select('id, number').in('id', ids);
  if (error) throw new Error(error.message);
  return new Map((data ?? []).map((q) => [q.id as string, q.number as string]));
}

type VendaDoBanco = Omit<VendaLigada, 'service_order_number' | 'quote_number' | 'notas'> & {
  sale_documents: NotaLigada[] | null;
};

async function completarVendas(linhas: VendaDoBanco[]): Promise<VendaLigada[]> {
  const [os, orcamentos] = await Promise.all([
    numerosDasOS(semRepetir(linhas.map((v) => v.service_order_id))),
    numerosDosOrcamentos(semRepetir(linhas.map((v) => v.quote_id))),
  ]);
  return linhas.map(({ sale_documents, ...v }) => ({
    ...v,
    total_cents: Number(v.total_cents),
    paid_cents: Number(v.paid_cents),
    service_order_number: v.service_order_id ? (os.get(v.service_order_id) ?? null) : null,
    quote_number: v.quote_id ? (orcamentos.get(v.quote_id) ?? null) : null,
    // Produtos antes de serviços; a linha "pendente" sem número também aparece (mostra que a nota falta)
    notas: (sale_documents ?? [])
      .map((n) => ({ ...n, amount_cents: Number(n.amount_cents) }))
      .sort((a, b) => (a.model === 'nfse' ? 1 : 0) - (b.model === 'nfse' ? 1 : 0)),
  }));
}

async function completarOrcamentos(linhas: Omit<OrcamentoLigado, 'service_order_number'>[]): Promise<OrcamentoLigado[]> {
  const os = await numerosDasOS(semRepetir(linhas.map((q) => q.converted_service_order_id)));
  return linhas.map((q) => ({
    ...q,
    total_cents: Number(q.total_cents),
    service_order_number: q.converted_service_order_id ? (os.get(q.converted_service_order_id) ?? null) : null,
  }));
}

/** Vendas do Control de um cliente, mais recentes primeiro. */
export async function vendasDoCliente(clienteId: string): Promise<VendaLigada[]> {
  const { data, error } = await supabase
    .from('sales')
    .select(COLUNAS_VENDA)
    .eq('customer_id', clienteId)
    .order('created_at', { ascending: false })
    .limit(LIMITE);
  if (error) throw new Error(error.message);
  return completarVendas((data ?? []) as unknown as VendaDoBanco[]);
}

/** Orçamentos do Control de um cliente, mais recentes primeiro. */
export async function orcamentosDoCliente(clienteId: string): Promise<OrcamentoLigado[]> {
  const { data, error } = await supabase
    .from('quotes')
    .select(COLUNAS_ORCAMENTO)
    .eq('customer_id', clienteId)
    .order('created_at', { ascending: false })
    .limit(LIMITE);
  if (error) throw new Error(error.message);
  return completarOrcamentos((data ?? []) as unknown as Omit<OrcamentoLigado, 'service_order_number'>[]);
}

/**
 * O que está ligado a uma OS: as vendas que apontam para ela e os orçamentos que a geraram
 * ou que viraram uma dessas vendas (o pagamento pode ter vindo antes da OS).
 */
export async function ligacoesComerciaisDaOS(ordemId: string): Promise<{ orcamentos: OrcamentoLigado[]; vendas: VendaLigada[] }> {
  const { data: dv, error: ev } = await supabase
    .from('sales')
    .select(COLUNAS_VENDA)
    .eq('service_order_id', ordemId)
    .order('created_at', { ascending: false });
  if (ev) throw new Error(ev.message);
  const vendas = await completarVendas((dv ?? []) as unknown as VendaDoBanco[]);

  const idsOrcamentos = semRepetir(vendas.map((v) => v.quote_id));
  const filtro = [`converted_service_order_id.eq.${ordemId}`, ...(idsOrcamentos.length ? [`id.in.(${idsOrcamentos.join(',')})`] : [])];
  const { data: dq, error: eq } = await supabase
    .from('quotes')
    .select(COLUNAS_ORCAMENTO)
    .or(filtro.join(','))
    .order('created_at', { ascending: false });
  if (eq) throw new Error(eq.message);
  const orcamentos = await completarOrcamentos((dq ?? []) as unknown as Omit<OrcamentoLigado, 'service_order_number'>[]);

  return { orcamentos, vendas };
}
