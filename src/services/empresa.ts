// Dados da empresa editáveis na tela (Configurações > Dados da empresa; 2026-12-03, venda do FSM).
// Banco: migration 20261203120000_dados_empresa.sql (tabela empresa_dados, uma linha; função pública empresa_publica()).
//
// Como entra no app: os dados ficam guardados no aparelho (localStorage) e são aplicados em EMPRESA antes da primeira tela
// (src/config/empresaInicial.ts, primeiro import do main.tsx); depois o app busca de novo no banco e guarda para a próxima
// abertura. Campo vazio = vale o dado fixo da instalação (src/config/instalacoes.ts). Só nas instalações com o módulo
// 'dadosEmpresa' (na BRV, desligado: nada muda).
import { supabase } from './supabase';
import { enviarParaHostgator } from './anexos';
import { EMPRESA, INSTALACAO, temModulo } from '../config/instalacao';

export type TipoChavePix = 'cnpj' | 'cpf' | 'email' | 'telefone' | 'aleatoria';

/** O que aparece antes do login e nas páginas públicas (sem a chave PIX). */
export interface DadosEmpresaPublicos {
  nome_fantasia: string | null;
  razao_social: string | null;
  cnpj: string | null;
  email: string | null;
  telefone: string | null;
  whatsapp: string | null;
  site: string | null;
  cep: string | null;
  rua: string | null;
  numero: string | null;
  complemento: string | null;
  bairro: string | null;
  cidade: string | null;
  uf: string | null;
  latitude: number | null;
  longitude: number | null;
  logo_url: string | null;
}

/** Tudo o que o administrador edita. */
export interface DadosEmpresa extends DadosEmpresaPublicos {
  inscricao_estadual: string | null;
  inscricao_municipal: string | null;
  pix_tipo: TipoChavePix | null;
  pix_chave: string | null;
  pix_titular: string | null;
  updated_at?: string | null;
}

export const DADOS_EMPRESA_VAZIOS: DadosEmpresa = {
  nome_fantasia: null,
  razao_social: null,
  cnpj: null,
  inscricao_estadual: null,
  inscricao_municipal: null,
  email: null,
  telefone: null,
  whatsapp: null,
  site: null,
  cep: null,
  rua: null,
  numero: null,
  complemento: null,
  bairro: null,
  cidade: null,
  uf: null,
  latitude: null,
  longitude: null,
  logo_url: null,
  pix_tipo: null,
  pix_chave: null,
  pix_titular: null,
};

const CAMPOS_PUBLICOS = [
  'nome_fantasia', 'razao_social', 'cnpj', 'email', 'telefone', 'whatsapp', 'site', 'cep', 'rua', 'numero',
  'complemento', 'bairro', 'cidade', 'uf', 'latitude', 'longitude', 'logo_url',
] as const satisfies readonly (keyof DadosEmpresaPublicos)[];

const CHAVE_CACHE = `brv:empresa:${INSTALACAO.id}:v1`;

// Dados fixos da instalação, antes de qualquer troca: campo apagado na tela volta para eles
const BASE = structuredClone(EMPRESA);

const texto = (v: string | null | undefined) => v?.trim() || '';

/** Endereço em uma linha ("Rua X 10, compl., bairro, Cidade - UF, CEP 00000-000"). */
export function enderecoEmLinha(d: Partial<DadosEmpresaPublicos>): string {
  const rua = [texto(d.rua), texto(d.numero)].filter(Boolean).join(' ');
  const cidadeUf = [texto(d.cidade), texto(d.uf)].filter(Boolean).join(' - ');
  const partes = [rua, texto(d.complemento), texto(d.bairro), cidadeUf].filter(Boolean);
  if (texto(d.cep)) partes.push(`CEP ${texto(d.cep)}`);
  return partes.join(', ');
}

// Aviso às telas já abertas (useVersaoEmpresa) quando os dados mudam
let versao = 0;
const ouvintes = new Set<() => void>();
export function assinarEmpresa(fn: () => void): () => void {
  ouvintes.add(fn);
  return () => ouvintes.delete(fn);
}
export const versaoEmpresa = () => versao;

/** Troca, no próprio objeto EMPRESA (todas as telas leem dele), o que o cliente preencheu. */
export function aplicarDadosEmpresa(d: Partial<DadosEmpresaPublicos> | null): void {
  const v = d ?? {};
  const temEndereco = Boolean(texto(v.rua));
  Object.assign(EMPRESA, {
    nomeCurto: texto(v.nome_fantasia) || BASE.nomeCurto,
    razaoSocial: texto(v.razao_social) || BASE.razaoSocial,
    cnpj: texto(v.cnpj) || BASE.cnpj,
    email: texto(v.email) || BASE.email,
    telefone: texto(v.telefone) || BASE.telefone,
    whatsapp: texto(v.whatsapp) || BASE.whatsapp,
    site: texto(v.site) || BASE.site,
    endereco: temEndereco ? enderecoEmLinha(v) : BASE.endereco,
    logoUrl: texto(v.logo_url) || BASE.logoUrl,
    logoPersonalizada: Boolean(texto(v.logo_url)),
    cidadePadrao: texto(v.cidade) || BASE.cidadePadrao,
    ufPadrao: texto(v.uf) || BASE.ufPadrao,
  });
  // Os objetos internos mudam no lugar: quem guardou a referência (clima, roteirização) enxerga a troca
  Object.assign(
    EMPRESA.enderecoBase,
    temEndereco
      ? {
          street: texto(v.rua),
          number: texto(v.numero),
          district: texto(v.bairro) || undefined,
          city: texto(v.cidade) || BASE.enderecoBase.city,
          state: texto(v.uf) || BASE.enderecoBase.state,
          zip_code: texto(v.cep),
        }
      : { ...BASE.enderecoBase, district: BASE.enderecoBase.district },
  );
  Object.assign(
    EMPRESA.local,
    v.latitude != null && v.longitude != null
      ? { nome: texto(v.cidade) || BASE.local.nome, latitude: v.latitude, longitude: v.longitude }
      : BASE.local,
  );
  versao += 1;
  ouvintes.forEach((fn) => fn());
}

