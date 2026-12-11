import { useState, type FormEvent } from 'react'
import type { Player } from '../game/types'
import {
  LAST_ROUND,
  MAX_PLAYERS,
  MIN_PLAYERS,
  roundOptionLabel,
} from '../game/rules'
import { makeId } from '../game/store'
import { TopBar } from '../components/Chrome'
import {
  ArrowDownIcon,
  ArrowUpIcon,
  PlusIcon,
  TrashIcon,
} from '../components/Icons'

interface SetupScreenProps {
  mode: 'new' | 'rematch'
  initialPlayers?: Player[]
  initialDealerId?: string | null
  willArchive: boolean
  onStart: (
    players: Player[],
    startRound: number,
    dealerId: string,
  ) => void
  onCancel: () => void
}

interface Draft {
  players: Player[]
  dealerId: string
}

function blankPlayer(): Player {
  return { id: makeId('player'), name: '' }
}

function createDraft(
  initialPlayers: Player[] | undefined,
  initialDealerId: string | null | undefined,
): Draft {
  const players =
    initialPlayers && initialPlayers.length >= MIN_PLAYERS
      ? initialPlayers.map((player) => ({ ...player }))
      : [blankPlayer(), blankPlayer()]
  const preferred =
    initialDealerId &&
    players.some((player) => player.id === initialDealerId)
      ? initialDealerId
      : (players[0]?.id ?? '')
  return { players, dealerId: preferred }
}

