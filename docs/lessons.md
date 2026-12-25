# Lessons

- **2026-12-25, one file per clip does not scale.** 911 MP3s made builds take minutes and an Artifact upload impractical. Packed per lesson with a byte index: 55 files, an 11 s build, and one download per lesson.
- **2026-12-25, code split across files broke offline.** The scheduler library loads its model as a lazy chunk at every start, and the service worker had not stored it. The build now makes a single script, and the worker stores what the page names when it installs.
- **2026-12-25, corrected text and old recordings drift apart.** `apply-fixes.mjs` defers changes you can hear inside long recordings instead of letting the transcript contradict the voice.
- **2026-12-25, YouTube's `ar` captions can be a translation.** On videos with English subtitles the `ar` track is sometimes machine-translated from them, fluent and not what was said. Only `ar-orig` is a transcript.
- **2026-12-25, scoring favoured the wrong ق.** Whisper writes the city's glottal ق as أ, which counted as an error, so takes with a formal q won. `local-tts.mjs collect` now treats the two as one letter and prefers the take without q. If every take is formal, write the word with a hamza in `unit-NN.spoken.txt` (أَبِل for قبل).
- **2026-12-25, a gap-fill's wrong options must make wrong sentences.** The English shows only after the answer, so an option that also fits is a second right answer. A second reader found nine such gaps in Unit 7; read each sentence once with every option.
- **2026-12-25, one corrected line in an old conversation.** Rebuilding the conversation from its single lines made it 60% slower, and the shared reference voice came out up to an octave off. Copying the voice from the very line being replaced matched pitch within about 10 Hz; splicing at the pauses left the rest untouched.
- **2026-12-25, listen before re-recording.** One of the 17 waiting corrections (ست أيام) was already what the voice said; only the page was wrong.
