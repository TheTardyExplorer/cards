import { useState } from 'react'
import type { Game } from '../game/types'
import { latestSavedRound, leaderNames, standings } from '../game/rules'
import { TopBar } from '../components/Chrome'
import { ScoreTable } from '../components/ScoreTable'
import { StandingsList } from '../components/StandingsList'
import { ConfirmDialog } from '../components/Modal'
import { CrownIcon, TrashIcon } from '../components/Icons'
import { formatNameList, pluralize } from '../lib/format'

interface GameSummaryScreenProps {
  game: Game
  onBack: () => void
  onRematch: () => void
  onDelete: () => void
}

export function GameSummaryScreen({
  game,
  onBack,
  onRematch,
  onDelete,
}: GameSummaryScreenProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)
  const rows = standings(game)
  const winners = leaderNames(game)
  const winnerTotal = rows[0]?.total ?? 0
  const lastRound = latestSavedRound(game)
  const isTie = winners.length > 1

  return (
    <>
      <TopBar
        onBack={onBack}
        title="Final scorecard"
        subtitle="Read-only game record"
      />
      <main className="page summary-page">
        <section className="winner-card panel">
          <span className="winner-card__crown">
            <CrownIcon size={56} />
          </span>
          <p className="eyebrow">
            {game.endedEarly ? 'Game ended early' : 'After eleven rounds'}
          </p>
          <h1>
            {isTie ? `${formatNameList(winners)} tie` : `${winners[0]} wins`}
          </h1>
          <p className="winner-card__sub">
            {winnerTotal} points
            {lastRound !== null
              ? ` · ${pluralize(game.rounds.length, 'round')} played`
              : ''}
          </p>
          <div className="winner-card__actions">
            <button type="button" className="btn btn--gold" onClick={onRematch}>
              Rematch
            </button>
            <button type="button" className="btn btn--ghost" onClick={onBack}>
              All games
            </button>
          </div>
        </section>

        {game.endedEarly ? (
          <div className="notice">
            This game was ended early
            {lastRound !== null ? ` after round ${lastRound}` : ''}. It stays in
            Past games as a read-only record.
          </div>
        ) : null}

        <div className="summary-grid">
          <div className="summary-main">
            <div className="section-head">
              <div>
                <p className="eyebrow">Scorecard</p>
                <h2>Every round</h2>
              </div>
              <span className="section-head__count">
                <span className="read-only-pill">Read-only</span>
              </span>
            </div>
            <div className="panel scorecard-panel">
              <ScoreTable game={game} />
            </div>
            <p className="scorecard-legend">
              <span aria-hidden="true">♛</span> dealer &nbsp;·&nbsp; lowest
              total wins
            </p>
          </div>

          <aside className="summary-side">
            <StandingsList game={game} compact />
            <div className="summary-delete">
              <button
                type="button"
                className="text-button text-button--danger"
                onClick={() => setConfirmDelete(true)}
              >
                <TrashIcon size={16} />
                Delete this game
              </button>
              <p>
                Removes it from this device. The scorecard cannot be edited once
                a game is complete.
              </p>
            </div>
          </aside>
        </div>
      </main>

      {confirmDelete ? (
        <ConfirmDialog
          title="Delete this game?"
          message="The final scorecard will be removed from this device permanently. This cannot be undone."
          confirmLabel="Delete game"
          danger
          onCancel={() => setConfirmDelete(false)}
          onConfirm={() => {
            setConfirmDelete(false)
            onDelete()
          }}
        />
      ) : null}
    </>
  )
}
