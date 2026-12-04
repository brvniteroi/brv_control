// Roteirização da Linha do Tempo ("Sugerir roteiro"; 2026-12-03, em teste e reversível; ver docs/roteirizacao.md).
// Banco: migration 20261203110000_roteirizacao.sql (roteiro_tecnicos, roteiro_aplicacoes, roteiro_aplicar, roteiro_desfazer).
// Tempo de carro: Edge Function roteiro-tempos (OpenRouteService); sem ela, estimativa em linha reta com aviso.
import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { geocodificar } from './googleMaps';
import type { AtividadeLinha } from '../hooks/useLinhaDoTempo';
import type { PeriodoBloqueio, TecnicoLinha } from './linhaDoTempo';
import { dataLocal, isoDoDia, minutosDoDia } from '../utils/linhaDoTempo';
import { EMPRESA, INSTALACAO } from '../config/instalacao';
import {
  arredondarAcima,
  minutosEstimados,
  resolverRoteiro,
  viagemDaSequencia,
  type Intervalo,
  type Ponto,
  type ServicoRoteiro,
  type TecnicoRoteiro,
} from '../utils/roteirizacao';

/**
 * Liga/desliga o botão "Sugerir roteiro" e o aviso de roteiro aplicado na Linha do Tempo.
 * Desligar (false) esconde tudo sem mexer no banco; para remover de vez, ver docs/roteirizacao.md.
 */
export const ROTEIRIZACAO_DISPONIVEL = true;

/** Endereço da loja: ponto de saída padrão de quem não tem outro cadastrado. */
const LOJA = EMPRESA.enderecoBase;
// O endereço entra na chave: mudou nos dados da empresa, localiza de novo
const chaveLoja = () =>
  `brv:roteiro:loja:${INSTALACAO.id}:v1:${[LOJA.street, LOJA.number, LOJA.city, LOJA.zip_code].join('|')}`;

export const JORNADA_PADRAO = { inicio: '08:00', fim: '18:00' };

/** Quanto o horário marcado pode mudar. */
export type ModoHorario = 'manter' | 'tolerancia' | 'periodo' | 'livre';
/** O que fazer com cada técnico: entra no roteiro, fica como está, ou está fora (as atividades dele vão para os outros). */
export type ModoTecnico = 'participa' | 'nao_mexer' | 'fora';

export const ROTULO_HORARIO: Record<ModoHorario, { titulo: string; dica: string }> = {
  manter: { titulo: 'Manter os horários', dica: 'Só troca o técnico de cada atividade; o horário marcado não muda.' },
  tolerancia: { titulo: 'Até 1 hora antes ou depois', dica: 'Cada atividade pode andar até 1 h do horário marcado.' },
  periodo: { titulo: 'No mesmo período', dica: 'A atividade da manhã continua de manhã (até 12h) e a da tarde continua de tarde.' },
  livre: { titulo: 'Qualquer horário da jornada', dica: 'Reorganiza o dia inteiro. Confirme os novos horários com os clientes.' },
};

const TOLERANCIA_MIN = 60;
const MEIO_DIA = 720;
/** Atividade de hoje que já devia ter começado: encaixa nas próximas 2 h. */
const JANELA_ATRASADA_MIN = 120;

// ---------------------------------------------------------------------------
// Ponto de saída e jornada de cada técnico
// ---------------------------------------------------------------------------

export interface ConfigTecnicoRoteiro {
  employee_id: string;
  saida_endereco: string | null;
  saida_lat: number | null;
  saida_lng: number | null;
  /** "HH:MM" ou "HH:MM:SS" */
  jornada_inicio: string;
  jornada_fim: string;
}

export async function listarConfigsRoteiro(): Promise<Record<string, ConfigTecnicoRoteiro>> {
  const { data, error } = await supabase
    .from('roteiro_tecnicos')
    .select('employee_id, saida_endereco, saida_lat, saida_lng, jornada_inicio, jornada_fim');
  if (error) throw new Error(`Não foi possível carregar os pontos de saída: ${error.message}`);
  return Object.fromEntries((data ?? []).map((c) => [c.employee_id as string, c as ConfigTecnicoRoteiro]));
}

export async function salvarConfigRoteiro(c: ConfigTecnicoRoteiro): Promise<void> {
  const { error } = await supabase.from('roteiro_tecnicos').upsert(c, { onConflict: 'employee_id' });
  if (error) {
    if (error.message.includes('roteiro_tecnicos_jornada')) throw new Error('O fim da jornada precisa ser depois do início.');
    throw new Error(error.message);
  }
}

