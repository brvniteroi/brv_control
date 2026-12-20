import { useMemo, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import type { Payable } from '../../types/compras';
import type { FinancialAccount, FinancialPaymentMethod } from '../../types/financeiro';
import {
  converterTextoParaCentavos,
  formatarReais,
  somarCentavos,
  subtrairCentavos,
} from '../../utils/dinheiro';
import { formatarData } from '../../utils/ordens';
import { ROTULO_FORMA_PAGAMENTO } from '../vendas/cores';
import ModalDialogoVendas from '../vendas/ModalDialogoVendas';
import { pagarContaPagar } from './fonteDeDados';
import { diaLocalCompras } from './regrasCompras';

interface PagarContaModalProps {
  conta: Payable | null;
  contasFinanceiras: readonly FinancialAccount[];
  onFechar: () => void;
  onPago: () => void;
}

const TODAS_FORMAS: FinancialPaymentMethod[] = [
  'pix',
  'boleto',
  'transferencia',
  'debito',
  'credito',
  'cheque',
  'dinheiro',
];

const INPUT =
  'mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500';

export default function PagarContaModal({
  conta,
  contasFinanceiras,
  onFechar,
  onPago,
}: PagarContaModalProps) {
  const contasAtivas = useMemo(
    () => contasFinanceiras.filter((c) => c.active),
    [contasFinanceiras],
  );
  const hoje = diaLocalCompras();

  const [dataPagamento, setDataPagamento] = useState(hoje);
  const [contaSaidaId, setContaSaidaId] = useState('');
  const [forma, setForma] = useState<FinancialPaymentMethod>('pix');
  const [jurosTexto, setJurosTexto] = useState('');
  const [descontoTexto, setDescontoTexto] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [contaIdAnterior, setContaIdAnterior] = useState<string | null>(null);

  const contaIdAtual = conta?.id ?? null;
  if (contaIdAtual !== contaIdAnterior) {
    setContaIdAnterior(contaIdAtual);
    if (conta) {
      const bancoPadrao = contasAtivas.find((c) => c.kind === 'banco') ?? contasAtivas[0];
      setDataPagamento(diaLocalCompras());
      setContaSaidaId(bancoPadrao?.id ?? '');
      setForma(bancoPadrao?.kind === 'caixa' ? 'dinheiro' : 'pix');
      setJurosTexto('');
      setDescontoTexto('');
      setErro(null);
    }
  }

  const contaSelecionada = contasAtivas.find((c) => c.id === contaSaidaId);
  const ehCaixa = contaSelecionada?.kind === 'caixa';
  // Mesma regra do extrato: conta de caixa só com data de hoje e forma dinheiro; nos bancos, sem dinheiro
  const formasDisponiveis = TODAS_FORMAS.filter((m) => (m === 'dinheiro') === ehCaixa);

  const jurosCents = Math.max(0, converterTextoParaCentavos(jurosTexto) ?? 0);
  const descontoCents = Math.max(0, converterTextoParaCentavos(descontoTexto) ?? 0);
  const valorConta = conta?.amount_cents ?? 0;
  const valorPago = subtrairCentavos(somarCentavos(valorConta, jurosCents), descontoCents);

  const handleTrocarConta = (id: string) => {
    setContaSaidaId(id);
    const nova = contasAtivas.find((c) => c.id === id);
    if (nova?.kind === 'caixa') {
      setDataPagamento(hoje);
      setForma('dinheiro');
    } else if (forma === 'dinheiro') {
      setForma('pix');
    }
  };

  const handlePagar = async (e: FormEvent) => {
    e.preventDefault();
    if (!conta) return;
    setErro(null);

    if (!contaSaidaId) {
      setErro('Escolha a conta de saída.');
      return;
    }
    if (valorPago <= 0) {
      setErro('O valor pago precisa ser maior que zero.');
      return;
    }

    setSalvando(true);
    try {
      await pagarContaPagar({
        id: conta.id,
        paid_date: ehCaixa ? hoje : dataPagamento,
        account_id: contaSaidaId,
        method: ehCaixa ? 'dinheiro' : forma,
        interest_cents: jurosCents,
        discount_cents: descontoCents,
      });
      onPago();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível registrar o pagamento.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ModalDialogoVendas
      aberto={conta !== null}
      onFechar={() => {
        if (!salvando) onFechar();
      }}
      titulo="Pagar conta"
      larguraMax="max-w-md"
    >
      {conta && (
        <form onSubmit={(e) => void handlePagar(e)} className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs">
            <p className="font-semibold text-slate-900">
              {conta.description}
              {conta.installment_label ? ` (${conta.installment_label})` : ''}
            </p>
            <p className="mt-0.5 text-slate-500">
              {conta.supplier_name ? `${conta.supplier_name} · ` : ''}
              Vencimento {formatarData(conta.due_date)}
            </p>
          </div>

          {erro && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {erro}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Conta de saída *</label>
              <select
                value={contaSaidaId}
                onChange={(e) => handleTrocarConta(e.target.value)}
                className={INPUT}
              >
                <option value="">Selecione...</option>
                {contasAtivas.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Forma *</label>
              <select
                value={ehCaixa ? 'dinheiro' : forma}
                disabled={ehCaixa}
                onChange={(e) => setForma(e.target.value as FinancialPaymentMethod)}
                className={INPUT}
              >
                {formasDisponiveis.map((m) => (
                  <option key={m} value={m}>
                    {ROTULO_FORMA_PAGAMENTO[m]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Data do pagamento *
              </label>
              <input
                type="date"
                value={ehCaixa ? hoje : dataPagamento}
                disabled={ehCaixa}
                onChange={(e) => setDataPagamento(e.target.value)}
                className={INPUT}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Valor da conta</label>
              <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-right text-sm font-semibold tabular-nums text-slate-800">
                {formatarReais(valorConta)}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Juros / multa (R$)</label>
              <input
                type="text"
                inputMode="decimal"
                value={jurosTexto}
                onChange={(e) => setJurosTexto(e.target.value)}
                placeholder="0,00"
                className={`${INPUT} text-right tabular-nums`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Desconto (R$)</label>
              <input
                type="text"
                inputMode="decimal"
                value={descontoTexto}
                onChange={(e) => setDescontoTexto(e.target.value)}
                placeholder="0,00"
                className={`${INPUT} text-right tabular-nums`}
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3">
            <span className="text-xs font-semibold text-blue-900">Valor pago</span>
            <span className="text-lg font-bold tabular-nums text-blue-900">
              {formatarReais(Math.max(0, valorPago))}
            </span>
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <button
              type="button"
              disabled={salvando}
              onClick={onFechar}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando || valorPago <= 0}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {salvando && <Loader2 size={14} className="animate-spin" />}
              Confirmar pagamento
            </button>
          </div>
        </form>
      )}
    </ModalDialogoVendas>
  );
}
