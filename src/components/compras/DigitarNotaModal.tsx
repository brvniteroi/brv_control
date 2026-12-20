import { useState, type FormEvent } from 'react';
import { Loader2, Plus, Trash2 } from 'lucide-react';
import type { PurchaseInvoiceDetail } from '../../types/compras';
import type { Supplier } from '../../types/financeiro';
import {
  converterTextoParaCentavos,
  formatarReais,
  somarCentavos,
  subtrairCentavos,
} from '../../utils/dinheiro';
import { UNIDADES_CATALOGO } from '../vendas/cores';
import ModalDialogoVendas from '../vendas/ModalDialogoVendas';
import { criarNotaManual } from './fonteDeDados';
import { diaLocalCompras, parseNumeroPtBr } from './regrasCompras';
import SeletorFornecedor from './SeletorFornecedor';

interface DigitarNotaModalProps {
  aberto: boolean;
  fornecedores: readonly Supplier[];
  onFechar: () => void;
  onCriada: (nota: PurchaseInvoiceDetail) => void;
}

interface LinhaItemManual {
  uid: string;
  description: string;
  supplier_code: string;
  unit: string;
  quantityTexto: string;
  unitPriceTexto: string;
}

const INPUT =
  'mt-1.5 block w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none';

const CAMPO_CELULA =
  'block w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 focus:border-blue-500 focus:outline-none';

function novaLinha(): LinhaItemManual {
  return {
    uid: `item-${Date.now()}-${Math.random()}`,
    description: '',
    supplier_code: '',
    unit: 'UN',
    quantityTexto: '1',
    unitPriceTexto: '',
  };
}

