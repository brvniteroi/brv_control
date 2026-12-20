// Notas fiscais emitidas pelo sistema (Focus NFe) e configuração fiscal (migrations 20261217100000_nfse_focus.sql e
// 20261219110000_nfe_focus.sql): NFS-e nacional (serviços) e NFC-e/NF-e (produtos). A emissão passa pela Edge Function
// `notas-fiscais` (o token da Focus fica só no Supabase); as regras e a montagem da nota ficam no banco
// (nfse_previa/nfse_iniciar e nfe_previa/nfe_iniciar), para a prévia e o envio serem iguais.

import { supabase } from './supabase';

export type AmbienteFiscal = 'homologacao' | 'producao';
export type ModeloNota = 'nfse' | 'nfce' | 'nfe';

export interface ConfigFiscal {
  nfse_ativa: boolean;
  ambiente: AmbienteFiscal;
  cnpj: string | null;
  inscricao_municipal: string | null;
  codigo_municipio: string;
  opcao_simples: number;
  regime_apuracao_simples: number;
  regime_especial: number;
  serie_dps: string;
  ibs_cbs_a_partir: string;
  ibs_cbs_cst: string;
  ibs_cbs_class: string;
  consumidor_final: number;
  informacoes_complementares: string | null;
  // Produtos (NFC-e/NF-e)
  nfe_ativa: boolean;
  natureza_operacao: string;
  csosn_padrao: string;
  pis_cofins_cst: string;
  forma_pagamento_pix: '17' | '20';
  informacoes_nota_produtos: string | null;
  /** A partir de que dia a nota de produtos leva IBS/CBS (null = não leva). */
  ibs_cbs_produtos_a_partir: string | null;
  cbs_aliquota_produtos: number | null;
  ibs_uf_aliquota_produtos: number | null;
  ibs_mun_aliquota_produtos: number | null;
  updated_at: string;
}

export interface AliquotaSimples {
  /** Primeiro dia do mês (AAAA-MM-01). */
  competencia: string;
  aliquota: number;
  updated_at: string;
  updated_by_name: string | null;
}

export interface PreviaNfse {
  erros: string[];
  avisos: string[];
  nota_id?: string;
  payload?: Record<string, unknown>;
  resumo?: {
    ambiente: AmbienteFiscal;
    tomador: string;
    documento: string | null;
    endereco: string | null;
    valor_cents: number;
    competencia: string;
    aliquota_simples: number | null;
    codigo_tributacao: string | null;
    codigo_nbs: string | null;
    indicador_operacao: string | null;
    ibs_cbs: boolean;
    descricao: string;
  };
}

export interface PreviaProdutos {
  erros: string[];
  avisos: string[];
  nota_id?: string;
  modelo?: 'nfce' | 'nfe';
  payload?: Record<string, unknown>;
  resumo?: {
    ambiente: AmbienteFiscal;
    modelo: 'nfce' | 'nfe';
    destinatario: string;
    documento: string | null;
    endereco: string | null;
    valor_cents: number;
    natureza: string;
    ibs_cbs: boolean;
    itens: { descricao: string; ncm: string | null; quantidade: number; unidade: string; valor_cents: number }[];
    pagamentos: { forma: string; valor_cents: number }[];
  };
}

export interface RespostaNfse {
  situacao: 'autorizado' | 'processando' | 'erro' | 'cancelado' | 'erro_cancelamento';
  numero?: string | null;
  mensagem?: string | null;
  avisos?: string[];
}

const COLUNAS_CONFIG =
  'nfse_ativa, ambiente, cnpj, inscricao_municipal, codigo_municipio, opcao_simples, regime_apuracao_simples, regime_especial, ' +
  'serie_dps, ibs_cbs_a_partir, ibs_cbs_cst, ibs_cbs_class, consumidor_final, informacoes_complementares, ' +
  'nfe_ativa, natureza_operacao, csosn_padrao, pis_cofins_cst, forma_pagamento_pix, informacoes_nota_produtos, ' +
  'ibs_cbs_produtos_a_partir, cbs_aliquota_produtos, ibs_uf_aliquota_produtos, ibs_mun_aliquota_produtos, updated_at';

function numeroOuNulo(v: unknown): number | null {
  return v === null || v === undefined || v === '' ? null : Number(v);
}

