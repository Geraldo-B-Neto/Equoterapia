-- =====================================================================
-- EquiTrack — permissões (dez/2026)
--   1. Sessão sempre tem equoterapeuta responsável.
--   2. Equoterapeuta vê e altera só as PRÓPRIAS sessões; o ADMIN vê todas.
--   3. Só o ADMIN cadastra cavalos e praticantes (o equoterapeuta ainda pode
--      atualizar — ex.: o status do cavalo muda para "Em sessão" ao iniciar).
-- Pode rodar mais de uma vez.
-- =====================================================================

-- Equoterapeuta ligado ao usuário logado (null para admin sem ficha).
create or replace function private.meu_equoterapeuta()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
    select u.equoterapeuta_id from public.usuarios u where u.id = (select auth.uid()) and u.ativo
$$;
revoke all on function private.meu_equoterapeuta() from public;
grant execute on function private.meu_equoterapeuta() to authenticated;

-- 1) Sessão sem equoterapeuta não é aceita (vale para sessões novas e alteradas).
alter table public.sessoes drop constraint if exists sessoes_equoterapeuta_obrigatorio;
alter table public.sessoes
    add constraint sessoes_equoterapeuta_obrigatorio check (equoterapeuta_id is not null) not valid;

-- 2) Sessões: admin tudo; equoterapeuta só as dele.
drop policy if exists "ler sessoes" on public.sessoes;
drop policy if exists "criar sessoes" on public.sessoes;
drop policy if exists "editar sessoes" on public.sessoes;

create policy "ler sessoes" on public.sessoes for select to authenticated
    using (
        (select private.papel()) = 'ADMIN'
        or ((select private.papel()) = 'TERAPEUTA' and equoterapeuta_id = (select private.meu_equoterapeuta()))
    );
create policy "criar sessoes" on public.sessoes for insert to authenticated
    with check (
        (select private.papel()) = 'ADMIN'
        or ((select private.papel()) = 'TERAPEUTA' and equoterapeuta_id = (select private.meu_equoterapeuta()))
    );
create policy "editar sessoes" on public.sessoes for update to authenticated
    using (
        (select private.papel()) = 'ADMIN'
        or ((select private.papel()) = 'TERAPEUTA' and equoterapeuta_id = (select private.meu_equoterapeuta()))
    )
    with check (
        (select private.papel()) = 'ADMIN'
        or ((select private.papel()) = 'TERAPEUTA' and equoterapeuta_id = (select private.meu_equoterapeuta()))
    );

-- 3) Cavalos e praticantes: só o admin cadastra.
drop policy if exists "criar praticantes" on public.praticantes;
create policy "criar praticantes" on public.praticantes for insert to authenticated
    with check ((select private.papel()) = 'ADMIN');

drop policy if exists "criar cavalos" on public.cavalos;
create policy "criar cavalos" on public.cavalos for insert to authenticated
    with check ((select private.papel()) = 'ADMIN');

notify pgrst, 'reload schema';
