// Previsão do tempo hora a hora para a linha do tempo do escritório (pedido do Braulio, 2026-11-30).
// Fonte: Open-Meteo (https://open-meteo.com), gratuita e sem chave; dados sob licença CC BY 4.0 (citar "Open-Meteo" na tela).
// Ponto fixo da instalação (na BRV, Niterói: o tempo varia pouco entre Niterói e São Gonçalo). Nada do cliente sai daqui.
// Alcance da API: previsão até 16 dias à frente; fora disso a função devolve null e a faixa não aparece.

import { EMPRESA } from '../config/instalacao';

export const LOCAL_CLIMA = EMPRESA.local;

export interface HoraClima {
  /** Hora do dia, 0 a 23 (horário de Brasília). */
  hora: number;
  temperatura: number;
  /** Chance de chuva na hora, 0 a 100 (pode faltar em dias passados). */
  chanceChuva: number | null;
  /** Chuva prevista na hora, em mm. */
  chuvaMm: number;
  /** Código de tempo da OMM (WMO), usado para o ícone e a descrição. */
  codigo: number;
  dia: boolean;
}

type RespostaOpenMeteo = {
  hourly?: {
    time: string[];
    temperature_2m: number[];
    precipitation_probability?: (number | null)[];
    precipitation: number[];
    weather_code: number[];
    is_day: number[];
  };
};

const VALIDADE_MS = 30 * 60 * 1000;
const cache = new Map<string, { quando: number; horas: HoraClima[] | null }>();

/** Tempo hora a hora de um dia (`AAAA-MM-DD`) em Niterói; null se o dia está fora do alcance ou a internet falhou. */
export async function climaDoDia(dia: string): Promise<HoraClima[] | null> {
  const guardado = cache.get(dia);
  if (guardado && Date.now() - guardado.quando < VALIDADE_MS) return guardado.horas;

  const url = new URL('https://api.open-meteo.com/v1/forecast');
  url.search = new URLSearchParams({
    latitude: String(LOCAL_CLIMA.latitude),
    longitude: String(LOCAL_CLIMA.longitude),
    hourly: 'temperature_2m,precipitation_probability,precipitation,weather_code,is_day',
    timezone: 'America/Sao_Paulo',
    start_date: dia,
    end_date: dia,
  }).toString();

  let horas: HoraClima[] | null = null;
  try {
    const resp = await fetch(url);
    if (resp.ok) {
      const dados = (await resp.json()) as RespostaOpenMeteo;
      const h = dados.hourly;
      if (h?.time?.length) {
        horas = h.time.map((t, i) => ({
          hora: Number(t.slice(11, 13)),
          temperatura: h.temperature_2m[i],
          chanceChuva: h.precipitation_probability?.[i] ?? null,
          chuvaMm: h.precipitation[i] ?? 0,
          codigo: h.weather_code[i],
          dia: h.is_day[i] === 1,
        }));
      }
    }
  } catch {
    horas = null; // sem internet ou Open-Meteo fora do ar: a linha do tempo segue sem a faixa
  }
  cache.set(dia, { quando: Date.now(), horas });
  return horas;
}

/** Descrição curta do código de tempo da OMM. */
export function descricaoTempo(codigo: number): string {
  if (codigo === 0) return 'Céu limpo';
  if (codigo === 1 || codigo === 2) return 'Parcialmente nublado';
  if (codigo === 3) return 'Nublado';
  if (codigo === 45 || codigo === 48) return 'Neblina';
  if (codigo >= 51 && codigo <= 57) return 'Garoa';
  if ((codigo >= 61 && codigo <= 67) || (codigo >= 80 && codigo <= 82)) {
    return codigo === 65 || codigo === 82 ? 'Chuva forte' : codigo === 61 || codigo === 80 ? 'Chuva fraca' : 'Chuva';
  }
  if (codigo >= 95) return 'Tempestade';
  if ((codigo >= 71 && codigo <= 77) || codigo === 85 || codigo === 86) return 'Neve';
  return 'Tempo';
}

