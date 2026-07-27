import { create } from 'zustand'
import { TEAMS as STATIC_TEAMS } from '@/data/teams'
import type {
  CardLayout,
  LandingSettings,
  LogoLayout,
  Player,
  Role,
  Team,
  TeamBackgroundStyle,
} from '@/data/types'
import { DEFAULT_LANDING_SETTINGS, DEFAULT_LOGO_LAYOUT } from '@/data/types'
import { withDefaultLayouts } from '@/lib/layout'
import { safeAssetName, supabase } from '@/lib/supabase'

type DbPlayer = {
  id: string
  team_id: string
  sort_order: number
  ign: string
  real_name: string
  role: string
  jersey_number: number
  country: string
  country_code: string
  signature_heroes: string[]
  image_url: string | null
  is_legend: boolean
  quality: Player['quality']
  layout: CardLayout | null
}

type DbTeam = {
  id: string
  slug: string
  name: string
  short_name: string
  region: string
  primary_color: string
  secondary_color: string
  accent_color: string
  logo_url: string | null
  background_url: string | null
  background_style: TeamBackgroundStyle
  logo_layout: LogoLayout | null
  sort_order: number
  published: boolean
  players?: DbPlayer[]
}

type DbSettings = {
  id: string
  landing_style: LandingSettings['style']
  landing_color_field: string
  landing_color_panel: string
  landing_color_accent: string
  landing_image_url: string | null
  landing_overlay: number | string
}

type Result<T = void> = { ok: true; value?: T } | { ok: false; error: string }

type NewTeam = Pick<Team, 'slug' | 'name' | 'shortName' | 'region' | 'colors'>

type ContentStore = {
  teams: Team[]
  settings: LandingSettings
  hydrated: boolean
  loading: boolean
  error: string | null
  hydrate: () => Promise<void>
  refresh: () => Promise<void>
  saveTeam: (team: Team) => Promise<Result<Team>>
  addTeam: (team: NewTeam) => Promise<Result<Team>>
  savePlayer: (team: Team, player: Player) => Promise<Result>
  addPlayer: (team: Team, player: Player) => Promise<Result>
  removePlayer: (team: Team, playerId: string) => Promise<Result>
  saveSettings: (settings: LandingSettings) => Promise<Result>
  saveLayouts: (
    team: Team,
    layouts: Record<string, CardLayout>,
    logoLayout?: LogoLayout,
  ) => Promise<Result>
  uploadAsset: (
    bucket: 'player-images' | 'team-logos' | 'team-backgrounds',
    owner: string,
    file: File,
  ) => Promise<Result<string>>
}

function staticTeams(): Team[] {
  return STATIC_TEAMS.map((team) => ({
    ...team,
    backgroundStyle: 'shards' as const,
    logoLayout: DEFAULT_LOGO_LAYOUT,
    published: true,
    players: withDefaultLayouts(team.players, team.slug),
  }))
}

function mapSettings(row: DbSettings | null): LandingSettings {
  if (!row) return DEFAULT_LANDING_SETTINGS
  const overlay = Number(row.landing_overlay)
  return {
    style: row.landing_style ?? DEFAULT_LANDING_SETTINGS.style,
    colorField: row.landing_color_field ?? DEFAULT_LANDING_SETTINGS.colorField,
    colorPanel: row.landing_color_panel ?? DEFAULT_LANDING_SETTINGS.colorPanel,
    colorAccent: row.landing_color_accent ?? DEFAULT_LANDING_SETTINGS.colorAccent,
    imageUrl: row.landing_image_url ?? undefined,
    overlay: Number.isFinite(overlay) ? Math.min(1, Math.max(0, overlay)) : 0,
  }
}

function mapPlayer(row: DbPlayer): Player {
  return {
    id: row.id,
    ign: row.ign,
    realName: row.real_name,
    role: row.role as Role,
    jerseyNumber: row.jersey_number,
    country: row.country,
    countryCode: row.country_code,
    signatureHeroes: row.signature_heroes ?? [],
    image: row.image_url ?? `seed:${row.id}`,
    isLegend: row.is_legend,
    quality: row.quality ?? 'verified',
    layout: row.layout ?? undefined,
  }
}

function mapTeam(row: DbTeam): Team {
  const players = (row.players ?? []).sort((a, b) => a.sort_order - b.sort_order).map(mapPlayer)
  return {
    dbId: row.id,
    slug: row.slug,
    name: row.name,
    shortName: row.short_name,
    region: row.region,
    crest: row.logo_url ?? `seed:${row.slug}`,
    colors: {
      primary: row.primary_color,
      secondary: row.secondary_color,
      accent: row.accent_color,
    },
    backgroundUrl: row.background_url ?? undefined,
    backgroundStyle: row.background_style,
    logoLayout: row.logo_layout ?? DEFAULT_LOGO_LAYOUT,
    published: row.published,
    players: withDefaultLayouts(players, row.slug),
  }
}

