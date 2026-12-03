// Linha do Tempo > "Sugerir roteiro" (2026-12-03, em teste; ver docs/roteirizacao.md).
// Opções -> calcula no navegador (services/roteirizacao.ts) -> mostra antes x depois -> "Aplicar" grava pelo banco
// (roteiro_aplicar, tudo ou nada). Depois de aplicado, o aviso da Linha do Tempo oferece "Desfazer roteiro".
import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, Car, Check, Loader2, MapPin, Pencil, Route, X } from 'lucide-react';
import type { AtividadeLinha } from '../../hooks/useLinhaDoTempo';
import { listarBloqueiosDoDia, ROTULO_BLOQUEIO, type PeriodoBloqueio, type TecnicoLinha } from '../../services/linhaDoTempo';
import {
  aplicarRoteiro,
  JORNADA_PADRAO,
  listarConfigsRoteiro,
  localizarEndereco,
  pontoDaLoja,
  ROTULO_HORARIO,
  salvarConfigRoteiro,
  sugerirRoteiro,
  type ConfigTecnicoRoteiro,
  type ModoHorario,
  type ModoTecnico,
  type SugestaoRoteiro,
} from '../../services/roteirizacao';
import { dataLocal, formatarHora, minutosDoDia } from '../../utils/linhaDoTempo';

interface Props {
  dia: string;
  tecnicos: TecnicoLinha[];
  atividades: AtividadeLinha[];
  aoFechar: () => void;
  /** Roteiro gravado: a tela recarrega e mostra o aviso com "Desfazer". */
  aoAplicado: () => void;
}

const MODOS_TECNICO: { valor: ModoTecnico; rotulo: string }[] = [
  { valor: 'participa', rotulo: 'Participa' },
  { valor: 'nao_mexer', rotulo: 'Não mexer' },
  { valor: 'fora', rotulo: 'Fora hoje (passar as atividades)' },
];

const CAMPO = 'rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 focus:border-blue-400 focus:outline-none';
const BOTAO_SEC =
  'inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50';
const BOTAO_PRI =
  'inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-50';

