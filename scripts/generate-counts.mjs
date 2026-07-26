import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * Regenerates `src/data/seedCounts.json` — the "collected by N other fans"
 * numbers printed on every card.
 *
 * These are synthetic. There is no backend and no telemetry in this project, so
 * inventing a plausible, *stable* popularity curve is the honest option: the
 * numbers are derived deterministically from the slug + slot, so they never
 * change between reloads or between users, and the README says plainly that
 * they are seeded rather than real. Swap this file's output for real figures if
 * you ever put an API behind it.
 */

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')

const roster = JSON.parse(fs.readFileSync(path.join(root, 'src/data/roster.json'), 'utf8'))

function hash(str) {
  let h = 0x811c9dc5
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/**
 * Starters get collected more than analysts; the legend card most of all.
 * Slot index → rough popularity multiplier.
 */
const SLOT_WEIGHT = [1.0, 1.18, 1.12, 1.15, 0.98, 0.62, 0.58, 0.54, 0.7, 0.5, 1.45]

const out = {}
roster.teams.forEach((team, teamIndex) => {
  // Earlier teams in the list read as "more popular" — a gentle gradient keeps
  // the numbers from looking uniformly random.
  const teamPull = 1.25 - teamIndex * 0.045
  team.players.forEach((_, i) => {
    const n = hash(`${team.slug}:${i}`)
    const base = 620 + (n % 1400)
    const value = Math.round(base * (SLOT_WEIGHT[i] ?? 0.8) * teamPull)
    out[`${team.slug}_${i}`] = value
  })
})

const target = path.join(root, 'src/data/seedCounts.json')
fs.writeFileSync(target, `${JSON.stringify(out, null, 2)}\n`)
console.log(`wrote ${path.relative(root, target)} — ${Object.keys(out).length} entries`)
