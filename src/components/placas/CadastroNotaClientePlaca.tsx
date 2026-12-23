import { useEffect, useState } from 'react';
import { CheckCircle2, Link2, Loader2, Search, Unlink, UserPlus } from 'lucide-react';
import ClienteDetalhes from '../clientes/ClienteDetalhes';
import { listarClientes, type ClienteLista } from '../../services/clientes';
import { formatarDocumento } from '../../utils/documento';
import { formatarTelefone } from '../../utils/telefone';
import {
  criarCadastroClientePlaca,
  ligarClientePlaca,
  sugestoesClientePlaca,
  type SugestaoClientePlaca,
} from './fonteDeDados';

interface CadastroNotaClientePlacaProps {
  /** Cliente de placas (técnico parceiro ou cliente final). */
  clientePlacas: { id: string; name: string; customer_id?: string | null; customer_name?: string | null };
  podeEditar: boolean;
  /** Ligou, desligou, criou ou completou o cadastro: recarregue quem mostra o cliente. */
  onAlterado: () => void;
}

/**
 * "Cadastro para a nota fiscal": liga o cliente de placas a um cliente do cadastro geral (Clientes), onde ficam
 * CPF/CNPJ, endereço com CEP e e-mail. A venda da placa usa esse cliente e a NFS-e sai identificada.
 */
