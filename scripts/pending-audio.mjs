#!/usr/bin/env node
// Which recordings the course refers to but the app cannot play yet: never generated,
// or listed in scripts/stale-audio.json because the text was corrected after recording.
// The build hides those play buttons.
//
//   node scripts/pending-audio.mjs     writes scripts/pending-audio.json, a job file for tts.mjs
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const CONTENT = `${root}src/lib/content/`;
const STALE = `${root}scripts/stale-audio.json`;

const unitFiles = () => readdirSync(CONTENT).filter((f) => /^unit-\d+\.json$/.test(f));

export function pendingAudio() {
	const refs = new Set();
	const walk = (v) => {
		if (typeof v === 'string') {
			if (v.startsWith('audio/tts/')) refs.add(v);
		} else if (v && typeof v === 'object') Object.values(v).forEach(walk);
	};
	for (const f of unitFiles()) walk(JSON.parse(readFileSync(CONTENT + f, 'utf8')));
	const stale = new Set(existsSync(STALE) ? JSON.parse(readFileSync(STALE, 'utf8')) : []);
	const packed = new Set(Object.values(JSON.parse(readFileSync(`${CONTENT}audio-index.json`, 'utf8'))).flatMap((clips) => clips.map(([c]) => `audio/tts/${c}.wav`)));
	return [...refs].filter((r) => stale.has(r) || !packed.has(r)).sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const pending = new Set(pendingAudio().map((r) => `static/${r}`));
	const tmp = `${root}scripts/pending-audio.json`;
	const jobs = [];
	for (const f of unitFiles()) {
		execFileSync('node', [`${root}scripts/gen-manifest.mjs`, CONTENT + f, tmp]);
		jobs.push(...JSON.parse(readFileSync(tmp, 'utf8')).filter((j) => pending.has(j.out)));
	}
	writeFileSync(tmp, JSON.stringify(jobs, null, '\t'));
	const chars = jobs.reduce((n, j) => n + j.text.length, 0);
	console.log(`${jobs.length} recordings pending (${chars} characters) -> scripts/pending-audio.json`);
	if (jobs.length !== pending.size) console.error(`warning: ${pending.size - jobs.length} pending files have no job`);
}
