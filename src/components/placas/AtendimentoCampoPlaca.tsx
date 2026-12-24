import { useEffect, useState } from 'react';
import { Loader2, Truck } from 'lucide-react';
import { atendimentoDeCampo, type AtendimentoCampoPlaca as Atendimento } from './fonteDeDados';

const ROTULO_CATEGORIA: Record<string, string> = {
  antes: 'Antes',
  depois: 'Depois',
  placa_equipamento: 'Placa',
  documento: 'Documento',
  outros: 'Outros',
};

function dataHora(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

interface Props {
  serviceOrderId: string;
}

/** Registro do técnico de campo na OS de onde a placa veio: relato e fotos da atividade (só leitura). */
export default function AtendimentoCampoPlaca({ serviceOrderId }: Props) {
  const [dados, setDados] = useState<Atendimento | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    atendimentoDeCampo(serviceOrderId)
      .then((d) => { if (ativo) setDados(d); })
      .catch((e: unknown) => { if (ativo) setErro(e instanceof Error ? e.message : 'Não foi possível carregar o atendimento.'); })
      .finally(() => { if (ativo) setCarregando(false); });
    return () => { ativo = false; };
  }, [serviceOrderId]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-2xs">
      <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
        <Truck size={16} className="text-orange-600" aria-hidden="true" />
        Atendimento de campo{dados ? ` · OS ${dados.os_number}` : ''}
      </h3>

      {carregando && (
        <p className="mt-3 flex items-center gap-2 text-sm text-slate-500">
          <Loader2 size={14} className="animate-spin" aria-hidden="true" /> Carregando o registro do técnico...
        </p>
      )}
      {erro && <p className="mt-3 text-sm text-red-700">{erro}</p>}

      {dados && (
        <div className="mt-3 space-y-3 text-sm">
          <p className="text-slate-600">
            {dados.tecnico ? <>Técnico: <strong className="text-slate-900">{dados.tecnico}</strong></> : 'Sem técnico registrado'}
            {dados.inicio && <> · {dataHora(dados.inicio)}</>}
            {dados.fim && <> até {new Date(dados.fim).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</>}
          </p>

          {dados.solicitacao && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Solicitação do cliente</p>
              <p className="mt-0.5 whitespace-pre-line text-slate-800">{dados.solicitacao}</p>
            </div>
          )}

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Relato do técnico</p>
            <p className="mt-0.5 whitespace-pre-line text-slate-800">{dados.relato ?? <span className="text-slate-400">Sem relato.</span>}</p>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Fotos do atendimento ({dados.fotos.length})</p>
            {dados.fotos.length === 0 ? (
              <p className="mt-0.5 text-slate-400">O técnico não tirou fotos na atividade.</p>
            ) : (
              <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-4">
                {dados.fotos.map((f) => (
                  <li key={f.id} className="relative">
                    <a href={f.url} target="_blank" rel="noreferrer" title="Abrir a foto em tamanho real">
                      <img src={f.url} alt={`Foto ${ROTULO_CATEGORIA[f.categoria] ?? ''} do atendimento`} loading="lazy"
                        className="aspect-square w-full rounded-xl border border-slate-200 object-cover hover:opacity-90" />
                    </a>
                    <span className="absolute left-1.5 top-1.5 rounded-md bg-slate-900/70 px-1.5 py-0.5 text-[11px] font-semibold text-white">
                      {ROTULO_CATEGORIA[f.categoria] ?? 'Foto'}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
