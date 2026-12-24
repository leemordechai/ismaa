// The saved state and the pure functions over it: loading, migrating, merging two devices.
import { fromSm2, lastReview, type Card } from './srs.ts';

/** A word added from a conversation or story rather than from a unit. */
export interface ExtraWord {
	ar: string;
	en: string;
	he: string;
	ex?: { ar: string; en: string };
}

export interface Saved {
	v: 2;
	lessonsDone: Record<string, number>; // "unit-01/3" -> when finished
	scores: Record<string, [number, number]>; // right first time, out of
	cards: Record<string, Card>;
	extra: Record<string, ExtraWord>;
	lastStudied: number;
}

/** Choices about this device. Not synced. */
export interface Prefs {
	voices: boolean;
	rate: number;
}

export const empty = (): Saved => ({ v: 2, lessonsDone: {}, scores: {}, cards: {}, extra: {}, lastStudied: 0 });

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === 'object' && !Array.isArray(x);

/** Reads either format. Returns null for anything that is not a saved copy of this app. */
export function parseSaved(x: unknown): Saved | null {
	if (!isObj(x) || !isObj(x.cards) || !isObj(x.lessonsDone)) return null;
	if (x.v === 2) {
		const s = { ...empty(), ...x } as Saved;
		s.cards = Object.fromEntries(
			Object.entries(s.cards).filter(([, c]) => Array.isArray(c) && c.length === 10 && c.every((n) => Number.isFinite(n)))
		);
		return s;
	}
	const s = empty();
	s.lastStudied = Number(x.lastStudied) || 0;
	for (const k of Object.keys(x.lessonsDone)) s.lessonsDone[k] = s.lastStudied || 1;
	for (const [id, c] of Object.entries(x.cards)) s.cards[id] = fromSm2(c as Parameters<typeof fromSm2>[0]);
	return s;
}

/** Same result whichever side comes first, so two devices settle on one state. */
export function merge(a: Saved, b: Saved): Saved {
	const out = empty();
	out.lastStudied = Math.max(a.lastStudied, b.lastStudied);
	for (const s of [a, b]) {
		for (const [k, t] of Object.entries(s.lessonsDone)) out.lessonsDone[k] = Math.min(t, out.lessonsDone[k] ?? Infinity);
		for (const [k, v] of Object.entries(s.scores)) {
			const o = out.scores[k];
			if (!o || v[0] / v[1] > o[0] / o[1]) out.scores[k] = v;
		}
		for (const [k, c] of Object.entries(s.cards)) {
			const o = out.cards[k];
			if (!o || lastReview(c) > lastReview(o) || (lastReview(c) === lastReview(o) && c[0] > o[0])) out.cards[k] = c;
		}
		for (const [k, w] of Object.entries(s.extra)) out.extra[k] ??= w;
	}
	return out;
}

/** Key order must not matter when deciding whether two copies differ. */
export function canonical(x: unknown): string {
	return JSON.stringify(x, (_, v) =>
		isObj(v) ? Object.fromEntries(Object.entries(v).sort(([p], [q]) => (p < q ? -1 : 1))) : v
	);
}
