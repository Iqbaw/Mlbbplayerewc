import { Component, type ErrorInfo, type ReactNode } from 'react'

type Props = { children: ReactNode }
type State = { error: Error | null; info: string | null }

/**
 * App-wide safety net. A render/commit error anywhere below this boundary is
 * caught and shown as a readable message instead of collapsing the whole page
 * to the bare (near-black) document background. Without it, any uncaught
 * exception unmounts the tree and the user is left staring at a blank screen.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, info: null }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    this.setState({ error, info: info.componentStack ?? null })
    // Keep a trace in the console for anyone with devtools open.
    console.error('[ErrorBoundary]', error, info.componentStack)
  }

  private reset = () => {
    this.setState({ error: null, info: null })
    if (typeof window !== 'undefined') window.location.assign('/')
  }

  render(): ReactNode {
    const { error, info } = this.state
    if (!error) return this.props.children

    return (
      <main className="grid min-h-[100dvh] place-items-center bg-ink p-6 text-white">
        <div className="w-full max-w-lg rounded-3xl border border-white/12 bg-white/[0.04] p-6 text-center sm:p-8">
          <p className="poster-label text-[9px] text-magenta">Terjadi kesalahan</p>
          <h1 className="poster mt-2 text-3xl text-white">Halaman gagal dimuat</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/65">
            Ada error tak terduga saat menampilkan halaman ini. Coba muat ulang. Jika masih terjadi,
            laporkan pesan di bawah.
          </p>
          <pre className="mt-4 max-h-40 overflow-auto rounded-xl bg-black/40 p-3 text-left text-[11px] leading-relaxed text-white/70">
            {error.message}
            {info ? `\n${info}` : ''}
          </pre>
          <button
            type="button"
            onClick={this.reset}
            className="poster-label mt-5 rounded-pill bg-acid px-6 py-3 text-[10px] text-ink"
          >
            Muat ulang
          </button>
        </div>
      </main>
    )
  }
}
