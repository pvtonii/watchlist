-- v1.25.0: Must Watch flag + streaming services each user has.
-- Only adds things: no existing row or column is changed or removed.

alter table public.library_items
  add column if not exists must_watch boolean not null default false;

-- 1 linha por usuário. Sem linha = padrão do app (todos os serviços).
create table if not exists public.user_settings (
  user_id            uuid primary key references auth.users (id) on delete cascade,
  streaming_services text[] not null,
  updated_at         timestamptz not null default now()
);

drop trigger if exists user_settings_updated_at on public.user_settings;
create trigger user_settings_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();

alter table public.user_settings enable row level security;

drop policy if exists "own settings" on public.user_settings;
create policy "own settings" on public.user_settings
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant select, insert, update, delete on public.user_settings to authenticated, service_role;
