import type { Clip, Unit, VocabItem, CognateEntry } from '../types.ts';
import clipList from './clips.json';
import { units as unitList } from './trajectory.ts';
import { progress } from '../progress.svelte.ts';

const files = import.meta.glob<Unit>('./unit-*.json', { eager: true, import: 'default' });

/** Units marked 'ready' in trajectory.ts. A new unit needs only its JSON and that flag. */
export const contentUnits: Record<string, Unit> = {};
for (const meta of unitList) {
	const unit = files[`./${meta.id}.json`];
	if (unit && meta.status === 'ready') contentUnits[meta.id] = unit;
}

export interface Word extends Omit<VocabItem, 'example' | 'register' | 'pos'> {
	example?: { ar: string; en: string };
	register?: VocabItem['register'];
	pos?: string;
	unit?: Unit;
	lesson?: number;
}

export const vocab: Record<string, Word> = {};
export const cognates: (CognateEntry & { unit: Unit; lesson: number })[] = [];
for (const unit of Object.values(contentUnits)) {
	for (const lesson of unit.lessons) {
		for (const block of lesson.blocks) {
			if (block.type === 'vocab') for (const w of block.items) vocab[w.id] = { ...w, unit, lesson: lesson.n };
			if (block.type === 'cognates') for (const c of block.items) cognates.push({ ...c, unit, lesson: lesson.n });
		}
	}
}

/** A word by card id, whether it came from a unit or was added from practice. */
export function allWords(id: string): Word | undefined {
	if (vocab[id]) return vocab[id];
	const x = progress.saved.extra[id];
	return x && { id, ar: x.ar, arPlain: x.ar, en: x.en, he: x.he, example: x.ex };
}

export function lessonVocab(unit: Unit, n: number): VocabItem[] {
	return unit.lessons.find((l) => l.n === n)?.blocks.flatMap((b) => (b.type === 'vocab' ? b.items : [])) ?? [];
}

/** Real recordings that close a lesson. */
export function lessonClips(unit: string, n: number): Clip[] {
	return (clipList as Clip[]).filter((c) => c.unit === unit && c.lesson === n);
}

export { unitList };
