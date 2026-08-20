# Tilting Maze

Angular 20 + PrimeNG conversion of [Hunor Borbely's tilting maze](https://codepen.io/HunorMarton/pen/VwKwgxX). Roll every ball into the dashed circle by tilting the board.

The interface uses a black-and-white palette with full **light** and **dark** mode support.

## Requirements

- **Node.js 24.x** (Active LTS). Vercel production builds also use `24.x`.
- npm 10+

This project pins Node with `.nvmrc`, `.node-version`, and `package.json` `engines`.

```bash
nvm use
npm install
npm start
```

Open [http://localhost:4200/](http://localhost:4200/).

## Features

- Original maze physics, walls, and hard-mode pits
- Light / dark mode (saved locally, follows system on first visit)
- Easy / Hard difficulty
- Timer, best time, and win/attempt stats (saved locally)
- Pause and resume
- Pointer and touch joystick, plus arrow-key tilting
- Optional UI sounds
- Responsive layout and keyboard access
- Reduced-motion support

### Controls

| Action | Input |
| --- | --- |
| Start / tilt | Press and drag the stick, or use arrow keys |
| Pause / resume | `P`, or the Pause button |
| Reset | `Space` |
| Hard / Easy | `H` / `E` |
| Theme | `T` |
| Mute | `M` |

## Scripts

```bash
npm start          # development server
npm run build      # production build to dist/tilting-maze-game/browser
npm test           # unit tests
```

## Light and dark mode

Theme is stored in `localStorage` under `tilting-maze-theme`. PrimeNG uses the `.app-dark` class on `<html>`. A small boot script in `index.html` applies the saved theme before Angular loads to avoid a flash of the wrong palette.

## Deploy to Vercel

The repo is ready to deploy as a static Angular app.

1. Push this project to GitHub, GitLab, or Bitbucket.
2. Import the repository in [Vercel](https://vercel.com/new).
3. Leave the detected Angular settings, or confirm:
   - **Framework preset:** Angular
   - **Build command:** `npm run build`
   - **Output directory:** `dist/tilting-maze-game/browser`
   - **Node.js version:** `24.x`
4. Deploy.

`vercel.json` already sets the output directory, install/build commands, and SPA rewrites so client routes do not 404. This project does not use SSR.

You can also deploy from the CLI:

```bash
npm i -g vercel
vercel
```

## Production output

`ng build` writes hashed static files to:

```text
dist/tilting-maze-game/browser
```

That folder is what Vercel (and any static host) should publish.

## Credits

Physics and maze design by [Hunor Borbely](https://twitter.com/HunorBorbely). Walkthrough: [YouTube](https://youtu.be/bTk6dcAckuI).