function normalizarConfig(c: ConfigFiscal): ConfigFiscal {
  return {
    ...c,
    cbs_aliquota_produtos: numeroOuNulo(c.cbs_aliquota_produtos),
    ibs_uf_aliquota_produtos: numeroOuNulo(c.ibs_uf_aliquota_produtos),
    ibs_mun_aliquota_produtos: numeroOuNulo(c.ibs_mun_aliquota_produtos),
  };
}

function traduzir(mensagem: string): string {
  if (mensagem.includes('fiscal_config_ativa_completa')) return 'Para ligar a emissão, preencha o CNPJ.';
  if (mensagem.includes('fiscal_config_natureza_operacao_check')) return 'A natureza da operação tem de 1 a 60 caracteres.';
  if (mensagem.includes('fiscal_config_pis_cofins_cst_check')) return 'O CST de PIS/COFINS tem 2 dígitos.';
  if (mensagem.includes('fiscal_config_aliquotas_produtos_check')) return 'As alíquotas de IBS/CBS vão de 0 a 30%.';
  if (mensagem.includes('fiscal_config_cnpj_check')) return 'CNPJ inválido: informe os 14 caracteres, sem pontos.';
  if (mensagem.includes('fiscal_config_inscricao_municipal_check')) return 'Inscrição municipal inválida (só letras e números, até 15).';
  if (mensagem.includes('fiscal_config_serie_dps_check')) return 'A série da DPS vai de 1 a 49999.';
  if (mensagem.includes('fiscal_config_codigo_municipio_check')) return 'O código do município (IBGE) tem 7 dígitos.';
  if (mensagem.includes('fiscal_aliquotas_simples_aliquota_check')) return 'A alíquota precisa ser maior que zero e no máximo 33%.';
  if (mensagem.includes('row-level security') || mensagem.includes('permission denied')) return 'Você não tem permissão para esta ação.';
  return mensagem;
}

function falhou(error: { message: string } | null): void {
  if (error) throw new Error(traduzir(error.message));
}

/** Configuração fiscal (uma linha). Null se o usuário não pode ler. */
export async function buscarConfigFiscal(): Promise<ConfigFiscal | null> {
  const { data, error } = await supabase.from('fiscal_config').select(COLUNAS_CONFIG).maybeSingle();
  falhou(error);
  return data ? normalizarConfig(data as unknown as ConfigFiscal) : null;
}

/** Só o admin grava (a RLS confere). */
export async function salvarConfigFiscal(dados: Omit<ConfigFiscal, 'updated_at'>): Promise<ConfigFiscal> {
  const limpo = {
    ...dados,
    cnpj: dados.cnpj?.toUpperCase().replace(/[^0-9A-Z]/g, '') || null,
    inscricao_municipal: dados.inscricao_municipal?.replace(/[^0-9A-Za-z]/g, '') || null,
    codigo_municipio: dados.codigo_municipio.replace(/\D/g, ''),
    serie_dps: dados.serie_dps.replace(/\D/g, ''),
    informacoes_complementares: dados.informacoes_complementares?.trim() || null,
    natureza_operacao: dados.natureza_operacao.trim(),
    pis_cofins_cst: dados.pis_cofins_cst.replace(/\D/g, ''),
    informacoes_nota_produtos: dados.informacoes_nota_produtos?.trim() || null,
    ibs_cbs_produtos_a_partir: dados.ibs_cbs_produtos_a_partir || null,
  };
  const { data, error } = await supabase.from('fiscal_config').update(limpo).eq('id', true).select(COLUNAS_CONFIG).single();
  falhou(error);
  return normalizarConfig(data as unknown as ConfigFiscal);
}

export async function listarAliquotasSimples(): Promise<AliquotaSimples[]> {
  const { data, error } = await supabase
    .from('fiscal_aliquotas_simples')
    .select('competencia, aliquota, updated_at, updated_by_name')
    .order('competencia', { ascending: false })
    .limit(36);
  falhou(error);
  return (data ?? []).map((a) => ({ ...a, aliquota: Number(a.aliquota) })) as AliquotaSimples[];
}

