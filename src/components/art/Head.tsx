import { memo } from 'react'
import type { TeamColors } from '@/data/types'
import { hairPath, type FaceTraits } from './traits'

type Props = {
  traits: FaceTraits
  colors: TeamColors
  /** Draw the ears/neck stub; the hero render supplies its own neck. */
  neck?: boolean
}

/**
 * The head, drawn once and shared by the card portrait and the landing-page
 * render so a player's face is identical in both. Authored in a fixed space:
 * temples at x 98…202, crown at y 76, chin at y 218.
 */
function HeadImpl({ traits: t, colors, neck = true }: Props) {
  const hair = hairPath(t.hairStyle)
  const isCap = t.hairStyle === 'cap'
  const eyeY = 158
  const browY = 136 + t.brows * 2

  return (
    <g>
      {neck && (
        <>
          <path d="M131,190 L169,190 L169,240 L131,240 Z" fill={t.shadow} />
          <path
            d="M131,190 L169,190 L169,214 C158,224 142,224 131,214 Z"
            fill={t.shadow}
            opacity="0.75"
          />
        </>
      )}

      <g transform={`translate(150 152) scale(${t.jaw} 1) translate(-150 -152)`}>
        <ellipse cx="99" cy="160" rx="8" ry="13" fill={t.skin} />
        <ellipse cx="201" cy="160" rx="8" ry="13" fill={t.skin} />
        <path
          d="M150,84 C182,84 202,110 202,148 C202,190 179,218 150,218 C121,218 98,190 98,148 C98,110 118,84 150,84 Z"
          fill={t.skin}
        />
        <path
          d="M150,84 C121,84 98,110 98,148 C98,190 121,218 150,218 C136,206 128,182 128,150 C128,118 136,96 150,84 Z"
          fill="#000"
          opacity="0.07"
        />

        {t.facialHair !== 'none' && (
          <path
            d="M112,166 C114,204 130,220 150,220 C170,220 186,204 188,166 C182,196 168,206 150,206 C132,206 118,196 112,166 Z"
            fill={t.hair}
            opacity={t.facialHair === 'stubble' ? 0.3 : 0.85}
          />
        )}
        {t.facialHair === 'goatee' && (
          <path
            d="M138,192 C142,206 158,206 162,192 C160,204 156,210 150,210 C144,210 140,204 138,192 Z"
            fill={t.hair}
          />
        )}

        <g fill={t.hair}>
          {t.brows === 0 && (
            <>
              <rect x="118" y={browY} width="26" height="6" rx="3" />
              <rect x="156" y={browY} width="26" height="6" rx="3" />
            </>
          )}
          {t.brows === 1 && (
            <>
              <path d={`M118,${browY + 6} L144,${browY} L144,${browY + 6} Z`} />
              <path d={`M182,${browY + 6} L156,${browY} L156,${browY + 6} Z`} />
            </>
          )}
          {t.brows === 2 && (
            <>
              <path
                d={`M118,${browY + 5} Q131,${browY - 4} 144,${browY + 3} L144,${browY + 8} Q131,${browY + 2} 118,${browY + 10} Z`}
              />
              <path
                d={`M182,${browY + 5} Q169,${browY - 4} 156,${browY + 3} L156,${browY + 8} Q169,${browY + 2} 182,${browY + 10} Z`}
              />
            </>
          )}
        </g>

        <g transform={`rotate(${t.eyeTilt} 129 ${eyeY})`}>
          <rect x="120" y={eyeY - 4} width="19" height="8" rx="4" fill="#15121C" />
          <circle cx="133" cy={eyeY - 1} r="1.8" fill="#fff" opacity="0.9" />
        </g>
        <g transform={`rotate(${-t.eyeTilt} 171 ${eyeY})`}>
          <rect x="161" y={eyeY - 4} width="19" height="8" rx="4" fill="#15121C" />
          <circle cx="174" cy={eyeY - 1} r="1.8" fill="#fff" opacity="0.9" />
        </g>

        <path d="M148,176 L154,188 L143,188 Z" fill={t.shadow} opacity="0.6" />
        <rect x="139" y="196" width="22" height="4.5" rx="2.2" fill={t.shadow} />

        <g fill={isCap ? colors.secondary : t.hair}>
          {hair.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
        {isCap && <rect x="142" y="86" width="16" height="46" fill={colors.primary} />}
      </g>

      {t.headset && (
        <g>
          <path
            d="M92,152 C92,104 118,76 150,76 C182,76 208,104 208,152"
            fill="none"
            stroke="#101018"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <rect x="80" y="142" width="26" height="44" rx="10" fill="#101018" />
          <rect x="194" y="142" width="26" height="44" rx="10" fill="#101018" />
          <rect x="86" y="152" width="6" height="24" rx="3" fill={colors.accent} />
          <rect x="208" y="152" width="6" height="24" rx="3" fill={colors.accent} />
        </g>
      )}
    </g>
  )
}

export const Head = memo(HeadImpl)