function mergeTeams(rows: DbTeam[]): Team[] {
  const fallback = staticTeams()
  const dynamic = rows.map(mapTeam)
  const bySlug = new Map(dynamic.map((team) => [team.slug, team]))
  const merged = fallback.map((team) => bySlug.get(team.slug) ?? team)
  for (const team of dynamic) if (!STATIC_TEAMS.some((item) => item.slug === team.slug)) merged.push(team)
  return merged
}

async function loadRows(): Promise<{ rows: DbTeam[]; error?: string }> {
  if (!supabase) return { rows: [] }
  const { data, error } = await supabase
    .from('teams')
    .select('*, players(*)')
    .order('sort_order')
  return { rows: (data as DbTeam[] | null) ?? [], error: error?.message }
}

/**
 * Settings are optional infrastructure: a project that has not run the
 * landing-settings migration yet simply keeps the shipped palette rather than
 * surfacing an error on the public poster.
 */
async function loadSettings(): Promise<LandingSettings> {
  if (!supabase) return DEFAULT_LANDING_SETTINGS
  const { data } = await supabase.from('site_settings').select('*').eq('id', 'landing').maybeSingle()
  return mapSettings((data as DbSettings | null) ?? null)
}

function teamRow(team: Team, sortOrder: number) {
  return {
    slug: team.slug,
    name: team.name,
    short_name: team.shortName,
    region: team.region,
    primary_color: team.colors.primary,
    secondary_color: team.colors.secondary,
    accent_color: team.colors.accent,
    logo_url: team.crest.startsWith('seed:') ? null : team.crest,
    background_url: team.backgroundUrl ?? null,
    background_style: team.backgroundStyle ?? 'shards',
    logo_layout: team.logoLayout ?? DEFAULT_LOGO_LAYOUT,
    sort_order: sortOrder,
    published: team.published ?? true,
    updated_at: new Date().toISOString(),
  }
}

async function ensureTeam(team: Team, sortOrder: number): Promise<Result<string>> {
  if (!supabase) return { ok: false, error: 'Supabase belum dikonfigurasi.' }
  const { data, error } = await supabase
    .from('teams')
    .upsert(teamRow(team, sortOrder), { onConflict: 'slug' })
    .select('id')
    .single()
  return error ? { ok: false, error: error.message } : { ok: true, value: data.id }
}

function playerRow(teamId: string, player: Player, sortOrder: number) {
  return {
    id: player.id,
    team_id: teamId,
    sort_order: sortOrder,
    ign: player.ign,
    real_name: player.realName,
    role: player.role,
    jersey_number: player.jerseyNumber,
    country: player.country,
    country_code: player.countryCode,
    signature_heroes: player.signatureHeroes,
    image_url: player.image.startsWith('seed:') ? null : player.image,
    is_legend: player.isLegend ?? false,
    quality: player.quality ?? 'verified',
    layout: player.layout ?? null,
    updated_at: new Date().toISOString(),
  }
}

async function syncPlayers(team: Team, teamId: string): Promise<Result> {
  if (!supabase || team.players.length === 0) return { ok: true }
  const rows = team.players.map((player, index) => playerRow(teamId, player, index))
  const { error } = await supabase.from('players').upsert(rows, { onConflict: 'id' })
  return error ? { ok: false, error: error.message } : { ok: true }
}

