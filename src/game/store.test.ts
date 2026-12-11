import { describe, expect, it } from 'vitest'
import {
  LAST_ROUND,
  dealerForRound,
  latestSavedRound,
  totalForPlayer,
} from './rules'
import {
  createGame,
  finishGameEarly,
  rematchDealerId,
  saveRound,
  setDealerForRound,
  undoLastRound,
} from './store'
import type { Game, PlayerId } from './types'

const players = [
  { id: 'p1', name: 'Alice' },
  { id: 'p2', name: 'Bob' },
  { id: 'p3', name: 'Cleo' },
]

function newGame(startRound = 1): Game {
  return createGame({
    players,
    startRound,
    firstDealerId: 'p1',
    now: '2026-01-01T00:00:00.000Z',
  })
}

function scores(...values: number[]): Record<PlayerId, number> {
  return {
    p1: values[0] ?? 0,
    p2: values[1] ?? 0,
    p3: values[2] ?? 0,
  }
}

describe('createGame', () => {
  it('starts at the chosen round with no scores', () => {
    const game = newGame(4)
    expect(game.status).toBe('active')
    expect(game.currentRound).toBe(4)
    expect(game.rounds).toEqual([])
    expect(game.players).toHaveLength(3)
  })

  it('rejects invalid setups', () => {
    expect(() =>
      createGame({
        players: [players[0]!],
        startRound: 1,
        firstDealerId: 'p1',
      }),
    ).toThrow(/2 and 12 players/)
    expect(() =>
      createGame({
        players,
        startRound: 0,
        firstDealerId: 'p1',
      }),
    ).toThrow(/Starting round/)
    expect(() =>
      createGame({
        players,
        startRound: 1,
        firstDealerId: 'missing',
      }),
    ).toThrow(/first dealer/)
  })
})

describe('saveRound', () => {
  it('saves scores and advances the current round', () => {
    let game = newGame()
    game = saveRound(game, 1, scores(10, 20, 30))

    expect(game.currentRound).toBe(2)
    expect(game.status).toBe('active')
    expect(latestSavedRound(game)).toBe(1)
    expect(totalForPlayer(game, 'p1')).toBe(10)
    expect(totalForPlayer(game, 'p2')).toBe(20)
  })

  it('completes the game after round 11', () => {
    let game = newGame(11)
    game = saveRound(game, 11, scores(1, 2, 3), '2026-02-02T00:00:00.000Z')

    expect(game.status).toBe('complete')
    expect(game.currentRound).toBe(LAST_ROUND)
    expect(game.completedAt).toBe('2026-02-02T00:00:00.000Z')
    expect(game.endedEarly).toBe(false)
  })

  it('can edit a past round without moving the current round', () => {
    let game = newGame()
    game = saveRound(game, 1, scores(10, 20, 30))
    game = saveRound(game, 2, scores(1, 2, 3))
    game = saveRound(game, 1, scores(40, 20, 30))

    expect(game.currentRound).toBe(3)
    expect(totalForPlayer(game, 'p1')).toBe(41)
  })

  it('rejects invalid rounds and scores', () => {
    const game = newGame(3)
    expect(() => saveRound(game, 2, scores())).toThrow(/cannot be scored/)
    expect(() => saveRound(game, 4, scores())).toThrow(/cannot be scored/)
    expect(() => saveRound(game, 3, scores(-1, 0, 0))).toThrow(/valid score/)
    expect(() => saveRound(game, 3, scores(1.5, 0, 0))).toThrow(
      /valid score/,
    )
    expect(() => saveRound(game, 3, scores(651, 0, 0))).toThrow(
      /valid score/,
    )
  })

  it('refuses to edit a finished game', () => {
    const game = finishGameEarly(newGame())
    expect(() => saveRound(game, 1, scores())).toThrow(/read-only/)
  })
})

describe('undoLastRound', () => {
  it('removes the latest round and returns to it', () => {
    let game = newGame()
    game = saveRound(game, 1, scores(10, 20, 30))
    game = saveRound(game, 2, scores(1, 2, 3))
    game = undoLastRound(game)

    expect(latestSavedRound(game)).toBe(1)
    expect(game.currentRound).toBe(2)
    expect(game.rounds).toHaveLength(1)
  })

  it('does nothing when there are no scores', () => {
    const game = newGame(5)
    expect(undoLastRound(game)).toBe(game)
  })
})

describe('dealer overrides', () => {
  it('stores and clears an override', () => {
    const game = newGame()
    const overridden = setDealerForRound(game, 2, 'p3')
    expect(dealerForRound(overridden, 2)).toBe('p3')

    const reset = setDealerForRound(overridden, 2, 'p2')
    expect(dealerForRound(reset, 2)).toBe('p2')
    expect(reset.dealerOverrides).toEqual({})
  })
})

describe('game endings', () => {
  it('marks an early end as complete and read-only', () => {
    const game = finishGameEarly(
      saveRound(newGame(), 1, scores(5, 6, 7)),
      '2026-03-03T00:00:00.000Z',
    )

    expect(game.status).toBe('complete')
    expect(game.endedEarly).toBe(true)
    expect(game.completedAt).toBe('2026-03-03T00:00:00.000Z')
  })

  it('rotates the dealer for a rematch', () => {
    expect(rematchDealerId(newGame())).toBe('p2')
  })
})
