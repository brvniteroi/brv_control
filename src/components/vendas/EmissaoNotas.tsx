import { useEffect, useState } from 'react';
import { AlertTriangle, FileText, Loader2 } from 'lucide-react';
import {
  emitirNfse,
  emitirNotaProdutos,
  previaNfse,
  previaNotaProdutos,
  type ModeloNota,
  type PreviaNfse,
  type PreviaProdutos,
  type RespostaNfse,
} from '../../services/fiscal';
import type { FinancialPaymentMethod } from '../../types/financeiro';
import { formatarReais } from '../../utils/dinheiro';
import { formatarDocumento } from '../../utils/documento';
import { ROTULO_FORMA_PAGAMENTO, ROTULO_MODELO_NOTA } from './cores';
import ModalDialogoVendas from './ModalDialogoVendas';
import { formatarCodigoTributacao, formatarNbs } from './regrasVendas';

/** Resultado de cada nota enviada (a tela recarrega a venda depois). */
export interface ResultadoEmissao {
  modelo: ModeloNota;
  resposta?: RespostaNfse;
  erro?: string;
}

interface ConfirmarNotasModalProps {
  vendaId: string;
  /** Notas a emitir: uma só, ou a de produtos e a de serviços juntas. Os produtos vão primeiro. */
  notas: ModeloNota[];
  onFechar: () => void;
  onEnviadas: (resultados: ResultadoEmissao[]) => void;
}

type Previa = { tipo: 'nfse'; dados: PreviaNfse } | { tipo: 'produtos'; dados: PreviaProdutos };

function formatarData(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

function documentoTexto(doc: string | null): string {
  return doc ? ` · ${formatarDocumento(doc, doc.length === 11 ? 'PF' : 'PJ')}` : '';
}

function rotuloPagamento(forma: string): string {
  if (forma === 'a_receber') return 'A receber';
  return ROTULO_FORMA_PAGAMENTO[forma as FinancialPaymentMethod] ?? forma;
}

const ORDEM: Record<ModeloNota, number> = { nfce: 0, nfe: 0, nfse: 1 };

/** Confere as notas no banco (prévias) e só emite depois da confirmação. */
export default function ConfirmarNotasModal({ vendaId, notas, onFechar, onEnviadas }: ConfirmarNotasModalProps) {
  const ordenadas = [...notas].sort((a, b) => ORDEM[a] - ORDEM[b]);
  const chave = ordenadas.join(',');
  const [previas, setPrevias] = useState<Partial<Record<ModeloNota, Previa>>>({});
  const [errosCarga, setErrosCarga] = useState<Partial<Record<ModeloNota, string>>>({});
  const [emitindo, setEmitindo] = useState<ModeloNota | null>(null);

  useEffect(() => {
    for (const modelo of chave.split(',') as ModeloNota[]) {
      const pedido: Promise<Previa> =
        modelo === 'nfse'
          ? previaNfse(vendaId).then((dados) => ({ tipo: 'nfse' as const, dados }))
          : previaNotaProdutos(vendaId, modelo).then((dados) => ({ tipo: 'produtos' as const, dados }));
      pedido
        .then((p) => setPrevias((atual) => ({ ...atual, [modelo]: p })))
        .catch((e: unknown) =>
          setErrosCarga((atual) => ({ ...atual, [modelo]: e instanceof Error ? e.message : 'Não foi possível conferir a nota.' })),
        );
    }
  }, [vendaId, chave]);

  const carregando = ordenadas.some((m) => !previas[m] && !errosCarga[m]);
  const prontas = ordenadas.filter((m) => previas[m] && previas[m].dados.erros.length === 0);
  const bloqueadas = ordenadas.filter((m) => !prontas.includes(m));
  const teste = ordenadas.some((m) => previas[m]?.dados.resumo?.ambiente === 'homologacao');

  const emitir = async () => {
    const resultados: ResultadoEmissao[] = [];
    for (const modelo of prontas) {
      setEmitindo(modelo);
      try {
        const resposta = modelo === 'nfse' ? await emitirNfse(vendaId) : await emitirNotaProdutos(vendaId, modelo);
        resultados.push({ modelo, resposta });
      } catch (e) {
        resultados.push({ modelo, erro: e instanceof Error ? e.message : 'Não foi possível emitir a nota.' });
      }
    }
    setEmitindo(null);
    onEnviadas(resultados);
  };

  const titulo = ordenadas.length > 1 ? 'Emitir as notas da venda' : `Emitir ${ROTULO_MODELO_NOTA[ordenadas[0]]}`;
  const rotuloBotao =
    prontas.length === 0
      ? 'Confirmar e emitir'
      : prontas.length > 1
        ? 'Confirmar e emitir as duas'
        : `Confirmar e emitir a ${ROTULO_MODELO_NOTA[prontas[0]]}`;

  return (
    <ModalDialogoVendas aberto onFechar={emitindo ? () => {} : onFechar} titulo={titulo} larguraMax="max-w-2xl" fecharAoClicarFora={!emitindo}>
      <div className="space-y-3.5 text-xs">
        {carregando && (
          <div className="flex h-24 items-center justify-center text-slate-500">
            <Loader2 size={20} className="animate-spin" />
          </div>
        )}

        {teste && (
          <p className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 font-semibold text-amber-900">
            Ambiente de TESTE (homologação): a nota não tem valor fiscal.
          </p>
        )}

        {ordenadas.map((modelo) => {
          const p = previas[modelo];
          const erroCarga = errosCarga[modelo];
          if (!p && !erroCarga) return null;
          return (
            <section key={modelo} className="space-y-2.5">
              {ordenadas.length > 1 && (
                <h3 className="text-sm font-bold text-slate-900">
                  {modelo === 'nfse' ? 'Serviços' : 'Produtos'} ({ROTULO_MODELO_NOTA[modelo]})
                </h3>
              )}
              {erroCarga && (
                <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 font-medium text-red-700">
                  {erroCarga}
                </p>
              )}
              {p && p.dados.erros.length > 0 && (
                <div role="alert" className="space-y-1 rounded-xl border border-red-200 bg-red-50 p-3 text-red-800">
                  <p className="flex items-center gap-1.5 font-semibold">
                    <AlertTriangle size={14} /> Ainda não dá para emitir esta nota:
                  </p>
                  <ul className="list-disc space-y-0.5 pl-5">
                    {p.dados.erros.map((x) => (
                      <li key={x}>{x}</li>
                    ))}
                  </ul>
                </div>
              )}
              {p && p.dados.avisos.length > 0 && (
                <ul className="list-disc space-y-0.5 rounded-xl border border-amber-200 bg-amber-50 py-2.5 pr-3 pl-7 text-amber-900">
                  {p.dados.avisos.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              )}
              {p?.tipo === 'nfse' && p.dados.resumo && <ResumoNfse r={p.dados.resumo} />}
              {p?.tipo === 'produtos' && p.dados.resumo && <ResumoProdutos r={p.dados.resumo} />}
            </section>
          );
        })}

        {!carregando && ordenadas.length > 1 && prontas.length > 0 && bloqueadas.length > 0 && (
          <p className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-700">
            Vai agora só a {prontas.map((m) => ROTULO_MODELO_NOTA[m]).join(' e ')}. A{' '}
            {bloqueadas.map((m) => ROTULO_MODELO_NOTA[m]).join(' e ')} fica para depois de resolver o que está acima.
          </p>
        )}

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onFechar}
            disabled={emitindo !== null}
            className="rounded-xl border border-slate-200 px-4 py-2 font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Voltar
          </button>
          <button
            type="button"
            onClick={() => void emitir()}
            disabled={carregando || prontas.length === 0 || emitindo !== null}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {emitindo ? <Loader2 size={13} className="animate-spin" /> : <FileText size={13} />}
            {emitindo
              ? `Enviando a ${ROTULO_MODELO_NOTA[emitindo]} (${emitindo === 'nfse' ? 'prefeitura' : 'SEFAZ'})...`
              : rotuloBotao}
          </button>
        </div>
      </div>
    </ModalDialogoVendas>
  );
}

function ResumoNfse({ r }: { r: NonNullable<PreviaNfse['resumo']> }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
      <dt className="font-semibold text-slate-600">Tomador</dt>
      <dd className="text-slate-900">
        {r.tomador}
        {documentoTexto(r.documento)}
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
  );
}

