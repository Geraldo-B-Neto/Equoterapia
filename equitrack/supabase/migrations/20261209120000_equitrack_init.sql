-- =====================================================================
-- EquiTrack — esquema do Supabase
-- O app (navegador/APK) fala direto com o Supabase: Auth + tabelas via Data API.
-- Mesmo modelo do backend/prisma/schema.prisma, com colunas em snake_case.
--
-- Regras de sincronização (offline-first):
--   * id UUID gerado no aparelho
--   * modified_at = horário da edição no aparelho → "último a editar vence"
--   * updated_at  = horário do servidor (trigger) → usado no pull incremental
--   * deleted_at  = exclusão lógica (a exclusão também sincroniza)
--
-- Acesso:
--   * O PRIMEIRO usuário criado no Supabase Auth vira ADMIN.
--   * Os demais só têm acesso se o admin liberou o e-mail (tabela acessos).
-- =====================================================================

create schema if not exists private;

-- ---------------------------------------------------------------------
-- Tabelas de dados
-- ---------------------------------------------------------------------
create table public.equoterapeutas (
    id              uuid primary key default gen_random_uuid(),
    nome            text not null,
    especialidade   text not null,
    crefito         text not null,
    data_nascimento text,
    telefone        text,
    foto_url        text,
    ativo           boolean not null default true,
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now(),
    modified_at     timestamptz not null default now(),
    deleted_at      timestamptz
);

create table public.praticantes (
    id                   uuid primary key default gen_random_uuid(),
    nome                 text not null,
    data_nascimento      text not null,
    condicao             text,
    observacoes          text,
    alertas              jsonb not null default '[]',
    nome_responsavel     text,
    telefone_responsavel text,
    foto_url             text,
    ativo                boolean not null default true,
    created_at           timestamptz not null default now(),
    updated_at           timestamptz not null default now(),
    modified_at          timestamptz not null default now(),
    deleted_at           timestamptz
);

create table public.cavalos (
    id              uuid primary key default gen_random_uuid(),
    nome            text not null,
    raca            text not null,
    data_nascimento text,
    status          text not null default 'DISPONIVEL'
                    check (status in ('DISPONIVEL', 'EM_SESSAO', 'DESCANSO', 'INDISPONIVEL')),
    recomendacoes   jsonb not null default '[]',
    foto_url        text,
    ativo           boolean not null default true,
    created_at      timestamptz not null default now(),
    updated_at      timestamptz not null default now(),
    modified_at     timestamptz not null default now(),
    deleted_at      timestamptz
);

create table public.formularios (
    id          uuid primary key default gen_random_uuid(),
    titulo      text not null,
    versao      integer not null default 1,
    categoria   text not null default 'Fisioterapia',
    descricao   text,
    ativo       boolean not null default true,
    perguntas   jsonb not null default '[]',
    created_at  timestamptz not null default now(),
    updated_at  timestamptz not null default now(),
    modified_at timestamptz not null default now(),
    deleted_at  timestamptz
);

create table public.sessoes (
    id                  uuid primary key default gen_random_uuid(),
    praticante_id       uuid not null references public.praticantes (id),
    cavalo_id           uuid not null references public.cavalos (id),
    formulario_id       uuid not null references public.formularios (id),
    equoterapeuta_id    uuid references public.equoterapeutas (id),
    status              text not null default 'EM_ANDAMENTO'
                        check (status in ('EM_ANDAMENTO', 'PENDENTE', 'CONCLUIDA', 'CANCELADA')),
    inicio              timestamptz not null,
    fim                 timestamptz,
    formulario_snapshot jsonb not null default '{}',
    respostas           jsonb not null default '{}',
    observacoes         text,
    created_at          timestamptz not null default now(),
    updated_at          timestamptz not null default now(),
    modified_at         timestamptz not null default now(),
    deleted_at          timestamptz
);

create index equoterapeutas_updated_at_idx on public.equoterapeutas (updated_at);
create index praticantes_updated_at_idx on public.praticantes (updated_at);
create index cavalos_updated_at_idx on public.cavalos (updated_at);
create index formularios_updated_at_idx on public.formularios (updated_at);
create index sessoes_updated_at_idx on public.sessoes (updated_at);
create index sessoes_praticante_id_idx on public.sessoes (praticante_id);
create index sessoes_cavalo_id_idx on public.sessoes (cavalo_id);
create index sessoes_formulario_id_idx on public.sessoes (formulario_id);
create index sessoes_equoterapeuta_id_idx on public.sessoes (equoterapeuta_id);

