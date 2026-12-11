import { describe, expect, it } from 'vitest'
import {
  LAST_ROUND,
  cardPoints,
  cardsForRound,
  dealerForRound,
  leaderNames,
  nextPlayerId,
  playsFirstForRound,
  roundsForGame,
  standings,
  wildNameForRound,
  wildRankForRound,
} from './rules'
import { createGame } from './store'

const players = [
  { id: 'p1', name: 'Alice' },
  { id: 'p2', name: 'Bob' },
  { id: 'p3', name: 'Cleo' },
  { id: 'p4', name: 'Dane' },
]

function newGame(startRound = 1) {
  return createGame({
    players,
    startRound,
    firstDealerId: 'p1',
    now: '2026-01-01T00:00:00.000Z',
  })
}

describe('round table', () => {
  it('deals 3 through 13 cards and rotates wilds from 3s through Kings', () => {
    expect(cardsForRound(1)).toBe(3)
    expect(cardsForRound(11)).toBe(13)
    expect(wildRankForRound(1)).toBe('3')
    expect(wildRankForRound(8)).toBe('10')
    expect(wildRankForRound(9)).toBe('J')
    expect(wildRankForRound(11)).toBe('K')
    expect(wildNameForRound(9)).toBe('Jacks')
  })

  it('lists rounds from the chosen starting round through the last', () => {
    expect(roundsForGame(newGame(1))).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11,
    ])
    expect(roundsForGame(newGame(9))).toEqual([9, 10, 11])
    expect(LAST_ROUND).toBe(11)
  })
})

describe('card values', () => {
  it('scores face value, face cards, jokers, and the rotating wild', () => {
    expect(cardPoints('3', 1)).toBe(20)
    expect(cardPoints('9', 1)).toBe(9)
    expect(cardPoints('10', 1)).toBe(10)
    expect(cardPoints('J', 1)).toBe(11)
    expect(cardPoints('Q', 1)).toBe(12)
    expect(cardPoints('K', 1)).toBe(13)
    expect(cardPoints('JOKER', 1)).toBe(50)
  })

  it('makes the wild rank worth 20 instead of its face value', () => {
    expect(cardPoints('7', 5)).toBe(20)
    expect(cardPoints('7', 4)).toBe(7)
    expect(cardPoints('K', 11)).toBe(20)
    expect(cardPoints('K', 10)).toBe(13)
  })
})

describe('dealer rotation', () => {
  it('moves the deal to the next player each round', () => {
    const game = newGame()
    expect(dealerForRound(game, 1)).toBe('p1')
    expect(dealerForRound(game, 2)).toBe('p2')
    expect(dealerForRound(game, 3)).toBe('p3')
    expect(dealerForRound(game, 4)).toBe('p4')
    expect(dealerForRound(game, 5)).toBe('p1')
    expect(playsFirstForRound(game, 1)).toBe('p2')
    expect(nextPlayerId(game, 'p4')).toBe('p1')
  })

  it('anchors the rotation to the chosen starting round', () => {
    const game = newGame(5)
    expect(dealerForRound(game, 5)).toBe('p1')
    expect(dealerForRound(game, 6)).toBe('p2')
    expect(dealerForRound(game, 4)).toBe('p4')
  })
})

describe('standings', () => {
  it('ranks lowest totals first and shares ranks on ties', () => {
    const game = {
      ...newGame(),
      rounds: [
        {
          round: 1,
          scores: { p1: 10, p2: 20, p3: 10, p4: 30 },
        },
        {
          round: 2,
          scores: { p1: 5, p2: 0, p3: 0, p4: 1 },
        },
      ],
    }

    const rows = standings(game)
    expect(rows.map((row) => [row.player.name, row.total, row.rank])).toEqual([
      ['Cleo', 10, 1],
      ['Alice', 15, 2],
      ['Bob', 20, 3],
      ['Dane', 31, 4],
    ])
  })

  it('reports all tied leaders', () => {
    const game = {
      ...newGame(),
      rounds: [
        {
          round: 1,
          scores: { p1: 10, p2: 10, p3: 20, p4: 30 },
        },
      ],
    }
    expect(leaderNames(game)).toEqual(['Alice', 'Bob'])
  })
})
