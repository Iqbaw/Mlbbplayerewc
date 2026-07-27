import type { Team } from '@/data/types'
import { TeamCrest } from './TeamCrest'

export function TeamMark({ team, className }: { team: Team; className?: string }) {
  const isAsset = /^(https?:\/\/|\/|blob:|data:)/.test(team.crest)
  if (isAsset) {
    return (
      <img
        src={team.crest}
        alt={`Logo ${team.name}`}
        className={`object-contain drop-shadow-[0_18px_34px_rgba(0,0,0,0.42)] ${className ?? ''}`}
      />
    )
  }
  return (
    <TeamCrest
      seed={team.crest || team.slug}
      label={team.shortName}
      colors={team.colors}
      decorative
      className={className}
    />
  )
}