export default function CadastroNotaClientePlaca({ clientePlacas, podeEditar, onAlterado }: CadastroNotaClientePlacaProps) {
  const ligado = !!clientePlacas.customer_id;
  const [sugestoes, setSugestoes] = useState<SugestaoClientePlaca[]>([]);
  const [carregandoSugestoes, setCarregandoSugestoes] = useState(false);
  const [termo, setTermo] = useState('');
  const [resultados, setResultados] = useState<ClienteLista[] | null>(null);
  const [buscando, setBuscando] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [clienteAberto, setClienteAberto] = useState<string | null>(null);

  useEffect(() => {
    if (ligado || !podeEditar) return;
    let ativo = true;
    Promise.resolve()
      .then(() => {
        if (ativo) setCarregandoSugestoes(true);
        return sugestoesClientePlaca(clientePlacas.id);
      })
      .then((lista) => {
        if (ativo) setSugestoes(lista);
      })
      .catch(() => {
        if (ativo) setSugestoes([]);
      })
      .finally(() => {
        if (ativo) setCarregandoSugestoes(false);
      });
    return () => {
      ativo = false;
    };
  }, [clientePlacas.id, ligado, podeEditar]);

  const executar = async (acao: () => Promise<void>) => {
    setErro(null);
    setSalvando(true);
    try {
      await acao();
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível concluir.');
    } finally {
      setSalvando(false);
    }
  };

  const ligar = (customerId: string) =>
    executar(async () => {
      await ligarClientePlaca(clientePlacas.id, customerId);
      setResultados(null);
      setTermo('');
      onAlterado();
    });

  const desligar = () =>
    executar(async () => {
      await ligarClientePlaca(clientePlacas.id, null);
      onAlterado();
    });

  const criar = () =>
    executar(async () => {
      const id = await criarCadastroClientePlaca(clientePlacas.id);
      onAlterado();
      setClienteAberto(id); // abre o cadastro para completar endereço com CEP, CPF/CNPJ e e-mail
    });

  const buscar = async () => {
    const t = termo.trim();
    if (t.length < 2) return;
    setErro(null);
    setBuscando(true);
    try {
      const pagina = await listarClientes(t, 'ativos', 0);
      setResultados(pagina.itens.slice(0, 10));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível buscar.');
    } finally {
      setBuscando(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 text-xs">
      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">Cadastro para a nota fiscal</h4>

      {ligado ? (
        <div className="space-y-2">
          <p className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-emerald-950">
            <CheckCircle2 size={15} className="mt-px shrink-0 text-emerald-600" aria-hidden="true" />
            <span>
              Ligado ao cadastro de Clientes: <strong>{clientePlacas.customer_name ?? 'cliente'}</strong>. A NFS-e usa o CPF/CNPJ, o
              endereço e o e-mail de lá.
            </span>
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setClienteAberto(clientePlacas.customer_id ?? null)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800"
            >
              Abrir cadastro (endereço, CPF/CNPJ, e-mail)
            </button>
            {podeEditar && (
              <button
                type="button"
                disabled={salvando}
                onClick={() => void desligar()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
              >
                <Unlink size={13} aria-hidden="true" />
                Desligar
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-950">
            Sem cadastro completo. Ligue a um cliente de <strong>Clientes</strong> (ou crie um) para a NFS-e sair com CPF/CNPJ,
            endereço com CEP e e-mail.
          </p>

          {podeEditar && (
            <>
              {carregandoSugestoes ? (
                <p className="flex items-center gap-2 text-slate-500">
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" /> Procurando no cadastro...
                </p>
              ) : (
                sugestoes.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="font-semibold text-slate-700">Pode ser este cliente do cadastro:</p>
                    <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                      {sugestoes.map((s) => (
                        <li key={s.customer_id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-slate-900">{s.nome}</p>
                            <p className="text-slate-500">
                              {[s.telefone ? formatarTelefone(s.telefone) : null, s.documento ? formatarDocumento(s.documento, s.documento.length === 11 ? 'PF' : 'PJ') : null, s.endereco]
                                .filter(Boolean)
                                .join(' · ')}{' '}
                              <span className="text-slate-400">({s.motivo})</span>
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={salvando}
                            onClick={() => void ligar(s.customer_id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-60"
                          >
                            <Link2 size={12} aria-hidden="true" />
                            Ligar
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )
              )}

              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-[200px] flex-1">
                  <label className="mb-1 block font-semibold text-slate-700" htmlFor={`busca-cad-${clientePlacas.id}`}>
                    Buscar no cadastro de Clientes
                  </label>
                  <input
                    id={`busca-cad-${clientePlacas.id}`}
                    type="search"
                    value={termo}
                    onChange={(e) => setTermo(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        void buscar();
                      }
                    }}
                    placeholder="Nome, telefone ou CPF/CNPJ"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm"
                  />
                </div>
                <button
                  type="button"
                  disabled={buscando || termo.trim().length < 2}
                  onClick={() => void buscar()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {buscando ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <Search size={13} aria-hidden="true" />}
                  Buscar
                </button>
              </div>

              {resultados && (
                resultados.length === 0 ? (
                  <p className="text-slate-500">Nenhum cliente encontrado. Use "Criar no cadastro de Clientes".</p>
                ) : (
                  <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
                    {resultados.map((c) => (
                      <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-900">{c.name}</p>
                          <p className="text-slate-500">
                            {[c.phone ? formatarTelefone(c.phone) : null, c.document ? formatarDocumento(c.document, c.person_type) : null]
                              .filter(Boolean)
                              .join(' · ') || 'Sem telefone nem documento'}
                          </p>
                        </div>
                        <button
                          type="button"
                          disabled={salvando}
                          onClick={() => void ligar(c.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-60"
                        >
                          <Link2 size={12} aria-hidden="true" />
                          Ligar
                        </button>
                      </li>
                    ))}
                  </ul>
                )
              )}

              <button
                type="button"
                disabled={salvando}
                onClick={() => void criar()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {salvando ? <Loader2 size={13} className="animate-spin" aria-hidden="true" /> : <UserPlus size={13} aria-hidden="true" />}
                Criar no cadastro de Clientes
              </button>
              <p className="text-[11px] text-slate-500">
                Cria o cliente com o nome, o telefone e o CPF/CNPJ daqui e abre o cadastro para completar o endereço com CEP e o e-mail.
              </p>
            </>
          )}
        </div>
      )}

      {erro && (
        <p role="alert" className="font-medium text-red-600">
          {erro}
        </p>
      )}

      {clienteAberto && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-slate-50 pb-10 text-left">
          <ClienteDetalhes
            clienteId={clienteAberto}
            onFechar={() => {
              setClienteAberto(null);
              onAlterado();
            }}
            onSalvo={() => onAlterado()}
          />
        </div>
      )}
    </div>
  );
}
