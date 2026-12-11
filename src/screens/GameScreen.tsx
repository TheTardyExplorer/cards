import { useState } from 'react'
import type { Game } from '../game/types'
import {
  cardsForRound,
  dealerForRound,
  latestSavedRound,
  playerById,
  playsFirstForRound,
  wildNameForRound,
} from '../game/rules'
import { WildCard } from '../components/Badges'
import { PlayerAvatar, TopBar } from '../components/Chrome'
import { ScoreTable } from '../components/ScoreTable'
import { StandingsList } from '../components/StandingsList'
import { ConfirmDialog, Modal } from '../components/Modal'
import {
  CheckIcon,
  ChevronRightIcon,
  CrownIcon,
  MoreIcon,
  TrashIcon,
  UndoIcon,
  XIcon,
} from '../components/Icons'

interface GameScreenProps {
  game: Game
  onBack: () => void
  onEnterRound: (round: number) => void
  onUndo: () => void
  onChangeDealer: (round: number, playerId: string) => void
  onEndEarly: () => void
  onDelete: () => void
}

type Dialog = 'options' | 'dealer' | 'confirm-undo' | 'confirm-end' | 'confirm-delete' | null

export function GameScreen({
  game,
  onBack,
  onEnterRound,
  onUndo,
  onChangeDealer,
  onEndEarly,
  onDelete,
}: GameScreenProps) {
  const [dialog, setDialog] = useState<Dialog>(null)

  const round = game.currentRound
  const dealer =
    playerById(game, dealerForRound(game, round)) ?? game.players[0]!
  const firstPlayer =
    playerById(game, playsFirstForRound(game, round)) ?? game.players[0]!
  const latest = latestSavedRound(game)

  const enterScores = () => onEnterRound(round)

  return (
    <>
      <TopBar
        onBack={onBack}
        title={`Round ${round} of 11`}
        subtitle="Five Crowns scorecard"
        right={
          <button
            type="button"
            className="icon-button"
            onClick={() => setDialog('options')}
            aria-label="Game options"
          >
            <MoreIcon />
          </button>
        }
      />

      <main className="page game-page">
        <div className="game-layout">
          <aside className="game-rail">
            <section className="round-hero panel" aria-labelledby="round-title">
              <div className="round-hero__copy">
                <p className="eyebrow">Current hand</p>
                <h1 id="round-title">Round {round}</h1>
                <p className="round-hero__sub">
                  {cardsForRound(round)} cards each
                </p>
                <div className="meta-row">
                  <span className="pill pill--gold">
                    {wildNameForRound(round)} wild
                  </span>
                  <span className="pill">20 pts each</span>
                </div>
              </div>
              <WildCard round={round} />
            </section>

            <section className="deal-card panel" aria-label="Dealer">
              <span className="deal-card__icon">
                <CrownIcon size={26} />
              </span>
              <div className="deal-card__copy">
                <p className="eyebrow">Dealing</p>
                <strong>{dealer.name}</strong>
                <span>{firstPlayer.name} plays first</span>
              </div>
              <button
                type="button"
                className="btn btn--tiny btn--ghost"
                onClick={() => setDialog('dealer')}
              >
                Change
              </button>
            </section>

            <div className="rail-actions">
              <button
                type="button"
                className="btn btn--gold btn--full"
                onClick={enterScores}
              >
                Enter round {round} scores
                <ChevronRightIcon size={18} />
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--full"
                onClick={() => setDialog('confirm-undo')}
                disabled={latest === null}
              >
                <UndoIcon size={18} />
                Undo last round
              </button>
              <button
                type="button"
                className="btn btn--ghost btn--full"
                onClick={() => setDialog('options')}
              >
                <MoreIcon size={18} />
                Game options
              </button>
            </div>

            <p className="game-note">
              Scores save automatically on this device.
            </p>
          </aside>

          <section className="game-main" aria-labelledby="scorecard-title">
            <div className="section-head">
              <div>
                <p className="eyebrow">Scorecard</p>
                <h2 id="scorecard-title">Round by round</h2>
              </div>
              <span className="section-head__count">
                Tap a round heading to edit
              </span>
            </div>
            <div className="panel scorecard-panel">
              <ScoreTable
                game={game}
                editable
                onOpenRound={onEnterRound}
              />
            </div>
            <p className="scorecard-legend">
              <span aria-hidden="true">♛</span> dealer &nbsp;·&nbsp; lowest
              total wins after round 11
            </p>
          </section>

          <div className="game-standings">
            <StandingsList game={game} compact />
          </div>
        </div>

        <div className="mobile-actionbar">
          <button
            type="button"
            className="btn btn--gold btn--grow"
            onClick={enterScores}
          >
            Enter round {round} scores
            <ChevronRightIcon size={18} />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => setDialog('confirm-undo')}
            disabled={latest === null}
            aria-label={latest ? `Undo round ${latest}` : 'Undo last round'}
          >
            <UndoIcon />
          </button>
          <button
            type="button"
            className="icon-button"
            onClick={() => setDialog('options')}
            aria-label="Game options"
          >
            <MoreIcon />
          </button>
        </div>
      </main>

      {dialog === 'options' ? (
        <Modal title="Game options" onClose={() => setDialog(null)}>
          <div className="action-list">
            <button
              type="button"
              className="action-button"
              onClick={() => setDialog('dealer')}
            >
              <span className="action-button__icon">
                <CrownIcon size={20} />
              </span>
              <span className="action-button__text">
                <strong>Change dealer</strong>
                <small>Who is dealing round {round}?</small>
              </span>
              <ChevronRightIcon size={18} />
            </button>
            <button
              type="button"
              className="action-button"
              onClick={() => setDialog('confirm-undo')}
              disabled={latest === null}
            >
              <span className="action-button__icon">
                <UndoIcon size={20} />
              </span>
              <span className="action-button__text">
                <strong>Undo last round</strong>
                <small>
                  {latest === null
                    ? 'No rounds entered yet'
                    : `Remove the scores for round ${latest}`}
                </small>
              </span>
              <ChevronRightIcon size={18} />
            </button>
            <button
              type="button"
              className="action-button"
              onClick={() => setDialog('confirm-end')}
            >
              <span className="action-button__icon">
                <CheckIcon size={20} />
              </span>
              <span className="action-button__text">
                <strong>End game early</strong>
                <small>Save the current scores to Past games</small>
              </span>
              <ChevronRightIcon size={18} />
            </button>
            <button
              type="button"
              className="action-button action-button--danger"
              onClick={() => setDialog('confirm-delete')}
            >
              <span className="action-button__icon">
                <TrashIcon size={20} />
              </span>
              <span className="action-button__text">
                <strong>Delete game</strong>
                <small>Remove it from this device permanently</small>
              </span>
              <XIcon size={18} />
            </button>
          </div>
        </Modal>
      ) : null}

      {dialog === 'dealer' ? (
        <Modal
          title={`Who deals round ${round}?`}
          onClose={() => setDialog(null)}
        >
          <p className="u-muted modal-lede">
            The deal rotates clockwise. The player to the dealer's left plays
            first.
          </p>
          <div className="dealer-options">
            {game.players.map((player, index) => {
              const selected = player.id === dealer.id
              return (
                <button
                  key={player.id}
                  type="button"
                  className={`dealer-option ${selected ? 'is-selected' : ''}`}
                  onClick={() => {
                    onChangeDealer(round, player.id)
                    setDialog(null)
                  }}
                >
                  <PlayerAvatar name={player.name} index={index} small />
                  <span>{player.name}</span>
                  {selected ? <CheckIcon size={18} /> : null}
                </button>
              )
            })}
          </div>
        </Modal>
      ) : null}

      {dialog === 'confirm-undo' && latest !== null ? (
        <ConfirmDialog
          title={`Undo round ${latest}?`}
          message={
            <>
              This removes every player's score for round {latest} and returns
              the game to that round. You can enter the scores again afterwards.
            </>
          }
          confirmLabel={`Undo round ${latest}`}
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            setDialog(null)
            onUndo()
          }}
        />
      ) : null}

      {dialog === 'confirm-end' ? (
        <ConfirmDialog
          title="End the game early?"
          message="The current scores will be saved to Past games as a finished game. It becomes read-only, and you can start a rematch afterwards."
          confirmLabel="End game"
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            setDialog(null)
            onEndEarly()
          }}
        />
      ) : null}

      {dialog === 'confirm-delete' ? (
        <ConfirmDialog
          title="Delete this game?"
          message="Every score for this game will be removed from this device. This cannot be undone."
          confirmLabel="Delete game"
          danger
          onCancel={() => setDialog(null)}
          onConfirm={() => {
            setDialog(null)
            onDelete()
          }}
        />
      ) : null}
    </>
  )
}
