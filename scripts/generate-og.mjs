import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Raster, bezier, hex, linearGradient, radialGlow } from './raster.mjs'
import { layout, measure } from './blockfont.mjs'

/**
 * Builds the two Open Graph images. Run with `npm run gen:og` after changing
 * the roster or the branding; the output is committed to `public/`.
 */

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.join(here, '..')
const publicDir = path.join(root, 'public')

const roster = JSON.parse(fs.readFileSync(path.join(root, 'src/data/roster.json'), 'utf8'))
const TEAM_COUNT = roster.teams.length
const CARD_COUNT = roster.teams.reduce((n, t) => n + t.players.length, 0)

const W = 1200
const H = 630

const INDIGO = '#1B0B3B'
const CYAN = '#00E5FF'
const MAGENTA = '#FF2E88'
const SUN = '#FFD200'
const INK = '#0A0A0F'

const white = hex('#FFFFFF')

function text(r, str, x, y, size, color, tracking = 0.06, weight = 0.155) {
  const { segments } = layout(str, x, y, size, tracking)
  r.strokeSegments(segments, size * weight, color)
}

/* ── Shared furniture ─────────────────────────────────────────────────── */

/** The album mark: dark disc, white ring, twelve ticks, "26". */
function albumMark(r, cx, cy, radius) {
  r.circle(cx, cy, radius, hex('#FFFFFF'))
  r.circle(cx, cy, radius - 5, hex(INK))
  r.ring(cx, cy, radius - 9, radius - 12, hex('#FFFFFF', 150))

  for (let i = 0; i < 12; i += 1) {
    const a = (i / 12) * Math.PI * 2
    const inner = radius - 22
    const outer = radius - 14
    r.strokeSegments(
      [
        [
          cx + Math.cos(a) * inner,
          cy + Math.sin(a) * inner,
          cx + Math.cos(a) * outer,
          cy + Math.sin(a) * outer,
        ],
      ],
      3.5,
      hex('#FFFFFF', 190),
    )
  }

  const size = radius * 0.72
  const w = measure('26', size, 0.02)
  text(r, '26', cx - w / 2, cy - size / 2, size, white, 0.02, 0.17)
}

/**
 * Simplified standing figure for the default card. Kept legible at silhouette
 * scale by separating the arms from the torso and leaving a clear neck — a
 * single wide trapezoid just reads as a trophy.
 */
function figure(r, cx, baseY, scale, body, bodyLight, skin) {
  const s = scale

  // Outer arms, drawn first so the torso overlaps them.
  r.fillPolygon(
    [[cx - 76 * s, baseY - 20 * s, cx - 116 * s, baseY - 118 * s, cx - 106 * s, baseY - 186 * s, cx - 66 * s, baseY - 196 * s, cx - 62 * s, baseY - 120 * s, cx - 58 * s, baseY - 20 * s]],
    bodyLight,
  )
  r.fillPolygon(
    [[cx + 76 * s, baseY - 20 * s, cx + 116 * s, baseY - 118 * s, cx + 106 * s, baseY - 186 * s, cx + 66 * s, baseY - 196 * s, cx + 62 * s, baseY - 120 * s, cx + 58 * s, baseY - 20 * s]],
    bodyLight,
  )

  // Torso with sloped shoulders.
  r.fillPolygon(
    [
      [
        cx - 78 * s, baseY,
        cx - 74 * s, baseY - 140 * s,
        cx - 62 * s, baseY - 188 * s,
        cx - 34 * s, baseY - 210 * s,
        cx + 34 * s, baseY - 210 * s,
        cx + 62 * s, baseY - 188 * s,
        cx + 74 * s, baseY - 140 * s,
        cx + 78 * s, baseY,
      ],
    ],
    body,
  )

  // Crossed forearms — one angled bar plus hands reads correctly in silhouette.
  r.fillPolygon(
    [[cx - 108 * s, baseY - 96 * s, cx + 104 * s, baseY - 132 * s, cx + 108 * s, baseY - 94 * s, cx - 104 * s, baseY - 58 * s]],
    bodyLight,
  )
  r.circle(cx + 92 * s, baseY - 114 * s, 21 * s, skin)
  r.circle(cx - 92 * s, baseY - 78 * s, 21 * s, skin)

  // Neck then head, with a gap that keeps the shoulders reading as shoulders.
  r.fillRect(cx - 19 * s, baseY - 244 * s, 38 * s, 42 * s, skin)
  const headY = baseY - 278 * s
  const headR = 45 * s
  r.circle(cx, headY, headR, skin)

  // Hair, traced along the crown of the same circle so it caps the head
  // instead of sitting across it like a visor.
  const cap = []
  for (let i = 0; i <= 24; i += 1) {
    const t = Math.PI + (i / 24) * Math.PI
    cap.push(cx + Math.cos(t) * headR, headY + Math.sin(t) * headR)
  }
  cap.push(cx + headR * 0.94, headY - 13 * s, cx - headR * 0.94, headY - 13 * s)
  r.fillPolygon([cap], body)
}

/* ── Default card ─────────────────────────────────────────────────────── */

