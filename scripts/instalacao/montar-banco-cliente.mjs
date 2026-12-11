// Monta UM arquivo SQL que cria o banco de uma instalação nova (ex.: Split Control) num projeto Supabase VAZIO:
// todas as migrations de supabase/migrations, na ordem e sem mudança (o schema fica igual ao da BRV),
// seguidas de scripts/instalacao/pos-instalacao.sql (tira os dados da BRV, ajusta endereços e confere).
// Tudo numa transação só: se qualquer passo falhar, nada fica gravado e dá para rodar de novo.
//
// Uso:
//   node scripts/instalacao/montar-banco-cliente.mjs --ref <ref do projeto> --url https://<endereço do app> [--ensaio]
//   --ensaio  termina com ROLLBACK (roda tudo, confere e desfaz). Rodar primeiro assim.
// Saída: scripts/instalacao/saida/banco-<ref>[-ensaio].sql (pasta fora do git)
//
// Rodar o arquivo (PC da empresa, que tem o psql; URL = Session pooler do projeto do CLIENTE):
//   /c/PostgreSQL17/bin/psql "<url do cliente>" -v ON_ERROR_STOP=1 -f scripts/instalacao/saida/banco-<ref>-ensaio.sql
// O próprio arquivo recusa rodar num banco que já tem as tabelas (ex.: o da BRV).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const valor = (nome) => {
  const i = args.indexOf(nome);
  return i >= 0 ? args[i + 1] : undefined;
};
const ref = valor('--ref');
const url = valor('--url')?.replace(/\/+$/, '');
const ensaio = args.includes('--ensaio');

if (!ref || !/^[a-z0-9]{20}$/.test(ref)) {
  console.error('Informe --ref com o "Reference ID" do projeto do cliente (20 letras/números, em Project Settings > General).');
  process.exit(1);
}
if (ref === 'kxznmsadntuihzlizlyp') {
  console.error('Esse é o projeto da BRV. O banco do cliente é outro projeto.');
  process.exit(1);
}
if (!url || !/^https:\/\/[a-z0-9.-]+$/i.test(url) || /brvniteroi/i.test(url)) {
  console.error('Informe --url com o endereço do app do cliente, ex.: https://cliente.control.emp.br (sem barra no fim).');
  process.exit(1);
}

const pastaMigrations = path.join(raiz, 'supabase', 'migrations');
const migrations = fs.readdirSync(pastaMigrations).filter((f) => /^\d{14}_.+\.sql$/.test(f)).sort();

// BEGIN;/COMMIT; das próprias migrations saem: a transação é uma só, a do arquivo inteiro.
// Só linhas que são exatamente o comando (o BEGIN dos blocos plpgsql não tem ponto e vírgula).
const semTransacao = (sql) => sql.replace(/^[ \t]*(BEGIN|COMMIT)[ \t]*;[ \t]*\r?$/gim, '-- ($1 da migration retirado)');

const partes = [];
partes.push(`-- Banco da instalação: projeto ${ref}, app ${url}
-- Gerado por scripts/instalacao/montar-banco-cliente.mjs em ${new Date().toISOString()}
-- ${migrations.length} migrations (${migrations[0]} a ${migrations.at(-1)}) + pos-instalacao.sql
-- ${ensaio ? 'ENSAIO: termina com ROLLBACK, nada fica gravado.' : 'DE VERDADE: termina com COMMIT.'}
SET client_encoding = 'UTF8';
SET client_min_messages = warning;
BEGIN;

-- Só num projeto vazio
DO $vazio$
BEGIN
  IF to_regclass('public.service_orders') IS NOT NULL THEN
    RAISE EXCEPTION 'Este banco já tem as tabelas do sistema. O arquivo é só para o projeto NOVO e vazio do cliente.';
  END IF;
END
$vazio$;
`);

for (const nome of migrations) {
  const sql = fs.readFileSync(path.join(pastaMigrations, nome), 'utf8');
  partes.push(`\n-- =====================================================================\n-- MIGRATION ${nome}\n-- =====================================================================\n`);
  partes.push(semTransacao(sql));
  partes.push(`\n;\n`);
}

let pos = fs.readFileSync(path.join(raiz, 'scripts', 'instalacao', 'pos-instalacao.sql'), 'utf8');
pos = pos.replaceAll('{{REF}}', ref).replaceAll('{{URL}}', url);
if (/\{\{\w+\}\}/.test(pos)) {
  console.error('pos-instalacao.sql tem marcador sem valor:', pos.match(/\{\{\w+\}\}/)[0]);
  process.exit(1);
}
partes.push(`\n-- =====================================================================\n-- PÓS-INSTALAÇÃO\n-- =====================================================================\n`);
partes.push(`SET client_min_messages = notice;\n`);
partes.push(pos);
partes.push(ensaio ? `\nROLLBACK;\n-- Ensaio terminado: nada foi gravado.\n` : `\nCOMMIT;\n`);

const saida = path.join(raiz, 'scripts', 'instalacao', 'saida');
fs.mkdirSync(saida, { recursive: true });
const arquivo = path.join(saida, `banco-${ref}${ensaio ? '-ensaio' : ''}.sql`);
const texto = partes.join('');

// Conferências do arquivo montado
const abre = (texto.match(/^[ \t]*BEGIN[ \t]*;[ \t]*\r?$/gim) ?? []).length;
const fecha = (texto.match(/^[ \t]*(COMMIT|ROLLBACK)[ \t]*;[ \t]*\r?$/gim) ?? []).length;
if (abre !== 1 || fecha !== 1) {
  console.error(`Esperava 1 BEGIN e 1 COMMIT/ROLLBACK no arquivo; achei ${abre} e ${fecha}. Alguma migration tem transação diferente: conferir.`);
  process.exit(1);
}

fs.writeFileSync(arquivo, texto, 'utf8');
console.log(`${migrations.length} migrations + pós-instalação -> ${path.relative(raiz, arquivo)} (${Math.round(texto.length / 1024)} KB)`);
console.log(ensaio ? 'ENSAIO (ROLLBACK). Se terminar com "TUDO CERTO", gerar de novo sem --ensaio.' : 'DE VERDADE (COMMIT).');