const hora = (iso: string, dia: string) => formatarHora(minutosDoDia(iso, dia));
const minutosTexto = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h ${String(Math.round(m % 60)).padStart(2, '0')}` : `${Math.round(m)} min`);

export default function RoteiroModal({ dia, tecnicos, atividades, aoFechar, aoAplicado }: Props) {
  const [carregando, setCarregando] = useState(true);
  const [configs, setConfigs] = useState<Record<string, ConfigTecnicoRoteiro>>({});
  const [bloqueios, setBloqueios] = useState<Record<string, PeriodoBloqueio>>({});
  const [modos, setModos] = useState<Record<string, ModoTecnico>>({});
  const [horario, setHorario] = useState<ModoHorario>('tolerancia');
  const [trocarTecnico, setTrocarTecnico] = useState(true);
  const [editando, setEditando] = useState<string | null>(null);
  const [calculando, setCalculando] = useState(false);
  const [sugestao, setSugestao] = useState<SugestaoRoteiro | null>(null);
  const [confirmando, setConfirmando] = useState(false);
  const [aplicando, setAplicando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const ehHoje = dia === dataLocal();

  // Agendadas do dia por técnico (para a escolha de quem participa)
  const agendadasPorTecnico = useMemo(() => {
    const r: Record<string, number> = {};
    for (const a of atividades) {
      if (a.status !== 'agendada' || !a.employee_id || !a.scheduled_start) continue;
      const m = minutosDoDia(a.scheduled_start, dia);
      if (m >= 0 && m < 1440) r[a.employee_id] = (r[a.employee_id] ?? 0) + 1;
    }
    return r;
  }, [atividades, dia]);

  useEffect(() => {
    let ativo = true;
    Promise.all([listarConfigsRoteiro(), listarBloqueiosDoDia(dia)])
      .then(([c, b]) => {
        if (!ativo) return;
        setConfigs(c);
        setBloqueios(b);
        setModos(
          Object.fromEntries(
            tecnicos.map((t) => [t.id, b[t.id] !== 'dia' && (agendadasPorTecnico[t.id] ?? 0) > 0 ? 'participa' : 'nao_mexer']),
          ),
        );
      })
      .catch((e) => ativo && setErro(e instanceof Error ? e.message : String(e)))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
    // Só ao abrir: mudar as atividades enquanto está aberto não reseta as escolhas
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dia]);

  // Esc fecha (menos durante a gravação)
  useEffect(() => {
    const aoTecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !aplicando) aoFechar();
    };
    window.addEventListener('keydown', aoTecla);
    return () => window.removeEventListener('keydown', aoTecla);
  }, [aoFechar, aplicando]);

  const calcular = async () => {
    setErro(null);
    setCalculando(true);
    try {
      const precisaLoja = tecnicos.some((t) => modos[t.id] !== 'nao_mexer' && configs[t.id]?.saida_lat == null);
      const loja = precisaLoja ? await pontoDaLoja() : null;
      const s = await sugerirRoteiro({
        dia,
        agora: new Date(),
        atividades,
        tecnicos,
        bloqueios,
        configs,
        loja,
        modos,
        horario,
        trocarTecnico,
      });
      setSugestao(s);
      setConfirmando(false);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setCalculando(false);
    }
  };

  const aplicar = async () => {
    if (!sugestao) return;
    setErro(null);
    setAplicando(true);
    try {
      await aplicarRoteiro(dia, sugestao);
      aoAplicado();
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
      setConfirmando(false);
    } finally {
      setAplicando(false);
    }
  };

  const nome = (id: string | null) => tecnicos.find((t) => t.id === id)?.name ?? 'outro técnico';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[calc(100dvh-2rem)] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3">
          <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
            <Route size={18} className="text-blue-600" /> Sugerir roteiro
            <span className="text-xs font-normal capitalize text-slate-500">
              {new Date(`${dia}T12:00:00`).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}
            </span>
          </h2>
          <button type="button" onClick={aoFechar} disabled={aplicando} aria-label="Fechar" className="text-slate-400 hover:text-slate-600">
            <X size={18} />
          </button>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {erro && (
            <div role="alert" className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              <AlertCircle size={14} className="mt-0.5 shrink-0" /> {erro}
            </div>
          )}

          {carregando ? (
            <p className="flex items-center gap-2 py-8 text-sm text-slate-500">
              <Loader2 size={16} className="animate-spin text-blue-600" /> Carregando...
            </p>
          ) : !sugestao ? (
            <>
              <p className="text-xs text-slate-600">
                Calcula uma nova divisão e ordem das atividades <b>agendadas</b> deste dia para os técnicos rodarem menos de carro.
                Nada muda até você clicar em <b>Aplicar</b>, e dá para desfazer depois.
                {ehHoje && ' Hoje, atividades a caminho, em execução ou concluídas ficam como estão; o cálculo começa de agora.'}
              </p>

              <section>
                <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Horário marcado</h3>
                <div className="grid gap-2 sm:grid-cols-2">
                  {(Object.keys(ROTULO_HORARIO) as ModoHorario[]).map((m) => (
                    <label
                      key={m}
                      className={`flex cursor-pointer gap-2 rounded-xl border px-3 py-2 text-xs ${horario === m ? 'border-blue-400 bg-blue-50' : 'border-slate-200 hover:bg-slate-50'}`}
                    >
                      <input type="radio" name="horario" checked={horario === m} onChange={() => setHorario(m)} className="mt-0.5" />
                      <span>
                        <b className="text-slate-800">{ROTULO_HORARIO[m].titulo}</b>
                        <span className="block text-slate-500">{ROTULO_HORARIO[m].dica}</span>
                      </span>
                    </label>
                  ))}
                </div>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-2 text-xs text-slate-700">
                  <input type="checkbox" checked={trocarTecnico} onChange={(e) => setTrocarTecnico(e.target.checked)} />
                  Pode passar atividade de um técnico para outro
                </label>
              </section>

              <section>
                <h3 className="mb-1.5 text-xs font-bold uppercase tracking-wide text-slate-500">Técnicos</h3>
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                  {tecnicos.map((t) => {
                    const c = configs[t.id];
                    const bloqueio = bloqueios[t.id];
                    return (
                      <div key={t.id} className="px-3 py-2">
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
                          <span className="flex min-w-40 items-center gap-2 font-semibold text-slate-800">
                            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: t.timeline_color }} />
                            {t.name}
                          </span>
                          <span className="w-24 text-slate-500">{agendadasPorTecnico[t.id] ?? 0} agendada(s)</span>
                          {bloqueio === 'dia' ? (
                            <span className="rounded-full bg-rose-50 px-2 py-0.5 font-semibold text-rose-600">{ROTULO_BLOQUEIO.dia}</span>
                          ) : (
                            <select
                              value={modos[t.id] ?? 'nao_mexer'}
                              onChange={(e) => setModos((m) => ({ ...m, [t.id]: e.target.value as ModoTecnico }))}
                              className={CAMPO}
                            >
                              {MODOS_TECNICO.map((o) => (
                                <option key={o.valor} value={o.valor}>
                                  {o.rotulo}
                                </option>
                              ))}
                            </select>
                          )}
                          {bloqueio && bloqueio !== 'dia' && <span className="text-rose-600">{ROTULO_BLOQUEIO[bloqueio]}</span>}
                          <span className="ml-auto flex items-center gap-1 text-slate-500">
                            <MapPin size={12} /> {c?.saida_lat != null ? c.saida_endereco || 'Endereço próprio' : 'Loja'} ·{' '}
                            {(c?.jornada_inicio ?? JORNADA_PADRAO.inicio).slice(0, 5)} às {(c?.jornada_fim ?? JORNADA_PADRAO.fim).slice(0, 5)}
                            <button type="button" onClick={() => setEditando(editando === t.id ? null : t.id)} className="ml-1 rounded p-1 text-blue-600 hover:bg-blue-50" aria-label="Alterar saída e jornada">
                              <Pencil size={12} />
                            </button>
                          </span>
                        </div>
                        {editando === t.id && (
                          <EditorSaida
                            config={c}
                            employeeId={t.id}
                            aoSalvar={(novo) => {
                              setConfigs((atual) => ({ ...atual, [t.id]: novo }));
                              setEditando(null);
                            }}
                            aoCancelar={() => setEditando(null)}
                          />
                        )}
                      </div>
                    );
                  })}
                </div>
                <p className="mt-1 text-[11px] text-slate-500">
                  <b>Fora hoje</b>: as atividades dele são passadas para quem participa. <b>Não mexer</b>: a agenda dele fica como está.
                </p>
              </section>
            </>
          ) : (
            <Resultado sugestao={sugestao} dia={dia} nome={nome} />
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 px-5 py-3">
          {!sugestao ? (
            <>
              <button type="button" onClick={aoFechar} className={BOTAO_SEC}>
                Cancelar
              </button>
              <button type="button" onClick={calcular} disabled={carregando || calculando} className={BOTAO_PRI}>
                {calculando ? <Loader2 size={14} className="animate-spin" /> : <Route size={14} />} Calcular roteiro
              </button>
            </>
          ) : confirmando ? (
            <>
              <span className="mr-auto text-xs text-slate-600">
                Gravar {sugestao.mudancas.length} mudança(s) na agenda?
                {ehHoje && ' Os técnicos recebem o aviso das atividades de hoje que mudarem.'}
              </span>
              <button type="button" onClick={() => setConfirmando(false)} disabled={aplicando} className={BOTAO_SEC}>
                Não
              </button>
              <button type="button" onClick={aplicar} disabled={aplicando} className={BOTAO_PRI}>
                {aplicando ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Sim, aplicar
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => setSugestao(null)} className={`${BOTAO_SEC} mr-auto`}>
                <ArrowLeft size={14} /> Voltar às opções
              </button>
              <button type="button" onClick={aoFechar} className={BOTAO_SEC}>
                Fechar sem aplicar
              </button>
              <button type="button" onClick={() => setConfirmando(true)} disabled={sugestao.mudancas.length === 0} className={BOTAO_PRI}>
                <Check size={14} /> Aplicar {sugestao.mudancas.length > 0 ? `(${sugestao.mudancas.length})` : ''}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Resultado({ sugestao: s, dia, nome }: { sugestao: SugestaoRoteiro; dia: string; nome: (id: string | null) => string }) {
  const economia = s.minutosAntes - s.minutosDepois;
  const pct = s.minutosAntes > 0 ? Math.round((economia / s.minutosAntes) * 100) : 0;
  return (
    <div className="space-y-4">
      <div className={`rounded-xl border px-4 py-3 ${economia > 0 ? 'border-emerald-200 bg-emerald-50' : 'border-slate-200 bg-slate-50'}`}>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-slate-800">
          <Car size={16} className="text-slate-500" />
          Tempo de carro: <b>{minutosTexto(s.minutosAntes)}</b> hoje → <b>{minutosTexto(s.minutosDepois)}</b> na sugestão
          {economia > 0 && (
            <span className="font-semibold text-emerald-700">
              (economia de {minutosTexto(economia)}, {pct}%)
            </span>
          )}
        </p>
        <p className="mt-1 text-xs text-slate-600">
          {s.mudancas.length === 0
            ? 'O roteiro atual já é o melhor que o cálculo encontrou. Nada a aplicar.'
            : `${s.mudancas.length} atividade(s) mudam de horário ou de técnico (em amarelo).`}
        </p>
        {s.aviso && <p className="mt-1 text-xs font-medium text-amber-700">{s.aviso}</p>}
      </div>

      <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
        {s.porTecnico.map((r) => (
          <section key={r.tecnico.id} className="rounded-xl border border-slate-200 p-3">
            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-800">
              <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: r.tecnico.timeline_color }} />
              {r.tecnico.name}
            </h4>
            <p className="mt-0.5 text-[11px] text-slate-500">
              Sai de: {r.saida} · carro {minutosTexto(r.viagemAntes)} → <b>{minutosTexto(r.viagem)}</b>
            </p>
            {r.linhas.length === 0 ? (
              <p className="mt-2 text-xs text-slate-400">Sem atividades na sugestão.</p>
            ) : (
              <ol className="mt-2 space-y-1.5">
                {r.linhas.map((l) => (
                  <li key={l.atividade.id} className={`rounded-lg px-2.5 py-1.5 text-xs ${l.mudou ? 'bg-amber-50 ring-1 ring-amber-200' : 'bg-slate-50'}`}>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-800">
                        {formatarHora(l.inicio)}–{formatarHora(l.fim)}
                      </span>
                      <span className="ml-auto inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <Car size={11} /> {Math.round(l.viagem)} min
                      </span>
                    </div>
                    <p className="truncate text-slate-700">
                      <b>{l.atividade.ordem?.customer?.name ?? l.atividade.title}</b>
                      {l.atividade.ordem ? ` · OS ${l.atividade.ordem.number}` : ''}
                    </p>
                    {l.atividade.ordem?.local && <p className="truncate text-[11px] text-slate-500">{l.atividade.ordem.local}</p>}
                    {l.mudou && (
                      <p className="text-[11px] font-medium text-amber-700">
                        Antes: {formatarHora(l.inicioAntes)}
                        {l.tecnicoAntes !== r.tecnico.id ? ` com ${nome(l.tecnicoAntes)}` : ''}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>

      {s.foraDoCalculo.length > 0 && (
        <section className="rounded-xl border border-slate-200 p-3">
          <h4 className="text-xs font-bold uppercase tracking-wide text-slate-500">Ficam como estão</h4>
          <ul className="mt-1.5 space-y-1 text-xs text-slate-700">
            {s.foraDoCalculo.map((f) => (
              <li key={f.atividade.id}>
                <b>
                  {hora(f.atividade.scheduled_start!, dia)} · {f.atividade.ordem?.customer?.name ?? f.atividade.title}
                  {f.atividade.ordem ? ` (OS ${f.atividade.ordem.number})` : ''}
                </b>{' '}
                · {nome(f.atividade.employee_id)}: {f.motivo}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function EditorSaida({
  config,
  employeeId,
  aoSalvar,
  aoCancelar,
}: {
  config: ConfigTecnicoRoteiro | undefined;
  employeeId: string;
  aoSalvar: (c: ConfigTecnicoRoteiro) => void;
  aoCancelar: () => void;
}) {
  const [endereco, setEndereco] = useState(config?.saida_lat != null ? (config.saida_endereco ?? '') : '');
  const [inicio, setInicio] = useState((config?.jornada_inicio ?? JORNADA_PADRAO.inicio).slice(0, 5));
  const [fim, setFim] = useState((config?.jornada_fim ?? JORNADA_PADRAO.fim).slice(0, 5));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const salvar = async () => {
    setErro(null);
    setSalvando(true);
    try {
      const texto = endereco.trim();
      let lat: number | null = null;
      let lng: number | null = null;
      if (texto) {
        const mesmo = config?.saida_lat != null && config.saida_endereco === texto;
        const p = mesmo ? { lat: config!.saida_lat!, lng: config!.saida_lng! } : await localizarEndereco(texto);
        if (!p) throw new Error('Endereço não encontrado no mapa. Escreva rua, número, bairro e cidade.');
        lat = p.lat;
        lng = p.lng;
      }
      const novo: ConfigTecnicoRoteiro = {
        employee_id: employeeId,
        saida_endereco: texto || null,
        saida_lat: lat,
        saida_lng: lng,
        jornada_inicio: inicio,
        jornada_fim: fim,
      };
      await salvarConfigRoteiro(novo);
      aoSalvar(novo);
    } catch (e) {
      setErro(e instanceof Error ? e.message : String(e));
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="mt-2 space-y-2 rounded-lg bg-slate-50 p-2.5 text-xs">
      <div className="flex flex-wrap items-end gap-2">
        <label className="min-w-64 flex-1">
          <span className="mb-0.5 block font-semibold text-slate-600">Sai de (em branco = loja)</span>
          <input value={endereco} onChange={(e) => setEndereco(e.target.value)} placeholder="Rua, número, bairro, cidade" className={`${CAMPO} w-full`} />
        </label>
        <label>
          <span className="mb-0.5 block font-semibold text-slate-600">Jornada de</span>
          <input type="time" value={inicio} onChange={(e) => setInicio(e.target.value)} className={CAMPO} />
        </label>
        <label>
          <span className="mb-0.5 block font-semibold text-slate-600">até</span>
          <input type="time" value={fim} onChange={(e) => setFim(e.target.value)} className={CAMPO} />
        </label>
        <button type="button" onClick={aoCancelar} disabled={salvando} className={BOTAO_SEC}>
          Cancelar
        </button>
        <button type="button" onClick={salvar} disabled={salvando || !inicio || !fim} className={BOTAO_PRI}>
          {salvando ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />} Salvar
        </button>
      </div>
      {erro && <p className="font-medium text-rose-600">{erro}</p>}
    </div>
  );
}
