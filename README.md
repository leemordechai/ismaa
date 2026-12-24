# اِسْمَع · Ismaʿ

A personal, listening-first web app for learning **Palestinian Arabic** — built for one learner going from A2 to B1 comprehension of real speech: street conversation, news discourse, and testimony from Gaza.

**The documents:**
- [PLAN.md](PLAN.md) — vision, pedagogy, architecture, phases, risks
- [CURRICULUM.md](CURRICULUM.md) — the full A2→B1 trajectory (5 arcs, 20 units)
- [RESOURCES.md](RESOURCES.md) — verified free resources, licensing posture, TTS pipeline

## Two ways to use it

One build, two homes:

- **Artifact** (private, on claude.ai): progress is kept with the Claude account and shared between phone and computer; "Practice" and "Ask" use Claude. https://claude.ai/artifact/Fzf8Q7UBcKg3FWSmhhn7AQ
- **Phone app** (GitHub Pages, https://leemordechai.github.io/ismaa/): installs to the home screen and works offline. No Claude, progress stays on the device; Options has backup and restore.

## Run

```bash
npm install
npm run dev        # local
npm run build      # static build in build/, works from any folder
npm test           # course data, progress and scheduling
npm run check      # types
```

New sound: see AUTHORING.md. `static/` holds the WAV and PNG masters and is not deployed; `public/` is.

Updating the Artifact: publish `build/` again to slug `796cd544-4df1-4a08-80e5-bf99e8703801` with `publish_files`, without `404.html`, `sw.js`, `manifest.webmanifest`, the `.woff` fonts and unchanged files; remove the old hashed files in the same call.

## Status

Units 1–6 (36 lessons, 300 words). Units 1–5 have generated voices and one real clip each; **Unit 6 has no recordings yet**: the Gemini key has run out of prepaid credit. `node scripts/pending-audio.mjs` lists what is missing.

In December 2026 Claude Opus 5.6 re-read every lesson and corrected 112 things. 17 more wait in `content-src/deferred-fixes.json`, most because the recording says the old text. No native speaker has reviewed the course.

Next: Unit 6 recordings, a native reader, then Unit 7 القدس. `content-src/TAUGHT.md` is the generated list of everything taught.
