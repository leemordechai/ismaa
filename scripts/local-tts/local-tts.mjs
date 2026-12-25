#!/usr/bin/env node
// Free recordings from an open dialect model, on the GPU desktop (setup and licence: RESOURCES.md).
//
//   node scripts/local-tts/local-tts.mjs prepare <workdir>   pending clips -> jobs, reference voices
//   ... generate.py and score.py on the GPU desktop ...
//   node scripts/local-tts/local-tts.mjs collect <workdir>   best take of each -> static/audio/tts
//   node scripts/local-tts/local-tts.mjs splice u2/d3 17.525 19.534 u2/d3-l08
//        puts one redone line (a clip or a .wav file) into a whole recording, between two pauses (seconds, or "end")
//
// What to say comes from content-src/unit-NN.spoken.txt: one "clip|text" per line, the text fully
// vowelled the way it is pronounced ("|" again splits a long passage into separately made parts).
// Plain spelling is misread about a third of the time; vowelled text about as rarely as the older voices.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pendingAudio } from '../pending-audio.mjs';

const [mode, work, ...cut] = process.argv.slice(2);
if (!['prepare', 'collect', 'splice'].includes(mode) || !work) throw new Error('usage: local-tts.mjs prepare|collect <workdir>, or splice <dialogue> <from> <to> <line>');
const json = (f) => JSON.parse(readFileSync(path.join(work, f), 'utf8'));
const save = (f, v) => writeFileSync(path.join(work, f), JSON.stringify(v));

// The course's own voices, continued from one clean line of each. All four are synthetic.
const REFS = {
	Sulafat: ['u1/d1-l04', 'في مظاهرة كبيرة في وسط البلد، الناس كلها نزلت عالشارع.'],
	SulafatNews: ['u5/d4-l07', 'يعني لا تؤكدون ولا تنفون؟'],
	Algieba: ['u1/d1-l11', 'هيك الوضع صعب عالكل. بدي أشوف الأخبار المسا.'],
	Charon: ['u3/d2-l08', 'بتلاقي سوق العطارين قدامك، الخان قباله بالظبط.'],
	Iapetus: ['u1/d4-l02', 'أنا هلّق عند الدوار، في أزمة سير فظيعة.']
};

