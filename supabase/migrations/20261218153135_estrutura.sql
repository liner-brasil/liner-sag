-- Liner SAG — estrutura inicial do banco (aplicada em 18/12/2026 no projeto liner-sag, São Paulo)
-- Estratégia: as telas atuais gravam "documentos" por coleção (collection/doc).
-- Para manter as telas iguais, cada coleção vira uma linha numa tabela única,
-- com o conteúdo em JSON. Depois, o cadastro único vira tabela própria.

create table if not exists public.registros (
  colecao     text        not null,   -- ex.: lanc, agenda, extrato, notas, compras
  id          text        not null,
  dados       jsonb       not null,
  atualizado  timestamptz not null default now(),
  atualizado_por uuid     default auth.uid(),
  primary key (colecao, id)
);
create index if not exists registros_colecao_idx on public.registros (colecao);

-- Histórico de tudo que muda (nada se perde, mesmo apagando)
create table if not exists public.registros_historico (
  hid        bigserial primary key,
  colecao    text not null,
  id         text not null,
  dados_antes jsonb,
  dados_depois jsonb,
  operacao   text not null,
  quando     timestamptz not null default now(),
  quem       uuid default auth.uid()
);
create or replace function public.fn_historico() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.registros_historico(colecao,id,dados_antes,dados_depois,operacao)
  values (coalesce(new.colecao,old.colecao), coalesce(new.id,old.id),
          case when tg_op<>'INSERT' then old.dados end,
          case when tg_op<>'DELETE' then new.dados end, tg_op);
  return coalesce(new,old);
end $$;
revoke execute on function public.fn_historico() from public, anon, authenticated;
drop trigger if exists trg_historico on public.registros;
create trigger trg_historico after insert or update or delete on public.registros
  for each row execute function public.fn_historico();

-- Carimbo de quem e quando alterou
create or replace function public.fn_carimbo() returns trigger
language plpgsql set search_path = '' as $$
begin new.atualizado := now(); new.atualizado_por := auth.uid(); return new; end $$;
drop trigger if exists trg_carimbo on public.registros;
create trigger trg_carimbo before update on public.registros
  for each row execute function public.fn_carimbo();

-- Cadastro único de contas e fornecedores (Financeiro + Compras)
create table if not exists public.contas (
  codigo     text primary key,           -- ex.: 4.1.03.000014
  nivel      int,
  descricao  text not null,
  cnpj       text,
  grupo      text,
  ativo      boolean not null default true,
  obs        text,
  atualizado timestamptz not null default now()
);
create table if not exists public.contas_remap (  -- códigos antigos -> código oficial
  codigo_antigo text primary key,
  codigo_novo   text not null references public.contas(codigo),
  aprovado_por_alberto boolean not null default false
);
create index if not exists contas_remap_novo_idx on public.contas_remap (codigo_novo);

-- Dados de base (data.json / fiscal.json / cadastro.json) guardados inteiros
create table if not exists public.base (
  nome text primary key, dados jsonb not null, atualizado timestamptz default now()
);

-- Segurança: só usuários logados (equipe Liner) leem e gravam
alter table public.registros enable row level security;
alter table public.registros_historico enable row level security;
alter table public.contas enable row level security;
alter table public.contas_remap enable row level security;
alter table public.base enable row level security;
do $$ declare t text; begin
  foreach t in array array['registros','contas','contas_remap','base'] loop
    execute format('drop policy if exists equipe_%1$s on public.%1$s', t);
    execute format('create policy equipe_%1$s on public.%1$s for all to authenticated using (true) with check (true)', t);
  end loop;
end $$;
drop policy if exists equipe_hist_le on public.registros_historico;
create policy equipe_hist_le on public.registros_historico for select to authenticated using (true);

-- Atualização ao vivo nas telas
alter publication supabase_realtime add table public.registros;
