// The course data has to hold together: nobody proofreads JSON in the app.
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const dir = 'src/lib/content/';
const units = readdirSync(dir)
	.filter((f) => /^unit-\d+\.json$/.test(f))
	.map((f) => JSON.parse(readFileSync(dir + f, 'utf8')));
const blocks = units.flatMap((u) => u.lessons.flatMap((l: any) => l.blocks.map((b: any) => ({ at: `${u.id} L${l.n} ${b.type}`, b }))));

test('every question has one valid answer and no repeated option', () => {
	for (const { at, b } of blocks) {
		for (const q of [...(b.questions ?? []), ...(b.type === 'cloze' ? b.items : [])]) {
			assert.ok(q.options[q.answer], `${at}: answer index ${q.answer}`);
			assert.equal(new Set(q.options).size, q.options.length, `${at}: repeated option in ${JSON.stringify(q.options)}`);
		}
	}
});

test('a gap-fill sentence has exactly one gap', () => {
	for (const { at, b } of blocks) if (b.type === 'cloze') for (const c of b.items) assert.equal(c.ar.split('____').length, 2, `${at}: ${c.ar}`);
});

test('review cards are keyed by word id, so ids never repeat', () => {
	const ids = blocks.flatMap(({ b }) => (b.type === 'vocab' ? b.items.map((i: any) => i.id) : []));
	assert.equal(new Set(ids).size, ids.length);
});

test('a match exercise shows the same Arabic as the word it practises', () => {
	const byAudio = new Map(blocks.flatMap(({ b }) => (b.type === 'vocab' ? b.items.map((i: any) => [i.audio, i.ar]) : [])));
	for (const { at, b } of blocks) if (b.type === 'match') for (const p of b.pairs) if (byAudio.has(p.audio)) assert.equal(p.ar, byAudio.get(p.audio), at);
});

test('the learner reads Arabic script, never a transliterated headword', () => {
	for (const { at, b } of blocks) if (b.type === 'vocab') for (const i of b.items) assert.doesNotMatch(i.ar + i.example.ar, /[a-z]/i, at);
});

test('every cognate claim is of a known kind', () => {
	const kinds = new Set(['true', 'shifted', 'false-friend', 'loan']);
	for (const { at, b } of blocks) {
		for (const i of b.items ?? []) {
			if (b.type === 'cognates') assert.ok(kinds.has(i.kind) && i.story, at);
			if (i.cognate) assert.ok(kinds.has(i.cognate.kind) && i.cognate.note && i.cognate.he, `${at} ${i.ar}`);
		}
	}
});

test('every packed clip is a whole recording, cut where the index says', () => {
	const index = JSON.parse(readFileSync('src/lib/content/audio-index.json', 'utf8')) as Record<string, [string, number][]>;
	const seen = new Set<string>();
	for (const [file, clips] of Object.entries(index)) {
		const body = readFileSync(`public/audio/${file}.mp3`);
		let at = 0;
		for (const [clip, bytes] of clips) {
			// ffmpeg opens each recording with an ID3 tag; a wrong offset would land mid-sound.
			assert.equal(body.subarray(at, at + 3).toString('latin1'), 'ID3', `${file}: ${clip}`);
			assert.ok(!seen.has(clip), `${clip} is packed twice`);
			seen.add(clip);
			at += bytes;
		}
		assert.equal(at, body.length, file);
	}
	assert.ok(seen.size > 900);
});

test('a real clip gives the learner everything needed to work with it', () => {
	const clips = JSON.parse(readFileSync(dir + 'clips.json', 'utf8')) as any[];
	const lessons = new Set(units.flatMap((u) => u.lessons.map((l: any) => `${u.id} ${l.n}`)));
	for (const c of clips) {
		const at = `${c.unit} L${c.lesson} ${c.title}`;
		assert.ok(lessons.has(`${c.unit} ${c.lesson}`), `${at}: no such lesson`);
		// Short enough to replay several times, which is the point of a clip.
		assert.ok(c.end - c.start >= 5 && c.end - c.start <= 90, `${at}: ${c.end - c.start} s`);
		assert.match(c.youtubeId, /^[\w-]{11}$/, at);
		assert.ok(['subtitles', 'captions'].includes(c.check), `${at}: says nothing about how its text was checked`);
		assert.ok(c.words.length >= 2 && c.questions.length >= 1 && c.lines.length, at);
		for (const w of c.words) assert.ok(w.ar && w.en && w.he, `${at}: ${w.ar}`);
		for (const l of c.lines) assert.doesNotMatch(l.ar, /[a-z]/i, at);
		for (const q of c.questions) {
			assert.ok(q.options[q.answer], at);
			assert.equal(new Set(q.options).size, q.options.length, at);
		}
	}
	for (const u of units) assert.ok(clips.filter((c) => c.unit === u.id).length >= 3, `${u.id} needs three real clips`);
});
