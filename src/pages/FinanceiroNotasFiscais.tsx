import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight, FileArchive, Loader2, Lock } from 'lucide-react';
import { CartaoNumero } from '../components/relatorios/ComponentesRelatorio';
import { useNivelFinanceiro } from '../components/financeiro/fonteDeDados';
import { diaLocalCompras } from '../components/compras/regrasCompras';
import { useAuth } from '../contexts/useAuth';
import {
  baixarXmlsDoMes,
  listarComprasDoMes,
  listarNotasDoMes,
  type CompraDoMes,
  type ModeloNota,
  type NotaDoMes,
  type PacoteXml,
} from '../services/notasContador';
import { formatarReais } from '../utils/dinheiro';

const caixa = 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700';
const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeMes = (mes: string) => `${NOMES_MES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;
const MODELO: Record<ModeloNota, string> = { nfce: 'NFC-e', nfe: 'NF-e', nfse: 'NFS-e' };
const ORDEM_MODELO: ModeloNota[] = ['nfce', 'nfe', 'nfse'];
const SITUACAO_COMPRA: Record<CompraDoMes['status'], string> = {
  pendente: 'Pendente',
  lancada: 'Lançada',
  ignorada: 'Ignorada',
  cancelada_emissor: 'Cancelada pelo fornecedor',
};
const ORIGEM_COMPRA: Record<CompraDoMes['source'], string> = { focus: 'Focus', xml: 'Arquivo XML', manual: 'Digitada' };

function deslocarMes(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Data e hora no horário de Brasília. */
function dataHora(iso: string | null): string {
  if (!iso) return '';
  return new Date(iso).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Trecho seguro para nome de arquivo. */
function limparNome(texto: string, max = 40): string {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^A-Za-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, max) || 'sem-nome';
}

const ehTeste = (n: NotaDoMes) => n.environment === 'homologacao';

/** Caminho do XML de uma nota de venda dentro do ZIP. */
function caminhoNota(n: NotaDoMes, cancelamento: boolean): string {
  const pasta = `${ehTeste(n) ? 'TESTE sem valor fiscal/' : ''}${MODELO[n.model]}`;
  const serie = n.series ? `-serie-${n.series}` : '';
  return `${pasta}/${MODELO[n.model]}-${n.number ?? 'sem-numero'}${serie}${cancelamento ? '-cancelamento' : ''}.xml`;
}

function caminhoCompra(c: CompraDoMes): string {
  return `Compras/NF-e-${c.number}${c.series ? `-serie-${c.series}` : ''}-${limparNome(c.supplier_name)}.xml`;
}

const csvTexto = (v: string | null | undefined) => `"${(v ?? '').replace(/"/g, '""')}"`;
const csvValor = (c: number) => (c / 100).toFixed(2).replace('.', ',');
const csv = (linhas: string[]) => '\uFEFF' + linhas.join('\r\n');

