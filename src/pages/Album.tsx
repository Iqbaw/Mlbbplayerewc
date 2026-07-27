import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import type { CardLayout, LogoLayout } from '@/data/types'
import { DEFAULT_LOGO_LAYOUT, clampLogoLayout } from '@/data/types'
import { hexToChannels } from '@/data/teams'
import { useAlbumStore, useTeamProgress } from '@/store/useAlbumStore'
import { useAdminStore } from '@/store/useAdminStore'
import { useContentStore, useTeam } from '@/store/useContentStore'
import { clampLayout, defaultLayout } from '@/lib/layout'
import { usePrefersReducedMotion } from '@/lib/motion'
import { useSwipe } from '@/lib/useSwipe'
import { AlbumStage } from '@/components/AlbumStage'
import { BrushBackdrop } from '@/components/art/BrushBackdrop'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { PlayerModal } from '@/components/PlayerModal'
import { TeamDrawer } from '@/components/TeamDrawer'
import NotFound from './NotFound'

export default function Album() {
  const { teamSlug } = useParams<{ teamSlug: string }>()
  const [search, setSearch] = useSearchParams()
  const navigate = useNavigate()
  const reduced = usePrefersReducedMotion()
  const teams = useContentStore((state) => state.teams)
  const saveLayouts = useContentStore((state) => state.saveLayouts)
  const isAdmin = useAdminStore((state) => state.isAdmin)
  const team = useTeam(teamSlug)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [confirmReset, setConfirmReset] = useState(false)
  const [detailIndex, setDetailIndex] = useState<number | null>(null)
  const [direction, setDirection] = useState(1)
  const [layouts, setLayouts] = useState<Record<string, CardLayout>>({})
  const [logoLayout, setLogoLayout] = useState<LogoLayout>(DEFAULT_LOGO_LAYOUT)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [saveNote, setSaveNote] = useState<string | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const resetTeam = useAlbumStore((state) => state.resetTeam)
  const celebratePending = useAlbumStore((state) => state.celebratePending)
  const consumeCelebration = useAlbumStore((state) => state.consumeCelebration)
  const done = useTeamProgress(teamSlug ?? '')
  const arranging = isAdmin && search.get('arrange') === '1'

  useEffect(() => {
    if (!celebratePending) return
    consumeCelebration()
    navigate('/complete')
  }, [celebratePending, consumeCelebration, navigate])

  useEffect(() => {
    if (!team) return
    setLayouts(Object.fromEntries(team.players.map((p, i) => [p.id, p.layout ?? defaultLayout(i, team.slug, p.id)])))
    setLogoLayout(team.logoLayout ?? DEFAULT_LOGO_LAYOUT)
    setSelectedId(null)
  }, [team])

  const go = useCallback((dir: 1 | -1) => {
    if (!teamSlug || !teams.length) return
    const index = teams.findIndex((item) => item.slug === teamSlug)
    const next = teams[(Math.max(0, index) + dir + teams.length) % teams.length]
    setDirection(dir); setDetailIndex(null); navigate(`/album/${next.slug}`)
  }, [teamSlug, teams, navigate])

  const selectTeam = useCallback((slug: string) => {
    const from = teams.findIndex((item) => item.slug === teamSlug)
    const to = teams.findIndex((item) => item.slug === slug)
    setDirection(to >= from ? 1 : -1); setDrawerOpen(false); setDetailIndex(null); navigate(`/album/${slug}`)
  }, [teamSlug, teams, navigate])

  useSwipe(stageRef, { onSwipeLeft: () => go(1), onSwipeRight: () => go(-1), enabled: !arranging && detailIndex === null && !drawerOpen })

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (arranging || detailIndex !== null || drawerOpen) return
      if (event.key === 'ArrowRight') go(1)
      if (event.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [arranging, detailIndex, drawerOpen, go])

  const themeVars = useMemo(() => team ? ({
    '--team-primary': hexToChannels(team.colors.primary),
    '--team-secondary': hexToChannels(team.colors.secondary),
    '--team-accent': hexToChannels(team.colors.accent),
  } as CSSProperties) : undefined, [team])

  // Stable identity matters: an inline arrow here would change on every Album
  // render (and the header re-renders on every reveal because of `done`),
  // defeating AlbumStage's memo and re-rendering all ~22 cards per tap.
  const handleLayoutChange = useCallback((id: string, layout: CardLayout) => {
    setLayouts((value) => ({ ...value, [id]: layout }))
  }, [])

  const handleLogoLayoutChange = useCallback((layout: LogoLayout) => {
    setLogoLayout(layout)
  }, [])

  if (!team || !teamSlug) return <NotFound />
  const detailPlayer = detailIndex === null ? null : team.players[detailIndex] ?? null
  const selected = selectedId ? layouts[selectedId] : undefined
  const patchSelected = (patch: Partial<CardLayout>) => {
    if (!selectedId || !selected) return
    setLayouts((value) => ({ ...value, [selectedId]: clampLayout({ ...selected, ...patch }) }))
  }
  const patchLogo = (patch: Partial<LogoLayout>) => {
    setLogoLayout((value) => clampLogoLayout({ ...value, ...patch }))
  }

  return (
    <div className="relative min-dvh-screen overflow-x-hidden text-white" style={themeVars}>
      <div className="grain fixed inset-0 -z-10 overflow-hidden" style={{ backgroundColor: team.colors.secondary }}>
        <AnimatePresence initial={false}>
          <motion.div key={team.slug} initial={{ opacity: 0, x: direction * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -direction * 40 }} className="absolute inset-0">
            {team.backgroundUrl && team.backgroundStyle === 'image' ? (
              <img src={team.backgroundUrl} alt="" className="h-full w-full object-cover" />
            ) : team.backgroundStyle === 'solid' ? (
              <div className="h-full w-full" style={{ background: team.colors.primary }} />
            ) : (
              <BrushBackdrop seed={`${team.slug}:${team.backgroundStyle ?? 'shards'}`} colors={team.colors} className="h-full w-full" />
            )}
          </motion.div>
        </AnimatePresence>
        <div className="absolute inset-0 bg-gradient-to-b from-black/30 via-transparent to-black/35" />
      </div>

      {/* Flat tint instead of backdrop-blur: the header spans the viewport, so
          its blur had to be re-sampled on every reveal and on every frame of the
          crest's float animation. */}
      <header className="sticky top-0 z-50 border-b border-white/10 bg-black/55">
        <div className="mx-auto flex max-w-[1450px] items-center justify-between gap-2 px-3 py-2 sm:px-5">
          <Link to="/" className="pill min-w-[44px] px-3">‹ <span className="hidden sm:inline">Home</span></Link>
          <div className="min-w-0 text-center">
            <h1 className="poster truncate text-[clamp(1rem,3.2vw,1.65rem)]">{team.name}</h1>
            <p className="poster-label mt-1 text-[7px] text-white/60">{done}/{team.players.length} · {team.region}</p>
          </div>
          <div className="flex items-center gap-1.5">
            {isAdmin && (
              <button type="button" onClick={() => setSearch(arranging ? {} : { arrange: '1' })} className={`pill px-3 ${arranging ? 'border-acid bg-acid text-ink' : ''}`}>
                {arranging ? 'Selesai' : 'Arrange'}
              </button>
            )}
            <button type="button" onClick={() => setConfirmReset(true)} disabled={!done} className="pill px-3 disabled:opacity-35">Reset</button>
          </div>
        </div>
      </header>

      {arranging && (
        <div className="sticky top-[61px] z-40 border-b border-acid/30 bg-[#10100d]/95 px-3 py-2 backdrop-blur-xl">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-center gap-2">
            <span className="poster-label mr-2 text-[8px] text-acid">Drag card / logo untuk pindah</span>
            {selected ? <>
              <button className="pill h-9 min-h-0 px-3" onClick={() => patchSelected({ x: selected.x - 1 })}>←</button>
              <button className="pill h-9 min-h-0 px-3" onClick={() => patchSelected({ y: selected.y - 1 })}>↑</button>
              <button className="pill h-9 min-h-0 px-3" onClick={() => patchSelected({ y: selected.y + 1 })}>↓</button>
              <button className="pill h-9 min-h-0 px-3" onClick={() => patchSelected({ x: selected.x + 1 })}>→</button>
              <button className="pill h-9 min-h-0 px-3" onClick={() => patchSelected({ rotation: selected.rotation - 1 })}>↶</button>
              <button className="pill h-9 min-h-0 px-3" onClick={() => patchSelected({ rotation: selected.rotation + 1 })}>↷</button>
              <button className="pill h-9 min-h-0 px-3" onClick={() => patchSelected({ w: selected.w - 0.5 })}>− size</button>
              <button className="pill h-9 min-h-0 px-3" onClick={() => patchSelected({ w: selected.w + 0.5 })}>+ size</button>
              <button className="pill h-9 min-h-0 px-3" onClick={() => patchSelected({ z: selected.z + 1 })}>Bring front</button>
            </> : <span className="text-xs text-white/45">Pilih satu card</span>}

            {/* Crest controls stay visible: the logo has no selection state, and
                nudging by keyboard-free taps is the only precise option on a
                phone, where dragging a percentage is fiddly. */}
            <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-white/20 sm:block" />
            <span className="poster-label text-[8px] text-white/50">Logo</span>
            <button className="pill h-9 min-h-0 px-3" onClick={() => patchLogo({ x: logoLayout.x - 1 })}>←</button>
            <button className="pill h-9 min-h-0 px-3" onClick={() => patchLogo({ y: logoLayout.y - 1 })}>↑</button>
            <button className="pill h-9 min-h-0 px-3" onClick={() => patchLogo({ y: logoLayout.y + 1 })}>↓</button>
            <button className="pill h-9 min-h-0 px-3" onClick={() => patchLogo({ x: logoLayout.x + 1 })}>→</button>
            <button className="pill h-9 min-h-0 px-3" onClick={() => patchLogo({ w: logoLayout.w - 1 })}>− size</button>
            <button className="pill h-9 min-h-0 px-3" onClick={() => patchLogo({ w: logoLayout.w + 1 })}>+ size</button>
            <button className="pill h-9 min-h-0 px-3" onClick={() => setLogoLayout(DEFAULT_LOGO_LAYOUT)}>Reset logo</button>

            <button className="poster-label rounded-pill bg-acid px-4 py-2.5 text-[8px] text-ink" onClick={async () => { const result = await saveLayouts(team, layouts, logoLayout); setSaveNote(result.ok ? 'Layout tersimpan' : result.error); setTimeout(() => setSaveNote(null), 2200) }}>Simpan layout</button>
            {saveNote && <span className="text-xs text-acid">{saveNote}</span>}
          </div>
        </div>
      )}

      <main ref={stageRef} className="relative px-3 pb-24 pt-5 sm:px-6 md:pt-7">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={team.slug} initial={{ opacity: 0, x: direction * 38 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -direction * 38 }} transition={{ duration: reduced ? 0 : 0.22 }}>
            <AlbumStage team={team} onOpenDetail={setDetailIndex} editing={arranging} layouts={layouts} onLayoutChange={handleLayoutChange} selectedId={selectedId} onSelect={setSelectedId} logoLayout={logoLayout} onLogoLayoutChange={handleLogoLayoutChange} />
          </motion.div>
        </AnimatePresence>
      </main>

      {!arranging && <>
        <button onClick={() => go(-1)} aria-label="Tim sebelumnya" className="pill fixed left-2 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 px-0 md:grid">‹</button>
        <button onClick={() => go(1)} aria-label="Tim berikutnya" className="pill fixed right-2 top-1/2 z-30 hidden h-11 w-11 -translate-y-1/2 px-0 md:grid">›</button>
        <div className="fixed inset-x-0 bottom-0 z-[75] flex justify-center pb-[max(.75rem,env(safe-area-inset-bottom))]"><button onClick={() => setDrawerOpen(true)} className="pill min-w-[150px] bg-black/75">Teams · {teams.length}</button></div>
      </>}

      <TeamDrawer teams={teams} open={drawerOpen} activeSlug={team.slug} onSelect={selectTeam} onClose={() => setDrawerOpen(false)} />
      <PlayerModal team={team} player={detailPlayer} onClose={() => setDetailIndex(null)} />
      <ConfirmDialog open={confirmReset} title={`Reset ${team.shortName}?`} body={`Semua ${done} stiker tim ini akan dilepas. Vote api tidak ikut terhapus.`} confirmLabel="Reset" onConfirm={() => { resetTeam(team.slug); setConfirmReset(false) }} onCancel={() => setConfirmReset(false)} />
    </div>
  )
}