/** Coordenadas da loja (localizadas pelo Google uma vez e guardadas no navegador). */
export async function pontoDaLoja(): Promise<Ponto | null> {
  try {
    const salvo = JSON.parse(localStorage.getItem(chaveLoja()) ?? 'null');
    if (salvo && Number.isFinite(salvo.lat) && Number.isFinite(salvo.lng)) return salvo as Ponto;
  } catch {
    /* valor inválido: localiza de novo */
  }
  const c = await geocodificar(LOJA);
  if (!c) return null;
  const ponto = { lat: c.latitude, lng: c.longitude };
  localStorage.setItem(chaveLoja(), JSON.stringify(ponto));
  return ponto;
}

/** Localiza um endereço digitado (ponto de saída de um técnico). */
export async function localizarEndereco(texto: string): Promise<Ponto | null> {
  const c = await geocodificar({ street: texto });
  return c ? { lat: c.latitude, lng: c.longitude } : null;
}

// ---------------------------------------------------------------------------
// Tempo de carro entre os pontos
// ---------------------------------------------------------------------------

export interface MatrizTempos {
  minutos: number[][];
  /** 'ruas' = OpenRouteService; 'linha_reta' = estimativa. */
  fonte: 'ruas' | 'linha_reta';
  aviso: string | null;
}

function matrizEstimada(pontos: Ponto[]): number[][] {
  return pontos.map((a) => pontos.map((b) => minutosEstimados(a, b)));
}

export async function matrizDeTempos(pontos: Ponto[]): Promise<MatrizTempos> {
  if (pontos.length < 2) return { minutos: matrizEstimada(pontos), fonte: 'ruas', aviso: null };
  let motivo = 'o serviço de mapas não respondeu';
  try {
    const { data, error } = await supabase.functions.invoke('roteiro-tempos', { body: { pontos } });
    if (error) {
      if (error instanceof FunctionsHttpError) {
        const resposta = error.context as Response;
        if (resposta.status === 404) motivo = 'a função roteiro-tempos ainda não foi publicada no Supabase';
        else motivo = ((await resposta.json().catch(() => null)) as { erro?: string } | null)?.erro ?? motivo;
      }
    } else {
      const m = (data as { minutos?: (number | null)[][] })?.minutos;
      if (Array.isArray(m) && m.length === pontos.length) {
        // Par sem rota (raro): usa a estimativa só nele
        const minutos = m.map((linha, i) => linha.map((v, j) => (v == null ? minutosEstimados(pontos[i], pontos[j]) : v)));
        return { minutos, fonte: 'ruas', aviso: null };
      }
    }
  } catch (e) {
    console.error('roteiro-tempos:', e);
  }
  return {
    minutos: matrizEstimada(pontos),
    fonte: 'linha_reta',
    aviso: `Tempos estimados em linha reta (${motivo}). A sugestão serve de orientação, mas pode errar em morros, túneis e na ponte.`,
  };
}

// ---------------------------------------------------------------------------
// Sugestão
// ---------------------------------------------------------------------------

export interface MudancaRoteiro {
  task_id: string;
  employee_antes: string;
  inicio_antes: string;
  fim_antes: string;
  employee_depois: string;
  inicio_depois: string;
  fim_depois: string;
}

export interface LinhaSugestao {
  atividade: AtividadeLinha;
  inicio: number;
  fim: number;
  /** Minutos de carro até chegar nela. */
  viagem: number;
  tecnicoAntes: string | null;
  inicioAntes: number;
  mudou: boolean;
}

export interface RoteiroTecnico {
  tecnico: TecnicoLinha;
  saida: string;
  linhas: LinhaSugestao[];
  viagem: number;
  viagemAntes: number;
}

export interface SugestaoRoteiro {
  porTecnico: RoteiroTecnico[];
  mudancas: MudancaRoteiro[];
  minutosAntes: number;
  minutosDepois: number;
  /** Atividades que ficaram como estão, com o motivo. */
  foraDoCalculo: { atividade: AtividadeLinha; motivo: string }[];
  fonte: MatrizTempos['fonte'];
  aviso: string | null;
}

export interface EntradaSugestao {
  dia: string;
  agora: Date;
  atividades: AtividadeLinha[];
  tecnicos: TecnicoLinha[];
  bloqueios: Record<string, PeriodoBloqueio>;
  configs: Record<string, ConfigTecnicoRoteiro>;
  loja: Ponto | null;
  modos: Record<string, ModoTecnico>;
  horario: ModoHorario;
  trocarTecnico: boolean;
}

/** "08:00" ou "08:00:00" -> 480 */
export function minutosDaHora(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + (m || 0);
}

