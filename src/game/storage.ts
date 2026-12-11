import { isRound, isRoundScore, LAST_ROUND } from './rules'
import type {
  AppData,
  Game,
  Player,
  PlayerId,
  RoundEntry,
} from './types'

const STORAGE_KEY = 'five-crowns-scorecard:v1'

export function emptyData(): AppData {
  return { version: 1, activeGameId: null, games: [] }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function normalizePlayer(value: unknown): Player | null {
  if (!isRecord(value)) return null
  if (typeof value.id !== 'string' || typeof value.name !== 'string') {
    return null
  }
  const name = value.name.trim()
  if (!value.id || !name) return null
  return { id: value.id, name }
}

function normalizeRound(
  value: unknown,
  players: Player[],
  startRound: number,
): RoundEntry | null {
  if (!isRecord(value)) return null
  if (typeof value.round !== 'number' || !isRound(value.round)) return null
  if (value.round < startRound) return null
  if (!isRecord(value.scores)) return null

  const scores: Record<PlayerId, number> = {}
  for (const player of players) {
    const score = value.scores[player.id]
    if (!isRoundScore(score)) return null
    scores[player.id] = score
  }

  return { round: value.round, scores }
}

function normalizeGame(value: unknown): Game | null {
  if (!isRecord(value)) return null
  if (typeof value.id !== 'string' || !value.id) return null
  if (typeof value.createdAt !== 'string') return null

  const status = value.status
  if (status !== 'active' && status !== 'complete') return null

  if (!Array.isArray(value.players)) return null
  const players = value.players.map(normalizePlayer)
  if (
    players.some((player) => player === null) ||
    players.length < 2 ||
    players.length > 12
  ) {
    return null
  }
  const validPlayers = players as Player[]
  if (new Set(validPlayers.map((player) => player.id)).size !== validPlayers.length) {
    return null
  }

  if (
    typeof value.startRound !== 'number' ||
    !isRound(value.startRound) ||
    typeof value.currentRound !== 'number' ||
    !isRound(value.currentRound) ||
    value.currentRound < value.startRound
  ) {
    return null
  }

  if (typeof value.firstDealerId !== 'string') return null
  if (!validPlayers.some((player) => player.id === value.firstDealerId)) {
    return null
  }

  if (!Array.isArray(value.rounds)) return null
  const rounds: RoundEntry[] = []
  for (const rawRound of value.rounds) {
    const round = normalizeRound(rawRound, validPlayers, value.startRound)
    if (!round) return null
    rounds.push(round)
  }
  rounds.sort((a, b) => a.round - b.round)
  if (new Set(rounds.map((round) => round.round)).size !== rounds.length) {
    return null
  }
  if (rounds.some((round) => round.round > LAST_ROUND)) return null

  const dealerOverrides: Record<number, PlayerId> = {}
  if (isRecord(value.dealerOverrides)) {
    for (const [roundKey, playerId] of Object.entries(value.dealerOverrides)) {
      const round = Number(roundKey)
      if (
        isRound(round) &&
        typeof playerId === 'string' &&
        validPlayers.some((player) => player.id === playerId)
      ) {
        dealerOverrides[round] = playerId
      }
    }
  }

  const game: Game = {
    id: value.id,
    createdAt: value.createdAt,
    status,
    players: validPlayers,
    startRound: value.startRound,
    firstDealerId: value.firstDealerId,
    currentRound: value.currentRound,
    rounds,
    dealerOverrides,
  }

  if (typeof value.completedAt === 'string') {
    game.completedAt = value.completedAt
  } else if (status === 'complete') {
    game.completedAt = value.createdAt
  }

  if (typeof value.endedEarly === 'boolean') {
    game.endedEarly = value.endedEarly
  }

  return game
}

function normalizeData(value: unknown): AppData {
  if (!isRecord(value)) throw new Error('This file is not a scorecard backup.')
  if (value.version !== 1) throw new Error('Unsupported backup version.')
  if (!Array.isArray(value.games)) throw new Error('The backup has no games.')

  const games: Game[] = []
  for (const rawGame of value.games) {
    const game = normalizeGame(rawGame)
    if (!game) throw new Error('The backup contains an invalid game.')
    games.push(game)
  }

  const requestedActiveId =
    typeof value.activeGameId === 'string' ? value.activeGameId : null
  let activeGameId: string | null = null

  const requested = games.find(
    (game) => game.id === requestedActiveId && game.status === 'active',
  )
  if (requested) {
    activeGameId = requested.id
  } else {
    const firstActive = games.find((game) => game.status === 'active')
    activeGameId = firstActive?.id ?? null
  }

  // Only one game may be active at a time. Archive any stragglers.
  const normalizedGames = games.map((game) => {
    if (game.status === 'active' && game.id !== activeGameId) {
      return {
        ...game,
        status: 'complete' as const,
        endedEarly: true,
        completedAt: game.completedAt ?? new Date().toISOString(),
      }
    }
    return game
  })

  return { version: 1, activeGameId, games: normalizedGames }
}

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined') return null
    return window.localStorage
  } catch {
    return null
  }
}

export function loadData(): AppData {
  const store = storage()
  if (!store) return emptyData()

  try {
    const raw = store.getItem(STORAGE_KEY)
    if (!raw) return emptyData()
    return normalizeData(JSON.parse(raw))
  } catch {
    return emptyData()
  }
}

export function saveData(data: AppData): boolean {
  const store = storage()
  if (!store) return false
  try {
    store.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

export function serializeData(data: AppData): string {
  return JSON.stringify(data, null, 2)
}

export function parseImportedData(text: string): AppData {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('That file is not valid JSON.')
  }
  return normalizeData(raw)
}
