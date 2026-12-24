import { supabase } from './supabase';
import { semAcento, termoSeguro } from './clientes';
import type {
  Attachment,
  CustomerAddress,
  Employee,
  ServiceOrder,
  ServiceOrderPriority,
  ServiceOrderStatus,
  ServiceType,
  Tag,
  Task,
  TaskStatus,
} from '../types/fsm';
import { ordenarEtiquetas } from './etiquetas';

export const ORDENS_POR_PAGINA = 50;

/** Situação da lista: um status ou um dos grupos do Dashboard (abertas = agendada + em andamento). */
export type FiltroSituacao = ServiceOrderStatus | '' | 'abertas' | 'atrasadas';

// O filtro "Urgentes / alta" saiu junto com a prioridade da OS (2026-11-16)
export const FILTROS_SITUACAO_EXTRAS: { valor: FiltroSituacao; rotulo: string }[] = [
  { valor: 'abertas', rotulo: 'Em aberto (agendadas e em andamento)' },
  { valor: 'atrasadas', rotulo: 'Atrasadas (prazo vencido)' },
];

export interface FiltrosOrdens {
  termo: string;
  status: FiltroSituacao;
  tipoId: string;
  /** Só OS com esta etiqueta (vazio = todas). */
  etiquetaId?: string;
}

export interface AtividadeResumo {
  id: string;
  status: TaskStatus;
  scheduled_start: string | null;
  finished_at: string | null;
  /** Relato do técnico, mostrado ao passar o mouse na lista de OS */
  technician_notes: string | null;
  employee: { id: string; name: string } | null;
}

const CAMPOS_ATIVIDADE_RESUMO = 'tasks(id, status, scheduled_start, finished_at, technician_notes, employee:employees(id, name))';
const CAMPOS_ETIQUETAS = 'etiquetas:tags(id, name, color)';
/** Estrelas dadas pelo cliente (as do Field podem ser várias por OS, uma por atividade). */
const CAMPOS_AVALIACAO = 'avaliacoes:ratings(stars)';

export interface OrdemResumo extends ServiceOrder {
  customer: { id: string; name: string } | null;
  service_type: { id: string; name: string } | null;
  tasks: AtividadeResumo[];
  etiquetas: Tag[];
  avaliacoes: { stars: number }[];
}

/** Etiquetas em ordem alfabética e sem o embed usado só para filtrar. */
function normalizarResumo(dados: unknown[] | null): OrdemResumo[] {
  return ((dados ?? []) as (OrdemResumo & { filtro?: unknown })[]).map(({ filtro: _filtro, ...o }) => ({
    ...o,
    etiquetas: ordenarEtiquetas(o.etiquetas),
    avaliacoes: o.avaliacoes ?? [],
  }));
}

export interface AtividadeDetalhe extends Task {
  employee: { id: string; name: string } | null;
}

export interface OrdemDetalhe extends ServiceOrder {
  customer: { id: string; name: string; phone: string | null } | null;
  service_type: { id: string; name: string } | null;
  tasks: AtividadeDetalhe[];
  attachments: Attachment[];
  etiquetas: Tag[];
  /** Login que criou a OS no BRV Control. */
  criador: { full_name: string | null } | null;
}

export interface PaginaOrdens {
  itens: OrdemResumo[];
  total: number;
}

