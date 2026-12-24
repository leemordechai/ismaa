#!/usr/bin/env node
// Applies reviewed text corrections to the unit JSON and, for units that have one, to the
// compact source in content-src/, keeping both in step and leaving their layout alone.
//
//   node scripts/apply-fixes.mjs <fixes.json> [--with-recordings]
//
// A fix: { unit, path, old, new, why, spoken }. `new: null` deletes the cognate entry that holds
// the text. `spoken` marks a change you can hear. Such a fix inside a long recording (a whole
// dialogue or monologue) is put in content-src/deferred-fixes.json, so text and sound keep
// matching; --with-recordings applies it anyway and marks the recording stale. A changed
// single-sentence clip is always marked stale (scripts/stale-audio.json) and hidden until redone.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const [file] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const withRecordings = process.argv.includes('--with-recordings');
const STALE = 'scripts/stale-audio.json';
const DEFERRED = 'content-src/deferred-fixes.json';
const read = (f, fallback) => (existsSync(f) ? JSON.parse(readFileSync(f, 'utf8')) : fallback);
const q = (s) => JSON.stringify(s);
const plain = (s) => s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u0640\u06D6-\u06ED]/g, ''); // as in build-unit.mjs
// Labels such as "street" occur everywhere, so they cannot be found by text in the source.
const isLabel = (s) => /^(street|news|shared|true|shifted|false-friend|loan)$/.test(s);

const occurrences = (text, s) => {
	const out = [];
	for (let i = text.indexOf(s); i >= 0; i = text.indexOf(s, i + s.length)) out.push(i);
	return out;
};
const splice = (text, at, length, s) => text.slice(0, at) + s + text.slice(at + length);

/** Where the string at `keys` sits in the file: values appear in the text in document order. */
function locate(text, json, keys, old) {
	let n = 0;
	let found = -1;
	const walk = (v, p) => {
		if (typeof v === 'string') {
			if (p === keys.join('/')) found = n;
			if (v === old) n++;
		} else if (v && typeof v === 'object') for (const k of Object.keys(v)) walk(v[k], p ? `${p}/${k}` : k);
	};
	walk(json, '');
	const isValue = (i) => !/^\s*:/.test(text.slice(i + q(old).length, i + q(old).length + 4)); // not a key
	return occurrences(text, q(old)).filter(isValue)[found];
}

/** Removes the object or array around `pos`, with its key and one comma. */
function removeAround(text, pos) {
	const stack = [];
	let start = -1;
	let depth = 0;
	for (let i = 0; i < text.length; i++) {
		if (i === pos) {
			start = stack.at(-1);
			depth = stack.length;
		}
		const c = text[i];
		if (c === '"') {
			for (i++; text[i] !== '"'; i++) if (text[i] === '\\') i++;
		} else if (c === '{' || c === '[') stack.push(i);
		else if (c === '}' || c === ']') {
			if (start >= 0 && stack.length === depth) {
				let a = text.slice(0, start).replace(/"[^"]*":\s*$/, '');
				let b = text.slice(i + 1);
				if (/,\s*$/.test(a)) a = a.replace(/,\s*$/, '');
				else b = b.replace(/^\s*,/, '');
				return a + b;
			}
			stack.pop();
		}
	}
	throw new Error('unbalanced JSON');
}

const stale = new Set(read(STALE, []));
const deferred = read(DEFERRED, []);
let applied = 0;
let failed = 0;

const fixes = read(file);
// Deletions last and from the end, so that earlier array positions stay valid.
const order = [...fixes.filter((f) => f.new !== null), ...fixes.filter((f) => f.new === null).reverse()];
for (const fix of order) {
	const nn = String(fix.unit).padStart(2, '0');
	const unitFile = `src/lib/content/unit-${nn}.json`;
	const srcFile = `content-src/unit-${nn}.src.json`;
	const where = `U${fix.unit} ${fix.path}`;
	let text = readFileSync(unitFile, 'utf8');
	const json = JSON.parse(text);
	const keys = fix.path.split('/').slice(1);
	const chain = [json];
	for (const k of keys) chain.push(chain.at(-1)?.[k]);
	if (chain.at(-1) !== fix.old) {
		console.error(`SKIPPED ${where}: the text there is not what the fix expects`);
		failed++;
		continue;
	}
	const parent = chain.at(-2);
	if (fix.spoken) {
		const block = chain[4]; // lessons / n / blocks / n
		const long = ['dialogue', 'listen'].includes(block?.type) && block.audio;
		const clip = keys.at(-2) === 'example' ? chain.at(-3).audioEx : parent.audio;
		const recorded = (r) => r && existsSync(`static/${r}`);
		if (recorded(long) && !withRecordings) {
			if (!deferred.some((d) => d.unit === fix.unit && d.path === fix.path)) deferred.push(fix);
			console.log(`deferred ${where}`);
			continue;
		}
		for (const r of [long, clip]) if (recorded(r)) stale.add(r);
	}
	const at = locate(text, json, keys, fix.old);
	if (fix.new === null) text = removeAround(text, at);
	else {
		text = splice(text, at, q(fix.old).length, q(fix.new));
		if (keys.at(-1) === 'ar' && 'arPlain' in parent) {
			// The plain form follows the headword, and match exercises repeat it.
			const i = text.indexOf('"arPlain":', at);
			text = splice(text, text.indexOf('"', i + 10), q(parent.arPlain).length, q(plain(fix.new)));
			text = text.replaceAll(`"ar": ${q(fix.old)}`, `"ar": ${q(fix.new)}`);
		}
	}
	JSON.parse(text);
	writeFileSync(unitFile, text);
	const d = deferred.findIndex((x) => x.unit === fix.unit && x.path === fix.path);
	if (d >= 0) deferred.splice(d, 1);
	applied++;

	if (!existsSync(srcFile)) continue;
	let src = readFileSync(srcFile, 'utf8');
	const hits = occurrences(src, q(fix.old));
	if (isLabel(fix.old)) console.log(`BY HAND ${where}: change it in ${srcFile} too (${fix.old} -> ${fix.new})`);
	else if (!hits.length) console.log(`note ${where}: not in ${srcFile} (already changed, or derived)`);
	else {
		src = fix.new === null ? removeAround(src, hits[0]) : src.replaceAll(q(fix.old), () => q(fix.new));
		JSON.parse(src);
		writeFileSync(srcFile, src);
	}
}
writeFileSync(STALE, JSON.stringify([...stale].sort(), null, '\t') + '\n');
writeFileSync(DEFERRED, JSON.stringify(deferred, null, '\t') + '\n');
console.log(`${applied} of ${fixes.length} applied, ${deferred.length} waiting for new recordings, ${stale.size} clips stale`);
if (failed) process.exit(1);
