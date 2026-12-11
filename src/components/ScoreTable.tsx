import type { Game, Player } from '../game/types'
import {
  cardsForRound,
  dealerForRound,
  playerById,
  roundEntry,
  roundsForGame,
  standings,
  totalForPlayer,
  wildRankForRound,
} from '../game/rules'

function shortName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '?'
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase()
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase()
}

function RoundLabel({
  game,
  round,
  isCurrent,
}: {
  game: Game
  round: number
  isCurrent: boolean
}) {
  const dealer = playerById(game, dealerForRound(game, round))
  return (
    <>
      <span className="round-th__top">
        <span className="round-th__num">R{round}</span>
        {isCurrent ? <span className="round-th__now">Now</span> : null}
      </span>
      <span className="round-th__meta">
        {cardsForRound(round)} cards · {wildRankForRound(round)}
      </span>
      {dealer ? (
        <span
          className="round-th__dealer"
          title={`Dealt by ${dealer.name}`}
          aria-label={`Dealt by ${dealer.name}`}
        >
          <span aria-hidden="true">♛</span>
          {shortName(dealer.name)}
        </span>
      ) : null}
    </>
  )
}

export function ScoreTable({
  game,
  editable = false,
  onOpenRound,
}: {
  game: Game
  editable?: boolean
  onOpenRound?: (round: number) => void
}) {
  const rounds = roundsForGame(game)
  const ranks = new Map(
    standings(game).map((row) => [row.player.id, row.rank]),
  )
  const currentRound =
    game.status === 'active' ? game.currentRound : null

  return (
    <div
      className="table-scroll"
      role="region"
      aria-label="Scorecard table, scroll to see every round"
      tabIndex={0}
    >
      <table className="score-table">
        <caption className="u-visually-hidden">
          Scores by player and round. Lowest total wins.
        </caption>
        <thead>
          <tr>
            <th scope="col" className="col-player">
              Player
            </th>
            <th scope="col" className="col-total">
              Total
            </th>
            {rounds.map((round) => {
              const isCurrent = round === currentRound
              const canEdit =
                editable && currentRound !== null && round <= currentRound
              const label = (
                <RoundLabel
                  game={game}
                  round={round}
                  isCurrent={isCurrent}
                />
              )
              return (
                <th
                  key={round}
                  scope="col"
                  className={`col-round ${
                    isCurrent ? 'is-current' : ''
                  }`}
                  aria-current={isCurrent ? 'true' : undefined}
                >
                  {canEdit ? (
                    <button
                      type="button"
                      className="round-th"
                      onClick={() => onOpenRound?.(round)}
                    >
                      {label}
                      <span className="u-visually-hidden">
                        {roundEntry(game, round) ? 'Edit' : 'Enter'} scores
                        for this round
                      </span>
                    </button>
                  ) : (
                    <div className="round-th">{label}</div>
                  )}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {game.players.map((player: Player) => {
            const rank = ranks.get(player.id) ?? 0
            return (
              <tr key={player.id}>
                <th scope="row" className="col-player">
                  <span className="name-cell">
                    <span className="name-cell__rank">{rank}</span>
                    <span className="name-cell__name">{player.name}</span>
                  </span>
                </th>
                <td className="col-total">
                  <strong>{totalForPlayer(game, player.id)}</strong>
                </td>
                {rounds.map((round) => {
                  const score = roundEntry(game, round)?.scores[player.id]
                  const isCurrent = round === currentRound
                  return (
                    <td
                      key={round}
                      className={`score-cell ${
                        isCurrent ? 'is-current' : ''
                      }`}
                    >
                      {score === undefined ? (
                        isCurrent && editable ? (
                          <span className="score-cell__add">+</span>
                        ) : (
                          <span className="score-cell__dash">·</span>
                        )
                      ) : (
                        score
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
