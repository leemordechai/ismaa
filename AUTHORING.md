# AUTHORING — how to build a unit (the cheap way)

The unit pipeline is two phases with very different quality requirements. Match the model to the phase.

## Which model for what

| Phase | Model | Why |
|---|---|---|
| **Authoring** (the compact source file, and any correction to Arabic or cognates) | The strongest model available, high effort. December 2026: **Opus 5.6** (`claude-opus-5-6`) or Fable 5.2 (`claude-fable-5-2`) | The step where quality cannot be bought back. Weaker models invent dialect forms and etymologies with confidence. |
| **Pipeline** (compile, audio, QA, deploy) | **Sonnet 5.6** (`claude-sonnet-5-6`), low effort | Checklist work over scripts that validate themselves. |

Never let a small model touch content or cognates, or push to main. A second read by a fresh session catches what the author cannot: the December 2026 audit found 129 candidate errors in 36 finished lessons.

## The pipeline (playbook)

```bash
# 1. AUTHOR content-src/unit-NN.src.json   (the only creative step — schema below)
#    Pick the L6 youtubeId first (Ask Project search) so it goes straight in.
#    BEFORE writing: read content-src/TAUGHT.md — the generated inventory of every
#    taught word, grammar point, and cognate. Don't re-teach; revisit deliberately.

# 2. Compile + validate (also emits split TTS manifests):
node scripts/build-unit.mjs content-src/unit-NN.src.json
#    Fix validation errors in the source, recompile. Zero errors before proceeding.

# 3. Flip the unit's status to 'ready' in src/lib/content/trajectory.ts (units load by file name).
#    Then refresh the taught inventory:
node scripts/inventory.mjs        # regenerates content-src/TAUGHT.md (checked in)

# 4. Audio. COSTS MONEY: the key's free tier ended (HTTP 402, December 2026). Get the owner's OK first.
node scripts/pending-audio.mjs    # everything missing or stale -> scripts/pending-audio.json, with a character count
node scripts/tts.mjs --jobs scripts/pending-audio.json --delay 6500   # WAV masters into static/; exits 1 if any job failed
npm run audio                     # encodes to .audio-cache, packs one MP3 per lesson into public/audio (needs ffmpeg)
#    No recordings? The unit still ships: the build hides play buttons that have no sound.
#    After re-recording a corrected line, take it out of scripts/stale-audio.json.

# 5. Cover: a FREE backend only (never Gemini/Imagen; it bills per image). Prompt: editorial flat illustration,
#    landscape 4:3, [unit scene], warm cream bg #F8F5EE, palette olive #5C6B3C / clay #A8442F /
#    ink #211D18 / muted gold, paper-grain, tatreez zigzag along bottom edge only,
#    NO text/letters/numbers anywhere, no gloss/gradients/3D. Master: static/img/covers/unit-NN.png. Eyeball it, then
ffmpeg -i static/img/covers/unit-NN.png -vf scale=1000:-1 public/img/covers/unit-NN.webp

# 6. Check
npm test; npm run check; npm run build
#    then load all 6 lessons in browse at 390 px: no console errors, nothing wider than the screen.

# 7. Ship: commit ("Unit N: <theme>, <key contents>"), push to main only with the owner's OK (it deploys),
#    and update the Artifact (README, "Updating the Artifact"). Update the README status.
```

## Correcting text that is already live

Put corrections in a JSON file and run `node scripts/apply-fixes.mjs <file>`: it changes the unit JSON and the compact source together. A change you can hear inside a long recording is deferred to `content-src/deferred-fixes.json` so text and sound keep matching. After re-recording: `node scripts/apply-fixes.mjs content-src/deferred-fixes.json --with-recordings`.

**Voice roster (verified):** Sulafat (warm F — vocab/cloze/monologues), Algieba (smooth M), Charon (deep M — drivers, older men, news), Iapetus (clear M — grammar examples, drills). Two speakers max per dialogue (API limit).

## Compact source schema (`content-src/unit-NN.src.json`)

Top level: `n, arc, title, titleAr, mission, registerMix {street,news,shared}=100, lessons[]`.
Everything mechanical (ids → `uN-`, audio paths, arPlain, block order, match pairs) is derived — never write paths.

Each lesson: `title, titleAr, canDo, intro, weight?` plus any of (rendered in this fixed order — exercises always after the listening):

```jsonc
"vocab": [{ "id":"suq", "ar":"سوق", "en":"market", "he":"שוק", "pos":"noun", "reg":"street",
            "ex":["سؤال بالعربي.","English."], "root":"س و ق"?, "note":"..."?,
            "cog": ["shifted","שוק","story"]?, "matchEn":"shorter label for match"? }],

"dialogue": { "t":"Title", "tAr":"عنوان", "sit":"situation line",
              "voices": { "بياع":["Bayya3","Charon"], "زبون":["Zabun","Algieba"] },  // Arabic name -> [LatinLabel, GeminiVoice]
              // optional 3rd element "news": speaker reads in formal MSA broadcast style
              // (anchors, spokesmen): "المذيع":["Muthi3","Charon","news"]
              "lines": [["بياع","عربي","English"], ...] },

"listen":   { "t":..., "tAr":..., "brief":..., "speaker":"تيتا", "voice":"Sulafat",
              "sty": "full custom TTS style prompt"?,   // overrides the monologue style (e.g. mixed registers)
              "pre":["listen-for 1", ...],
              "lines":[["عربي","English"], ...],            // OR for real clips:
              "youtubeId":"....",                            // (then no lines/voice)
              "qs": [["prompt",["opt1","opt2","opt3","opt4"],0,"why?"], ...] },

"quiz":  [["prompt",[...],0,"why?"], ["@vocabid","Play it. What does it mean?",[...],0], ...],
"match": ["id1","id2",..., ["raw عربي","raw english","@idForAudio"?]],
"cloze": [["جملة فيها ____.","English.",["أ","ب","ج"],0], ...],
"grammar": [{ "ar":"الظاهرة", "exp":"explanation", "ex":[["عربي","English"],...] }],
"cognates": [["عربي","עברית","true|shifted|false-friend|loan","story"], ...]
```

Counts per content lesson (the Unit-2+ standard): 10 vocab, dialogue or listen (8–10 lines), quiz 5–6, match 7–8, cloze 5–6, grammar 2 points × 2–3 examples, cognates 2–4. L6 = review: intro, audio-first quiz (8, via `@id`), match 8 (mixed), cloze 6 (mixed), listen with `youtubeId` + `pre` only.

## Content rules (unchanged, binding)

CLAUDE.md rules apply: script-only, vowelized headwords, urban koine, honest cognates (omit when unsure), register tags, real media for free listening, sources field. The compiler enforces structure; **you** still own dialect accuracy and cognate honesty — that's why authoring stays on the strongest model.
