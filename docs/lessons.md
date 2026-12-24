# Lessons

- **2026-12-25, one file per clip does not scale.** 911 MP3s made builds take minutes and an Artifact upload impractical. Packed per lesson with a byte index: 55 files, an 11 s build, and one download per lesson.
- **2026-12-25, code split across files broke offline.** The scheduler library loads its model as a lazy chunk at every start, and the service worker had not stored it. The build now makes a single script, and the worker stores what the page names when it installs.
- **2026-12-25, corrected text and old recordings drift apart.** `apply-fixes.mjs` defers changes you can hear inside long recordings instead of letting the transcript contradict the voice.
