import { memo, useEffect, useMemo, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { AlertTriangle, Flame } from 'lucide-react';
import { MINUTOS_ONLINE, usePresencasTecnicos } from '../../hooks/usePresencasTecnicos';
import type { AtividadeLinha } from '../../hooks/useLinhaDoTempo';
import type { TecnicoLinha } from '../../services/linhaDoTempo';
import { dicaEtiquetas } from '../../services/etiquetas';
import EtiquetasNoBloco from '../etiquetas/EtiquetasNoBloco';
import { dataLocal, formatarHora, minutosDoDia, podeMover, podeTrocarTecnico } from '../../utils/linhaDoTempo';
import { COR_STATUS_ATIVIDADE as COR_STATUS } from '../../utils/ordens';
import { COLUNA_TECNICOS_PX, type JanelaTempo } from './janela';
import type { EspecArrasto, PreviaArrasto } from './useArrasto';
import FaixaClima from './FaixaClima';
import { useBloqueios } from './useBloqueios';
import { MINUTOS_BLOQUEIO, ROTULO_BLOQUEIO, type PeriodoBloqueio } from '../../services/linhaDoTempo';

const ALTURA_LINHA_PX = 64;
const ID_OUTROS = '__outros';
/** Hora com pelo menos essa largura ganha a divisão e o rótulo de :30. */
const MEIA_HORA_A_PARTIR_PX = 100;

interface BarraProps {
  atividade: AtividadeLinha;
  dia: string;
  janelaInicioMin: number;
  pxPorMin: number;
  conflito: boolean;
  esmaecida: boolean;
  /** Minutos de agora no dia mostrado (null = outro dia): a atividade em execução cresce até aqui. */
  agoraMin: number | null;
  aoIniciar: (e: ReactPointerEvent, spec: EspecArrasto) => void;
}

const horaDe = (iso: string | null, dia: string) => (iso ? formatarHora(minutosDoDia(iso, dia)) : null);

const Barra = memo(function Barra({ atividade: a, dia, janelaInicioMin, pxPorMin, conflito, esmaecida, agoraMin, aoIniciar }: BarraProps) {
  // O banco encaixa o horário no real quando o técnico inicia/conclui (tasks_segue_horario_real)
  const inicioReal = minutosDoDia(a.scheduled_start!, dia);
  const fimPrevisto = minutosDoDia(a.scheduled_end!, dia);
  // Em execução além do previsto: a barra vai até agora
  const fimReal = a.status === 'em_execucao' && agoraMin !== null ? Math.max(fimPrevisto, agoraMin) : fimPrevisto;
  const esquerda = (Math.max(0, inicioReal) - janelaInicioMin) * pxPorMin;
  const largura = Math.max(18, (Math.min(1440, fimReal) - Math.max(0, inicioReal)) * pxPorMin);
  const movel = podeMover(a);
  const o = a.ordem;
  const spec = (modo: EspecArrasto['modo']): EspecArrasto => ({
    id: a.id,
    modo,
    inicioMin: inicioReal,
    fimMin: fimReal,
    employeeId: a.employee_id,
    fixo: !movel,
    trocaTecnico: podeTrocarTecnico(a),
  });

  const detalhes = [o ? `OS ${o.number}` : null, o?.service_type?.name, o?.local].filter(Boolean).join(' · ');
  const real =
    a.status === 'concluida' && a.started_at && a.finished_at
      ? `Realizada: ${horaDe(a.started_at, dia)} – ${horaDe(a.finished_at, dia)}`
      : a.status === 'em_execucao' && a.started_at
        ? `Em execução desde ${horaDe(a.started_at, dia)}`
        : null;
  const dica = [
    `${formatarHora(inicioReal)} – ${formatarHora(fimReal)}`,
    real,
    o?.customer?.name,
    detalhes,
    a.status === 'impedida' && a.impediment_reason ? `Impedida: ${a.impediment_reason}` : null,
    dicaEtiquetas(o?.etiquetas),
    conflito ? 'Conflito de horário com outra atividade do técnico' : null,
    !movel
      ? null
      : a.status === 'concluida'
        ? 'Arrastar corrige o horário real'
        : a.status === 'em_execucao'
          ? 'Arrastar corrige o início real (fica com o mesmo técnico)'
          : a.status === 'em_deslocamento'
            ? 'A caminho: arrastar muda só o horário (fica com o mesmo técnico)'
            : null,
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <div
      title={dica}
      onPointerDown={(e) => aoIniciar(e, spec('mover'))}
      style={{ left: esquerda, width: largura, touchAction: 'none' }}
      className={`group absolute top-1.5 bottom-1.5 select-none overflow-hidden rounded-lg border-b-4 text-white shadow-sm ${COR_STATUS[a.status]} ${
        movel ? 'cursor-grab' : 'cursor-pointer'
      } ${conflito ? 'ring-2 ring-red-500 ring-offset-1' : ''} ${esmaecida ? 'opacity-30' : ''} ${
        a.status === 'cancelada' ? 'line-through' : ''
      }`}
    >
      <div className="flex h-full flex-col justify-center px-2.5 leading-tight">
        <div className="flex items-center gap-1 text-xs font-bold">
          {conflito && <AlertTriangle size={12} className="shrink-0 text-yellow-300" />}
          {o?.priority === 'urgente' && <Flame size={12} className="shrink-0 text-yellow-300" />}
          <span className="truncate">{o ? (o.customer?.name ?? a.title) : a.title}</span>
        </div>
        {largura > 90 && <div className="truncate text-[11px] text-white/85">{detalhes || a.title}</div>}
      </div>
      <EtiquetasNoBloco etiquetas={o?.etiquetas} />
      {movel && (
        <>
          <div
            onPointerDown={(e) => aoIniciar(e, spec('inicio'))}
            className="absolute inset-y-0 left-0 w-2 cursor-col-resize bg-white/0 transition group-hover:bg-white/30"
          />
          <div
            onPointerDown={(e) => aoIniciar(e, spec('fim'))}
            className="absolute inset-y-0 right-0 w-2 cursor-col-resize bg-white/0 transition group-hover:bg-white/30"
          />
        </>
      )}
    </div>
  );
});

/** Verde = app de campo aberto e com internet agora; cinza = fora do ar (a dica diz há quanto tempo). */
function BolinhaOnline({ visto, agora }: { visto: string | undefined; agora: number }) {
  const min = visto ? Math.max(0, Math.round((agora - Date.parse(visto)) / 60000)) : null;
  const online = min !== null && min < MINUTOS_ONLINE;
  const dica = online
    ? 'App de campo online'
    : min === null
      ? 'Offline: o app ainda não deu sinal'
      : `Offline: último sinal ${min < 60 ? `há ${min} min` : `há ${Math.floor(min / 60)} h`}`;
  return (
    <span
      title={dica}
      aria-label={dica}
      className={`h-2 w-2 shrink-0 rounded-full ${online ? 'bg-emerald-500' : 'bg-slate-300'}`}
    />
  );
}

function resumoTecnico(atividades: AtividadeLinha[]): string {
  const validas = atividades.filter((a) => a.status !== 'cancelada' && a.scheduled_start && a.scheduled_end);
  if (validas.length === 0) return 'Livre';
  const min = validas.reduce(
    (s, a) => s + (new Date(a.scheduled_end!).getTime() - new Date(a.scheduled_start!).getTime()) / 60000,
    0,
  );
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  const tempo = m === 0 ? `${h} h` : h === 0 ? `${m} min` : `${h} h ${m}`;
  return `${validas.length} ${validas.length === 1 ? 'atividade' : 'atividades'} · ${tempo}`;
}

interface GradeTempoProps {
  dia: string;
  tecnicos: TecnicoLinha[];
  atividades: AtividadeLinha[];
  conflitos: Set<string>;
  janela: JanelaTempo;
  pxPorHora: number;
  previa: PreviaArrasto | null;
  agoraMin: number | null;
  scrollerRef: RefObject<HTMLDivElement | null>;
  registrarLane: (id: string, el: HTMLDivElement | null) => void;
  aoIniciarArrasto: (e: ReactPointerEvent, spec: EspecArrasto) => void;
}

export default function GradeTempo({
  dia, tecnicos, atividades, conflitos, janela, pxPorHora, previa, agoraMin, scrollerRef, registrarLane, aoIniciarArrasto,
}: GradeTempoProps) {
  const pxPorMin = pxPorHora / 60;
  // Online/offline do app de campo de cada técnico (só faz sentido no dia de hoje)
  const presencas = usePresencasTecnicos();
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setAgora(Date.now()), 30000);
    return () => clearInterval(timer);
  }, []);
  const ehHoje = dia === dataLocal();
  const diaPassado = dia < dataLocal();
  // Manhã, tarde ou dia todo bloqueado por técnico (o banco impede agendar no período)
  const { bloqueios, mudar: mudarBloqueio, salvando: salvandoBloqueio } = useBloqueios(dia);
  const larguraTotal = (janela.fimMin - janela.inicioMin) * pxPorMin;
  const horas = Array.from({ length: (janela.fimMin - janela.inicioMin) / 60 }, (_, i) => janela.inicioMin / 60 + i);

  const linhas = useMemo(() => {
    const ids = new Set(tecnicos.map((t) => t.id));
    const porTecnico = new Map<string, AtividadeLinha[]>();
    const outros: AtividadeLinha[] = [];
    for (const a of atividades) {
      if (a.employee_id && ids.has(a.employee_id)) {
        const l = porTecnico.get(a.employee_id) ?? [];
        l.push(a);
        porTecnico.set(a.employee_id, l);
      } else {
        outros.push(a);
      }
    }
    const lista = tecnicos.map((t) => ({ ...t, atividades: porTecnico.get(t.id) ?? [], somenteLeitura: false }));
    // Atividades de colaborador inativo (ou sem técnico) continuam visíveis, mas não recebem soltar
    if (outros.length > 0) {
      lista.push({ id: ID_OUTROS, name: 'Outros colaboradores', timeline_color: '#94A3B8', atividades: outros, somenteLeitura: true });
    }
    return lista;
  }, [tecnicos, atividades]);

  // Com espaço (tela larga ou zoom), marca também as meias horas
  const meiaHora = pxPorHora >= MEIA_HORA_A_PARTIR_PX;
  const fundoHoras = meiaHora
    ? {
        backgroundImage: 'linear-gradient(to right, #E2E8F0 1px, transparent 1px), linear-gradient(to right, #F1F5F9 1px, transparent 1px)',
        backgroundSize: `${pxPorHora}px 100%, ${pxPorHora / 2}px 100%`,
      }
    : {
        backgroundImage: 'linear-gradient(to right, #E2E8F0 1px, transparent 1px)',
        backgroundSize: `${pxPorHora}px 100%`,
      };

  return (
    <div ref={scrollerRef} className="relative min-h-0 flex-1 overflow-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
      <div className="relative" style={{ width: COLUNA_TECNICOS_PX + larguraTotal, minWidth: '100%' }}>
        {/* Régua de horas e, embaixo, o tempo hora a hora (presos no topo juntos) */}
        <div className="sticky top-0 z-30 border-b border-slate-200 bg-slate-50">
          <div className="flex">
            <div
              className="sticky left-0 z-40 shrink-0 border-r border-slate-200 bg-slate-50 px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500"
              style={{ width: COLUNA_TECNICOS_PX }}
            >
              Técnicos
            </div>
            <div className="flex" style={{ width: larguraTotal }}>
              {horas.map((h) => (
                <div
                  key={h}
                  className="flex shrink-0 border-l border-slate-200 text-xs font-semibold text-slate-500 first:border-l-0"
                  style={{ width: pxPorHora }}
                >
                  <span className="flex-1 px-1.5 py-2">{String(h).padStart(2, '0')}:00</span>
                  {meiaHora && (
                    <span className="flex-1 border-l border-slate-100 px-1.5 py-2 font-medium text-slate-400">
                      {String(h).padStart(2, '0')}:30
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
          <FaixaClima dia={dia} horas={horas} pxPorHora={pxPorHora} />
        </div>

        {/* Linhas dos técnicos */}
        {linhas.map((t) => {
          const ordenadas = [...t.atividades].sort((x, y) => x.scheduled_start!.localeCompare(y.scheduled_start!));
          const ativas = ordenadas.filter((a) => a.status !== 'cancelada');
          const sombra = previa && previa.employeeId === t.id ? previa : null;
          return (
            <div key={t.id} className="flex border-b border-slate-200" style={{ height: ALTURA_LINHA_PX }}>
              <div
                className="sticky left-0 z-20 flex shrink-0 items-center gap-2.5 border-r border-slate-200 bg-white px-3"
                style={{ width: COLUNA_TECNICOS_PX }}
              >
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                  style={{ backgroundColor: t.timeline_color }}
                >
                  {t.name.trim().charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                    <span className="truncate">{t.name}</span>
                    {ehHoje && !t.somenteLeitura && <BolinhaOnline visto={presencas[t.id]} agora={agora} />}
                  </div>
                  <div className="flex min-w-0 items-center gap-1.5">
                    {!t.somenteLeitura && (
                      <select
                        value={bloqueios[t.id] ?? ''}
                        disabled={diaPassado || salvandoBloqueio === t.id}
                        onChange={async (e) => {
                          const erro = await mudarBloqueio(t.id, (e.target.value || null) as PeriodoBloqueio | null);
                          if (erro) window.alert(erro);
                        }}
                        aria-label={`Bloquear período de ${t.name}`}
                        title={diaPassado ? 'Dia que já passou' : 'Bloquear a manhã, a tarde ou o dia todo deste técnico'}
                        className={`shrink-0 rounded border px-0.5 text-[11px] focus:border-blue-500 focus:outline-none disabled:opacity-60 ${
                          bloqueios[t.id] ? 'border-rose-300 bg-rose-50 font-semibold text-rose-700' : 'border-slate-200 bg-white text-slate-600'
                        }`}
                      >
                        <option value="">Disponível</option>
                        <option value="manha">Bloq. manhã</option>
                        <option value="tarde">Bloq. tarde</option>
                        <option value="dia">Bloq. dia</option>
                      </select>
                    )}
                    <span className="truncate text-[11px] text-slate-500">{resumoTecnico(t.atividades)}</span>
                  </div>
                </div>
              </div>

              <div
                ref={t.somenteLeitura ? undefined : (el) => registrarLane(t.id, el)}
                className={`relative shrink-0 ${previa && previa.employeeId === t.id ? 'bg-blue-50/60' : ''}`}
                style={{ width: larguraTotal, ...fundoHoras }}
              >
                {/* Período bloqueado: faixa riscada, ninguém agenda ali (o banco recusa) */}
                {bloqueios[t.id] &&
                  (() => {
                    const [ini, fim] = MINUTOS_BLOQUEIO[bloqueios[t.id]];
                    const de = Math.max(ini, janela.inicioMin);
                    const ate = Math.min(fim, janela.fimMin);
                    if (ate <= de) return null;
                    return (
                      <div
                        className="pointer-events-none absolute inset-y-0 flex items-center justify-center border-x border-rose-200 text-[11px] font-semibold text-rose-700/80"
                        style={{
                          left: (de - janela.inicioMin) * pxPorMin,
                          width: (ate - de) * pxPorMin,
                          backgroundImage: 'repeating-linear-gradient(135deg, rgba(244,63,94,0.10) 0 6px, rgba(255,255,255,0.6) 6px 12px)',
                        }}
                      >
                        {ROTULO_BLOQUEIO[bloqueios[t.id]]}
                      </div>
                    );
                  })()}

                {/* Tempo livre entre duas atividades do mesmo técnico */}
                {ativas.slice(1).map((a, i) => {
                  const fimAnterior = Math.min(1440, minutosDoDia(ativas[i].scheduled_end!, dia));
                  const inicio = Math.max(0, minutosDoDia(a.scheduled_start!, dia));
                  if (inicio <= fimAnterior) return null;
                  return (
                    <div
                      key={`vao-${a.id}`}
                      className="pointer-events-none absolute top-1/2 h-1 -translate-y-1/2 rounded bg-slate-200"
                      style={{ left: (fimAnterior - janela.inicioMin) * pxPorMin, width: (inicio - fimAnterior) * pxPorMin }}
                    />
                  );
                })}

                {t.atividades.map((a) => (
                  <Barra
                    key={a.id}
                    atividade={a}
                    dia={dia}
                    janelaInicioMin={janela.inicioMin}
                    pxPorMin={pxPorMin}
                    conflito={conflitos.has(a.id)}
                    esmaecida={previa?.id === a.id}
                    agoraMin={agoraMin}
                    aoIniciar={aoIniciarArrasto}
                  />
                ))}

                {/* Sombra de onde a atividade vai ficar */}
                {sombra && (
                  <div
                    className={`pointer-events-none absolute top-1.5 bottom-1.5 z-10 flex items-start rounded-lg border-2 border-dashed ${
                      sombra.conflito ? 'border-red-500 bg-red-100/70' : 'border-blue-500 bg-blue-100/70'
                    }`}
                    style={{
                      left: (sombra.inicioMin - janela.inicioMin) * pxPorMin,
                      width: Math.max(18, (sombra.fimMin - sombra.inicioMin) * pxPorMin),
                    }}
                  >
                    <span
                      className={`-mt-6 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-bold text-white ${
                        sombra.conflito ? 'bg-red-600' : 'bg-blue-600'
                      }`}
                    >
                      {formatarHora(sombra.inicioMin)} – {formatarHora(sombra.fimMin)}
                      {sombra.conflito ? ' · conflito' : ''}
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {linhas.length === 0 && (
          <div className="p-10 text-center text-sm text-slate-500">
            Nenhum técnico ativo. Cadastre em Equipe &gt; Colaboradores.
          </div>
        )}

        {/* Linha do "agora" */}
        {agoraMin !== null && agoraMin >= janela.inicioMin && agoraMin <= janela.fimMin && (
          <div
            className="pointer-events-none absolute top-0 bottom-0 z-10 border-l-2 border-dotted border-green-600"
            style={{ left: COLUNA_TECNICOS_PX + (agoraMin - janela.inicioMin) * pxPorMin }}
          />
        )}
      </div>
    </div>
  );
}
