// Otimizador do roteiro do dia (Linha do Tempo > "Sugerir roteiro"). Puro: não acessa banco nem rede.
//
// Recebe os técnicos (de onde e quando começam, até quando trabalham, quando já estão ocupados), as atividades
// (onde, quanto duram, entre que horas podem começar, quem pode atender) e o tempo de carro entre os pontos,
// e devolve a divisão e a ordem que gastam menos tempo de carro. Cada atividade começa assim que o técnico chega
// (arredondado para 5 min), nunca antes do início da sua janela.
//
// Método: várias construções por inserção mais barata (a primeira na ordem atual do dia, as outras em ordem
// sorteada) + melhoria local (mover uma atividade, trocar duas entre técnicos, inverter um trecho da rota).
// Para ~20 atividades e ~6 técnicos roda em milissegundos.

/** Os horários sugeridos andam de 5 em 5 minutos. */
export const PASSO_ROTEIRO = 5;
/** Custo extra (em "minutos de carro") de passar uma atividade para outro técnico: evita trocas por quase nada. */
export const PENALIDADE_TROCA_TECNICO = 10;
/** Custo extra por minuto de diferença do horário marcado: em empate, fica o horário mais perto do original. */
export const PESO_MUDANCA_HORARIO = 0.02;

export interface Intervalo {
  ini: number;
  fim: number;
}

export interface TecnicoRoteiro {
  id: string;
  /** Minuto do dia em que o técnico pode começar (jornada, agora, fim da atividade em andamento). */
  inicio: number;
  /**
   * true = `inicio` vale para a CHEGADA no primeiro cliente (ele sai antes, como a agenda já é montada hoje: a atividade
   * das 8h é marcada às 8h, não às 8h30). false = sai em `inicio` (ex.: hoje, já está na rua ou terminando uma atividade).
   */
  chegaNoInicio: boolean;
  /** Fim da jornada (minuto do dia). */
  fim: number;
  /** Índice do ponto de partida na matriz de tempos. */
  local: number;
  /** Períodos em que ele está ocupado com atividade que fica fora do cálculo (ordenados). */
  ocupado: Intervalo[];
}

export interface ServicoRoteiro {
  id: string;
  /** Índice do endereço na matriz de tempos. */
  local: number;
  duracao: number;
  /** A atividade pode começar de `janelaIni` a `janelaFim` (minutos do dia). */
  janelaIni: number;
  janelaFim: number;
  inicioOriginal: number;
  /** Término marcado hoje: pode passar do fim da jornada até aqui (já estava marcado assim). */
  fimOriginal: number;
  tecnicoOriginal: string | null;
  /** Técnicos que podem receber a atividade; null = qualquer um. */
  permitidos: string[] | null;
}

export interface ProblemaRoteiro {
  tecnicos: TecnicoRoteiro[];
  servicos: ServicoRoteiro[];
  /** Minutos de carro do ponto `de` ao ponto `para` (índices da matriz). */
  tempo: (de: number, para: number) => number;
}

export interface ParadaRoteiro {
  servicoId: string;
  inicio: number;
  fim: number;
  /** Minutos de carro até chegar nesta atividade. */
  viagem: number;
}

export interface RotaRoteiro {
  tecnicoId: string;
  paradas: ParadaRoteiro[];
  viagem: number;
}

export interface SolucaoRoteiro {
  rotas: RotaRoteiro[];
  /** Ids das atividades que não couberam em nenhum técnico. */
  naoCouberam: string[];
  viagem: number;
  custo: number;
}

interface Avaliacao {
  paradas: ParadaRoteiro[];
  viagem: number;
  custo: number;
}

const VAZIA: Avaliacao = { paradas: [], viagem: 0, custo: 0 };
const EPS = 1e-6;

export function arredondarAcima(minutos: number, passo = PASSO_ROTEIRO): number {
  return Math.ceil(minutos / passo - EPS) * passo;
}