export default function DigitarNotaModal({
  aberto,
  fornecedores,
  onFechar,
  onCriada,
}: DigitarNotaModalProps) {
  const [fornecedor, setFornecedor] = useState<Supplier | null>(null);
  const [numero, setNumero] = useState('');
  const [serie, setSerie] = useState('1');
  const [chave, setChave] = useState('');
  const [dataEmissao, setDataEmissao] = useState(() => diaLocalCompras());
  const [itens, setItens] = useState<LinhaItemManual[]>(() => [novaLinha()]);
  const [freteTexto, setFreteTexto] = useState('');
  const [descontoTexto, setDescontoTexto] = useState('');
  const [outrasTexto, setOutrasTexto] = useState('');
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const atualizarItem = (uid: string, parcial: Partial<LinhaItemManual>) => {
    setItens((prev) => prev.map((it) => (it.uid === uid ? { ...it, ...parcial } : it)));
  };

  const totalLinha = (it: LinhaItemManual): number => {
    const q = parseNumeroPtBr(it.quantityTexto) ?? 0;
    const u = converterTextoParaCentavos(it.unitPriceTexto) ?? 0;
    return q > 0 && u > 0 ? Math.round(q * u) : 0;
  };

  const totalProdutos = itens.reduce((acc, it) => somarCentavos(acc, totalLinha(it)), 0);
  const freteCents = Math.max(0, converterTextoParaCentavos(freteTexto) ?? 0);
  const descontoCents = Math.max(0, converterTextoParaCentavos(descontoTexto) ?? 0);
  const outrasCents = Math.max(0, converterTextoParaCentavos(outrasTexto) ?? 0);
  const totalNota = Math.max(
    0,
    subtrairCentavos(somarCentavos(totalProdutos, freteCents, outrasCents), descontoCents),
  );

  const limpar = () => {
    setFornecedor(null);
    setNumero('');
    setSerie('1');
    setChave('');
    setDataEmissao(diaLocalCompras());
    setItens([novaLinha()]);
    setFreteTexto('');
    setDescontoTexto('');
    setOutrasTexto('');
    setErro(null);
  };

  const handleFechar = () => {
    if (salvando) return;
    limpar();
    onFechar();
  };

  const handleSalvar = async (e: FormEvent) => {
    e.preventDefault();
    setErro(null);

    if (!fornecedor) {
      setErro('Escolha o fornecedor da nota.');
      return;
    }
    if (!numero.trim()) {
      setErro('Informe o número da nota.');
      return;
    }
    const chaveDigitos = chave.replace(/\D/g, '');
    if (chaveDigitos && chaveDigitos.length !== 44) {
      setErro('A chave de acesso deve ter exatamente 44 dígitos.');
      return;
    }

    const itensValidos = itens.map((it, idx) => {
      const qtd = parseNumeroPtBr(it.quantityTexto);
      const unit = converterTextoParaCentavos(it.unitPriceTexto);
      if (!it.description.trim()) {
        throw new Error(`Informe a descrição no item ${idx + 1}.`);
      }
      if (qtd === null || qtd <= 0) {
        throw new Error(`Informe a quantidade maior que zero no item ${idx + 1}.`);
      }
      if (unit === null || unit <= 0) {
        throw new Error(`Informe o valor unitário no item ${idx + 1}.`);
      }
      return {
        description: it.description.trim(),
        supplier_code: it.supplier_code.trim() || null,
        unit: it.unit.trim().toUpperCase() || 'UN',
        quantity: qtd,
        unit_price_cents: unit,
      };
    });

    setSalvando(true);
    try {
      const criada = await criarNotaManual({
        supplier_id: fornecedor.id,
        number: numero.trim(),
        series: serie.trim() || null,
        access_key: chaveDigitos || null,
        issued_date: dataEmissao || diaLocalCompras(),
        freight_cents: freteCents,
        discount_cents: descontoCents,
        other_cents: outrasCents,
        items: itensValidos,
      });
      limpar();
      onCriada(criada);
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível salvar a nota.');
    } finally {
      setSalvando(false);
    }
  };

  return (
    <ModalDialogoVendas
      aberto={aberto}
      onFechar={handleFechar}
      titulo="Digitar nota"
      larguraMax="max-w-4xl"
    >
      <form
        onSubmit={(e) => {
          try {
            void handleSalvar(e);
          } catch (err) {
            setErro(err instanceof Error ? err.message : 'Revise os campos da nota.');
          }
        }}
        className="space-y-4"
      >
        {erro && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {erro}
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <label className="block text-xs font-semibold text-slate-700">Fornecedor *</label>
            <SeletorFornecedor
              idPrefixo="digitar-nota-forn"
              fornecedores={fornecedores}
              valor={fornecedor}
              onEscolher={setFornecedor}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-slate-700">Número *</label>
            <input
              type="text"
              value={numero}
              onChange={(e) => setNumero(e.target.value)}
              placeholder="12345"
              className={INPUT}
            />
          </div>
          <div className="sm:col-span-1">
            <label className="block text-xs font-semibold text-slate-700">Série</label>
            <input
              type="text"
              value={serie}
              onChange={(e) => setSerie(e.target.value)}
              placeholder="1"
              className={INPUT}
            />
          </div>
          <div className="sm:col-span-3">
            <label className="block text-xs font-semibold text-slate-700">Emissão *</label>
            <input
              type="date"
              value={dataEmissao}
              onChange={(e) => setDataEmissao(e.target.value)}
              className={INPUT}
            />
          </div>
          <div className="sm:col-span-12">
            <label className="block text-xs font-semibold text-slate-700">
              Chave de acesso (opcional, 44 dígitos)
            </label>
            <input
              type="text"
              value={chave}
              onChange={(e) => setChave(e.target.value.replace(/\D/g, '').slice(0, 44))}
              placeholder="Somente números"
              className={`${INPUT} font-mono text-xs`}
            />
          </div>
        </div>

        {/* Itens em tabela compacta (Regra 8 do GEMINI.md) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">Itens</h3>
            <button
              type="button"
              onClick={() => setItens((prev) => [...prev, novaLinha()])}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Plus size={13} />
              Adicionar item
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-2.5 py-2">Descrição</th>
                  <th className="w-28 px-2 py-2">Cód. forn.</th>
                  <th className="w-20 px-2 py-2">Unid.</th>
                  <th className="w-20 px-2 py-2 text-right">Qtd</th>
                  <th className="w-28 px-2 py-2 text-right">Unitário (R$)</th>
                  <th className="w-28 px-2.5 py-2 text-right">Total</th>
                  <th className="w-9 px-1 py-2" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {itens.map((it) => (
                  <tr key={it.uid}>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        value={it.description}
                        onChange={(e) => atualizarItem(it.uid, { description: e.target.value })}
                        placeholder="Descrição do produto"
                        className={CAMPO_CELULA}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        value={it.supplier_code}
                        onChange={(e) => atualizarItem(it.uid, { supplier_code: e.target.value })}
                        placeholder="Código"
                        className={CAMPO_CELULA}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <select
                        value={it.unit}
                        onChange={(e) => atualizarItem(it.uid, { unit: e.target.value })}
                        className={CAMPO_CELULA}
                      >
                        {UNIDADES_CATALOGO.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={it.quantityTexto}
                        onChange={(e) => atualizarItem(it.uid, { quantityTexto: e.target.value })}
                        className={`${CAMPO_CELULA} text-right tabular-nums`}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={it.unitPriceTexto}
                        onChange={(e) => atualizarItem(it.uid, { unitPriceTexto: e.target.value })}
                        placeholder="0,00"
                        className={`${CAMPO_CELULA} text-right tabular-nums`}
                      />
                    </td>
                    <td className="px-2.5 py-1.5 text-right font-semibold tabular-nums text-slate-900">
                      {formatarReais(totalLinha(it))}
                    </td>
                    <td className="px-1 py-1.5 text-center">
                      {itens.length > 1 && (
                        <button
                          type="button"
                          onClick={() => setItens((prev) => prev.filter((x) => x.uid !== it.uid))}
                          aria-label="Remover item"
                          className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Acréscimos, desconto e total */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Frete (R$)</label>
            <input
              type="text"
              inputMode="decimal"
              value={freteTexto}
              onChange={(e) => setFreteTexto(e.target.value)}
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
          <div>
            <label className="block text-xs font-semibold text-slate-700">Outras despesas (R$)</label>
            <input
              type="text"
              inputMode="decimal"
              value={outrasTexto}
              onChange={(e) => setOutrasTexto(e.target.value)}
              placeholder="0,00"
              className={`${INPUT} text-right tabular-nums`}
            />
          </div>
          <div className="flex flex-col justify-end rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-right">
            <span className="text-[11px] font-medium text-slate-500">Total da nota</span>
            <span className="text-base font-bold tabular-nums text-slate-900">
              {formatarReais(totalNota)}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={handleFechar}
            disabled={salvando}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancelar
          </button>
          <button
            type="submit"
            disabled={salvando}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {salvando && <Loader2 size={14} className="animate-spin" />}
            Salvar
          </button>
        </div>
      </form>
    </ModalDialogoVendas>
  );
}

