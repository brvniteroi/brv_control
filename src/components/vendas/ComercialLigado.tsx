// Orçamentos, vendas e notas do Control ligados a um cliente (abas do cadastro) ou a uma OS (quadro na OS).
// Só consulta: cada número abre a tela própria numa aba nova, para não perder o cadastro ou a OS abertos.
import { useEffect, useState, type ReactNode } from 'react';
import { ExternalLink, FileText, ShoppingBag } from 'lucide-react';
import {
  ligacoesComerciaisDaOS,
  orcamentosDoCliente,
  vendasDoCliente,
  type NotaLigada,
  type OrcamentoLigado,
  type VendaLigada,
} from '../../services/vendasLigadas';
import { formatarReais } from '../../utils/dinheiro';
import { formatarData } from '../../utils/ordens';
import { CORES_SITUACAO_ORCAMENTO, CORES_SITUACAO_VENDA, CORES_STATUS_NOTA, ROTULO_MODELO_NOTA } from './cores';
import { situacaoOrcamento, situacaoVenda } from './regrasVendas';

const LINK = 'inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline';

function Selo({ rotulo, selo }: { rotulo: string; selo: string }) {
  return <span className={`inline-block rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${selo}`}>{rotulo}</span>;
}

function LinkVenda({ id, numero }: { id: string; numero: string }) {
  return (
    <a href={`/vendas?venda=${id}`} target="_blank" rel="noreferrer" className={LINK} title="Abrir a venda numa aba nova">
      {numero} <ExternalLink size={11} />
    </a>
  );
}

function LinkOrcamento({ id, numero }: { id: string; numero: string }) {
  return (
    <a href={`/orcamentos?orcamento=${id}`} target="_blank" rel="noreferrer" className={LINK} title="Abrir o orçamento numa aba nova">
      {numero} <ExternalLink size={11} />
    </a>
  );
}

function LinkOS({ id, numero, onAbrirOrdem }: { id: string; numero: number | null; onAbrirOrdem?: (id: string) => void }) {
  const rotulo = `OS ${numero ?? ''}`.trim();
  if (!onAbrirOrdem) return <span className="whitespace-nowrap text-slate-600">{rotulo}</span>;
  return (
    <button type="button" onClick={() => onAbrirOrdem(id)} className="font-semibold whitespace-nowrap text-blue-700 hover:underline">
      {rotulo}
    </button>
  );
}

