import { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, MessageCircle, PhoneCall, Search, Trash2, X } from 'lucide-react';
import { CartaoNumero, SoEscritorio } from '../components/relatorios/ComponentesRelatorio';
import ClienteDetalhes from '../components/clientes/ClienteDetalhes';
import { useAuth } from '../contexts/useAuth';
import { prepararJanelaWhatsApp } from '../components/placas/regrasPlacas';
import { semAcento } from '../services/clientes';
import {
  NOME_CANAL,
  NOME_RESULTADO,
  contatosDoCliente,
  excluirContatoManutencao,
  listarManutencaoAOferecer,
  mesPorExtenso,
  numeroWhatsApp,
  registrarContatoManutencao,
  textoOfertaManutencao,
  type CanalContato,
  type ClienteManutencao,
  type ContatoManutencao,
  type ResultadoContato,
} from '../services/manutencaoOferecer';

const caixa = 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700';
const POR_PAGINA = 100;
const DIA = 86_400_000;

type Situacao = 'a_contatar' | 'retornar_hoje' | 'aguardando' | 'retornar_depois' | 'agendou' | 'recusou' | 'numero_errado';
type Aba = 'a_contatar' | 'retornar_hoje' | 'aguardando' | 'outros' | 'todos';

/** Hoje no fuso de Niterói, AAAA-MM-DD. */
function hojeLocal(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'America/Sao_Paulo' });
}

function somarDias(dia: string, n: number): string {
  const d = new Date(`${dia}T12:00:00`);
  d.setDate(d.getDate() + n);
  return d.toISOString().slice(0, 10);
}

/** Próximo 1º de abril (início da época fora do calor). */
function proximoAbril(hoje: string): string {
  const [a, m] = hoje.split('-').map(Number);
  return `${m < 4 ? a : a + 1}-04-01`;
}

/**
 * Em que pé está o cliente, pelo último contato. Contato antigo "vence" e o cliente volta para "A contatar":
 * mensagem sem resposta depois de 90 dias, "agendou" (sem OS) depois de 60 e "não quer" depois de 180.
 */
function situacao(c: ClienteManutencao, hoje: string): Situacao {
  if (!c.contato_em || !c.contato_resultado) return 'a_contatar';
  const dias = (Date.parse(`${hoje}T12:00:00`) - Date.parse(c.contato_em)) / DIA;
  switch (c.contato_resultado) {
    case 'retornar':
      return c.contato_retorno && c.contato_retorno <= hoje ? 'retornar_hoje' : 'retornar_depois';
    case 'enviado':
    case 'sem_resposta':
      return dias > 90 ? 'a_contatar' : 'aguardando';
    case 'agendou':
      return dias > 60 ? 'a_contatar' : 'agendou';
    case 'nao_quer':
      return dias > 180 ? 'a_contatar' : 'recusou';
    case 'numero_errado':
      return 'numero_errado';
  }
}

const NOME_SITUACAO: Record<Situacao, string> = {
  a_contatar: 'A contatar',
  retornar_hoje: 'Retornar hoje',
  aguardando: 'Aguardando resposta',
  retornar_depois: 'Retornar depois',
  agendou: 'Agendou',
  recusou: 'Não quer agora',
  numero_errado: 'Número errado',
};

const COR_SITUACAO: Record<Situacao, string> = {
  a_contatar: 'border-blue-100 bg-blue-50 text-blue-700',
  retornar_hoje: 'border-amber-200 bg-amber-50 text-amber-800',
  aguardando: 'border-slate-200 bg-slate-100 text-slate-600',
  retornar_depois: 'border-slate-200 bg-slate-50 text-slate-600',
  agendou: 'border-emerald-100 bg-emerald-50 text-emerald-700',
  recusou: 'border-rose-100 bg-rose-50 text-rose-700',
  numero_errado: 'border-rose-100 bg-rose-50 text-rose-700',
};

const dataBr = (d: string) => d.split('-').reverse().join('/');
const mesAno = (d: string) => `${d.slice(5, 7)}/${d.slice(0, 4)}`;
const tempo = (meses: number) => (meses < 24 ? `há ${meses} meses` : `há ${Math.floor(meses / 12)} anos${meses % 12 ? ` e ${meses % 12} m` : ''}`);

