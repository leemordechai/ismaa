#!/usr/bin/env node
// Encodes the WAV masters in static/audio/tts to small MP3s in .audio-cache (not in git).
//   npm run audio          (needs ffmpeg; skips files already up to date, then packs per lesson)
// static/ holds the masters and is not served; public/ is what gets built and deployed.
import { readdir, mkdir, stat } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import os from 'node:os';

const run = promisify(execFile);
const SRC = 'static/audio/tts';
const OUT = '.audio-cache/tts';

const jobs = [];
for (const f of await readdir(SRC, { recursive: true })) {
	if (!f.endsWith('.wav')) continue;
	const from = path.join(SRC, f);
	const to = path.join(OUT, f.replace(/\.wav$/, '.mp3'));
	const [a, b] = await Promise.all([stat(from), stat(to).catch(() => null)]);
	if (!b || b.mtimeMs < a.mtimeMs) jobs.push({ from, to });
}

let done = 0;
const failed = [];
async function worker() {
	for (let j = jobs.pop(); j; j = jobs.pop()) {
		await mkdir(path.dirname(j.to), { recursive: true });
		try {
			// Speech at 24 kHz mono: 48 kb/s is transparent. loudnorm evens out the different voices.
			await run('ffmpeg', ['-v', 'error', '-y', '-i', j.from, '-af', 'loudnorm=I=-18:TP=-2:LRA=11', '-ar', '24000', '-ac', '1', '-b:a', '48k', j.to]);
			done++;
		} catch (e) {
			failed.push(`${j.from}: ${e.message}`);
		}
	}
}
await Promise.all(Array.from({ length: Math.max(2, Math.floor(os.cpus().length / 2)) }, worker));
console.log(`${done} encoded, ${failed.length} failed`);
if (failed.length) {
	console.error(failed.join('\n'));
	process.exit(1);
}
