import { useState } from 'react'
import type { Game, PlayerId } from '../game/types'
import {
  MAX_SCORE,
  cardsForRound,
  dealerForRound,
  isRoundScore,
  roundEntry,
  wildNameForRound,
} from '../game/rules'
import { WildCard } from '../components/Badges'
import { PlayerAvatar, TopBar } from '../components/Chrome'
import { CardCalculator } from '../components/CardCalculator'
import { CalculatorIcon } from '../components/Icons'

interface RoundEntryScreenProps {
  game: Game
  round: number
  onSave: (scores: Record<PlayerId, number>) => void
  onCancel: () => void
}

export function RoundEntryScreen({
  game,
  round,
  onSave,
  onCancel,
}: RoundEntryScreenProps) {
  const existing = roundEntry(game, round)
  const [values, setValues] = useState<Record<PlayerId, string>>(() => {
    const initial: Record<PlayerId, string> = {}
    for (const player of game.players) {
      const score = existing?.scores[player.id]
      initial[player.id] = score === undefined ? '' : String(score)
    }
    return initial
  })
  const [openCalculator, setOpenCalculator] = useState<PlayerId | null>(null)

  const dealerId = dealerForRound(game, round)
  const isEditing = existing !== undefined

  const parsedScores: Record<PlayerId, number> = {}
  let allValid = true
  for (const player of game.players) {
    const raw = values[player.id]?.trim() ?? ''
    const value = /^\d{1,3}$/.test(raw) ? Number(raw) : NaN
    if (!isRoundScore(value)) {
      allValid = false
    } else {
      parsedScores[player.id] = value
    }
  }

  const enteredCount = game.players.filter((player) => {
    const raw = values[player.id]?.trim() ?? ''
    return raw.length > 0
  }).length

  function setValue(playerId: PlayerId, value: string) {
    const digits = value.replace(/\D/g, '').slice(0, 3)
    setValues((current) => ({ ...current, [playerId]: digits }))
  }

  function invalidReason(playerId: PlayerId): string | null {
    const raw = values[playerId]?.trim() ?? ''
    if (!raw) return null
    const value = Number(raw)
    if (!isRoundScore(value)) return `Maximum is ${MAX_SCORE}.`
    return null
  }

  function save() {
    if (!allValid) return
    onSave(parsedScores)
  }

  return (
    <>
      <TopBar
        onBack={onCancel}
        title={isEditing ? `Edit round ${round}` : `Round ${round} scores`}
        subtitle={`${cardsForRound(round)} cards · ${wildNameForRound(round)} wild`}
      />
      <main className="page entry-page">
        <section className="entry-head panel">
          <div>
            <p className="eyebrow">
              {isEditing ? 'Correct the scorecard' : 'Enter the hand'}
            </p>
            <h1>Round {round}</h1>
            <p className="entry-head__sub">
              {cardsForRound(round)} cards each · {wildNameForRound(round)} wild
              · wild worth 20
            </p>
          </div>
          <WildCard round={round} />
        </section>

        <p className="entry-hint">
          Enter each player's leftover points. Tap the calculator to total
          individual cards instead.
        </p>

        <div className="panel entry-list">
          {game.players.map((player, index) => {
            const reason = invalidReason(player.id)
            const isDealer = player.id === dealerId
            return (
              <div className="entry-item" key={player.id}>
                <div className="entry-row">
                  <div className="entry-player">
                    <PlayerAvatar
                      name={player.name}
                      index={index}
                      small
                    />
                    <span className="entry-player__text">
                      <span className="entry-player__name">
                        {player.name}
                      </span>
                      {isDealer ? (
                        <span className="entry-player__dealer">Dealing</span>
                      ) : null}
                    </span>
                  </div>

                  <input
                    className={`score-input ${reason ? 'is-invalid' : ''}`}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={3}
                    value={values[player.id] ?? ''}
                    placeholder="—"
                    autoComplete="off"
                    onChange={(event) =>
                      setValue(player.id, event.target.value)
                    }
                    onFocus={(event) => event.currentTarget.select()}
                    aria-label={`${player.name}'s leftover points`}
                    aria-invalid={Boolean(reason)}
                  />

                  <button
                    type="button"
                    className="quick-zero"
                    onClick={() => setValue(player.id, '0')}
                  >
                    <span className="u-visually-hidden">
                      Set {player.name}'s score to{' '}
                    </span>
                    0
                  </button>

                  <button
                    type="button"
                    className={`icon-button icon-button--small calc-toggle ${
                      openCalculator === player.id ? 'is-active' : ''
                    }`}
                    onClick={() =>
                      setOpenCalculator((current) =>
                        current === player.id ? null : player.id,
                      )
                    }
                    aria-label={`Card calculator for ${player.name}`}
                    aria-expanded={openCalculator === player.id}
                  >
                    <CalculatorIcon size={19} />
                  </button>
                </div>

                {reason ? (
                  <p className="field-error entry-error">{reason}</p>
                ) : null}

                {openCalculator === player.id ? (
                  <CardCalculator
                    round={round}
                    onApply={(total) => {
                      setValue(player.id, String(total))
                      setOpenCalculator(null)
                    }}
                    onClose={() => setOpenCalculator(null)}
                  />
                ) : null}
              </div>
            )
          })}
        </div>

        <div className="entry-actions">
          <div className="entry-actions__inner">
            <span className="entry-actions__count">
              {enteredCount} of {game.players.length} entered
            </span>
            <button
              type="button"
              className="btn btn--gold entry-actions__save"
              onClick={save}
              disabled={!allValid}
            >
              {isEditing ? 'Save changes' : 'Save round'}
            </button>
          </div>
        </div>
      </main>
    </>
  )
}
