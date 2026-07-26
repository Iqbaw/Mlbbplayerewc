import { useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { TEAMS } from '@/data/teams'
import { CARDS_PER_TEAM } from '@/data/types'
import { useAlbumStore } from '@/store/useAlbumStore'
import { SPRING, usePrefersReducedMotion } from '@/lib/motion'
import { useFocusTrap } from '@/lib/useFocusTrap'
import { TeamCrest } from './art/TeamCrest'

type Props = {
  open: boolean
  activeSlug: string
  onSelect: (slug: string) => void
  onClose: () => void
}

export function TeamDrawer({ open, activeSlug, onSelect, onClose }: Props) {
  const panelRef = useRef<HTMLDivElement>(null)
  const railRef = useRef<HTMLUListElement>(null)
  const revealed = useAlbumStore((s) => s.revealed)
  const reduced = usePrefersReducedMotion()

  useFocusTrap(panelRef, open, onClose)

  // Bring the current team into view when the drawer opens.
  useEffect(() => {
    if (!open) return
    const el = railRef.current?.querySelector<HTMLElement>('[data-active="true"]')
    el?.scrollIntoView({ inline: 'center', block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
  }, [open, activeSlug, reduced])

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.button
            type="button"
            tabIndex={-1}
            aria-label="Tutup pemilih tim"
            onClick={onClose}
            className="fixed inset-0 z-[60] cursor-default bg-black/55 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.18 }}
          />

          <motion.div
            ref={panelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Pilih tim"
            tabIndex={-1}
            initial={reduced ? { opacity: 0 } : { y: '100%' }}
            animate={reduced ? { opacity: 1 } : { y: 0 }}
            exit={reduced ? { opacity: 0 } : { y: '100%' }}
            transition={SPRING}
            className="fixed inset-x-0 bottom-0 z-[70] max-h-[62vh] min-h-[40vh] rounded-t-[28px] border-t border-white/12 bg-[#08080C] pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-24px_60px_rgba(0,0,0,0.6)]"
          >
            <div className="mx-auto mt-3 h-1.5 w-12 rounded-full bg-white/25" />

            <div className="flex items-baseline justify-between px-5 pb-3 pt-4">
              <h2 className="display text-2xl text-white">Pilih tim</h2>
              <p className="label text-white/45">{TEAMS.length} tim · {TEAMS.length * CARDS_PER_TEAM} kartu</p>
            </div>

            <ul
              ref={railRef}
              className="no-scrollbar flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-4"
            >
              {TEAMS.map((team) => {
                const done = revealed[team.slug]?.length ?? 0
                const complete = done >= CARDS_PER_TEAM
                const isActive = team.slug === activeSlug
                return (
                  <li key={team.slug} className="snap-start">
                    <button
                      type="button"
                      data-active={isActive}
                      onClick={() => onSelect(team.slug)}
                      aria-current={isActive ? 'true' : undefined}
                      className={[
                        'group flex w-[136px] flex-col items-center gap-2 rounded-2xl border p-3 text-center transition-all duration-200',
                        isActive
                          ? 'scale-[1.04] border-white bg-white/10'
                          : 'border-white/12 bg-white/[0.03] hover:border-white/35 hover:bg-white/[0.07]',
                      ].join(' ')}
                      style={{
                        boxShadow: isActive ? `0 10px 40px -12px ${team.colors.primary}` : undefined,
                      }}
                    >
                      <TeamCrest
                        seed={team.crest || team.slug}
                        label={team.shortName}
                        colors={team.colors}
                        decorative
                        className="h-16 w-auto"
                      />
                      <span className="display line-clamp-2 text-[15px] leading-tight text-white">
                        {team.name}
                      </span>
                      <span className="label text-[8px] text-white/40">{team.region}</span>
                      <span
                        className={[
                          'label rounded-pill px-2.5 py-1 text-[9px] tabular-nums',
                          complete ? 'bg-[#22FF88] text-ink' : 'bg-white/12 text-white/70',
                        ].join(' ')}
                      >
                        {done}/{CARDS_PER_TEAM}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>

            <p className="px-5 text-[11px] leading-relaxed text-white/35">
              Geser untuk lihat semua tim. Progres tiap tim tersimpan terpisah di browser ini.
            </p>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  )
}
