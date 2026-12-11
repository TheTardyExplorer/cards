import type { Game, Player, PlayerId } from './types'

export const FIRST_ROUND = 1
export const LAST_ROUND = 11
export const MIN_PLAYERS = 2
export const MAX_PLAYERS = 12
export const MAX_SCORE = 650

export const RANKS = [
  '3',
  '4',
  '5',
  '6',
  '7',
  '8',
  '9',
  '10',
  'J',
  'Q',
  'K',
] as const

export type Rank = (typeof RANKS)[number]
export const JOKER = 'JOKER' as const
export type CardRank = Rank | typeof JOKER

export const WILD_POINTS = 20
export const JOKER_POINTS = 50

export function isRound(value: number): boolean {
  return Number.isInteger(value) && value >= FIRST_ROUND && value <= LAST_ROUND
}

export function cardsForRound(round: number): number {
  return round + 2
}

export function wildRankForRound(round: number): Rank {
  const rank = RANKS[round - 1]
  if (!rank) {
    throw new Error(`Invalid round: ${round}`)
  }
  return rank
}

export function wildName(rank: Rank): string {
  switch (rank) {
    case 'J':
      return 'Jacks'
    case 'Q':
      return 'Queens'
    case 'K':
      return 'Kings'
    default:
      return `${rank}s`
  }
}

export function wildNameForRound(round: number): string {
  return wildName(wildRankForRound(round))
}

export function roundOptionLabel(round: number): string {
  return `Round ${round} — ${cardsForRound(round)} cards · ${wildNameForRound(round)} wild`
}

export function cardPoints(rank: CardRank, round: number): number {
  if (rank === JOKER) return JOKER_POINTS
  if (rank === wildRankForRound(round)) return WILD_POINTS
  if (rank === 'J') return 11
  if (rank === 'Q') return 12
  if (rank === 'K') return 13
  return Number(rank)
}

export function isRoundScore(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    Number.isInteger(value) &&
    value >= 0 &&
    value <= MAX_SCORE
  )
}

export function roundsForGame(game: Game): number[] {
  const rounds: number[] = []
  for (let round = game.startRound; round <= LAST_ROUND; round += 1) {
    rounds.push(round)
  }
  return rounds
}

export function roundEntry(game: Game, round: number) {
  return game.rounds.find((entry) => entry.round === round)
}

export function scoreForRound(
  game: Game,
  round: number,
  playerId: PlayerId,
): number | undefined {
  return roundEntry(game, round)?.scores[playerId]
}

export function latestSavedRound(game: Game): number | null {
  if (game.rounds.length === 0) return null
  return game.rounds.reduce(
    (latest, entry) => Math.max(latest, entry.round),
    game.startRound,
  )
}

export function totalForPlayer(game: Game, playerId: PlayerId): number {
  return game.rounds.reduce(
    (total, entry) => total + (entry.scores[playerId] ?? 0),
    0,
  )
}

export function lastScoreForPlayer(
  game: Game,
  playerId: PlayerId,
): number | null {
  const latest = latestSavedRound(game)
  if (latest === null) return null
  return scoreForRound(game, latest, playerId) ?? null
}

export function baseDealerForRound(
  game: Game,
  round: number,
): PlayerId | null {
  const count = game.players.length
  if (count === 0) return null

  const baseIndex = game.players.findIndex(
    (player) => player.id === game.firstDealerId,
  )
  if (baseIndex < 0) return game.players[0]?.id ?? null

  const offset = round - game.startRound
  const index = (((baseIndex + offset) % count) + count) % count
  return game.players[index]?.id ?? null
}

export function dealerForRound(game: Game, round: number): PlayerId | null {
  const override = game.dealerOverrides[round]
  if (override && game.players.some((player) => player.id === override)) {
    return override
  }
  return baseDealerForRound(game, round)
}

export function playerById(
  game: Game,
  playerId: PlayerId | null,
): Player | undefined {
  if (!playerId) return undefined
  return game.players.find((player) => player.id === playerId)
}

export function nextPlayerId(game: Game, playerId: PlayerId): PlayerId | null {
  const count = game.players.length
  if (count === 0) return null
  const index = game.players.findIndex((player) => player.id === playerId)
  if (index < 0) return game.players[0]?.id ?? null
  return game.players[(index + 1) % count]?.id ?? null
}

export function playsFirstForRound(
  game: Game,
  round: number,
): PlayerId | null {
  const dealerId = dealerForRound(game, round)
  return dealerId ? nextPlayerId(game, dealerId) : null
}

export interface Standing {
  player: Player
  total: number
  rank: number
  seat: number
  lastScore: number | null
}

export function standings(game: Game): Standing[] {
  const rows = game.players.map((player, seat) => ({
    player,
    seat,
    total: totalForPlayer(game, player.id),
    lastScore: lastScoreForPlayer(game, player.id),
  }))

  rows.sort((a, b) => a.total - b.total || a.seat - b.seat)

  const ranked: Standing[] = []
  let previousTotal: number | null = null
  let previousRank = 0

  rows.forEach((row, index) => {
    if (row.total !== previousTotal) {
      previousRank = index + 1
      previousTotal = row.total
    }
    ranked.push({ ...row, rank: previousRank })
  })

  return ranked
}

export function leaderIds(game: Game): PlayerId[] {
  const ranked = standings(game)
  const first = ranked[0]
  if (!first) return []
  return ranked
    .filter((row) => row.rank === first.rank)
    .map((row) => row.player.id)
}

export function leaderNames(game: Game): string[] {
  const ids = new Set(leaderIds(game))
  return game.players
    .filter((player) => ids.has(player.id))
    .map((player) => player.name)
}

export function currentDealer(game: Game): Player {
  return playerById(game, dealerForRound(game, game.currentRound)) ?? game.players[0]!
}

export function currentFirstPlayer(game: Game): Player {
  return (
    playerById(game, playsFirstForRound(game, game.currentRound)) ??
    game.players[0]!
  )
}