/** Simula a rota do técnico na ordem dada. Null = alguma atividade não cabe (janela, jornada ou técnico não permitido). */
export function simularRota(p: ProblemaRoteiro, tec: TecnicoRoteiro, seq: ServicoRoteiro[]): Avaliacao | null {
  let t = tec.inicio;
  let local = tec.local;
  let viagem = 0;
  let custo = 0;
  const paradas: ParadaRoteiro[] = [];
  for (const s of seq) {
    if (s.permitidos && !s.permitidos.includes(tec.id)) return null;
    const d = p.tempo(local, s.local);
    const chegada = paradas.length === 0 && tec.chegaNoInicio ? t : t + d;
    let ini = Math.max(s.janelaIni, arredondarAcima(chegada));
    for (const o of tec.ocupado) {
      if (ini < o.fim && ini + s.duracao > o.ini) ini = Math.max(ini, arredondarAcima(o.fim));
    }
    if (ini > s.janelaFim) return null;
    const fim = ini + s.duracao;
    if (fim > Math.max(tec.fim, s.fimOriginal)) return null;
    paradas.push({ servicoId: s.id, inicio: ini, fim, viagem: d });
    viagem += d;
    custo +=
      d +
      (s.tecnicoOriginal && s.tecnicoOriginal !== tec.id ? PENALIDADE_TROCA_TECNICO : 0) +
      PESO_MUDANCA_HORARIO * Math.abs(ini - s.inicioOriginal);
    t = fim;
    local = s.local;
  }
  return { paradas, viagem, custo };
}

/** Minutos de carro de uma sequência de pontos (para comparar com o roteiro de antes). */
export function viagemDaSequencia(tempo: ProblemaRoteiro['tempo'], partida: number, locais: number[]): number {
  let total = 0;
  let atual = partida;
  for (const l of locais) {
    total += tempo(atual, l);
    atual = l;
  }
  return total;
}

interface Estado {
  rotas: ServicoRoteiro[][];
  avals: Avaliacao[];
  fora: ServicoRoteiro[];
}

function custoEstado(e: Estado): number {
  return e.avals.reduce((s, a) => s + a.custo, 0);
}

/** Melhor lugar para inserir `s` (menor aumento de custo). */
function melhorInsercao(p: ProblemaRoteiro, e: Estado, s: ServicoRoteiro) {
  let melhor: { r: number; pos: number; aval: Avaliacao; delta: number } | null = null;
  for (let r = 0; r < e.rotas.length; r++) {
    const tec = p.tecnicos[r];
    if (s.permitidos && !s.permitidos.includes(tec.id)) continue;
    const rota = e.rotas[r];
    for (let pos = 0; pos <= rota.length; pos++) {
      const seq = [...rota.slice(0, pos), s, ...rota.slice(pos)];
      const aval = simularRota(p, tec, seq);
      if (!aval) continue;
      const delta = aval.custo - e.avals[r].custo;
      if (!melhor || delta < melhor.delta - EPS) melhor = { r, pos, aval, delta };
    }
  }
  return melhor;
}

function construir(p: ProblemaRoteiro, ordem: ServicoRoteiro[]): Estado {
  const e: Estado = { rotas: p.tecnicos.map(() => []), avals: p.tecnicos.map(() => VAZIA), fora: [] };
  for (const s of ordem) {
    const ins = melhorInsercao(p, e, s);
    if (!ins) {
      e.fora.push(s);
      continue;
    }
    e.rotas[ins.r] = [...e.rotas[ins.r].slice(0, ins.pos), s, ...e.rotas[ins.r].slice(ins.pos)];
    e.avals[ins.r] = ins.aval;
  }
  return e;
}