/** Notas fiscais do mês e o pacote de XMLs para o contador (só nível financeiro completo). */
export default function FinanceiroNotasFiscais() {
  const { profile } = useAuth();
  const { nivel } = useNivelFinanceiro(profile);
  const [mes, setMes] = useState(() => diaLocalCompras().slice(0, 7));
  const [incluirCompras, setIncluirCompras] = useState(true);
  const [incluirTeste, setIncluirTeste] = useState(false);
  const [resposta, setResposta] = useState<{ mes: string; notas?: NotaDoMes[]; compras?: CompraDoMes[]; erro?: string } | null>(null);
  const [baixando, setBaixando] = useState(false);
  const [resultado, setResultado] = useState<{ mes: string; arquivos: number; faltas: { descricao: string; motivo: string }[] } | null>(null);
  const [erroPacote, setErroPacote] = useState('');

  useEffect(() => {
    if (nivel !== 'completo' || !/^\d{4}-\d{2}$/.test(mes)) return;
    let ativo = true;
    Promise.all([listarNotasDoMes(mes), listarComprasDoMes(mes)])
      .then(([notas, compras]) => ativo && setResposta({ mes, notas, compras }))
      .catch((e) => ativo && setResposta({ mes, erro: e?.message ?? 'Não foi possível carregar as notas.' }));
    return () => {
      ativo = false;
    };
  }, [mes, nivel]);

  const carregando = resposta?.mes !== mes;
  const todasNotas = useMemo(() => resposta?.notas ?? [], [resposta]);
  const notas = useMemo(() => todasNotas.filter((n) => incluirTeste || !ehTeste(n)), [todasNotas, incluirTeste]);
  const ocultasTeste = todasNotas.length - notas.length;
  const compras = useMemo(() => (incluirCompras ? resposta?.compras ?? [] : []), [resposta, incluirCompras]);

  const resumo = useMemo(
    () =>
      ORDEM_MODELO.map((modelo) => {
        const doModelo = notas.filter((n) => n.model === modelo);
        const emitidas = doModelo.filter((n) => n.status === 'emitida');
        return {
          modelo,
          emitidas: emitidas.length,
          valor: emitidas.reduce((s, n) => s + n.amount_cents, 0),
          canceladas: doModelo.length - emitidas.length,
        };
      }),
    [notas],
  );

  async function baixarPacote() {
    if (!resposta?.notas || carregando) return;
    setBaixando(true);
    setErroPacote('');
    setResultado(null);
    try {
      const pacote: PacoteXml = await baixarXmlsDoMes(mes, incluirTeste, incluirCompras);
      const { zipSync, strToU8 } = await import('fflate');
      const porId = new Map(notas.map((n) => [n.id, n]));
      const comprasPorId = new Map(compras.map((c) => [c.id, c]));
      const dentro: Record<string, Uint8Array> = {};
      const raiz = `notas-fiscais-${mes}`;
      const guardar = (caminho: string, conteudo: string) => {
        let nome = caminho;
        for (let i = 2; dentro[`${raiz}/${nome}`]; i++) nome = caminho.replace(/\.xml$/, `-${i}.xml`);
        dentro[`${raiz}/${nome}`] = strToU8(conteudo);
      };
      const noPacote = new Set<string>();
      for (const a of pacote.arquivos) {
        if (a.tipo === 'compra') {
          const c = comprasPorId.get(a.id);
          if (c) guardar(caminhoCompra(c), a.conteudo);
        } else {
          const n = porId.get(a.id);
          if (n) guardar(caminhoNota(n, a.tipo === 'cancelamento'), a.conteudo);
        }
        noPacote.add(`${a.tipo}:${a.id}`);
      }
      const motivoFalta = new Map(pacote.faltas.map((f) => [`${f.tipo}:${f.id}`, f.motivo]));
      const situacaoXml = (chave: string) => (noPacote.has(chave) ? 'Sim' : motivoFalta.get(chave) ?? 'Não');

      guardar(
        'resumo-notas-de-venda.csv',
        csv([
          'Tipo;Número;Série;Emissão;Situação;Cancelada em;Motivo do cancelamento;Cliente;CPF/CNPJ;Venda;Valor;Chave ou código de verificação;Ambiente;XML no pacote;XML do cancelamento',
          ...notas.map((n) =>
            [
              MODELO[n.model],
              csvTexto(n.number),
              csvTexto(n.series),
              dataHora(n.issued_at),
              n.status === 'emitida' ? 'Emitida' : 'Cancelada',
              dataHora(n.cancelled_at),
              csvTexto(n.cancel_reason),
              csvTexto(n.customer_name),
              csvTexto(n.customer_document),
              n.sale_number,
              csvValor(n.amount_cents),
              csvTexto(n.access_key ?? n.verification_code),
              ehTeste(n) ? 'Teste (sem valor fiscal)' : 'Produção',
              csvTexto(situacaoXml(`nota:${n.id}`)),
              n.status === 'cancelada' ? csvTexto(situacaoXml(`cancelamento:${n.id}`)) : '',
            ].join(';'),
          ),
        ]),
      );
      if (incluirCompras) {
        guardar(
          'resumo-notas-de-compra.csv',
          csv([
            'Emissão;Fornecedor;CNPJ/CPF;Número;Série;Valor;Situação no sistema;Origem;Chave;XML no pacote',
            ...compras.map((c) =>
              [
                dataHora(c.issued_at),
                csvTexto(c.supplier_name),
                csvTexto(c.supplier_document),
                csvTexto(c.number),
                csvTexto(c.series),
                csvValor(c.total_cents),
                SITUACAO_COMPRA[c.status],
                ORIGEM_COMPRA[c.source],
                csvTexto(c.access_key),
                csvTexto(situacaoXml(`compra:${c.id}`)),
              ].join(';'),
            ),
          ]),
        );
      }

      const zip = zipSync(dentro, { level: 6 });
      const url = URL.createObjectURL(new Blob([zip as BlobPart], { type: 'application/zip' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = `${raiz}.zip`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);

      const faltas = pacote.faltas.map((f) => {
        if (f.tipo === 'compra') {
          const c = comprasPorId.get(f.id);
          return { descricao: c ? `Compra nº ${c.number} (${c.supplier_name})` : 'Nota de compra', motivo: f.motivo };
        }
        const n = porId.get(f.id);
        const nome = n ? `${MODELO[n.model]} nº ${n.number ?? '?'}` : 'Nota';
        return { descricao: f.tipo === 'cancelamento' ? `Cancelamento da ${nome}` : nome, motivo: f.motivo };
      });
      setResultado({ mes, arquivos: pacote.arquivos.length, faltas });
    } catch (e) {
      setErroPacote(e instanceof Error ? e.message : 'Não foi possível montar o pacote.');
    } finally {
      setBaixando(false);
    }
  }

  if (nivel !== 'completo') {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <Lock size={24} />
        </div>
        <h1 className="mt-3 text-base font-bold text-slate-800">Acesso restrito</h1>
        <p className="mt-1 max-w-sm text-xs text-slate-500">As notas fiscais do mês são só para o acesso financeiro completo.</p>
      </div>
    );
  }

  const nadaParaBaixar = notas.length === 0 && compras.length === 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Notas fiscais do mês</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            As notas emitidas e canceladas no mês e o pacote de XMLs para mandar ao contador.
          </p>
        </div>
        <button
          type="button"
          onClick={baixarPacote}
          disabled={baixando || carregando || !resposta?.notas || nadaParaBaixar}
          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-2xs hover:bg-blue-700 disabled:opacity-50"
        >
          {baixando ? <Loader2 size={14} className="animate-spin" /> : <FileArchive size={14} />}
          {baixando ? 'Baixando os XMLs...' : 'Baixar XMLs do mês (ZIP)'}
        </button>
      </div>

      <search className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setMes((m) => deslocarMes(m, -1))} aria-label="Mês anterior" className={`${caixa} px-2`}>
            <ChevronLeft size={14} />
          </button>
          <input type="month" aria-label="Mês" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} className={caixa} />
          <button type="button" onClick={() => setMes((m) => deslocarMes(m, 1))} aria-label="Próximo mês" className={`${caixa} px-2`}>
            <ChevronRight size={14} />
          </button>
        </div>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
          <input type="checkbox" checked={incluirCompras} onChange={(e) => setIncluirCompras(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
          Incluir as notas de compra
        </label>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
          <input type="checkbox" checked={incluirTeste} onChange={(e) => setIncluirTeste(e.target.checked)} className="h-4 w-4 rounded border-slate-300" />
          Incluir notas de teste (homologação)
        </label>
      </search>

      {erroPacote && (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{erroPacote}</p>
      )}
      {resultado && resultado.mes === mes && (
        <div
          className={`rounded-2xl border px-4 py-3 text-sm ${resultado.faltas.length > 0 ? 'border-amber-200 bg-amber-50 text-amber-900' : 'border-emerald-200 bg-emerald-50 text-emerald-800'}`}
        >
          <p className="font-semibold">
            Pacote baixado com {resultado.arquivos} {resultado.arquivos === 1 ? 'XML' : 'XMLs'} e a planilha-resumo.
            {resultado.faltas.length > 0 && ` ${resultado.faltas.length} ${resultado.faltas.length === 1 ? 'arquivo ficou' : 'arquivos ficaram'} de fora:`}
          </p>
          {resultado.faltas.length > 0 && (
            <ul className="mt-1.5 space-y-0.5 text-xs">
              {resultado.faltas.map((f, i) => (
                <li key={i} className="flex gap-1.5">
                  <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                  <span>
                    <strong>{f.descricao}:</strong> {f.motivo}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {resposta?.erro && !carregando ? (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">{resposta.erro}</p>
      ) : !resposta?.notas ? (
        <div className="flex h-40 items-center justify-center text-slate-400">
          <Loader2 size={24} className="animate-spin" />
        </div>
      ) : (
        <div className={`space-y-4 transition-opacity ${carregando ? 'opacity-50' : ''}`}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {resumo.map((r) => (
              <CartaoNumero
                key={r.modelo}
                rotulo={`${MODELO[r.modelo]} emitidas`}
                valor={formatarReais(r.valor)}
                detalhe={`${r.emitidas} ${r.emitidas === 1 ? 'nota' : 'notas'}${r.canceladas > 0 ? ` · ${r.canceladas} cancelada${r.canceladas === 1 ? '' : 's'}` : ''}`}
              />
            ))}
            {incluirCompras && (
              <CartaoNumero
                rotulo="Notas de compra"
                valor={formatarReais(compras.reduce((s, c) => s + c.total_cents, 0))}
                detalhe={`${compras.length} ${compras.length === 1 ? 'nota' : 'notas'}`}
              />
            )}
          </div>

          <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-900">Notas de venda ({notas.length})</h2>
            <table className="w-full min-w-200 text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th scope="col" className="px-3 py-2.5 text-left">Nota</th>
                  <th scope="col" className="px-3 py-2.5 text-left">Emissão</th>
                  <th scope="col" className="px-3 py-2.5 text-left">Cliente</th>
                  <th scope="col" className="px-3 py-2.5 text-left">Venda</th>
                  <th scope="col" className="px-3 py-2.5 text-right">Valor</th>
                  <th scope="col" className="px-3 py-2.5 text-left">Situação</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {notas.map((n) => (
                  <tr key={n.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="whitespace-nowrap px-3 py-2">
                      <span className="font-semibold text-slate-800">{MODELO[n.model]} nº {n.number ?? '?'}</span>
                      {n.series && <span className="text-xs text-slate-500"> · série {n.series}</span>}
                      {ehTeste(n) && (
                        <span className="ml-1.5 rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">TESTE</span>
                      )}
                      {!n.provider && (
                        <span className="ml-1.5 rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">Registrada à mão</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{dataHora(n.issued_at)}</td>
                    <td className="px-3 py-2 text-slate-800">{n.customer_name}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{n.sale_number}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-slate-800">{formatarReais(n.amount_cents)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-xs">
                      {n.status === 'emitida' ? (
                        <span className="font-semibold text-emerald-700">Emitida</span>
                      ) : (
                        <span className="font-semibold text-rose-700" title={n.cancel_reason ?? undefined}>
                          Cancelada em {dataHora(n.cancelled_at).slice(0, 10)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {notas.length === 0 && (
              <p className="p-6 text-center text-sm text-slate-500">
                Nenhuma nota de venda em {nomeMes(mes)}.
                {ocultasTeste > 0 && ` Há ${ocultasTeste} de teste: marque "Incluir notas de teste" para vê-las.`}
              </p>
            )}
            {notas.length > 0 && ocultasTeste > 0 && (
              <p className="border-t border-slate-100 px-4 py-2 text-[11px] text-slate-500">
                {ocultasTeste} {ocultasTeste === 1 ? 'nota de teste oculta' : 'notas de teste ocultas'} (sem valor fiscal).
              </p>
            )}
          </section>

          {incluirCompras && (
            <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
              <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-900">Notas de compra ({compras.length})</h2>
              <table className="w-full min-w-180 text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <th scope="col" className="px-3 py-2.5 text-left">Nota</th>
                    <th scope="col" className="px-3 py-2.5 text-left">Emissão</th>
                    <th scope="col" className="px-3 py-2.5 text-left">Fornecedor</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Valor</th>
                    <th scope="col" className="px-3 py-2.5 text-left">Situação</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {compras.map((c) => (
                    <tr key={c.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                      <td className="whitespace-nowrap px-3 py-2">
                        <span className="font-semibold text-slate-800">nº {c.number}</span>
                        {c.series && <span className="text-xs text-slate-500"> · série {c.series}</span>}
                        <span className="ml-1.5 text-[11px] text-slate-500">({ORIGEM_COMPRA[c.source]})</span>
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{dataHora(c.issued_at)}</td>
                      <td className="px-3 py-2 text-slate-800">{c.supplier_name}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-slate-800">{formatarReais(c.total_cents)}</td>
                      <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{SITUACAO_COMPRA[c.status]}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {compras.length === 0 && <p className="p-6 text-center text-sm text-slate-500">Nenhuma nota de compra emitida em {nomeMes(mes)}.</p>}
            </section>
          )}

          <p className="text-[11px] text-slate-500">
            Entram as notas emitidas no mês e as canceladas no mês (a cancelada vai com o XML do cancelamento). Os XMLs são baixados da Focus na
            hora; o ZIP traz uma pasta por tipo de nota e as planilhas-resumo. Nota registrada à mão e nota de compra importada de arquivo não
            têm XML no sistema e aparecem na planilha como &quot;de fora&quot;.
          </p>
        </div>
      )}
    </div>
  );
}