export async function listarOrdens(f: FiltrosOrdens, pagina: number): Promise<PaginaOrdens> {
  // Com filtro de etiqueta, o !inner deixa só as OS que a têm (as exibidas vêm do outro embed, completas)
  const filtroEtiqueta = f.etiquetaId ? ', filtro:service_order_tags!inner(tag_id)' : '';
  let query = supabase
    .from('service_orders')
    .select(
      `*, customer:customers(id, name), service_type:service_types(id, name), ${CAMPOS_ATIVIDADE_RESUMO}, ${CAMPOS_ETIQUETAS}, ${CAMPOS_AVALIACAO}${filtroEtiqueta}`,
      { count: 'exact' },
    )
    .order('number', { ascending: false })
    .range(pagina * ORDENS_POR_PAGINA, (pagina + 1) * ORDENS_POR_PAGINA - 1);

  // Mesmas regras dos cards do Dashboard (services/dashboard.ts)
  const abertas: ServiceOrderStatus[] = ['agendada', 'em_andamento', 'impedida'];
  if (f.status === 'abertas') query = query.in('status', abertas);
  else if (f.status === 'atrasadas') {
    const d = new Date();
    const hoje = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    query = query.in('status', abertas).lt('due_date', hoje);
  } else if (f.status) query = query.eq('status', f.status);
  if (f.tipoId) query = query.eq('service_type_id', f.tipoId);
  if (f.etiquetaId) query = query.eq('filtro.tag_id', f.etiquetaId);

  const termo = termoSeguro(f.termo);
  if (termo) {
    // Só número da OS e nome do cliente (decisão do usuário: nada de descrição/observações)
    const condicoes: string[] = [];
    if (/^\d{1,15}$/.test(termo)) condicoes.push(`number.eq.${termo}`);
    // O nome do cliente está em outra tabela: acha os clientes primeiro e filtra por id.
    // `busca` inclui o e-mail; aqui vale só nome/fantasia ("lobo" não pode achar "@globo.com").
    const alvo = semAcento(termo);
    const { data: clientes, error: erroClientes } = await supabase
      .from('customers')
      .select('id, name, trade_name')
      .ilike('busca', `%${alvo}%`)
      .limit(300);
    if (erroClientes) throw erroClientes;
    const ids = (clientes ?? [])
      .filter((c) => semAcento(`${c.name ?? ''} ${c.trade_name ?? ''}`).includes(alvo))
      .slice(0, 100)
      .map((c) => c.id);
    if (ids.length > 0) condicoes.push(`customer_id.in.(${ids.join(',')})`);
    if (condicoes.length === 0) return { itens: [], total: 0 };
    query = query.or(condicoes.join(','));
  }

  const { data, error, count } = await query;
  if (error) throw error;
  return { itens: normalizarResumo(data), total: count ?? 0 };
}

export async function buscarOrdem(id: string): Promise<OrdemDetalhe | null> {
  const { data, error } = await supabase
    .from('service_orders')
    .select(
      `*, customer:customers(id, name, phone), service_type:service_types(id, name), tasks(*, employee:employees(id, name)), attachments(*), criador:profiles!created_by(full_name), ${CAMPOS_ETIQUETAS}`,
    )
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  const ordem = data as unknown as OrdemDetalhe;
  ordem.tasks = [...ordem.tasks].sort((a, b) => (a.scheduled_start ?? a.created_at).localeCompare(b.scheduled_start ?? b.created_at));
  ordem.attachments = [...ordem.attachments].sort((a, b) => a.created_at.localeCompare(b.created_at));
  ordem.etiquetas = ordenarEtiquetas(ordem.etiquetas);
  return ordem;
}

export async function listarTipos(): Promise<ServiceType[]> {
  const { data, error } = await supabase.from('service_types').select('*').order('name');
  if (error) throw error;
  return (data ?? []) as ServiceType[];
}

/** Todos os colaboradores (para nomes em atividades antigas); a escolha de técnico filtra por `role`. */
export async function listarTecnicos(): Promise<Pick<Employee, 'id' | 'name' | 'active' | 'role'>[]> {
  const { data, error } = await supabase.from('employees').select('id, name, active, role').order('name');
  if (error) throw error;
  return data ?? [];
}

export async function listarEnderecosDoCliente(customerId: string): Promise<CustomerAddress[]> {
  const { data, error } = await supabase
    .from('customer_addresses')
    .select('*')
    .eq('customer_id', customerId)
    .order('is_primary', { ascending: false })
    .order('created_at', { ascending: true });
  if (error) throw error;
  return (data ?? []) as CustomerAddress[];
}

export interface SalvarOrdemInput {
  id?: string;
  customer_id: string;
  address_id: string | null;
  service_type_id: string;
  status: ServiceOrderStatus;
  priority: ServiceOrderPriority;
  description: string;
  internal_notes: string;
  due_date: string;
  cancel_reason: string;
  /** Valores atuais, para só carimbar a data quando o status muda de fato */
  completed_at?: string | null;
  cancelled_at?: string | null;
}

function traduzirErro(mensagem: string): string {
  if (mensagem.includes('tasks_scheduled_needs_slot')) return 'A atividade precisa de técnico e data/hora de início.';
  if (mensagem.includes('tasks_schedule_valid')) return 'O horário de término deve ser depois do início.';
  if (mensagem.includes('tasks_execution_valid')) return 'O término real precisa de início e deve ser depois dele.';
  if (mensagem.includes('service_orders_address_fk')) return 'O endereço escolhido não pertence a este cliente.';
  if (mensagem.includes('service_orders_number_key')) return 'Já existe uma OS com este número.';
  return mensagem;
}

