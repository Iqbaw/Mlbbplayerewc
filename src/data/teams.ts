import rosterJson from './roster.json'
import seedCountsJson from './seedCounts.json'
import {
  CARDS_PER_TEAM,
  LEGEND_SLOT_INDEX,
  ROLES,
  type Player,
  type Role,
  type RosterFile,
  type Team,
} from './types'

/**
 * `roster.json` is the single file a maintainer edits. It is intentionally
 * plain JSON (no TS) so it can be regenerated or hand-patched without touching
 * application code. Everything below turns it into typed, validated data and
 * shouts loudly in dev if the file drifts out of shape.
 */
const roster = rosterJson as unknown as RosterFile

function assertShape(file: RosterFile): void {
  if (!import.meta.env.DEV) return

  const problems: string[] = []
  const slugs = new Set<string>()

  for (const team of file.teams) {
    if (slugs.has(team.slug)) problems.push(`duplicate team slug "${team.slug}"`)
    slugs.add(team.slug)

    if (team.players.length !== CARDS_PER_TEAM) {
      problems.push(
        `team "${team.slug}" has ${team.players.length} players, expected ${CARDS_PER_TEAM}`,
      )
    }

    const ids = new Set<string>()
    team.players.forEach((p, i) => {
      if (ids.has(p.id)) problems.push(`duplicate player id "${p.id}" in "${team.slug}"`)
      ids.add(p.id)
      if (!ROLES.includes(p.role)) {
        problems.push(`player "${p.id}" has unknown role "${p.role}"`)
      }
      if (i === LEGEND_SLOT_INDEX && !p.isLegend) {
        problems.push(`slot ${LEGEND_SLOT_INDEX} of "${team.slug}" must set isLegend: true`)
      }
    })
  }

  if (problems.length) {
    console.error(
      `[roster.json] ${problems.length} problem(s) found:\n  · ${problems.join('\n  · ')}`,
    )
  }
}

assertShape(roster)

export const EVENT = roster.event
export const TEAMS: Team[] = roster.teams
export const TOTAL_CARDS = TEAMS.length * CARDS_PER_TEAM

export const TEAM_SLUGS: string[] = TEAMS.map((t) => t.slug)

const bySlug = new Map(TEAMS.map((t) => [t.slug, t]))

export function getTeam(slug: string | undefined): Team | undefined {
  return slug ? bySlug.get(slug) : undefined
}

export function getTeamIndex(slug: string): number {
  return TEAMS.findIndex((t) => t.slug === slug)
}

/** Wraps around at both ends so the arrows never dead-end. */
export function neighbourSlug(slug: string, direction: 1 | -1): string {
  const i = getTeamIndex(slug)
  if (i === -1) return TEAMS[0].slug
  return TEAMS[(i + direction + TEAMS.length) % TEAMS.length].slug
}

/**
 * Seeded "collected by N other fans" numbers. Shipping them as data (rather
 * than random per session) keeps the figure stable across reloads, which is
 * what makes it read as a real counter rather than noise.
 */
const seedCounts = seedCountsJson as Record<string, number>

export function seedCountFor(teamSlug: string, index: number): number {
  return seedCounts[`${teamSlug}_${index}`] ?? 0
}

/** A handful of marquee players used for the randomised landing-page render. */
export function heroCandidates(): Array<{ player: Player; team: Team }> {
  const picks: Array<{ player: Player; team: Team }> = []
  for (const team of TEAMS) {
    // Prefer the legend card, else the jungler — both are "face of the team" slots.
    const legend = team.players[LEGEND_SLOT_INDEX]
    const jungler = team.players.find((p) => p.role === 'JUNGLE')
    const player = legend ?? jungler
    if (player) picks.push({ player, team })
  }
  return picks
}

/** Human label for a role, tolerant of unknown values coming from JSON. */
export function isPlayableRole(role: string): role is Role {
  return (ROLES as readonly string[]).includes(role)
}

/**
 * `#RRGGBB` → `"R G B"` channel triplet for CSS custom properties, so Tailwind
 * alpha modifiers (`bg-team-primary/40`) keep working on runtime themes.
 */
export function hexToChannels(hex: string): string {
  const clean = hex.replace('#', '').trim()
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean
  const n = Number.parseInt(full, 16)
  if (Number.isNaN(n) || full.length !== 6) return '255 255 255'
  return `${(n >> 16) & 255} ${(n >> 8) & 255} ${n & 255}`
}

/** Relative luminance, used to pick readable text on top of a team colour. */
export function isLightColor(hex: string): boolean {
  const [r, g, b] = hexToChannels(hex).split(' ').map(Number)
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255 > 0.6
}
