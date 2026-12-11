import {
  FIRST_ROUND,
  LAST_ROUND,
  baseDealerForRound,
  isRound,
  isRoundScore,
} from './rules'
import type { Game, GameStatus, Player, PlayerId } from './types'

export function makeId(prefix: string): string {
  const random = globalThis.crypto?.randomUUID?.()
  if (random) return `${prefix}_${random}`
  return `${prefix}_${Date.now().toString(36)}_${Math.random()
    .toString(36)
    .slice(2, 10)}`
}

export interface CreateGameInput {
  players: Player[]
  startRound: number
  firstDealerId: PlayerId
  now?: string
}

export function createGame({
  players,
  startRound,
  firstDealerId,
  now = new Date().toISOString(),
}: CreateGameInput): Game {
  if (players.length < 2 || players.length > 12) {
    throw new Error('A game needs between 2 and 12 players.')
  }
  if (!isRound(startRound)) {
    throw new Error('Starting round is invalid.')
  }
  if (!players.some((player) => player.id === firstDealerId)) {
    throw new Error('The first dealer must be one of the players.')
  }
  if (players.some((player) => player.name.trim().length === 0)) {
    throw new Error('Every player needs a name.')
  }

  return {
    id: makeId('game'),
    createdAt: now,
    status: 'active',
    players: players.map((player) => ({
      id: player.id,
      name: player.name.trim(),
    })),
    startRound,
    firstDealerId,
    currentRound: startRound,
    rounds: [],
    dealerOverrides: {},
  }
}

export function saveRound(
  game: Game,
  round: number,
  scores: Record<PlayerId, number>,
  now = new Date().toISOString(),
): Game {
  if (game.status !== 'active') {
    throw new Error('Finished games are read-only.')
  }
  if (!isRound(round) || round < game.startRound || round > game.currentRound) {
    throw new Error('That round cannot be scored right now.')
  }

  const normalizedScores: Record<PlayerId, number> = {}
  for (const player of game.players) {
    const score = scores[player.id]
    if (!isRoundScore(score)) {
      throw new Error(`Enter a valid score for ${player.name}.`)
    }
    normalizedScores[player.id] = score
  }

  const rounds = game.rounds
    .filter((entry) => entry.round !== round)
    .concat({ round, scores: normalizedScores })
    .sort((a, b) => a.round - b.round)

  const isCurrentRound = round === game.currentRound
  const finishesGame = isCurrentRound && round === LAST_ROUND
  const status: GameStatus = finishesGame ? 'complete' : 'active'

  const updated: Game = {
    ...game,
    rounds,
    status,
    currentRound:
      isCurrentRound && !finishesGame ? round + 1 : game.currentRound,
    dealerOverrides: { ...game.dealerOverrides },
  }

  if (finishesGame) {
    updated.completedAt = now
    updated.endedEarly = false
  }

  return updated
}

export function undoLastRound(game: Game): Game {
  if (game.status !== 'active') {
    throw new Error('Finished games are read-only.')
  }
  if (game.rounds.length === 0) return game

  const latest = game.rounds.reduce(
    (max, entry) => Math.max(max, entry.round),
    game.startRound,
  )

  return {
    ...game,
    rounds: game.rounds.filter((entry) => entry.round !== latest),
    currentRound: latest,
    dealerOverrides: { ...game.dealerOverrides },
  }
}

export function finishGameEarly(
  game: Game,
  now = new Date().toISOString(),
): Game {
  if (game.status === 'complete') return game
  return {
    ...game,
    status: 'complete',
    endedEarly: true,
    completedAt: now,
  }
}

export function setDealerForRound(
  game: Game,
  round: number,
  playerId: PlayerId,
): Game {
  if (!isRound(round)) throw new Error('Invalid round.')
  if (!game.players.some((player) => player.id === playerId)) {
    throw new Error('The dealer must be one of the players.')
  }

  const overrides = { ...game.dealerOverrides }
  if (baseDealerForRound(game, round) === playerId) {
    delete overrides[round]
  } else {
    overrides[round] = playerId
  }

  return { ...game, dealerOverrides: overrides }
}

export function rematchDealerId(game: Game): PlayerId {
  const index = game.players.findIndex(
    (player) => player.id === game.firstDealerId,
  )
  const next = game.players[(index + 1) % game.players.length]
  return next?.id ?? game.players[0]?.id ?? ''
}

export function roundEntriesInOrder(
  game: Game,
): Array<{ round: number; complete: boolean }> {
  const entered = new Set(game.rounds.map((entry) => entry.round))
  const rows: Array<{ round: number; complete: boolean }> = []
  for (let round = game.startRound; round <= LAST_ROUND; round += 1) {
    rows.push({ round, complete: entered.has(round) })
  }
  return rows
}

export function firstUnscoredRound(game: Game): number {
  const entered = new Set(game.rounds.map((entry) => entry.round))
  for (let round = game.startRound; round <= LAST_ROUND; round += 1) {
    if (!entered.has(round)) return round
  }
  return FIRST_ROUND
}
