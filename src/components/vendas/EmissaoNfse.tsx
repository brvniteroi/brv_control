import { useEffect, useState } from 'react';
import { AlertTriangle, FileText, Loader2 } from 'lucide-react';
import { emitirNfse, previaNfse, type PreviaNfse, type RespostaNfse } from '../../services/fiscal';
import { formatarReais } from '../../utils/dinheiro';
import { formatarDocumento } from '../../utils/documento';
import ModalDialogoVendas from './ModalDialogoVendas';
import { formatarCodigoTributacao, formatarNbs } from './regrasVendas';

interface ConfirmarNfseModalProps {
  vendaId: string;
  onFechar: () => void;
  /** Depois de enviar (autorizada, recusada ou ainda processando): a tela recarrega a venda. */
  onEnviada: (resposta: RespostaNfse) => void;
}

function formatarData(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

/** Confere a NFS-e no banco (nfse_previa) e só emite depois da confirmação. */
export default function ConfirmarNfseModal({ vendaId, onFechar, onEnviada }: ConfirmarNfseModalProps) {
  const [previa, setPrevia] = useState<PreviaNfse | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [emitindo, setEmitindo] = useState(false);

  useEffect(() => {
    previaNfse(vendaId)
      .then(setPrevia)
      .catch((e: unknown) => setErro(e instanceof Error ? e.message : 'Não foi possível conferir a nota.'));
  }, [vendaId]);

  const emitir = async () => {
    setEmitindo(true);
    setErro(null);
    try {
      onEnviada(await emitirNfse(vendaId));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível emitir a NFS-e.');
      setEmitindo(false);
    }
  };

  const r = previa?.resumo;
  const bloqueada = !previa || previa.erros.length > 0;
  const teste = r?.ambiente === 'homologacao';

  return (
    <ModalDialogoVendas aberto onFechar={emitindo ? () => {} : onFechar} titulo="Emitir NFS-e" larguraMax="max-w-xl" fecharAoClicarFora={!emitindo}>
      <div className="space-y-3.5 text-xs">
        {!previa && !erro && (
          <div className="flex h-24 items-center justify-center text-slate-500">
            <Loader2 size={20} className="animate-spin" />
          </div>
        )}

        {teste && (
          <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 font-semibold text-amber-900">
            Ambiente de TESTE (homologação): a nota não tem valor fiscal.
          </p>
        )}

        {previa && previa.erros.length > 0 && (
          <div role="alert" className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
            <p className="flex items-center gap-1.5 font-semibold">
              <AlertTriangle size={14} /> Ainda não dá para emitir:
            </p>
            <ul className="list-disc space-y-0.5 pl-5">
              {previa.erros.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        )}

        {previa && previa.avisos.length > 0 && (
          <ul className="list-disc space-y-0.5 rounded-xl border border-amber-200 bg-amber-50 py-2.5 pr-3 pl-7 text-amber-900">
            {previa.avisos.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        )}

        {r && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
            <dt className="font-semibold text-slate-600">Tomador</dt>
            <dd className="text-slate-900">
              {r.tomador}
              {r.documento ? ` · ${formatarDocumento(r.documento, r.documento.length === 11 ? 'PF' : 'PJ')}` : ''}
            </dd>
            {r.endereco && (
              <>
                <dt className="font-semibold text-slate-600">Endereço</dt>
                <dd className="text-slate-900">{r.endereco}</dd>
              </>
            )}
            <dt className="font-semibold text-slate-600">Valor</dt>
            <dd className="font-bold text-slate-900">{formatarReais(r.valor_cents)}</dd>
            <dt className="font-semibold text-slate-600">Competência</dt>
            <dd className="text-slate-900">{formatarData(r.competencia)}</dd>
            <dt className="font-semibold text-slate-600">Código</dt>
            <dd className="text-slate-900">
              {r.codigo_tributacao ? `${formatarCodigoTributacao(r.codigo_tributacao)} · NBS ${formatarNbs(r.codigo_nbs)}` : '—'}
            </dd>
            <dt className="font-semibold text-slate-600">Simples</dt>
            <dd className="text-slate-900">
              {r.aliquota_simples != null ? `${String(r.aliquota_simples).replace('.', ',')}% (alíquota efetiva do mês)` : '—'}
            </dd>
            <dt className="font-semibold text-slate-600">IBS/CBS</dt>
            <dd className="text-slate-900">
              {r.ibs_cbs ? `Informados (indicador ${r.indicador_operacao ?? '—'})` : 'Não vão nesta nota (competência anterior a 2027)'}
            </dd>
            <dt className="font-semibold text-slate-600">Descrição</dt>
            <dd className="whitespace-pre-line text-slate-900">{r.descricao}</dd>
          </dl>
        )}

        {erro && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 font-medium text-red-700">
            {erro}
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onFechar}
            disabled={emitindo}
            className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={() => void emitir()}
            disabled={bloqueada || emitindo}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {emitindo ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />}
            {emitindo ? 'Enviando à prefeitura...' : 'Confirmar e emitir'}
          </button>
        </div>
      </div>
    </ModalDialogoVendas>
  );
}
