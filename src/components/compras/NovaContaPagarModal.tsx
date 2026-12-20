import { useMemo, useState, type FormEvent } from 'react';
import { Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/useAuth';
import type { FinancialCategory, Supplier } from '../../types/financeiro';
import { converterTextoParaCentavos, formatarReais } from '../../utils/dinheiro';
import { formatarData } from '../../utils/ordens';
import ModalDialogoVendas from '../vendas/ModalDialogoVendas';
import { criarContaPagar } from './fonteDeDados';
import {
  diaLocalCompras,
  dividirEmParcelas,
  somarMeses,
} from './regrasCompras';
import SeletorFornecedor from './SeletorFornecedor';

interface NovaContaPagarModalProps {
  aberto: boolean;
  fornecedores: readonly Supplier[];
  categorias: readonly FinancialCategory[];
  onFechar: () => void;
  onCriada: () => void;
}

type ModoFrequencia = 'unica' | 'parcelada' | 'repetir';

const INPUT =
  'mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none';

export default function NovaContaPagarModal({
  aberto,
  fornecedores,
  categorias,
  onFechar,
  onCriada,
}: NovaContaPagarModalProps) {
  const { profile } = useAuth();
  const atorNome = profile?.full_name || 'Usuário';

  const categoriasDespesa = useMemo(
    () => categorias.filter((c) => c.active && c.kind === 'despesa'),
    [categorias],
  );

  const [fornecedor, setFornecedor] = useState<Supplier | null>(null);
  const [descricao, setDescricao] = useState('');
  const [documento, setDocumento] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [valorTexto, setValorTexto] = useState('');
  const [primeiroVencimento, setPrimeiroVencimento] = useState(() => diaLocalCompras());
  const [modo, setModo] = useState<ModoFrequencia>('unica');
  const [qtdParcelas, setQtdParcelas] = useState('3');
  const [qtdMeses, setQtdMeses] = useState('6');
  const [observacao, setObservacao] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [abertoAnterior, setAbertoAnterior] = useState(false);

  if (aberto !== abertoAnterior) {
    setAbertoAnterior(aberto);
    if (aberto) {
      setFornecedor(null);
      setDescricao('');
      setDocumento('');
      setCategoriaId(categoriasDespesa[0]?.id ?? '');
      setValorTexto('');
      setPrimeiroVencimento(diaLocalCompras());
      setModo('unica');
      setQtdParcelas('3');
      setQtdMeses('6');
      setObservacao('');
      setErro(null);
    }
  }

  const valorCentavos = converterTextoParaCentavos(valorTexto) ?? 0;
  const nParcelas = Math.max(2, Math.min(48, Math.floor(Number(qtdParcelas) || 2)));
  const nMeses = Math.max(2, Math.min(48, Math.floor(Number(qtdMeses) || 2)));

  const previaParcelas = useMemo(() => {
    if (modo !== 'parcelada' || valorCentavos <= 0 || !primeiroVencimento) return null;
    const valores = dividirEmParcelas(valorCentavos, nParcelas);
    const datas = valores.map((_, i) => somarMeses(primeiroVencimento, i));
    return { valores, datas };
  }, [modo, valorCentavos, nParcelas, primeiroVencimento]);

  const previaRepeticao = useMemo(() => {
    if (modo !== 'repetir' || valorCentavos <= 0 || !primeiroVencimento) return null;
    const datas: string[] = [];
    for (let i = 0; i < nMeses; i++) {
      datas.push(somarMeses(primeiroVencimento, i));
    }
    return datas;
  }, [modo, valorCentavos, nMeses, primeiroVencimento]);

  const handleSalvar = async (e: FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!descricao.trim()) {
      setErro('Informe a descrição da conta.');
      return;
    }
    if (!categoriaId) {
      setErro('Escolha a categoria de despesa.');
      return;
    }
    if (valorCentavos <= 0) {
      setErro('Informe um valor maior que zero.');
      return;
    }
    if (!primeiroVencimento) {
      setErro('Informe a data do 1º vencimento.');
      return;
    }

    setSalvando(true);
    try {
      await criarContaPagar(
        {
          supplier_id: fornecedor?.id ?? null,
          description: descricao.trim(),
          document_ref: documento.trim() || null,
          category_id: categoriaId,
          amount_cents: valorCentavos,
          first_due_date: primeiroVencimento,
          installments: modo === 'parcelada' ? nParcelas : 1,
          repeat_months: modo === 'repetir' ? nMeses : 1,
          notes: observacao.trim() || null,
        },
        atorNome,
      );
      onCriada();
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível criar a conta a pagar.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ModalDialogoVendas
      aberto={aberto}
      onFechar={() => {
        if (!salvando) onFechar();
      }}
      titulo="Nova conta a pagar"
      larguraMax="max-w-xl"
    >
      <form onSubmit={(e) => void handleSalvar(e)} className="space-y-4">
        {erro && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {erro}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">
              Fornecedor (opcional)
            </label>
            <SeletorFornecedor
              idPrefixo="nova-conta-forn"
              fornecedores={fornecedores}
              valor={fornecedor}
              onEscolher={setFornecedor}
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Descrição *</label>
            <input
              type="text"
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex.: Aluguel da loja, Energia elétrica..."
              className={INPUT}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Documento</label>
            <input
              type="text"
              value={documento}
              onChange={(e) => setDocumento(e.target.value)}
              placeholder="Boleto, NF, Contrato..."
              className={INPUT}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Categoria *</label>
            <select
              value={categoriaId}
              onChange={(e) => setCategoriaId(e.target.value)}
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
            <label className="block text-xs font-semibold text-slate-700">
              {modo === 'parcelada'
                ? 'Valor total (R$) *'
                : modo === 'repetir'
                  ? 'Valor de cada mês (R$) *'
                  : 'Valor (R$) *'}
            </label>
            <input
              type="text"
              inputMode="decimal"
              value={valorTexto}
              onChange={(e) => setValorTexto(e.target.value)}
              placeholder="0,00"
              className={`${INPUT} text-right tabular-nums`}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">1º vencimento *</label>
            <input
              type="date"
              value={primeiroVencimento}
              onChange={(e) => setPrimeiroVencimento(e.target.value)}
              className={INPUT}
            />
          </div>
        </div>

        {/* Frequência */}
        <div className="space-y-3">
          <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
            {(
              [
                { id: 'unica', rotulo: 'Única' },
                { id: 'parcelada', rotulo: 'Parcelada' },
                { id: 'repetir', rotulo: 'Repetir todo mês' },
              ] as const
            ).map((op) => (
              <button
                key={op.id}
                type="button"
                onClick={() => setModo(op.id)}
                className={`flex-1 rounded-lg px-3 py-1.5 transition ${
                  modo === op.id
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {op.rotulo}
              </button>
            ))}
          </div>

          {modo === 'parcelada' && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-slate-700">Nº de parcelas</label>
                <input
                  type="number"
                  min={2}
                  max={48}
                  value={qtdParcelas}
                  onChange={(e) => setQtdParcelas(e.target.value)}
                  className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-sm tabular-nums text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {previaParcelas && (
                <div className="space-y-1 text-xs text-slate-700">
                  <p className="font-semibold tabular-nums">
                    {nParcelas}x{' '}
                    {previaParcelas.valores
                      .slice(0, 4)
                      .map((v) => formatarReais(v, { comSimbolo: false }))
                      .join(' / ')}
                    {previaParcelas.valores.length > 4 ? ' ...' : ''}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Vencimentos:{' '}
                    {previaParcelas.datas
                      .slice(0, 6)
                      .map((d) => formatarData(d))
                      .join(', ')}
                    {previaParcelas.datas.length > 6
                      ? ` ... até ${formatarData(previaParcelas.datas[previaParcelas.datas.length - 1])}`
                      : ''}
                  </p>
                </div>
              )}
            </div>
          )}

          {modo === 'repetir' && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-slate-700">Nº de meses</label>
                <input
                  type="number"
                  min={2}
                  max={48}
                  value={qtdMeses}
                  onChange={(e) => setQtdMeses(e.target.value)}
                  className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-sm tabular-nums text-slate-800 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {previaRepeticao && (
                <div className="space-y-1 text-xs text-slate-700">
                  <p className="font-semibold tabular-nums">
                    {nMeses} meses de {formatarReais(valorCentavos)} cada
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Vencimentos:{' '}
                    {previaRepeticao
                      .slice(0, 6)
                      .map((d) => formatarData(d))
                      .join(', ')}
                    {previaRepeticao.length > 6
                      ? ` ... até ${formatarData(previaRepeticao[previaRepeticao.length - 1])}`
                      : ''}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Observação</label>
          <textarea
            rows={2}
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Opcional"
            className={INPUT}
          />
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
            disabled={salvando}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {salvando && <Loader2 size={14} className="animate-spin" />}
            Salvar conta
          </button>
        </div>
      </form>
    </ModalDialogoVendas>
  );
}
