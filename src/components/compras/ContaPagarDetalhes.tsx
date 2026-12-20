import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Loader2 } from 'lucide-react';
import type { Payable } from '../../types/compras';
import type { FinancialAccount, FinancialCategory, Supplier } from '../../types/financeiro';
import {
  centavosParaTextoInput,
  converterTextoParaCentavos,
  formatarReais,
} from '../../utils/dinheiro';
import { formatarData, formatarDataHora } from '../../utils/ordens';
import { ROTULO_FORMA_PAGAMENTO } from '../vendas/cores';
import ModalDialogoVendas from '../vendas/ModalDialogoVendas';
import { CORES_SITUACAO_CONTA_PAGAR } from './cores';
import {
  buscarContaPagar,
  cancelarContaPagar,
  editarContaPagar,
  estornarPagamentoConta,
} from './fonteDeDados';
import PagarContaModal from './PagarContaModal';
import {
  diaLocalCompras,
  diferencaDiasLocais,
  situacaoContaPagar,
} from './regrasCompras';
import SeletorFornecedor from './SeletorFornecedor';

interface ContaPagarDetalhesProps {
  contaId: string;
  fornecedores: readonly Supplier[];
  categorias: readonly FinancialCategory[];
  contasFinanceiras: readonly FinancialAccount[];
  onFechar: () => void;
  onAtualizado: () => void;
}

const INPUT =
  'mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none';

