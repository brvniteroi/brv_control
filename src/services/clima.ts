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
