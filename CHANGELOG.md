# Changelog

All notable changes are documented here. This project follows [Semantic Versioning](https://semver.org/).

## [0.3.0] — 2026-12-04

### Added

- **Orbit Hop**, an original one-tap arcade game: launch from orbit to orbit, collect stars, and climb as planets
  spread out, spin faster and start to drift. Includes an aim guide for the first planets.
- **Prism**, an original daily light puzzle: flip mirrors so red, green and blue beams reach their targets, mixing
  colours on the way. Five puzzles a day (5×5 up to 7×7), generated from the date on-device, scored against par.
  Targets show a letter as well as a colour.
- `tapOnDown` input option for timing games (fires on touch-down instead of release).
- Shared `dailySeed()` helper for date-based content.

## [0.2.0] — 2026-12-04

### Added

- **Tile Fuse**, an original sliding-merge puzzle: a 5×5 board where matching tiles fuse into the next level.
  Swipe, on-screen arrow pad or arrow keys/WASD. Short slide and fuse animations, skipped with reduced motion.
- Canvas `roundRectPath()` helper with a fallback for older Safari.

## [0.1.0] — 2026-12-04

First public release.

### Added

- Mobile-first arcade home screen with a daily featured game, game grid and "Continue playing" list.
- **Snake**, **Brick Breaker** and **Pong vs. CPU**, each with touch and keyboard controls, pause/restart and local
  best scores.
- Shared game contract (`start`, `pause`, `resume`, `reset`, `resize`, `handleInput`, `dispose`) and a lazy-loaded
  game registry.
- Installable PWA: web manifest, original icons, install button / iOS guidance.
- Offline support: the app shell and all games are precached; versioned caches with an in-app *Reload* prompt for
  updates.
- Settings: sound, motion (follow system / reduced / full), controls help, and clearing local data.
- About page with controls, install guide, offline, privacy and accessibility notes.
- CI (lint, type-check, tests, build) and GitHub Pages deployment.
