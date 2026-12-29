# Local reference preview

## Fresh private checkout

Use Node 24. Run `npm ci`, `node baseline/restore.mjs`, `npm run build`, then `npm run personalize`. The restore step initializes missing inputs from the masked baseline and leaves existing local inputs untouched. Use `npm run preview:ashar` for the personalized site.

The repository contains placeholder media and the fields the current renderer uses. The original unmasked capture, private editorial files, inventory, redesign archive and browser artifacts stay on the original machine. The local notes below also describe those untracked files. To share later copy edits through Git, update `baseline/portfolio.json` with only the intended fields.

## Two independent local previews

The restored version runs at http://127.0.0.1:4321/ from `dist/`. The personalized draft runs at http://127.0.0.1:4322/ from `.local-public/`. Use `npm run preview` and `npm run preview:ashar` in separate terminals. On the draft, open the menu and select Theme to cycle through Original, Graphite, Midnight and Charcoal.

After editing `private/portfolio.json`, run `npm run personalize` to regenerate only the draft. The mapping is in `scripts/personal-copy.mjs` and `scripts/personalize.mjs`. Run `node tests/personal.mjs` with the second preview running. If the original build is missing, run `npm run build` first. The saved source in `study/` and captured files in `snapshot/` are independent of the personalized build.

The draft preserves the original URLs, animation scripts, guide, recordings, caption timing, award ribbon and media placeholders. Ten projects use the existing detail pages. The last slot is pending. Resources, Playground, Privacy and the three original articles retain source material. The original narration and branding still describe the reference. Keep both versions private. The discarded redesign is archived in `private/redesign/`.

The current build masks project and personal media while retaining the original copy and voice. See [the replacement ledger](docs/portfolio-content-inventory.md). Run `npm run test:media` against the preview and then `npm run inventory` to refresh the measurements and ledger. The build requires the local snapshot. Keep the generated ledger private.

Private local study of [Adam Perlis's portfolio](https://adamperlis.com/). The creator's copy, identity and published assets are preserved here for review. No license for redistribution or public reuse was established. The source project and server-side services are unavailable.

Run `npm run dev` with Node 24. It builds the pages and starts [the local preview](http://127.0.0.1:4321/). Use `npm run build` after edits, or `npm run preview` to serve an existing build. The preview binds only to IPv4 loopback. No credentials are needed.

- `snapshot/` holds the downloaded public HTML and browser assets. Keep this local directory. The Astro build expects it to exist.
- `src/pages/[...path].astro` generates the 22 page routes. `astro.config.mjs` stages assets and seven embedded experiments. `src/reference.ts` applies offline changes. `public/local.js` prevents accidental contact and external navigation.
- `personal/` holds a separate copy of Ashar's earlier portfolio for a later rebrand. It is excluded from the preview.
- `scripts/` contains the one-time capture utilities. They contact remote sites. The build, preview and tests do not invoke them.
- `artifacts/` contains the browser results and JPEG comparisons. The local content, captures, personal copy and generated output are ignored by Git.

Run `npm run check`, `npm run lint` and `npm test` after building. With the preview up and Google Chrome installed, run `npm run browser`. See [reference notes](docs/reference-site-analysis.md) and the [checklist](docs/implementation-progress.md).
