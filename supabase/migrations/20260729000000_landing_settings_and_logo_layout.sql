-- Admin-editable landing backdrop + per-team crest placement.
--
-- Two additions:
--   1. `teams.logo_layout` — where the crest sits on the album stage, authored
--      by an admin in arrange mode. Same normalised percent space the player
--      cards already use, so it survives every viewport.
--   2. `site_settings` — a single row holding the landing poster's palette and
--      backdrop style. Public read (the poster is the front page), admin write.
--
-- Landing background images reuse the existing `team-backgrounds` bucket rather
-- than introducing a fourth bucket with its own policy surface.

alter table public.teams
  add column if not exists logo_layout jsonb not null default '{"x":50,"y":42,"w":19}'::jsonb;

create table if not exists public.site_settings (
  -- Exactly one row. The check keeps it that way without a separate trigger.
  id text primary key default 'landing' check (id = 'landing'),
  landing_style text not null default 'poster'
    check (landing_style in ('poster', 'solid', 'gradient', 'image')),
  landing_color_field text not null default '#C8F031',
  landing_color_panel text not null default '#28CE44',
  landing_color_accent text not null default '#41DE45',
  landing_image_url text,
  -- Darkening pass over the backdrop, 0–1. Keeps white type legible on a photo.
  landing_overlay numeric not null default 0
    check (landing_overlay >= 0 and landing_overlay <= 1),
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id) values ('landing') on conflict (id) do nothing;

alter table public.site_settings enable row level security;

drop policy if exists "site settings are public" on public.site_settings;
drop policy if exists "admin inserts site settings" on public.site_settings;
drop policy if exists "admin updates site settings" on public.site_settings;

create policy "site settings are public" on public.site_settings
for select using (true);
create policy "admin inserts site settings" on public.site_settings
for insert with check (public.is_admin());
create policy "admin updates site settings" on public.site_settings
for update using (public.is_admin()) with check (public.is_admin());