export function SetupScreen({
  mode,
  initialPlayers,
  initialDealerId,
  willArchive,
  onStart,
  onCancel,
}: SetupScreenProps) {
  const [draft, setDraft] = useState<Draft>(() =>
    createDraft(initialPlayers, initialDealerId),
  )
  const [startRound, setStartRound] = useState(1)
  const [submitted, setSubmitted] = useState(false)
  const [touched, setTouched] = useState<Record<string, boolean>>({})

  const { players, dealerId } = draft

  const trimmedNames = players.map((player) => player.name.trim())
  const nameCounts = new Map<string, number>()
  for (const name of trimmedNames) {
    const key = name.toLowerCase()
    if (!key) continue
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1)
  }

  const errors = new Map<string, string>()
  players.forEach((player, index) => {
    const name = trimmedNames[index] ?? ''
    if (!name) {
      errors.set(player.id, 'Enter a name.')
    } else if ((nameCounts.get(name.toLowerCase()) ?? 0) > 1) {
      errors.set(player.id, 'Names must be unique.')
    }
  })

  const canStart =
    players.length >= MIN_PLAYERS && players.length <= MAX_PLAYERS && errors.size === 0

  function updatePlayers(updater: (current: Player[]) => Player[]) {
    setDraft((current) => {
      const nextPlayers = updater(current.players)
      const nextDealer = nextPlayers.some(
        (player) => player.id === current.dealerId,
      )
        ? current.dealerId
        : (nextPlayers[0]?.id ?? '')
      return { players: nextPlayers, dealerId: nextDealer }
    })
  }

  function updateName(playerId: string, name: string) {
    updatePlayers((current) =>
      current.map((player) =>
        player.id === playerId ? { ...player, name } : player,
      ),
    )
  }

  function movePlayer(index: number, direction: -1 | 1) {
    updatePlayers((current) => {
      const target = index + direction
      if (target < 0 || target >= current.length) return current
      const next = [...current]
      const player = next[index]
      const other = next[target]
      if (!player || !other) return current
      next[index] = other
      next[target] = player
      return next
    })
  }

  function removePlayer(playerId: string) {
    if (players.length <= MIN_PLAYERS) return
    updatePlayers((current) => current.filter((player) => player.id !== playerId))
  }

  function addPlayer() {
    if (players.length >= MAX_PLAYERS) return
    updatePlayers((current) => [...current, blankPlayer()])
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSubmitted(true)
    if (!canStart) return
    onStart(
      players.map((player) => ({ ...player, name: player.name.trim() })),
      startRound,
      dealerId,
    )
  }

  const dealerName =
    trimmedNames[players.findIndex((player) => player.id === dealerId)] ||
    'the first player'

  return (
    <>
      <TopBar
        onBack={onCancel}
        title={mode === 'rematch' ? 'Rematch' : 'New game'}
        subtitle="Set the table"
      />
      <main className="page setup-page">
        <form onSubmit={handleSubmit} noValidate>
          <header className="setup-head">
            <p className="eyebrow">Game setup</p>
            <h1>
              {mode === 'rematch' ? 'Run it back.' : 'Who is playing?'}
            </h1>
            <p className="setup-head__lede">
              Add everyone in seating order. The deal moves clockwise from the
              first dealer.
            </p>
          </header>

          {willArchive ? (
            <div className="notice notice--warning">
              Starting a new game will finish your current game and save it in
              Past games as ended early.
            </div>
          ) : null}

          <section className="panel setup-panel" aria-labelledby="players-title">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Roster</p>
                <h2 id="players-title">Players</h2>
              </div>
              <span className="pill pill--muted">
                {players.length} / {MAX_PLAYERS}
              </span>
            </div>

            <div className="setup-players">
              {players.map((player, index) => {
                const error = errors.get(player.id)
                const showError = Boolean(error) && (submitted || touched[player.id])
                return (
                  <div className="setup-player" key={player.id}>
                    <span className="setup-player__number" aria-hidden="true">
                      {index + 1}
                    </span>
                    <label className="u-visually-hidden" htmlFor={player.id}>
                      Player {index + 1} name
                    </label>
                    <input
                      id={player.id}
                      className={`text-input ${showError ? 'is-invalid' : ''}`}
                      value={player.name}
                      placeholder={`Player ${index + 1}`}
                      maxLength={40}
                      autoComplete="off"
                      onChange={(event) =>
                        updateName(player.id, event.target.value)
                      }
                      onBlur={() =>
                        setTouched((current) => ({
                          ...current,
                          [player.id]: true,
                        }))
                      }
                      aria-invalid={showError}
                      aria-describedby={
                        showError ? `${player.id}-error` : undefined
                      }
                    />
                    <div className="setup-player__controls">
                      <button
                        type="button"
                        className="icon-button icon-button--small"
                        onClick={() => movePlayer(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move ${player.name || `player ${index + 1}`} up`}
                      >
                        <ArrowUpIcon size={18} />
                      </button>
                      <button
                        type="button"
                        className="icon-button icon-button--small"
                        onClick={() => movePlayer(index, 1)}
                        disabled={index === players.length - 1}
                        aria-label={`Move ${player.name || `player ${index + 1}`} down`}
                      >
                        <ArrowDownIcon size={18} />
                      </button>
                      <button
                        type="button"
                        className="icon-button icon-button--small icon-button--danger"
                        onClick={() => removePlayer(player.id)}
                        disabled={players.length <= MIN_PLAYERS}
                        aria-label={`Remove ${player.name || `player ${index + 1}`}`}
                      >
                        <TrashIcon size={17} />
                      </button>
                    </div>
                    {showError ? (
                      <p className="field-error" id={`${player.id}-error`}>
                        {error}
                      </p>
                    ) : null}
                  </div>
                )
              })}
            </div>

            <button
              type="button"
              className="btn btn--ghost btn--full setup-add"
              onClick={addPlayer}
              disabled={players.length >= MAX_PLAYERS}
            >
              <PlusIcon size={18} />
              Add player
            </button>
            {players.length > 7 ? (
              <p className="setup-note">
                With 8 or more players, combine a second Five Crowns set so
                there are enough cards. The scorecard handles the rest.
              </p>
            ) : null}
          </section>

          <section className="panel setup-panel" aria-labelledby="settings-title">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">Table settings</p>
                <h2 id="settings-title">First deal</h2>
              </div>
            </div>

            <div className="setup-settings">
              <div className="field">
                <label htmlFor="start-round">Starting round</label>
                <select
                  id="start-round"
                  className="select-input"
                  value={startRound}
                  onChange={(event) =>
                    setStartRound(Number(event.target.value))
                  }
                >
                  {Array.from({ length: LAST_ROUND }, (_, index) => {
                    const round = index + 1
                    return (
                      <option key={round} value={round}>
                        {roundOptionLabel(round)}
                      </option>
                    )
                  })}
                </select>
                {startRound > 1 ? (
                  <p className="field-hint">
                    Rounds 1–{startRound - 1} are skipped, and running totals
                    start at round {startRound}.
                  </p>
                ) : null}
              </div>

              <div className="field">
                <label htmlFor="dealer">Dealer for round {startRound}</label>
                <select
                  id="dealer"
                  className="select-input"
                  value={dealerId}
                  onChange={(event) =>
                    setDraft((current) => ({
                      ...current,
                      dealerId: event.target.value,
                    }))
                  }
                >
                  {players.map((player, index) => (
                    <option key={player.id} value={player.id}>
                      {trimmedNames[index] || `Player ${index + 1}`}
                    </option>
                  ))}
                </select>
                <p className="field-hint">
                  {dealerName} deals first; the player to their left plays
                  first.
                </p>
              </div>
            </div>
          </section>

          <div className="setup-actions">
            <p className="setup-actions__hint">
              {canStart
                ? `${players.length} players ready · 11 rounds · lowest score wins`
                : `Add ${MIN_PLAYERS}–${MAX_PLAYERS} players with unique names to start.`}
            </p>
            <button
              type="submit"
              className="btn btn--gold btn--full"
              disabled={!canStart}
            >
              Start game
            </button>
          </div>
        </form>
      </main>
    </>
  )
}
