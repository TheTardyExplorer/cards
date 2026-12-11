# Five Crowns Scorecard

**Live app:** https://thetardyexplorer.github.io/cards/

A table-side scorecard for the card game Five Crowns. One device sits on the
table, everyone calls out their leftover points, and the app keeps the running
standings, the deal, and the wild card for each round.

Built as a static, installable web app. There is no backend, no account, and no
network connection needed after the first load.

## What it does

- **2–12 players**, with a starting round of your choice.
- **Rounds 1–11**: 3 through 13 cards each, wilds rotating 3s → Kings.
- **Automatic dealer rotation** clockwise each round, with a manual override.
- **Manual score entry** plus an optional **card calculator** (wilds are worth
  20, jokers 50, J/Q/K 11/12/13, number cards face value).
- **Scorecard** with sticky player column and clickable round headers so any
  entered round can be corrected.
- **Undo last round**, **end game early**, and **rematch** with the same players.
- **Past games** are read-only and kept in local history.
- **Backup and restore** every game as a JSON file.
- Works offline and can be installed to the home screen on iPhone, iPad, and
  desktop.

All data lives in `localStorage` on the device under the key
`five-crowns-scorecard:v1`. Clearing site data removes the history, so export a
backup before you do.

## Development

Requires Node 22 and pnpm.

```bash
pnpm install
pnpm dev          # local dev server
pnpm test         # run the unit tests
pnpm typecheck    # TypeScript only
pnpm build        # typecheck, then production build into dist/
pnpm preview      # serve the production build locally
```

The app uses hash-based routing (`#/game`, `#/round/3`, …), so the production
build works from any static path without server rewrites.

## Deployment

The workflow in `.github/workflows/deploy.yml` builds and publishes the app to
GitHub Pages on every push to `main` or `master` (or manually from the Actions
tab).

1. Push the repository to GitHub.
2. In **Settings → Pages**, set the source to **GitHub Actions**.
3. Push to the default branch; the workflow runs the tests, builds with the
   repository name as the base path, and publishes `dist/`.

`BASE_PATH` controls the Vite base path. It defaults to `/`; the workflow sets
it to `/<repository-name>/` so assets resolve correctly on project Pages. The
PWA manifest `start_url` and scope follow the same value.

## Project layout

```
src/
  game/         types, rules, store operations, localStorage/JSON storage
  components/   icons, chrome, badges, score table, standings, modals, calculator
  screens/      home, setup, game, round entry, completed game summary
  lib/          small display helpers
  App.tsx       hash routing, state, confirmations, toasts, backup import/export
  styles.css    card-table theme and responsive layout
```

Game logic is pure and lives in `src/game`. `saveRound` advances the current
round, completes the game after round 11, and refuses to edit a finished game.
Dealer rotation is derived from the first dealer plus a clockwise offset, with
per-round overrides stored separately.
