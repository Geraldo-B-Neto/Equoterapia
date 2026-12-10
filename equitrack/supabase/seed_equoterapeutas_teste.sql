-- =====================================================================
-- EquiTrack — contas de TESTE com login já confirmado.
-- Cole no SQL Editor do Supabase e clique em Run. Pode rodar de novo sem duplicar.
--
--   ADMIN:
--     administrador@equo.com.br / Admin@2026
--   EQUOTERAPEUTAS:
--     ana.teste@equo.com.br     / Equo@2026
--     carlos.teste@equo.com.br  / Equo@2026
--     julia.teste@equo.com.br   / Equo@2026
-- =====================================================================
do $$
declare
    t record;
    eq_id uuid;
    user_id uuid;
begin
    for t in
        select * from (values
            -- email,                       senha,        papel,       nome,                   especialidade,         crefito,     telefone,      nascimento
            ('administrador@equo.com.br',  'Admin@2026', 'ADMIN',     null,                   null,                  null,        null,          null),
            ('ana.teste@equo.com.br',      'Equo@2026',  'TERAPEUTA', 'Ana Paula Souza',      'Fisioterapia',        '100001-F',  '34999990001', '1990-03-15'),
            ('carlos.teste@equo.com.br',   'Equo@2026',  'TERAPEUTA', 'Carlos Henrique Lima', 'Psicologia',          '100002-P',  '34999990002', '1987-08-22'),
            ('julia.teste@equo.com.br',    'Equo@2026',  'TERAPEUTA', 'Júlia Martins',        'Terapia Ocupacional', '100003-TO', '34999990003', '1994-11-05')
        ) as v(email, senha, papel, nome, especialidade, crefito, telefone, nascimento)
    loop
        if exists (select 1 from auth.users where email = t.email) then
            continue;
        end if;

        -- 1) ficha do equoterapeuta (o admin não tem ficha)
        eq_id := null;
        if t.papel = 'TERAPEUTA' then
            insert into public.equoterapeutas (nome, especialidade, crefito, telefone, data_nascimento)
            values (t.nome, t.especialidade, t.crefito, t.telefone, t.nascimento)
            returning id into eq_id;
        end if;

        -- 2) libera o acesso com o papel certo (ADMIN ou TERAPEUTA)
        insert into public.acessos (email, role, equoterapeuta_id)
        values (t.email, t.papel, eq_id)
        on conflict (email) do update set role = excluded.role, equoterapeuta_id = excluded.equoterapeuta_id;

        -- 3) cria o login (e-mail já confirmado). O trigger cria o perfil em public.usuarios.
        user_id := gen_random_uuid();
        insert into auth.users (
            instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
            confirmation_token, recovery_token, email_change, email_change_token_new
        ) values (
            '00000000-0000-0000-0000-000000000000', user_id, 'authenticated', 'authenticated', t.email,
            extensions.crypt(t.senha, extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', '{}', now(), now(),
            '', '', '', ''
        );

        insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
        values (
            gen_random_uuid(), user_id, user_id::text,
            jsonb_build_object('sub', user_id::text, 'email', t.email, 'email_verified', true),
            'email', now(), now(), now()
        );

        -- garante o papel mesmo que o trigger tenha tratado este como "primeiro usuário"
        update public.usuarios set role = t.papel, equoterapeuta_id = eq_id, ativo = true where id = user_id;
    end loop;
end $$;

-- Conferência: 1 ADMIN + 3 TERAPEUTA, todos com ativo = true.
select u.email, u.role, u.ativo, e.nome
  from public.usuarios u
  left join public.equoterapeutas e on e.id = u.equoterapeuta_id
 order by u.role, u.email;
