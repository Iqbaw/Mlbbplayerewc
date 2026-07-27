import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ABSOLUTE_ADMIN_EMAIL } from '@/lib/supabase'
import { normaliseImage } from '@/lib/photos'
import { defaultLayout } from '@/lib/layout'
import { ROLES, type LandingSettings, type Player, type Role, type Team } from '@/data/types'
import { DEFAULT_LANDING_SETTINGS } from '@/data/types'
import { useAdminStore, supabaseConfigured } from '@/store/useAdminStore'
import { useContentStore } from '@/store/useContentStore'
import { PosterBackdrop } from '@/components/art/PosterBackdrop'
import { TeamMark } from '@/components/art/TeamMark'

const ACCEPT_IMAGE = 'image/png,image/webp,image/jpeg,image/avif'
const ACCEPT_PLAYER_IMAGE = 'image/png,image/webp'

export default function Admin() {
  const { ready, isAdmin, session, error, initialize, signInWithPassword, sendMagicLink, signOut } =
    useAdminStore()
  const { teams, hydrate } = useContentStore()
  const [email, setEmail] = useState(ABSOLUTE_ADMIN_EMAIL)
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [sent, setSent] = useState(false)

  useEffect(() => {
    void initialize()
    void hydrate()
  }, [initialize, hydrate])

  const submitLogin = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    await signInWithPassword(email, password)
    setPassword('')
    setSubmitting(false)
  }

  if (!ready) return <AdminShell><p className="animate-pulse text-white/60">Memeriksa sesi admin…</p></AdminShell>

  if (!supabaseConfigured) {
    return (
      <AdminShell>
        <h1 className="poster text-4xl text-acid">Database belum aktif</h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/65">
          Isi environment <code>VITE_SUPABASE_URL</code> dan <code>VITE_SUPABASE_ANON_KEY</code>,
          lalu jalankan migration di <code>supabase/migrations</code>. UI publik tetap memakai data
          fallback dan semua operasi admin tetap terkunci.
        </p>
      </AdminShell>
    )
  }

  if (!isAdmin) {
    return (
      <AdminShell>
        <div className="w-full max-w-md rounded-3xl border border-white/12 bg-white/[0.04] p-6 sm:p-8">
          <p className="poster-label text-[9px] text-acid">Secure admin access</p>
          <h1 className="poster mt-2 text-4xl text-white">Login admin</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/60">
            Masuk dengan email &amp; password admin. Hanya{' '}
            <strong className="text-white">{ABSOLUTE_ADMIN_EMAIL}</strong> yang mendapat role admin;
            semua mutasi tetap diverifikasi ulang oleh RLS.
          </p>

          <form onSubmit={submitLogin} className="mt-6 space-y-3">
            <label className="block">
              <span className="poster-label text-[8px] text-white/50">Email</span>
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-white/12 bg-black/25 px-3 py-3 text-sm text-white placeholder:text-white/30"
                placeholder="email@domain.com"
              />
            </label>
            <label className="block">
              <span className="poster-label text-[8px] text-white/50">Password</span>
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="mt-1 w-full rounded-xl border border-white/12 bg-black/25 px-3 py-3 text-sm text-white placeholder:text-white/30"
                placeholder="••••••••"
              />
            </label>
            <button
              type="submit"
              disabled={submitting}
              className="poster-label w-full rounded-pill bg-acid px-5 py-4 text-[10px] text-ink disabled:opacity-60"
            >
              {submitting ? 'Memproses…' : 'Masuk'}
            </button>
          </form>

          {session && (
            <p className="mt-3 rounded-xl border border-sun/30 bg-sun/10 p-3 text-xs text-sun">
              Sesi {session.user.email} bukan admin mutlak.{' '}
              <button type="button" onClick={() => void signOut()} className="underline">
                Keluar
              </button>
            </p>
          )}
          {error && <p className="mt-3 text-xs text-sun">{error}</p>}

          <div className="mt-6 border-t border-white/10 pt-4">
            <p className="text-[11px] text-white/40">Lupa password?</p>
            <button
              type="button"
              onClick={async () => setSent(await sendMagicLink(ABSOLUTE_ADMIN_EMAIL))}
              className="mt-1 text-xs text-acid underline underline-offset-4"
            >
              Kirim magic link ke email admin
            </button>
            {sent && <p className="mt-2 text-xs text-[#8EFFB1]">Link terkirim. Cek inbox email admin.</p>}
          </div>
        </div>
      </AdminShell>
    )
  }

  return <Dashboard teams={teams} onSignOut={() => void signOut()} />
}

