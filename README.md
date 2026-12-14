# ZONE BREACH

A fast, top-down battle royale survival shooter that runs in the browser. Drop in, outgun 30 hostiles and be the last one standing. Works on desktop (mouse + keyboard) and mobile (touch controls).

Built with React, TypeScript, Vite and Tailwind CSS. The game engine and renderer are written from scratch on an HTML canvas, with synthesized audio and local high scores.

![Menu](screenshots/01-menu.png)
![Gameplay](screenshots/03-game-fight.png)

## Run locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Deploy

Pushes to `main` deploy to GitHub Pages through `.github/workflows/deploy.yml`. In the repo, go to Settings > Pages and set Source to "GitHub Actions".

## Project layout

- `src/game/` engine, rendering, audio, data and high scores
- `src/components/` canvas, HUD, menus and touch controls
- `public/images/` static assets