// ============================================================================
// Histórico do tempo mês a mês (Relatório de vendas, "Calor e vendas"; 2026-11-30)
// ============================================================================
// API de histórico do Open-Meteo (reanálise ERA5, de 1940 até poucos dias atrás). Não é um termômetro de rua: é um modelo
// numa grade de alguns km, ótimo para comparar meses e anos. Os dias mais recentes podem ser ajustados depois.

/** Dia com máxima a partir deste valor conta como "dia de calor". */
export const LIMITE_DIA_CALOR = 32;

export interface MesClima {
  ano: number;
  mes: number;
  /** Média das temperaturas máximas do mês, em °C. */
  mediaMax: number;
  /** Dias com máxima >= LIMITE_DIA_CALOR. */
  diasCalor: number;
  chuvaMm: number;
  /** Dias com dado no mês (o mês corrente vem incompleto). */
  dias: number;
}

type DiasHistorico = { time: string[]; temperature_2m_max: (number | null)[]; precipitation_sum: (number | null)[] };

/** Resumo mês a mês dos dias recebidos. */
function resumirMeses(d: DiasHistorico): MesClima[] {
  const porMes = new Map<number, { somaMax: number; diasMax: number; diasCalor: number; chuva: number }>();
  d.time.forEach((t, i) => {
    const chave = Number(t.slice(0, 4)) * 100 + Number(t.slice(5, 7));
    const m = porMes.get(chave) ?? { somaMax: 0, diasMax: 0, diasCalor: 0, chuva: 0 };
    const max = d.temperature_2m_max[i];
    if (max != null) {
      m.somaMax += max;
      m.diasMax += 1;
      if (max >= LIMITE_DIA_CALOR) m.diasCalor += 1;
    }
    m.chuva += d.precipitation_sum[i] ?? 0;
    porMes.set(chave, m);
  });
  return [...porMes.entries()]
    .filter(([, m]) => m.diasMax > 0)
    .map(([chave, m]) => ({
      ano: Math.floor(chave / 100),
      mes: chave % 100,
      mediaMax: m.somaMax / m.diasMax,
      diasCalor: m.diasCalor,
      chuvaMm: m.chuva,
      dias: m.diasMax,
    }));
}

/**
 * Um trecho do histórico (`inicio` a `fim`, `AAAA-MM-DD`). O Open-Meteo às vezes responde 200 com um texto de erro em vez de
 * JSON ("Unexpected error while streaming data: fileModifiedOrPrevalidationFailed", visto em 2026-11-30): acontece com as
 * semanas mais recentes, que ainda estão sendo reprocessadas. Por isso o texto é conferido antes, o trecho tenta 3 vezes e o
 * trecho recente vem da API de previsão.
 */
async function buscarTrecho(inicio: string, fim: string, recente: boolean): Promise<MesClima[]> {
  // As semanas recentes vêm da API de previsão (que também devolve até 92 dias passados, rápida e estável);
  // o arquivo histórico (ERA5) fica com os períodos fechados.
  const url = new URL(recente ? 'https://api.open-meteo.com/v1/forecast' : 'https://archive-api.open-meteo.com/v1/archive');
  url.search = new URLSearchParams({
    latitude: String(LOCAL_CLIMA.latitude),
    longitude: String(LOCAL_CLIMA.longitude),
    daily: 'temperature_2m_max,precipitation_sum',
    timezone: 'America/Sao_Paulo',
    start_date: inicio,
    end_date: fim,
  }).toString();
  let ultimoErro: unknown = null;
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    try {
      const resp = await fetch(url);
      const texto = await resp.text();
      if (!resp.ok || !texto.startsWith('{"latitude"')) throw new Error(texto.slice(0, 120));
      const d = (JSON.parse(texto) as { daily?: DiasHistorico }).daily;
      if (!d?.time?.length) throw new Error('resposta vazia');
      return resumirMeses(d);
    } catch (e) {
      ultimoErro = e;
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  throw ultimoErro;
}

/** Último dia do mês `mes` (1 a 12; 0 = dezembro do ano anterior) em `AAAA-MM-DD`. */
function fimDoMes(ano: number, mes: number): string {
  return new Date(ano, mes, 0).toLocaleDateString('sv-SE');
}

export interface HistoricoClima {
  meses: MesClima[];
  /** Períodos que o Open-Meteo não entregou (ex.: "2014", "out a nov/2026"): a tela mostra o resto e avisa. */
  semDados: string[];
}

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];

