import { useEffect, useRef, useState } from 'react'
import type { AppData, Game, Player, PlayerId } from './game/types'
import { isRound } from './game/rules'
import {
  createGame,
  finishGameEarly,
  rematchDealerId,
  saveRound,
  setDealerForRound,
  undoLastRound,
} from './game/store'
import {
  loadData,
  parseImportedData,
  saveData,
  serializeData,
} from './game/storage'
import { ConfirmDialog } from './components/Modal'
import { XIcon } from './components/Icons'
import { HomeScreen } from './screens/HomeScreen'
import { SetupScreen } from './screens/SetupScreen'
import { GameScreen } from './screens/GameScreen'
import { RoundEntryScreen } from './screens/RoundEntryScreen'
import { GameSummaryScreen } from './screens/GameSummaryScreen'

type Route =
  | { name: 'home' }
  | { name: 'setup' }
  | { name: 'game' }
  | { name: 'round'; round: number }
  | { name: 'summary'; gameId: string }

interface SetupSeed {
  players: Player[]
  dealerId: string
}

interface Notice {
  kind: 'success' | 'error'
  text: string
}

function parseRoute(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean)
  const first = parts[0]

  if (!first) return { name: 'home' }
  if (first === 'setup') return { name: 'setup' }
  if (first === 'game') return { name: 'game' }
  if (first === 'round') {
    const round = Number(parts[1])
    return isRound(round) ? { name: 'round', round } : { name: 'game' }
  }
  if (first === 'games' && parts[1]) {
    return { name: 'summary', gameId: decodeURIComponent(parts[1]) }
  }
  return { name: 'home' }
}

function routeHash(route: Route): string {
  switch (route.name) {
    case 'home':
      return '#/'
    case 'setup':
      return '#/setup'
    case 'game':
      return '#/game'
    case 'round':
      return `#/round/${route.round}`
    case 'summary':
      return `#/games/${encodeURIComponent(route.gameId)}`
  }
}

