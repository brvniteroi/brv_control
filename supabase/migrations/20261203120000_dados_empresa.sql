-- =====================================================================
-- Dados da empresa editáveis na tela (Configurações > Dados da empresa; 2026-12-03, pedido do usuário para a venda do
-- FSM: cada cliente preenche o nome, a logo, o CNPJ, os contatos, o endereço e a chave PIX da própria empresa).
--
-- Uma linha só (id = TRUE). Sem linha, ou com campo vazio, o app usa os dados fixos da instalação
-- (src/config/instalacoes.ts): na BRV a tabela fica vazia e nada muda.
--   * empresa_dados     ler: qualquer usuário ativo; criar/alterar: só admin; ninguém exclui;
--   * empresa_publica() o que aparece antes do login e nas páginas públicas (login, avaliação): nome, logo, contatos,
--                       endereço e coordenadas. SEM a chave PIX. Liberada para anon (como avaliacao_ver).
-- Só ACRESCENTA (não altera tabela, função nem trigger existente). Remover: DROP FUNCTION public.empresa_publica();
-- DROP TABLE public.empresa_dados; DROP FUNCTION public.eh_usuario_ativo();
--
-- Colar no SQL Editor do projeto BRV Control (e, na instalação do cliente, no banco dele também).
-- =====================================================================
BEGIN;

CREATE TABLE IF NOT EXISTS public.empresa_dados (
  id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id),
  nome_fantasia TEXT,
  razao_social TEXT,
  cnpj TEXT,
  inscricao_estadual TEXT,
  inscricao_municipal TEXT,
  email TEXT,
  telefone TEXT,
  whatsapp TEXT,
  site TEXT,
  cep TEXT,
  rua TEXT,
  numero TEXT,
  complemento TEXT,
  bairro TEXT,
  cidade TEXT,
  uf TEXT CHECK (uf IS NULL OR uf ~ '^[A-Z]{2}$'),
  latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180),
  logo_url TEXT CHECK (logo_url IS NULL OR logo_url ~ '^https://'),
  pix_tipo TEXT CHECK (pix_tipo IS NULL OR pix_tipo IN ('cnpj', 'cpf', 'email', 'telefone', 'aleatoria')),
  pix_chave TEXT,
  pix_titular TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_by UUID DEFAULT auth.uid() REFERENCES public.profiles(id) ON DELETE SET NULL,
  CONSTRAINT empresa_dados_coordenadas CHECK ((latitude IS NULL) = (longitude IS NULL)),
  CONSTRAINT empresa_dados_pix CHECK ((pix_chave IS NULL) OR (pix_tipo IS NOT NULL))
);
DROP TRIGGER IF EXISTS set_updated_at ON public.empresa_dados;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON public.empresa_dados
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Qualquer perfil ativo (admin, escritório, técnico, oficina...); mesmo molde de eh_admin()
CREATE OR REPLACE FUNCTION public.eh_usuario_ativo()
RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND active);
$$;
REVOKE ALL ON FUNCTION public.eh_usuario_ativo() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.eh_usuario_ativo() TO authenticated;

ALTER TABLE public.empresa_dados ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.empresa_dados FROM anon;
DROP POLICY IF EXISTS "Usuário ativo lê" ON public.empresa_dados;
CREATE POLICY "Usuário ativo lê" ON public.empresa_dados FOR SELECT TO authenticated
  USING ((SELECT public.eh_usuario_ativo()));
DROP POLICY IF EXISTS "Só admin cria" ON public.empresa_dados;
CREATE POLICY "Só admin cria" ON public.empresa_dados FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.eh_admin()));
DROP POLICY IF EXISTS "Só admin altera" ON public.empresa_dados;
CREATE POLICY "Só admin altera" ON public.empresa_dados FOR UPDATE TO authenticated
  USING ((SELECT public.eh_admin())) WITH CHECK ((SELECT public.eh_admin()));
-- Sem política de DELETE: ninguém exclui pela API

-- O que pode aparecer antes do login e nas páginas públicas (sem a chave PIX e sem quem alterou)
CREATE OR REPLACE FUNCTION public.empresa_publica()
RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT jsonb_build_object(
    'nome_fantasia', d.nome_fantasia,
    'razao_social', d.razao_social,
    'cnpj', d.cnpj,
    'email', d.email,
    'telefone', d.telefone,
    'whatsapp', d.whatsapp,
    'site', d.site,
    'cep', d.cep,
    'rua', d.rua,
    'numero', d.numero,
    'complemento', d.complemento,
    'bairro', d.bairro,
    'cidade', d.cidade,
    'uf', d.uf,
    'latitude', d.latitude,
    'longitude', d.longitude,
    'logo_url', d.logo_url,
    'updated_at', d.updated_at
  )
  FROM public.empresa_dados d
  WHERE d.id;
$$;
REVOKE ALL ON FUNCTION public.empresa_publica() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.empresa_publica() TO anon, authenticated;

COMMIT;
