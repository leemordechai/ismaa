import { due, lapses, newCard, rate, type Card, type Grade } from './srs.ts';
import { canonical, empty, merge, parseSaved, type ExtraWord, type Prefs, type Saved } from './store.ts';

const KEY = 'ismaa-progress-v2';
const OLD_KEY = 'ismaa-progress-v1'; // read once, never changed
const PREFS = 'ismaa-prefs';

function read(key: string): unknown {
	try {
		return JSON.parse(localStorage.getItem(key) ?? 'null');
	} catch {
		return null;
	}
}
function write(key: string, value: unknown) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Storage blocked or full: the session still works, and sync may still save it.
	}
}

class Progress {
	saved = $state<Saved>(empty());
	prefs = $state<Prefs>({ voices: true, rate: 1 });
	/** Set by sync.svelte.ts; called after every local change. */
	onchange: (() => void) | null = null;

	constructor() {
		const old = read(OLD_KEY);
		this.saved = parseSaved(read(KEY)) ?? parseSaved(old) ?? empty();
		const prefs = read(PREFS) as Partial<Prefs> | null;
		const oldPrefs = old as { audioVerdict?: string; slowAudio?: boolean } | null;
		this.prefs = {
			voices: prefs?.voices ?? oldPrefs?.audioVerdict !== 'text-only',
			rate: prefs?.rate ?? (oldPrefs?.slowAudio ? 0.8 : 1)
		};
	}

	private changed() {
		write(KEY, this.saved);
		this.onchange?.();
	}

	setPrefs(p: Partial<Prefs>) {
		this.prefs = { ...this.prefs, ...p };
		write(PREFS, this.prefs);
	}

	isDone = (unitId: string, n: number) => !!this.saved.lessonsDone[`${unitId}/${n}`];
	score = (unitId: string, n: number) => this.saved.scores[`${unitId}/${n}`];
	unitDone = (unitId: string) => Object.keys(this.saved.lessonsDone).filter((k) => k.startsWith(`${unitId}/`)).length;

	/** Words marked as known start with a long interval instead of tomorrow's queue. */
	finishLesson(unitId: string, n: number, vocabIds: string[], known: Record<string, boolean>, score: [number, number]) {
		const now = Date.now();
		const key = `${unitId}/${n}`;
		this.saved.lessonsDone[key] ??= now;
		if (score[1]) this.saved.scores[key] = score;
		for (const id of vocabIds) {
			this.saved.cards[id] ??= known[id] ? rate(newCard(now), 4, now) : newCard(now);
		}
		this.saved.lastStudied = now;
		this.changed();
	}

	addWord(w: ExtraWord): string {
		const id = `x-${w.ar}`;
		this.saved.extra[id] ??= w;
		this.saved.cards[id] ??= newCard(Date.now());
		this.changed();
		return id;
	}

	rateCard(id: string, grade: Grade) {
		const c = this.saved.cards[id];
		if (!c) return;
		const now = Date.now();
		this.saved.cards[id] = rate($state.snapshot(c) as Card, grade, now);
		this.saved.lastStudied = now;
		this.changed();
	}

	dueIds(now = Date.now()): string[] {
		return Object.entries(this.saved.cards)
			.filter(([, c]) => due(c) <= now)
			.sort(([, a], [, b]) => due(a) - due(b))
			.map(([id]) => id);
	}

	/** Words that keep slipping, worst first. */
	weakIds(): string[] {
		return Object.entries(this.saved.cards)
			.filter(([, c]) => lapses(c) > 0)
			.sort(([, a], [, b]) => lapses(b) - lapses(a))
			.map(([id]) => id);
	}

	snapshot(): Saved {
		return $state.snapshot(this.saved) as Saved;
	}

	/** Folds in another copy (another device, or a pasted backup). True if anything here changed. */
	absorb(other: Saved): boolean {
		const mine = this.snapshot();
		const next = merge(mine, other);
		if (canonical(next) === canonical(mine)) return false;
		this.saved = next;
		write(KEY, next);
		return true;
	}

	importText(text: string): boolean {
		let parsed: Saved | null = null;
		try {
			parsed = parseSaved(JSON.parse(text));
		} catch {
			return false;
		}
		if (!parsed) return false;
		if (this.absorb(parsed)) this.onchange?.();
		return true;
	}
}

export const progress = new Progress();