const EM_ANDAMENTO = new Set(['em_deslocamento', 'em_execucao']);
const ENCERRADA = new Set(['concluida', 'impedida']);

function coordenadas(a: AtividadeLinha): Ponto | null {
  const e = a.ordem?.endereco;
  return e && e.lat != null && e.lng != null ? { lat: Number(e.lat), lng: Number(e.lng) } : null;
}

/** Monta o problema, busca os tempos de carro, calcula e compara com o roteiro atual. */
export async function sugerirRoteiro(en: EntradaSugestao): Promise<SugestaoRoteiro> {
  const hoje = dataLocal(en.agora);
  if (en.dia < hoje) throw new Error('Só dá para sugerir roteiro de hoje em diante.');
  const ehHoje = en.dia === hoje;
  const agoraMin = ehHoje ? arredondarAcima(en.agora.getHours() * 60 + en.agora.getMinutes()) : null;

  const nomeTecnico = new Map(en.tecnicos.map((t) => [t.id, t.name]));
  const modo = (id: string | null): ModoTecnico => (id && en.modos[id]) || 'nao_mexer';

  // Atividades do dia (começam neste dia), não canceladas e com técnico
  const doDia = en.atividades.filter((a) => {
    if (a.status === 'cancelada' || !a.employee_id || !a.scheduled_start || !a.scheduled_end) return false;
    const m = minutosDoDia(a.scheduled_start, en.dia);
    return m >= 0 && m < 1440;
  });
  const foraDoCalculo: SugestaoRoteiro['foraDoCalculo'] = [];

  // Pontos (índices da matriz), sem repetir
  const pontos: Ponto[] = [];
  const indicePonto = new Map<string, number>();
  const ponto = (p: Ponto) => {
    const chave = `${p.lat.toFixed(5)},${p.lng.toFixed(5)}`;
    let i = indicePonto.get(chave);
    if (i === undefined) {
      i = pontos.length;
      pontos.push(p);
      indicePonto.set(chave, i);
    }
    return i;
  };

  const saidaDe = (id: string): { ponto: Ponto; texto: string } => {
    const c = en.configs[id];
    if (c?.saida_lat != null && c.saida_lng != null) {
      return { ponto: { lat: c.saida_lat, lng: c.saida_lng }, texto: c.saida_endereco || 'Endereço próprio' };
    }
    if (!en.loja) {
      throw new Error(`Não foi possível localizar a loja no mapa. Cadastre o ponto de saída de ${nomeTecnico.get(id) ?? 'cada técnico'}.`);
    }
    return { ponto: en.loja, texto: 'Loja' };
  };

  // 1. Técnicos que entram no roteiro
  const participantes = en.tecnicos.filter((t) => modo(t.id) === 'participa' && en.bloqueios[t.id] !== 'dia');
  if (participantes.length === 0) throw new Error('Escolha ao menos um técnico que participa do roteiro.');
  const idsParticipantes = participantes.map((t) => t.id);

  const veiculos: (TecnicoRoteiro & { saidaTexto: string; partidaAntes: number })[] = participantes.map((t) => {
    const cfg = en.configs[t.id];
    const saida = saidaDe(t.id);
    let inicio = minutosDaHora(cfg?.jornada_inicio ?? JORNADA_PADRAO.inicio);
    let fim = minutosDaHora(cfg?.jornada_fim ?? JORNADA_PADRAO.fim);
    if (en.bloqueios[t.id] === 'manha') inicio = Math.max(inicio, MEIO_DIA);
    if (en.bloqueios[t.id] === 'tarde') fim = Math.min(fim, MEIO_DIA);
    let local = ponto(saida.ponto);
    let chegaNoInicio = true;

    const dele = doDia.filter((a) => a.employee_id === t.id);
    // Hoje: começa de onde está (última encerrada ou a em andamento) e não antes de agora
    if (ehHoje) {
      const encerradas = dele.filter((a) => ENCERRADA.has(a.status)).sort((a, b) => a.scheduled_end!.localeCompare(b.scheduled_end!));
      const ultima = encerradas[encerradas.length - 1];
      const pUltima = ultima && coordenadas(ultima);
      if (pUltima) local = ponto(pUltima);
      if (encerradas.length > 0) chegaNoInicio = false;
      for (const a of dele.filter((x) => EM_ANDAMENTO.has(x.status))) {
        const p = coordenadas(a);
        if (p) local = ponto(p);
        inicio = Math.max(inicio, minutosDoDia(a.scheduled_end!, en.dia));
        chegaNoInicio = false;
      }
      if (agoraMin! > inicio) {
        inicio = agoraMin!;
        chegaNoInicio = false;
      }
    }
    return { id: t.id, inicio, fim, local, ocupado: [], chegaNoInicio, saidaTexto: saida.texto, partidaAntes: local };
  });
  const veiculoDe = new Map(veiculos.map((v) => [v.id, v]));

  // 2. Atividades agendadas que podem mudar
  const servicos: ServicoRoteiro[] = [];
  const atividadeDe = new Map<string, AtividadeLinha>();
  for (const a of doDia) {
    if (a.status !== 'agendada') continue;
    const m = modo(a.employee_id);
    if (m === 'nao_mexer' || (m === 'participa' && !veiculoDe.has(a.employee_id!))) continue;
    const ini = minutosDoDia(a.scheduled_start!, en.dia);
    const fim = minutosDoDia(a.scheduled_end!, en.dia);
    const p = coordenadas(a);
    const veiculo = veiculoDe.get(a.employee_id!);
    if (!p) {
      foraDoCalculo.push({ atividade: a, motivo: 'Endereço sem localização no mapa: fica no horário marcado.' });
      veiculo?.ocupado.push({ ini, fim });
      continue;
    }
    let janelaIni = 0;
    let janelaFim = 1435;
    if (en.horario === 'manter') [janelaIni, janelaFim] = [ini, ini];
    else if (en.horario === 'tolerancia') [janelaIni, janelaFim] = [ini - TOLERANCIA_MIN, ini + TOLERANCIA_MIN];
    else if (en.horario === 'periodo') [janelaIni, janelaFim] = ini < MEIO_DIA ? [0, MEIO_DIA - 5] : [MEIO_DIA, 1435];
    if (agoraMin != null && janelaFim < agoraMin) [janelaIni, janelaFim] = [agoraMin, agoraMin + JANELA_ATRASADA_MIN];

    const permitidos =
      m === 'fora' ? idsParticipantes.filter((id) => id !== a.employee_id) : en.trocarTecnico ? null : [a.employee_id!];
    if (permitidos && permitidos.length === 0) {
      foraDoCalculo.push({ atividade: a, motivo: 'Nenhum técnico participando pode receber esta atividade.' });
      continue;
    }
    servicos.push({
      id: a.id,
      local: ponto(p),
      duracao: Math.max(5, fim - ini),
      janelaIni,
      janelaFim,
      inicioOriginal: ini,
      fimOriginal: fim,
      tecnicoOriginal: a.employee_id,
      permitidos,
    });
    atividadeDe.set(a.id, a);
  }
  if (servicos.length === 0) throw new Error('Não há atividade agendada com endereço no mapa para reorganizar neste dia.');

  // Partida de quem está "fora" (para o tempo de carro de antes)
  const partidaFora = new Map<string, number>();
  for (const s of servicos) {
    if (s.tecnicoOriginal && !veiculoDe.has(s.tecnicoOriginal) && !partidaFora.has(s.tecnicoOriginal)) {
      partidaFora.set(s.tecnicoOriginal, ponto(saidaDe(s.tecnicoOriginal).ponto));
    }
  }

  // A jornada não corta o que já estava marcado mais cedo
  for (const v of veiculos) {
    const dele = servicos.filter((s) => s.tecnicoOriginal === v.id);
    if (dele.length > 0 && v.chegaNoInicio) {
      const maisCedo = Math.max(Math.min(...dele.map((s) => s.inicioOriginal)), agoraMin ?? 0);
      if (maisCedo < v.inicio && en.bloqueios[v.id] !== 'manha') v.inicio = maisCedo;
    }
    v.ocupado.sort((a, b) => a.ini - b.ini);
  }

  if (pontos.length > 59) throw new Error('Pontos demais para calcular de uma vez (máximo 59). Escolha menos técnicos.');
  const matriz = await matrizDeTempos(pontos);
  const tempo = (de: number, para: number) => matriz.minutos[de][para];

  // 3. Calcula; o que não couber fica como está (vira período ocupado do técnico) e calcula de novo
  let restantes = servicos;
  let solucao = resolverRoteiro({ tecnicos: veiculos, servicos: restantes, tempo });
  for (let rodada = 0; rodada < 3 && solucao.naoCouberam.length > 0; rodada++) {
    const sobra = new Set(solucao.naoCouberam);
    for (const s of restantes.filter((x) => sobra.has(x.id))) {
      const v = s.tecnicoOriginal ? veiculoDe.get(s.tecnicoOriginal) : undefined;
      const intervalo: Intervalo = { ini: s.inicioOriginal, fim: s.fimOriginal };
      if (v) {
        v.ocupado.push(intervalo);
        v.ocupado.sort((a, b) => a.ini - b.ini);
      }
      foraDoCalculo.push({
        atividade: atividadeDe.get(s.id)!,
        motivo: v
          ? 'Não coube em outro lugar: fica com o mesmo técnico e horário.'
          : `Não coube em nenhum técnico: continua com ${nomeTecnico.get(s.tecnicoOriginal ?? '') ?? 'o técnico'}.`,
      });
    }
    restantes = restantes.filter((x) => !sobra.has(x.id));
    solucao = resolverRoteiro({ tecnicos: veiculos, servicos: restantes, tempo });
  }

  // 4. Antes x depois (mesmas atividades, mesmos tempos de carro)
  const naoCouberam = new Set(solucao.naoCouberam);
  const calculadas = restantes.filter((s) => !naoCouberam.has(s.id));
  const idsCalculadas = new Set(calculadas.map((s) => s.id));
  const viagemAntesDe = (tecId: string, partida: number) =>
    viagemDaSequencia(
      tempo,
      partida,
      calculadas
        .filter((s) => s.tecnicoOriginal === tecId)
        .sort((a, b) => a.inicioOriginal - b.inicioOriginal)
        .map((s) => s.local),
    );

  const mudancas: MudancaRoteiro[] = [];
  const porTecnico: RoteiroTecnico[] = participantes.map((t) => {
    const v = veiculoDe.get(t.id)!;
    const rota = solucao.rotas.find((r) => r.tecnicoId === t.id);
    const linhas: LinhaSugestao[] = (rota?.paradas ?? []).map((pa) => {
      const a = atividadeDe.get(pa.servicoId)!;
      const s = calculadas.find((x) => x.id === pa.servicoId)!;
      const mudou = a.employee_id !== t.id || pa.inicio !== s.inicioOriginal;
      if (mudou) {
        mudancas.push({
          task_id: a.id,
          employee_antes: a.employee_id!,
          inicio_antes: a.scheduled_start!,
          fim_antes: a.scheduled_end!,
          employee_depois: t.id,
          inicio_depois: isoDoDia(en.dia, pa.inicio),
          fim_depois: isoDoDia(en.dia, pa.fim),
        });
      }
      return { atividade: a, inicio: pa.inicio, fim: pa.fim, viagem: pa.viagem, tecnicoAntes: a.employee_id, inicioAntes: s.inicioOriginal, mudou };
    });
    return { tecnico: t, saida: v.saidaTexto, linhas, viagem: rota?.viagem ?? 0, viagemAntes: viagemAntesDe(t.id, v.partidaAntes) };
  });
  let minutosAntes = porTecnico.reduce((s, r) => s + r.viagemAntes, 0);
  for (const [tecId, partida] of partidaFora) minutosAntes += viagemAntesDe(tecId, partida);

  return {
    porTecnico,
    mudancas,
    minutosAntes: Math.round(minutosAntes),
    minutosDepois: Math.round(solucao.viagem),
    foraDoCalculo: foraDoCalculo.filter((f) => !idsCalculadas.has(f.atividade.id)),
    fonte: matriz.fonte,
    aviso: matriz.aviso,
  };
}

