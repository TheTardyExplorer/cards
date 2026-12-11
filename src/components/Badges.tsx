import { wildName, wildRankForRound } from '../game/rules'
import { CrownIcon, StarIcon } from './Icons'

export function WildCard({ round }: { round: number }) {
  const rank = wildRankForRound(round)
  return (
    <div
      className="wild-card"
      role="img"
      aria-label={`Wild card for this round: ${wildName(rank)}, worth 20 points`}
    >
      <span className="wild-card__tag">Wild</span>
      <span className="wild-card__rank">{rank}</span>
      <span className="wild-card__footer">
        <StarIcon size={12} />
        <span>20 pts</span>
      </span>
    </div>
  )
}

export function DealerChip({
  name,
  compact = false,
}: {
  name: string
  compact?: boolean
}) {
  return (
    <span className={`dealer-chip ${compact ? 'dealer-chip--compact' : ''}`}>
      <CrownIcon size={compact ? 11 : 13} />
      {compact ? (
        <span className="u-visually-hidden">Dealing: {name}</span>
      ) : (
        <span>{name} deals</span>
      )}
    </span>
  )
}
