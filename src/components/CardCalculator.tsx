import { useMemo, useState } from 'react'
import {
  JOKER,
  RANKS,
  cardPoints,
  wildRankForRound,
  type CardRank,
} from '../game/rules'
import { XIcon } from './Icons'

function emptyCounts(): Record<CardRank, number> {
  const counts = {} as Record<CardRank, number>
  for (const rank of RANKS) counts[rank] = 0
  counts[JOKER] = 0
  return counts
}

export function CardCalculator({
  round,
  onApply,
  onClose,
}: {
  round: number
  onApply: (total: number) => void
  onClose: () => void
}) {
  const [counts, setCounts] = useState<Record<CardRank, number>>(emptyCounts)
  const [history, setHistory] = useState<CardRank[]>([])

  const cards = useMemo(
    () => [...RANKS, JOKER] as CardRank[],
    [],
  )

  const totalCards = cards.reduce((sum, rank) => sum + counts[rank], 0)
  const total = cards.reduce(
    (sum, rank) => sum + counts[rank] * cardPoints(rank, round),
    0,
  )

  function addCard(rank: CardRank) {
    setCounts((current) => ({ ...current, [rank]: current[rank] + 1 }))
    setHistory((current) => [...current, rank])
  }

  function undo() {
    const last = history[history.length - 1]
    if (!last) return
    setCounts((current) => ({
      ...current,
      [last]: Math.max(0, current[last] - 1),
    }))
    setHistory((current) => current.slice(0, -1))
  }

  function clear() {
    setCounts(emptyCounts())
    setHistory([])
  }

  return (
    <div className="calc">
      <div className="calc__head">
        <div>
          <strong>Card calculator</strong>
          <span>Tap each leftover card in the hand.</span>
        </div>
        <button
          type="button"
          className="icon-button icon-button--small"
          onClick={onClose}
          aria-label="Close card calculator"
        >
          <XIcon size={18} />
        </button>
      </div>

      <div className="calc__grid">
        {cards.map((rank) => {
          const isJoker = rank === JOKER
          const isWild = !isJoker && rank === wildRankForRound(round)
          const points = cardPoints(rank, round)
          const count = counts[rank]
          return (
            <button
              key={rank}
              type="button"
              className={`calc-card ${isWild ? 'is-wild' : ''} ${
                isJoker ? 'is-joker' : ''
              } ${count > 0 ? 'has-count' : ''}`}
              onClick={() => addCard(rank)}
            >
              <span className="u-visually-hidden">Add card </span>
              <span className="calc-card__rank">
                {isJoker ? '★' : rank}
              </span>
              <span className="calc-card__points">{points} pts</span>
              {isWild ? <span className="calc-card__wild">Wild</span> : null}
              {count > 0 ? (
                <span className="calc-card__count" aria-hidden="true">
                  {count}
                </span>
              ) : null}
            </button>
          )
        })}
      </div>

      <div className="calc__foot">
        <span className="calc__total">
          {totalCards} {totalCards === 1 ? 'card' : 'cards'} ·{' '}
          <strong>{total} pts</strong>
        </span>
        <div className="calc__actions">
          <button
            type="button"
            className="text-button"
            onClick={undo}
            disabled={history.length === 0}
          >
            Undo
          </button>
          <button
            type="button"
            className="text-button"
            onClick={clear}
            disabled={totalCards === 0}
          >
            Clear
          </button>
          <button
            type="button"
            className="btn btn--gold btn--tiny"
            onClick={() => onApply(total)}
          >
            Use {total}
          </button>
        </div>
      </div>
    </div>
  )
}
