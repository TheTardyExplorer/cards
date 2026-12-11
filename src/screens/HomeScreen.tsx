import { useRef } from 'react'
import type { Game } from '../game/types'
import {
  cardsForRound,
  dealerForRound,
  leaderNames,
  playerById,
  standings,
  wildNameForRound,
} from '../game/rules'
import { DealerChip } from '../components/Badges'
import { PlayerAvatar, TopBar } from '../components/Chrome'
import {
  ChevronRightIcon,
  DownloadIcon,
  PlusIcon,
  TrophyIcon,
  UploadIcon,
} from '../components/Icons'
import { formatDate, formatNameList, pluralize } from '../lib/format'

interface HomeScreenProps {
  activeGame: Game | null
  history: Game[]
  onNewGame: () => void
  onResume: () => void
  onOpenGame: (gameId: string) => void
  onExport: () => void
  onImportFile: (file: File) => void
}

export function HomeScreen({
  activeGame,
  history,
  onNewGame,
  onResume,
  onOpenGame,
  onExport,
  onImportFile,
}: HomeScreenProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  return (
    <>
      <TopBar
        right={
          <span className="topbar__pill">
            11 rounds · low score wins
          </span>
        }
      />
      <main className="page home-page">
        <section className="home-hero">
          <div className="home-hero__copy">
            <p className="eyebrow">Five Crowns scorekeeper</p>
            <h1>
              Every hand.
              <br />
              Every wild.
            </h1>
            <p className="home-hero__lede">
              Keep the running scorecard, follow the deal, and settle the table
              without hunting for a pen.
            </p>
            <div className="home-hero__actions">
              <button
                type="button"
                className="btn btn--gold"
                onClick={onNewGame}
              >
                <PlusIcon size={19} />
                New game
              </button>
              {activeGame ? (
                <button
                  type="button"
                  className="btn btn--ghost"
                  onClick={onResume}
                >
                  Resume round {activeGame.currentRound}
                  <ChevronRightIcon size={18} />
                </button>
              ) : null}
            </div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <span className="hero-art__card hero-art__card--one">♥</span>
            <span className="hero-art__card hero-art__card--two">♣</span>
            <span className="hero-art__card hero-art__card--three">
              <span className="hero-art__rank">7</span>
              <span className="hero-art__wild">Wild</span>
            </span>
          </div>
        </section>

        {activeGame ? (
          <section className="active-game panel" aria-labelledby="active-title">
            <div className="active-game__top">
              <div>
                <p className="eyebrow">
                  <span className="live-dot" />
                  In progress
                </p>
                <h2 id="active-title">
                  Round {activeGame.currentRound}
                  <span className="active-game__of">
                    {' '}
                    of 11 · {cardsForRound(activeGame.currentRound)} cards
                  </span>
                </h2>
                <p className="active-game__meta">
                  {wildNameForRound(activeGame.currentRound)} are wild ·{' '}
                  {(() => {
                    const dealer = playerById(
                      activeGame,
                      dealerForRound(
                        activeGame,
                        activeGame.currentRound,
                      ),
                    )
                    return dealer ? (
                      <DealerChip name={dealer.name} />
                    ) : null
                  })()}
                </p>
              </div>
              <button
                type="button"
                className="btn btn--gold active-game__resume"
                onClick={onResume}
              >
                Resume game
                <ChevronRightIcon size={18} />
              </button>
            </div>
            <div className="active-game__players">
              {standings(activeGame).map((row) => (
                <span
                  key={row.player.id}
                  className={`player-pill ${
                    row.rank === 1 ? 'is-leader' : ''
                  }`}
                >
                  <PlayerAvatar
                    name={row.player.name}
                    index={row.seat}
                    small
                  />
                  <span className="player-pill__name">{row.player.name}</span>
                  <span className="player-pill__score">{row.total}</span>
                </span>
              ))}
            </div>
          </section>
        ) : null}

        <section className="history-section" aria-labelledby="history-title">
          <div className="section-head">
            <div>
              <p className="eyebrow">The record book</p>
              <h2 id="history-title">Past games</h2>
            </div>
            <span className="section-head__count">
              {pluralize(history.length, 'game')}
            </span>
          </div>

          {history.length === 0 ? (
            <div className="empty-state panel">
              <span className="empty-state__icon">
                <TrophyIcon size={28} />
              </span>
              <h3>No finished games yet</h3>
              <p>
                When a game ends, the full scorecard lands here — read-only, so
                the record stays honest.
              </p>
            </div>
          ) : (
            <div className="history-list">
              {history.map((game) => {
                const winnerNames = leaderNames(game)
                const winnerTotal = standings(game)[0]?.total ?? 0
                return (
                  <button
                    key={game.id}
                    type="button"
                    className="history-row"
                    onClick={() => onOpenGame(game.id)}
                  >
                    <span className="history-row__trophy">
                      <TrophyIcon size={21} />
                    </span>
                    <span className="history-row__main">
                      <span className="history-row__winner">
                        {formatNameList(winnerNames)}
                      </span>
                      <span className="history-row__meta">
                        {pluralize(game.players.length, 'player')} ·{' '}
                        {formatDate(game.completedAt ?? game.createdAt)}
                        {game.endedEarly ? ' · ended early' : ''}
                      </span>
                    </span>
                    <span className="history-row__score">
                      {winnerTotal}
                      <small>pts</small>
                    </span>
                    <ChevronRightIcon
                      size={18}
                      className="history-row__chevron"
                    />
                  </button>
                )
              })}
            </div>
          )}
        </section>

        <footer className="data-tools">
          <span className="data-tools__note">
            Scores live on this device. Back them up before clearing browser
            data.
          </span>
          <div className="data-tools__buttons">
            <button
              type="button"
              className="text-button"
              onClick={onExport}
            >
              <DownloadIcon size={16} />
              Export data
            </button>
            <button
              type="button"
              className="text-button"
              onClick={() => fileInputRef.current?.click()}
            >
              <UploadIcon size={16} />
              Import data
            </button>
            <input
              ref={fileInputRef}
              type="file"
              hidden
              accept="application/json,.json"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) onImportFile(file)
                event.target.value = ''
              }}
            />
          </div>
        </footer>
      </main>
    </>
  )
}