/** Cria ou atualiza a OS e devolve o id. */
export async function salvarOrdem(d: SalvarOrdemInput): Promise<string> {
  const agora = new Date().toISOString();
  const campos = {
    customer_id: d.customer_id,
    address_id: d.address_id,
    service_type_id: d.service_type_id,
    status: d.status,
    priority: d.priority,
    description: d.description.trim() || null,
    internal_notes: d.internal_notes.trim() || null,
    due_date: d.due_date || null,
    completed_at: d.status === 'concluida' ? (d.completed_at ?? agora) : null,
    cancelled_at: d.status === 'cancelada' ? (d.cancelled_at ?? agora) : null,
    cancel_reason: d.status === 'cancelada' ? d.cancel_reason.trim() || null : null,
  };

  if (d.id) {
    const { error } = await supabase.from('service_orders').update(campos).eq('id', d.id);
    if (error) throw new Error(traduzirErro(error.message));
    if (d.status === 'concluida') await concluirAtividadesAbertas(d.id);
    return d.id;
  }
  const { data, error } = await supabase.from('service_orders').insert(campos).select('id').single();
  if (error) throw new Error(traduzirErro(error.message));
  return data.id as string;
}

/**
 * Por que o cliente desta OS não pode ser trocado (null = pode). Só OS agendada, com a atividade ainda não iniciada
 * e sem nada de outro módulo ligado ao cliente atual (oficina, placas, PMOC, orçamento, venda, equipamentos).
 */
export async function motivoClienteTravado(o: OrdemDetalhe): Promise<string | null> {
  if (o.status !== 'agendada') return 'Só dá para trocar o cliente de OS agendada.';
  const iniciada = o.tasks.some((t) => (t.status !== 'agendada' && t.status !== 'cancelada') || t.started_at);
  if (iniciada) return 'A atividade desta OS já foi iniciada.';
  const contar = async (tabela: string, coluna: string, extra?: [string, string]) => {
    let q = supabase.from(tabela).select(coluna, { count: 'exact', head: true }).eq(coluna, o.id);
    if (extra) q = q.eq(extra[0], extra[1]);
    const { count, error } = await q;
    if (error) return 0; // sem permissão de leitura na tabela: não trava
    return count ?? 0;
  };
  const [equipamentos, oficina, placas, pmoc, orcamentos, vendas] = await Promise.all([
    contar('service_order_equipments', 'service_order_id'),
    contar('workshop_orders', 'service_order_id'),
    contar('board_orders', 'service_order_id'),
    contar('pmoc_executions', 'service_order_id'),
    contar('quotes', 'converted_service_order_id'),
    contar('sales', 'service_order_id', ['status', 'ativa']),
  ]);
  const ligados = [
    equipamentos && 'equipamentos do cliente',
    oficina && 'item na Oficina',
    placas && 'placa eletrônica',
    pmoc && 'PMOC',
    orcamentos && 'orçamento',
    vendas && 'venda',
  ].filter(Boolean);
  return ligados.length ? `A OS está ligada a: ${ligados.join(', ')}. Para outro cliente, crie uma OS nova.` : null;
}

/** Só a solicitação do cliente e as observações internas (nova atividade em OS que já existe). */
export async function atualizarTextosOrdem(id: string, description: string, internalNotes: string): Promise<void> {
  const { error } = await supabase
    .from('service_orders')
    .update({ description: description.trim() || null, internal_notes: internalNotes.trim() || null })
    .eq('id', id);
  if (error) throw new Error(traduzirErro(error.message));
}

export interface SalvarAtividadeInput {
  id?: string;
  service_order_id: string;
  employee_id: string | null;
  title: string;
  description: string;
  status: TaskStatus;
  scheduled_start: string | null;
  scheduled_end: string | null;
  /** Duração prevista; `undefined` = não mexe */
  estimated_minutes?: number | null;
  technician_notes: string;
  /** Motivo (obrigatório com status impedida) */
  impediment_reason?: string;
  /** Início/término reais (digitados no painel); `undefined` = não mexe. Concluída sem eles: carimba. */
  started_at?: string | null;
  finished_at?: string | null;
}

/**
 * Check-in/check-out de uma atividade concluída pelo escritório: mantém o que o técnico registrou;
 * sem registro, usa o início agendado (se já passou) e a hora atual.
 */