/**
 * Tempo de Niterói mês a mês, de janeiro de `anoInicial` até o dia `fim` (`AAAA-MM-DD`). Um pedido por ano (até 4 de cada
 * vez); o ano de `fim` é dividido em duas partes: até o fim do mês retrasado (estável) e do mês passado até `fim` (as semanas
 * que o Open-Meteo ainda reprocessa). Trechos fechados ficam guardados no navegador para sempre; o trecho recente, só no dia.
 */
export async function climaMensal(anoInicial: number, fim: string): Promise<HistoricoClima> {
  const hoje = new Date().toLocaleDateString('sv-SE');
  const anoFim = Number(fim.slice(0, 4));
  const mesFim = Number(fim.slice(5, 7));

  type Trecho = { inicio: string; fim: string; chave: string; rotulo: string; recente: boolean };
  const trechos: Trecho[] = [];
  for (let ano = anoInicial; ano < anoFim; ano++) {
    trechos.push({ inicio: `${ano}-01-01`, fim: `${ano}-12-31`, chave: `brv:clima:v2:${ano}`, rotulo: String(ano), recente: false });
  }
  const corte = mesFim > 2 ? fimDoMes(anoFim, mesFim - 2) : null;
  if (corte) {
    trechos.push({ inicio: `${anoFim}-01-01`, fim: corte, chave: `brv:clima:v2:${anoFim}-ate-${corte}`, rotulo: `${anoFim} até ${MESES_CURTOS[mesFim - 3]}`, recente: false });
  }
  const inicioRecente = corte ? `${anoFim}-${String(mesFim - 1).padStart(2, '0')}-01` : `${anoFim}-01-01`;
  trechos.push({
    inicio: inicioRecente,
    fim,
    chave: 'brv:clima:v2:recente',
    rotulo: `${MESES_CURTOS[Number(inicioRecente.slice(5, 7)) - 1]} a ${MESES_CURTOS[mesFim - 1]}/${anoFim}`,
    recente: true,
  });

  const resultado = new Map<Trecho, MesClima[]>();
  const faltam: Trecho[] = [];
  for (const t of trechos) {
    try {
      const guardado = JSON.parse(localStorage.getItem(t.chave) ?? 'null') as
        | { gerado: string; inicio: string; fim: string; meses: MesClima[] }
        | null;
      if (guardado && guardado.inicio === t.inicio && guardado.fim === t.fim && (!t.recente || guardado.gerado === hoje)) {
        resultado.set(t, guardado.meses);
        continue;
      }
    } catch {
      // navegador sem armazenamento: busca de novo
    }
    faltam.push(t);
  }

  const semDados: Trecho[] = [];
  for (let i = 0; i < faltam.length; i += 4) {
    await Promise.all(
      faltam.slice(i, i + 4).map(async (t) => {
        try {
          const meses = await buscarTrecho(t.inicio, t.fim, t.recente);
          resultado.set(t, meses);
          try {
            localStorage.setItem(t.chave, JSON.stringify({ gerado: hoje, inicio: t.inicio, fim: t.fim, meses }));
          } catch {
            // sem armazenamento: na próxima visita busca de novo
          }
        } catch {
          semDados.push(t);
        }
      }),
    );
  }

  if (resultado.size === 0) throw new Error('O histórico do tempo (Open-Meteo) não respondeu. Tente de novo mais tarde.');
  return {
    meses: trechos.flatMap((t) => resultado.get(t) ?? []),
    semDados: trechos.filter((t) => semDados.includes(t)).map((t) => t.rotulo),
  };
}
