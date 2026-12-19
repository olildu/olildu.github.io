# olildu.github.io

Ebin Santhosh's portfolio: https://olildu.github.io

React 18 + Vite, no UI framework. Smooth scrolling with Lenis, every sound synthesised with WebAudio, and the sky, skyline and pixel bus drawn in code.

## Run it

```sh
npm ci
npm run dev        # http://localhost:5174
npm run build      # dist/, plus an index.html per route and a 404.html fallback
```

## Where things live

| Path | What |
|---|---|
| `src/data/site.js` | Bio, projects (with GitHub / live links), experience, open source, archive |
| `src/data/cases.js` | Case-study content for each project, as blocks |
| `public/media/<project>/` | `loop.mp4` (card), `poster.jpg`, `full.mp4` (case page), stills |
| `src/pages/` | Home, case study, archive, 404 |
| `src/features/` | About notebook, typewriter contact form, Packet Run game (lazy loaded) |
| `src/components/` | Nav, sky, cursor, dock robot, work cards, commit log |
| `src/lib/` | Sound synthesis, Lenis and reveal helpers, theme switching |

When you replace a file in `public/media`, bump `MEDIA_VERSION` in `src/data/site.js` so browsers fetch the new one.

## Deploys

- Push to `main`: `.github/workflows/deploy.yml` checks media, builds, and publishes `dist/` to the `gh-pages` branch, which GitHub Pages serves.
- Pull requests and other branches: `.github/workflows/ci.yml` checks media and builds, and posts the bundle size to the run summary.
- `npm run check:media` fails if a page references a media file that isn't in `public/media`.

## License

MIT, see `License.md`.
