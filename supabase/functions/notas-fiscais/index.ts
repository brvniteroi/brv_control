// Edge Function das notas fiscais (Vendas > venda > Notas fiscais): emite, consulta e cancela pela Focus NFe
// (https://doc.focusnfe.com.br) a NFS-e nacional (serviços) e a NFC-e/NF-e (produtos).
//
// Quem pode: a permissão é conferida no banco pelas funções chamadas com o login de quem clicou (nfse_iniciar,
// nfe_iniciar, nfse_consulta_dados, nfse_cancelamento_iniciar: emite quem vende, cancela só o financeiro completo). O
// resultado da prefeitura/SEFAZ só é gravado por aqui (nfse_registrar_resultado e nfe_registrar_resultado, só
// service_role): ninguém marca nota como autorizada pela API.
// Ação `pacote_contador` (Financeiro > Notas fiscais, só financeiro completo): devolve os XMLs do mês para o contador
// (vendas, cancelamentos e, se pedido, compras recebidas pela Focus); não grava nada.
//
// Segredos no Supabase (Edge Functions > Secrets):
//   FOCUS_TOKEN_HOMOLOGACAO   token do ambiente de testes da Focus (painel da Focus > empresa > Tokens)
//   FOCUS_TOKEN_PRODUCAO      token de produção (só quando a configuração fiscal estiver em "produção")
//   ORIGENS_PERMITIDAS        (opcional) endereços do site, separados por vírgula; sem ele, os da BRV
// O ambiente (homologação/produção) vem da configuração fiscal no banco (Vendas > Configuração fiscal).
// O certificado digital e o CSC ficam só no painel da Focus: nunca aqui, no banco ou no repositório.
// Publicar: Supabase > Edge Functions > Deploy a new function > nome `notas-fiscais` (colar este arquivo), Verify JWT ligado.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGENS = Deno.env.get('ORIGENS_PERMITIDAS')?.split(',').map((o) => o.trim()).filter(Boolean)
  ?? ['https://control.brvniteroi.com.br', 'https://www.control.brvniteroi.com.br', 'http://localhost:5173'];

const BASE: Record<string, string> = {
  homologacao: 'https://homologacao.focusnfe.com.br',
  producao: 'https://api.focusnfe.com.br',
};
// Caminho da Focus de cada modelo
const CAMINHO: Record<string, string> = { nfse: '/v2/nfsen', nfce: '/v2/nfce', nfe: '/v2/nfe' };
// Depois de enviar, consulta algumas vezes antes de responder (NFS-e e NF-e costumam sair em poucos segundos;
// a NFC-e responde já autorizada ou recusada)
const CONSULTAS_APOS_ENVIO = 5;
const INTERVALO_MS = 2000;

type Json = Record<string, unknown>;
type Resultado = {
  situacao: 'autorizado' | 'processando' | 'erro' | 'cancelado' | 'erro_cancelamento';
  numero?: string | null;
  codigo_verificacao?: string | null;
  chave?: string | null;
  serie?: string | null;
  url_pdf?: string | null;
  url_xml?: string | null;
  data_emissao?: string | null;
  mensagem?: string | null;
  motivo?: string | null;
  payload?: Json;
  ator_nome?: string;
};

const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Texto dos erros da Focus/prefeitura: "E0001: mensagem (correção)". */
function textoErros(corpo: Json | null, status: number): string {
  const erros = Array.isArray(corpo?.erros) ? (corpo!.erros as Json[]) : [];
  if (erros.length > 0) {
    return erros
      .map((e) => [e.codigo, e.mensagem].filter(Boolean).join(': ') + (e.correcao ? ` (${e.correcao})` : ''))
      .join(' | ');
  }
  const msg = corpo?.mensagem_sefaz ?? corpo?.mensagem;
  if (typeof msg === 'string' && msg.trim()) return corpo?.status_sefaz ? `${corpo.status_sefaz}: ${msg}` : msg;
  return `A Focus respondeu ${status} sem detalhar o motivo.`;
}