-- ---------------------------------------------------------------------
-- Usuários (perfil do auth.users) e acessos liberados pelo admin
-- ---------------------------------------------------------------------
create table public.usuarios (
    id               uuid primary key references auth.users (id) on delete cascade,
    email            text not null unique,
    role             text not null default 'TERAPEUTA' check (role in ('ADMIN', 'TERAPEUTA')),
    equoterapeuta_id uuid unique references public.equoterapeutas (id),
    ativo            boolean not null default false,
    created_at       timestamptz not null default now()
);

create table public.acessos (
    email            text primary key check (email = lower(email)),
    role             text not null default 'TERAPEUTA' check (role in ('ADMIN', 'TERAPEUTA')),
    equoterapeuta_id uuid references public.equoterapeutas (id),
    created_at       timestamptz not null default now()
);
create index acessos_equoterapeuta_id_idx on public.acessos (equoterapeuta_id);

-- ---------------------------------------------------------------------
-- Funções auxiliares (schema private: não exposto na Data API)
-- ---------------------------------------------------------------------

-- Papel do usuário logado ('ADMIN' | 'TERAPEUTA') ou null se não tiver acesso.
create or replace function private.papel()
returns text
language sql
stable
security definer
set search_path = ''
as $$
    select u.role from public.usuarios u where u.id = (select auth.uid()) and u.ativo
$$;

-- Ao criar um usuário no Auth: o primeiro vira ADMIN; os demais seguem a tabela acessos.
create or replace function private.on_auth_user_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
    a public.acessos;
    primeiro boolean;
