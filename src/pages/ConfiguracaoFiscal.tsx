import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Loader2, Save, Trash2 } from 'lucide-react';
import { useAuth } from '../contexts/useAuth';
import {
  buscarConfigFiscal,
  excluirAliquotaSimples,
  listarAliquotasSimples,
  listarProdutosSemNcm,
  listarServicosSemCodigoFiscal,
  salvarAliquotaSimples,
  salvarConfigFiscal,
  type AliquotaSimples,
  type ConfigFiscal,
} from '../services/fiscal';
import { formatarDocumento } from '../utils/documento';

const CAMPO =
  'mt-1.5 block w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500';

function Secao({ titulo, descricao, children }: { titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
      <div>
        <h2 className="text-sm font-bold text-slate-900">{titulo}</h2>
        {descricao && <p className="mt-0.5 text-xs text-slate-500">{descricao}</p>}
      </div>
      {children}
    </section>
  );
}

function Campo({ rotulo, id, children, dica }: { rotulo: string; id: string; children: ReactNode; dica?: string }) {
  return (
    <div>
      <label htmlFor={id} className="block text-xs font-semibold text-slate-700">
        {rotulo}
      </label>
      {children}
      {dica && <p className="mt-1 text-[11px] text-slate-500">{dica}</p>}
    </div>
  );
}