/** Resposta da consulta da Focus -> resultado para o banco. */
function interpretar(corpo: Json, base: string, modelo: string): Resultado {
  const status = String(corpo.status ?? '');
  const link = (v: unknown) => {
    if (typeof v !== 'string' || !v) return null;
    return v.startsWith('/') ? base + v : v;
  };
  if (status === 'autorizado' && modelo !== 'nfse') {
    return {
      situacao: 'autorizado',
      numero: corpo.numero != null ? String(corpo.numero) : null,
      serie: corpo.serie != null ? String(corpo.serie) : null,
      chave: (corpo.chave_nfe as string) ?? null,
      url_pdf: link(corpo.caminho_danfe),
      url_xml: link(corpo.caminho_xml_nota_fiscal),
      data_emissao: (corpo.data_emissao as string) ?? null,
    };
  }
  if (status === 'autorizado') {
    return {
      situacao: 'autorizado',
      numero: corpo.numero != null ? String(corpo.numero) : null,
      codigo_verificacao: (corpo.codigo_verificacao as string) ?? null,
      chave: (corpo.chave_nfse as string) ?? (corpo.chave_acesso as string) ?? null,
      url_pdf: link(corpo.url_danfse) ?? link(corpo.url),
      url_xml: link(corpo.caminho_xml_nota_fiscal),
      data_emissao: (corpo.data_emissao as string) ?? null,
    };
  }
  if (status === 'cancelado') return { situacao: 'cancelado' };
  if (status === 'erro_autorizacao' || status === 'negado' || status === 'denegado') {
    return { situacao: 'erro', mensagem: textoErros(corpo, 200) };
  }
  return { situacao: 'processando' };
}

/** Código IBGE do município pelo CEP (ViaCEP, gratuito). */
async function ibgeDoCep(cep: unknown): Promise<string | null> {
  if (typeof cep !== 'string' || !/^\d{8}$/.test(cep)) return null;
  try {
    const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return null;
    const d = await r.json();
    return typeof d?.ibge === 'string' && /^\d{7}$/.test(d.ibge) ? d.ibge : null;
  } catch {
    return null;
  }
}

type Focus = (ambiente: string, metodo: string, caminho: string, envio?: unknown) => Promise<{ status: number; json: Json | null; texto: string }>;
// deno-lint-ignore no-explicit-any
type Cliente = any;

/** Só baixa XML dos servidores da Focus (o link vem do banco, mas não se busca endereço qualquer). */
function linkDaFocus(link: unknown): string | null {
  if (typeof link !== 'string') return null;
  try {
    const u = new URL(link);
    const ok = u.protocol === 'https:' &&
      (u.hostname === 'focusnfe.com.br' || u.hostname.endsWith('.focusnfe.com.br') || u.hostname === 'focusnfe.s3.sa-east-1.amazonaws.com');
    return ok ? u.toString() : null;
  } catch {
    return null;
  }
}

