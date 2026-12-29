# Ashar Rashid portfolio content review

The restored site on port 4321 remains unchanged. The private preview on port 4322 now uses the dialogue and skill groups below. The other review files remain proposals. The original inventory is the key to the existing T, N and A identifiers. Nothing here authorizes publication.

## Local Buddy preview

Open [Ashar’s preview](http://127.0.0.1:4322/), select Sound On and start the introduction. Pause over a project or focus its link, spin the skills dial or move through the experience cards. Buddy finishes his current line before offering a short reaction. The homepage read-along ends with the résumé card, which opens a local PDF in a new tab.

- Edit the 85 narration slots in [dialogue.json](../review/dialogue.json). [guide.json](../scripts/guide.json) maps the skills and supplies the employer cues, PDF workspace cue and three visible bio lines. Keep the combined bio and handoff equal to slot `N57152af1b425`. Seven additional captions on reference articles share neutral recorded cues.
- Keep `private/Ashar-Rashid-Resume.pdf` and the WAV cache in `private/guide/` local. The PDF was copied from the supplied `ashar-rashid-resume.pdf`. The local URL can expose contact information to anyone with access to the preview.
- Run `python scripts/render-guide.py <model-directory>` with Kokoro ONNX, NumPy, SoundFile, ONNX Runtime, the v1.0 int8 model and voice bank. An optional slot ID renders only that cue. The preview uses the synthetic af_heart voice. Timing comes from the model's token durations. A missing take leaves its caption available without playing an older recording.
- Run `npm run personalize`, then `npm run preview:ashar`. The build emits separate preview modules and a local manifest. It guards against unexpected changes to the captured bundle. The source files, original clips, 3D geometry, animation code, scrolling and sound controls are preserved. Use `npm run test:guide` and `node tests/personal.mjs` with the server running.

### Voice auditions (selection pending)

The active voice is still `af_heart` at speed 1.05. The isolated auditions use speed 0.96, native pitch and the same opening sentence and résumé handoff. Run `python scripts/audition-guide.py <model-directory>` in the existing Kokoro environment. Files go to `artifacts/voice-auditions/`, outside the website and its narration cache.

| Sample | Kokoro voice | Language |
| --- | --- | --- |
| A | af_kore | US English |
| B | af_sarah | US English |
| C | bf_emma | British English |

The installed English female bank also includes US Alloy, Aoede, Bella, Heart, Jessica, Nicole, Nova, River and Sky, and UK Alice, Isabella and Lily. See the [voice catalog](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md) and [Apache 2.0 model card](https://huggingface.co/hexgrad/Kokoro-82M).

The Python wrapper supports voice ID or style array, speed, language, direct phoneme input and silence trimming. The ONNX graph accepts token IDs, voice style and speed. Phrasing comes from the voice, punctuation and phonemes. There are no dedicated age, pitch, warmth or breathing controls.

The audition interprets “a-shar ra-shid” as `əʃˈɑɹ ɹəʃˈɪd` and the possessive as `əʃˈɑɹz`. Confirm stress and vowels with the listener. After approval, version the cache by model, voice, speed and pronunciation before rendering. The current text-only cache would reuse old takes. Recompute word offsets from each new recording and run the guide playback checks.

## Review files

| File | Contents |
| --- | --- |
| [Portfolio](../review/portfolio.json) | Name, title, short and extended biography, four jobs, five skill groups, six proposed service descriptions, contact, ten project drafts and one unfilled slot |
| [Dialogue](../review/dialogue.json) | 85 new lines by existing narration ID, including mobile, idle, menu, outfit and dormant cues |
| [SEO](../review/seo.json) | Titles and descriptions for the 22 current routes. Social text follows the same title and description. Six reference pages retain separate authorship. |
| [Color tokens](../review/themes.json) | Graphite / Sapphire, Midnight / Ice and Charcoal / Emerald. Each has background, surface, text, muted, accent, secondary accent and text on accent. No default change. |
| [Text fit](../review/fit.csv) | Replacement text by inventory ID, original and proposed character counts, available width, line counts, widest proposed line and measurement source |
| [Media](../review/media.csv) | Each asset ID, dimensions, local placeholder path or rendering hold |
| [Checks](../review/results.json) | Browser and inventory measurement counts, exceptions and color contrast |

## Proposed changes and holds

The full-stack résumé supports Senior Software Engineer, Karachi, 5+ years and the roles at WeUno, Zenyst, Internative Labs and Techigator. It supports release preparation and DevOps handoff. Specific AWS infrastructure ownership needs confirmation. Project details use the supplied accounts of frontend work. No independent employer-system checks were made.

| Existing area | Candidate change | What needs confirmation before editing |
| --- | --- | --- |
| Intro, terminal, title, stats and menu | Ashar’s introduction, skills and career counts | Permission to adapt the captured templates and bindings. Keep the current typing, counters, spacing and transitions. The terminal command is display copy only. |
| Work and case studies | Short carousel labels, user problems, implementation decisions and workflows in the existing order | Project clearance and final descriptions of Ashar’s contribution. The legacy route names identify slots only. Paragraph matches are editorial candidates and can span existing inline links. Confirm each full paragraph, heading and neighboring link as a unit. |
| Eleventh case | Keep a pending label | No verified eleventh project was supplied. Do not substitute another demo. |
| Career, client dial, quotes and press | Career entries and technology names | Review the semantics and rights of these components. Never attribute reference clients, logos, quotes, publications or awards to Ashar. Job summaries must be labeled as experience and must never be rendered as endorsements. |
| Services and contact | Engineering service copy, remote work, LinkedIn and a local form notice | Confirm offered services and public LinkedIn use. Email, phone, public résumé URL and GitHub are unset. The home card links only to the local PDF. Keep submissions and outbound navigation disabled. |
| Assistant and audio | Original guide animation with local preview speech on port 4322 | Replace synthetic takes with final authorized recordings and matching word timings before release. Dormant cues remain dormant. |
| Colors and branding | Optional palette values only | Confirm rights to change existing styles, visual marks and materials. No palette was injected or activated. |
| Articles, privacy, resources and Playground | Neutral reference metadata only | Confirm rights and bylines. Do not assign Ashar as author on reference-only routes. Review the actual privacy notice, canonical domain, structured data, icons, social images and source attribution before public use. |

## Browser and media evidence

Chrome loaded all 22 restored pages at 390 × 844 and 1440 × 900 with external traffic blocked and reduced motion enabled. There were no reported browser errors or horizontal page overflow. A separate blank tab measured 517 proposed entries at both widths. The test never replaced text on the restored pages.

Of 1,034 checks, 524 used element measurements from Chrome, 29 used the inventory, 269 used estimated boxes for dynamic or unmatched text, 176 used illustrative search widths and 36 were non-rendering links. No candidate overflowed horizontally. Eighteen measurements took an extra line, including skill explanations that replace individual names. The full home SEO title used two lines at the illustrative 340 px search width. Actual search rendering varies.

In the CSV, `w` and `px` are CSS pixels. `old` and `lines` are the original and proposed line counts. When the original line count was unavailable, the same test box measured both strings. Individual text tests cannot establish combined inline wrapping, animated caption fit, carousel timing or pinned section alignment. Test those in an authorized integration before applying the changes. Solid token pairs passed the 4.5 to 1 contrast threshold in the tested combinations. This does not certify overlays or shader backgrounds.

The [existing placeholder cache](../artifacts/placeholders/) supplies 782 non-rendering slots from 331 distinct files. All distinct file dimensions were checked. The 38 video slots use eight silent, labeled MP4 variants. Examples include an [image](../artifacts/placeholders/Image-1200x750.webp), a [poster](../artifacts/placeholders/Preview-1280x720.jpg) and a [video placeholder](../artifacts/placeholders/Demo-1280x720.mp4). The remaining 25 rendering assets are on hold. No external stock media or new source code was acquired.

Run `node review/verify.mjs` from this workspace with Chrome and the existing dependencies, inventory, placeholder cache, asset index and both local builds available. It regenerates the two CSV files and results JSON only. The private inventory and artifacts stay local.
