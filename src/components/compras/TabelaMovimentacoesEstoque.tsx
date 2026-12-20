import { Link } from 'react-router-dom';
import type { StockMovement } from '../../types/compras';
import { formatarReais } from '../../utils/dinheiro';
import { formatarDataHora } from '../../utils/ordens';
import { CORES_TIPO_MOVIMENTACAO } from './cores';
import { formatarQuantidade } from './regrasCompras';

interface TabelaMovimentacoesEstoqueProps {
  movimentacoes: readonly StockMovement[];
  mostrarProduto?: boolean;
  mostrarCusto: boolean;
  podeAbrirNota?: boolean;
}

/**
 * Tabela compartilhada entre `/estoque/movimentacoes` e o painel do produto (`ProdutoEstoqueDetalhes`).
 * Movimentações são imutáveis (sem botões de editar ou apagar).
 */
export default function TabelaMovimentacoesEstoque({
  movimentacoes,
  mostrarProduto = true,
  mostrarCusto,
  podeAbrirNota = false,
}: TabelaMovimentacoesEstoqueProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold uppercase tracking-wider text-slate-500">
            <th className="px-4 py-3">Data / Hora</th>
            {mostrarProduto && <th className="px-3 py-3">Produto</th>}
            <th className="px-3 py-3">Tipo</th>
            <th className="px-3 py-3 text-right">Quantidade</th>
            <th className="px-3 py-3 text-right">Saldo depois</th>
            {mostrarCusto && <th className="px-3 py-3 text-right">Custo un.</th>}
            <th className="px-3 py-3">Origem</th>
            <th className="px-3 py-3">Motivo</th>
            <th className="px-4 py-3">Quem</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-slate-700">
          {movimentacoes.map((m) => {
            const positivo = m.quantity > 0;
            const negativo = m.quantity < 0;
            const sinal = positivo ? '+' : negativo ? '−' : '';
            const qtdAbs = formatarQuantidade(Math.abs(m.quantity));
            const estiloTipo = CORES_TIPO_MOVIMENTACAO[m.kind];

            return (
              <tr key={m.id} className="hover:bg-slate-50/60">
                <td className="px-4 py-2.5 whitespace-nowrap tabular-nums text-slate-600">
                  {formatarDataHora(m.occurred_at)}
                </td>
                {mostrarProduto && (
                  <td className="px-3 py-2.5">
                    <span className="font-mono text-[11px] text-slate-500">{m.item_code}</span>
                    <p className="font-semibold text-slate-900">{m.item_name}</p>
                  </td>
                )}
                <td className="px-3 py-2.5 whitespace-nowrap">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${estiloTipo.classe}`}
                  >
                    {estiloTipo.rotulo}
                  </span>
                </td>
                <td
                  className={`px-3 py-2.5 text-right font-bold whitespace-nowrap tabular-nums ${
                    positivo
                      ? 'text-emerald-700'
                      : negativo
                        ? 'text-red-700'
                        : 'text-slate-600'
                  }`}
                >
                  {sinal}
                  {qtdAbs} {m.item_unit}
                </td>
                <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap tabular-nums text-slate-900">
                  {formatarQuantidade(m.balance_after)} {m.item_unit}
                </td>
                {mostrarCusto && (
                  <td className="px-3 py-2.5 text-right whitespace-nowrap tabular-nums text-slate-700">
                    {m.unit_cost_cents !== null ? formatarReais(m.unit_cost_cents) : '—'}
                  </td>
                )}
                <td className="px-3 py-2.5 whitespace-nowrap">
                  {m.purchase_invoice_id && podeAbrirNota ? (
                    <Link
                      to={`/estoque/notas?nota=${m.purchase_invoice_id}`}
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      {m.reference_label ?? 'Abrir nota'}
                    </Link>
                  ) : m.sale_id ? (
                    <Link
                      to={`/vendas?venda=${m.sale_id}`}
                      className="font-semibold text-blue-600 hover:underline"
                    >
                      {m.reference_label ?? 'Abrir venda'}
                    </Link>
                  ) : (
                    <span className="text-slate-600">{m.reference_label ?? '—'}</span>
                  )}
                </td>
                <td className="px-3 py-2.5 text-slate-600">{m.reason ?? '—'}</td>
                <td className="px-4 py-2.5 whitespace-nowrap text-slate-600">
                  {m.created_by_name}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

