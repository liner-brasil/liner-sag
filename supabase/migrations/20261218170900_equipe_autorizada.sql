-- Só e-mails da equipe Liner (tabela equipe) acessam os dados, mesmo que alguém crie conta.
-- Para liberar uma pessoa: insert into public.equipe(email,nome) values ('fulano@linerbrasil.com.br','Fulano');
create table if not exists public.equipe (
  email text primary key check (email = lower(email)),
  nome text,
  admin boolean not null default false,
  ativo boolean not null default true,
  criado timestamptz not null default now()
);
alter table public.equipe enable row level security;

create or replace function public.e_da_equipe() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.equipe e
                 where e.ativo and e.email = lower(coalesce(auth.jwt()->>'email','')))
$$;
revoke execute on function public.e_da_equipe() from public, anon;
grant execute on function public.e_da_equipe() to authenticated;

do $$ declare t text; begin
  foreach t in array array['registros','contas','contas_remap','base'] loop
    execute format('drop policy if exists equipe_%1$s on public.%1$s', t);
    execute format('create policy equipe_%1$s on public.%1$s for all to authenticated using ((select public.e_da_equipe())) with check ((select public.e_da_equipe()))', t);
  end loop;
end $$;
drop policy if exists equipe_hist_le on public.registros_historico;
create policy equipe_hist_le on public.registros_historico for select to authenticated using ((select public.e_da_equipe()));
drop policy if exists equipe_le_equipe on public.equipe;
create policy equipe_le_equipe on public.equipe for select to authenticated using ((select public.e_da_equipe()));

insert into public.equipe(email,nome,admin) values ('alberto@linerbrasil.com.br','Alberto',true)
on conflict (email) do nothing;