// ---------------------------------------------------------------------------
// Aplicar e desfazer
// ---------------------------------------------------------------------------

export interface RoteiroAplicado {
  id: string;
  dia: string;
  itens: MudancaRoteiro[];
  minutos_antes: number | null;
  minutos_depois: number | null;
  aplicado_por_nome: string | null;
  aplicado_em: string;
}

export async function aplicarRoteiro(dia: string, s: SugestaoRoteiro): Promise<string> {
  const { data, error } = await supabase.rpc('roteiro_aplicar', {
    p_dia: dia,
    p_itens: s.mudancas,
    p_minutos_antes: s.minutosAntes,
    p_minutos_depois: s.minutosDepois,
  });
  if (error) throw new Error(error.message);
  return data as string;
}

/** Último roteiro aplicado no dia e ainda não desfeito (para o aviso com "Desfazer"). */
export async function ultimoRoteiroAplicado(dia: string): Promise<RoteiroAplicado | null> {
  const { data, error } = await supabase
    .from('roteiro_aplicacoes')
    .select('id, dia, itens, minutos_antes, minutos_depois, aplicado_por_nome, aplicado_em')
    .eq('dia', dia)
    .is('desfeito_em', null)
    .order('aplicado_em', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as RoteiroAplicado | null) ?? null;
}

export async function desfazerRoteiro(id: string): Promise<{ restauradas: number; puladas: string[] }> {
  const { data, error } = await supabase.rpc('roteiro_desfazer', { p_id: id });
  if (error) throw new Error(error.message);
  return data as { restauradas: number; puladas: string[] };
}
