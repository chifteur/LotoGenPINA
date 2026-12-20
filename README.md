# LotoGenPINA

A modern, dependency-free number drawing board for a family lotto game. It runs directly on
[GitHub Pages](https://chifteur.github.io/LotoGenPINA/) and supports desktop and tablet use.

## Features

- Unbiased, non-repeating draws from 1 to 90 using the browser Web Crypto API.
- A one-second minimum delay between successful draws, including Space-key draws.
- Animated latest-number and board highlighting.
- A five-second toast after shaking the remaining-number bag.
- A confirmation dialog before resetting a game.
- Live checking of comma-separated numbers.
- Automatic restoration of the active game after an accidental reload, for up to 24 hours.
- English, French, German and Italian interfaces.
- Keyboard and screen-reader support, reduced-motion support, and strong visual states.
- No runtime CDN, framework, build step, or server-side component.

## Play locally

The site uses ES modules, so serve the repository over HTTP:

```sh
npm run serve
```

Then open <http://127.0.0.1:4173>.

## Tests

Install the development-only test tooling:

```sh
npm ci
npx playwright install chromium
```

Run the unit and UI suites:

```sh
npm test
npm run test:ui
```

Production only requires the static HTML, CSS, JavaScript, and SVG files. The npm dependencies are
used for browser tests and are not loaded by the deployed site.

## Saved games

The active game is stored in browser `localStorage`, rather than a cookie, because GitHub Pages
needs no server and the saved state never needs to be sent with an HTTP request. A save is valid
for 24 hours after the latest game action. It includes only the drawn numbers, recent history, and
the remaining draw cooldown. Confirming a reset removes it immediately; expired, malformed, or
contradictory saves are discarded automatically.

## Deployment

The repository is ready for a simple GitHub Pages deployment from the repository root. The
historical `LotoGenerator.html` URL remains available and redirects to the main application.

## License

This project is licensed under the GNU General Public License v3.0. See [LICENSE](LICENSE).
