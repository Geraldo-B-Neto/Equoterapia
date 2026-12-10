-- =====================================================================
-- EquiTrack — RECRIAR A BASE DE USUÁRIOS DO ZERO
--
-- ATENÇÃO: apaga de forma definitiva:
--   * todos os logins (Supabase Auth) e perfis de usuário
--   * todos os acessos liberados
--   * todos os equoterapeutas
--   * todas as sessões (toda sessão pertence a um equoterapeuta)
-- Mantém: praticantes, cavalos e formulários.
--
-- Depois de rodar:
--   1. Authentication > Users > Add user: crie o administrador (marque "Auto Confirm User").
--      Como a base de usuários estará vazia, ESSE primeiro usuário vira ADMIN automaticamente.
--   2. Em cada celular/navegador, toque em "Sair" no app (ou reinstale) para apagar
--      os dados antigos guardados no aparelho.
-- =====================================================================
begin;

delete from public.sessoes;
delete from public.acessos;
delete from public.usuarios;
delete from auth.users;            -- apaga também identidades e sessões de login (cascata)
delete from public.equoterapeutas;

-- Cavalos que ficaram presos em "Em sessão" voltam a ficar disponíveis.
update public.cavalos
   set status = 'DISPONIVEL', modified_at = now()
 where status = 'EM_SESSAO';

commit;

-- Conferência: tudo deve vir 0.
select
    (select count(*) from auth.users)            as logins,
    (select count(*) from public.usuarios)       as usuarios,
    (select count(*) from public.acessos)        as acessos,
    (select count(*) from public.equoterapeutas) as equoterapeutas,
    (select count(*) from public.sessoes)        as sessoes;

-- ---------------------------------------------------------------------
-- OPCIONAL — para zerar TAMBÉM praticantes, cavalos e formulários,
-- apague os dois traços do começo das 3 linhas abaixo e rode de novo:
-- delete from public.praticantes;
-- delete from public.cavalos;
-- delete from public.formularios;
-- ---------------------------------------------------------------------