function AdminShell({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-dvh-screen place-items-center bg-ink p-5 text-white">
      <Link to="/" className="pill fixed left-4 top-4">← Home</Link>
      {children}
    </main>
  )
}

function Dashboard({ teams, onSignOut }: { teams: Team[]; onSignOut: () => void }) {
  const [activeSlug, setActiveSlug] = useState(teams[0]?.slug ?? '')
  const active = teams.find((team) => team.slug === activeSlug) ?? teams[0]
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!teams.some((team) => team.slug === activeSlug)) setActiveSlug(teams[0]?.slug ?? '')
  }, [teams, activeSlug])

  return (
    <main className="min-dvh-screen bg-ink pb-20 text-white">
      <header className="sticky top-0 z-50 border-b border-white/10 bg-ink/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
          <Link to="/" className="pill px-3">←</Link>
          <div className="mr-auto">
            <p className="poster-label text-[8px] text-acid">Absolute admin</p>
            <h1 className="poster text-2xl">Album CMS</h1>
          </div>
          {active && <Link to={`/album/${active.slug}?arrange=1`} className="pill">Atur layout</Link>}
          <button type="button" onClick={onSignOut} className="pill">Keluar</button>
        </div>
      </header>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 pt-6 lg:grid-cols-[250px_1fr]">
        <aside>
          <AddTeam onCreated={setActiveSlug} />
          <nav className="mt-4 space-y-2">
            {teams.map((team) => (
              <button
                key={team.slug}
                type="button"
                onClick={() => setActiveSlug(team.slug)}
                className={`flex w-full items-center gap-3 rounded-2xl border p-3 text-left ${
                  active?.slug === team.slug ? 'border-acid bg-acid/10' : 'border-white/10 bg-white/[0.03]'
                }`}
              >
                <TeamMark team={team} className="h-10 w-10 shrink-0" />
                <span className="min-w-0">
                  <span className="display block truncate text-lg">{team.shortName}</span>
                  <span className="text-[10px] text-white/45">{team.players.length} pemain</span>
                </span>
              </button>
            ))}
          </nav>
        </aside>

        <section className="space-y-6">
          {notice && <p className="rounded-xl border border-acid/30 bg-acid/10 p-3 text-xs text-acid">{notice}</p>}
          <LandingEditor setNotice={setNotice} />
          {active && <TeamEditor key={active.slug} team={active} setNotice={setNotice} />}
        </section>
      </div>
    </main>
  )
}

const LANDING_STYLES: { value: LandingSettings['style']; label: string }[] = [
  { value: 'poster', label: 'Poster (default)' },
  { value: 'solid', label: 'Warna solid' },
  { value: 'gradient', label: 'Gradient' },
  { value: 'image', label: 'Gambar' },
]

/**
 * Landing backdrop controls, with a live preview.
 *
 * The preview renders the very same `PosterBackdrop` the public poster uses, so
 * what an admin approves here is exactly what ships — no second implementation
 * to drift out of sync.
 */