function csv(linhas: ClienteManutencao[], hoje: string): string {
  const q = (v: unknown) => `"${String(v ?? '').replaceAll('"', '""')}"`;
  const cab = ['Cliente', 'Celular', 'Telefone', 'Bairro', 'Cidade', 'Motivo', 'Última manutenção', 'Última instalação', 'Meses', 'Aparelhos (estimado)', 'Situação', 'Último contato', 'Resultado', 'Retornar em', 'Observação'];
  const corpo = linhas.map((c) =>
    [
      c.nome,
      c.celular,
      c.telefone,
      c.bairro,
      c.cidade,
      c.motivo === 'instalacao' ? 'Instalado, sem manutenção' : 'Última manutenção',
      c.ultima_manutencao ? dataBr(c.ultima_manutencao) : '',
      c.ultima_instalacao ? dataBr(c.ultima_instalacao) : '',
      c.meses,
      c.aparelhos ?? '',
      NOME_SITUACAO[situacao(c, hoje)],
      c.contato_em ? new Date(c.contato_em).toLocaleDateString('pt-BR') : '',
      c.contato_resultado ? NOME_RESULTADO[c.contato_resultado] : '',
      c.contato_retorno ? dataBr(c.contato_retorno) : '',
      c.contato_obs,
    ]
      .map(q)
      .join(';'),
  );
  return [cab.map(q).join(';'), ...corpo].join('\r\n');
}

/** Clientes para oferecer manutenção fora da temporada de calor (Relatórios). */
export default function RelatorioManutencao() {
  return (
    <SoEscritorio>
      <Conteudo />
    </SoEscritorio>
  );
}

