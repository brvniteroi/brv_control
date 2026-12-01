import { useEffect, useMemo, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { climaMensal, LIMITE_DIA_CALOR, LOCAL_CLIMA, type MesClima } from '../../services/clima';
import type { MesVendas } from '../../services/relatorioVendas';
import { AVISO_DO_ANO, reais } from '../../utils/relatorioVendas';

const MESES_LONGOS = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
/** O histórico do SicWeb tem valores confiáveis a partir de 2011 (2008-2009 sem valores, 2010 incompleto). */
const ANO_INICIAL = 2011;

const FAIXAS: { rotulo: string; ate: number }[] = [
  { rotulo: 'Até 26 °C', ate: 26 },
  { rotulo: '26 a 28 °C', ate: 28 },
  { rotulo: '28 a 30 °C', ate: 30 },
  { rotulo: '30 a 32 °C', ate: 32 },
  { rotulo: '32 °C ou mais', ate: Infinity },
];

const graus = (v: number) => `${v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} °C`;
const porcento = (indice: number | null) => {
  if (indice === null) return '—';
  const p = Math.round((indice - 1) * 100);
  return p === 0 ? 'na média' : `${p > 0 ? '+' : ''}${p}%`;
};
const corIndice = (indice: number | null) =>
  indice === null ? 'text-slate-400' : indice >= 1.05 ? 'text-emerald-700' : indice <= 0.95 ? 'text-rose-700' : 'text-slate-700';

/** Dia anterior a hoje no fuso local (o histórico do tempo chega até poucos dias atrás). */
function ontem(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toLocaleDateString('sv-SE');
}

interface CalorVendasProps {
  meses: MesVendas[];
  ultimoDia: string;
}

/**
 * "Calor e vendas" no Relatório de vendas (pedido do Braulio, 2026-11-30): cruza o faturamento mês a mês com o histórico
 * do tempo de Niterói (Open-Meteo). Para tirar o efeito do crescimento da loja, cada mês é comparado com a média do
 * próprio ano ("+30%" = vendeu 30% acima da média mensal daquele ano). Duas visões: por faixa de calor e o mesmo mês em
 * todos os anos.
 */
export default function CalorVendas({ meses, ultimoDia }: CalorVendasProps) {
  const [clima, setClima] = useState<MesClima[] | null>(null);
  const [semDados, setSemDados] = useState<string[]>([]);
  const [erro, setErro] = useState<string | null>(null);
  const mesAtual = Number(ultimoDia.slice(5, 7));
  const anoAtual = Number(ultimoDia.slice(0, 4));
  const [mesEscolhido, setMesEscolhido] = useState(mesAtual);

  useEffect(() => {
    let ativo = true;
    const fim = ultimoDia < ontem() ? ultimoDia : ontem();
    climaMensal(ANO_INICIAL, fim)
      .then((h) => {
        if (!ativo) return;
        setClima(h.meses);
        setSemDados(h.semDados);
      })
      .catch((e: unknown) => ativo && setErro(e instanceof Error ? e.message : 'Não foi possível carregar o histórico do tempo.'));
    return () => {
      ativo = false;
    };
  }, [ultimoDia]);

  // Cada mês com o "índice" = faturamento (e vendas) dividido pela média mensal do próprio ano.
  // Fica de fora o mês em andamento e os anos sem valores confiáveis.
  const linhas = useMemo(() => {
    const chaveAtual = anoAtual * 100 + mesAtual;
    const completos = meses.filter(
      (m) => m.ano >= ANO_INICIAL && !AVISO_DO_ANO[m.ano] && m.ano * 100 + m.mes < chaveAtual && m.total > 0,
    );
    const somaAno = new Map<number, { total: number; vendas: number; meses: number }>();
    for (const m of completos) {
      const s = somaAno.get(m.ano) ?? { total: 0, vendas: 0, meses: 0 };
      s.total += m.total;
      s.vendas += m.vendas;
      s.meses += 1;
      somaAno.set(m.ano, s);
    }
    const climaPorMes = new Map((clima ?? []).map((c) => [c.ano * 100 + c.mes, c]));
    return completos.map((m) => {
      const s = somaAno.get(m.ano)!;
      // Ano com poucos meses (ex.: o atual em janeiro) não dá uma média confiável
      const confiavel = s.meses >= 6;
      return {
        ...m,
        clima: climaPorMes.get(m.ano * 100 + m.mes) ?? null,
        indiceTotal: confiavel ? m.total / (s.total / s.meses) : null,
        indiceVendas: confiavel ? m.vendas / (s.vendas / s.meses) : null,
      };
    });
  }, [meses, clima, anoAtual, mesAtual]);

  const faixas = useMemo(
    () =>
      FAIXAS.map((f, i) => {
        const de = i === 0 ? -Infinity : FAIXAS[i - 1].ate;
        const dentro = linhas.filter((l) => l.clima && l.indiceTotal !== null && l.clima.mediaMax >= de && l.clima.mediaMax < f.ate);
        const media = (v: (l: (typeof dentro)[number]) => number) => (dentro.length ? dentro.reduce((s, l) => s + v(l), 0) / dentro.length : null);
        return {
          rotulo: f.rotulo,
          meses: dentro.length,
          total: media((l) => l.indiceTotal!),
          vendas: media((l) => l.indiceVendas!),
        };
      }),
    [linhas],
  );

  const doMes = useMemo(() => {
    const porAno = new Map(meses.filter((m) => m.mes === mesEscolhido).map((m) => [m.ano, m]));
    const indices = new Map(linhas.filter((l) => l.mes === mesEscolhido).map((l) => [l.ano, l]));
    const climaPorAno = new Map((clima ?? []).filter((c) => c.mes === mesEscolhido).map((c) => [c.ano, c]));
    const anos: number[] = [];
    for (let a = anoAtual; a >= ANO_INICIAL; a--) if (porAno.has(a) || climaPorAno.has(a)) anos.push(a);
    return anos.map((ano) => ({
      ano,
      venda: porAno.get(ano) ?? null,
      clima: climaPorAno.get(ano) ?? null,
      indice: indices.get(ano)?.indiceTotal ?? null,
      emAndamento: ano === anoAtual && mesEscolhido === mesAtual,
    }));
  }, [meses, linhas, clima, mesEscolhido, anoAtual, mesAtual]);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold text-slate-800">Calor e vendas</h2>
        <a
          href="https://open-meteo.com/"
          target="_blank"
          rel="noreferrer"
          className="text-[11px] text-slate-400 hover:text-slate-600 hover:underline"
          title="Histórico do tempo: Open-Meteo.com (CC BY 4.0), reanálise ERA5"
        >
          Tempo em {LOCAL_CLIMA.nome}: Open-Meteo
        </a>
      </div>
      <p className="mt-0.5 text-xs text-slate-500">
        Cada mês comparado com a média mensal do próprio ano, para o crescimento da loja não confundir. Temperatura = média das
        máximas do mês. Desde {ANO_INICIAL}, sem o mês em andamento.
      </p>

      {erro ? (
        <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">{erro}</p>
      ) : !clima ? (
        <div className="mt-3 flex items-center gap-2 text-xs text-slate-500">
          <Loader2 size={14} className="animate-spin" /> Buscando o histórico do tempo...
        </div>
      ) : (
        <>
          {semDados.length > 0 && (
            <p className="mt-3 text-[11px] text-amber-700">
              O Open-Meteo não entregou o tempo de {semDados.join(', ')}: esse período fica sem temperatura. Recarregue a página
              mais tarde para tentar de novo.
            </p>
          )}
          <div className="mt-3 grid gap-4 lg:grid-cols-2">
          <div className="overflow-x-auto">
            <table className="w-full text-xs tabular-nums">
              <caption className="pb-1.5 text-left text-xs font-semibold text-slate-700">Por faixa de calor</caption>
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-right text-[11px] font-semibold text-slate-500">
                  <th scope="col" className="px-3 py-2 text-left">Máxima média do mês</th>
                  <th scope="col" className="px-3 py-2">Meses</th>
                  <th scope="col" className="px-3 py-2">Faturamento</th>
                  <th scope="col" className="px-3 py-2">Nº de vendas</th>
                </tr>
              </thead>
              <tbody>
                {faixas.map((f) => (
                  <tr key={f.rotulo} className="border-b border-slate-100 text-right last:border-0">
                    <th scope="row" className="px-3 py-1.5 text-left font-semibold text-slate-700">{f.rotulo}</th>
                    <td className="px-3 py-1.5 text-slate-600">{f.meses}</td>
                    <td className={`px-3 py-1.5 font-semibold ${corIndice(f.total)}`}>{porcento(f.total)}</td>
                    <td className={`px-3 py-1.5 ${corIndice(f.vendas)}`}>{porcento(f.vendas)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-1.5 text-[11px] text-slate-500">Em relação à média mensal do ano de cada mês.</p>
          </div>

          <div className="overflow-x-auto">
            <div className="flex items-center justify-between gap-2 pb-1.5">
              <label htmlFor="calor-mes" className="text-xs font-semibold text-slate-700">O mesmo mês em cada ano</label>
              <select
                id="calor-mes"
                value={mesEscolhido}
                onChange={(e) => setMesEscolhido(Number(e.target.value))}
                className="rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-700 focus:border-blue-500 focus:outline-none"
              >
                {MESES_LONGOS.map((nome, i) => (
                  <option key={nome} value={i + 1}>{nome}</option>
                ))}
              </select>
            </div>
            <table className="w-full text-xs tabular-nums">
              <caption className="sr-only">{MESES_LONGOS[mesEscolhido - 1]} em cada ano</caption>
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-right text-[11px] font-semibold text-slate-500">
                  <th scope="col" className="px-2 py-2 text-left">Ano</th>
                  <th scope="col" className="px-2 py-2">Máx. média</th>
                  <th scope="col" className="px-2 py-2" title={`Dias com máxima de ${LIMITE_DIA_CALOR} °C ou mais`}>
                    Dias ≥ {LIMITE_DIA_CALOR} °C
                  </th>
                  <th scope="col" className="px-2 py-2">Chuva</th>
                  <th scope="col" className="px-2 py-2">Faturamento</th>
                  <th scope="col" className="px-2 py-2">Vendas</th>
                  <th scope="col" className="px-2 py-2">vs. média do ano</th>
                </tr>
              </thead>
              <tbody>
                {doMes.map((l) => (
                  <tr key={l.ano} className="border-b border-slate-100 text-right last:border-0">
                    <th scope="row" className="px-2 py-1.5 text-left font-semibold text-slate-700">
                      {l.ano}
                      {l.emAndamento && <span className="ml-1 text-[10px] font-medium text-slate-400">em andamento</span>}
                    </th>
                    <td className="px-2 py-1.5 text-slate-800">{l.clima ? graus(l.clima.mediaMax) : '—'}</td>
                    <td className="px-2 py-1.5 text-slate-800">{l.clima ? l.clima.diasCalor : '—'}</td>
                    <td className="px-2 py-1.5 text-slate-600">{l.clima ? `${Math.round(l.clima.chuvaMm)} mm` : '—'}</td>
                    <td className="px-2 py-1.5 font-semibold text-slate-800">{l.venda ? reais(l.venda.total, false) : '—'}</td>
                    <td className="px-2 py-1.5 text-slate-700">{l.venda ? l.venda.vendas.toLocaleString('pt-BR') : '—'}</td>
                    <td className={`px-2 py-1.5 font-semibold ${corIndice(l.indice)}`}>{l.emAndamento ? '—' : porcento(l.indice)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>
        </>
      )}
      <p className="mt-3 text-[11px] text-slate-500">
        O tempo vem de um modelo meteorológico (Open-Meteo, reanálise ERA5), não de um termômetro de rua: serve para comparar meses e
        anos, mas pode diferir alguns graus do que a rua marcou.
      </p>
    </section>
  );
}
