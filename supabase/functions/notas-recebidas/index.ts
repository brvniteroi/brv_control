// Edge Function das notas de compra recebidas (Estoque > Notas de compra): busca na Focus NFe as NF-e emitidas
// contra o CNPJ da empresa (https://doc.focusnfe.com.br/reference/consultar_nfes_recebidas), baixa o XML completo e
// envia a manifestação do destinatário (ciência, confirmação, desconhecimento, operação não realizada).
//
// Ações (POST com o login de quem clicou; só o nível financeiro completo):
//   { acao: 'buscar' }                                   busca as notas novas (incremental pelo campo "versao") e grava os resumos
//   { acao: 'xml', nota_id }                             faz a ciência (se ainda não houver) e devolve o XML completo para a tela ler
//   { acao: 'manifestar', nota_id, tipo, justificativa } confirmacao | desconhecimento | nao_realizada (15 a 255 caracteres)
// O XML não é guardado: a tela lê (src/utils/xmlNfe.ts) e grava só os dados pela função compra_importar_xml.
//
// Ambiente: NF-e recebidas só existem de verdade em produção (a homologação da Focus não tem as notas dos fornecedores).
// Por isso esta função usa PRODUÇÃO por padrão, mesmo com a emissão em homologação. Mudar com o segredo
// FOCUS_RECEBIDAS_AMBIENTE = homologacao (só para testar a ligação).
//
// Segredos no Supabase (Edge Functions > Secrets): FOCUS_TOKEN_PRODUCAO (e FOCUS_TOKEN_HOMOLOGACAO), os mesmos da
// função notas-fiscais; ORIGENS_PERMITIDAS (opcional). O CNPJ vem da Configuração fiscal (fiscal_config.cnpj).
// Publicar: Supabase > Edge Functions > Deploy a new function > nome `notas-recebidas` (colar este arquivo), Verify JWT ligado.
import { createClient } from 'npm:@supabase/supabase-js@2';

const ORIGENS = Deno.env.get('ORIGENS_PERMITIDAS')?.split(',').map((o) => o.trim()).filter(Boolean)
  ?? ['https://control.brvniteroi.com.br', 'https://www.control.brvniteroi.com.br', 'http://localhost:5173'];

const BASE: Record<string, string> = {
  homologacao: 'https://homologacao.focusnfe.com.br',
  producao: 'https://api.focusnfe.com.br',
};
// A Focus devolve no máximo 100 notas por consulta; numa busca, até 10 páginas
const MAX_PAGINAS = 10;

type Json = Record<string, unknown>;

