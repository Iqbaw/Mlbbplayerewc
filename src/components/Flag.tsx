import { memo } from 'react'

type Props = {
  code: string
  className?: string
}

/**
 * ISO-3166 alpha-2 → regional-indicator emoji. Platforms without flag emoji
 * (notably Chrome on Windows) fall back to rendering the two letters, which is
 * still a correct and legible country marker — so no extra fallback is needed.
 * Always paired with the spelled-out country name, and hidden from screen
 * readers because that text carries the meaning.
 */
function FlagImpl({ code, className }: Props) {
  const cc = code.trim().toUpperCase()
  const glyph =
    cc.length === 2
      ? String.fromCodePoint(...[...cc].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65))
      : cc

  return (
    <span className={className} aria-hidden="true">
      {glyph}
    </span>
  )
}

export const Flag = memo(FlagImpl)
