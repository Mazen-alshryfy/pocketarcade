# Changelog

All notable changes are documented here. This project follows [Semantic Versioning](https://semver.org/).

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
