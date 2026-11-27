-- Banco de dados do ranking geral da Sonata Terapêutica (Supabase / PostgreSQL).
-- Como usar: no painel do Supabase, abra "SQL Editor", cole tudo e clique em "Run".

-- Cada partida terminada vira uma linha.
create table if not exists public.pontuacoes (
  id        bigint generated always as identity primary key,
  jogo      text        not null check (char_length(jogo) between 1 and 40),
  nome      text        not null check (char_length(nome) between 1 and 24),
  campo     text        not null check (campo in ('points', 'attempts', 'level', 'mistakes')),
  valor     integer     not null check (valor between 0 and 100000),
  criado_em timestamptz not null default now()
);

-- Segurança: qualquer pessoa pode ler o ranking e registrar uma pontuação,
-- mas ninguém pelo site pode apagar ou alterar pontuações de outras pessoas.
-- (A terapeuta apaga ou corrige linhas pelo painel do Supabase, em "Table Editor".)
alter table public.pontuacoes enable row level security;

drop policy if exists "todos leem" on public.pontuacoes;
create policy "todos leem" on public.pontuacoes
  for select to anon, authenticated using (true);

drop policy if exists "todos registram" on public.pontuacoes;
create policy "todos registram" on public.pontuacoes
  for insert to anon, authenticated with check (true);

-- Resumo usado pelo site: melhor e pior resultado de cada jogador em cada jogo.
create or replace view public.ranking with (security_invoker = true) as
  select jogo, campo, min(nome) as nome, max(valor) as maior, min(valor) as menor, max(criado_em) as ultimo
  from public.pontuacoes
  group by jogo, campo, lower(nome);

grant select on public.ranking to anon, authenticated;
grant select, insert on public.pontuacoes to anon, authenticated;