function buildDefault() {
  const r = new Raster(W, H)

  r.fillAll(linearGradient(0, 0, W, H, '#150730', '#2B1170'))

  // Oversized curve sweeping in from the right.
  const curve = [
    W + 40, -40,
    W + 40, H + 40,
    600, H + 40,
    ...bezier([600, H + 40], [742, 430], [800, 210], [676, -40], 56),
  ]
  r.fillPolygon([curve], linearGradient(560, H, W, 0, CYAN, '#4B1CC4'))

  // Second, darker curve behind it for depth.
  const curve2 = [
    W + 40, 120,
    W + 40, H + 40,
    810, H + 40,
    ...bezier([810, H + 40], [900, 430], [920, 240], [860, 120], 40),
  ]
  r.fillPolygon([curve2], hex(INK, 52))

  r.fillPolygon([[-40, H + 40, 210, 230, 372, H + 40]], hex(MAGENTA, 46))
  r.fillPolygon([[-40, -40, 250, -40, -40, 250]], hex('#FFFFFF', 18))
  r.fillRect(0, 0, W, H, radialGlow(880, 300, 430, CYAN, 60))

  figure(r, 918, H + 10, 0.98, hex('#0C0726', 240), hex('#181041', 240), hex('#2A1B5C', 245))

  const x = 84
  text(r, 'Esports World Cup', x + 3, 96, 20, hex(CYAN), 0.34, 0.19)
  text(r, 'MLBB', x, 138, 116, white, 0.05, 0.16)
  text(r, 'Player', x, 274, 116, white, 0.05, 0.16)
  text(r, 'Album', x, 410, 116, white, 0.05, 0.16)

  const albumW = measure('Album', 116, 0.05)
  text(r, '2026', x + albumW + 26, 486, 40, hex(SUN), 0.06, 0.18)

  r.fillRect(x + 2, 556, 250, 3, hex('#FFFFFF', 70))
  text(
    r,
    `${CARD_COUNT} Cards · ${TEAM_COUNT} Teams · Unofficial Fan Project`,
    x + 2,
    578,
    15,
    hex('#FFFFFF', 190),
    0.2,
    0.2,
  )

  albumMark(r, 1074, 112, 66)
  r.grain(7, 20260708)
  return r
}

/* ── Completion card ──────────────────────────────────────────────────── */

function trophy(r, cx, topY, scale) {
  const s = scale
  const gold = linearGradient(cx - 110 * s, 0, cx + 110 * s, 0, '#8A6510', '#FFF3B0')

  // Handles
  r.ring(cx - 104 * s, topY + 72 * s, 46 * s, 28 * s, gold)
  r.ring(cx + 104 * s, topY + 72 * s, 46 * s, 28 * s, gold)
  // Rim
  r.fillRect(cx - 108 * s, topY, 216 * s, 26 * s, gold)
  // Bowl
  r.fillPolygon(
    [
      [
        cx - 96 * s, topY + 26 * s,
        cx + 96 * s, topY + 26 * s,
        cx + 74 * s, topY + 168 * s,
        cx + 34 * s, topY + 208 * s,
        cx - 34 * s, topY + 208 * s,
        cx - 74 * s, topY + 168 * s,
      ],
    ],
    gold,
  )
  // Facet
  r.fillPolygon(
    [[cx - 30 * s, topY + 26 * s, cx + 4 * s, topY + 26 * s, cx - 8 * s, topY + 206 * s, cx - 44 * s, topY + 168 * s]],
    hex('#FFFFFF', 52),
  )
  // Star medallion
  const star = []
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2
    const rad = (i % 2 === 0 ? 46 : 20) * s
    star.push(cx + Math.cos(a) * rad, topY + 106 * s + Math.sin(a) * rad)
  }
  r.fillPolygon([star], hex(INDIGO, 210))
  // Stem + plinth
  r.fillPolygon(
    [[cx - 22 * s, topY + 208 * s, cx + 22 * s, topY + 208 * s, cx + 32 * s, topY + 250 * s, cx - 32 * s, topY + 250 * s]],
    gold,
  )
  r.fillRect(cx - 78 * s, topY + 250 * s, 156 * s, 28 * s, hex('#2A1160'))
  r.fillRect(cx - 98 * s, topY + 278 * s, 196 * s, 32 * s, hex('#1B0B3B'))
  r.fillRect(cx - 98 * s, topY + 278 * s, 196 * s, 6 * s, hex('#FFFFFF', 40))
}

function buildComplete() {
  const r = new Raster(W, H)

  r.fillAll(linearGradient(0, 0, W, H, '#12062A', '#2A1063'))
  r.fillRect(0, 0, W, H, radialGlow(330, 300, 400, SUN, 92))
  r.fillRect(0, 0, W, H, radialGlow(1080, 120, 400, CYAN, 64))
  r.fillRect(0, 0, W, H, radialGlow(940, 620, 380, MAGENTA, 64))
  r.fillPolygon([[-40, H + 40, 200, 180, 330, H + 40]], hex('#FFFFFF', 14))

  trophy(r, 300, 150, 1.02)

  const x = 540
  text(r, 'Album', x, 138, 104, white, 0.05, 0.16)
  text(r, 'Complete', x, 262, 78, hex(SUN), 0.05, 0.17)

  r.fillRect(x + 2, 372, 340, 3, hex('#FFFFFF', 80))
  text(r, `${CARD_COUNT} / ${CARD_COUNT} Cards Collected`, x + 2, 398, 24, white, 0.14, 0.18)
  text(r, `${TEAM_COUNT} Teams · MLBB · EWC 2026`, x + 2, 448, 17, hex(CYAN), 0.2, 0.2)
  text(r, 'MLBB Player Album · Unofficial Fan Project', x + 2, 548, 14, hex('#FFFFFF', 170), 0.2, 0.2)

  albumMark(r, 1080, 530, 58)
  r.grain(7, 110110)
  return r
}

/* ── Write ────────────────────────────────────────────────────────────── */

fs.mkdirSync(publicDir, { recursive: true })

for (const [name, build] of [
  ['og.png', buildDefault],
  ['og-complete.png', buildComplete],
]) {
  const out = path.join(publicDir, name)
  fs.writeFileSync(out, build().toPNG())
  console.log(`wrote ${path.relative(root, out)} (${(fs.statSync(out).size / 1024).toFixed(0)} KB)`)
}