export default function App() {
  const [data, setData] = useState<AppData>(() => loadData())
  const [route, setRoute] = useState<Route>(() =>
    parseRoute(window.location.hash),
  )
  const [setupSeed, setSetupSeed] = useState<SetupSeed | null>(null)
  const [pendingImport, setPendingImport] = useState<AppData | null>(null)
  const [notice, setNotice] = useState<Notice | null>(null)
  const storageWarned = useRef(false)

  const activeGame =
    data.games.find(
      (game) => game.id === data.activeGameId && game.status === 'active',
    ) ?? null

  const history = data.games
    .filter((game) => game.status === 'complete')
    .sort((a, b) =>
      (b.completedAt ?? b.createdAt).localeCompare(
        a.completedAt ?? a.createdAt,
      ),
    )

  function navigate(next: Route) {
    const hash = routeHash(next)
    setRoute(next)
    if (window.location.hash !== hash) {
      window.location.hash = hash
    }
  }

  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute(window.location.hash))
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    const saved = saveData(data)
    if (!saved && !storageWarned.current) {
      storageWarned.current = true
      setNotice({
        kind: 'error',
        text: 'This browser could not save the scorecard. Export a backup before closing the page.',
      })
    }
  }, [data])

  useEffect(() => {
    if (route.name !== 'setup') setSetupSeed(null)
  }, [route.name])

  useEffect(() => {
    if (
      (route.name === 'game' || route.name === 'round') &&
      !activeGame
    ) {
      navigate({ name: 'home' })
      return
    }

    if (route.name === 'round' && activeGame) {
      if (
        route.round < activeGame.startRound ||
        route.round > activeGame.currentRound
      ) {
        navigate({ name: 'game' })
      }
      return
    }

    if (
      route.name === 'summary' &&
      !data.games.some(
        (game) => game.id === route.gameId && game.status === 'complete',
      )
    ) {
      navigate({ name: 'home' })
    }
  }, [route, activeGame, data.games])

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), 4200)
    return () => window.clearTimeout(timer)
  }, [notice])

  function replaceGame(next: Game) {
    setData((current) => ({
      ...current,
      games: current.games.map((game) =>
        game.id === next.id ? next : game,
      ),
    }))
  }

  function handleStartGame(
    players: Player[],
    startRound: number,
    dealerId: string,
  ) {
    try {
      const newGame = createGame({
        players,
        startRound,
        firstDealerId: dealerId,
      })

      setData((current) => {
        const games = current.games.map((game) =>
          game.id === current.activeGameId && game.status === 'active'
            ? finishGameEarly(game)
            : game,
        )
        return {
          version: 1,
          activeGameId: newGame.id,
          games: [...games, newGame],
        }
      })
      setSetupSeed(null)
      navigate({ name: 'game' })
    } catch (error) {
      setNotice({
        kind: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'The game could not be started.',
      })
    }
  }

  function handleSaveRound(
    gameId: string,
    round: number,
    scores: Record<PlayerId, number>,
  ) {
    const game = data.games.find((candidate) => candidate.id === gameId)
    if (!game) return

    try {
      const updated = saveRound(game, round, scores)
      setData((current) => ({
        ...current,
        games: current.games.map((candidate) =>
          candidate.id === gameId ? updated : candidate,
        ),
        activeGameId:
          updated.status === 'complete' ? null : current.activeGameId,
      }))

      if (updated.status === 'complete') {
        navigate({ name: 'summary', gameId })
      } else {
        navigate({ name: 'game' })
      }
    } catch (error) {
      setNotice({
        kind: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'Those scores could not be saved.',
      })
    }
  }

  function handleUndo(gameId: string) {
    const game = data.games.find((candidate) => candidate.id === gameId)
    if (!game) return
    try {
      const updated = undoLastRound(game)
      replaceGame(updated)
      navigate({ name: 'game' })
      setNotice({ kind: 'success', text: 'Last round removed.' })
    } catch (error) {
      setNotice({
        kind: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'The last round could not be undone.',
      })
    }
  }

  function handleChangeDealer(gameId: string, round: number, playerId: string) {
    const game = data.games.find((candidate) => candidate.id === gameId)
    if (!game) return
    try {
      replaceGame(setDealerForRound(game, round, playerId))
      setNotice({ kind: 'success', text: 'Dealer updated.' })
    } catch (error) {
      setNotice({
        kind: 'error',
        text:
          error instanceof Error ? error.message : 'The dealer could not change.',
      })
    }
  }

  function handleEndEarly(gameId: string) {
    const game = data.games.find((candidate) => candidate.id === gameId)
    if (!game) return
    replaceGame(finishGameEarly(game))
    setData((current) => ({
      ...current,
      activeGameId:
        current.activeGameId === gameId ? null : current.activeGameId,
    }))
    navigate({ name: 'summary', gameId })
    setNotice({ kind: 'success', text: 'Game saved to Past games.' })
  }

  function handleDelete(gameId: string) {
    setData((current) => ({
      version: 1,
      activeGameId:
        current.activeGameId === gameId ? null : current.activeGameId,
      games: current.games.filter((game) => game.id !== gameId),
    }))
    navigate({ name: 'home' })
    setNotice({ kind: 'success', text: 'Game deleted.' })
  }

  function handleRematch(game: Game) {
    setSetupSeed({
      players: game.players.map((player) => ({ ...player })),
      dealerId: rematchDealerId(game),
    })
    navigate({ name: 'setup' })
  }

  function handleNewGame() {
    setSetupSeed(null)
    navigate({ name: 'setup' })
  }

  function handleExport() {
    const blob = new Blob([serializeData(data)], {
      type: 'application/json',
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `five-crowns-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    setNotice({ kind: 'success', text: 'Backup exported.' })
  }

  async function handleImportFile(file: File) {
    try {
      const text = await file.text()
      setPendingImport(parseImportedData(text))
    } catch (error) {
      setNotice({
        kind: 'error',
        text:
          error instanceof Error
            ? error.message
            : 'That backup could not be read.',
      })
    }
  }

  const homeScreen = (
    <HomeScreen
      activeGame={activeGame}
      history={history}
      onNewGame={handleNewGame}
      onResume={() => navigate({ name: 'game' })}
      onOpenGame={(gameId) => navigate({ name: 'summary', gameId })}
      onExport={handleExport}
      onImportFile={handleImportFile}
    />
  )

  const gameScreen = activeGame ? (
    <GameScreen
      game={activeGame}
      onBack={() => navigate({ name: 'home' })}
      onEnterRound={(round) => navigate({ name: 'round', round })}
      onUndo={() => handleUndo(activeGame.id)}
      onChangeDealer={(round, playerId) =>
        handleChangeDealer(activeGame.id, round, playerId)
      }
      onEndEarly={() => handleEndEarly(activeGame.id)}
      onDelete={() => handleDelete(activeGame.id)}
    />
  ) : (
    homeScreen
  )

  let screen = homeScreen

  if (route.name === 'setup') {
    screen = (
      <SetupScreen
        key={
          setupSeed
            ? `rematch-${setupSeed.dealerId}`
            : 'new-game'
        }
        mode={setupSeed ? 'rematch' : 'new'}
        initialPlayers={setupSeed?.players}
        initialDealerId={setupSeed?.dealerId}
        willArchive={activeGame !== null}
        onStart={handleStartGame}
        onCancel={() => navigate({ name: 'home' })}
      />
    )
  } else if (route.name === 'game') {
    screen = gameScreen
  } else if (route.name === 'round') {
    if (
      activeGame &&
      route.round >= activeGame.startRound &&
      route.round <= activeGame.currentRound
    ) {
      screen = (
        <RoundEntryScreen
          game={activeGame}
          round={route.round}
          onSave={(scores) =>
            handleSaveRound(activeGame.id, route.round, scores)
          }
          onCancel={() => navigate({ name: 'game' })}
        />
      )
    } else {
      screen = gameScreen
    }
  } else if (route.name === 'summary') {
    const game = data.games.find(
      (candidate) =>
        candidate.id === route.gameId && candidate.status === 'complete',
    )
    if (game) {
      screen = (
        <GameSummaryScreen
          game={game}
          onBack={() => navigate({ name: 'home' })}
          onRematch={() => handleRematch(game)}
          onDelete={() => handleDelete(game.id)}
        />
      )
    }
  }

  return (
    <div className="app">
      {screen}

      {pendingImport ? (
        <ConfirmDialog
          title="Replace the data on this device?"
          message={
            <>
              This backup contains {pendingImport.games.length}{' '}
              {pendingImport.games.length === 1 ? 'game' : 'games'}. Importing
              it replaces all {data.games.length}{' '}
              {data.games.length === 1 ? 'game' : 'games'} currently stored on
              this device.
            </>
          }
          confirmLabel="Replace data"
          danger
          onCancel={() => setPendingImport(null)}
          onConfirm={() => {
            setData(pendingImport)
            setPendingImport(null)
            navigate({ name: 'home' })
            setNotice({ kind: 'success', text: 'Backup imported.' })
          }}
        />
      ) : null}

      {notice ? (
        <div
          className={`toast ${notice.kind === 'error' ? 'toast--error' : ''}`}
          role="status"
        >
          <span>{notice.text}</span>
          <button
            type="button"
            className="toast__close"
            onClick={() => setNotice(null)}
            aria-label="Dismiss message"
          >
            <XIcon size={16} />
          </button>
        </div>
      ) : null}
    </div>
  )
}