function Conteudo() {
  const hoje = hojeLocal();
  const [minimo, setMinimo] = useState(12);
  const [maximo, setMaximo] = useState(60);
  const [resposta, setResposta] = useState<{ minimo: number; dados?: ClienteManutencao[]; erro?: string } | null>(null);
  const [aba, setAba] = useState<Aba>('a_contatar');
  const [busca, setBusca] = useState('');
  const [motivo, setMotivo] = useState<'' | 'manutencao' | 'instalacao'>('');
  const [soCelular, setSoCelular] = useState(false);
  const [limite, setLimite] = useState(POR_PAGINA);
  const [registrando, setRegistrando] = useState<ClienteManutencao | null>(null);
  const [clienteAberto, setClienteAberto] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  useEffect(() => {
    let ativo = true;
    listarManutencaoAOferecer(minimo)
      .then((dados) => ativo && setResposta({ minimo, dados }))
      .catch((e) => ativo && setResposta({ minimo, erro: e?.message ?? 'Não foi possível carregar o relatório.' }));
    return () => {
      ativo = false;
    };
  }, [minimo, versao]);

  const carregando = resposta?.minimo !== minimo;
  const dados = useMemo(() => resposta?.dados ?? [], [resposta]);

  // Base = prazo + filtros; as abas contam sobre ela
  const base = useMemo(() => {
    const palavras = semAcento(busca).split(/\s+/).filter(Boolean);
    return dados.filter((c) => {
      if (maximo && c.meses > maximo) return false;
      if (motivo && c.motivo !== motivo) return false;
      if (soCelular && !numeroWhatsApp(c.celular)) return false;
      if (!palavras.length) return true;
      const texto = semAcento(`${c.nome} ${c.bairro ?? ''} ${c.cidade ?? ''} ${c.celular ?? ''} ${c.telefone ?? ''}`);
      return palavras.every((p) => texto.includes(p));
    });
  }, [dados, maximo, motivo, soCelular, busca]);

  const contagem = useMemo(() => {
    const n: Record<Aba, number> = { a_contatar: 0, retornar_hoje: 0, aguardando: 0, outros: 0, todos: base.length };
    for (const c of base) {
      const s = situacao(c, hoje);
      if (s === 'a_contatar' || s === 'retornar_hoje' || s === 'aguardando') n[s] += 1;
      else n.outros += 1;
    }
    return n;
  }, [base, hoje]);

  const linhas = useMemo(
    () =>
      base.filter((c) => {
        if (aba === 'todos') return true;
        const s = situacao(c, hoje);
        if (aba === 'outros') return !['a_contatar', 'retornar_hoje', 'aguardando'].includes(s);
        return s === aba;
      }),
    [base, aba, hoje],
  );

  const comCelular = base.filter((c) => numeroWhatsApp(c.celular)).length;
  const aparelhos = base.reduce((s, c) => s + (c.aparelhos ?? 1), 0);

  /** Atualiza só a linha do cliente com o contato recém-registrado (sem recarregar a lista toda). */
  function aplicarContato(clienteId: string, canal: CanalContato, resultado: ResultadoContato, retorno: string | null, obs: string | null, por: string | null) {
    setResposta((r) =>
      r?.dados
        ? {
            ...r,
            dados: r.dados.map((c) =>
              c.customer_id === clienteId
                ? {
                    ...c,
                    contato_em: new Date().toISOString(),
                    contato_canal: canal,
                    contato_resultado: resultado,
                    contato_retorno: resultado === 'retornar' ? retorno : null,
                    contato_obs: obs?.trim() || null,
                    contato_por: por,
                    contatos: c.contatos + 1,
                  }
                : c,
            ),
          }
        : r,
    );
  }

  const { profile } = useAuth();

  async function enviarWhatsApp(c: ClienteManutencao) {
    const numero = numeroWhatsApp(c.celular);
    if (!numero) return;
    const janela = prepararJanelaWhatsApp();
    try {
      await registrarContatoManutencao({ clienteId: c.customer_id, canal: 'whatsapp', resultado: 'enviado' });
      janela.ir(`https://wa.me/${numero}?text=${encodeURIComponent(textoOfertaManutencao(c))}`);
      aplicarContato(c.customer_id, 'whatsapp', 'enviado', null, null, profile?.full_name ?? null);
      setAviso(`Mensagem aberta para ${c.nome}. Quando o cliente responder, registre o resultado.`);
    } catch (e) {
      janela.cancelar();
      setAviso(e instanceof Error ? e.message : 'Não foi possível registrar o contato.');
    }
  }

  function baixarCsv() {
    const url = URL.createObjectURL(new Blob(['﻿', csv(linhas, hoje)], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `manutencao-a-oferecer-${hoje}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const abas: { id: Aba; rotulo: string }[] = [
    { id: 'a_contatar', rotulo: 'A contatar' },
    { id: 'retornar_hoje', rotulo: 'Retornar hoje' },
    { id: 'aguardando', rotulo: 'Aguardando resposta' },
    { id: 'outros', rotulo: 'Outros' },
    { id: 'todos', rotulo: 'Todos' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Manutenção a oferecer</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Clientes cuja última instalação ou manutenção de ar foi há {minimo} meses ou mais. Ficam de fora os inativos, os com PMOC vigente e
            os que já têm OS de instalação ou manutenção em aberto.
          </p>
        </div>
        <button type="button" onClick={baixarCsv} disabled={!linhas.length || carregando} className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50">
          <Download size={14} /> Baixar planilha (CSV)
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="flex items-center gap-1.5 text-xs text-slate-600">
          Sem serviço há pelo menos
          <select value={minimo} onChange={(e) => { setMinimo(Number(e.target.value)); setLimite(POR_PAGINA); }} className={caixa}>
            {[6, 12, 18, 24, 36].map((m) => (
              <option key={m} value={m}>{m} meses</option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-xs text-slate-600">
          até
          <select value={maximo} onChange={(e) => { setMaximo(Number(e.target.value)); setLimite(POR_PAGINA); }} className={caixa}>
            <option value={24}>2 anos</option>
            <option value={36}>3 anos</option>
            <option value={60}>5 anos</option>
            <option value={0}>sem limite</option>
          </select>
        </label>
        <select value={motivo} onChange={(e) => setMotivo(e.target.value as typeof motivo)} className={caixa} aria-label="Motivo">
          <option value="">Instalação e manutenção</option>
          <option value="manutencao">Só última manutenção</option>
          <option value="instalacao">Só instalados sem manutenção</option>
        </select>
        <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
          <input type="checkbox" checked={soCelular} onChange={(e) => setSoCelular(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
          Só com celular
        </label>
        <div className="relative min-w-56 flex-1">
          <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
          <input
            value={busca}
            onChange={(e) => { setBusca(e.target.value); setLimite(POR_PAGINA); }}
            placeholder="Buscar por nome, bairro, cidade ou telefone"
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pr-3 pl-8 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
          />
        </div>
      </div>

      {resposta?.erro ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">{resposta.erro}</div>
      ) : carregando ? (
        <div className="flex h-60 items-center justify-center text-slate-400">
          <Loader2 className="animate-spin" size={22} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <CartaoNumero rotulo="Clientes" valor={base.length.toLocaleString('pt-BR')} detalhe="com os filtros acima" />
            <CartaoNumero rotulo="Com celular" valor={comCelular.toLocaleString('pt-BR')} detalhe="dá para mandar WhatsApp" />
            <CartaoNumero rotulo="Aparelhos (estimado)" valor={aparelhos.toLocaleString('pt-BR')} detalhe="pelas vendas; sem venda conta 1" />
            <CartaoNumero rotulo="Retornar hoje" valor={contagem.retornar_hoje.toLocaleString('pt-BR')} detalhe="pediram para ligar depois" />
          </div>

          {aviso && (
            <div className="flex items-start justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50 px-4 py-2.5 text-xs text-blue-800">
              <span>{aviso}</span>
              <button type="button" onClick={() => setAviso(null)} aria-label="Fechar aviso" className="text-blue-500 hover:text-blue-700">
                <X size={14} />
              </button>
            </div>
          )}

          <div className="flex flex-wrap gap-1.5" role="tablist">
            {abas.map((a) => (
              <button
                key={a.id}
                type="button"
                role="tab"
                aria-selected={aba === a.id}
                onClick={() => { setAba(a.id); setLimite(POR_PAGINA); }}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  aba === a.id ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                {a.rotulo} <span className="ml-0.5 font-normal opacity-70">{contagem[a.id].toLocaleString('pt-BR')}</span>
              </button>
            ))}
          </div>

          {linhas.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">Nenhum cliente nesta lista.</div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-[11px] font-semibold text-slate-500 uppercase">
                  <tr>
                    <th className="px-3 py-2.5">Cliente</th>
                    <th className="px-3 py-2.5">Último serviço de ar</th>
                    <th className="px-3 py-2.5 text-right">Aparelhos</th>
                    <th className="px-3 py-2.5">Contato</th>
                    <th className="px-3 py-2.5" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {linhas.slice(0, limite).map((c) => {
                    const s = situacao(c, hoje);
                    const zap = numeroWhatsApp(c.celular);
                    return (
                      <tr key={c.customer_id} className="align-top">
                        <td className="px-3 py-2.5">
                          <button type="button" onClick={() => setClienteAberto(c.customer_id)} className="text-left font-semibold text-slate-800 hover:text-blue-700 hover:underline">
                            {c.nome}
                          </button>
                          <p className="text-[11px] text-slate-500">
                            {[c.bairro, c.cidade].filter(Boolean).join(' · ') || 'Sem endereço'}
                            {' · '}
                            {c.celular || c.telefone || 'sem telefone'}
                          </p>
                        </td>
                        <td className="px-3 py-2.5">
                          <p className="font-medium text-slate-800">
                            {c.motivo === 'instalacao' ? 'Instalado em ' : 'Manutenção em '}
                            {mesAno(c.referencia)} <span className="text-xs font-normal text-slate-500">({tempo(c.meses)})</span>
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {c.motivo === 'instalacao' ? 'Sem manutenção depois da instalação' : c.ultima_instalacao ? `Instalação em ${mesAno(c.ultima_instalacao)}` : 'Instalação não registrada'}
                            {c.ultimo_atendimento && c.ultimo_atendimento > c.referencia ? ` · outro atendimento em ${mesAno(c.ultimo_atendimento)}` : ''}
                          </p>
                        </td>
                        <td className="px-3 py-2.5 text-right text-slate-700">{c.aparelhos ? `≈ ${c.aparelhos}` : '—'}</td>
                        <td className="px-3 py-2.5">
                          <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold ${COR_SITUACAO[s]}`}>{NOME_SITUACAO[s]}</span>
                          {c.contato_em && c.contato_resultado && (
                            <p className="mt-0.5 text-[11px] text-slate-500" title={c.contato_obs ?? undefined}>
                              {NOME_RESULTADO[c.contato_resultado]} em {new Date(c.contato_em).toLocaleDateString('pt-BR')}
                              {c.contato_por ? ` por ${c.contato_por.split(' ')[0]}` : ''}
                              {c.contato_resultado === 'retornar' && c.contato_retorno ? ` · retornar em ${dataBr(c.contato_retorno)}` : ''}
                              {c.contato_obs ? ` · ${c.contato_obs}` : ''}
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          {zap && (
                            <button
                              type="button"
                              onClick={() => void enviarWhatsApp(c)}
                              className="mr-1.5 inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                            >
                              <MessageCircle size={13} /> WhatsApp
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setRegistrando(c)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            <PhoneCall size={13} /> Registrar contato
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {linhas.length > limite && (
                <div className="border-t border-slate-100 p-3 text-center">
                  <button type="button" onClick={() => setLimite((l) => l + POR_PAGINA)} className="text-xs font-semibold text-blue-700 hover:underline">
                    Mostrar mais ({(linhas.length - limite).toLocaleString('pt-BR')} restantes)
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      )}

      {registrando && (
        <RegistrarContatoModal
          cliente={registrando}
          hoje={hoje}
          aoFechar={() => setRegistrando(null)}
          aoApagar={() => setVersao((v) => v + 1)}
          aoRegistrar={(canal, resultado, retorno, obs) => {
            aplicarContato(registrando.customer_id, canal, resultado, retorno, obs, profile?.full_name ?? null);
            setRegistrando(null);
          }}
        />
      )}

      {clienteAberto && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50 pb-10">
          <ClienteDetalhes clienteId={clienteAberto} onFechar={() => setClienteAberto(null)} onSalvo={() => {}} />
        </div>
      )}
    </div>
  );
}

const RESULTADOS: ResultadoContato[] = ['agendou', 'retornar', 'sem_resposta', 'nao_quer', 'numero_errado', 'enviado'];

function RegistrarContatoModal({
  cliente,
  hoje,
  aoFechar,
  aoRegistrar,
  aoApagar,
}: {
  cliente: ClienteManutencao;
  hoje: string;
  aoFechar: () => void;
  /** Um contato foi apagado: a lista recarrega para mostrar o último que sobrou. */
  aoApagar: () => void;
  aoRegistrar: (canal: CanalContato, resultado: ResultadoContato, retorno: string | null, obs: string | null) => void;
}) {
  const { profile } = useAuth();
  const [canal, setCanal] = useState<CanalContato>(cliente.contato_canal === 'whatsapp' ? 'whatsapp' : 'telefone');
  const [resultado, setResultado] = useState<ResultadoContato | null>(null);
  const [retorno, setRetorno] = useState('');
  const [obs, setObs] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [historico, setHistorico] = useState<ContatoManutencao[] | null>(null);

  useEffect(() => {
    let ativo = true;
    contatosDoCliente(cliente.customer_id)
      .then((h) => ativo && setHistorico(h))
      .catch(() => ativo && setHistorico([]));
    return () => {
      ativo = false;
    };
  }, [cliente.customer_id]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [aoFechar]);

  async function salvar(e: React.FormEvent) {
    e.preventDefault();
    if (!resultado) return setErro('Escolha o resultado do contato.');
    if (resultado === 'retornar' && !retorno) return setErro('Informe quando retornar.');
    setSalvando(true);
    setErro(null);
    try {
      await registrarContatoManutencao({ clienteId: cliente.customer_id, canal, resultado, retorno: resultado === 'retornar' ? retorno : null, obs });
      aoRegistrar(canal, resultado, resultado === 'retornar' ? retorno : null, obs);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível registrar.');
      setSalvando(false);
    }
  }

  async function apagar(h: ContatoManutencao) {
    if (!window.confirm('Apagar este registro de contato?')) return;
    try {
      await excluirContatoManutencao(h.id);
      setHistorico((lista) => (lista ?? []).filter((x) => x.id !== h.id));
      aoApagar();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível apagar.');
    }
  }

  const atalhos = [
    { rotulo: 'Em 7 dias', dia: somarDias(hoje, 7) },
    { rotulo: 'Em 30 dias', dia: somarDias(hoje, 30) },
    { rotulo: `Em abril (${mesPorExtenso(proximoAbril(hoje))})`, dia: proximoAbril(hoje) },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" onClick={aoFechar}>
      <form onSubmit={salvar} onClick={(e) => e.stopPropagation()} className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl bg-white shadow-xl">
        <div className="flex items-start justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-base font-bold text-slate-800">Registrar contato</h3>
            <p className="text-xs text-slate-500">
              {cliente.nome} · {cliente.celular || cliente.telefone || 'sem telefone'}
            </p>
          </div>
          <button type="button" onClick={aoFechar} className="text-slate-400 hover:text-slate-600" aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-5 py-4">
          <div>
            <span className="block text-xs font-semibold text-slate-700">Por onde</span>
            <div className="mt-1.5 flex gap-1.5">
              {(Object.keys(NOME_CANAL) as CanalContato[]).map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={canal === k}
                  onClick={() => setCanal(k)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${canal === k ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                >
                  {NOME_CANAL[k]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700">Resultado</span>
            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              {RESULTADOS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-pressed={resultado === k}
                  onClick={() => setResultado(k)}
                  className={`rounded-lg border px-3 py-2 text-left text-xs font-semibold ${resultado === k ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}
                >
                  {NOME_RESULTADO[k]}
                </button>
              ))}
            </div>
            {resultado === 'agendou' && (
              <p className="mt-1.5 text-[11px] text-slate-500">Crie a OS na Linha do Tempo: com a OS em aberto, o cliente sai desta lista.</p>
            )}
          </div>

          {resultado === 'retornar' && (
            <div>
              <label htmlFor="mo-retorno" className="block text-xs font-semibold text-slate-700">Retornar em</label>
              <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                <input
                  id="mo-retorno"
                  type="date"
                  min={hoje}
                  value={retorno}
                  onChange={(e) => setRetorno(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-blue-500 focus:outline-none"
                />
                {atalhos.map((a) => (
                  <button key={a.rotulo} type="button" onClick={() => setRetorno(a.dia)} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-50">
                    {a.rotulo}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label htmlFor="mo-obs" className="block text-xs font-semibold text-slate-700">Observação (opcional)</label>
            <textarea
              id="mo-obs"
              rows={2}
              maxLength={1000}
              value={obs}
              onChange={(e) => setObs(e.target.value)}
              placeholder="Ex.: tem 3 aparelhos, prefere sábado de manhã"
              className="mt-1.5 block w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
          </div>

          {erro && <p className="text-xs text-rose-600">{erro}</p>}

          <div>
            <span className="block text-xs font-semibold text-slate-700">Contatos anteriores</span>
            {historico === null ? (
              <p className="mt-1.5 text-xs text-slate-400">Carregando…</p>
            ) : historico.length === 0 ? (
              <p className="mt-1.5 text-xs text-slate-400">Nenhum contato registrado.</p>
            ) : (
              <ul className="mt-1.5 divide-y divide-slate-100 rounded-xl border border-slate-100">
                {historico.map((h) => (
                  <li key={h.id} className="flex items-start justify-between gap-2 px-3 py-2 text-xs">
                    <div>
                      <p className="font-semibold text-slate-700">
                        {NOME_RESULTADO[h.result]} <span className="font-normal text-slate-500">· {NOME_CANAL[h.channel]}</span>
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {new Date(h.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                        {h.created_by_name ? ` · ${h.created_by_name}` : ''}
                        {h.return_on ? ` · retornar em ${dataBr(h.return_on)}` : ''}
                      </p>
                      {h.notes && <p className="mt-0.5 text-slate-600">{h.notes}</p>}
                    </div>
                    {(profile?.role === 'admin' || h.created_by === profile?.id) && (
                      <button type="button" onClick={() => void apagar(h)} aria-label="Apagar contato" className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                        <Trash2 size={13} />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">
          <button type="button" onClick={aoFechar} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
            Cancelar
          </button>
          <button type="submit" disabled={salvando} className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
            {salvando ? 'Salvando…' : 'Registrar'}
          </button>
        </div>
      </form>
    </div>
  );
}
