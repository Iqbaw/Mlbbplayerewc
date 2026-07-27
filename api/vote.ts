import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { createClient } from '@supabase/supabase-js'
import roster from '../src/data/roster.json'

type VercelRequest = {
  method?: string
  query: Record<string, string | string[] | undefined>
  body?: Record<string, unknown>
  headers: Record<string, string | string[] | undefined>
}

type VercelResponse = {
  setHeader: (name: string, value: string | string[]) => void
  status: (code: number) => VercelResponse
  json: (body: unknown) => void
}

const ID = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,119}$/
const COOKIE = 'mlbb_fire_identity'
const STATIC_IDS = new Set(roster.teams.flatMap((team) => team.players.map((player) => player.id)))

function client() {
  let url = (process.env.SUPABASE_URL ?? '').trim().replace(/\/+$/, '')
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim()
  if (!url || !key) return null
  // Strip any accidental path segments (keep only scheme + host)
  try {
    const parsed = new URL(url)
    url = `${parsed.protocol}//${parsed.host}`
  } catch { /* leave as-is */ }
  return createClient(url, key, { auth: { persistSession: false } })
}

function secret(): string | null {
  const value = process.env.VOTE_HASH_SECRET
  return value && value.length >= 32 ? value : null
}

function sign(token: string, key: string): string {
  return createHmac('sha256', key).update(token).digest('hex')
}

function validSignature(token: string, signature: string, key: string): boolean {
  const expected = Buffer.from(sign(token, key), 'hex')
  const actual = Buffer.from(signature, 'hex')
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

function cookieValue(req: VercelRequest, res: VercelResponse, key: string): string {
  const raw = Array.isArray(req.headers.cookie) ? req.headers.cookie[0] : req.headers.cookie ?? ''
  const value = raw.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1)
  const [token = '', signature = ''] = decodeURIComponent(value ?? '').split('.')
  if (/^[a-f0-9]{32}$/.test(token) && /^[a-f0-9]{64}$/.test(signature) && validSignature(token, signature, key)) return token

  const next = randomBytes(16).toString('hex')
  res.setHeader('Set-Cookie', `${COOKIE}=${next}.${sign(next, key)}; Path=/; Max-Age=31536000; HttpOnly; Secure; SameSite=Lax`)
  return next
}

function voterHash(req: VercelRequest, res: VercelResponse): string | null {
  const key = secret()
  if (!key) return null
  const forwarded = req.headers['x-forwarded-for']
  const ip = (Array.isArray(forwarded) ? forwarded[0] : forwarded)?.split(',')[0]?.trim() ?? 'unknown'
  const agent = Array.isArray(req.headers['user-agent']) ? req.headers['user-agent'][0] : req.headers['user-agent'] ?? 'unknown'
  const identity = cookieValue(req, res, key)
  return createHmac('sha256', key).update(`${ip}|${agent}|${identity}`).digest('hex')
}

async function playerExists(db: NonNullable<ReturnType<typeof client>>, playerId: string): Promise<boolean> {
  if (STATIC_IDS.has(playerId)) return true
  const { data } = await db.from('players').select('id').eq('id', playerId).maybeSingle()
  return Boolean(data)
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')
  const db = client()
  if (!db) return res.status(503).json({ error: 'Vote service is not configured.' })

  if (req.method === 'GET') {
    const raw = typeof req.query.ids === 'string' ? req.query.ids : ''
    const ids = Array.from(new Set(raw.split(',').filter((id) => ID.test(id)))).slice(0, 150)
    if (!ids.length) return res.status(200).json({ totals: {} })
    const { data, error } = await db.from('fire_votes').select('player_id,total').in('player_id', ids)
    if (error) return res.status(500).json({ error: 'Could not load votes.' })
    const totals = Object.fromEntries(ids.map((id) => [id, 0]))
    for (const row of data ?? []) totals[row.player_id] = Number(row.total)
    return res.status(200).json({ totals })
  }

  if (req.method === 'POST') {
    const playerId = typeof req.body?.playerId === 'string' ? req.body.playerId : ''
    if (!ID.test(playerId) || !(await playerExists(db, playerId))) return res.status(400).json({ error: 'Invalid player.' })
    const hash = voterHash(req, res)
    if (!hash) return res.status(503).json({ error: 'Vote service is not configured.' })

    const { data, error } = await db.rpc('cast_fire_vote', { p_player_id: playerId, p_voter_hash: hash })
    if (error) return res.status(500).json({ error: 'Could not save vote.' })
    const result = Array.isArray(data) ? data[0] : data
    return res.status(200).json({ accepted: Boolean(result?.accepted), total: Number(result?.total ?? 0) })
  }

  res.setHeader('Allow', 'GET, POST')
  return res.status(405).json({ error: 'Method not allowed.' })
}