/** Uma etiqueta por nota da venda: modelo, número e situação; PDF quando houver. */
export function NotasDaVenda({ notas: todas, vendaCancelada }: { notas: NotaLigada[]; vendaCancelada?: boolean }) {
  // Venda cancelada: a nota que nunca saiu não interessa (só as emitidas e depois canceladas)
  const notas = vendaCancelada ? todas.filter((n) => n.status !== 'nao_emitida') : todas;
  if (notas.length === 0) {
    return <span className="text-slate-400">{vendaCancelada ? '—' : 'Sem nota'}</span>;
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {notas.map((n) => {
        const cor = CORES_STATUS_NOTA[n.status];
        const modelo = ROTULO_MODELO_NOTA[n.model];
        const rotulo = n.number ? `${modelo} ${n.number}` : modelo;
        return (
          <span
            key={n.id}
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap ${cor.selo}`}
            title={`${rotulo}: ${cor.rotulo}${n.issued_at ? ` em ${formatarData(n.issued_at)}` : ''} · ${formatarReais(n.amount_cents)}`}
          >
            {rotulo} · {cor.rotulo}
            {n.environment === 'homologacao' && <span className="text-amber-700">(teste)</span>}
            {n.pdf_url && !n.pdf_url.startsWith('#') && (
              <a href={n.pdf_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 underline" title="Abrir o PDF da nota">
                <FileText size={10} /> PDF
              </a>
            )}
          </span>
        );
      })}
    </div>
  );
}

/** Texto do pagamento: "Paga", "Falta R$ X" ou "A receber". */
function textoPagamento(v: VendaLigada): string {
  if (v.status === 'cancelada') return '—';
  const falta = v.total_cents - v.paid_cents;
  if (falta <= 0) return '';
  if (v.paid_cents === 0) return 'A receber';
  return `Falta ${formatarReais(falta)}`;
}

export function TabelaVendasLigadas({
  vendas,
  mostrarOS = true,
  onAbrirOrdem,
}: {
  vendas: VendaLigada[];
  mostrarOS?: boolean;
  onAbrirOrdem?: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-100 font-semibold tracking-wider text-slate-500 uppercase">
            <th className="px-3 py-2.5">Venda</th>
            <th className="px-3 py-2.5">Data</th>
            <th className="px-3 py-2.5 text-right">Valor</th>
            <th className="px-3 py-2.5">Situação</th>
            <th className="px-3 py-2.5">Notas fiscais</th>
            {mostrarOS && <th className="px-3 py-2.5">OS</th>}
            <th className="px-3 py-2.5">Orçamento</th>
          </tr>
        </thead>
        <tbody>
          {vendas.map((v) => {
            const situacao = CORES_SITUACAO_VENDA[situacaoVenda(v)];
            const cancelada = v.status === 'cancelada';
            return (
              <tr key={v.id} className={`border-b border-slate-50 align-top text-slate-700 ${cancelada ? 'opacity-60' : ''}`}>
                <td className="px-3 py-2.5">
                  <LinkVenda id={v.id} numero={v.number} />
                  {v.seller_name && <div className="text-[10px] text-slate-400">{v.seller_name}</div>}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">{formatarData(v.created_at)}</td>
                <td className="px-3 py-2.5 text-right whitespace-nowrap">
                  <span className={cancelada ? 'line-through' : 'font-semibold text-slate-900'}>{formatarReais(v.total_cents)}</span>
                  {textoPagamento(v) && <div className="text-[10px] text-amber-700">{textoPagamento(v)}</div>}
                </td>
                <td className="px-3 py-2.5">
                  <Selo rotulo={situacao.rotulo} selo={situacao.selo} />
                </td>
                <td className="px-3 py-2.5">
                  <NotasDaVenda notas={v.notas} vendaCancelada={cancelada} />
                </td>
                {mostrarOS && (
                  <td className="px-3 py-2.5">
                    {v.service_order_id ? <LinkOS id={v.service_order_id} numero={v.service_order_number} onAbrirOrdem={onAbrirOrdem} /> : <span className="text-slate-400">—</span>}
                  </td>
                )}
                <td className="px-3 py-2.5">
                  {v.quote_id && v.quote_number ? <LinkOrcamento id={v.quote_id} numero={v.quote_number} /> : <span className="text-slate-400">—</span>}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function TabelaOrcamentosLigados({
  orcamentos,
  mostrarOS = true,
  onAbrirOrdem,
}: {
  orcamentos: OrcamentoLigado[];
  mostrarOS?: boolean;
  onAbrirOrdem?: (id: string) => void;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-100 font-semibold tracking-wider text-slate-500 uppercase">
            <th className="px-3 py-2.5">Orçamento</th>
            <th className="px-3 py-2.5">Data</th>
            <th className="px-3 py-2.5 text-right">Valor</th>
            <th className="px-3 py-2.5">Situação</th>
            {mostrarOS && <th className="px-3 py-2.5">OS</th>}
            <th className="px-3 py-2.5">Venda</th>
          </tr>
        </thead>
        <tbody>
          {orcamentos.map((q) => {
            const situacao = CORES_SITUACAO_ORCAMENTO[situacaoOrcamento(q)];
            return (
              <tr key={q.id} className="border-b border-slate-50 align-top text-slate-700">
                <td className="px-3 py-2.5">
                  <LinkOrcamento id={q.id} numero={q.number} />
                  {q.seller_name && <div className="text-[10px] text-slate-400">{q.seller_name}</div>}
                </td>
                <td className="px-3 py-2.5 whitespace-nowrap">{formatarData(q.created_at)}</td>
                <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap text-slate-900">{formatarReais(q.total_cents)}</td>
                <td className="px-3 py-2.5">
                  <Selo rotulo={situacao.rotulo} selo={situacao.selo} />
                </td>
                {mostrarOS && (
                  <td className="px-3 py-2.5">
                    {q.converted_service_order_id ? (
                      <LinkOS id={q.converted_service_order_id} numero={q.service_order_number} onAbrirOrdem={onAbrirOrdem} />
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </td>
                )}
                <td className="px-3 py-2.5">
                  {q.converted_sale_id && q.converted_sale_number ? (
                    <LinkVenda id={q.converted_sale_id} numero={q.converted_sale_number} />
                  ) : (
                    <span className="text-slate-400">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/** buscar deve ser uma função do módulo (estável); recarrega quando o id muda. */
function useCarregar<T>(buscar: (id: string) => Promise<T>, chave: string): { dados: T | null; erro: string | null } {
  const [estado, setEstado] = useState<{ chave: string; dados: T | null; erro: string | null }>({ chave, dados: null, erro: null });
  useEffect(() => {
    let ativo = true;
    buscar(chave)
      .then((dados) => {
        if (ativo) setEstado({ chave, dados, erro: null });
      })
      .catch((e: unknown) => {
        console.error(e);
        if (ativo) setEstado({ chave, dados: null, erro: 'Não foi possível carregar.' });
      });
    return () => {
      ativo = false;
    };
  }, [buscar, chave]);
  return estado.chave === chave ? estado : { dados: null, erro: null };
}

function Bloco({ titulo, icone, aviso, children }: { titulo: string; icone: ReactNode; aviso?: string; children: ReactNode }) {
  return (
    <div className="mx-6 mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex items-center gap-2 text-slate-800">
        {icone}
        <h2 className="text-base font-bold">{titulo}</h2>
      </div>
      {aviso && <p className="mt-1 text-[11px] text-slate-400">{aviso}</p>}
      <div className="mt-4">{children}</div>
    </div>
  );
}

function Estado({ erro, vazio }: { erro: string | null; vazio: string | null }) {
  if (erro) return <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">{erro}</p>;
  return <p className="text-xs text-slate-400">{vazio ?? 'Carregando...'}</p>;
}

/** Aba Vendas do cliente: vendas feitas no Control (o histórico do SicWeb vem abaixo, só para o admin). */
export function VendasControlCliente({ clienteId, onAbrirOrdem }: { clienteId: string; onAbrirOrdem?: (id: string) => void }) {
  const { dados, erro } = useCarregar(vendasDoCliente, clienteId);
  const total = dados?.filter((v) => v.status === 'ativa').reduce((s, v) => s + v.total_cents, 0) ?? 0;
  const aReceber = dados?.filter((v) => v.status === 'ativa').reduce((s, v) => s + Math.max(0, v.total_cents - v.paid_cents), 0) ?? 0;
  return (
    <Bloco
      titulo={`Vendas${dados ? ` (${dados.length})` : ''}`}
      icone={<ShoppingBag size={18} className="text-blue-600" />}
      aviso={
        dados && dados.length > 0
          ? `Total vendido: ${formatarReais(total)}${aReceber > 0 ? ` · a receber: ${formatarReais(aReceber)}` : ''}. Clique no número para abrir a venda numa aba nova.`
          : undefined
      }
    >
      {dados && dados.length > 0 ? (
        <TabelaVendasLigadas vendas={dados} onAbrirOrdem={onAbrirOrdem} />
      ) : (
        <Estado erro={erro} vazio={dados ? 'Nenhuma venda para este cliente.' : null} />
      )}
    </Bloco>
  );
}

/** Aba Orçamentos do cliente: orçamentos feitos no Control (os antigos do SicWeb vêm abaixo). */
export function OrcamentosControlCliente({ clienteId, onAbrirOrdem }: { clienteId: string; onAbrirOrdem?: (id: string) => void }) {
  const { dados, erro } = useCarregar(orcamentosDoCliente, clienteId);
  return (
    <Bloco
      titulo={`Orçamentos${dados ? ` (${dados.length})` : ''}`}
      icone={<FileText size={18} className="text-blue-600" />}
      aviso={dados && dados.length > 0 ? 'Clique no número para abrir o orçamento numa aba nova.' : undefined}
    >
      {dados && dados.length > 0 ? (
        <TabelaOrcamentosLigados orcamentos={dados} onAbrirOrdem={onAbrirOrdem} />
      ) : (
        <Estado erro={erro} vazio={dados ? 'Nenhum orçamento para este cliente.' : null} />
      )}
    </Bloco>
  );
}

/**
 * Quadro "Orçamento, venda e notas" na OS: só aparece quando há orçamento ou venda ligados
 * (as OS antigas, cobradas no SicWeb, não têm nada e ficam sem o quadro).
 */
export function ComercialDaOS({ ordemId }: { ordemId: string }) {
  const { dados, erro } = useCarregar(ligacoesComerciaisDaOS, ordemId);
  if (erro || !dados) return null;
  const { orcamentos, vendas } = dados;
  if (orcamentos.length === 0 && vendas.length === 0) return null;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex items-center gap-2 text-slate-800">
        <ShoppingBag size={18} className="text-blue-600" />
        <h2 className="text-base font-bold">Orçamento, venda e notas</h2>
      </div>
      <div className="mt-4 space-y-5">
        {vendas.length > 0 && <TabelaVendasLigadas vendas={vendas} mostrarOS={false} />}
        {orcamentos.length > 0 && <TabelaOrcamentosLigados orcamentos={orcamentos} mostrarOS={false} />}
        {vendas.length === 0 && (
          <p className="text-xs text-amber-700">Ainda não há venda ligada a esta OS: abra o orçamento e clique em Converter em venda para cobrar.</p>
        )}
      </div>
    </div>
  );
}