function textoErro(corpo: Json | null, status: number): string {
  const msg = corpo?.mensagem_sefaz ?? corpo?.mensagem;
  if (typeof msg === 'string' && msg.trim()) return msg;
  return `A Focus respondeu ${status} sem detalhar o motivo.`;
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
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: sessao, error: erroSessao } = await admin.auth.getUser(token);
    if (erroSessao || !sessao.user) return responder(401, { erro: 'Sessão inválida. Entre novamente.' });
    // O nível é conferido com o login de quem clicou
    const usuario = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, {
      auth: { persistSession: false },
      global: { headers: { Authorization: `Bearer ${token}` } },
    });
    const { data: nivel } = await usuario.rpc('nivel_financeiro');
    if (nivel !== 'completo') return responder(403, { erro: 'Só o acesso financeiro completo mexe nas notas de compra.' });

    const ambiente = Deno.env.get('FOCUS_RECEBIDAS_AMBIENTE') === 'homologacao' ? 'homologacao' : 'producao';
    const chaveApi = Deno.env.get(ambiente === 'producao' ? 'FOCUS_TOKEN_PRODUCAO' : 'FOCUS_TOKEN_HOMOLOGACAO');
    if (!chaveApi) {
      return responder(400, {
        erro: `O token da Focus para ${ambiente === 'producao' ? 'produção' : 'homologação'} não está configurado no Supabase (Edge Functions > Secrets).`,
      });
    }
    const focus = async (metodo: string, caminho: string, envio?: unknown) => {
      const r = await fetch(BASE[ambiente] + caminho, {
        method: metodo,
        headers: { Authorization: 'Basic ' + btoa(`${chaveApi}:`), 'Content-Type': 'application/json' },
        body: envio === undefined ? undefined : JSON.stringify(envio),
        signal: AbortSignal.timeout(25000),
      });
      const texto = await r.text();
      let json: Json | Json[] | null = null;
      try {
        json = texto ? JSON.parse(texto) : null;
      } catch {
        json = null;
      }
      return { status: r.status, json, texto, cabecalhos: r.headers };
    };

    const corpo = await req.json().catch(() => null);
    const acao = corpo?.acao;

    // ------------------------------------------------------------------ buscar
    if (acao === 'buscar') {
      const { data: config } = await admin.from('fiscal_config').select('cnpj').maybeSingle();
      const cnpj = (config?.cnpj as string | null) ?? null;
      if (!cnpj) return responder(400, { erro: 'Informe o CNPJ da empresa em Vendas > Configuração fiscal.' });
      const { data: estado } = await admin.from('purchase_sync_state').select('last_version').maybeSingle();
      let versao = Number(estado?.last_version ?? 0);
      const notas: Json[] = [];
      for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
        const r = await focus('GET', `/v2/nfes_recebidas?cnpj=${encodeURIComponent(cnpj)}&versao=${versao}`);
        if (r.status >= 400 || !Array.isArray(r.json)) {
          return responder(502, { erro: 'A Focus recusou a busca: ' + textoErro(r.json as Json | null, r.status) });
        }
        const lista = r.json as Json[];
        notas.push(...lista);
        const maior = Number(r.cabecalhos.get('X-Max-Version') ?? 0)
          || lista.reduce((m, n) => Math.max(m, Number(n.versao ?? 0)), versao);
        if (lista.length < 100 || maior <= versao) {
          versao = Math.max(versao, maior);
          break;
        }
        versao = maior;
      }
      const { data, error } = await admin.rpc('compra_focus_registrar', { p: { notas, max_version: versao } });
      if (error) throw new Error('Não foi possível gravar as notas: ' + error.message);
      return responder(200, data);
    }

    // Ações sobre uma nota
    const notaId = typeof corpo?.nota_id === 'string' ? corpo.nota_id : '';
    const { data: nota } = await admin.from('purchase_invoices').select('id, access_key, manifestation, source').eq('id', notaId).maybeSingle();
    if (!nota) return responder(404, { erro: 'Nota de compra não encontrada.' });
    if (!nota.access_key) return responder(400, { erro: 'Esta nota não tem chave de acesso.' });
    const chave = nota.access_key as string;

    const manifestar = async (tipo: string, justificativa?: string) => {
      const envio: Json = { tipo };
      if (justificativa) envio.justificativa = justificativa;
      const r = await focus('POST', `/v2/nfes_recebidas/${chave}/manifesto`, envio);
      const resposta = (r.json ?? {}) as Json;
      const ok = r.status < 400 && resposta.status !== 'erro';
      // Evento já registrado antes (ex.: ciência feita em outro sistema) também vale
      const duplicado = /duplicidade/i.test(String(resposta.mensagem_sefaz ?? resposta.mensagem ?? ''));
      if (!ok && !duplicado) throw new Error('A Receita recusou a manifestação: ' + textoErro(resposta, r.status));
      const { data, error } = await admin.rpc('compra_manifestacao_registrar', {
        p_id: notaId, p_tipo: tipo, p_justificativa: justificativa ?? null,
      });
      if (error) throw new Error('A manifestação foi feita, mas não foi gravada: ' + error.message);
      return data;
    };

    // ------------------------------------------------------------------ xml
    if (acao === 'xml') {
      if (nota.manifestation === 'nenhuma') await manifestar('ciencia');
      const r = await focus('GET', `/v2/nfes_recebidas/${chave}.xml`);
      // Logo depois da ciência a Receita ainda pode não ter mandado o XML completo
      if (r.status === 404 || !r.texto.includes('<infNFe') || !r.texto.includes('<det ')) {
        return responder(200, {
          pendente: true,
          mensagem: 'A ciência foi registrada, mas a Receita ainda não liberou o XML completo. Tente de novo em alguns minutos.',
        });
      }
      if (r.status >= 400) return responder(502, { erro: 'A Focus não devolveu o XML: ' + textoErro(r.json as Json | null, r.status) });
      return responder(200, { xml: r.texto });
    }

    // ------------------------------------------------------------------ manifestar
    if (acao === 'manifestar') {
      const tipo = String(corpo?.tipo ?? '');
      if (!['confirmacao', 'desconhecimento', 'nao_realizada'].includes(tipo)) {
        return responder(400, { erro: 'Manifestação inválida.' });
      }
      const justificativa = typeof corpo?.justificativa === 'string' ? corpo.justificativa.trim() : '';
      if (tipo === 'nao_realizada' && (justificativa.length < 15 || justificativa.length > 255)) {
        return responder(400, { erro: 'A justificativa de operação não realizada deve ter entre 15 e 255 caracteres.' });
      }
      if (nota.source !== 'focus') return responder(400, { erro: 'A manifestação só vale para as notas vindas da Focus.' });
      return responder(200, { nota: await manifestar(tipo, justificativa || undefined) });
    }

    return responder(400, { erro: 'Ação desconhecida.' });
  } catch (e) {
    console.error('notas-recebidas', e);
    return responder(500, { erro: e instanceof Error ? e.message : String(e) });
  }
});
