import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { TEAMS, TOTAL_CARDS } from '@/data/teams'
import { ROLE_CHIP, SLOT_CAPTION, type Player, type Team } from '@/data/types'
import { MAX_DIMENSION, formatBytes } from '@/lib/photos'
import { SPRING, usePrefersReducedMotion } from '@/lib/motion'
import { usePhotoStore } from '@/store/usePhotoStore'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Portrait } from '@/components/art/Portrait'
import { TeamCrest } from '@/components/art/TeamCrest'
import { LaneIcon } from '@/components/art/LaneIcon'

/**
 * Photo studio — where the roster gets its real faces.
 *
 * Two ways in, because they suit different moods: drop a folder of exports and
 * let filenames do the work, or walk the roster and place one photo at a time.
 * Both end up in the same IndexedDB store, and every card in the album picks the
 * photo up immediately.
 */

const ACCEPT = 'image/png,image/webp,image/jpeg,image/avif'

type Entry = { player: Player; team: Team }

const ALL: Entry[] = TEAMS.flatMap((team) => team.players.map((player) => ({ player, team })))

/** Filename → comparable key: lowercase, extension and punctuation stripped. */
function key(value: string): string {
  return value
    .toLowerCase()
    .replace(/\.[a-z0-9]{2,5}$/, '')
    .replace(/[^a-z0-9]+/g, '')
}

/**
 * Filename index. Each player answers to their id, their IGN and their real
 * name, plus the team-prefixed forms — which covers `onic-kairi.png`,
 * `Kairi.png` and `ONIC_Kairi_2026.png` without asking anyone to rename files.
 */
const INDEX: Map<string, Entry> = (() => {
  const map = new Map<string, Entry>()
  const collide = new Set<string>()
  for (const entry of ALL) {
    const { player, team } = entry
    const candidates = [
      player.id,
      player.ign,
      player.realName,
      `${team.slug}-${player.ign}`,
      `${team.shortName}-${player.ign}`,
    ]
    for (const candidate of candidates) {
      const k = key(candidate)
      if (!k) continue
      // Two players answering to the same key would make matching a coin flip,
      // so the key is dropped and those files fall through to manual placement.
      if (map.has(k) && map.get(k) !== entry) collide.add(k)
      else map.set(k, entry)
    }
  }
  for (const k of collide) map.delete(k)
  return map
})()

function matchFile(fileName: string): Entry | null {
  const k = key(fileName)
  if (!k) return null

  const exact = INDEX.get(k)
  if (exact) return exact

  // Fall back to "filename contains a player key", but only when exactly one
  // player matches — an ambiguous hit is worse than no hit.
  let found: Entry | null = null
  for (const [candidate, entry] of INDEX) {
    if (candidate.length < 4 || !k.includes(candidate)) continue
    if (found && found !== entry) return null
    found = entry
  }
  return found
}

type BulkLine = { name: string; ok: boolean; text: string }

