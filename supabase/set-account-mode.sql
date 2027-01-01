-- Rumo: marca como "Casa" uma conta criada no painel do Supabase. Só para contas anteriores ao cadastro pelo app: quem
-- cria a conta pela tela escolhe no onboarding, e conta sem marcação é pessoal. Troque o e-mail abaixo antes de rodar
-- (nunca grave o e-mail real no repositório) e, depois, saia da conta e entre de novo em cada aparelho.

update auth.users
set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"mode": "house"}'::jsonb
where email = 'casa@exemplo.com';