function carimbosConclusao(
  t: { scheduled_start: string | null; started_at?: string | null; finished_at?: string | null },
  agora: string,
): { started_at: string; finished_at: string } {
  const fim = t.finished_at ?? agora;
  const inicio = t.started_at ?? (t.scheduled_start && Date.parse(t.scheduled_start) <= Date.parse(fim) ? t.scheduled_start : fim);
  return { started_at: inicio, finished_at: fim };
}

/** OS concluída: as atividades ainda abertas são concluídas junto (senão continuam "em execução" na linha do tempo). */
async function concluirAtividadesAbertas(ordemId: string): Promise<void> {
  const { data, error } = await supabase
    .from('tasks')
    .select('id, scheduled_start, started_at, finished_at')
    .eq('service_order_id', ordemId)
    .not('status', 'in', '(concluida,cancelada,impedida)');
  if (error) throw new Error(traduzirErro(error.message));
  const agora = new Date().toISOString();
  for (const t of data ?? []) {
    const { error: erro } = await supabase
      .from('tasks')
      .update({ status: 'concluida', ...carimbosConclusao(t, agora) })
      .eq('id', t.id);
    if (erro) throw new Error(`OS salva, mas não foi possível concluir uma atividade: ${traduzirErro(erro.message)}`);
  }
}

export async function salvarAtividade(d: SalvarAtividadeInput): Promise<void> {
  const campos = {
    service_order_id: d.service_order_id,
    employee_id: d.employee_id,
    title: d.title.trim(),
    description: d.description.trim() || null,
    status: d.status,
    scheduled_start: d.scheduled_start,
    scheduled_end: d.scheduled_end,
    technician_notes: d.technician_notes.trim() || null,
    ...(d.status === 'impedida' && { impediment_reason: d.impediment_reason?.trim() || null }),
    ...(d.estimated_minutes !== undefined && { estimated_minutes: d.estimated_minutes }),
    ...(d.started_at !== undefined && { started_at: d.started_at }),
    ...(d.finished_at !== undefined && { finished_at: d.finished_at }),
    // Concluída sem início/término informados: completa com o agendado e a hora atual
    ...(d.status === 'concluida' && carimbosConclusao(d, new Date().toISOString())),
  };
  const { error } = d.id
    ? await supabase.from('tasks').update(campos).eq('id', d.id)
    : await supabase.from('tasks').insert(campos);
  if (error) throw new Error(traduzirErro(error.message));
}

export async function removerAtividade(id: string): Promise<void> {
  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) throw new Error(traduzirErro(error.message));
}

/** Endereço de uma OS do cliente, para identificar a qual deles o atendimento se refere. */
export interface EnderecoDaOrdem {
  /** Apelido do endereço (vazio se não tiver; "Principal" não conta como apelido). */
  apelido: string;
  /** Rua, número e bairro. */
  descricao: string;
}

export interface OrdemDoCliente extends OrdemResumo {
  endereco: EnderecoDaOrdem | null;
}

export interface OrdensDoCliente {
  ordens: OrdemDoCliente[];
  /** Mais de um endereço cadastrado: vale mostrar a qual deles cada OS se refere. */
  temVariosEnderecos: boolean;
}

/** OS de um cliente (da mais nova para a mais antiga), para a aba Atendimento do cadastro. */
export async function listarOrdensDoCliente(customerId: string): Promise<OrdensDoCliente> {
  const [os, ends] = await Promise.all([
    supabase
      .from('service_orders')
      .select(`*, customer:customers(id, name), service_type:service_types(id, name), ${CAMPOS_ATIVIDADE_RESUMO}, ${CAMPOS_ETIQUETAS}, ${CAMPOS_AVALIACAO}`)
      .eq('customer_id', customerId)
      .order('number', { ascending: false })
      .limit(200),
    supabase.from('customer_addresses').select('id, label, street, number, district').eq('customer_id', customerId),
  ]);
  if (os.error) throw os.error;
  if (ends.error) throw ends.error;
  const porId = new Map<string, EnderecoDaOrdem>();
  for (const e of ends.data ?? []) {
    const rua = [e.street, e.number].filter(Boolean).join(', ');
    porId.set(e.id, {
      apelido: e.label && e.label !== 'Principal' ? e.label : '',
      descricao: [rua, e.district].filter(Boolean).join(' - '),
    });
  }
  const ordens = normalizarResumo(os.data).map((o) => ({
    ...o,
    endereco: (o.address_id && porId.get(o.address_id)) || null,
  }));
  return { ordens, temVariosEnderecos: porId.size > 1 };
}