function mesAtual(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function rotuloMes(competencia: string): string {
  const [a, m] = competencia.split('-');
  return `${m}/${a}`;
}

/**
 * Vendas > Configuração fiscal: dados da emissão da NFS-e e da NFC-e/NF-e pela Focus NFe (só o admin altera) e a alíquota
 * efetiva do Simples de cada mês (acesso financeiro completo). Migrations 20261217100000_nfse_focus.sql e
 * 20261219110000_nfe_focus.sql.
 */
export default function ConfiguracaoFiscal() {
  const { profile } = useAuth();
  const ehAdmin = profile?.role === 'admin';
  const completo = ehAdmin || (profile?.role === 'escritorio' && profile.financial_access === 'completo');

  const [config, setConfig] = useState<ConfigFiscal | null>(null);
  const [aliquotas, setAliquotas] = useState<AliquotaSimples[]>([]);
  const [semCodigo, setSemCodigo] = useState<{ id: string; code: string; name: string }[]>([]);
  const [semNcm, setSemNcm] = useState<{ id: string; code: string; name: string }[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [salvo, setSalvo] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);

  const [mes, setMes] = useState(mesAtual());
  const [aliquotaTexto, setAliquotaTexto] = useState('');
  const [gravandoAliquota, setGravandoAliquota] = useState(false);

  const carregar = useCallback(
    () =>
      Promise.all([buscarConfigFiscal(), listarAliquotasSimples(), listarServicosSemCodigoFiscal(), listarProdutosSemNcm()]).then(
        ([c, a, s, n]) => {
          setConfig(c);
          setAliquotas(a);
          setSemCodigo(s);
          setSemNcm(n);
        },
      ),
    [],
  );

  useEffect(() => {
    carregar()
      .catch((e: unknown) => setErro(e instanceof Error ? e.message : 'Não foi possível carregar.'))
      .finally(() => setCarregando(false));
  }, [carregar]);

  const alterar = <K extends keyof ConfigFiscal>(campo: K, valor: ConfigFiscal[K]) => {
    setConfig((c) => (c ? { ...c, [campo]: valor } : c));
    setSalvo(null);
  };

  const salvar = async (e: FormEvent) => {
    e.preventDefault();
    if (!config) return;
    if (config.ambiente === 'producao' && (config.nfse_ativa || config.nfe_ativa)) {
      const ok = window.confirm(
        'Em PRODUÇÃO as notas valem de verdade e vão para a prefeitura e a Receita. Confirma que os testes em homologação deram certo?',
      );
      if (!ok) return;
    }
    setSalvando(true);
    setErro(null);
    try {
      const { updated_at: _ignorar, ...dados } = config;
      setConfig(await salvarConfigFiscal(dados));
      setSalvo('Configuração salva.');
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível salvar.');
    } finally {
      setSalvando(false);
    }
  };

  const gravarAliquota = async (e: FormEvent) => {
    e.preventDefault();
    setErro(null);
    setGravandoAliquota(true);
    try {
      await salvarAliquotaSimples(mes, Number(aliquotaTexto.replace('%', '').trim().replace(',', '.')));
      setAliquotaTexto('');
      setAliquotas(await listarAliquotasSimples());
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível gravar a alíquota.');
    } finally {
      setGravandoAliquota(false);
    }
  };

  const apagarAliquota = async (a: AliquotaSimples) => {
    if (!window.confirm(`Excluir a alíquota de ${rotuloMes(a.competencia)}? Sem ela, a NFS-e desse mês não sai.`)) return;
    try {
      await excluirAliquotaSimples(a.competencia);
      setAliquotas(await listarAliquotasSimples());
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível excluir.');
    }
  };

  if (carregando) {
    return (
      <div className="flex h-60 items-center justify-center text-slate-500">
        <Loader2 size={24} className="animate-spin" />
      </div>
    );
  }

  const temAliquotaDoMes = aliquotas.some((a) => a.competencia.slice(0, 7) === mesAtual());
  const bloqueado = !ehAdmin;

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Configuração fiscal</h1>
        <p className="mt-1 text-xs text-slate-500">
          Emissão da NFS-e (serviços) e da NFC-e/NF-e (produtos) pelo sistema (Focus NFe). O certificado digital fica só no painel da Focus, nunca aqui.
          <Link to="/vendas" className="ml-2 font-semibold text-blue-600 hover:underline">
            Voltar para Vendas
          </Link>
        </p>
      </div>

      {erro && (
        <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {erro}
        </div>
      )}

      {/* Situação */}
      {config && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div
            className={`rounded-2xl border p-4 text-xs ${
              config.nfse_ativa || config.nfe_ativa
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <p className="font-bold">
              {config.nfse_ativa || config.nfe_ativa
                ? `Emissão ligada: ${[config.nfse_ativa && 'NFS-e', config.nfe_ativa && 'NFC-e/NF-e'].filter(Boolean).join(' e ')}`
                : 'Emissão desligada'}
            </p>
            <p className="mt-0.5">
              {config.ambiente === 'producao' ? 'Produção (notas valem de verdade)' : 'Homologação (teste, sem valor fiscal)'}
            </p>
          </div>
          <div
            className={`rounded-2xl border p-4 text-xs ${
              temAliquotaDoMes ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
          >
            <p className="font-bold">Alíquota do Simples de {rotuloMes(`${mesAtual()}-01`)}</p>
            <p className="mt-0.5">
              {temAliquotaDoMes
                ? `${String(aliquotas.find((a) => a.competencia.slice(0, 7) === mesAtual())?.aliquota).replace('.', ',')}%`
                : 'Falta informar: sem ela a NFS-e do mês não sai.'}
            </p>
          </div>
          <div
            className={`rounded-2xl border p-4 text-xs ${
              semCodigo.length === 0 ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
          >
            <p className="font-bold">Serviços sem código fiscal</p>
            <p className="mt-0.5">{semCodigo.length === 0 ? 'Nenhum.' : `${semCodigo.length} (não emitem NFS-e). Lista abaixo.`}</p>
          </div>
          <div
            className={`rounded-2xl border p-4 text-xs ${
              semNcm.length === 0 ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-300 bg-amber-50 text-amber-900'
            }`}
          >
            <p className="font-bold">Produtos sem NCM</p>
            <p className="mt-0.5">{semNcm.length === 0 ? 'Nenhum.' : `${semNcm.length} (não emitem NFC-e/NF-e). Lista abaixo.`}</p>
          </div>
        </div>
      )}

      {/* Alíquota do Simples */}
      <Secao
        titulo="Alíquota efetiva do Simples (por mês)"
        descricao="O contador calcula todo mês. A NFS-e usa a alíquota do mês da venda."
      >
        {completo && (
          <form onSubmit={(e) => void gravarAliquota(e)} className="flex flex-wrap items-end gap-3">
            <Campo rotulo="Mês" id="aliq-mes">
              <input id="aliq-mes" type="month" required value={mes} onChange={(e) => setMes(e.target.value)} className={CAMPO} />
            </Campo>
            <Campo rotulo="Alíquota (%)" id="aliq-valor">
              <input
                id="aliq-valor"
                type="text"
                inputMode="decimal"
                required
                value={aliquotaTexto}
                onChange={(e) => setAliquotaTexto(e.target.value)}
                placeholder="7,97"
                className={`${CAMPO} w-28`}
              />
            </Campo>
            <button
              type="submit"
              disabled={gravandoAliquota || !aliquotaTexto.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {gravandoAliquota ? <Loader2 size={13} className="animate-spin" /> : <Save size={13} />}
              Gravar
            </button>
          </form>
        )}
        {aliquotas.length === 0 ? (
          <p className="text-xs text-slate-500">Nenhuma alíquota informada.</p>
        ) : (
          <table className="w-full max-w-lg text-left text-xs">
            <thead className="text-slate-500">
              <tr>
                <th className="py-1.5">Mês</th>
                <th className="py-1.5">Alíquota</th>
                <th className="py-1.5">Informada por</th>
                <th />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {aliquotas.map((a) => (
                <tr key={a.competencia}>
                  <td className="py-1.5 font-semibold text-slate-800">{rotuloMes(a.competencia)}</td>
                  <td className="py-1.5 tabular-nums">{String(a.aliquota).replace('.', ',')}%</td>
                  <td className="py-1.5 text-slate-500">{a.updated_by_name ?? '—'}</td>
                  <td className="py-1.5 text-right">
                    {completo && (
                      <button
                        type="button"
                        onClick={() => void apagarAliquota(a)}
                        aria-label={`Excluir a alíquota de ${rotuloMes(a.competencia)}`}
                        className="rounded-lg p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Secao>

      {/* Configuração da emissão */}
      {config && (
        <form onSubmit={(e) => void salvar(e)} className="space-y-6">
          <Secao
            titulo="Empresa, ambiente e NFS-e"
            descricao={bloqueado ? 'Só o administrador altera estes dados.' : 'O ambiente vale para todas as notas. Comece em homologação e só passe para produção depois de testar.'}
          >
            <div className="flex flex-wrap gap-6">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800">
                <input
                  type="checkbox"
                  checked={config.nfse_ativa}
                  disabled={bloqueado}
                  onChange={(e) => alterar('nfse_ativa', e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-600"
                />
                Emitir NFS-e pelo sistema
              </label>
              <fieldset className="flex gap-4 text-xs">
                <legend className="sr-only">Ambiente</legend>
                {(['homologacao', 'producao'] as const).map((amb) => (
                  <label key={amb} className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                    <input
                      type="radio"
                      name="ambiente"
                      checked={config.ambiente === amb}
                      disabled={bloqueado}
                      onChange={() => alterar('ambiente', amb)}
                    />
                    {amb === 'homologacao' ? 'Homologação (teste)' : 'Produção'}
                  </label>
                ))}
              </fieldset>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="CNPJ da empresa" id="fis-cnpj">
                <input
                  id="fis-cnpj"
                  value={config.cnpj?.length === 14 ? formatarDocumento(config.cnpj, 'PJ') : (config.cnpj ?? '')}
                  disabled={bloqueado}
                  onChange={(e) => alterar('cnpj', e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 14) || null)}
                  placeholder="00.000.000/0001-00"
                  className={CAMPO}
                />
              </Campo>
              <Campo
                rotulo="Inscrição municipal (opcional)"
                id="fis-im"
                dica="Deixe em branco se a nota recusar por inscrição municipal não cadastrada no Emissor Nacional."
              >
                <input
                  id="fis-im"
                  value={config.inscricao_municipal ?? ''}
                  disabled={bloqueado}
                  onChange={(e) => alterar('inscricao_municipal', e.target.value || null)}
                  className={CAMPO}
                />
              </Campo>
              <Campo rotulo="Município (código IBGE)" id="fis-mun" dica="Niterói = 3303302.">
                <input
                  id="fis-mun"
                  inputMode="numeric"
                  maxLength={7}
                  value={config.codigo_municipio}
                  disabled={bloqueado}
                  onChange={(e) => alterar('codigo_municipio', e.target.value.replace(/\D/g, ''))}
                  className={CAMPO}
                />
              </Campo>
              <Campo rotulo="Série da DPS" id="fis-serie" dica="De 1 a 49999. A numeração continua sozinha.">
                <input
                  id="fis-serie"
                  inputMode="numeric"
                  maxLength={5}
                  value={config.serie_dps}
                  disabled={bloqueado}
                  onChange={(e) => alterar('serie_dps', e.target.value.replace(/\D/g, ''))}
                  className={CAMPO}
                />
              </Campo>
            </div>
          </Secao>

          <Secao titulo="Simples Nacional e IBS/CBS" descricao="Valores combinados com o contador. Mude só com a orientação dele.">
            <div className="grid gap-4 sm:grid-cols-3">
              <Campo rotulo="Opção pelo Simples" id="fis-opcao">
                <select
                  id="fis-opcao"
                  value={config.opcao_simples}
                  disabled={bloqueado}
                  onChange={(e) => alterar('opcao_simples', Number(e.target.value))}
                  className={CAMPO}
                >
                  <option value={3}>ME/EPP optante</option>
                  <option value={2}>MEI</option>
                  <option value={1}>Não optante</option>
                </select>
              </Campo>
              <Campo rotulo="Regime de apuração" id="fis-regime">
                <select
                  id="fis-regime"
                  value={config.regime_apuracao_simples}
                  disabled={bloqueado}
                  onChange={(e) => alterar('regime_apuracao_simples', Number(e.target.value))}
                  className={CAMPO}
                >
                  <option value={1}>Tudo pelo Simples</option>
                  <option value={2}>Federais pelo Simples, ISS pela nota</option>
                  <option value={3}>Tudo pela nota</option>
                </select>
              </Campo>
              <Campo rotulo="Consumidor final" id="fis-cf">
                <select
                  id="fis-cf"
                  value={config.consumidor_final}
                  disabled={bloqueado}
                  onChange={(e) => alterar('consumidor_final', Number(e.target.value))}
                  className={CAMPO}
                >
                  <option value={1}>Sim</option>
                  <option value={0}>Não</option>
                </select>
              </Campo>
              <Campo rotulo="IBS/CBS a partir de" id="fis-ibs" dica="Notas com competência antes desta data vão sem IBS/CBS.">
                <input
                  id="fis-ibs"
                  type="date"
                  value={config.ibs_cbs_a_partir}
                  disabled={bloqueado}
                  onChange={(e) => alterar('ibs_cbs_a_partir', e.target.value)}
                  className={CAMPO}
                />
              </Campo>
              <Campo rotulo="CST do IBS/CBS" id="fis-cst">
                <input
                  id="fis-cst"
                  inputMode="numeric"
                  maxLength={3}
                  value={config.ibs_cbs_cst}
                  disabled={bloqueado}
                  onChange={(e) => alterar('ibs_cbs_cst', e.target.value.replace(/\D/g, ''))}
                  className={CAMPO}
                />
              </Campo>
              <Campo rotulo="Classificação (cClassTrib)" id="fis-class">
                <input
                  id="fis-class"
                  inputMode="numeric"
                  maxLength={6}
                  value={config.ibs_cbs_class}
                  disabled={bloqueado}
                  onChange={(e) => alterar('ibs_cbs_class', e.target.value.replace(/\D/g, ''))}
                  className={CAMPO}
                />
              </Campo>
            </div>
            <Campo rotulo="Informações complementares (vai em toda NFS-e)" id="fis-info">
              <textarea
                id="fis-info"
                rows={2}
                maxLength={1000}
                value={config.informacoes_complementares ?? ''}
                disabled={bloqueado}
                onChange={(e) => alterar('informacoes_complementares', e.target.value || null)}
                className={CAMPO}
              />
            </Campo>
          </Secao>

          <Secao
            titulo="Emissão da NFC-e e da NF-e (produtos)"
            descricao="NFC-e para consumidor no balcão; NF-e para empresa ou quando o cliente pede. A série e o CSC ficam no painel da Focus."
          >
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800">
              <input
                type="checkbox"
                checked={config.nfe_ativa}
                disabled={bloqueado}
                onChange={(e) => alterar('nfe_ativa', e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              Emitir NFC-e e NF-e pelo sistema
            </label>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Campo rotulo="Natureza da operação" id="fis-natureza">
                <input
                  id="fis-natureza"
                  maxLength={60}
                  value={config.natureza_operacao}
                  disabled={bloqueado}
                  onChange={(e) => alterar('natureza_operacao', e.target.value)}
                  className={CAMPO}
                />
              </Campo>
              <Campo rotulo="CSOSN padrão" id="fis-csosn" dica="Usado no produto sem CSOSN no catálogo. Simples: 102.">
                <select
                  id="fis-csosn"
                  value={config.csosn_padrao}
                  disabled={bloqueado}
                  onChange={(e) => alterar('csosn_padrao', e.target.value)}
                  className={CAMPO}
                >
                  {['101', '102', '103', '300', '400', '500', '900'].map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </Campo>
              <Campo rotulo="CST de PIS/COFINS" id="fis-pis" dica="Simples: 49 (confirmar com o contador).">
                <input
                  id="fis-pis"
                  inputMode="numeric"
                  maxLength={2}
                  value={config.pis_cofins_cst}
                  disabled={bloqueado}
                  onChange={(e) => alterar('pis_cofins_cst', e.target.value.replace(/\D/g, ''))}
                  className={CAMPO}
                />
              </Campo>
              <Campo rotulo="PIX na nota" id="fis-pix" dica="Estático: chave ou QR fixo. Dinâmico: QR gerado na hora.">
                <select
                  id="fis-pix"
                  value={config.forma_pagamento_pix}
                  disabled={bloqueado}
                  onChange={(e) => alterar('forma_pagamento_pix', e.target.value as '17' | '20')}
                  className={CAMPO}
                >
                  <option value="20">PIX estático (20)</option>
                  <option value="17">PIX dinâmico (17)</option>
                </select>
              </Campo>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Campo
                rotulo="IBS/CBS nos produtos a partir de"
                id="fis-ibs-prod"
                dica="Em branco = não envia. Simples: obrigatório a partir de 01/03/2027."
              >
                <input
                  id="fis-ibs-prod"
                  type="date"
                  value={config.ibs_cbs_produtos_a_partir ?? ''}
                  disabled={bloqueado}
                  onChange={(e) => alterar('ibs_cbs_produtos_a_partir', e.target.value || null)}
                  className={CAMPO}
                />
              </Campo>
              {(
                [
                  ['cbs_aliquota_produtos', 'Alíquota CBS (%)'],
                  ['ibs_uf_aliquota_produtos', 'Alíquota IBS estadual (%)'],
                  ['ibs_mun_aliquota_produtos', 'Alíquota IBS municipal (%)'],
                ] as const
              ).map(([campo, rotulo]) => (
                <Campo key={campo} rotulo={rotulo} id={`fis-${campo}`}>
                  <input
                    id={`fis-${campo}`}
                    type="number"
                    step="0.0001"
                    min={0}
                    max={30}
                    value={config[campo] ?? ''}
                    disabled={bloqueado}
                    onChange={(e) => alterar(campo, e.target.value === '' ? null : Number(e.target.value))}
                    className={CAMPO}
                  />
                </Campo>
              ))}
            </div>
            <Campo rotulo="Informações adicionais (vai em toda NFC-e/NF-e)" id="fis-info-prod">
              <textarea
                id="fis-info-prod"
                rows={2}
                maxLength={2000}
                value={config.informacoes_nota_produtos ?? ''}
                disabled={bloqueado}
                onChange={(e) => alterar('informacoes_nota_produtos', e.target.value || null)}
                className={CAMPO}
              />
            </Campo>
          </Secao>

          {!bloqueado && (
            <div className="flex items-center justify-end gap-3">
              {salvo && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <CheckCircle2 size={14} /> {salvo}
                </span>
              )}
              <button
                type="submit"
                disabled={salvando}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {salvando ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
                Salvar configuração
              </button>
            </div>
          )}
        </form>
      )}

      {semCodigo.length > 0 && (
        <Secao
          titulo="Serviços sem código fiscal"
          descricao="Preencha em Catálogo > item > Dados fiscais (tributação nacional, NBS e indicador da operação)."
        >
          <ul className="grid gap-1 text-xs text-slate-700 sm:grid-cols-2">
            {semCodigo.map((s) => (
              <li key={s.id} className="flex items-center gap-1.5">
                <AlertTriangle size={12} className="shrink-0 text-amber-500" />
                <span className="truncate">{s.name}</span>
              </li>
            ))}
          </ul>
          <Link to="/catalogo" className="inline-block text-xs font-semibold text-blue-600 hover:underline">
            Abrir o catálogo
          </Link>
        </Secao>
      )}

      {semNcm.length > 0 && (
        <Secao titulo="Produtos sem NCM" descricao="Preencha em Catálogo > item > Dados fiscais. Sem NCM a NFC-e/NF-e não sai.">
          <ul className="grid max-h-72 gap-1 overflow-y-auto text-xs text-slate-700 sm:grid-cols-2">
            {semNcm.map((p) => (
              <li key={p.id} className="flex items-center gap-1.5">
                <AlertTriangle size={12} className="shrink-0 text-amber-500" />
                <span className="truncate">
                  {p.code} · {p.name}
                </span>
              </li>
            ))}
          </ul>
          <Link to="/catalogo" className="inline-block text-xs font-semibold text-blue-600 hover:underline">
            Abrir o catálogo
          </Link>
        </Secao>
      )}
    </div>
  );
}
