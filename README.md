# Ashar Rashid Portfolio

An Astro portfolio with the preserved interactive site, personalized content, Buddy narration, and local voice timing metadata.

[Live portfolio](https://ashar-dev-two.vercel.app/) · [Deployment status](https://github.com/Ashar2002/bot-portfolio/commits/development/) · [Personalization prompt](docs/personalize-your-portfolio.md)

## Run locally

Requires Node.js 24 and npm.

```sh
git clone --branch development https://github.com/Ashar2002/bot-portfolio.git
cd bot-portfolio
npm ci
npm run build:deploy
npm run preview:ashar
```

Open `http://127.0.0.1:4322/`. The default `npm run build` builds the unpersonalized reference baseline; `build:deploy` creates the Ashar version in `.local-public/`.

## Vercel

The Git-connected Vercel project uses `vercel.json`: build with `npm run build:deploy` and publish `.local-public`. Set `development` as the Production Branch to make each push there update the live deployment. See [Vercel setup](docs/vercel-deployment.md).

## Update content and voice

- Edit [portfolio data](baseline/portfolio.json) and [page copy](scripts/personal-copy.mjs). Rebuild after edits. Files in `private/` stay on your machine.
- Replace [the public résumé](deployment-assets/guide/Ashar-Rashid-Resume.pdf) at the same path. The PDF and page text are maintained separately.
- Edit Buddy lines in `review/dialogue.json` and skill or employer cues in `scripts/guide.json`.
- The existing recordings work without Python. To change them, follow the [voice instructions](docs/voiceovers.md) and run `npm run stage:voice` to copy audio and timings into the deployment folder.
- Use the reusable [personalization prompt](docs/personalize-your-portfolio.md) to prepare another portfolio's source data.

## Main files

| File | Purpose |
| --- | --- |
| `src/` | Astro route generation and reference asset handling |
| `scripts/personalize.mjs` | Applies content to the preserved page structure |
| `scripts/guide.mjs` | Buddy dialogue, audio manifest, and timings |
| `deployment-assets/guide/` | Versioned voice files, timing manifest, and résumé used by deploy builds |
| `docs/` | Setup, voice, deployment, and personalization guides |

Run `npm run test:guide` with the personalized preview running to check Buddy playback and word offsets.

The site adapts [Adam Perlis’s portfolio](https://adamperlis.com/). Some reference articles and experiments retain their original authorship. Project media includes placeholders. The contact form is disabled. Check rights for your own use of third-party work.
