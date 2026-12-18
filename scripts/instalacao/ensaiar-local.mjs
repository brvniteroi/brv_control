// Ensaio do banco de uma instalação nova num Postgres em memória (PGlite), sem internet e sem psql (serve no PC de casa).
// Imita o que o Supabase traz pronto: papéis anon/authenticated/service_role, auth.users e auth.uid(), pg_net (net.http_post
// que não faz nada), a publicação do Realtime e as permissões padrão do schema public (tudo liberado para anon; os REVOKE
// das migrations é que fecham). Não testa Edge Functions, e-mail nem o pg_net de verdade: o ensaio no projeto real continua valendo.
//
// Uso:
//   node scripts/instalacao/montar-banco-cliente.mjs --ref <ref> --url <url> --ensaio
//   node scripts/instalacao/ensaiar-local.mjs scripts/instalacao/saida/banco-<ref>-ensaio.sql [scripts/instalacao/primeiro-admin.sql [supabase/verificacao/<nome>.sql ...]]
// Nada é gravado em lugar nenhum: o banco vive só na memória enquanto o script roda.
import fs from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm';
import { unaccent } from '@electric-sql/pglite/contrib/unaccent';
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto';
import { uuid_ossp } from '@electric-sql/pglite/contrib/uuid_ossp';

const arquivo = process.argv[2];
if (!arquivo) {
  console.error('Informe o arquivo montado (scripts/instalacao/saida/banco-<ref>-ensaio.sql).');
  process.exit(1);
}
let sql = fs.readFileSync(arquivo, 'utf8');
// pg_net não existe no PGlite: a imitação já está criada no prelúdio
sql = sql.replace(/CREATE EXTENSION IF NOT EXISTS pg_net WITH SCHEMA extensions;/g, '-- pg_net (imitado)');
// termina sem desfazer, para consultar antes
sql = sql.replace(/\nROLLBACK;\n[^\n]*\n?$/, '\n');

const db = new PGlite({ extensions: { pg_trgm, unaccent, pgcrypto, uuid_ossp } });
const avisos = [];

const preludio = `
CREATE ROLE anon NOLOGIN; CREATE ROLE authenticated NOLOGIN; CREATE ROLE service_role NOLOGIN BYPASSRLS;
CREATE SCHEMA extensions; CREATE SCHEMA auth; CREATE SCHEMA net;
GRANT USAGE ON SCHEMA public, extensions TO anon, authenticated, service_role;
CREATE EXTENSION pgcrypto WITH SCHEMA extensions;
CREATE EXTENSION "uuid-ossp" WITH SCHEMA extensions;
CREATE TABLE auth.users (id UUID PRIMARY KEY DEFAULT gen_random_uuid(), email TEXT, raw_user_meta_data JSONB DEFAULT '{}'::jsonb,
  raw_app_meta_data JSONB DEFAULT '{}'::jsonb, created_at TIMESTAMPTZ DEFAULT now());
CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
CREATE FUNCTION auth.role() RETURNS TEXT LANGUAGE sql STABLE AS $$ SELECT current_setting('request.jwt.claim.role', true) $$;
CREATE FUNCTION auth.jwt() RETURNS JSONB LANGUAGE sql STABLE AS $$ SELECT '{}'::jsonb $$;
GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA auth TO anon, authenticated, service_role;
CREATE FUNCTION net.http_post(url TEXT, body JSONB DEFAULT '{}'::jsonb, params JSONB DEFAULT '{}'::jsonb,
  headers JSONB DEFAULT '{}'::jsonb, timeout_milliseconds INTEGER DEFAULT 5000) RETURNS BIGINT LANGUAGE sql AS $$ SELECT 1::bigint $$;
CREATE PUBLICATION supabase_realtime;
-- Como no Supabase: tudo o que o postgres cria no public nasce liberado para anon/authenticated (a RLS e os REVOKE protegem)
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON SEQUENCES TO anon, authenticated, service_role;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
`;
await db.exec(preludio);

