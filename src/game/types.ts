export type PlayerId = string

export interface Player {
  id: PlayerId
  name: string
}

export interface RoundEntry {
  round: number
  scores: Record<PlayerId, number>
}

export type GameStatus = 'active' | 'complete'

export interface Game {
  id: string
  createdAt: string
  completedAt?: string
  endedEarly?: boolean
  status: GameStatus
  players: Player[]
  startRound: number
  firstDealerId: PlayerId
  currentRound: number
  rounds: RoundEntry[]
  dealerOverrides: Record<number, PlayerId>
}

export interface AppData {
  version: 1
  activeGameId: string | null
  games: Game[]
}
