import { useCallback, useRef, useState, type ChangeEvent, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { Player, Team } from '@/data/types'
import { ROLE_CHIP, ROLE_LABEL } from '@/data/types'
import { SPRING, usePrefersReducedMotion } from '@/lib/motion'
import { useFocusTrap } from '@/lib/useFocusTrap'
import { copyText, shareOrDownloadNode } from '@/lib/share'
import { usePhotoStore } from '@/store/usePhotoStore'
import { Flag } from './Flag'
import { HeroSilhouette } from './art/HeroSilhouette'
import { LaneIcon } from './art/LaneIcon'
import { Portrait } from './art/Portrait'
import { TeamCrest } from './art/TeamCrest'

type Props = {
  team: Team
  player: Player | null
  onClose: () => void
}

const STATUS_TEXT: Record<string, string> = {
  shared: 'Kartu dibagikan.',
  downloaded: 'PNG kartu tersimpan.',
  copied: 'Link disalin ke clipboard.',
  failed: 'Gagal — coba salin link manual.',
  linkcopied: 'Link album disalin.',
}

export function PlayerModal({ team, player, onClose }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const reduced = usePrefersReducedMotion()
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const photo = usePhotoStore((s) => (player ? s.photos[player.id] : undefined))
  const uploadPhoto = usePhotoStore((s) => s.upload)
  const removePhoto = usePhotoStore((s) => s.remove)

  useFocusTrap(panelRef, Boolean(player), onClose)

  /* Uploading from the detail view is the shortest path from "this card looks
     wrong" to "fixed", so the control lives right next to the artwork. */
  const handlePhotoPick = useCallback(
    async (event: ChangeEvent<HTMLInputElement>) => {
      const file = event.target.files?.[0]
      event.target.value = ''
      if (!file || !player) return
      setBusy(true)
      const result = await uploadPhoto(player.id, file)
      setStatus(result.ok ? 'Foto pemain diperbarui.' : result.error)
      setBusy(false)
    },
    [player, uploadPhoto],
  )

  const shareUrl =
    typeof window === 'undefined' ? '' : `${window.location.origin}/album/${team.slug}`

  const handleShare = useCallback(async () => {
    if (!cardRef.current || !player) return
    setBusy(true)
    const result = await shareOrDownloadNode(
      cardRef.current,
      `mlbb-ewc26-${team.slug}-${player.ign.toLowerCase().replace(/\s+/g, '-')}.png`,
      {
        title: `${player.ign} — MLBB Player Album EWC 2026`,
        text: `Kartu ${player.ign} (${team.shortName}) dari MLBB Player Album EWC 2026.`,
      },
    )
    setStatus(STATUS_TEXT[result] ?? null)
    setBusy(false)
  }, [player, team])

  const handleCopy = useCallback(async () => {
    const ok = await copyText(shareUrl)
    setStatus(ok ? STATUS_TEXT.linkcopied : STATUS_TEXT.failed)
  }, [shareUrl])

  return (
    <AnimatePresence>
      {player && (
        <motion.div
          className="fixed inset-0 z-[80] flex items-end justify-center overflow-y-auto p-3 sm:items-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.2 }}
        >
          <button
            type="button"
            aria-label="Tutup detail pemain"
            onClick={onClose}
            className="absolute inset-0 h-full w-full cursor-default bg-black/80 backdrop-blur-md"
            tabIndex={-1}
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label={`Detail pemain ${player.ign}`}
            tabIndex={-1}
            initial={reduced ? false : { y: 40, scale: 0.94, opacity: 0 }}
            animate={{ y: 0, scale: 1, opacity: 1 }}
            exit={reduced ? { opacity: 0 } : { y: 30, scale: 0.96, opacity: 0 }}
            transition={SPRING}
            className="relative my-auto w-full max-w-4xl overflow-hidden rounded-3xl border border-white/12 bg-[#0B0B12] shadow-2xl"
          >
            <div className="grid gap-6 p-5 sm:p-7 md:grid-cols-[minmax(0,300px)_1fr] md:gap-8">
              {/* ── The card itself (this node is what gets rasterised) ──── */}
              <div className="mx-auto w-[min(300px,72vw)]">
                <div
                  ref={cardRef}
                  className="sticker-die-cut relative aspect-[3/4] w-full overflow-hidden bg-white"
                >
                  <div className="absolute inset-0 overflow-hidden rounded-[10px]">
                    {photo ? (
                      <>
                        <div
                          aria-hidden="true"
                          className="absolute inset-0"
                          style={{
                            background: `radial-gradient(120% 90% at 50% 8%, ${team.colors.primary} 0%, ${team.colors.secondary} 62%, #07070C 100%)`,
                          }}
                        />
                        <img
                          src={photo}
                          alt={`Foto ${player.ign}, ${ROLE_LABEL[player.role]} ${team.name}`}
                          className="absolute inset-0 h-full w-full object-contain object-bottom"
                        />
                      </>
                    ) : (
                      <Portrait
                        seed={player.image || player.id}
                        colors={team.colors}
                        title={`Ilustrasi vektor ${player.ign}, ${ROLE_LABEL[player.role]} ${team.name}`}
                        className="absolute inset-0 h-full w-full"
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-black/88 via-black/45 to-transparent" />
                    <HeroSilhouette
                      hero={player.signatureHeroes[0] ?? player.ign}
                      className="absolute -right-4 bottom-8 h-32 w-32 text-white opacity-[0.14]"
                    />
                    <span className="display text-outline absolute -bottom-4 left-1 text-[92px] leading-none opacity-80">
                      {player.jerseyNumber}
                    </span>
                    <div className="absolute inset-x-3 bottom-[58px]">
                      <p className="label text-[9px] text-white/70">{player.realName}</p>
                      <p className="display truncate text-[30px] text-white">{player.ign}</p>
                    </div>
                    <span className="label absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-pill bg-black/60 px-2.5 py-1.5 text-[9px] text-white">
                      <LaneIcon role={player.role} className="h-3.5 w-3.5" />
                      {ROLE_CHIP[player.role]}
                    </span>
                    <span className="label absolute bottom-3 right-3 rounded-pill bg-black/78 px-2.5 py-1.5 text-[9px] text-white ring-1 ring-white/15">
                      {team.shortName}
                    </span>
                    {player.isLegend && (
                      <span className="label absolute right-3 top-3 rounded-pill bg-sun px-2.5 py-1.5 text-[9px] text-ink">
                        Legend
                      </span>
                    )}
                  </div>
                </div>

                {/* Photo controls sit under the card, outside `cardRef`, so they
                    never end up baked into the shared PNG. */}
                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => photoInput.current?.click()}
                    disabled={busy}
                    className="label flex-1 rounded-pill border border-white/20 bg-white/5 px-3 py-2.5 text-[9px] text-white/85 transition-colors hover:border-acid hover:bg-acid hover:text-ink disabled:opacity-50"
                  >
                    {photo ? 'Ganti foto' : 'Upload foto PNG'}
                  </button>
                  {photo && (
                    <button
                      type="button"
                      onClick={() => {
                        void removePhoto(player.id)
                        setStatus('Foto pemain dihapus.')
                      }}
                      aria-label={`Hapus foto ${player.ign}`}
                      className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white/8 text-white/70 transition-colors hover:bg-magenta hover:text-white"
                    >
                      <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
                        <path
                          d="M6 6l12 12M18 6L6 18"
                          stroke="currentColor"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                        />
                      </svg>
                    </button>
                  )}
                  <input
                    ref={photoInput}
                    type="file"
                    accept="image/png,image/webp,image/jpeg,image/avif"
                    onChange={handlePhotoPick}
                    className="sr-only"
                    aria-label={`Upload foto ${player.ign}`}
                  />
                </div>
              </div>

              {/* ── Details ──────────────────────────────────────────────── */}
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="label text-white/50">{ROLE_LABEL[player.role]}</p>
                    <h2 className="display mt-1 break-words text-[clamp(2.4rem,9vw,4rem)] text-white">
                      {player.ign}
                    </h2>
                    <p className="mt-1 text-sm text-white/70">{player.realName}</p>
                  </div>
                  <TeamCrest
                    seed={team.crest || team.slug}
                    label={team.shortName}
                    colors={team.colors}
                    decorative
                    className="h-16 w-auto shrink-0"
                  />
                </div>

                <dl className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                  <Fact term="Tim" value={team.name} />
                  <Fact
                    term="Negara"
                    value={
                      <span className="inline-flex items-center gap-1.5">
                        <Flag code={player.countryCode} className="text-base" />
                        {player.country}
                      </span>
                    }
                  />
                  <Fact term="Nomor" value={`#${player.jerseyNumber}`} />
                  {player.stats?.kda && <Fact term="KDA" value={player.stats.kda} />}
                  {player.stats?.mvp !== undefined && (
                    <Fact term="MVP" value={`${player.stats.mvp}×`} />
                  )}
                  <Fact term="Region" value={team.region} />
                </dl>

                <div className="mt-5">
                  <p className="label text-white/50">Hero signature</p>
                  {player.signatureHeroes.length > 0 ? (
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {player.signatureHeroes.map((hero) => (
                        <li
                          key={hero}
                          className="inline-flex items-center gap-2 rounded-pill border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/90"
                        >
                          <HeroSilhouette hero={hero} className="h-4 w-4 text-team-accent" />
                          {hero}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    /* Left empty on purpose — inventing a signature hero would
                       be inventing a fact about a real person. */
                    <p className="mt-2 text-xs leading-relaxed text-white/45">
                      Belum ada sumber yang bisa diverifikasi untuk pemain ini. Isi lewat{' '}
                      <code className="font-mono text-white/70">signatureHeroes</code> di
                      roster.json.
                    </p>
                  )}
                </div>

                {player.stats?.achievement && (
                  <p className="mt-5 border-l-2 border-team-accent pl-3 text-sm leading-relaxed text-white/75">
                    {player.stats.achievement}
                  </p>
                )}

                {player.quality === 'placeholder' && (
                  <p className="mt-5 rounded-xl border border-sun/40 bg-sun/10 p-3 text-xs leading-relaxed text-sun">
                    Slot ini masih placeholder — roster resmi belum diumumkan atau belum bisa
                    diverifikasi. Perbarui lewat <code className="font-mono">src/data/roster.json</code>.
                  </p>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-2">
                  <button type="button" onClick={handleShare} disabled={busy} className="pill disabled:opacity-60">
                    {busy ? 'Menyiapkan…' : 'Share card'}
                  </button>
                  <button type="button" onClick={handleCopy} className="pill">
                    Copy link
                  </button>
                  <button type="button" onClick={onClose} className="pill">
                    Tutup
                  </button>
                </div>

                <p aria-live="polite" className="mt-3 min-h-[1.2em] text-xs text-white/60">
                  {status}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="absolute right-3 top-3 grid h-11 w-11 place-items-center rounded-full bg-black/50 text-white transition-colors hover:bg-white hover:text-ink"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}

function Fact({ term, value }: { term: string; value: ReactNode }) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3">
      <dt className="label text-[9px] text-white/45">{term}</dt>
      <dd className="mt-1 truncate text-sm font-semibold text-white">{value}</dd>
    </div>
  )
}
