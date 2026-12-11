-- Primeiro administrador de uma instalação nova (banco do cliente).
-- Antes: Authentication > Users > Add user (e-mail, senha forte, "Auto Confirm User").
-- O login novo nasce como técnico inativo; aqui ele vira admin ativo.
-- Trocar {{EMAIL}} e {{NOME}} e colar no SQL Editor do projeto DO CLIENTE.
-- Os próximos usuários o próprio admin cria pela tela (Cadastros > Equipe > Usuários).
DO $admin$
BEGIN
  UPDATE public.profiles
     SET role = 'admin', active = TRUE, full_name = '{{NOME}}'
   WHERE lower(email) = lower('{{EMAIL}}');
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Não achei o login {{EMAIL}}. Criou o usuário em Authentication > Users?';
  END IF;
  RAISE NOTICE 'Administrador {{EMAIL}} liberado.';
END
$admin$;
