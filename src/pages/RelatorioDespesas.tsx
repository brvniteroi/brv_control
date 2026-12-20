import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Loader2, Lock } from 'lucide-react';
import { CartaoNumero } from '../components/relatorios/ComponentesRelatorio';
import { useNivelFinanceiro } from '../components/financeiro/fonteDeDados';
import { ROTULO_FORMA_PAGAMENTO_CURTO } from '../components/vendas/cores';
import { useAuth } from '../contexts/useAuth';
import { relatorioDespesas } from '../services/compras';
import type { ExpenseReport } from '../types/compras';
import { formatarReais } from '../utils/dinheiro';
import { diaLocalCompras } from '../components/compras/regrasCompras';

const caixa = 'rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700';
const diaBr = (dia: string) => dia.split('-').reverse().join('/');
const NOMES_MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const nomeMes = (mes: string) => `${NOMES_MES[Number(mes.slice(5, 7)) - 1]} de ${mes.slice(0, 4)}`;

function deslocarMes(mes: string, n: number): string {
  const [a, m] = mes.split('-').map(Number);
  const d = new Date(a, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

/** Variação contra uma base: "+12%", "−5%" ou nada (sem base). */
function variacao(atual: number, base: number): string | null {
  if (base <= 0) return null;
  const p = Math.round(((atual - base) / base) * 100);
  return `${p > 0 ? '+' : p < 0 ? '−' : ''}${Math.abs(p)}%`;
}

/** Despesas do mês por categoria, pagas e a pagar (só nível financeiro completo; o banco também confere). */
export default function RelatorioDespesas() {
  const { profile } = useAuth();
  const { nivel } = useNivelFinanceiro(profile);
  const [mes, setMes] = useState(() => diaLocalCompras().slice(0, 7));
  const [resposta, setResposta] = useState<{ mes: string; dados?: ExpenseReport; erro?: string } | null>(null);
  const [categoria, setCategoria] = useState('');

  useEffect(() => {
    if (nivel !== 'completo' || !/^\d{4}-\d{2}$/.test(mes)) return;
    let ativo = true;
    relatorioDespesas(mes)
      .then((dados) => ativo && setResposta({ mes, dados }))
      .catch((e) => ativo && setResposta({ mes, erro: e?.message ?? 'Não foi possível carregar o relatório.' }));
    return () => {
      ativo = false;
    };
  }, [mes, nivel]);

  const dados = resposta?.dados;
  const carregando = resposta?.mes !== mes;
  const itens = useMemo(() => (dados?.itens ?? []).filter((i) => !categoria || i.category_id === categoria), [dados, categoria]);
  const aPagar = useMemo(() => (dados?.a_pagar ?? []).filter((c) => !categoria || c.category_id === categoria), [dados, categoria]);
  const hoje = diaLocalCompras();

  function baixarCsv() {
    if (!dados) return;
    const txt = (v: string | null) => `"${(v ?? '').replace(/"/g, '""')}"`;
    const valor = (c: number) => (c / 100).toFixed(2).replace('.', ',');
    const linhas = [
      'Situação;Data;Categoria;Fornecedor;Descrição;Conta;Forma;Valor',
      ...itens.map((i) =>
        ['Pago', diaBr(i.occurred_date), txt(i.category_name), txt(i.supplier_name), txt(i.description), txt(i.account_name),
          ROTULO_FORMA_PAGAMENTO_CURTO[i.method] ?? i.method, valor(i.amount_cents)].join(';'),
      ),
      ...aPagar.map((c) =>
        ['A pagar', diaBr(c.due_date), txt(c.category_name), txt(c.supplier_name), txt(c.description), '', '', valor(c.amount_cents)].join(';'),
      ),
    ];
    const url = URL.createObjectURL(new Blob(['\uFEFF', linhas.join('\r\n')], { type: 'text/csv;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `despesas-${mes}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  if (nivel !== 'completo') {
    return (
      <div className="flex h-96 flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-xs">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <Lock size={24} />
        </div>
        <h1 className="mt-3 text-base font-bold text-slate-800">Acesso restrito</h1>
        <p className="mt-1 max-w-sm text-xs text-slate-500">O relatório de despesas é só para o acesso financeiro completo.</p>
      </div>
    );
  }

  const varAnterior = dados ? variacao(dados.total_pago_cents, dados.total_mes_anterior_cents) : null;
  const varAno = dados ? variacao(dados.total_pago_cents, dados.total_ano_anterior_cents) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Despesas do mês</h1>
          <p className="mt-0.5 text-xs text-slate-500">
            O que saiu do caixa e dos bancos com categoria de despesa, e as contas que ainda vencem no mês.
          </p>
        </div>
        <button
          type="button"
          onClick={baixarCsv}
          disabled={!dados || carregando || (itens.length === 0 && aPagar.length === 0)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-50"
        >
          <Download size={14} /> Baixar planilha (CSV)
        </button>
      </div>

      <search className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row sm:items-center">
        <div className="flex items-center gap-1.5">
          <button type="button" onClick={() => setMes((m) => deslocarMes(m, -1))} aria-label="Mês anterior" className={`${caixa} px-2`}>
            <ChevronLeft size={14} />
          </button>
          <input type="month" aria-label="Mês" value={mes} onChange={(e) => e.target.value && setMes(e.target.value)} className={caixa} />
          <button type="button" onClick={() => setMes((m) => deslocarMes(m, 1))} aria-label="Próximo mês" className={`${caixa} px-2`}>
            <ChevronRight size={14} />
          </button>
        </div>
        <select aria-label="Categoria" value={categoria} onChange={(e) => setCategoria(e.target.value)} className={caixa}>
          <option value="">Todas as categorias</option>
          {(dados?.categorias ?? []).map((c) => (
            <option key={c.category_id} value={c.category_id}>{c.category_name}</option>
          ))}
        </select>
      </search>

      {resposta?.erro && !carregando ? (
        <p className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center text-sm text-rose-700">{resposta.erro}</p>
      ) : !dados ? (
        <div className="flex h-40 items-center justify-center text-slate-400">
          <Loader2 size={24} className="animate-spin" />
        </div>
      ) : (
        <div className={`space-y-4 transition-opacity ${carregando ? 'opacity-50' : ''}`}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <CartaoNumero
              rotulo={`Pago em ${nomeMes(dados.mes)}`}
              valor={formatarReais(dados.total_pago_cents)}
              detalhe={[varAnterior && `${varAnterior} contra o mês anterior`, varAno && `${varAno} contra o ano passado`].filter(Boolean).join(' · ') || undefined}
            />
            <CartaoNumero
              rotulo="A pagar no mês"
              valor={formatarReais(dados.a_pagar_cents)}
              detalhe={`${dados.a_pagar_count} ${dados.a_pagar_count === 1 ? 'conta' : 'contas'}${dados.a_pagar_vencidas_count > 0 ? `, ${dados.a_pagar_vencidas_count} já vencida${dados.a_pagar_vencidas_count === 1 ? '' : 's'}` : ''}`}
            />
            <CartaoNumero rotulo="Total do mês (pago + a pagar)" valor={formatarReais(dados.total_pago_cents + dados.a_pagar_cents)} />
          </div>

          <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <table className="w-full min-w-180 text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th scope="col" className="px-3 py-2.5 text-left">Categoria</th>
                  <th scope="col" className="px-3 py-2.5 text-right">Pago</th>
                  <th scope="col" className="px-3 py-2.5 text-right">% do mês</th>
                  <th scope="col" className="px-3 py-2.5 text-right">Mês anterior</th>
                  <th scope="col" className="px-3 py-2.5 text-right">Mesmo mês, ano passado</th>
                  <th scope="col" className="px-3 py-2.5 text-right">A pagar no mês</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {dados.categorias.map((c) => (
                  <tr
                    key={c.category_id}
                    onClick={() => setCategoria((atual) => (atual === c.category_id ? '' : c.category_id))}
                    className={`cursor-pointer border-b border-slate-100 text-right last:border-0 hover:bg-slate-50 ${categoria === c.category_id ? 'bg-blue-50/60' : ''}`}
                  >
                    <th scope="row" className="px-3 py-2 text-left font-medium text-slate-800">{c.category_name}</th>
                    <td className="whitespace-nowrap px-3 py-2 font-semibold text-slate-800">{formatarReais(c.pago_cents)}</td>
                    <td className="px-3 py-2 text-slate-600">{c.percentual.toLocaleString('pt-BR')}%</td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatarReais(c.mes_anterior_cents)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-500">{formatarReais(c.ano_anterior_cents)}</td>
                    <td className="whitespace-nowrap px-3 py-2 text-slate-700">
                      {c.a_pagar_count > 0 ? `${formatarReais(c.a_pagar_cents)} (${c.a_pagar_count})` : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {dados.categorias.length === 0 && (
              <p className="p-8 text-center text-sm text-slate-500">Nenhuma despesa paga nem conta a vencer em {nomeMes(dados.mes)}.</p>
            )}
          </section>

          <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
            <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-900">Pagamentos do mês ({itens.length})</h2>
            <table className="w-full min-w-200 text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                  <th scope="col" className="px-3 py-2.5 text-left">Data</th>
                  <th scope="col" className="px-3 py-2.5 text-left">Categoria</th>
                  <th scope="col" className="px-3 py-2.5 text-left">Fornecedor e descrição</th>
                  <th scope="col" className="px-3 py-2.5 text-left">Conta</th>
                  <th scope="col" className="px-3 py-2.5 text-right">Valor</th>
                </tr>
              </thead>
              <tbody className="tabular-nums">
                {itens.map((i) => (
                  <tr key={i.movement_id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                    <td className="whitespace-nowrap px-3 py-2 text-xs text-slate-600">{diaBr(i.occurred_date)}</td>
                    <td className="px-3 py-2 text-xs text-slate-600">{i.category_name}</td>
                    <td className="px-3 py-2">
                      <span className="block font-medium text-slate-800">{i.supplier_name ?? i.description}</span>
                      {i.supplier_name && <span className="block text-[11px] text-slate-500">{i.description}</span>}
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-600">
                      {i.account_name} · {ROTULO_FORMA_PAGAMENTO_CURTO[i.method] ?? i.method}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-slate-800">{formatarReais(i.amount_cents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {itens.length === 0 && <p className="p-6 text-center text-sm text-slate-500">Nenhum pagamento neste mês.</p>}
          </section>

          {aPagar.length > 0 && (
            <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
              <h2 className="border-b border-slate-100 px-4 py-3 text-sm font-bold text-slate-900">A pagar no mês ({aPagar.length})</h2>
              <table className="w-full min-w-180 text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    <th scope="col" className="px-3 py-2.5 text-left">Vencimento</th>
                    <th scope="col" className="px-3 py-2.5 text-left">Categoria</th>
                    <th scope="col" className="px-3 py-2.5 text-left">Fornecedor e descrição</th>
                    <th scope="col" className="px-3 py-2.5 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="tabular-nums">
                  {aPagar.map((c) => (
                    <tr key={c.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50">
                      <td className={`whitespace-nowrap px-3 py-2 text-xs ${c.due_date < hoje ? 'font-semibold text-rose-700' : 'text-slate-600'}`}>
                        {diaBr(c.due_date)}{c.due_date < hoje ? ' · vencida' : ''}
                      </td>
                      <td className="px-3 py-2 text-xs text-slate-600">{c.category_name}</td>
                      <td className="px-3 py-2">
                        <span className="block font-medium text-slate-800">{c.supplier_name ?? c.description}</span>
                        {c.supplier_name && <span className="block text-[11px] text-slate-500">{c.description}</span>}
                      </td>
                      <td className="whitespace-nowrap px-3 py-2 text-right font-semibold text-slate-800">{formatarReais(c.amount_cents)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <p className="text-[11px] text-slate-500">
            Entram as saídas com categoria de despesa (contas pagas, despesas avulsas e tarifas de cartão). Ficam de fora transferências entre
            contas, ajustes do caixa e pagamentos estornados. Clique numa categoria para ver só os pagamentos dela.
          </p>
        </div>
      )}
    </div>
  );
}