/** Pending clips with their voice, words before sentences; whole dialogues are joined from their lines. */
function wanted() {
	const pending = new Set(pendingAudio());
	const spoken = new Map();
	for (const f of readdirSync('content-src').filter((f) => f.endsWith('.spoken.txt')))
		for (const l of readFileSync(`content-src/${f}`, 'utf8').split('\n').filter(Boolean)) {
			const [clip, ...parts] = l.trim().split('|');
			spoken.set(`${+f.match(/\d+/)[0]}/${clip}`, parts);
		}
	// Units 1 to 3 have no compact source; their first job files say who spoke what.
	const cast = new Map();
	for (const f of readdirSync('scripts').filter((f) => /^u\d+-audio.*\.json$/.test(f)))
		for (const j of JSON.parse(readFileSync(`scripts/${f}`, 'utf8'))) if (REFS[j.voice]) cast.set(j.out.replace('static/', ''), j.voice);
	const clips = [];
	const joined = [];
	for (const f of readdirSync('src/lib/content').filter((f) => /^unit-\d+\.json$/.test(f))) {
		const unit = JSON.parse(readFileSync(`src/lib/content/${f}`, 'utf8'));
		const source = `content-src/${f.replace('.json', '.src.json')}`;
		const compact = existsSync(source) ? JSON.parse(readFileSync(source, 'utf8')) : null;
		const add = (audio, voice, kind) => {
			if (!audio || !pending.has(audio)) return;
			const clip = path.basename(audio, '.wav');
			const parts = spoken.get(`${unit.n}/${clip}`);
			if (!parts) throw new Error(`no spoken text for ${clip}: add it to content-src/${f.replace('.json', '.spoken.txt')}`);
			clips.push({ audio, id: `u${unit.n}_${clip}`, voice, kind, parts });
		};
		unit.lessons.forEach((lesson, li) => {
			for (const b of lesson.blocks) {
				if (b.type === 'vocab') for (const v of b.items) add(v.audio, 'Sulafat', 'word'), add(v.audioEx, 'Sulafat', 'sentence');
				if (b.type === 'cloze') for (const c of b.items) add(c.audio, 'Sulafat', 'sentence');
				if (b.type === 'grammar') for (const p of b.points) for (const e of p.examples) add(e.audio, 'Iapetus', 'sentence');
				if (b.type === 'listen') add(b.audio, compact?.lessons[li].listen?.voice ?? cast.get(b.audio) ?? 'Sulafat', 'long');
				if (b.type === 'dialogue') {
					const voices = compact?.lessons[li].dialogue?.voices ?? {};
					for (const l of b.lines) {
						const [, name, style] = voices[l.speaker] ?? [];
						add(l.audio, name === 'Sulafat' && style === 'news' ? 'SulafatNews' : (name ?? cast.get(l.audio)), 'sentence');
					}
					if (pending.has(b.audio)) joined.push({ audio: b.audio, lines: b.lines.map((l) => l.audio) });
				}
			}
		});
	}
	return { clips, joined };
}
const RATE = 24000;
// 16-bit mono samples, silence trimmed, every line brought to the same loudness.
const samples = (f) => {
	const b = readFileSync(f);
	const at = b.indexOf('data') + 8;
	return Float32Array.from(new Int16Array(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + ((b.length - at) & ~1))), (v) => v / 32768);
};
const read = (f) => {
	const s = samples(f);
	let from = 0;
	let to = s.length;
	while (from < to && Math.abs(s[from]) < 0.01) from++;
	while (to > from && Math.abs(s[to - 1]) < 0.01) to--;
	const cut = s.slice(Math.max(0, from - RATE * 0.06), Math.min(s.length, to + RATE * 0.12));
	const rms = Math.sqrt(cut.reduce((n, v) => n + v * v, 0) / cut.length);
	const peak = cut.reduce((n, v) => Math.max(n, Math.abs(v)), 0);
	const gain = Math.min(0.1 / rms, 0.95 / peak);
	return cut.map((v) => v * gain);
};
const join = (parts, gap) => {
	const quiet = (s) => new Float32Array(Math.round(RATE * s));
	const all = [quiet(0.12), ...parts.flatMap((p, i) => (i ? [quiet(gap), p] : [p])), quiet(0.2)];
	const out = new Float32Array(all.reduce((n, p) => n + p.length, 0));
	let at = 0;
	for (const p of all) out.set(p, at), (at += p.length);
	return out;
};
const write = (audio, sound) => {
	const pcm = Buffer.from(Int16Array.from(sound, (v) => Math.round(v * 32767)).buffer);
	const h = Buffer.alloc(44);
	h.write('RIFF', 0), h.writeUInt32LE(36 + pcm.length, 4), h.write('WAVEfmt ', 8), h.writeUInt32LE(16, 16);
	h.writeUInt16LE(1, 20), h.writeUInt16LE(1, 22), h.writeUInt32LE(RATE, 24), h.writeUInt32LE(RATE * 2, 28);
	h.writeUInt16LE(2, 32), h.writeUInt16LE(16, 34), h.write('data', 36), h.writeUInt32LE(pcm.length, 40);
	mkdirSync(path.dirname(`static/${audio}`), { recursive: true });
	writeFileSync(`static/${audio}`, Buffer.concat([h, pcm]));
};
const takeId = (c, part, take) => `${c.id}__${part}_${take}`;

