// Previsão do tempo hora a hora para a linha do tempo do escritório (pedido do Braulio, 2026-11-30).
// Fonte: Open-Meteo (https://open-meteo.com), gratuita e sem chave; dados sob licença CC BY 4.0 (citar "Open-Meteo" na tela).
// Ponto fixo em Niterói (decisão do usuário: o tempo varia pouco entre Niterói e São Gonçalo). Nada do cliente sai daqui.
// Alcance da API: previsão até 16 dias à frente; fora disso a função devolve null e a faixa não aparece.

export const LOCAL_CLIMA = { nome: 'Niterói', latitude: -22.8833, longitude: -43.1036 };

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

type RespostaHistorico = {
  daily?: { time: string[]; temperature_2m_max: (number | null)[]; precipitation_sum: (number | null)[] };
};

const CHAVE_HISTORICO = 'brv:clima-mensal:v1';

/**
 * Tempo de Niterói mês a mês entre `inicio` e `fim` (`AAAA-MM-DD`). Guarda o resultado no navegador por um dia
 * (a consulta de 16 anos leva alguns segundos). Lança erro se o Open-Meteo não responder.
 */
export async function climaMensal(inicio: string, fim: string): Promise<MesClima[]> {
  const hoje = new Date().toLocaleDateString('sv-SE');
  try {
    const guardado = JSON.parse(localStorage.getItem(CHAVE_HISTORICO) ?? 'null') as
      | { gerado: string; inicio: string; fim: string; meses: MesClima[] }
      | null;
    if (guardado && guardado.gerado === hoje && guardado.inicio === inicio && guardado.fim === fim) return guardado.meses;
  } catch {
    // navegador sem armazenamento: só busca de novo
  }

  const url = new URL('https://archive-api.open-meteo.com/v1/archive');
  url.search = new URLSearchParams({
    latitude: String(LOCAL_CLIMA.latitude),
    longitude: String(LOCAL_CLIMA.longitude),
    daily: 'temperature_2m_max,precipitation_sum',
    timezone: 'America/Sao_Paulo',
    start_date: inicio,
    end_date: fim,
  }).toString();
  const resp = await fetch(url);
  if (!resp.ok) throw new Error('O histórico do tempo (Open-Meteo) não respondeu.');
  const d = ((await resp.json()) as RespostaHistorico).daily;
  if (!d?.time?.length) throw new Error('O histórico do tempo (Open-Meteo) veio vazio.');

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
  const meses: MesClima[] = [...porMes.entries()]
    .filter(([, m]) => m.diasMax > 0)
    .map(([chave, m]) => ({
      ano: Math.floor(chave / 100),
      mes: chave % 100,
      mediaMax: m.somaMax / m.diasMax,
      diasCalor: m.diasCalor,
      chuvaMm: m.chuva,
      dias: m.diasMax,
    }));

  try {
    localStorage.setItem(CHAVE_HISTORICO, JSON.stringify({ gerado: hoje, inicio, fim, meses }));
  } catch {
    // sem armazenamento: tudo bem, na próxima visita busca de novo
  }
  return meses;
}
