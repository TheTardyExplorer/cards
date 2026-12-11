import type { Game } from '../game/types'
import { dealerForRound, standings } from '../game/rules'
import { DealerChip } from './Badges'
import { PlayerAvatar } from './Chrome'

export function StandingsList({
  game,
  compact = false,
}: {
  game: Game
  compact?: boolean
}) {
  const rows = standings(game)
  const dealerId =
    game.status === 'active'
      ? dealerForRound(game, game.currentRound)
      : null

  return (
    <section className={`panel standings-panel ${compact ? 'is-compact' : ''}`}>
      <div className="panel-heading">
        <div>
          <p className="eyebrow">Standings</p>
          <h2>Low score wins</h2>
        </div>
        {game.status === 'complete' ? (
          <span className="pill pill--muted">Final</span>
        ) : null}
      </div>
      <div className="standings" role="list">
        {rows.map((row) => {
          const isDealer = row.player.id === dealerId
          return (
            <div
              key={row.player.id}
              className={`standing ${row.rank === 1 ? 'is-leader' : ''} ${
                isDealer ? 'is-dealer' : ''
              }`}
              role="listitem"
            >
              <span className="standing__rank" aria-label={`Rank ${row.rank}`}>
                {row.rank}
              </span>
              <PlayerAvatar
                name={row.player.name}
                index={row.seat}
                small={compact}
              />
              <span className="standing__identity">
                <span className="standing__name">{row.player.name}</span>
                <span className="standing__meta">
                  {row.lastScore === null
                    ? 'No rounds yet'
                    : `Last round: ${row.lastScore}`}
                  {isDealer ? (
                    <>
                      {' '}
                      <DealerChip name={row.player.name} compact />
                    </>
                  ) : null}
                </span>
              </span>
              <span className="standing__total">
                {row.total}
                <small>pts</small>
              </span>
            </div>
          )
        })}
      </div>
    </section>
  )
}