function LandingEditor({ setNotice }: { setNotice: (value: string | null) => void }) {
  const settings = useContentStore((state) => state.settings)
  const saveSettings = useContentStore((state) => state.saveSettings)
  const uploadAsset = useContentStore((state) => state.uploadAsset)
  const [draft, setDraft] = useState<LandingSettings>(settings)
  const [dirty, setDirty] = useState(false)
  const imageInput = useRef<HTMLInputElement>(null)

  // Adopt server state until the admin starts editing, so a fresh hydrate does
  // not silently overwrite unsaved work.
  useEffect(() => {
    if (!dirty) setDraft(settings)
  }, [settings, dirty])

  const patch = (next: Partial<LandingSettings>) => {
    setDirty(true)
    setDraft((value) => ({ ...value, ...next }))
  }

  const pickImage = async (file?: File) => {
    if (!file) return
    setNotice('Mengupload background landing…')
    const result = await uploadAsset('team-backgrounds', 'landing', file)
    if (!result.ok || !result.value) {
      setNotice(result.ok ? 'Upload gagal.' : result.error)
      return
    }
    patch({ imageUrl: result.value, style: 'image' })
    setNotice('Gambar terupload. Klik "Simpan background" untuk menerapkan.')
  }

  const save = async () => {
    const result = await saveSettings(draft)
    if (result.ok) setDirty(false)
    setNotice(result.ok ? 'Background landing tersimpan.' : result.error)
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5">
      <div className="flex items-center justify-between">
        <h2 className="poster text-2xl">Background landing</h2>
        {dirty && <span className="label text-sun">Belum disimpan</span>}
      </div>

      <div className="mt-4 grid gap-5 lg:grid-cols-[1fr_320px]">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block sm:col-span-2">
            <span className="poster-label text-[8px] text-white/50">Style</span>
            <select
              value={draft.style}
              onChange={(e) => patch({ style: e.target.value as LandingSettings['style'] })}
              className="mt-1 w-full rounded-xl border border-white/12 bg-ink px-3 py-2.5 text-sm"
            >
              {LANDING_STYLES.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>

          {([
            ['colorField', 'Warna dasar'],
            ['colorPanel', 'Warna panel / gradient'],
            ['colorAccent', 'Warna aksen'],
          ] as const).map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-white/60">
              {label}
              <input
                type="color"
                value={draft[key]}
                onChange={(e) => patch({ [key]: e.target.value } as Partial<LandingSettings>)}
                className="ml-auto h-7 w-10"
              />
            </label>
          ))}

          <label className="block sm:col-span-2">
            <span className="poster-label text-[8px] text-white/50">
              Gelapkan background · {Math.round(draft.overlay * 100)}%
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={draft.overlay}
              onChange={(e) => patch({ overlay: Number(e.target.value) })}
              className="mt-2 w-full accent-acid"
            />
          </label>

          <div className="flex flex-wrap gap-2 sm:col-span-2">
            <button type="button" onClick={() => imageInput.current?.click()} className="pill">
              Upload gambar
            </button>
            {draft.imageUrl && (
              <button type="button" onClick={() => patch({ imageUrl: undefined, style: 'poster' })} className="pill">
                Hapus gambar
              </button>
            )}
            <button
              type="button"
              onClick={() => { setDirty(true); setDraft(DEFAULT_LANDING_SETTINGS) }}
              className="pill"
            >
              Reset default
            </button>
            <button
              type="button"
              onClick={save}
              className="poster-label rounded-pill bg-acid px-5 py-3 text-[9px] text-ink"
            >
              Simpan background
            </button>
            <input
              ref={imageInput}
              type="file"
              accept={ACCEPT_IMAGE}
              className="sr-only"
              onChange={(e: ChangeEvent<HTMLInputElement>) => void pickImage(e.target.files?.[0])}
            />
          </div>
        </div>

        <div>
          <p className="poster-label mb-2 text-[8px] text-white/50">Preview</p>
          <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-white/12">
            <PosterBackdrop settings={draft} />
            <div className="absolute inset-0 flex flex-col justify-center px-4">
              <p className="poster-label text-[6px] text-white/90">MLBB Esports World Cup</p>
              <p className="poster text-[clamp(1.1rem,3vw,1.9rem)] leading-[0.95] text-white">
                Player<br />Album
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function AddTeam({ onCreated }: { onCreated: (slug: string) => void }) {
  const addTeam = useContentStore((state) => state.addTeam)
  const [open, setOpen] = useState(false)
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const slug = String(form.get('slug') ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    const result = await addTeam({
      slug,
      name: String(form.get('name') ?? ''),
      shortName: String(form.get('shortName') ?? ''),
      region: String(form.get('region') ?? 'INTERNATIONAL'),
      colors: { primary: '#3B82F6', secondary: '#0F172A', accent: '#FFFFFF' },
    })
    if (result.ok) { onCreated(slug); setOpen(false) }
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="poster-label w-full rounded-2xl bg-acid px-4 py-3 text-[9px] text-ink">+ Team baru</button>
  return (
    <form onSubmit={submit} className="space-y-2 rounded-2xl border border-white/12 bg-white/[0.04] p-3">
      <Input name="name" placeholder="Nama team" required />
      <Input name="shortName" placeholder="Kode (ONIC)" required />
      <Input name="slug" placeholder="slug-team" required />
      <Input name="region" placeholder="Region" required />
      <button className="w-full rounded-xl bg-acid px-3 py-2 text-xs font-bold text-ink">Buat team</button>
    </form>
  )
}

function TeamEditor({ team, setNotice }: { team: Team; setNotice: (value: string | null) => void }) {
  const saveTeam = useContentStore((state) => state.saveTeam)
  const uploadAsset = useContentStore((state) => state.uploadAsset)
  const [draft, setDraft] = useState(team)
  const logoInput = useRef<HTMLInputElement>(null)
  const bgInput = useRef<HTMLInputElement>(null)

  const patchAsset = async (kind: 'logo' | 'background', file?: File) => {
    if (!file) return
    setNotice('Mengupload…')
    const result = await uploadAsset(kind === 'logo' ? 'team-logos' : 'team-backgrounds', team.slug, file)
    if (!result.ok || !result.value) { setNotice(result.ok ? 'Upload gagal.' : result.error); return }
    const next = kind === 'logo'
      ? { ...draft, crest: result.value }
      : { ...draft, backgroundUrl: result.value, backgroundStyle: 'image' as const }
    setDraft(next)
    const saved = await saveTeam(next)
    setNotice(saved.ok ? `${kind === 'logo' ? 'Logo' : 'Background'} tersimpan.` : saved.error)
  }

  const save = async () => {
    const result = await saveTeam(draft)
    setNotice(result.ok ? 'Pengaturan team tersimpan.' : result.error)
  }

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5">
        <div className="flex flex-wrap items-center gap-4">
          <TeamMark team={draft} className="h-24 w-24" />
          <div className="min-w-[240px] flex-1 grid gap-3 sm:grid-cols-2">
            <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} aria-label="Nama team" />
            <Input value={draft.shortName} onChange={(e) => setDraft({ ...draft, shortName: e.target.value })} aria-label="Kode team" />
            <Input value={draft.region} onChange={(e) => setDraft({ ...draft, region: e.target.value })} aria-label="Region" />
            <select value={draft.backgroundStyle ?? 'shards'} onChange={(e) => setDraft({ ...draft, backgroundStyle: e.target.value as Team['backgroundStyle'] })} className="rounded-xl border border-white/12 bg-ink px-3 py-2.5 text-sm">
              <option value="shards">Shards</option><option value="ribbons">Ribbons</option><option value="solid">Solid</option><option value="image">Gambar</option>
            </select>
            {(['primary', 'secondary', 'accent'] as const).map((color) => (
              <label key={color} className="flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2 text-xs text-white/60">
                {color}<input type="color" value={draft.colors[color]} onChange={(e) => setDraft({ ...draft, colors: { ...draft.colors, [color]: e.target.value } })} className="ml-auto h-7 w-10" />
              </label>
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" onClick={() => logoInput.current?.click()} className="pill">Upload logo</button>
          <button type="button" onClick={() => bgInput.current?.click()} className="pill">Ganti background</button>
          <button type="button" onClick={save} className="poster-label rounded-pill bg-acid px-5 py-3 text-[9px] text-ink">Simpan team</button>
          <input ref={logoInput} type="file" accept="image/png,image/webp,image/svg+xml" className="sr-only" onChange={(e) => void patchAsset('logo', e.target.files?.[0])} />
          <input ref={bgInput} type="file" accept={ACCEPT_IMAGE} className="sr-only" onChange={(e) => void patchAsset('background', e.target.files?.[0])} />
        </div>
      </div>

      <PlayerManager team={team} setNotice={setNotice} />
    </div>
  )
}

function PlayerManager({ team, setNotice }: { team: Team; setNotice: (value: string | null) => void }) {
  const addPlayer = useContentStore((state) => state.addPlayer)
  const savePlayer = useContentStore((state) => state.savePlayer)
  const removePlayer = useContentStore((state) => state.removePlayer)
  const uploadAsset = useContentStore((state) => state.uploadAsset)

  const upload = async (player: Player, file?: File) => {
    if (!file) return
    setNotice(`Memproses ${player.ign}…`)
    try {
      const normalized = await normaliseImage(file)
      if (!normalized.hasTransparency) {
        setNotice('Foto pemain harus PNG/WebP transparan agar kepala bisa menembus border.')
        return
      }
      const ready = new File([normalized.blob], `${player.id}.webp`, { type: normalized.blob.type })
      const result = await uploadAsset('player-images', player.id, ready)
      if (!result.ok || !result.value) { setNotice(result.ok ? 'Upload gagal.' : result.error); return }
      const saved = await savePlayer(team, { ...player, image: result.value })
      setNotice(saved.ok ? `Foto ${player.ign} tersimpan.` : saved.error)
    } catch (error) {
      setNotice(error instanceof Error ? error.message : 'Gambar tidak bisa diproses.')
    }
  }

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (team.players.length >= 17) {
      setNotice('Maksimum 17 player card per team agar komposisi tetap rapi.')
      return
    }
    const form = new FormData(event.currentTarget)
    const ign = String(form.get('ign') ?? '').trim()
    const id = `${team.slug}-${ign.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`
    const player: Player = {
      id, ign, realName: String(form.get('realName') ?? ''), role: String(form.get('role')) as Role,
      jerseyNumber: Number(form.get('number') ?? 0), country: '', countryCode: 'XX', signatureHeroes: [],
      image: `seed:${id}`, layout: defaultLayout(team.players.length, team.slug, id), quality: 'verified',
    }
    const result = await addPlayer(team, player)
    setNotice(result.ok ? `${ign} ditambahkan.` : result.error)
    if (result.ok) event.currentTarget.reset()
  }

  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.035] p-5">
      <div className="flex items-center justify-between"><h2 className="poster text-2xl">Player cards</h2><span className="label text-white/45">{team.players.length} kartu</span></div>
      <form onSubmit={submit} className="mt-4 grid gap-2 sm:grid-cols-5">
        <Input name="ign" placeholder="IGN" required /><Input name="realName" placeholder="Nama asli" />
        <select name="role" className="rounded-xl border border-white/12 bg-ink px-3 py-2 text-sm">{ROLES.map((role) => <option key={role}>{role}</option>)}</select>
        <Input name="number" type="number" placeholder="Nomor" />
        <button className="rounded-xl bg-acid px-3 py-2 text-xs font-bold text-ink">+ Tambah card</button>
      </form>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {team.players.map((player) => (
          <div key={player.id} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-black/20 p-3">
            {/^(https?:|\/)/.test(player.image) ? <img src={player.image} alt="" className="h-16 w-14 rounded-xl object-contain" /> : <div className="grid h-16 w-14 place-items-center rounded-xl bg-white/10 text-xl">👤</div>}
            <div className="min-w-0 flex-1"><p className="display truncate text-lg">{player.ign}</p><p className="text-[10px] text-white/45">{player.role} · #{player.jerseyNumber}</p></div>
            <label className="cursor-pointer rounded-full bg-white/10 px-2 py-1.5 text-[9px] font-bold hover:bg-acid hover:text-ink">Foto<input type="file" accept={ACCEPT_PLAYER_IMAGE} className="sr-only" onChange={(e: ChangeEvent<HTMLInputElement>) => void upload(player, e.target.files?.[0])} /></label>
            <button type="button" onClick={async () => { const result = await removePlayer(team, player.id); setNotice(result.ok ? `${player.ign} dihapus.` : result.error) }} className="grid h-8 w-8 place-items-center rounded-full text-magenta hover:bg-magenta hover:text-white">×</button>
          </div>
        ))}
      </div>
    </div>
  )
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`min-w-0 rounded-xl border border-white/12 bg-black/20 px-3 py-2.5 text-sm text-white placeholder:text-white/30 ${props.className ?? ''}`} />
}
