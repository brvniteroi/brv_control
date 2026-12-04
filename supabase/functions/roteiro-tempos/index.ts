// Edge Function da roteirização (Linha do Tempo > "Sugerir roteiro"): tempo de carro entre endereços.
// Recebe uma lista de pontos e devolve a matriz de minutos de carro de cada ponto para cada outro, calculada pelas ruas
// pelo OpenRouteService (gratuito; serviço "matrix", perfil driving-car). O cálculo do roteiro em si roda no navegador.
//
// Quem chama: só admin e escritório ativos (Verify JWT ligado + conferência do papel aqui).
// Segredo no Supabase: ORS_KEY (chave gratuita criada em https://openrouteservice.org/dev/#/signup).
// Sem a função ou sem a chave, a tela usa uma estimativa em linha reta e avisa.
// Publicar: Supabase > Edge Functions > Deploy a new function > nome `roteiro-tempos` (colar este arquivo), Verify JWT ligado.
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já existem no ambiente das funções.
// Para remover a roteirização: apagar esta função e o segredo ORS_KEY (ver supabase/reverter/remover_roteirizacao.sql).
import { createClient } from 'npm:@supabase/supabase-js@2';

// Endereços do site que podem chamar. Outra instalação (docs/instalacao-cliente.md): segredo ORIGENS_PERMITIDAS,
// separado por vírgula; sem ele, os da BRV.
const ORIGENS = Deno.env.get('ORIGENS_PERMITIDAS')?.split(',').map((o) => o.trim()).filter(Boolean)
  ?? ['https://control.brvniteroi.com.br', 'https://www.control.brvniteroi.com.br', 'http://localhost:5173'];
const PAPEIS = ['admin', 'escritorio'];
// Plano gratuito do ORS: até 3.500 combinações por pedido (59 x 59)
const MAX_PONTOS = 59;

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
    const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
      auth: { persistSession: false },
    });
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
    const { data: sessao, error: erroSessao } = await admin.auth.getUser(token);
    if (erroSessao || !sessao.user) return responder(401, { erro: 'Sessão inválida. Entre novamente.' });
    const { data: perfil } = await admin.from('profiles').select('role, active').eq('id', sessao.user.id).maybeSingle();
    if (!perfil?.active || !PAPEIS.includes(perfil.role)) {
      return responder(403, { erro: 'Só o escritório calcula roteiros.' });
    }

    const chave = Deno.env.get('ORS_KEY');
    if (!chave) return responder(500, { erro: 'A chave do OpenRouteService (ORS_KEY) não está configurada no Supabase.' });

    const corpo = await req.json().catch(() => null);
    const pontos = corpo?.pontos;
    if (!Array.isArray(pontos) || pontos.length < 2 || pontos.length > MAX_PONTOS) {
      return responder(400, { erro: `Envie de 2 a ${MAX_PONTOS} pontos.` });
    }
    const locais: [number, number][] = [];
    for (const p of pontos) {
      const lat = Number(p?.lat);
      const lng = Number(p?.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
        return responder(400, { erro: 'Ponto inválido.' });
      }
      locais.push([lng, lat]); // o ORS usa [longitude, latitude]
    }

    const r = await fetch('https://api.openrouteservice.org/v2/matrix/driving-car', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: chave },
      body: JSON.stringify({ locations: locais, metrics: ['duration'] }),
    });
    if (!r.ok) {
      const texto = await r.text();
      console.error('roteiro-tempos: ORS respondeu', r.status, texto.slice(0, 500));
      return responder(502, { erro: `O serviço de mapas respondeu ${r.status}. Tente de novo em instantes.` });
    }
    const dados = await r.json();
    const duracoes: (number | null)[][] = dados?.durations ?? [];
    // segundos -> minutos (null = sem rota entre os dois pontos)
    const minutos = duracoes.map((linha) => linha.map((s) => (s == null ? null : Math.round((s / 60) * 10) / 10)));
    return responder(200, { minutos });
  } catch (e) {
    console.error('roteiro-tempos:', e);
    return responder(500, { erro: e instanceof Error ? e.message : 'Erro inesperado.' });
  }
});
