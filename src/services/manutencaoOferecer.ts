import { supabase } from './supabase';
import { EMPRESA } from '../config/instalacao';

/**
 * Manutenção a oferecer (Relatórios): clientes cuja última instalação ou manutenção de ar foi há N meses ou mais,
 * com o último contato feito pela equipe. Banco: migration 20261221100000_manutencao_a_oferecer.sql.
 */

export type CanalContato = 'whatsapp' | 'telefone' | 'outro';
export type ResultadoContato = 'enviado' | 'sem_resposta' | 'agendou' | 'nao_quer' | 'retornar' | 'numero_errado';

export interface ClienteManutencao {
  customer_id: string;
  nome: string;
  telefone: string | null;
  celular: string | null;
  bairro: string | null;
  cidade: string | null;
  ultima_manutencao: string | null; // AAAA-MM-DD
  ultima_instalacao: string | null;
  referencia: string; // a mais recente das duas
  meses: number;
  motivo: 'manutencao' | 'instalacao'; // instalacao = instalado e sem manutenção depois
  atendimentos: number;
  aparelhos: number | null; // estimado pela maior quantidade numa venda; null = sem venda
  ultimo_atendimento: string | null; // qualquer OS concluída
  contato_em: string | null;
  contato_canal: CanalContato | null;
  contato_resultado: ResultadoContato | null;
  contato_retorno: string | null;
  contato_obs: string | null;
  contato_por: string | null;
  contatos: number;
}

export interface ContatoManutencao {
  id: string;
  channel: CanalContato;
  result: ResultadoContato;
  return_on: string | null;
  notes: string | null;
  created_by: string | null;
  created_by_name: string | null;
  created_at: string;
}

export const NOME_CANAL: Record<CanalContato, string> = {
  whatsapp: 'WhatsApp',
  telefone: 'Telefone',
  outro: 'Outro',
};

export const NOME_RESULTADO: Record<ResultadoContato, string> = {
  enviado: 'Mensagem enviada',
  sem_resposta: 'Não respondeu / não atendeu',
  agendou: 'Agendou',
  nao_quer: 'Não quer agora',
  retornar: 'Retornar depois',
  numero_errado: 'Número errado',
};

/** A API devolve no máximo 1000 linhas por resposta: busca em páginas até vir tudo. */
const PAGINA = 1000;

export async function listarManutencaoAOferecer(meses: number): Promise<ClienteManutencao[]> {
  const todos: ClienteManutencao[] = [];
  const vistos = new Set<string>();
  for (let de = 0; ; de += PAGINA) {
    const { data, error } = await supabase.rpc('manutencao_a_oferecer', { p_meses: meses }).range(de, de + PAGINA - 1);
    if (error) {
      if (error.message.includes('manutencao_a_oferecer')) {
        throw new Error('O relatório ainda não foi instalado no banco (migration 20261221100000).');
      }
      throw new Error(error.message);
    }
    const pagina = (data ?? []) as ClienteManutencao[];
    // Cada página roda a consulta de novo: evita repetir cliente se a ordem empatar na divisa entre páginas
    let novos = 0;
    for (const c of pagina) {
      if (!vistos.has(c.customer_id)) {
        vistos.add(c.customer_id);
        todos.push(c);
        novos += 1;
      }
    }
    // Página incompleta = acabou. Página sem cliente novo = a paginação não andou: para, em vez de repetir para sempre
    if (pagina.length < PAGINA || novos === 0) return todos;
  }
}

export async function registrarContatoManutencao(dados: {
  clienteId: string;
  canal: CanalContato;
  resultado: ResultadoContato;
  retorno?: string | null;
  obs?: string | null;
}): Promise<void> {
  const { error } = await supabase.rpc('manutencao_registrar_contato', {
    p_cliente: dados.clienteId,
    p_canal: dados.canal,
    p_resultado: dados.resultado,
    p_retorno: dados.retorno || null,
    p_obs: dados.obs?.trim() || null,
  });
  if (error) throw new Error(error.message);
}

export async function contatosDoCliente(clienteId: string): Promise<ContatoManutencao[]> {
  const { data, error } = await supabase
    .from('maintenance_offers')
    .select('id, channel, result, return_on, notes, created_by, created_by_name, created_at')
    .eq('customer_id', clienteId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []) as ContatoManutencao[];
}

export async function excluirContatoManutencao(id: string): Promise<void> {
  const { error, count } = await supabase.from('maintenance_offers').delete({ count: 'exact' }).eq('id', id);
  if (error) throw new Error(error.message);
  if (count === 0) throw new Error('Só quem registrou (ou um admin) pode apagar este contato.');
}

/** Celular no formato do wa.me (55 + DDD + número), ou null. */
export function numeroWhatsApp(fone: string | null): string | null {
  const d = (fone ?? '').replace(/\D/g, '').replace(/^0+/, '');
  if (d.length === 11) return `55${d}`;
  if (d.length === 13 && d.startsWith('55')) return d;
  return null;
}

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "março de 2025" */
export function mesPorExtenso(dia: string): string {
  const [a, m] = dia.split('-').map(Number);
  return `${MESES[m - 1]} de ${a}`;
}

function primeiroNome(nome: string): string {
  const p = nome.trim().split(/\s+/)[0] ?? '';
  // Empresa ou nome curto demais: usa o nome inteiro
  return p.length >= 3 && !/ltda|condom|associa|igreja|clinica|clínica/i.test(nome) ? p : nome.trim();
}

/** Mensagem do WhatsApp oferecendo a manutenção. */
export function textoOfertaManutencao(c: ClienteManutencao): string {
  const hora = new Date().getHours();
  const saudacao = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
  const quando = mesPorExtenso(c.referencia);
  const fato =
    c.motivo === 'instalacao'
      ? `instalamos o seu ar-condicionado em ${quando} e não temos registro de manutenção desde então`
      : `a última manutenção do seu ar-condicionado conosco foi em ${quando}`;
  return (
    `${saudacao}, ${primeiroNome(c.nome)}! Aqui é da ${EMPRESA.nomeCurto}. ` +
    `Vimos no nosso sistema que ${fato}. ` +
    'A limpeza periódica (recomendada a cada 6 a 12 meses) deixa o aparelho mais econômico, evita mau cheiro, ' +
    'goteira e problemas respiratórios, e aumenta a vida útil. ' +
    // Fora do calor (abril a setembro) a agenda tem folga: vale dizer isso ao cliente
    (foraDoCalor()
      ? 'Nesta época a agenda está mais tranquila: quer que a gente marque um horário para a manutenção?'
      : 'Quer que a gente marque um horário para a manutenção?')
  );
}

function foraDoCalor(): boolean {
  const m = new Date().getMonth() + 1;
  return m >= 4 && m <= 9;
}