/** Aplica o que ficou guardado no aparelho (síncrono: roda antes da primeira tela). */
export function aplicarDadosEmpresaDoAparelho(): void {
  if (!temModulo('dadosEmpresa')) return;
  try {
    aplicarDadosEmpresa(JSON.parse(localStorage.getItem(CHAVE_CACHE) ?? 'null'));
  } catch {
    /* guardado inválido: fica com os dados fixos até a busca no banco */
  }
}

function guardarNoAparelho(d: Partial<DadosEmpresaPublicos> | null) {
  try {
    if (d) localStorage.setItem(CHAVE_CACHE, JSON.stringify(d));
    else localStorage.removeItem(CHAVE_CACHE);
  } catch {
    /* sem espaço ou modo privado: só não guarda */
  }
}

/** Busca no banco o que aparece para todos (funciona antes do login), aplica e guarda. Sem internet: fica o guardado. */
export async function atualizarDadosEmpresaPublicos(): Promise<void> {
  if (!temModulo('dadosEmpresa')) return;
  const { data, error } = await supabase.rpc('empresa_publica');
  if (error) return;
  const d = (data ?? null) as DadosEmpresaPublicos | null;
  guardarNoAparelho(d);
  aplicarDadosEmpresa(d);
}

/** Tudo, para a tela de Configurações (só admin consegue gravar; qualquer usuário ativo lê). */
export async function lerDadosEmpresa(): Promise<DadosEmpresa> {
  const { data, error } = await supabase.from('empresa_dados').select('*').maybeSingle();
  if (error) throw new Error(`Não foi possível carregar os dados da empresa: ${error.message}`);
  return { ...DADOS_EMPRESA_VAZIOS, ...(data ?? {}) } as DadosEmpresa;
}

/** Grava (cria a linha na primeira vez), aplica no app e guarda no aparelho. */
export async function salvarDadosEmpresa(d: DadosEmpresa): Promise<void> {
  const limpo = (s: string | null) => (s && s.trim() ? s.trim() : null);
  const linha = {
    id: true,
    nome_fantasia: limpo(d.nome_fantasia),
    razao_social: limpo(d.razao_social),
    cnpj: limpo(d.cnpj),
    inscricao_estadual: limpo(d.inscricao_estadual),
    inscricao_municipal: limpo(d.inscricao_municipal),
    email: limpo(d.email),
    telefone: limpo(d.telefone),
    whatsapp: limpo(d.whatsapp),
    site: limpo(d.site),
    cep: limpo(d.cep),
    rua: limpo(d.rua),
    numero: limpo(d.numero),
    complemento: limpo(d.complemento),
    bairro: limpo(d.bairro),
    cidade: limpo(d.cidade),
    uf: limpo(d.uf)?.toUpperCase() ?? null,
    latitude: d.latitude,
    longitude: d.longitude,
    logo_url: limpo(d.logo_url),
    pix_tipo: limpo(d.pix_chave) ? d.pix_tipo : null,
    pix_chave: limpo(d.pix_chave),
    pix_titular: limpo(d.pix_chave) ? limpo(d.pix_titular) : null,
  };
  const { error } = await supabase.from('empresa_dados').upsert(linha, { onConflict: 'id' });
  if (error) {
    if (error.code === '42501') throw new Error('Só o administrador pode alterar os dados da empresa.');
    throw new Error(`Não foi possível salvar: ${error.message}`);
  }
  // No aparelho fica só o que a função pública devolve (sem PIX)
  const publicos = Object.fromEntries(CAMPOS_PUBLICOS.map((c) => [c, linha[c]])) as unknown as DadosEmpresaPublicos;
  guardarNoAparelho(publicos);
  aplicarDadosEmpresa(publicos);
}

const LADO_MAXIMO_LOGO = 512;

/** Reduz a logo para no máximo 512 px mantendo a transparência (WEBP; PNG onde o navegador não gera WEBP). */
async function prepararLogo(arquivo: File): Promise<File> {
  const bitmap = await createImageBitmap(arquivo);
  const escala = Math.min(1, LADO_MAXIMO_LOGO / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * escala);
  canvas.height = Math.round(bitmap.height * escala);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Este navegador não consegue processar imagens');
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const gerar = (tipo: string) => new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, tipo, 0.92));
  let blob = await gerar('image/webp');
  if (!blob || blob.type !== 'image/webp') blob = await gerar('image/png');
  if (!blob) throw new Error('Não foi possível preparar a imagem');
  return new File([blob], blob.type === 'image/webp' ? 'logo.webp' : 'logo.png', { type: blob.type });
}

/** Envia a logo (JPG, PNG ou WEBP) e devolve o endereço dela. Só grava na empresa ao salvar a tela. */
export async function enviarLogoEmpresa(arquivo: File): Promise<string> {
  if (!/^image\/(png|jpeg|webp)$/.test(arquivo.type)) {
    throw new Error('Envie a logo em PNG, JPG ou WEBP (de preferência PNG com fundo transparente).');
  }
  const enviado = await enviarParaHostgator(await prepararLogo(arquivo));
  return enviado.public_url;
}