const inicio = Date.now();
try {
  await db.exec(sql, { onNotice: (n) => avisos.push(n.message) });
} catch (e) {
  const pos = Number(e.position);
  let onde = '';
  if (pos) {
    const antes = sql.slice(0, pos);
    const linha = antes.split('\n').length;
    const mig = [...antes.matchAll(/-- MIGRATION (\S+)/g)].at(-1)?.[1];
    onde = ` (linha ${linha} do arquivo, migration ${mig ?? '?'})\n` + sql.split('\n').slice(linha - 3, linha + 2).join('\n');
  }
  console.error('FALHOU:', e.message, e.detail ?? '', e.where ?? '', onde);
  process.exit(1);
}
console.log(`Rodou em ${((Date.now() - inicio) / 1000).toFixed(1)} s.`);
for (const a of avisos.filter((x) => /Pós-instalação|TUDO CERTO/.test(x))) console.log('AVISO:', a);

const q = async (s) => (await db.query(s)).rows;
console.log('tabelas public:', (await q(`SELECT count(*)::int n FROM pg_tables WHERE schemaname = 'public'`))[0].n);
console.log('funções public:', (await q(`SELECT count(*)::int n FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace WHERE n.nspname = 'public'`))[0].n);
console.log('tipos de serviço:', (await q(`SELECT string_agg(name, ', ' ORDER BY name) s FROM public.service_types`))[0].s);
console.log('cargos:', (await q(`SELECT string_agg(nome, ', ' ORDER BY nome) s FROM public.cargos`))[0].s);
console.log('formulários:', (await q(`SELECT string_agg(name, ', ' ORDER BY name) s FROM public.form_templates`))[0].s);
console.log('categorias financeiras:', (await q(`SELECT count(*)::int n FROM public.financial_categories`))[0].n);
console.log('push_config:', JSON.stringify((await q(`SELECT function_url, vapid_subject FROM public.push_config`))[0]));
console.log('avaliacao_config:', JSON.stringify((await q(`SELECT ativo, envio_url, app_url FROM public.avaliacao_config`))[0]));
console.log('realtime:', (await q(`SELECT string_agg(tablename, ', ' ORDER BY tablename) s FROM pg_publication_tables WHERE pubname = 'supabase_realtime'`))[0].s);
console.log('numeração da próxima OS:', (await q(`SELECT nextval(pg_get_serial_sequence('public.service_orders', 'number'))::int n`))[0].n);

// Primeiro login: o gatilho cria o perfil inativo
await db.exec(`INSERT INTO auth.users (email, raw_user_meta_data) VALUES ('admin@cliente.test', '{"full_name":"Admin Teste"}')`);
console.log('perfil criado pelo login:', JSON.stringify((await q(`SELECT email, role, active FROM public.profiles`))[0]));
if (process.argv[3]) await db.exec(fs.readFileSync(process.argv[3], 'utf8').replaceAll('{{EMAIL}}', 'admin@cliente.test').replaceAll('{{NOME}}', 'Admin Teste'), { onNotice: (n) => console.log('AVISO:', n.message) });
if (process.argv[3]) console.log('depois do primeiro-admin:', JSON.stringify((await q(`SELECT email, role, active, full_name FROM public.profiles`))[0]));
// Verificações (supabase/verificacao/*.sql), depois do primeiro-admin: cada uma termina em erro de propósito ("TUDO CERTO")
for (const extra of process.argv.slice(4)) {
  try {
    await db.exec('SAVEPOINT verificacao');
    await db.exec(fs.readFileSync(extra, 'utf8'));
    console.error(`${extra}: terminou sem a mensagem "TUDO CERTO".`);
    process.exitCode = 1;
  } catch (e) {
    const certo = /TUDO CERTO/.test(e.message);
    console[certo ? 'log' : 'error'](`${extra}: ${e.message}${certo ? '' : ` ${e.where ?? ''}`}`);
    if (!certo) process.exitCode = 1;
  }
  await db.exec('ROLLBACK TO SAVEPOINT verificacao');
}
await db.exec('ROLLBACK');
