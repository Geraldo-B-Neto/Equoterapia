-- =====================================================================
-- EquiTrack — 3 equoterapeutas de TESTE, cada um com login já confirmado.
-- Cole no SQL Editor do Supabase e clique em Run. Pode rodar de novo sem duplicar.
--   ana.teste@equo.com.br    / Equo@2026
--   carlos.teste@equo.com.br / Equo@2026
--   julia.teste@equo.com.br  / Equo@2026
-- =====================================================================
do $$
declare
    t record;
    eq_id uuid;
    user_id uuid;
begin
    for t in
        select * from (values
            ('ana.teste@equo.com.br',    'Ana Paula Souza',   'Fisioterapia',       '100001-F'),
            ('carlos.teste@equo.com.br', 'Carlos Henrique Lima', 'Psicologia',      '100002-P'),
            ('julia.teste@equo.com.br',  'Júlia Martins',     'Terapia Ocupacional', '100003-TO')
        ) as v(email, nome, especialidade, crefito)
    loop
        if exists (select 1 from auth.users where email = t.email) then
            continue;
        end if;

        -- 1) ficha do equoterapeuta
        insert into public.equoterapeutas (nome, especialidade, crefito)
        values (t.nome, t.especialidade, t.crefito)
        returning id into eq_id;

        -- 2) libera o acesso ligado à ficha
        insert into public.acessos (email, role, equoterapeuta_id)
        values (t.email, 'TERAPEUTA', eq_id)
        on conflict (email) do update set role = excluded.role, equoterapeuta_id = excluded.equoterapeuta_id;

        -- 3) cria o login (e-mail já confirmado). O trigger cria o perfil em public.usuarios.
        user_id := gen_random_uuid();
        insert into auth.users (
            instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
            raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
            confirmation_token, recovery_token, email_change, email_change_token_new
        ) values (
            '00000000-0000-0000-0000-000000000000', user_id, 'authenticated', 'authenticated', t.email,
            extensions.crypt('Equo@2026', extensions.gen_salt('bf')), now(),
            '{"provider":"email","providers":["email"]}', '{}', now(), now(),
            '', '', '', ''
        );

        insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
        values (
            gen_random_uuid(), user_id, user_id::text,
            jsonb_build_object('sub', user_id::text, 'email', t.email, 'email_verified', true),
            'email', now(), now(), now()
        );
    end loop;
end $$;

-- Conferência: os 3 devem aparecer com role TERAPEUTA, ativo = true e o nome da ficha.
select u.email, u.role, u.ativo, e.nome
  from public.usuarios u
  left join public.equoterapeutas e on e.id = u.equoterapeuta_id
 order by u.created_at;