export default function Photos() {
  const reduced = usePrefersReducedMotion()
  const { photos, bytes, hydrated, supported, hydrate, clear } = usePhotoStore()
  const upload = usePhotoStore((s) => s.upload)

  const [dragging, setDragging] = useState(false)
  const [busy, setBusy] = useState(false)
  const [log, setLog] = useState<BulkLine[]>([])
  const [confirmClear, setConfirmClear] = useState(false)
  const bulkInput = useRef<HTMLInputElement>(null)

  useEffect(() => {
    void hydrate()
  }, [hydrate])

  const count = useMemo(() => Object.keys(photos).length, [photos])

  /** Runs a batch of files through filename matching, one at a time. */
  const handleFiles = useCallback(
    async (files: File[]) => {
      if (files.length === 0) return
      setBusy(true)
      setLog([])

      const lines: BulkLine[] = []
      for (const file of files) {
        const entry = matchFile(file.name)
        if (!entry) {
          lines.push({
            name: file.name,
            ok: false,
            text: 'Nama file tidak cocok dengan pemain mana pun — pasang manual di bawah.',
          })
          setLog([...lines])
          continue
        }
        const result = await upload(entry.player.id, file)
        lines.push(
          result.ok
            ? {
                name: file.name,
                ok: true,
                text: `→ ${entry.player.ign} (${entry.team.shortName})${
                  result.trimmed ? ' · area transparan dipangkas' : ''
                }`,
              }
            : { name: file.name, ok: false, text: result.error },
        )
        setLog([...lines])
      }

      setBusy(false)
    },
    [upload],
  )

  const onDrop = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault()
      setDragging(false)
      const files = Array.from(event.dataTransfer.files ?? []).filter((f) =>
        f.type.startsWith('image/'),
      )
      void handleFiles(files)
    },
    [handleFiles],
  )

  const onBulkPick = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(event.target.files ?? [])
      event.target.value = '' // allow re-picking the same file
      void handleFiles(files)
    },
    [handleFiles],
  )

  const matched = log.filter((l) => l.ok).length

  return (
    <main className="min-dvh-screen bg-ink pb-24 text-white">
      {/* ── Header ───────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3 sm:px-6">
          <Link
            to="/"
            className="poster-label inline-flex items-center gap-2 rounded-pill border border-white/20 px-3 py-2 text-[9px] text-white/80 transition-colors hover:border-white hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
              <path
                d="M20 12H5m0 0 6-6m-6 6 6 6"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Poster
          </Link>

          <h1 className="poster mr-auto text-[clamp(1.4rem,4vw,2.2rem)] text-acid">Photo Studio</h1>

          <p className="poster-label text-[9px] text-white/60">
            <span className="text-acid">{count}</span> / {TOTAL_CARDS} foto
            {bytes > 0 && <span className="ml-2 text-white/40">{formatBytes(bytes)}</span>}
          </p>

          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            disabled={count === 0}
            className="poster-label rounded-pill border border-magenta/60 px-3 py-2 text-[9px] text-magenta transition-colors hover:bg-magenta hover:text-white disabled:opacity-35 disabled:hover:bg-transparent disabled:hover:text-magenta"
          >
            Hapus semua
          </button>
        </div>

        {/* Progress hairline, doubling as the page's only chrome. */}
        <div className="h-[3px] w-full bg-white/8">
          <motion.div
            className="h-full bg-acid"
            initial={false}
            animate={{ width: `${(count / TOTAL_CARDS) * 100}%` }}
            transition={reduced ? { duration: 0 } : SPRING}
          />
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* ── Bulk drop ──────────────────────────────────────────────────── */}
        <section className="mt-6">
          <div
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={[
              'rounded-3xl border-2 border-dashed p-6 text-center transition-colors sm:p-10',
              dragging ? 'border-acid bg-acid/10' : 'border-white/15 bg-white/[0.03]',
            ].join(' ')}
          >
            <p className="poster text-[clamp(1.3rem,4.4vw,2.4rem)] text-white">
              Tarik foto PNG ke sini
            </p>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-white/65">
              Bisa banyak file sekaligus. Nama file dipakai untuk mencocokkan pemain — misalnya{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-acid">
                kairi.png
              </code>{' '}
              atau{' '}
              <code className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-xs text-acid">
                onic-kairi.png
              </code>
              . Yang tidak cocok tetap bisa dipasang manual di daftar bawah.
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => bulkInput.current?.click()}
                disabled={busy}
                className="poster-label rounded-pill bg-acid px-6 py-3 text-[10px] text-ink transition-transform hover:scale-[1.04] disabled:opacity-50"
              >
                {busy ? 'Memproses…' : 'Pilih file'}
              </button>
              <input
                ref={bulkInput}
                type="file"
                accept={ACCEPT}
                multiple
                onChange={onBulkPick}
                className="sr-only"
                tabIndex={-1}
              />
            </div>

            <p className="mt-4 text-xs leading-relaxed text-white/40">
              PNG dengan latar transparan paling bagus — sisi terpanjang dipotong ke{' '}
              {MAX_DIMENSION}px dan padding transparannya dipangkas otomatis biar berdiri rapi di
              poster. Semua foto disimpan di browser ini saja, tidak diunggah ke server.
            </p>
          </div>

          {!hydrated && (
            <p className="mt-3 text-xs text-white/45" aria-live="polite">
              Membaca foto tersimpan…
            </p>
          )}
          {hydrated && !supported && (
            <p className="mt-3 rounded-xl border border-sun/40 bg-sun/10 p-3 text-xs leading-relaxed text-sun">
              Browser ini memblokir penyimpanan lokal (mode privat?). Foto tetap tampil selama tab
              terbuka, tapi hilang setelah ditutup.
            </p>
          )}

          {log.length > 0 && (
            <div className="mt-4 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
              <p className="poster-label text-[9px] text-white/55">
                {matched} dari {log.length} file terpasang
              </p>
              <ul className="mt-3 space-y-1.5 text-xs" aria-live="polite">
                {log.map((line, i) => (
                  <li key={`${line.name}-${i}`} className="flex flex-wrap gap-x-2">
                    <span className={line.ok ? 'text-acid' : 'text-sun'}>
                      {line.ok ? '✓' : '!'}
                    </span>
                    <span className="font-mono text-white/70">{line.name}</span>
                    <span className={line.ok ? 'text-white/60' : 'text-sun/80'}>{line.text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* ── Roster ─────────────────────────────────────────────────────── */}
        {TEAMS.map((team) => {
          const done = team.players.filter((p) => photos[p.id]).length
          return (
            <section key={team.slug} className="mt-10">
              <div className="flex items-center gap-3">
                <TeamCrest
                  seed={team.crest || team.slug}
                  label={team.shortName}
                  colors={team.colors}
                  decorative
                  className="h-9 w-auto shrink-0"
                />
                <h2 className="poster text-[clamp(1.1rem,3vw,1.6rem)] text-white">{team.name}</h2>
                <span
                  className="poster-label ml-auto text-[9px]"
                  style={{ color: done === team.players.length ? '#C8F031' : 'rgb(255 255 255 / 0.45)' }}
                >
                  {done}/{team.players.length}
                </span>
              </div>

              <ul className="mt-4 grid grid-cols-2 gap-3 xs:grid-cols-3 sm:grid-cols-4 lg:grid-cols-6">
                {team.players.map((player, index) => (
                  <li key={player.id}>
                    <PhotoSlot team={team} player={player} index={index} />
                  </li>
                ))}
              </ul>
            </section>
          )
        })}
      </div>

      <ConfirmDialog
        open={confirmClear}
        title="Hapus semua foto?"
        body={`${count} foto pemain akan dihapus dari browser ini. Progres album (stiker yang sudah kamu tempel) tidak terpengaruh.`}
        confirmLabel="Hapus semua"
        onConfirm={() => {
          void clear()
          setLog([])
          setConfirmClear(false)
        }}
        onCancel={() => setConfirmClear(false)}
      />
    </main>
  )
}

/* ── One roster slot ────────────────────────────────────────────────────── */

function PhotoSlot({ team, player, index }: { team: Team; player: Player; index: number }) {
  const photo = usePhotoStore((s) => s.photos[player.id])
  const upload = usePhotoStore((s) => s.upload)
  const remove = usePhotoStore((s) => s.remove)

  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [over, setOver] = useState(false)

  const put = useCallback(
    async (file: File) => {
      setBusy(true)
      setError(null)
      const result = await upload(player.id, file)
      if (!result.ok) setError(result.error)
      setBusy(false)
    },
    [upload, player.id],
  )

  const onPick = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (file) void put(file)
    },
    [put],
  )

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setOver(true)
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault()
        setOver(false)
        const file = Array.from(e.dataTransfer.files ?? []).find((f) => f.type.startsWith('image/'))
        if (file) void put(file)
      }}
      className={[
        'group relative overflow-hidden rounded-2xl border bg-white/[0.03] transition-colors',
        over ? 'border-acid bg-acid/10' : photo ? 'border-acid/40' : 'border-white/12',
      ].join(' ')}
    >
      {/* Preview. Uploaded cut-outs are `contain` on a checkerboard so the
          transparency is visible; the procedural portrait fills the frame. */}
      <div className="relative aspect-[3/4] w-full">
        {photo ? (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(45deg,#1a1a22 25%,transparent 25%,transparent 75%,#1a1a22 75%),linear-gradient(45deg,#1a1a22 25%,transparent 25%,transparent 75%,#1a1a22 75%)',
              backgroundSize: '16px 16px',
              backgroundPosition: '0 0, 8px 8px',
              backgroundColor: '#101018',
            }}
          >
            <img
              src={photo}
              alt={`Foto ${player.ign}`}
              className="absolute inset-0 h-full w-full object-contain object-bottom"
            />
          </div>
        ) : (
          <Portrait
            seed={player.image || player.id}
            colors={team.colors}
            title={`Ilustrasi vektor ${player.ign}`}
            className="absolute inset-0 h-full w-full opacity-60"
          />
        )}

        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-2 pt-6">
          <p className="label flex items-center gap-1 text-[7px] text-white/60">
            <LaneIcon role={player.role} className="h-2.5 w-2.5" />
            {SLOT_CAPTION[index] ?? ROLE_CHIP[player.role]}
          </p>
          <p className="display truncate text-[15px] leading-tight text-white">{player.ign}</p>
        </div>

        {busy && (
          <div className="absolute inset-0 grid place-items-center bg-black/70">
            <span className="poster-label animate-pulse text-[8px] text-acid">Memproses…</span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 border-t border-white/10 p-1.5">
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="poster-label flex-1 rounded-pill bg-white/10 px-2 py-2 text-[8px] text-white transition-colors hover:bg-acid hover:text-ink"
        >
          {photo ? 'Ganti' : 'Upload'}
        </button>
        {photo && (
          <button
            type="button"
            onClick={() => void remove(player.id)}
            aria-label={`Hapus foto ${player.ign}`}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-white/10 text-white/70 transition-colors hover:bg-magenta hover:text-white"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
            </svg>
          </button>
        )}
        <input
          ref={input}
          type="file"
          accept={ACCEPT}
          onChange={onPick}
          className="sr-only"
          aria-label={`Upload foto ${player.ign}`}
        />
      </div>

      {error && <p className="px-2 pb-2 text-[10px] leading-snug text-sun">{error}</p>}
    </div>
  )
}
