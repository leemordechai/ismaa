#!/usr/bin/env node
// Joins the encoded clips into one file per lesson (words, and everything else), so a lesson's
// sound is one small download. Writes public/audio/*.mp3 and src/lib/content/audio-index.json.
//   npm run audio     encodes new recordings, then runs this
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';

const CONTENT = 'src/lib/content/';
const OUT = 'public/audio/';
const stale = new Set(JSON.parse(readFileSync('scripts/stale-audio.json', 'utf8')));

const packs = new Map(); // name -> [[clip, bytes]]
const placed = new Set();
for (const f of readdirSync(CONTENT).filter((f) => /^unit-\d+\.json$/.test(f)).sort()) {
	const unit = JSON.parse(readFileSync(CONTENT + f, 'utf8'));
	for (const lesson of unit.lessons)
		for (const block of lesson.blocks) {
			const name = `u${unit.n}-${lesson.n}${block.type === 'vocab' ? 'w' : 'x'}`;
			const walk = (v) => {
				if (v && typeof v === 'object') Object.values(v).forEach(walk);
				if (typeof v !== 'string' || !v.startsWith('audio/tts/') || placed.has(v) || stale.has(v)) return;
				const file = v.replace(/^audio\//, '.audio-cache/').replace(/\.wav$/, '.mp3');
				if (!existsSync(file)) return;
				placed.add(v);
				if (!packs.has(name)) packs.set(name, []);
				packs.get(name).push([v.slice('audio/tts/'.length, -'.wav'.length), readFileSync(file)]);
			};
			walk(block);
		}
}
if (!placed.size) throw new Error('No clips in .audio-cache. Run node scripts/encode-audio.mjs first.');

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const index = {}; // file name -> clips in order, with their length in bytes
for (const [name, clips] of packs) {
	const body = Buffer.concat(clips.map(([, b]) => b));
	// The name changes with the sound, so a phone never pairs an old file with a new index.
	const file = `${name}-${createHash('sha256').update(body).digest('hex').slice(0, 8)}`;
	writeFileSync(`${OUT}${file}.mp3`, body);
	index[file] = clips.map(([c, b]) => [c, b.length]);
}
writeFileSync(`${CONTENT}audio-index.json`, JSON.stringify(index).replaceAll('],"', '],\n"') + '\n');
console.log(`${placed.size} clips in ${packs.size} files`);
