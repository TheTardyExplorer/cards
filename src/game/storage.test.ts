import { describe, expect, it } from 'vitest'
import { createGame, finishGameEarly } from './store'
import {
  emptyData,
  parseImportedData,
  serializeData,
} from './storage'
import type { AppData } from './types'

const players = [
  { id: 'p1', name: 'Alice' },
  { id: 'p2', name: 'Bob' },
]

function game(now: string) {
  return createGame({
    players,
    startRound: 1,
    firstDealerId: 'p1',
    now,
  })
}

describe('storage serialization', () => {
  it('round-trips an active game', () => {
    const active = game('2026-01-01T00:00:00.000Z')
    const data: AppData = {
      version: 1,
      activeGameId: active.id,
      games: [active],
    }

    const restored = parseImportedData(serializeData(data))
    expect(restored).toEqual(data)
  })

  it('round-trips completed games', () => {
    const completed = finishGameEarly(
      game('2026-01-01T00:00:00.000Z'),
      '2026-01-02T00:00:00.000Z',
    )
    const data: AppData = {
      version: 1,
      activeGameId: null,
      games: [completed],
    }

    expect(parseImportedData(serializeData(data))).toEqual(data)
  })

  it('rejects malformed backups', () => {
    expect(() => parseImportedData('{')).toThrow(/valid JSON/)
    expect(() => parseImportedData('[]')).toThrow(/not a scorecard backup/)
    expect(() =>
      parseImportedData(JSON.stringify({ version: 2, games: [] })),
    ).toThrow(/Unsupported backup version/)
    expect(() =>
      parseImportedData(
        JSON.stringify({
          version: 1,
          activeGameId: null,
          games: [{ id: 'broken' }],
        }),
      ),
    ).toThrow(/invalid game/)
  })

  it('keeps only one active game and archives stragglers', () => {
    const first = game('2026-01-01T00:00:00.000Z')
    const second = game('2026-01-02T00:00:00.000Z')
    const restored = parseImportedData(
      JSON.stringify({
        version: 1,
        activeGameId: second.id,
        games: [first, second],
      }),
    )

    expect(restored.activeGameId).toBe(second.id)
    const archived = restored.games.find((candidate) => candidate.id === first.id)
    expect(archived?.status).toBe('complete')
    expect(archived?.endedEarly).toBe(true)
  })

  it('starts empty when there is no data', () => {
    expect(emptyData()).toEqual({
      version: 1,
      activeGameId: null,
      games: [],
    })
  })
})
