import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Check, ClipboardList, ExternalLink, History, MailWarning, Tag as IconeEtiqueta, X } from 'lucide-react';
import { clienteTemEmail } from '../../services/clientes';
import {
  buscarOrdem,
  listarEnderecosDoCliente,
  listarTecnicos,
  listarTipos,
  motivoClienteTravado,
  salvarOrdem,
  type OrdemDetalhe,
} from '../../services/ordens';
import type {
  Customer,
  CustomerAddress,
  Employee,
  ServiceOrderPriority,
  ServiceOrderStatus,
  ServiceType,
  Tag,
} from '../../types/fsm';
import { useAuth } from '../../contexts/useAuth';
import { definirEtiquetasOrdem } from '../../services/etiquetas';
import ClienteDetalhes from '../clientes/ClienteDetalhes';
import EtiquetaChip from '../etiquetas/EtiquetaChip';
import SeletorEtiquetas from '../etiquetas/SeletorEtiquetas';
import { STATUS_OS, formatarDataHora, rotuloEndereco } from '../../utils/ordens';
import { formatarTelefone } from '../../utils/telefone';
import AnexosOS from './AnexosOS';
import AtividadesOS from './AtividadesOS';
import ComentariosOS from './ComentariosOS';
import HistoricoAtendimentosOS from './HistoricoAtendimentosOS';
import AvaliacaoOS from '../avaliacoes/AvaliacaoOS';
import SeletorCliente from './SeletorCliente';
import FormulariosDaOrdem from '../formularios/FormulariosDaOrdem';
import NaOficinaOS from '../oficina/NaOficinaOS';
import { ComercialDaOS } from '../vendas/ComercialLigado';
import { podeVender } from '../../utils/acessoVendas';
import { temModulo } from '../../config/instalacao';
import { useTelaAjuda } from '../../ajuda/contextoAjuda';

interface OrdemDetalhesProps {
  ordemId: string | 'nova';
  onFechar: () => void;
  onSalvo: (id: string) => void;
}

const INPUT =
  'mt-1.5 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none';

