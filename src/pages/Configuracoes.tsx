import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertCircle, Building2, CheckCircle2, ImagePlus, Loader2, MapPin, Phone, QrCode, Save, Trash2 } from 'lucide-react';
import {
  DADOS_EMPRESA_VAZIOS,
  enviarLogoEmpresa,
  lerDadosEmpresa,
  salvarDadosEmpresa,
  type DadosEmpresa,
  type TipoChavePix,
} from '../services/empresa';
import { geocodificar, textoEndereco } from '../services/googleMaps';
import { EMPRESA } from '../config/instalacao';
import { documentoValido, formatarDocumento, limparDocumento } from '../utils/documento';
import { formatarTelefone } from '../utils/telefone';
import { buscarEnderecoPorCep, formatarCep } from '../utils/cep';

const CAMPO =
  'block w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 focus:outline-none';

const TIPOS_PIX: { valor: TipoChavePix; rotulo: string; exemplo: string }[] = [
  { valor: 'cnpj', rotulo: 'CNPJ', exemplo: '00.000.000/0001-00' },
  { valor: 'cpf', rotulo: 'CPF', exemplo: '000.000.000-00' },
  { valor: 'email', rotulo: 'E-mail', exemplo: 'financeiro@suaempresa.com.br' },
  { valor: 'telefone', rotulo: 'Celular', exemplo: '(21) 99999-9999' },
  { valor: 'aleatoria', rotulo: 'Chave aleatória', exemplo: '123e4567-e89b-12d3-a456-426614174000' },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Chave PIX no formato em que o banco a reconhece; null se não é válida para o tipo. */
function normalizarChavePix(tipo: TipoChavePix, chave: string): string | null {
  const c = chave.trim();
  switch (tipo) {
    case 'cnpj': {
      const d = limparDocumento(c, 'PJ');
      return d.length === 14 && documentoValido(d, 'PJ') ? d : null;
    }
    case 'cpf': {
      const d = limparDocumento(c, 'PF');
      return d.length === 11 && documentoValido(d, 'PF') ? d : null;
    }
    case 'email':
      return EMAIL.test(c) ? c.toLowerCase() : null;
    case 'telefone': {
      let d = c.replace(/\D/g, '');
      if (d.length > 11 && d.startsWith('55')) d = d.slice(2);
      return d.length === 11 ? `+55${d}` : null;
    }
    case 'aleatoria':
      return UUID.test(c) ? c.toLowerCase() : null;
  }
}

/** Como mostrar a chave guardada no campo. */
function chavePixNaTela(tipo: TipoChavePix | null, chave: string | null): string {
  if (!chave) return '';
  if (tipo === 'cnpj') return formatarDocumento(chave, 'PJ');
  if (tipo === 'cpf') return formatarDocumento(chave, 'PF');
  if (tipo === 'telefone') return formatarTelefone(chave);
  return chave;
}

function Secao({ icone, titulo, descricao, children }: { icone: ReactNode; titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <div className="mb-4 flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600">{icone}</div>
        <div>
          <h2 className="text-sm font-bold text-slate-900">{titulo}</h2>
          {descricao && <p className="mt-0.5 text-xs text-slate-500">{descricao}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Campo({ rotulo, children, className = '' }: { rotulo: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-medium text-slate-700">{rotulo}</span>
      {children}
    </label>
  );
}

/**
 * Configurações > Dados da empresa (só administrador; instalações com o módulo 'dadosEmpresa').
 * Nome, logo, CNPJ, contatos, endereço e chave PIX da empresa que usa o sistema. Campo vazio = dado padrão da instalação.
 */
export default function Configuracoes() {
  const [dados, setDados] = useState<DadosEmpresa>(DADOS_EMPRESA_VAZIOS);
  const [original, setOriginal] = useState<DadosEmpresa>(DADOS_EMPRESA_VAZIOS);
  const [chavePix, setChavePix] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [enviandoLogo, setEnviandoLogo] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const inputLogo = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let ativo = true;
    lerDadosEmpresa()
      .then((d) => {
        if (!ativo) return;
        setDados(d);
        setOriginal(d);
        setChavePix(chavePixNaTela(d.pix_tipo, d.pix_chave));
      })
      .catch((e: unknown) => ativo && setErro(e instanceof Error ? e.message : 'Não foi possível carregar.'))
      .finally(() => ativo && setCarregando(false));
    return () => {
      ativo = false;
    };
  }, []);

  const mudar = <K extends keyof DadosEmpresa>(campo: K, valor: DadosEmpresa[K]) => {
    setDados((d) => ({ ...d, [campo]: valor }));
    setAviso(null);
  };

  const aoMudarCep = async (valor: string) => {
    const cep = formatarCep(valor);
    mudar('cep', cep);
    if (cep.replace(/\D/g, '').length !== 8) return;
    const achado = await buscarEnderecoPorCep(cep);
    if (!achado) return;
    setDados((d) => ({
      ...d,
      rua: achado.logradouro || d.rua,
      bairro: achado.bairro || d.bairro,
      cidade: achado.cidade || d.cidade,
      uf: achado.uf || d.uf,
    }));
  };

  const escolherLogo = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setErro(null);
    setEnviandoLogo(true);
    try {
      mudar('logo_url', await enviarLogoEmpresa(arquivo));
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível enviar a logo.');
    } finally {
      setEnviandoLogo(false);
      if (inputLogo.current) inputLogo.current.value = '';
    }
  };

  const salvar = async () => {
    setErro(null);
    setAviso(null);
    if (dados.cnpj?.trim() && !documentoValido(dados.cnpj, 'PJ')) {
      setErro('O CNPJ não é válido. Confira os números.');
      return;
    }
    if (dados.email?.trim() && !EMAIL.test(dados.email.trim())) {
      setErro('O e-mail não é válido.');
      return;
    }
    if (dados.uf?.trim() && !/^[A-Za-z]{2}$/.test(dados.uf.trim())) {
      setErro('A UF deve ter 2 letras (ex.: RJ).');
      return;
    }
    let pix: string | null = null;
    if (chavePix.trim()) {
      if (!dados.pix_tipo) {
        setErro('Escolha o tipo da chave PIX.');
        return;
      }
      pix = normalizarChavePix(dados.pix_tipo, chavePix);
      if (!pix) {
        setErro(`A chave PIX não é um ${TIPOS_PIX.find((t) => t.valor === dados.pix_tipo)?.rotulo ?? 'valor'} válido.`);
        return;
      }
    }

    setSalvando(true);
    try {
      // Localiza o endereço no mapa só quando ele mudou (clima, centro do mapa e saída dos técnicos)
      const endereco = (d: DadosEmpresa) => ({
        street: d.rua ?? '',
        number: d.numero,
        district: d.bairro,
        city: d.cidade,
        state: d.uf,
        zip_code: d.cep,
      });
      let { latitude, longitude } = dados;
      let semLocalizacao = false;
      if (!dados.rua?.trim()) {
        latitude = null;
        longitude = null;
      } else if (latitude == null || textoEndereco(endereco(dados)) !== textoEndereco(endereco(original))) {
        const c = await geocodificar(endereco(dados));
        latitude = c?.latitude ?? null;
        longitude = c?.longitude ?? null;
        semLocalizacao = !c;
      }
      const novo: DadosEmpresa = { ...dados, latitude, longitude, pix_chave: pix };
      await salvarDadosEmpresa(novo);
      setDados(novo);
      setOriginal(novo);
      setChavePix(chavePixNaTela(novo.pix_tipo, pix));
      setAviso(
        semLocalizacao
          ? 'Dados salvos. Não foi possível localizar o endereço no mapa: a previsão do tempo e o mapa usam a cidade padrão.'
          : 'Dados salvos. Já aparecem no menu, no login, no app dos técnicos e nas mensagens aos clientes.',
      );
    } catch (e) {
      setErro(e instanceof Error ? e.message : 'Não foi possível salvar.');
    } finally {
      setSalvando(false);
    }
  };

  if (carregando) {
    return (
      <div className="flex h-72 items-center justify-center">
        <Loader2 size={22} className="animate-spin text-blue-600" />
      </div>
    );
  }

  const tipoPix = TIPOS_PIX.find((t) => t.valor === dados.pix_tipo);

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-12">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Dados da empresa</h1>
          <p className="mt-1 text-xs text-slate-500">
            Aparecem no sistema, no app dos técnicos e no que o seu cliente recebe (avaliação, formulários impressos).
          </p>
        </div>
        <button
          type="button"
          onClick={salvar}
          disabled={salvando || enviandoLogo}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-blue-700 disabled:opacity-60"
        >
          {salvando ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} Salvar
        </button>
      </div>

      {erro && (
        <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          <AlertCircle size={16} className="shrink-0" /> {erro}
        </div>
      )}
      {aviso && (
        <div className="flex items-center gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-800">
          <CheckCircle2 size={16} className="shrink-0" /> {aviso}
        </div>
      )}

      <Secao icone={<ImagePlus size={18} />} titulo="Logo" descricao="PNG com fundo transparente fica melhor. É reduzida para no máximo 512 px.">
        <div className="flex flex-wrap items-center gap-5">
          <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
            {enviandoLogo ? (
              <Loader2 size={20} className="animate-spin text-blue-600" />
            ) : (
              <img src={dados.logo_url || EMPRESA.logoUrl} alt="Logo" className="h-full w-full object-contain p-2" />
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={inputLogo}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="hidden"
              onChange={(e) => escolherLogo(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => inputLogo.current?.click()}
              disabled={enviandoLogo}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-2xs hover:bg-slate-50 disabled:opacity-60"
            >
              <ImagePlus size={15} /> {dados.logo_url ? 'Trocar logo' : 'Enviar logo'}
            </button>
            {dados.logo_url && (
              <button
                type="button"
                onClick={() => mudar('logo_url', null)}
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-rose-600 shadow-2xs hover:bg-rose-50"
              >
                <Trash2 size={15} /> Remover
              </button>
            )}
          </div>
          {dados.logo_url !== original.logo_url && (
            <p className="w-full text-xs text-amber-700">A logo nova só vale depois de clicar em Salvar.</p>
          )}
        </div>
      </Secao>

      <Secao icone={<Building2 size={18} />} titulo="Identificação">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo rotulo="Nome fantasia (como os clientes conhecem a empresa)">
            <input className={CAMPO} value={dados.nome_fantasia ?? ''} onChange={(e) => mudar('nome_fantasia', e.target.value)} placeholder={EMPRESA.nomeCurto} />
          </Campo>
          <Campo rotulo="Razão social">
            <input className={CAMPO} value={dados.razao_social ?? ''} onChange={(e) => mudar('razao_social', e.target.value)} />
          </Campo>
          <Campo rotulo="CNPJ">
            <input
              className={CAMPO}
              value={dados.cnpj ?? ''}
              onChange={(e) => mudar('cnpj', formatarDocumento(e.target.value, 'PJ'))}
              placeholder="00.000.000/0001-00"
              inputMode="text"
            />
          </Campo>
          <div className="grid grid-cols-2 gap-4">
            <Campo rotulo="Inscrição estadual">
              <input className={CAMPO} value={dados.inscricao_estadual ?? ''} onChange={(e) => mudar('inscricao_estadual', e.target.value)} />
            </Campo>
            <Campo rotulo="Inscrição municipal">
              <input className={CAMPO} value={dados.inscricao_municipal ?? ''} onChange={(e) => mudar('inscricao_municipal', e.target.value)} />
            </Campo>
          </div>
        </div>
      </Secao>

      <Secao icone={<Phone size={18} />} titulo="Contato">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Campo rotulo="Telefone">
            <input className={CAMPO} value={dados.telefone ?? ''} onChange={(e) => mudar('telefone', formatarTelefone(e.target.value))} placeholder="(21) 2222-2222" inputMode="tel" />
          </Campo>
          <Campo rotulo="WhatsApp">
            <input className={CAMPO} value={dados.whatsapp ?? ''} onChange={(e) => mudar('whatsapp', formatarTelefone(e.target.value))} placeholder="(21) 99999-9999" inputMode="tel" />
          </Campo>
          <Campo rotulo="E-mail">
            <input className={CAMPO} type="email" value={dados.email ?? ''} onChange={(e) => mudar('email', e.target.value)} placeholder="contato@suaempresa.com.br" />
          </Campo>
          <Campo rotulo="Site">
            <input className={CAMPO} value={dados.site ?? ''} onChange={(e) => mudar('site', e.target.value)} placeholder="www.suaempresa.com.br" />
          </Campo>
        </div>
      </Secao>

      <Secao
        icone={<MapPin size={18} />}
        titulo="Endereço"
        descricao="Também é o ponto de saída dos técnicos no roteiro e o local da previsão do tempo."
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
          <Campo rotulo="CEP" className="sm:col-span-2">
            <input className={CAMPO} value={dados.cep ?? ''} onChange={(e) => aoMudarCep(e.target.value)} placeholder="00000-000" inputMode="numeric" />
          </Campo>
          <Campo rotulo="Rua" className="sm:col-span-4">
            <input className={CAMPO} value={dados.rua ?? ''} onChange={(e) => mudar('rua', e.target.value)} />
          </Campo>
          <Campo rotulo="Número" className="sm:col-span-2">
            <input className={CAMPO} value={dados.numero ?? ''} onChange={(e) => mudar('numero', e.target.value)} />
          </Campo>
          <Campo rotulo="Complemento" className="sm:col-span-4">
            <input className={CAMPO} value={dados.complemento ?? ''} onChange={(e) => mudar('complemento', e.target.value)} />
          </Campo>
          <Campo rotulo="Bairro" className="sm:col-span-2">
            <input className={CAMPO} value={dados.bairro ?? ''} onChange={(e) => mudar('bairro', e.target.value)} />
          </Campo>
          <Campo rotulo="Cidade" className="sm:col-span-3">
            <input className={CAMPO} value={dados.cidade ?? ''} onChange={(e) => mudar('cidade', e.target.value)} placeholder={EMPRESA.cidadePadrao} />
          </Campo>
          <Campo rotulo="UF" className="sm:col-span-1">
            <input
              className={CAMPO}
              value={dados.uf ?? ''}
              onChange={(e) => mudar('uf', e.target.value.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2))}
              placeholder={EMPRESA.ufPadrao}
            />
          </Campo>
        </div>
      </Secao>

      <Secao icone={<QrCode size={18} />} titulo="Chave PIX" descricao="Para receber dos clientes. Só os usuários do sistema veem; não aparece em páginas públicas.">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-6">
          <Campo rotulo="Tipo" className="sm:col-span-2">
            <select
              className={CAMPO}
              value={dados.pix_tipo ?? ''}
              onChange={(e) => {
                mudar('pix_tipo', (e.target.value || null) as TipoChavePix | null);
                setChavePix('');
              }}
            >
              <option value="">Sem chave PIX</option>
              {TIPOS_PIX.map((t) => (
                <option key={t.valor} value={t.valor}>
                  {t.rotulo}
                </option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Chave" className="sm:col-span-4">
            <input
              className={CAMPO}
              value={chavePix}
              disabled={!dados.pix_tipo}
              onChange={(e) => {
                const v = e.target.value;
                setChavePix(
                  dados.pix_tipo === 'cnpj'
                    ? formatarDocumento(v, 'PJ')
                    : dados.pix_tipo === 'cpf'
                      ? formatarDocumento(v, 'PF')
                      : dados.pix_tipo === 'telefone'
                        ? formatarTelefone(v)
                        : v,
                );
                setAviso(null);
              }}
              placeholder={tipoPix?.exemplo ?? 'Escolha o tipo primeiro'}
            />
          </Campo>
          <Campo rotulo="Nome do titular (como aparece no banco)" className="sm:col-span-6">
            <input
              className={CAMPO}
              value={dados.pix_titular ?? ''}
              disabled={!dados.pix_tipo}
              onChange={(e) => mudar('pix_titular', e.target.value)}
            />
          </Campo>
        </div>
      </Secao>
    </div>
  );
}