function ResumoProdutos({ r }: { r: NonNullable<PreviaProdutos['resumo']> }) {
  return (
    <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5">
        <dt className="font-semibold text-slate-600">{r.modelo === 'nfe' ? 'Destinatário' : 'Consumidor'}</dt>
        <dd className="text-slate-900">
          {r.destinatario}
          {documentoTexto(r.documento)}
        </dd>
        {r.endereco && (
          <>
            <dt className="font-semibold text-slate-600">Endereço</dt>
            <dd className="text-slate-900">{r.endereco}</dd>
          </>
        )}
        <dt className="font-semibold text-slate-600">Valor</dt>
        <dd className="font-bold text-slate-900">{formatarReais(r.valor_cents)}</dd>
        <dt className="font-semibold text-slate-600">Natureza</dt>
        <dd className="text-slate-900">{r.natureza}</dd>
        <dt className="font-semibold text-slate-600">IBS/CBS</dt>
        <dd className="text-slate-900">{r.ibs_cbs ? 'Informados nos itens' : 'Não vão nesta nota'}</dd>
        <dt className="font-semibold text-slate-600">Pagamento</dt>
        <dd className="text-slate-900">
          {r.pagamentos.length === 0
            ? '—'
            : r.pagamentos.map((pg) => `${rotuloPagamento(pg.forma)} ${formatarReais(pg.valor_cents)}`).join(' · ')}
        </dd>
      </dl>
      <table className="w-full border-collapse text-[11px]">
        <thead>
          <tr className="border-b border-slate-200 text-left text-slate-600">
            <th className="py-1 pr-2 font-semibold">Produto</th>
            <th className="py-1 pr-2 font-semibold">NCM</th>
            <th className="py-1 pr-2 text-right font-semibold">Qtd.</th>
            <th className="py-1 text-right font-semibold">Valor</th>
          </tr>
        </thead>
        <tbody>
          {r.itens.map((it, i) => (
            <tr key={`${it.descricao}-${i}`} className="border-b border-slate-100 last:border-0">
              <td className="py-1 pr-2 text-slate-900">{it.descricao}</td>
              <td className={`py-1 pr-2 font-mono ${it.ncm ? 'text-slate-700' : 'font-semibold text-red-700'}`}>{it.ncm ?? 'sem NCM'}</td>
              <td className="py-1 pr-2 text-right tabular-nums text-slate-700">
                {String(it.quantidade).replace('.', ',')} {it.unidade}
              </td>
              <td className="py-1 text-right tabular-nums text-slate-900">{formatarReais(it.valor_cents)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