if (mode === 'splice') {
	const [from, to, line] = cut;
	const whole = samples(`static/audio/tts/${work}.wav`);
	const at = Math.round(from * RATE);
	const end = to === 'end' ? whole.length : Math.round(to * RATE);
	const loudness = (s) => {
		const voiced = s.filter((v) => Math.abs(v) > 0.01);
		return Math.sqrt(voiced.reduce((n, v) => n + v * v, 0) / voiced.length);
	};
	const fresh = read(line.endsWith('.wav') ? line : `static/audio/tts/${line}.wav`);
	const gain = loudness(whole.slice(at, end)) / loudness(fresh);
	const quiet = new Float32Array(RATE * 0.1);
	const parts = [whole.slice(0, at), quiet, fresh.map((v) => Math.max(-0.99, Math.min(0.99, v * gain))), quiet, whole.slice(end)];
	const out = new Float32Array(parts.reduce((n, p) => n + p.length, 0));
	parts.reduce((n, p) => (out.set(p, n), n + p.length), 0);
	write(`audio/tts/${work}.wav`, out);
	console.log(`${work}: ${(whole.length / RATE).toFixed(1)} s -> ${(out.length / RATE).toFixed(1)} s`);
} else if (mode === 'prepare') {
	mkdirSync(path.join(work, 'refs'), { recursive: true });
	for (const [k, [clip]] of Object.entries(REFS)) cpSync(`static/audio/tts/${clip}.wav`, path.join(work, 'refs', `${k}.wav`));
	save('refs.json', Object.fromEntries(Object.entries(REFS).map(([k, [, text]]) => [k, text])));
	const jobs = [];
	for (const c of wanted().clips) {
		if (!REFS[c.voice]) throw new Error(`${c.id}: no reference for voice ${c.voice}`);
		c.parts.forEach((text, p) => {
			for (let t = 1; t <= (c.kind === 'word' ? 6 : 4); t++) jobs.push({ id: takeId(c, p, t), text, ref: c.voice, speed: c.kind === 'word' ? 0.75 : 0.92 });
		});
	}
	save('jobs.json', jobs);
	save('items.json', jobs.map((j) => ({ id: j.id, text: j.text, wav: `takes/${j.id}.wav` })));
	console.log(`${jobs.length} takes to make`);
} else {
	const scores = new Map(json('scores.json').map((s) => [s.id, s]));
	const distance = (a, b) => {
		let p = Array.from({ length: b.length + 1 }, (_, i) => i);
		for (let i = 1; i <= a.length; i++) {
			const c = [i];
			for (let j = 1; j <= b.length; j++) c.push(Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)));
			p = c;
		}
		return p[b.length] / Math.max(a.length, b.length, 1);
	};
	// Letters only, as in score.py, but with ق and hamza as one letter: Whisper writes the city's ق as أ.
	const letters = (t) =>
		t
			.replace(/[\u064B-\u065F\u0670\u0640]/g, '')
			.replace(/[أإآٱءئؤق]/g, 'ا')
			.replace(/ة/g, 'ه')
			.replace(/ى/g, 'ي')
			.replace(/[^\u0621-\u064A]/g, '');
	const { clips, joined } = wanted();
	const made = new Map();
	const weak = [];
	for (const c of clips) {
		const best = c.parts.map((text, p) => {
			const takes = [1, 2, 3, 4, 5, 6]
				.map((t) => scores.get(takeId(c, p, t)))
				.filter((s) => s && s.cer < 9)
				.map((s) => ({ ...s, cer: +distance(letters(text), letters(s.heard)).toFixed(3) }));
			const least = Math.min(...takes.map((s) => s.cer));
			// The course's ق is the city's catch in the throat, so a formal q loses to an equally clear take without one.
			const clear = takes.filter((s) => s.cer <= least + 0.001);
			const formal = (s) => (s.ipa.match(/q/g) ?? []).length;
			const fewest = Math.min(...clear.map(formal));
			// Of those, keep the one that sounds most like the others: no odd vowels.
			const good = clear.filter((s) => formal(s) === fewest);
			const odd = (s) => takes.reduce((n, o) => n + distance(s.ipa, o.ipa), 0);
			const pick = good.sort((a, b) => odd(a) - odd(b))[0];
			if (!pick || pick.cer > (c.kind === 'word' ? 0.2 : 0.12)) weak.push({ id: c.id, part: p, cer: pick?.cer, heard: pick?.heard, ipa: pick?.ipa, text });
			return pick;
		});
		if (best.includes(undefined)) continue;
		made.set(c.audio, best.map((s) => read(path.join(work, 'takes', `${s.id}.wav`))));
		write(c.audio, join(made.get(c.audio), 0.45));
	}
	// Units 1 to 5 were recorded as whole conversations. Do not rebuild one from its slow single lines for one correction.
	for (const d of joined)
		if (d.lines.every((l) => made.has(l))) write(d.audio, join(d.lines.flatMap((l) => made.get(l)), 0.5));
		else console.log(`${d.audio}: put the new line into the old conversation with "splice"`);
	console.log(`${made.size} of ${clips.length} clips and ${joined.filter((d) => d.lines.every((l) => made.has(l))).length} whole dialogues written; ${weak.length} to check by ear or redo`);
	for (const w of weak) console.log(`${w.id} part ${w.part} cer ${w.cer}\n  said  ${w.text}\n  heard ${w.heard} | ${w.ipa}`);
}