/** `mes` = AAAA-MM. Só o acesso financeiro completo grava. */
export async function salvarAliquotaSimples(mes: string, aliquota: number): Promise<void> {
  if (!/^\d{4}-\d{2}$/.test(mes)) throw new Error('Escolha o mês.');
  if (!Number.isFinite(aliquota) || aliquota <= 0 || aliquota > 33) throw new Error('Informe a alíquota em %, por exemplo 7,97.');
  const { error } = await supabase
    .from('fiscal_aliquotas_simples')
    .upsert({ competencia: `${mes}-01`, aliquota }, { onConflict: 'competencia' });
  falhou(error);
}

export async function excluirAliquotaSimples(competencia: string): Promise<void> {
  const { error } = await supabase.from('fiscal_aliquotas_simples').delete().eq('competencia', competencia);
  falhou(error);
}

/** Confere tudo e mostra o que vai na NFS-e, sem reservar número. */
export async function previaNfse(vendaId: string): Promise<PreviaNfse> {
  const { data, error } = await supabase.rpc('nfse_previa', { p_venda: vendaId });
  falhou(error);
  return data as PreviaNfse;
}

async function chamarNotasFiscais(corpo: Record<string, unknown>): Promise<RespostaNfse> {
  const { data, error } = await supabase.functions.invoke('notas-fiscais', { body: corpo });
  if (error) {
    const resposta = (error as { context?: Response }).context;
    const detalhe = resposta ? await resposta.json().catch(() => null) : null;
    if (resposta?.status === 404) throw new Error('A emissão de notas ainda não foi publicada no Supabase (função notas-fiscais).');
    throw new Error(detalhe?.erro ?? 'Não foi possível falar com o emissor de notas agora. Tente de novo.');
  }
  if ((data as { erro?: string })?.erro) throw new Error((data as { erro: string }).erro);
  return data as RespostaNfse;
}

export function emitirNfse(vendaId: string): Promise<RespostaNfse> {
  return chamarNotasFiscais({ acao: 'emitir', venda_id: vendaId });
}

/** Confere tudo e mostra o que vai na NFC-e/NF-e. */
export async function previaNotaProdutos(vendaId: string, modelo: 'nfce' | 'nfe'): Promise<PreviaProdutos> {
  const { data, error } = await supabase.rpc('nfe_previa', { p_venda: vendaId, p_modelo: modelo });
  falhou(error);
  return data as PreviaProdutos;
}

export function emitirNotaProdutos(vendaId: string, modelo: 'nfce' | 'nfe'): Promise<RespostaNfse> {
  return chamarNotasFiscais({ acao: 'emitir', tipo: 'produtos', venda_id: vendaId, modelo });
}

/** Consulta na Focus a situação de qualquer nota emitida pelo sistema (NFS-e, NFC-e ou NF-e). */
export function consultarNota(notaId: string): Promise<RespostaNfse> {
  return chamarNotasFiscais({ acao: 'consultar', nota_id: notaId });
}

/** Cancela na prefeitura/SEFAZ uma nota emitida pelo sistema. */
export function cancelarNota(notaId: string, motivo: string): Promise<RespostaNfse> {
  return chamarNotasFiscais({ acao: 'cancelar', nota_id: notaId, motivo: motivo.trim() });
}

/** Serviços ativos do catálogo sem algum dos três códigos da NFS-e (não emitem). */
export async function listarServicosSemCodigoFiscal(): Promise<{ id: string; code: string; name: string }[]> {
  const { data, error } = await supabase
    .from('catalog_items')
    .select('id, code, name')
    .eq('kind', 'servico')
    .eq('active', true)
    .or('service_code.is.null,nbs_code.is.null,operation_indicator.is.null')
    .order('name')
    .limit(200);
  falhou(error);
  return (data ?? []) as { id: string; code: string; name: string }[];
}

/** Produtos ativos do catálogo sem NCM (não saem em NFC-e/NF-e). */
export async function listarProdutosSemNcm(): Promise<{ id: string; code: string; name: string }[]> {
  const { data, error } = await supabase
    .from('catalog_items')
    .select('id, code, name')
    .eq('kind', 'produto')
    .eq('active', true)
    .is('ncm', null)
    .order('name')
    .limit(300);
  falhou(error);
  return (data ?? []) as { id: string; code: string; name: string }[];
}
