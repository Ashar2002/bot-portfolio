# Adapt this portfolio to your résumé

Use a separate branch in your own repository. Attach your résumé, project notes and approved media to your coding assistant. Copy the prompt below, filling in the bracketed fields.

```text
Personalize this Astro portfolio for [name], [role]. My name is pronounced
[phonetics]. Use [public links] and [approved public contact details].
Use my attached résumé and project notes for facts. Ask about missing
facts or leave clearly labeled placeholders. Do not invent results,
awards, affiliations, client quotes or permissions.

Read README.md, docs/voiceovers.md and docs/vercel-deployment.md.
Preserve the layout, routes, animation, character, sound controls and
navigation. Keep baseline/site immutable. Work in the personalization
layer. Update baseline/portfolio.json and scripts/personal-copy.mjs for
the intro, terminal, bio, employment, skills, services, project aliases,
case studies, contact details and SEO. Check scripts/personalize.mjs for
hardcoded links and page mappings. Match the existing space and line
lengths. Check every route including reference articles, privacy, resources,
playground, footers, metadata, alt text, icons and web manifest.
Replace or clearly attribute third-party work. Flag any unresolved items.

Map approved media through src/assets.json and approved/. Keep placeholders
where material is missing. Replace the public résumé PDF and update its
filename, links, labels and tests together. Keep private drafts out of Git.
Update review/dialogue.json, scripts/guide.json and review/portfolio.json
skill mappings. Match the spoken bio to the captions. Update pronunciation,
render and stage licensed speech with word timings. If no model is available,
list the remaining recordings instead of presenting old speech as mine.

Run npm ci, npm run build:deploy, npm run preview:ashar and, in a second
terminal, npm run test:guide. Check desktop and mobile, playback, mute,
hover, focus, project navigation and the PDF. Report remaining references
and files changed. Wait for my approval before publishing.
```