async function baixarTexto(link: string): Promise<string> {
  const r = await fetch(link, { signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`a Focus respondeu ${r.status}`);
  const texto = await r.text();
  if (!texto.trimStart().startsWith('<')) throw new Error('o arquivo não é um XML');
  return texto;
}

/** Roda as tarefas com no máximo `n` ao mesmo tempo. */
async function emParalelo<T>(itens: T[], n: number, tarefa: (item: T) => Promise<void>) {
  let i = 0;
  const trabalhador = async () => {
    while (i < itens.length) await tarefa(itens[i++]);
  };
  await Promise.all(Array.from({ length: Math.min(n, itens.length) }, trabalhador));
}

/**
 * XMLs do mês para o contador (Financeiro > Notas fiscais). Só nível financeiro completo.
 * Notas de venda emitidas ou canceladas no mês (com o XML do cancelamento) e, se pedido, as notas de compra
 * recebidas pela Focus. Devolve o texto de cada XML; a tela monta o ZIP. Nada é gravado.
 */
async function pacoteContador(corpo: Json | null, usuario: Cliente, admin: Cliente, focus: Focus): Promise<{ status: number; corpo: unknown }> {
  const mes = corpo?.mes;
  if (typeof mes !== 'string' || !/^\d{4}-(0[1-9]|1[0-2])$/.test(mes)) return { status: 400, corpo: { erro: 'Mês inválido.' } };
  const { data: nivel, error: erroNivel } = await usuario.rpc('nivel_financeiro');
  if (erroNivel || nivel !== 'completo') {
    return { status: 403, corpo: { erro: 'Só o acesso financeiro completo baixa os XMLs do mês.' } };
  }
  const incluirTeste = corpo?.incluir_teste === true;
  const incluirCompras = corpo?.incluir_compras === true;
  const [a, m] = mes.split('-').map(Number);
  const proximo = m === 12 ? `${a + 1}-01` : `${a}-${String(m + 1).padStart(2, '0')}`;
  // Mês no horário de Brasília
  const de = `${mes}-01T00:00:00-03:00`;
  const ate = `${proximo}-01T00:00:00-03:00`;

  const arquivos: { id: string; tipo: 'nota' | 'cancelamento' | 'compra'; conteudo: string }[] = [];
  const faltas: { id: string; tipo: 'nota' | 'cancelamento' | 'compra'; motivo: string }[] = [];

  const { data: notas, error } = await admin
    .from('sale_documents')
    .select('id, model, status, environment, provider, provider_ref, xml_url')
    .in('status', ['emitida', 'cancelada'])
    .or(`and(issued_at.gte."${de}",issued_at.lt."${ate}"),and(cancelled_at.gte."${de}",cancelled_at.lt."${ate}")`);
  if (error) return { status: 500, corpo: { erro: 'Não foi possível ler as notas: ' + error.message } };
  // Notas canceladas que a venda substituiu por outra (migration 20261220130000; antes dela a tabela não existe)
  const { data: guardadas, error: erroGuardadas } = await admin
    .from('sale_documents_canceladas')
    .select('id, model, environment, provider, provider_ref, xml_url')
    .or(`and(issued_at.gte."${de}",issued_at.lt."${ate}"),and(cancelled_at.gte."${de}",cancelled_at.lt."${ate}")`);
  if (erroGuardadas && !/sale_documents_canceladas/.test(erroGuardadas.message)) {
    return { status: 500, corpo: { erro: 'Não foi possível ler as notas canceladas: ' + erroGuardadas.message } };
  }
  const todas: Json[] = [...(notas as Json[]), ...((erroGuardadas ? [] : guardadas) as Json[]).map((g): Json => ({ ...g, status: 'cancelada' }))];
  const doMes = todas.filter((n) => incluirTeste || n.environment !== 'homologacao');

  await emParalelo(doMes, 6, async (n) => {
    const id = n.id as string;
    const ambiente = n.environment === 'homologacao' ? 'homologacao' : 'producao';
    let linkNota = linkDaFocus(n.xml_url);
    let linkCancelamento: string | null = null;
    // Nota da Focus: a consulta dá o XML do cancelamento (e o da nota, se o link não ficou gravado)
    if (n.provider === 'focus' && n.provider_ref && (n.status === 'cancelada' || !linkNota)) {
      try {
        const r = await focus(ambiente, 'GET', `${CAMINHO[n.model as string]}/${encodeURIComponent(n.provider_ref as string)}`);
        const caminho = (v: unknown) => (typeof v === 'string' && v ? linkDaFocus(v.startsWith('/') ? BASE[ambiente] + v : v) : null);
        linkNota ??= caminho(r.json?.caminho_xml_nota_fiscal);
        if (n.status === 'cancelada') linkCancelamento = caminho(r.json?.caminho_xml_cancelamento);
      } catch (e) {
        console.error('pacote_contador: consulta', e);
      }
    }
    if (!linkNota) {
      faltas.push({ id, tipo: 'nota', motivo: n.provider === 'focus' ? 'XML não encontrado na Focus' : 'Nota registrada à mão: o XML não está no sistema' });
    } else {
      try {
        arquivos.push({ id, tipo: 'nota', conteudo: await baixarTexto(linkNota) });
      } catch (e) {
        faltas.push({ id, tipo: 'nota', motivo: 'Não foi possível baixar o XML: ' + (e instanceof Error ? e.message : String(e)) });
      }
    }
    if (n.status === 'cancelada' && n.provider === 'focus') {
      if (!linkCancelamento) {
        faltas.push({ id, tipo: 'cancelamento', motivo: 'XML do cancelamento não encontrado na Focus' });
      } else {
        try {
          arquivos.push({ id, tipo: 'cancelamento', conteudo: await baixarTexto(linkCancelamento) });
        } catch (e) {
          faltas.push({ id, tipo: 'cancelamento', motivo: 'Não foi possível baixar o XML do cancelamento: ' + (e instanceof Error ? e.message : String(e)) });
        }
      }
    }
  });

  if (incluirCompras) {
    const { data: compras, error: erroCompras } = await admin
      .from('purchase_invoices')
      .select('id, source, access_key')
      .gte('issued_at', de)
      .lt('issued_at', ate);
    if (erroCompras) return { status: 500, corpo: { erro: 'Não foi possível ler as notas de compra: ' + erroCompras.message } };
    await emParalelo(compras as Json[], 6, async (c) => {
      const id = c.id as string;
      const chave = typeof c.access_key === 'string' && /^\d{44}$/.test(c.access_key) ? c.access_key : null;
      if (c.source !== 'focus' || !chave) {
        faltas.push({ id, tipo: 'compra', motivo: c.source === 'xml' ? 'Importada de arquivo: o XML está com quem importou' : 'Lançada sem XML' });
        return;
      }
      try {
        // As NF-e recebidas só existem em produção
        const r = await focus('producao', 'GET', `/v2/nfes_recebidas/${chave}.xml`);
        if (r.status >= 400 || !r.texto.trimStart().startsWith('<')) {
          faltas.push({ id, tipo: 'compra', motivo: `XML completo indisponível na Focus (${r.status}); abra a nota em Notas de compra para dar ciência` });
        } else {
          arquivos.push({ id, tipo: 'compra', conteudo: r.texto });
        }
      } catch (e) {
        faltas.push({ id, tipo: 'compra', motivo: 'Não foi possível baixar o XML: ' + (e instanceof Error ? e.message : String(e)) });
      }
    });
  }

  return { status: 200, corpo: { arquivos, faltas } };
}

Deno.serve(async (req) => {
  const origem = req.headers.get('Origin') ?? '';
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  if (ORIGENS.includes(origem)) headers['Access-Control-Allow-Origin'] = origem;
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const responder = (status: number, corpo: unknown) => new Response(JSON.stringify(corpo), { status, headers });

  try {
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const authorization = req.headers.get('Authorization') ?? '';
    const token = authorization.replace(/^Bearer\s+/i, '');
    const { data: sessao, error: erroSessao } = await admin.auth.getUser(token);
    if (erroSessao || !sessao.user) return responder(401, { erro: 'Sessão inválida. Entre novamente.' });
    // As funções do banco conferem a permissão com o login de quem clicou
    const usuario = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: perfil } = await admin.from('profiles').select('full_name').eq('id', sessao.user.id).maybeSingle();
    const ator = (perfil?.full_name as string) || 'Sistema';

    const corpo = await req.json().catch(() => null);
    const acao = corpo?.acao;

    const focus = async (ambiente: string, metodo: string, caminho: string, envio?: unknown) => {
      const chave = Deno.env.get(ambiente === 'producao' ? 'FOCUS_TOKEN_PRODUCAO' : 'FOCUS_TOKEN_HOMOLOGACAO');
      if (!chave) {
        throw new Error(`O token da Focus para ${ambiente === 'producao' ? 'produção' : 'homologação'} não está configurado no Supabase.`);
      }
      const r = await fetch(BASE[ambiente] + caminho, {
        method: metodo,
        headers: { Authorization: 'Basic ' + btoa(`${chave}:`), 'Content-Type': 'application/json' },
        body: envio === undefined ? undefined : JSON.stringify(envio),
        signal: AbortSignal.timeout(25000),
      });
      const texto = await r.text();
      let json: Json | null = null;
      try {
        json = texto ? JSON.parse(texto) : null;
      } catch {
        json = null;
      }
      return { status: r.status, json, texto };
    };

    const registrar = async (notaId: string, ref: string, resultado: Resultado, modelo: string) => {
      const { error } = await admin.rpc(modelo === 'nfse' ? 'nfse_registrar_resultado' : 'nfe_registrar_resultado', {
        p_nota: notaId,
        p_ref: ref,
        p_resultado: { ...resultado, ator_nome: ator },
      });
      if (error) throw new Error('Não foi possível gravar o resultado da nota: ' + error.message);
    };

    /** Consulta na Focus e grava. */
    const consultar = async (notaId: string, ref: string, ambiente: string, modelo: string): Promise<Resultado> => {
      const r = await focus(ambiente, 'GET', `${CAMINHO[modelo]}/${encodeURIComponent(ref)}`);
      if (r.status === 404) {
        const res: Resultado = { situacao: 'erro', mensagem: 'A nota não chegou à Focus. Pode emitir de novo.' };
        await registrar(notaId, ref, res, modelo);
        return res;
      }
      if (r.status >= 400 || !r.json) {
        return { situacao: 'processando', mensagem: `Não foi possível consultar agora (${textoErros(r.json, r.status)}).` };
      }
      const res = interpretar(r.json, BASE[ambiente], modelo);
      await registrar(notaId, ref, res, modelo);
      return res;
    };

    /** Envia à Focus, grava e consulta até sair (ou desistir e deixar "emitindo"). */
    const enviar = async (notaId: string, ref: string, ambiente: string, modelo: string, payload: Json, avisos: string[]) => {
      const quem = modelo === 'nfse' ? 'A prefeitura' : 'A SEFAZ';
      let envio;
      try {
        envio = await focus(ambiente, 'POST', `${CAMINHO[modelo]}?ref=${encodeURIComponent(ref)}`, payload);
      } catch (e) {
        // Sem resposta: pode ter chegado. Fica "emitindo" para consultar depois.
        console.error('notas-fiscais: envio sem resposta', e);
        await registrar(notaId, ref, { situacao: 'processando', payload }, modelo);
        return responder(200, {
          situacao: 'processando',
          mensagem: 'A Focus não respondeu. Clique em "Atualizar situação" em alguns instantes.',
          avisos,
        });
      }
      if (envio.status >= 400 && !(envio.json && typeof envio.json.status === 'string')) {
        const res: Resultado = { situacao: 'erro', mensagem: textoErros(envio.json, envio.status), payload };
        await registrar(notaId, ref, res, modelo);
        return responder(200, { ...res, avisos });
      }
      // A NFC-e (e a NF-e síncrona) já respondem com a situação final
      let res: Resultado = envio.json ? interpretar(envio.json, BASE[ambiente], modelo) : { situacao: 'processando' };
      await registrar(notaId, ref, { ...res, payload }, modelo);
      for (let i = 0; i < CONSULTAS_APOS_ENVIO && res.situacao === 'processando'; i++) {
        await esperar(INTERVALO_MS);
        res = await consultar(notaId, ref, ambiente, modelo);
      }
      if (res.situacao === 'processando') {
        res.mensagem = `${quem} ainda está processando. Clique em "Atualizar situação" em alguns instantes.`;
      }
      return responder(200, { ...res, avisos });
    };

    if (acao === 'emitir' && corpo?.tipo === 'produtos') {
      const vendaId = corpo?.venda_id;
      const modelo = corpo?.modelo;
      if (typeof vendaId !== 'string') return responder(400, { erro: 'Venda não informada.' });
      if (modelo !== 'nfce' && modelo !== 'nfe') return responder(400, { erro: 'Escolha NFC-e ou NF-e.' });
      const { data: inicio, error } = await usuario.rpc('nfe_iniciar', { p_venda: vendaId, p_modelo: modelo });
      if (error) return responder(400, { erro: error.message });
      const { nota_id: notaId, ref, ambiente } = inicio as { nota_id: string; ref: string; ambiente: string };
      const payload = { ...(inicio.payload as Json) };
      // Município do cliente pelo CEP (sem ele, a Focus procura pelo nome da cidade)
      const ibge = await ibgeDoCep(inicio.cep_destinatario);
      if (ibge) payload.codigo_municipio_destinatario = ibge;
      return await enviar(notaId, ref, ambiente, modelo, payload, []);
    }

    if (acao === 'emitir') {
      const vendaId = corpo?.venda_id;
      if (typeof vendaId !== 'string') return responder(400, { erro: 'Venda não informada.' });
      const { data: inicio, error } = await usuario.rpc('nfse_iniciar', { p_venda: vendaId });
      if (error) return responder(400, { erro: error.message });
      const { nota_id: notaId, ref, ambiente } = inicio as { nota_id: string; ref: string; ambiente: string };
      const payload = { ...(inicio.payload as Json) };
      const avisos: string[] = [];

      // Municípios pelo CEP: do tomador (endereço) e do local do atendimento
      const ibgeTomador = await ibgeDoCep(inicio.cep_tomador);
      if (payload.cep_tomador) {
        if (ibgeTomador) {
          payload.codigo_municipio_tomador = ibgeTomador;
        } else {
          for (const campo of ['logradouro_tomador', 'numero_tomador', 'complemento_tomador', 'bairro_tomador', 'cep_tomador']) {
            delete payload[campo];
          }
          avisos.push('CEP do cliente não encontrado: a nota saiu sem o endereço do tomador.');
        }
      }
      const ibgePrestacao = inicio.cep_prestacao === inicio.cep_tomador ? ibgeTomador : await ibgeDoCep(inicio.cep_prestacao);
      if (ibgePrestacao) payload.codigo_municipio_prestacao = ibgePrestacao;
      // O imóvel (instalação) é o endereço do atendimento: mesmo município do local da prestação
      if (ibgePrestacao && payload.codigo_municipio_imovel) payload.codigo_municipio_imovel = ibgePrestacao;
      return await enviar(notaId, ref, ambiente, 'nfse', payload, avisos);
    }

    if (acao === 'consultar') {
      const notaId = corpo?.nota_id;
      if (typeof notaId !== 'string') return responder(400, { erro: 'Nota não informada.' });
      const { data, error } = await usuario.rpc('nfse_consulta_dados', { p_nota: notaId });
      if (error) return responder(400, { erro: error.message });
      const res = await consultar(notaId, data.ref, data.ambiente, data.modelo ?? 'nfse');
      return responder(200, res);
    }

    if (acao === 'cancelar') {
      const notaId = corpo?.nota_id;
      if (typeof notaId !== 'string') return responder(400, { erro: 'Nota não informada.' });
      const { data, error } = await usuario.rpc('nfse_cancelamento_iniciar', { p_nota: notaId, p_motivo: corpo?.motivo ?? '' });
      if (error) return responder(400, { erro: error.message });
      const modelo = data.modelo ?? 'nfse';
      const r = await focus(data.ambiente, 'DELETE', `${CAMINHO[modelo]}/${encodeURIComponent(data.ref)}`, { justificativa: data.motivo });
      const status = String(r.json?.status ?? '');
      if (r.status < 400 && status === 'cancelado') {
        const res: Resultado = { situacao: 'cancelado', motivo: data.motivo };
        await registrar(notaId, data.ref, res, modelo);
        return responder(200, res);
      }
      const res: Resultado = { situacao: 'erro_cancelamento', mensagem: textoErros(r.json, r.status) };
      await registrar(notaId, data.ref, res, modelo);
      return responder(200, res);
    }

    if (acao === 'pacote_contador') {
      const r = await pacoteContador(corpo, usuario, admin, focus);
      return responder(r.status, r.corpo);
    }

    return responder(400, { erro: 'Ação desconhecida.' });
  } catch (e) {
    console.error('notas-fiscais:', e);
    return responder(500, { erro: e instanceof Error ? e.message : 'Erro inesperado.' });
  }
});