export const useContentStore = create<ContentStore>((set, get) => {
  const refresh = async () => {
    const [{ rows, error }, settings] = await Promise.all([loadRows(), loadSettings()])
    set({
      teams: mergeTeams(rows),
      settings,
      hydrated: true,
      loading: false,
      error: error ?? null,
    })
  }

  return {
    teams: staticTeams(),
    settings: DEFAULT_LANDING_SETTINGS,
    hydrated: false,
    loading: false,
    error: null,

    hydrate: async () => {
      if (get().hydrated || get().loading) return
      set({ loading: true })
      await refresh()
    },
    refresh,

    saveTeam: async (team) => {
      const sortOrder = get().teams.findIndex((item) => item.slug === team.slug)
      const result = await ensureTeam(team, Math.max(0, sortOrder))
      if (!result.ok) return { ok: false, error: result.error }
      if (!result.value) return { ok: false, error: 'Team id tidak dikembalikan database.' }
      const playerResult = await syncPlayers(team, result.value)
      if (!playerResult.ok) return { ok: false, error: playerResult.error }
      await refresh()
      return { ok: true, value: { ...team, dbId: result.value } }
    },

    addTeam: async (input) => {
      const team: Team = {
        ...input,
        crest: `seed:${input.slug}`,
        backgroundStyle: 'shards',
        published: true,
        players: [],
      }
      const result = await ensureTeam(team, get().teams.length)
      if (!result.ok) return result
      await refresh()
      return { ok: true, value: { ...team, dbId: result.value } }
    },

    savePlayer: async (team, player) => {
      if (!supabase) return { ok: false, error: 'Supabase belum dikonfigurasi.' }
      const teamResult = await ensureTeam(team, Math.max(0, get().teams.findIndex((t) => t.slug === team.slug)))
      if (!teamResult.ok || !teamResult.value) return teamResult as Result
      const synced = await syncPlayers(team, teamResult.value)
      if (!synced.ok) return synced
      const index = Math.max(0, team.players.findIndex((item) => item.id === player.id))
      const { error } = await supabase
        .from('players')
        .upsert(playerRow(teamResult.value, player, index), { onConflict: 'id' })
      if (error) return { ok: false, error: error.message }
      await refresh()
      return { ok: true }
    },

    addPlayer: async (team, player) => {
      if (!supabase) return { ok: false, error: 'Supabase belum dikonfigurasi.' }
      const teamResult = await ensureTeam(team, Math.max(0, get().teams.findIndex((t) => t.slug === team.slug)))
      if (!teamResult.ok || !teamResult.value) return teamResult as Result
      const synced = await syncPlayers(team, teamResult.value)
      if (!synced.ok) return synced
      const { error } = await supabase
        .from('players')
        .insert(playerRow(teamResult.value, player, team.players.length))
      if (error) return { ok: false, error: error.message }
      await refresh()
      return { ok: true }
    },

    removePlayer: async (_team, playerId) => {
      if (!supabase) return { ok: false, error: 'Supabase belum dikonfigurasi.' }
      const { error } = await supabase.from('players').delete().eq('id', playerId)
      if (error) return { ok: false, error: error.message }
      await refresh()
      return { ok: true }
    },

    saveSettings: async (settings) => {
      if (!supabase) return { ok: false, error: 'Supabase belum dikonfigurasi.' }
      const { error } = await supabase.from('site_settings').upsert(
        {
          id: 'landing',
          landing_style: settings.style,
          landing_color_field: settings.colorField,
          landing_color_panel: settings.colorPanel,
          landing_color_accent: settings.colorAccent,
          landing_image_url: settings.imageUrl ?? null,
          landing_overlay: settings.overlay,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' },
      )
      if (error) return { ok: false, error: error.message }
      set({ settings })
      return { ok: true }
    },

    saveLayouts: async (team, layouts, logoLayout) => {
      if (!supabase) return { ok: false, error: 'Supabase belum dikonfigurasi.' }
      // The crest position lives on the team row, so pass it through ensureTeam
      // and it is written by the same action that saves the cards.
      const withLogo = logoLayout ? { ...team, logoLayout } : team
      const teamResult = await ensureTeam(withLogo, Math.max(0, get().teams.findIndex((t) => t.slug === team.slug)))
      if (!teamResult.ok || !teamResult.value) return teamResult as Result
      const rows = team.players.map((player, index) =>
        playerRow(teamResult.value!, { ...player, layout: layouts[player.id] ?? player.layout }, index),
      )
      const { error } = await supabase.from('players').upsert(rows, { onConflict: 'id' })
      if (error) return { ok: false, error: error.message }
      await refresh()
      return { ok: true }
    },

    uploadAsset: async (bucket, owner, file) => {
      if (!supabase) return { ok: false, error: 'Supabase belum dikonfigurasi.' }
      const extension = file.name.split('.').pop()?.toLowerCase() || 'webp'
      const path = `${safeAssetName(owner)}/${Date.now()}-${safeAssetName(file.name.replace(/\.[^.]+$/, ''))}.${extension}`
      const { error } = await supabase.storage.from(bucket).upload(path, file, {
        upsert: true,
        cacheControl: '31536000',
        contentType: file.type,
      })
      if (error) return { ok: false, error: error.message }
      const { data } = supabase.storage.from(bucket).getPublicUrl(path)
      return { ok: true, value: data.publicUrl }
    },
  }
})

export function useTeam(slug: string | undefined): Team | undefined {
  return useContentStore((state) => state.teams.find((team) => team.slug === slug))
}
