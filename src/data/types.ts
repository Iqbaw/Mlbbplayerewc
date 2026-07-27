export const ROLES = [
  'EXP',
  'JUNGLE',
  'MID',
  'GOLD',
  'ROAM',
  'SUB',
  'COACH',
  'ANALYST',
  'MANAGER',
] as const

export type Role = (typeof ROLES)[number]

/**
 * How confident we are in a roster entry. Surfaced in the UI so nobody mistakes
 * a placeholder for a real, sourced player.
 *
 *  - `verified`    cross-checked against a live source at the date in `dataAsOf`
 *  - `partial`     the person is real but some fields (number, heroes) are inferred
 *  - `placeholder` slot not yet announced — name is literally "TBD PLAYER NN"
 */
export type DataQuality = 'verified' | 'partial' | 'placeholder'

export type PlayerStats = {
  /** Free-form headline stat, e.g. "4.62" */
  kda?: string
  /** Series MVP awards across the listed period. */
  mvp?: number
  /** One-line career highlight. */
  achievement?: string
}

export type CardLayout = {
  /** Normalised design-canvas coordinates (percent), authored by an admin. */
  x: number
  y: number
  w: number
  rotation: number
  z: number
}

export type Player = {
  id: string
  ign: string
  realName: string
  role: Role
  jerseyNumber: number
  country: string
  /** ISO 3166-1 alpha-2, uppercase. Drives the flag glyph. */
  countryCode: string
  signatureHeroes: string[]
  /**
   * Either a path/URL to a real image (`/players/foo.webp`, `https://…`) or a
   * procedural seed for the built-in original vector portrait generator.
   * Anything that is not a path/URL is treated as a seed. See README.
   */
  image: string
  isLegend?: boolean
  stats?: PlayerStats
  quality?: DataQuality
  layout?: CardLayout
}

export type TeamColors = {
  primary: string
  secondary: string
  accent: string
}

export type TeamBackgroundStyle = 'shards' | 'ribbons' | 'solid' | 'image'

/**
 * Where a team's crest sits on the album stage, in the same normalised percent
 * space the player cards use: `x`/`y` are the centre of the mark, `w` its width
 * as a share of the stage. Percentages so an authored placement holds from a
 * phone to an ultrawide.
 */
export type LogoLayout = {
  x: number
  y: number
  w: number
}

/** Matches the crest position the stage used before it became editable. */
export const DEFAULT_LOGO_LAYOUT: LogoLayout = { x: 50, y: 42, w: 19 }

export function clampLogoLayout(layout: LogoLayout): LogoLayout {
  const clamp = (value: number, min: number, max: number) =>
    Math.min(max, Math.max(min, Number.isFinite(value) ? value : min))
  return {
    x: Math.round(clamp(layout.x, 2, 98) * 10) / 10,
    y: Math.round(clamp(layout.y, 2, 98) * 10) / 10,
    w: Math.round(clamp(layout.w, 4, 60) * 10) / 10,
  }
}

/**
 * How the landing poster's backdrop is drawn.
 *
 *  - `poster`   the authored composition: lime field, green panel, bright shard
 *  - `solid`    one flat colour
 *  - `gradient` field colour into panel colour
 *  - `image`    an uploaded photo, cover-fitted
 */
export type LandingBackgroundStyle = 'poster' | 'solid' | 'gradient' | 'image'

export type LandingSettings = {
  style: LandingBackgroundStyle
  /** The base field colour. */
  colorField: string
  /** The curved panel / gradient end colour. */
  colorPanel: string
  /** The bright shard highlight. */
  colorAccent: string
  imageUrl?: string
  /** 0–1 darkening pass, so white type stays legible over a photo. */
  overlay: number
}

/** The palette the poster shipped with — used until an admin changes it. */
export const DEFAULT_LANDING_SETTINGS: LandingSettings = {
  style: 'poster',
  colorField: '#C8F031',
  colorPanel: '#28CE44',
  colorAccent: '#41DE45',
  overlay: 0,
}

export type Team = {
  /** Supabase row id. Static fallback teams intentionally omit it. */
  dbId?: string
  slug: string
  name: string
  shortName: string
  region: string
  /** Path/URL to a crest image, or a procedural seed for the vector crest. */
  crest: string
  colors: TeamColors
  backgroundUrl?: string
  backgroundStyle?: TeamBackgroundStyle
  /** Admin-authored crest placement on the album stage. */
  logoLayout?: LogoLayout
  published?: boolean
  /** Dynamic teams may contain any number of players. */
  players: Player[]
}

export type RosterFile = {
  /** Bump when the shape of this file changes. */
  schemaVersion: number
  event: {
    name: string
    shortName: string
    /** Year badge printed under the landing title. */
    edition: string
    city: string
    country: string
    countryCode: string
    startDate: string
    endDate: string
    /** Pre-formatted for the vertical rail, e.g. "JUL 08 · AUG 24". */
    dateRangeLabel: string
    /** Size of the real tournament — the album is a subset of it. */
    teamsAtEvent: number
    playersAtEvent: number
    /** Where a maintainer should look to refresh this data. */
    sources: string[]
    /** ISO date the roster data was last checked. */
    dataAsOf: string
    /** Honest, user-facing note about what is and is not confirmed. */
    dataNotice: string
  }
  teams: Team[]
}

export const CARDS_PER_TEAM = 11

/**
 * Slot order is fixed and meaningful — index 0 is always EXP, index 10 is
 * always the legend card. The scatter layout and the localStorage `revealed`
 * arrays both key off these indices, so never reorder them; append-only.
 */
export const SLOT_ORDER: readonly Role[] = [
  'EXP',
  'JUNGLE',
  'MID',
  'GOLD',
  'ROAM',
  'SUB',
  'SUB',
  'SUB',
  'COACH',
  'ANALYST',
  'EXP', // legend card — role is re-read from the player entry
]

export const LEGEND_SLOT_INDEX = 10

export const ROLE_LABEL: Record<Role, string> = {
  EXP: 'EXP LANE',
  JUNGLE: 'JUNGLER',
  MID: 'MID LANE',
  GOLD: 'GOLD LANE',
  ROAM: 'ROAMER',
  SUB: 'SUBSTITUTE',
  COACH: 'HEAD COACH',
  ANALYST: 'ANALYST',
  MANAGER: 'TEAM MANAGER',
}

/** Short chip text — must stay tiny to fit the card corner. */
export const ROLE_CHIP: Record<Role, string> = {
  EXP: 'EXP',
  JUNGLE: 'JUNGLE',
  MID: 'MID',
  GOLD: 'GOLD',
  ROAM: 'ROAM',
  SUB: 'SUB',
  COACH: 'COACH',
  ANALYST: 'DATA',
  MANAGER: 'MGR',
}

/**
 * Caption printed under each slot on the album stage.
 *
 * Slot 7 is "STAFF" rather than a third substitute: MLBB squads at this level
 * carry one or two subs plus assistant staff, so a rigid "SUB 3" would have
 * forced a placeholder onto every team. The role chip on the card always shows
 * the person's actual role.
 */
export const SLOT_CAPTION: readonly string[] = [
  'EXP LANE',
  'JUNGLER',
  'MID LANE',
  'GOLD LANE',
  'ROAMER',
  'SUB 1',
  'SUB 2',
  'STAFF',
  'HEAD COACH',
  'ANALYST',
  'LEGEND CARD',
]
