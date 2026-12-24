-- v1.26.0: notifications when a movie becomes available to watch at home.
-- Only adds new tables: nothing that exists is changed or removed.

-- Aparelhos que aceitaram receber avisos (1 linha por aparelho).
create table if not exists public.push_subscriptions (
  endpoint   text primary key check (endpoint like 'https://%'),
  user_id    uuid not null references auth.users (id) on delete cascade,
  p256dh     text not null,
  auth       text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subscriptions_user_idx
  on public.push_subscriptions (user_id);

alter table public.push_subscriptions enable row level security;
drop policy if exists "own push subscriptions" on public.push_subscriptions;
create policy "own push subscriptions" on public.push_subscriptions
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
revoke all on public.push_subscriptions from anon;
grant select, insert, update, delete
  on public.push_subscriptions to authenticated, service_role;

-- O que a checagem diária já viu de cada filme, pra avisar uma vez só.
-- Só o servidor (service_role) acessa: RLS ligada, nenhuma policy.
create table if not exists public.movie_alert_state (
  user_id    uuid not null references auth.users (id) on delete cascade,
  tmdb_id    integer not null,
  seen       text[] not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, tmdb_id)
);
alter table public.movie_alert_state enable row level security;
revoke all on public.movie_alert_state from anon, authenticated;
grant select, insert, update, delete on public.movie_alert_state to service_role;

-- Par de chaves dos avisos (criado pelo próprio servidor no primeiro uso) e
-- o dia da última checagem. Também só o servidor acessa.
create table if not exists public.push_config (
  id            integer primary key default 1 check (id = 1),
  public_key    text not null,
  private_key   text not null,
  last_check_on date
);
alter table public.push_config enable row level security;
revoke all on public.push_config from anon, authenticated;
grant select, insert, update, delete on public.push_config to service_role;
