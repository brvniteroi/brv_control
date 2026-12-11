-- =====================================================================
-- Pós-instalação: roda DEPOIS de todas as migrations, no banco do CLIENTE
-- (nunca no da BRV). O montar-banco-cliente.mjs cola este arquivo no fim,
-- dentro da mesma transação, trocando {{REF}} e {{URL}}.
--
-- As migrations rodam sem mudança nenhuma (o schema tem de ficar igual ao da BRV);
-- aqui só se desfazem os DADOS da BRV que elas gravam e se ajustam os endereços.
-- Revisão de cada migration: docs/instalacao-cliente.md, "Revisão das migrations".
-- =====================================================================

-- 1. Endereços do projeto e do app do cliente (as migrations gravam os da BRV)
UPDATE public.push_config
   SET function_url = 'https://{{REF}}.supabase.co/functions/v1/notificar-tecnico',
       vapid_subject = '{{URL}}'
 WHERE id = 1;
ALTER TABLE public.push_config ALTER COLUMN vapid_subject SET DEFAULT '{{URL}}';

-- Avaliação por e-mail: fica DESLIGADA até o cliente ter remetente (conta de e-mail e SPF/DKIM no domínio)
UPDATE public.avaliacao_config
   SET envio_url = '{{URL}}/api/enviar-avaliacao.php',
       app_url = '{{URL}}',
       ativo = FALSE,
       somente_para = NULL
 WHERE id = 1;

-- 2. Dados da BRV gravados pelas migrations de módulos que o cliente não tem
DELETE FROM public.cargos WHERE categoria = 'oficina';                      -- Ajudante/Mecânico de Oficina
DELETE FROM public.service_types WHERE lower(btrim(name)) IN ('oficina (balcão)', 'pmoc');
DELETE FROM public.quote_template_items;                                    -- modelo "Instalação split 9.000"
DELETE FROM public.quote_templates;
DELETE FROM public.quote_texts;                                             -- observações dos orçamentos da BRV
DELETE FROM public.card_machines;                                           -- Rede e InfinitePay
DELETE FROM public.financial_accounts;                                      -- Caixa BRV, Itaú, Caixa Econômica, Nubank
-- financial_categories fica: nomes genéricos e as chaves de sistema das funções de venda

-- Modelos de PMOC ficam (conteúdo técnico genérico), sem o nome da BRV
UPDATE public.pmoc_task_templates
   SET description = 'Modelo padrão (22 tarefas preventivas).'
 WHERE description ILIKE '%BRV%';

-- 3. Tipos de serviço iniciais (a BRV tem os do Field Control, que não vêm por migration).
--    Lista sugerida: conferir com o cliente antes de rodar; ele também edita em Cadastros > Tipos de serviço.
INSERT INTO public.service_types (name, default_duration_minutes)
SELECT t.nome, t.minutos
  FROM (VALUES
    ('Instalação de Split', 240),
    ('Manutenção Preventiva', 60),
    ('Manutenção Corretiva', 90),
    ('Higienização', 60),
    ('Visita Técnica', 60),
    ('Carga de Gás', 60),
    ('Desinstalação', 90)
  ) AS t(nome, minutos)
 WHERE NOT EXISTS (SELECT 1 FROM public.service_types s WHERE lower(btrim(s.name)) = lower(btrim(t.nome)));

-- 4. Conferência: para tudo (e desfaz a transação inteira) se algo não estiver como deveria
DO $confere$
DECLARE
  v_n INTEGER;
  v_tabela TEXT;
BEGIN
  -- Nada com o nome da BRV nos dados que o cliente vê
  SELECT count(*) INTO v_n FROM (
    SELECT nome AS t FROM public.cargos
    UNION ALL SELECT coalesce(descricao, '') FROM public.cargos
    UNION ALL SELECT name FROM public.service_types
    UNION ALL SELECT name FROM public.form_templates
    UNION ALL SELECT coalesce(description, '') FROM public.form_templates
    UNION ALL SELECT coalesce(description, '') FROM public.pmoc_task_templates
    UNION ALL SELECT function_url || vapid_subject FROM public.push_config
    UNION ALL SELECT envio_url || app_url FROM public.avaliacao_config
  ) x WHERE x.t ILIKE '%brv%' OR x.t ILIKE '%niter%';
  IF v_n > 0 THEN
    RAISE EXCEPTION 'Pós-instalação: ainda há % dado(s) com BRV/Niterói', v_n;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.push_config WHERE function_url LIKE 'https://{{REF}}.supabase.co/%') THEN
    RAISE EXCEPTION 'Pós-instalação: push_config sem o endereço do projeto {{REF}}';
  END IF;
  IF EXISTS (SELECT 1 FROM public.avaliacao_config WHERE ativo) THEN
    RAISE EXCEPTION 'Pós-instalação: a avaliação por e-mail deveria estar desligada';
  END IF;

  -- Banco novo: nenhum dado operacional
  IF EXISTS (SELECT 1 FROM public.customers) OR EXISTS (SELECT 1 FROM public.service_orders)
     OR EXISTS (SELECT 1 FROM public.profiles) THEN
    RAISE EXCEPTION 'Pós-instalação: o banco não está vazio (é mesmo o projeto novo do cliente?)';
  END IF;

  -- Login novo cria o perfil (inativo)
  IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created'
                   AND tgrelid = 'auth.users'::regclass) THEN
    RAISE EXCEPTION 'Pós-instalação: falta o gatilho on_auth_user_created em auth.users';
  END IF;

  -- Realtime das telas do núcleo
  FOREACH v_tabela IN ARRAY ARRAY['service_orders', 'tasks', 'attachments', 'service_order_tags',
                                  'technician_locations', 'technician_presence'] LOOP
    IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = v_tabela) THEN
      RAISE EXCEPTION 'Pós-instalação: % fora do Realtime', v_tabela;
    END IF;
  END LOOP;

  -- Visitante sem login (anon) não tem permissão em tabela nenhuma (mesma conferência do manual de restauração)
  SELECT string_agg(DISTINCT table_name, ', ') INTO v_tabela
    FROM information_schema.role_table_grants
   WHERE table_schema = 'public' AND grantee = 'anon';
  IF v_tabela IS NOT NULL THEN
    RAISE EXCEPTION 'Pós-instalação: anon tem permissão em: %', v_tabela;
  END IF;

  -- Toda tabela com RLS ligado
  SELECT string_agg(c.relname, ', ') INTO v_tabela
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
   WHERE n.nspname = 'public' AND c.relkind = 'r' AND NOT c.relrowsecurity;
  IF v_tabela IS NOT NULL THEN
    RAISE EXCEPTION 'Pós-instalação: tabela(s) sem RLS: %', v_tabela;
  END IF;

  SELECT count(*) INTO v_n FROM public.service_types;
  RAISE NOTICE 'Pós-instalação conferida: % tipos de serviço, % cargos, % formulários. TUDO CERTO.',
    v_n, (SELECT count(*) FROM public.cargos), (SELECT count(*) FROM public.form_templates);
END
$confere$;
