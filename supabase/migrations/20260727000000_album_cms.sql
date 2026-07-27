-- MLBB Player Album CMS, authentication and fire-vote schema.
-- Run with `supabase db push` or paste once into the Supabase SQL editor.

create extension if not exists pgcrypto;

create type public.app_role as enum ('member', 'admin');

create table public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role public.app_role not null default 'member',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- The requested account is an absolute admin. The JWT email check means the
-- first magic-link sign-in is already privileged even before the trigger row is
-- visible; the profile role makes that privilege inspectable in the CMS.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = 'iqbal.albatmi@gmail.com';
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to authenticated, anon;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, email, role)
  values (
    new.id,
    coalesce(new.email, ''),
    case when lower(coalesce(new.email, '')) = 'iqbal.albatmi@gmail.com'
      then 'admin'::public.app_role
      else 'member'::public.app_role
    end
  )
  on conflict (user_id) do update
    set email = excluded.email,
        role = case
          when lower(excluded.email) = 'iqbal.albatmi@gmail.com' then 'admin'::public.app_role
          else 'member'::public.app_role
        end,
        updated_at = now();
  return new;
end;
$$;

create trigger on_auth_user_created
after insert or update of email on auth.users
for each row execute procedure public.handle_new_user();

-- Backfill users created before this migration. This is what makes an already
-- existing iqbal.albatmi@gmail.com account immediately usable as admin.
insert into public.profiles (user_id, email, role)
select
  id,
  coalesce(email, ''),
  case when lower(coalesce(email, '')) = 'iqbal.albatmi@gmail.com'
    then 'admin'::public.app_role
    else 'member'::public.app_role
  end
from auth.users
on conflict (user_id) do update
set email = excluded.email, role = excluded.role, updated_at = now();

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null,
  short_name text not null,
  region text not null default 'INTERNATIONAL',
  primary_color text not null default '#3B82F6',
  secondary_color text not null default '#0F172A',
  accent_color text not null default '#FFFFFF',
  logo_url text,
  background_url text,
  background_style text not null default 'shards' check (background_style in ('shards', 'ribbons', 'solid', 'image')),
  sort_order integer not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.players (
  id text primary key,
  team_id uuid not null references public.teams(id) on delete cascade,
  sort_order integer not null default 0,
  ign text not null,
  real_name text not null default '',
  role text not null default 'SUB',
  jersey_number integer not null default 0,
  country text not null default '',
  country_code text not null default 'XX',
  signature_heroes text[] not null default '{}',
  image_url text,
  is_legend boolean not null default false,
  quality text not null default 'verified',
  layout jsonb not null default '{"x":42,"y":48,"w":14,"rotation":0,"z":1}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (team_id, sort_order)
);

create table public.fire_votes (
  player_id text primary key,
  total bigint not null default 0 check (total >= 0),
  updated_at timestamptz not null default now()
);

create table public.fire_vote_events (
  id bigint generated always as identity primary key,
  player_id text not null,
  voter_hash text not null,
  vote_day date not null default current_date,
  created_at timestamptz not null default now(),
  unique (player_id, voter_hash, vote_day)
);

create index fire_vote_events_created_idx on public.fire_vote_events (created_at);

-- One accepted vote per player/browser/IP identity per UTC day. The hash is
-- produced by the serverless API with an HMAC secret; raw IPs are never stored.
create or replace function public.cast_fire_vote(p_player_id text, p_voter_hash text)
returns table (accepted boolean, total bigint)
language plpgsql
security definer
set search_path = public
as $$
declare
  inserted_count integer;
begin
  if length(p_player_id) < 2 or length(p_player_id) > 120 or length(p_voter_hash) <> 64 then
    raise exception 'invalid vote payload';
  end if;

  insert into public.fire_vote_events (player_id, voter_hash)
  values (p_player_id, p_voter_hash)
  on conflict (player_id, voter_hash, vote_day) do nothing;
  get diagnostics inserted_count = row_count;

  if inserted_count = 1 then
    insert into public.fire_votes (player_id, total)
    values (p_player_id, 1)
    on conflict (player_id) do update
      set total = public.fire_votes.total + 1, updated_at = now()
    returning public.fire_votes.total into total;
    accepted := true;
  else
    select f.total into total from public.fire_votes f where f.player_id = p_player_id;
    accepted := false;
    total := coalesce(total, 0);
  end if;

  return next;
end;
$$;

revoke all on function public.cast_fire_vote(text, text) from public;
grant execute on function public.cast_fire_vote(text, text) to service_role;

alter table public.profiles enable row level security;
alter table public.teams enable row level security;
alter table public.players enable row level security;
alter table public.fire_votes enable row level security;
alter table public.fire_vote_events enable row level security;

create policy "profile owner reads self" on public.profiles
for select using (auth.uid() = user_id or public.is_admin());

create policy "published teams are public" on public.teams
for select using (published or public.is_admin());
create policy "admin creates teams" on public.teams
for insert with check (public.is_admin());
create policy "admin updates teams" on public.teams
for update using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes teams" on public.teams
for delete using (public.is_admin());

create policy "published-team players are public" on public.players
for select using (
  exists (select 1 from public.teams t where t.id = team_id and (t.published or public.is_admin()))
);
create policy "admin creates players" on public.players
for insert with check (public.is_admin());
create policy "admin updates players" on public.players
for update using (public.is_admin()) with check (public.is_admin());
create policy "admin deletes players" on public.players
for delete using (public.is_admin());

create policy "vote totals are public" on public.fire_votes
for select using (true);

-- Public-read/admin-write object storage.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('player-images', 'player-images', true, 12582912, array['image/png','image/webp']),
  ('team-logos', 'team-logos', true, 8388608, array['image/png','image/webp','image/svg+xml']),
  ('team-backgrounds', 'team-backgrounds', true, 12582912, array['image/png','image/webp','image/jpeg','image/avif'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "public reads album media" on storage.objects
for select using (bucket_id in ('player-images', 'team-logos', 'team-backgrounds'));
create policy "admin uploads album media" on storage.objects
for insert with check (
  bucket_id in ('player-images', 'team-logos', 'team-backgrounds') and public.is_admin()
);
create policy "admin updates album media" on storage.objects
for update using (
  bucket_id in ('player-images', 'team-logos', 'team-backgrounds') and public.is_admin()
) with check (
  bucket_id in ('player-images', 'team-logos', 'team-backgrounds') and public.is_admin()
);
create policy "admin deletes album media" on storage.objects
for delete using (
  bucket_id in ('player-images', 'team-logos', 'team-backgrounds') and public.is_admin()
);