begin
    perform pg_advisory_xact_lock(hashtext('equitrack_primeiro_usuario'));
    select not exists (select 1 from public.usuarios) into primeiro;
    select * into a from public.acessos where email = lower(new.email);

    insert into public.usuarios (id, email, role, equoterapeuta_id, ativo)
    values (
        new.id,
        lower(new.email),
        case when primeiro then 'ADMIN' else coalesce(a.role, 'TERAPEUTA') end,
        a.equoterapeuta_id,
        primeiro or a.email is not null
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

create trigger on_auth_user_created
    after insert on auth.users
    for each row execute function private.on_auth_user_created();

-- Usuários criados no Auth ANTES desta migration: o mais antigo vira ADMIN, os demais ficam sem acesso.
insert into public.usuarios (id, email, role, ativo)
select u.id, lower(u.email),
       case when row_number() over (order by u.created_at) = 1 then 'ADMIN' else 'TERAPEUTA' end,
       row_number() over (order by u.created_at) = 1
  from auth.users u
 where not exists (select 1 from public.usuarios)
on conflict (id) do nothing;

-- Acesso liberado depois de a pessoa já ter conta: ativa o perfil existente.
create or replace function private.on_acesso_saved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    update public.usuarios
       set role = new.role, equoterapeuta_id = new.equoterapeuta_id, ativo = true
     where email = new.email;
    return new;
end;
$$;

create trigger on_acesso_saved
    after insert or update on public.acessos
    for each row execute function private.on_acesso_saved();

-- Sincronização: carimba updated_at e aplica "último a editar vence".
create or replace function private.sync_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
    if tg_op = 'UPDATE' then
        -- Versão do servidor é mais nova: ignora a gravação e devolve o registro do servidor.
        if new.modified_at < old.modified_at then
            return old;
        end if;
        new.created_at := old.created_at;
    end if;
    new.updated_at := clock_timestamp();
    return new;
end;
$$;

create trigger sync_guard before insert or update on public.equoterapeutas for each row execute function private.sync_guard();
create trigger sync_guard before insert or update on public.praticantes    for each row execute function private.sync_guard();
create trigger sync_guard before insert or update on public.cavalos        for each row execute function private.sync_guard();
create trigger sync_guard before insert or update on public.formularios    for each row execute function private.sync_guard();
create trigger sync_guard before insert or update on public.sessoes        for each row execute function private.sync_guard();

-- Sessão criada sem equoterapeuta: assume o equoterapeuta do usuário logado.
create or replace function private.sessao_default_equoterapeuta()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    if new.equoterapeuta_id is null then
        select u.equoterapeuta_id into new.equoterapeuta_id from public.usuarios u where u.id = (select auth.uid());
    end if;
    return new;
end;
$$;

create trigger sessao_default_equoterapeuta
    before insert on public.sessoes
    for each row execute function private.sessao_default_equoterapeuta();

revoke all on function private.papel() from public;
revoke all on function private.on_auth_user_created() from public;
revoke all on function private.on_acesso_saved() from public;
revoke all on function private.sessao_default_equoterapeuta() from public;
grant usage on schema private to authenticated;
grant execute on function private.papel() to authenticated;

-- ---------------------------------------------------------------------
-- Permissões e RLS
--   Leitura: qualquer usuário com acesso ativo.
--   Escrita: equoterapeutas e formulários só ADMIN; praticantes, cavalos e sessões ADMIN ou TERAPEUTA.
--   Não há DELETE: exclusão é lógica (deleted_at).
-- ---------------------------------------------------------------------
revoke all on public.equoterapeutas, public.praticantes, public.cavalos, public.formularios,
              public.sessoes, public.usuarios, public.acessos from anon;
grant select, insert, update on public.equoterapeutas, public.praticantes, public.cavalos,
                                public.formularios, public.sessoes to authenticated;
grant select on public.usuarios to authenticated;
grant select, insert, update, delete on public.acessos to authenticated;

alter table public.equoterapeutas enable row level security;
alter table public.praticantes    enable row level security;
alter table public.cavalos        enable row level security;
alter table public.formularios    enable row level security;
alter table public.sessoes        enable row level security;
alter table public.usuarios       enable row level security;
alter table public.acessos        enable row level security;

-- equoterapeutas (escrita: ADMIN)
create policy "ler equoterapeutas" on public.equoterapeutas for select to authenticated
    using ((select private.papel()) is not null);
create policy "criar equoterapeutas" on public.equoterapeutas for insert to authenticated
    with check ((select private.papel()) = 'ADMIN');
create policy "editar equoterapeutas" on public.equoterapeutas for update to authenticated
    using ((select private.papel()) = 'ADMIN') with check ((select private.papel()) = 'ADMIN');

-- formularios (escrita: ADMIN)
create policy "ler formularios" on public.formularios for select to authenticated
    using ((select private.papel()) is not null);
create policy "criar formularios" on public.formularios for insert to authenticated
    with check ((select private.papel()) = 'ADMIN');
create policy "editar formularios" on public.formularios for update to authenticated
    using ((select private.papel()) = 'ADMIN') with check ((select private.papel()) = 'ADMIN');

-- praticantes (escrita: ADMIN ou TERAPEUTA)
create policy "ler praticantes" on public.praticantes for select to authenticated
    using ((select private.papel()) is not null);
create policy "criar praticantes" on public.praticantes for insert to authenticated
    with check ((select private.papel()) is not null);
create policy "editar praticantes" on public.praticantes for update to authenticated
    using ((select private.papel()) is not null) with check ((select private.papel()) is not null);

-- cavalos (escrita: ADMIN ou TERAPEUTA)
create policy "ler cavalos" on public.cavalos for select to authenticated
    using ((select private.papel()) is not null);
create policy "criar cavalos" on public.cavalos for insert to authenticated
    with check ((select private.papel()) is not null);
create policy "editar cavalos" on public.cavalos for update to authenticated
    using ((select private.papel()) is not null) with check ((select private.papel()) is not null);

-- sessoes (escrita: ADMIN ou TERAPEUTA)
create policy "ler sessoes" on public.sessoes for select to authenticated
    using ((select private.papel()) is not null);
create policy "criar sessoes" on public.sessoes for insert to authenticated
    with check ((select private.papel()) is not null);
create policy "editar sessoes" on public.sessoes for update to authenticated
    using ((select private.papel()) is not null) with check ((select private.papel()) is not null);

-- usuarios: cada um vê o próprio perfil; o admin vê todos.
create policy "ler usuarios" on public.usuarios for select to authenticated
    using (id = (select auth.uid()) or (select private.papel()) = 'ADMIN');

-- acessos: só o admin gerencia.
create policy "admin gerencia acessos" on public.acessos for all to authenticated
    using ((select private.papel()) = 'ADMIN') with check ((select private.papel()) = 'ADMIN');