export default function ContaPagarDetalhes({
  contaId,
  fornecedores,
  categorias,
  contasFinanceiras,
  onFechar,
  onAtualizado,
}: ContaPagarDetalhesProps) {
  const [conta, setConta] = useState<Payable | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  // Modo editar (só aberta)
  const [editando, setEditando] = useState(false);
  const [edDescricao, setEdDescricao] = useState('');
  const [edDocumento, setEdDocumento] = useState('');
  const [edCategoriaId, setEdCategoriaId] = useState('');
  const [edFornecedor, setEdFornecedor] = useState<Supplier | null>(null);
  const [edVencimento, setEdVencimento] = useState('');
  const [edValorTexto, setEdValorTexto] = useState('');
  const [edObservacao, setEdObservacao] = useState('');

  // Modais
  const [modalPagar, setModalPagar] = useState(false);
  const [modalCancelar, setModalCancelar] = useState(false);
  const [motivoCancelar, setMotivoCancelar] = useState('');
  const [alcanceCancelar, setAlcanceCancelar] = useState<'esta' | 'proximas'>('esta');
  const [modalEstornar, setModalEstornar] = useState(false);
  const [motivoEstornar, setMotivoEstornar] = useState('');

  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      const dados = await buscarContaPagar(contaId);
      setConta(dados);
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível carregar a conta.');
    } finally {
      setCarregando(false);
    }
  }, [contaId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void carregar();
    }, 0);
    return () => clearTimeout(timer);
  }, [carregar]);

  useEffect(() => {
    const aoEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !modalPagar && !modalCancelar && !modalEstornar) {
        onFechar();
      }
    };
    window.addEventListener('keydown', aoEsc);
    return () => window.removeEventListener('keydown', aoEsc);
  }, [onFechar, modalPagar, modalCancelar, modalEstornar]);

  const iniciarEdicao = () => {
    if (!conta) return;
    setEdDescricao(conta.description);
    setEdDocumento(conta.document_ref ?? '');
    setEdCategoriaId(conta.category_id ?? '');
    setEdFornecedor(
      conta.supplier_id
        ? (fornecedores.find((f) => f.id === conta.supplier_id) ?? null)
        : null,
    );
    setEdVencimento(conta.due_date);
    setEdValorTexto(centavosParaTextoInput(conta.amount_cents));
    setEdObservacao(conta.notes ?? '');
    setErro(null);
    setEditando(true);
  };

  const handleSalvarEdicao = async (e: FormEvent) => {
    e.preventDefault();
    if (!conta) return;
    setErro(null);
    const valor = converterTextoParaCentavos(edValorTexto) ?? 0;
    if (!edDescricao.trim()) {
      setErro('Informe a descrição.');
      return;
    }
    if (!edCategoriaId) {
      setErro('Escolha a categoria.');
      return;
    }
    if (valor <= 0) {
      setErro('Informe um valor maior que zero.');
      return;
    }
    if (!edVencimento) {
      setErro('Informe o vencimento.');
      return;
    }

    setSalvando(true);
    try {
      const atualizada = await editarContaPagar({
        id: conta.id,
        description: edDescricao.trim(),
        document_ref: edDocumento.trim() || null,
        category_id: edCategoriaId,
        supplier_id: edFornecedor?.id ?? null,
        due_date: edVencimento,
        amount_cents: valor,
        notes: edObservacao.trim() || null,
      });
      setConta(atualizada);
      setEditando(false);
      onAtualizado();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível salvar a edição.');
    } finally {
      setSalvando(false);
    }
  };

  const handleCancelar = async (e: FormEvent) => {
    e.preventDefault();
    if (!conta) return;
    if (!motivoCancelar.trim()) {
      setErroModal('Informe o motivo do cancelamento.');
      return;
    }
    setSalvando(true);
    setErroModal(null);
    try {
      const atualizada = await cancelarContaPagar(
        conta.id,
        motivoCancelar.trim(),
        conta.recurrence_group_id ? alcanceCancelar : 'esta',
      );
      setConta(atualizada);
      setModalCancelar(false);
      setMotivoCancelar('');
      onAtualizado();
    } catch (err) {
      setErroModal(err instanceof Error ? err.message : 'Não foi possível cancelar a conta.');
    } finally {
      setSalvando(false);
    }
  };

  const handleEstornar = async (e: FormEvent) => {
    e.preventDefault();
    if (!conta) return;
    if (!motivoEstornar.trim()) {
      setErroModal('Informe o motivo do estorno.');
      return;
    }
    setSalvando(true);
    setErroModal(null);
    try {
      const atualizada = await estornarPagamentoConta(conta.id, motivoEstornar.trim());
      setConta(atualizada);
      setModalEstornar(false);
      setMotivoEstornar('');
      onAtualizado();
    } catch (err) {
      setErroModal(err instanceof Error ? err.message : 'Não foi possível estornar o pagamento.');
    } finally {
      setSalvando(false);
    }
  };

  const hoje = diaLocalCompras();
  const sit = conta ? situacaoContaPagar(conta, hoje) : null;
  const diasAtraso =
    conta && sit === 'vencida' ? diferencaDiasLocais(conta.due_date, hoje) : 0;
  const categoriasDespesa = categorias.filter((c) => c.active && c.kind === 'despesa');

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onFechar}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ArrowLeft size={14} />
              Voltar
            </button>

            {conta && sit && (
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-base font-bold text-slate-900">
                    {conta.description}
                    {conta.installment_label ? ` (${conta.installment_label})` : ''}
                  </h1>
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${CORES_SITUACAO_CONTA_PAGAR[sit].classe}`}
                  >
                    {CORES_SITUACAO_CONTA_PAGAR[sit].rotulo}
                    {sit === 'vencida' && diasAtraso > 0 ? ` · há ${diasAtraso} dias` : ''}
                  </span>
                </div>
                <p className="text-xs text-slate-500">
                  Vencimento {formatarData(conta.due_date)} ·{' '}
                  <strong className="tabular-nums text-slate-700">
                    {formatarReais(conta.amount_cents)}
                  </strong>
                </p>
              </div>
            )}
          </div>

          {conta && !editando && (
            <div className="flex flex-wrap items-center gap-2">
              {conta.status === 'aberta' && (
                <>
                  <button
                    type="button"
                    onClick={() => setModalPagar(true)}
                    className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                  >
                    Pagar
                  </button>
                  <button
                    type="button"
                    onClick={iniciarEdicao}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setErroModal(null);
                      setMotivoCancelar('');
                      setAlcanceCancelar('esta');
                      setModalCancelar(true);
                    }}
                    className="rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                  >
                    Cancelar
                  </button>
                </>
              )}

              {conta.status === 'paga' && (
                <button
                  type="button"
                  onClick={() => {
                    setErroModal(null);
                    setMotivoEstornar('');
                    setModalEstornar(true);
                  }}
                  className="rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
                >
                  Estornar pagamento
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-5 px-4 py-5 sm:px-6">
        {carregando ? (
          <div className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-16 text-slate-500">
            <Loader2 size={20} className="mr-2 animate-spin text-blue-600" />
            <span className="text-sm font-medium">Carregando conta...</span>
          </div>
        ) : !conta ? (
          <div className="rounded-2xl border border-red-200 bg-white p-8 text-center">
            <p className="text-sm font-semibold text-red-700">
              {erro ?? 'Conta não encontrada.'}
            </p>
          </div>
        ) : editando ? (
          <form
            onSubmit={(e) => void handleSalvarEdicao(e)}
            className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <h2 className="text-sm font-bold text-slate-900">Editar conta</h2>
            {erro && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {erro}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Descrição *</label>
                <input
                  type="text"
                  value={edDescricao}
                  onChange={(e) => setEdDescricao(e.target.value)}
                  className={INPUT}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Fornecedor</label>
                <SeletorFornecedor
                  idPrefixo="editar-conta-forn"
                  fornecedores={fornecedores}
                  valor={edFornecedor}
                  onEscolher={setEdFornecedor}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Documento</label>
                <input
                  type="text"
                  value={edDocumento}
                  onChange={(e) => setEdDocumento(e.target.value)}
                  className={INPUT}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Categoria *</label>
                <select
                  value={edCategoriaId}
                  onChange={(e) => setEdCategoriaId(e.target.value)}
                  className={INPUT}
                >
                  <option value="">Selecione...</option>
                  {categoriasDespesa.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Vencimento *</label>
                <input
                  type="date"
                  value={edVencimento}
                  onChange={(e) => setEdVencimento(e.target.value)}
                  className={INPUT}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Valor (R$) *</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={edValorTexto}
                  onChange={(e) => setEdValorTexto(e.target.value)}
                  className={`${INPUT} text-right tabular-nums`}
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700">Observação</label>
                <textarea
                  rows={2}
                  value={edObservacao}
                  onChange={(e) => setEdObservacao(e.target.value)}
                  className={INPUT}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                disabled={salvando}
                onClick={() => setEditando(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={salvando}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {salvando && <Loader2 size={14} className="animate-spin" />}
                Salvar alterações
              </button>
            </div>
          </form>
        ) : (
          <>
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-bold text-slate-900">Dados da conta</h2>
              <div className="mt-3 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <span className="text-slate-500">Fornecedor</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {conta.supplier_name ?? '—'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Categoria</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {conta.category_name ?? '—'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Documento</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {conta.purchase_invoice_id ? (
                      <Link
                        to={`/estoque/notas?nota=${conta.purchase_invoice_id}`}
                        className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                      >
                        {conta.document_ref ?? 'Ver nota de compra'}
                        <ExternalLink size={12} />
                      </Link>
                    ) : (
                      (conta.document_ref ?? '—')
                    )}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Vencimento</span>
                  <p className="mt-0.5 font-semibold tabular-nums text-slate-900">
                    {formatarData(conta.due_date)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Valor</span>
                  <p className="mt-0.5 font-bold tabular-nums text-slate-900">
                    {formatarReais(conta.amount_cents)}
                  </p>
                </div>
                <div>
                  <span className="text-slate-500">Parcela / Repetição</span>
                  <p className="mt-0.5 font-semibold text-slate-900">
                    {conta.installment_label ?? 'Única'}
                    {conta.recurrence_group_id ? ' · Repetição mensal' : ''}
                  </p>
                </div>
                {conta.notes && (
                  <div className="sm:col-span-2 lg:col-span-3">
                    <span className="text-slate-500">Observação</span>
                    <p className="mt-0.5 whitespace-pre-line text-slate-700">{conta.notes}</p>
                  </div>
                )}
              </div>
            </section>

            {/* Pagamento (quando paga) */}
            {conta.status === 'paga' && (
              <section className="rounded-2xl border border-emerald-200 bg-white p-5">
                <h2 className="text-sm font-bold text-slate-900">Pagamento</h2>
                <div className="mt-3 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <span className="text-slate-500">Pago em</span>
                    <p className="mt-0.5 font-semibold tabular-nums text-slate-900">
                      {formatarData(conta.paid_date)}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Conta de saída</span>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {conta.payment_account_name ?? '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Forma</span>
                    <p className="mt-0.5 font-semibold text-slate-900">
                      {conta.payment_method ? ROTULO_FORMA_PAGAMENTO[conta.payment_method] : '—'}
                    </p>
                  </div>
                  <div>
                    <span className="text-slate-500">Valor pago</span>
                    <p className="mt-0.5 font-bold tabular-nums text-emerald-700">
                      {formatarReais(conta.paid_amount_cents ?? conta.amount_cents)}
                    </p>
                    {(conta.interest_cents > 0 || conta.discount_cents > 0) && (
                      <p className="text-[11px] tabular-nums text-slate-500">
                        {conta.interest_cents > 0
                          ? `+ juros ${formatarReais(conta.interest_cents)} `
                          : ''}
                        {conta.discount_cents > 0
                          ? `− desc. ${formatarReais(conta.discount_cents)}`
                          : ''}
                      </p>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Histórico curto */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-sm font-bold text-slate-900">Histórico</h2>
              <ul className="mt-2.5 space-y-1.5 text-xs text-slate-600">
                <li>
                  Criada por <strong className="text-slate-800">{conta.created_by_name}</strong> em{' '}
                  {formatarDataHora(conta.created_at)}.
                </li>
                {conta.status === 'paga' && conta.paid_date && (
                  <li>
                    Paga em <strong className="text-slate-800">{formatarData(conta.paid_date)}</strong>{' '}
                    ({conta.payment_account_name ?? '—'}).
                  </li>
                )}
                {conta.status === 'cancelada' && (
                  <li className="text-red-700">
                    Cancelada: {conta.cancel_reason ?? 'Sem motivo informado.'}
                  </li>
                )}
              </ul>
            </section>
          </>
        )}
      </main>

      {/* Modal: Pagar */}
      <PagarContaModal
        conta={modalPagar ? conta : null}
        contasFinanceiras={contasFinanceiras}
        onFechar={() => setModalPagar(false)}
        onPago={() => {
          setModalPagar(false);
          void carregar();
          onAtualizado();
        }}
      />

      {/* Modal: Cancelar */}
      <ModalDialogoVendas
        aberto={modalCancelar}
        onFechar={() => {
          if (!salvando) setModalCancelar(false);
        }}
        titulo="Cancelar conta"
        larguraMax="max-w-md"
      >
        <form onSubmit={(e) => void handleCancelar(e)} className="space-y-4">
          {erroModal && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {erroModal}
            </div>
          )}

          {conta?.recurrence_group_id && (
            <div>
              <span className="block text-xs font-semibold text-slate-700">
                Esta conta faz parte de uma repetição mensal
              </span>
              <div className="mt-2 flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setAlcanceCancelar('esta')}
                  className={`flex-1 rounded-lg px-3 py-1.5 transition ${
                    alcanceCancelar === 'esta'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  Só esta
                </button>
                <button
                  type="button"
                  onClick={() => setAlcanceCancelar('proximas')}
                  className={`flex-1 rounded-lg px-3 py-1.5 transition ${
                    alcanceCancelar === 'proximas'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600'
                  }`}
                >
                  Esta e as próximas
                </button>
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">Motivo *</label>
            <textarea
              rows={3}
              value={motivoCancelar}
              onChange={(e) => setMotivoCancelar(e.target.value)}
              placeholder="Informe o motivo do cancelamento"
              className={INPUT}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={salvando}
              onClick={() => setModalCancelar(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Voltar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {salvando && <Loader2 size={14} className="animate-spin" />}
              Cancelar conta
            </button>
          </div>
        </form>
      </ModalDialogoVendas>

      {/* Modal: Estornar pagamento */}
      <ModalDialogoVendas
        aberto={modalEstornar}
        onFechar={() => {
          if (!salvando) setModalEstornar(false);
        }}
        titulo="Estornar pagamento"
        larguraMax="max-w-md"
      >
        <form onSubmit={(e) => void handleEstornar(e)} className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
            O pagamento será estornado no extrato e a conta volta a ficar em aberto.
          </div>

          {erroModal && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {erroModal}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">Motivo *</label>
            <textarea
              rows={3}
              value={motivoEstornar}
              onChange={(e) => setMotivoEstornar(e.target.value)}
              placeholder="Informe o motivo do estorno"
              className={INPUT}
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={salvando}
              onClick={() => setModalEstornar(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={salvando}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {salvando && <Loader2 size={14} className="animate-spin" />}
              Estornar pagamento
            </button>
          </div>
        </form>
      </ModalDialogoVendas>
    </div>
  );
}
