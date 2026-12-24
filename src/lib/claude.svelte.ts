// Everything that only exists when the app runs as an Artifact inside Claude.
// Standalone, `inClaude` is false and nothing here is reached.
import { allWords, contentUnits, unitList } from './content/index.ts';
import { progress } from './progress.svelte.ts';

/* eslint-disable @typescript-eslint/no-explicit-any */
type Use = (name: string) => Promise<any>;
const use: Use | undefined = (globalThis as any).claude?.use?.bind((globalThis as any).claude);
export const inClaude = !!use;
export const capability = (name: string): Promise<any> => (use ? use(name).catch(() => null) : Promise.resolve(null));

export interface Turn {
	role: 'user' | 'assistant';
	content: string;
}

class Tutor {
	state = $state<'waiting' | 'ready' | 'off'>(inClaude ? 'waiting' : 'off');
	canSpeak = $state(false);
	speaking = $state<string | null>(null);
	#sample: any = null;
	#tts: any = null;

	async start() {
		if (!inClaude) return;
		void capability('tts').then((t) => {
			this.#tts = t;
			this.canSpeak = !!t;
			t?.onState?.(({ state }: { state: string }) => {
				if (state === 'idle') this.speaking = null;
			});
		});
		this.#sample = await capability('sample');
		this.state = this.#sample ? 'ready' : 'off';
	}

	#opts(extra: object) {
		return { model: 'claude-opus-5-6', modelTier: 'complex', effort: 'low', cache: false, ...extra };
	}

	async json<T>(input: string | Turn[], extra: object = {}): Promise<T> {
		try {
			return await this.#sample.json(input, this.#opts(extra));
		} catch (e) {
			throw this.#explain(e);
		}
	}

	async text(input: string | Turn[], onText: (t: string) => void, signal: AbortSignal): Promise<string> {
		try {
			const r = await this.#sample(input, this.#opts({ signal, onText: (u: { text: string }) => onText(u.text) }));
			return r.text;
		} catch (e) {
			throw this.#explain(e);
		}
	}

	#explain(e: any): Error {
		switch (e?.code) {
			case 'cancelled':
				return new Error('');
			case 'not_granted':
			case 'sampling_disabled':
			case 'not_declared':
			case 'capability_disabled':
			case 'capability_removed':
				this.state = 'off';
				return new Error('Claude is not available to this page, so practice is off for now.');
			case 'rate_limited':
				return new Error('You have reached a Claude usage limit. Try again later.');
			case 'session_expired':
				return new Error('Your Claude session has ended. Sign in again, then retry.');
			case 'refused':
				return new Error('Claude declined that one. Try wording it differently.');
			default:
				return new Error('The answer did not come through. Try again.');
		}
	}

	/** Reads text aloud in a Claude voice, or stops if that text is already playing. */
	speak(id: string, lines: string[]) {
		if (!this.#tts) return;
		if (this.speaking === id) {
			this.#tts.stop();
			this.speaking = null;
			return;
		}
		this.speaking = id;
		this.#tts
			.speak(lines.map((text) => ({ text })), { language: 'ar', rate: progress.prefs.rate < 1 ? 0.8 : 1 })
			.catch((e: any) => {
				if (e?.code === 'not_granted') this.canSpeak = false;
			})
			.finally(() => {
				if (this.speaking === id) this.speaking = null;
			});
	}
}

export const tutor = new Tutor();

/** What the learner can be expected to know, for every prompt. */
export function learnerProfile(): string {
	const done = unitList.filter((u) => progress.unitDone(u.id) > 0);
	const known: string[] = [];
	for (const [id] of Object.entries(progress.saved.cards)) {
		const w = allWords(id);
		if (w) known.push(w.ar);
	}
	const weak = progress.weakIds().slice(0, 15).map((id) => allWords(id)?.ar).filter(Boolean);
	const grammar = done.flatMap((u) =>
		contentUnits[u.id].lessons
			.filter((l) => progress.isDone(u.id, l.n))
			.flatMap((l) => l.blocks.flatMap((b) => (b.type === 'grammar' ? b.points.map((p) => p.ar) : [])))
	);
	return [
		'THE LEARNER: level A2 heading for B1. Reads Arabic script well. Native-level Hebrew, fluent English, a professional historian of the present. Wants real speech, not textbook filler. Address them in a gender-neutral way where the dialect allows; follow the gender they use for themselves if it becomes clear.',
		`UNITS STARTED: ${done.map((u) => `${u.n} ${u.titleAr} (${u.title})`).join('; ') || 'none yet; keep to very common words'}.`,
		known.length ? `WORDS THEY HAVE STUDIED: ${known.slice(-260).join('، ')}.` : '',
		weak.length ? `WORDS THAT KEEP SLIPPING (work some in naturally): ${weak.join('، ')}.` : '',
		grammar.length ? `GRAMMAR COVERED: ${grammar.slice(-24).join('؛ ')}.` : ''
	]
		.filter(Boolean)
		.join('\n');
}

export const DIALECT_RULES = `LANGUAGE RULES
- Speak urban Palestinian Arabic (Jerusalem/Ramallah): شو، هيك، إشي، هلّق، بدّي، مش، وين، ليش، عم + بـ, negation with مش and ما...ش. Not Modern Standard, Egyptian, Syrian or Lebanese.
- Arabic script only. Never write transliteration of any kind.
- Add harakat only where a word would otherwise be misread.
- Hebrew comparisons are welcome when you are certain of the etymology. If you are not certain, leave them out.
- If you are unsure that a phrase is really said in Palestinian speech, use one you are sure of.`;