export default function OrdemDetalhes({ ordemId, onFechar, onSalvo }: OrdemDetalhesProps) {
  const nova = ordemId === 'nova';
  const { profile } = useAuth();
  useTelaAjuda('os');
  // Atalho para o cadastro do cliente: só admin e escritório
  const podeAbrirCliente = profile?.role === 'admin' || profile?.role === 'escritorio';
  const [clienteAberto, setClienteAberto] = useState(false);
  const [carregando, setCarregando] = useState(!nova);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [sucesso, setSucesso] = useState(false);

  const [ordem, setOrdem] = useState<OrdemDetalhe | null>(null);
  const [tipos, setTipos] = useState<ServiceType[]>([]);
  const [tecnicos, setTecnicos] = useState<Pick<Employee, 'id' | 'name' | 'active' | 'role'>[]>([]);
  const [enderecos, setEnderecos] = useState<CustomerAddress[]>([]);

  const [cliente, setCliente] = useState<{ id: string; name: string; phone: string | null } | null>(null);
  const [enderecoId, setEnderecoId] = useState('');
  const [tipoId, setTipoId] = useState('');
  const [status, setStatus] = useState<ServiceOrderStatus>('agendada');
  const [prioridade, setPrioridade] = useState<ServiceOrderPriority>('normal');
  const [prazo, setPrazo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [notasInternas, setNotasInternas] = useState('');
  const [motivoCancelamento, setMotivoCancelamento] = useState('');
  // OS existente grava na hora; OS nova grava junto com o primeiro "Salvar"
  const [etiquetas, setEtiquetas] = useState<Tag[]>([]);
  const [seletorEtiquetasAberto, setSeletorEtiquetasAberto] = useState(false);
  const [historicoAberto, setHistoricoAberto] = useState(false);
  // OS existente: por que o cliente não pode ser trocado ('carregando' enquanto confere; null = pode trocar)
  const [travaCliente, setTravaCliente] = useState<string | null>('carregando');

  const tecnicosPorTask = useMemo(() => {
    const mapa: Record<string, string> = {};
    for (const t of ordem?.tasks || []) {
      if (t.employee?.name) mapa[t.id] = t.employee.name;
    }
    return mapa;
  }, [ordem?.tasks]);

  const preencher = useCallback((o: OrdemDetalhe) => {
    setOrdem(o);
    setCliente(o.customer);
    setEnderecoId(o.address_id ?? '');
    setTipoId(o.service_type_id);
    setStatus(o.status);
    setPrioridade(o.priority);
    setPrazo(o.due_date ?? '');
    setDescricao(o.description ?? '');
    setNotasInternas(o.internal_notes ?? '');
    setMotivoCancelamento(o.cancel_reason ?? '');
    setEtiquetas(o.etiquetas);
  }, []);

  // Tipos e técnicos: uma vez
  useEffect(() => {
    Promise.all([listarTipos(), listarTecnicos()])
      .then(([t, e]) => {
        setTipos(t);
        setTecnicos(e);
      })
      .catch((e: unknown) => {
        console.error('Erro ao carregar tipos e técnicos:', e);
        setErro('Não foi possível carregar os tipos de OS e os técnicos.');
      });
  }, []);

  // OS existente
  useEffect(() => {
    if (nova) return;
    let ativo = true;
    buscarOrdem(ordemId)
      .then((o) => {
        if (!ativo) return;
        if (!o) {
          setErro('OS não encontrada (ou sem permissão para vê-la).');
          return;
        }
        preencher(o);
      })
      .catch((e: unknown) => {
        console.error('Erro ao buscar OS:', e);
        if (ativo) setErro('Não foi possível carregar a OS.');
      })
      .finally(() => {
        if (ativo) setCarregando(false);
      });
    return () => {
      ativo = false;
    };
  }, [ordemId, nova, preencher]);

  // Troca do cliente: só OS agendada, não iniciada e sem vínculo com outros módulos
  useEffect(() => {
    if (nova || !ordem) return;
    let ativo = true;
    motivoClienteTravado(ordem)
      .then((m) => ativo && setTravaCliente(m))
      .catch(() => ativo && setTravaCliente('Não foi possível conferir se o cliente pode ser trocado.'));
    return () => {
      ativo = false;
    };
  }, [nova, ordem]);

  // Endereços do cliente escolhido
  const clienteId = cliente?.id ?? null;
  const clienteTrocado = !nova && !!ordem && clienteId !== ordem.customer_id;
  useEffect(() => {
    // Ao limpar o cliente, escolherCliente() já esvazia a lista de endereços
    if (!clienteId) return;
    let ativo = true;
    listarEnderecosDoCliente(clienteId)
      .then((lista) => {
        if (!ativo) return;
        setEnderecos(lista);
        // Cliente novo na OS (ou trocado): já sugere o endereço principal
        setEnderecoId((atual) => atual || (nova || clienteTrocado ? (lista.find((e) => e.is_primary)?.id ?? '') : ''));
      })
      .catch((e: unknown) => console.error('Erro ao buscar endereços:', e));
    return () => {
      ativo = false;
    };
  }, [clienteId, nova, clienteTrocado]);

  // Cliente sem e-mail não recebe o pedido de avaliação automático: aviso para o escritório pedir o e-mail.
  // Confere de novo ao fechar o cadastro do cliente (o contato é gravado lá na hora).
  const [semEmail, setSemEmail] = useState(false);
  useEffect(() => {
    if (!clienteId || !podeAbrirCliente || clienteAberto) return;
    let ativo = true;
    clienteTemEmail(clienteId)
      .then((tem) => ativo && setSemEmail(!tem))
      .catch(() => ativo && setSemEmail(false)); // na dúvida, não mostra o aviso
    return () => {
      ativo = false;
    };
  }, [clienteId, podeAbrirCliente, clienteAberto]);

  const recarregar = async () => {
    if (nova) return;
    const o = await buscarOrdem(ordemId);
    if (o) setOrdem(o);
  };

  const aplicarEtiquetas = async (novas: Tag[]) => {
    if (!nova) await definirEtiquetasOrdem(ordemId, novas.map((t) => t.id));
    setEtiquetas(novas);
    setSeletorEtiquetasAberto(false);
  };

  const removerEtiqueta = async (id: string) => {
    setErro(null);
    try {
      await aplicarEtiquetas(etiquetas.filter((t) => t.id !== id));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível remover a etiqueta.');
    }
  };

  const escolherCliente = (c: Customer | null) => {
    setCliente(c ? { id: c.id, name: c.name, phone: c.phone } : null);
    setEnderecoId('');
    setEnderecos([]);
  };

  const handleSalvar = async (e?: FormEvent) => {
    e?.preventDefault();
    setErro(null);
    if (!cliente) return setErro('Escolha o cliente.');
    if (!tipoId) return setErro('Escolha o tipo de OS.');
    if (status === 'cancelada' && !motivoCancelamento.trim()) return setErro('Informe o motivo do cancelamento.');

    setSalvando(true);
    try {
      const id = await salvarOrdem({
        id: nova ? undefined : ordemId,
        customer_id: cliente.id,
        address_id: enderecoId || null,
        service_type_id: tipoId,
        status,
        priority: prioridade,
        description: descricao,
        internal_notes: notasInternas,
        due_date: prazo,
        cancel_reason: motivoCancelamento,
        completed_at: ordem?.completed_at,
        cancelled_at: ordem?.cancelled_at,
      });
      if (nova && etiquetas.length > 0) await definirEtiquetasOrdem(id, etiquetas.map((t) => t.id));
      setSucesso(true);
      setTimeout(() => setSucesso(false), 2500);
      if (!nova) await recarregar();
      onSalvo(id);
    } catch (err) {
      console.error('Erro ao salvar OS:', err);
      setErro(err instanceof Error ? err.message : 'Erro ao salvar a OS.');
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) {
    return (
      <div className="flex h-96 w-full items-center justify-center">
        <div className="flex flex-col items-center gap-2 text-slate-500">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-blue-600" />
          <span className="text-sm font-medium">Carregando OS...</span>
        </div>
      </div>
    );
  }

  const tipoAtual = tipos.find((t) => t.id === tipoId);
  const tiposVisiveis = tipos.filter((t) => t.active || t.id === tipoId);

  return (
    <div className="min-h-screen bg-slate-50/50 pb-16">
      <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-6 py-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-50 text-blue-600">
            <ClipboardList size={18} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              {nova ? 'Nova OS' : `OS ${ordem?.number ?? ''}`}
            </h1>
            {ordem && (
              <span className="text-xs italic text-slate-500">
                Aberta em {formatarDataHora(ordem.opened_at)}
                {(ordem.criador?.full_name || ordem.field_control_created_by) &&
                  ` por ${ordem.criador?.full_name || ordem.field_control_created_by}`}
                {ordem.field_control_id ? ' · importada do Field Control' : ''}
              </span>
            )}
            {ordem && (
              <button
                type="button"
                onClick={() => setHistoricoAberto(true)}
                className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
              >
                <History size={13} /> Histórico de atendimentos
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          {sucesso && (
            <span className="flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-600">
              <Check size={14} /> Salvo com sucesso!
            </span>
          )}
          <button
            type="button"
            onClick={() => handleSalvar()}
            disabled={salvando}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-50"
          >
            {salvando ? 'Salvando...' : 'Salvar'}
          </button>
          <button
            type="button"
            onClick={onFechar}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="Fechar"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {semEmail && cliente && (
        <div className="mx-auto mt-6 max-w-5xl px-6">
        <div
          role="alert"
          className="flex flex-col gap-4 rounded-2xl border-2 border-amber-400 bg-amber-50 p-5 shadow-sm sm:flex-row sm:items-center"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-400 text-white">
            <MailWarning size={26} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold text-amber-900">Cliente sem e-mail cadastrado</p>
            <p className="mt-0.5 text-sm text-amber-800">
              Peça o e-mail ao cliente. Sem ele, o pedido de avaliação não é enviado automaticamente quando a OS for concluída.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setClienteAberto(true)}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-amber-600"
          >
            <ExternalLink size={16} /> Cadastrar e-mail
          </button>
        </div>
        </div>
      )}

      {erro && (
        <div className="mx-6 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {erro}
        </div>
      )}

      <div className="mx-auto mt-6 max-w-5xl space-y-6 px-6">
        <form onSubmit={handleSalvar} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <div>
            <span className="block text-xs font-medium text-slate-700">Etiquetas</span>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              {etiquetas.map((t) => (
                <EtiquetaChip key={t.id} etiqueta={t} onRemover={() => removerEtiqueta(t.id)} />
              ))}
              <button
                type="button"
                onClick={() => setSeletorEtiquetasAberto(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-blue-400 bg-white px-3 py-1 text-xs font-medium text-blue-600 transition hover:bg-blue-50"
              >
                <IconeEtiqueta size={13} />
                {etiquetas.length ? 'Alterar' : 'Adicionar etiqueta'}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="block text-xs font-medium text-slate-700">Cliente *</span>
                {podeAbrirCliente && cliente && (
                  <button
                    type="button"
                    onClick={() => setClienteAberto(true)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline"
                  >
                    <ExternalLink size={12} /> Abrir cadastro do cliente
                  </button>
                )}
              </div>
              {/* OS existente: só troca o cliente se estiver agendada, sem atividade iniciada e sem vínculo com outros módulos */}
              <SeletorCliente valor={cliente} onChange={escolherCliente} desabilitado={!nova && travaCliente !== null} />
              {!nova && travaCliente && travaCliente !== 'carregando' && ordem?.status === 'agendada' && (
                <p className="mt-1 text-xs text-slate-500">Cliente não pode ser trocado: {travaCliente}</p>
              )}
              {clienteTrocado && (
                <p className="mt-1 text-xs font-medium text-amber-700">
                  Cliente trocado (antes: {ordem?.customer?.name ?? 'sem nome'}). Confira o endereço e clique em Salvar.
                </p>
              )}
            </div>

            <div>
              <label htmlFor="os-end" className="block text-xs font-medium text-slate-700">Endereço do atendimento</label>
              <select
                id="os-end"
                value={enderecoId}
                onChange={(e) => setEnderecoId(e.target.value)}
                disabled={!cliente}
                className={INPUT}
              >
                <option value="">{cliente ? 'Sem endereço definido' : 'Escolha o cliente primeiro'}</option>
                {enderecos
                  .filter((e) => e.active || e.id === enderecoId)
                  .map((e) => (
                    <option key={e.id} value={e.id}>{rotuloEndereco(e)}</option>
                  ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <label htmlFor="os-tipo" className="block text-xs font-medium text-slate-700">Tipo de OS *</label>
              <select id="os-tipo" value={tipoId} onChange={(e) => setTipoId(e.target.value)} className={INPUT}>
                <option value="">Escolha...</option>
                {tiposVisiveis.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="os-status" className="block text-xs font-medium text-slate-700">Situação</label>
              <select id="os-status" value={status} onChange={(e) => setStatus(e.target.value as ServiceOrderStatus)} className={INPUT}>
                {STATUS_OS.map((s) => (
                  <option key={s.valor} value={s.valor}>{s.rotulo}</option>
                ))}
              </select>
            </div>
            {/* No lugar da Prioridade (pedido do usuário, 2026-11-16): telefone do contato principal, só leitura; muda no cadastro do cliente */}
            <div>
              <span className="block text-xs font-medium text-slate-700">Telefone do cliente</span>
              <div className="mt-1.5 flex min-h-[38px] items-center rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 select-all">
                {cliente?.phone ? formatarTelefone(cliente.phone) : <span className="text-slate-400">{cliente ? 'Sem telefone' : '—'}</span>}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <div>
              <label htmlFor="os-prazo" className="block text-xs font-medium text-slate-700">Prazo</label>
              <input id="os-prazo" type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} className={INPUT} />
            </div>
            {status === 'cancelada' && (
              <div className="sm:col-span-3">
                <label htmlFor="os-cancel" className="block text-xs font-medium text-slate-700">Motivo do cancelamento *</label>
                <input id="os-cancel" type="text" value={motivoCancelamento} onChange={(e) => setMotivoCancelamento(e.target.value)} className={INPUT} />
              </div>
            )}
          </div>

          <div>
            <label htmlFor="os-desc" className="block text-xs font-medium text-slate-700">Solicitação do cliente / descrição</label>
            <textarea id="os-desc" rows={3} value={descricao} onChange={(e) => setDescricao(e.target.value)} className={INPUT} />
          </div>

          <div>
            <label htmlFor="os-notas" className="block text-xs font-medium text-slate-700">Observações internas (só o escritório)</label>
            <textarea id="os-notas" rows={2} value={notasInternas} onChange={(e) => setNotasInternas(e.target.value)} className={INPUT} />
          </div>
        </form>

        {nova ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white px-4 py-3 text-xs text-slate-500">
            Salve a OS para poder criar atividades e agendar técnicos.
          </p>
        ) : (
          ordem && (
            <>
              {podeAbrirCliente && temModulo('oficina') && <NaOficinaOS ordemId={ordem.id} onAlterado={recarregar} />}
              <AtividadesOS
                ordemId={ordem.id}
                clienteId={ordem.customer_id}
                clienteNome={cliente?.name}
                tituloPadrao={tipoAtual?.name ?? ordem.service_type?.name ?? 'Atividade'}
                duracaoPadrao={tipoAtual?.default_duration_minutes ?? 60}
                atividades={ordem.tasks}
                tecnicos={tecnicos}
                onAlterado={recarregar}
              />
              <FormulariosDaOrdem
                ordemId={ordem.id}
                ordemNumero={ordem.number}
                clienteNome={ordem.customer?.name}
                tecnicosNomesPorTask={tecnicosPorTask}
              />
              {podeVender(profile) && <ComercialDaOS ordemId={ordem.id} />}
              <AnexosOS ordemId={ordem.id} anexos={ordem.attachments} onAlterado={recarregar} />
              <ComentariosOS ordemId={ordem.id} />
              <AvaliacaoOS
                ordemId={ordem.id}
                numero={ordem.number}
                status={ordem.status}
                clienteId={ordem.customer_id}
                clienteNome={ordem.customer?.name ?? null}
              />
            </>
          )
        )}
      </div>

      {clienteAberto && podeAbrirCliente && cliente && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50 pb-10">
          <ClienteDetalhes
            clienteId={cliente.id}
            onFechar={() => setClienteAberto(false)}
            // O nome pode ter mudado: atualiza o cliente mostrado na OS (sem mexer no que foi digitado nos demais campos)
            onSalvo={() => {
              void buscarOrdem(ordemId).then((o) => {
                if (!o) return;
                setOrdem(o);
                setCliente(o.customer);
              });
            }}
          />
        </div>
      )}

      {historicoAberto && ordem && (
        <HistoricoAtendimentosOS
          clienteId={ordem.customer_id}
          clienteNome={ordem.customer?.name ?? null}
          ordemOrigemId={ordem.id}
          ordemOrigemNumero={ordem.number}
          onVoltar={() => setHistoricoAberto(false)}
        />
      )}

      {seletorEtiquetasAberto && (
        <SeletorEtiquetas
          titulo={nova ? 'Etiquetas da nova OS' : `Etiquetas da OS ${ordem?.number ?? ''}`}
          selecionadas={etiquetas}
          onConfirmar={aplicarEtiquetas}
          onFechar={() => setSeletorEtiquetasAberto(false)}
        />
      )}
    </div>
  );
}
