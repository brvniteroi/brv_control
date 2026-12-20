// Financeiro > Notas fiscais: as notas do mês e o pacote de XMLs para o contador.
// A lista vem direto das tabelas (a RLS já deixa ler); os XMLs ficam na Focus e só a Edge Function `notas-fiscais`
// (ação `pacote_contador`, só financeiro completo) consegue baixá-los. O ZIP é montado aqui, no navegador: nada é gravado.
import { supabase } from './supabase';
import type { PurchaseInvoiceSource, PurchaseInvoiceStatus } from '../types/compras';

export type ModeloNota = 'nfce' | 'nfe' | 'nfse';

export interface NotaDoMes {
  id: string;
  model: ModeloNota;
  status: 'emitida' | 'cancelada';
  number: string | null;
  series: string | null;
  access_key: string | null;
  verification_code: string | null;
  environment: 'homologacao' | 'producao' | null;
  provider: string | null;
  amount_cents: number;
  issued_at: string | null;
  cancelled_at: string | null;
  cancel_reason: string | null;
  sale_id: string;
  sale_number: string;
  customer_name: string;
  customer_document: string | null;
}

export interface CompraDoMes {
  id: string;
  source: PurchaseInvoiceSource;
  status: PurchaseInvoiceStatus;
  access_key: string | null;
  model: string | null;
  number: string;
  series: string | null;
  issued_at: string;
  supplier_name: string;
  supplier_document: string | null;
  total_cents: number;
}

export type TipoArquivo = 'nota' | 'cancelamento' | 'compra';

export interface PacoteXml {
  arquivos: { id: string; tipo: TipoArquivo; conteudo: string }[];
  faltas: { id: string; tipo: TipoArquivo; motivo: string }[];
}

/** Início e fim do mês no horário de Brasília. */
function limitesDoMes(mes: string): { de: string; ate: string } {
  const [a, m] = mes.split('-').map(Number);
  const proximo = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
  return { de: `${mes}-01T00:00:00-03:00`, ate: `${proximo}-01T00:00:00-03:00` };
}

/** Notas de venda emitidas ou canceladas no mês (a cancelada no mês entra mesmo se foi emitida antes). */
export async function listarNotasDoMes(mes: string): Promise<NotaDoMes[]> {
  const { de, ate } = limitesDoMes(mes);
  const colunas =
    'id, model, number, series, access_key, verification_code, environment, provider, amount_cents, issued_at, cancelled_at, cancel_reason, sale_id, sales(number, customer_name, customer_document, invoice_document)';
  const doMes = `and(issued_at.gte."${de}",issued_at.lt."${ate}"),and(cancelled_at.gte."${de}",cancelled_at.lt."${ate}")`;
  const [atuais, guardadas] = await Promise.all([
    supabase.from('sale_documents').select(`${colunas}, status`).in('status', ['emitida', 'cancelada']).or(doMes),
    // Notas canceladas que a venda substituiu por outra (migration 20261220130000)
    supabase.from('sale_documents_canceladas').select(colunas).or(doMes),
  ]);
  if (atuais.error) throw new Error('Não foi possível carregar as notas: ' + atuais.error.message);
  // Antes de a migration ser aplicada a tabela não existe: segue só com as atuais
  if (guardadas.error && !/sale_documents_canceladas/.test(guardadas.error.message)) {
    throw new Error('Não foi possível carregar as notas canceladas: ' + guardadas.error.message);
  }
  type Linha = Omit<NotaDoMes, 'sale_number' | 'customer_name' | 'customer_document' | 'status'> & {
    status?: NotaDoMes['status'];
    sales: { number: string; customer_name: string; customer_document: string | null; invoice_document: string | null } | null;
  };
  const linhas = [...((atuais.data ?? []) as unknown as Linha[]), ...((guardadas.error ? [] : guardadas.data ?? []) as unknown as Linha[])];
  return linhas
    .map(({ sales, ...n }) => ({
      ...n,
      status: n.status ?? 'cancelada',
      amount_cents: Number(n.amount_cents ?? 0),
      sale_number: sales?.number ?? '',
      customer_name: sales?.customer_name ?? '',
      customer_document: sales?.invoice_document || sales?.customer_document || null,
    }))
    .sort((a, b) => (a.issued_at ?? '').localeCompare(b.issued_at ?? ''));
}

/** Notas de compra emitidas no mês (todas as situações). */
export async function listarComprasDoMes(mes: string): Promise<CompraDoMes[]> {
  const { de, ate } = limitesDoMes(mes);
  const { data, error } = await supabase
    .from('purchase_invoices')
    .select('id, source, status, access_key, model, number, series, issued_at, supplier_name, supplier_document, total_cents')
    .gte('issued_at', de)
    .lt('issued_at', ate)
    .order('issued_at', { ascending: true });
  if (error) throw new Error('Não foi possível carregar as notas de compra: ' + error.message);
  return ((data ?? []) as CompraDoMes[]).map((c) => ({ ...c, total_cents: Number(c.total_cents ?? 0) }));
}

/** Baixa da Focus o texto de cada XML do mês (pela Edge Function). */
export async function baixarXmlsDoMes(mes: string, incluirTeste: boolean, incluirCompras: boolean): Promise<PacoteXml> {
  const { data, error } = await supabase.functions.invoke('notas-fiscais', {
    body: { acao: 'pacote_contador', mes, incluir_teste: incluirTeste, incluir_compras: incluirCompras },
  });
  if (error) {
    const resposta = (error as { context?: Response }).context;
    const detalhe = resposta ? await resposta.json().catch(() => null) : null;
    if (resposta?.status === 404) throw new Error('A função notas-fiscais não está publicada no Supabase.');
    if (detalhe?.erro === 'Ação desconhecida.') {
      throw new Error('A função notas-fiscais publicada no Supabase está desatualizada. Publique a versão nova.');
    }
    throw new Error(detalhe?.erro ?? 'Não foi possível baixar os XMLs agora. Tente de novo.');
  }
  const pacote = data as PacoteXml & { erro?: string };
  if (pacote?.erro) throw new Error(pacote.erro);
  if (!Array.isArray(pacote?.arquivos)) {
    throw new Error('A função notas-fiscais publicada no Supabase está desatualizada. Publique a versão nova.');
  }
  return pacote;
}