function melhorar(p: ProblemaRoteiro, e: Estado): void {
  for (let volta = 0; volta < 100; volta++) {
    let melhorou = false;

    // 1. Tenta encaixar o que ficou de fora
    for (const s of [...e.fora]) {
      const ins = melhorInsercao(p, e, s);
      if (!ins) continue;
      e.rotas[ins.r] = [...e.rotas[ins.r].slice(0, ins.pos), s, ...e.rotas[ins.r].slice(ins.pos)];
      e.avals[ins.r] = ins.aval;
      e.fora = e.fora.filter((x) => x !== s);
      melhorou = true;
    }

    // 2. Mover uma atividade para outro lugar (mesmo técnico ou outro)
    for (let r = 0; r < e.rotas.length; r++) {
      for (let i = 0; i < e.rotas[r].length; i++) {
        const s = e.rotas[r][i];
        const sem = e.rotas[r].filter((_, k) => k !== i);
        const avalSem = simularRota(p, p.tecnicos[r], sem);
        if (!avalSem) continue;
        const ganho = e.avals[r].custo - avalSem.custo;
        const rotaAntes = e.rotas[r];
        const avalAntes = e.avals[r];
        e.rotas[r] = sem;
        e.avals[r] = avalSem;
        const ins = melhorInsercao(p, e, s);
        if (ins && ins.delta < ganho - EPS) {
          e.rotas[ins.r] = [...e.rotas[ins.r].slice(0, ins.pos), s, ...e.rotas[ins.r].slice(ins.pos)];
          e.avals[ins.r] = ins.aval;
          melhorou = true;
          i = -1; // a rota mudou: recomeça por ela
        } else {
          e.rotas[r] = rotaAntes;
          e.avals[r] = avalAntes;
        }
      }
    }

    // 3. Trocar duas atividades entre técnicos diferentes
    for (let r1 = 0; r1 < e.rotas.length; r1++) {
      for (let r2 = r1 + 1; r2 < e.rotas.length; r2++) {
        for (let i = 0; i < e.rotas[r1].length; i++) {
          for (let j = 0; j < e.rotas[r2].length; j++) {
            const a = [...e.rotas[r1]];
            const b = [...e.rotas[r2]];
            [a[i], b[j]] = [b[j], a[i]];
            const va = simularRota(p, p.tecnicos[r1], a);
            if (!va) continue;
            const vb = simularRota(p, p.tecnicos[r2], b);
            if (!vb) continue;
            if (va.custo + vb.custo < e.avals[r1].custo + e.avals[r2].custo - EPS) {
              e.rotas[r1] = a;
              e.rotas[r2] = b;
              e.avals[r1] = va;
              e.avals[r2] = vb;
              melhorou = true;
            }
          }
        }
      }
    }

    // 4. Inverter um trecho da rota (2-opt)
    for (let r = 0; r < e.rotas.length; r++) {
      const n = e.rotas[r].length;
      for (let i = 0; i < n - 1; i++) {
        for (let j = i + 1; j < n; j++) {
          const rota = e.rotas[r];
          const seq = [...rota.slice(0, i), ...rota.slice(i, j + 1).reverse(), ...rota.slice(j + 1)];
          const v = simularRota(p, p.tecnicos[r], seq);
          if (v && v.custo < e.avals[r].custo - EPS) {
            e.rotas[r] = seq;
            e.avals[r] = v;
            melhorou = true;
          }
        }
      }
    }

    if (!melhorou) return;
  }
}

/** Gerador de números sorteados com semente (o resultado se repete com os mesmos dados). */
function sorteador(semente: number) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function embaralhar<T>(lista: T[], sortear: () => number): T[] {
  const r = [...lista];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(sortear() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

export function resolverRoteiro(p: ProblemaRoteiro, opcoes: { tentativas?: number; semente?: number } = {}): SolucaoRoteiro {
  const tentativas = opcoes.tentativas ?? 30;
  const sortear = sorteador(opcoes.semente ?? 20261203);
  const cronologica = [...p.servicos].sort((a, b) => a.inicioOriginal - b.inicioOriginal || a.id.localeCompare(b.id));

  let melhor: Estado | null = null;
  for (let k = 0; k < tentativas; k++) {
    const ordem = k === 0 ? cronologica : embaralhar(p.servicos, sortear);
    const e = construir(p, ordem);
    melhorar(p, e);
    if (!melhor || e.fora.length < melhor.fora.length || (e.fora.length === melhor.fora.length && custoEstado(e) < custoEstado(melhor) - EPS)) {
      melhor = e;
    }
  }
  const final = melhor ?? { rotas: [], avals: [], fora: [...p.servicos] };
  return {
    rotas: p.tecnicos.map((t, r) => ({
      tecnicoId: t.id,
      paradas: final.avals[r]?.paradas ?? [],
      viagem: final.avals[r]?.viagem ?? 0,
    })),
    naoCouberam: final.fora.map((s) => s.id),
    viagem: final.avals.reduce((s, a) => s + a.viagem, 0),
    custo: custoEstado(final),
  };
}

// ---------------------------------------------------------------------------
// Tempo de carro estimado em linha reta (quando o serviço de mapas não responde)
// ---------------------------------------------------------------------------

export interface Ponto {
  lat: number;
  lng: number;
}

export function distanciaKm(a: Ponto, b: Ponto): number {
  const rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad;
  const dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Estimativa grosseira: ruas ~40% mais longas que a linha reta, 25 km/h de média na cidade, +3 min para estacionar. */
export function minutosEstimados(a: Ponto, b: Ponto): number {
  const km = distanciaKm(a, b);
  if (km < 0.05) return 0;
  return Math.round(((km * 1.4) / 25) * 60 + 3);
}
