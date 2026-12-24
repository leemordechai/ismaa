// One shared player: starting a clip stops the previous one, and iOS keeps the element unlocked.
import packs from './content/audio-index.json' with { type: 'json' };
import { progress } from './progress.svelte.ts';

declare const __PENDING_AUDIO__: string[];
const pending = new Set(__PENDING_AUDIO__);

/** Recorded, and the learner has not switched the generated voices off. */
export const playable = (src?: string): src is string => !!src && progress.prefs.voices && !pending.has(src);

// Each lesson's clips travel in one file; the index says which bytes are whose.
const where = new Map<string, { file: string; from: number; to: number }>();
for (const [file, clips] of Object.entries(packs as unknown as Record<string, [string, number][]>)) {
	let from = 0;
	for (const [clip, bytes] of clips) where.set(`audio/tts/${clip}.wav`, { file, from, to: (from += bytes) });
}
const loading = new Map<string, Promise<void>>();
const loaded = new Map<string, ArrayBuffer>();

function load(file: string): Promise<void> {
	let p = loading.get(file);
	if (!p) {
		p = fetch(`./audio/${file}.mp3`).then(async (r) => {
			if (!r.ok) throw new Error(`audio ${r.status}`);
			loaded.set(file, await r.arrayBuffer());
		});
		p.catch(() => loading.delete(file)); // the next tap tries again
		loading.set(file, p);
	}
	return p;
}

/** Fetches a lesson's sound ahead of the first tap. */
export function preload(unit: number, lesson: number) {
	if (!progress.prefs.voices) return;
	for (const file of Object.keys(packs)) if (file.startsWith(`u${unit}-${lesson}`)) load(file).catch(() => {});
}

// Phones let sound start only during a tap. Playing silence in the tap keeps the element
// allowed while the real clip downloads.
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';

class Player {
	current = $state<string | null>(null);
	failed = $state<Record<string, true>>({});
	#el: HTMLAudioElement | null = null;
	#onend: (() => void) | undefined;
	#url = '';

	stop() {
		this.#el?.pause();
		this.current = null;
		this.#onend = undefined;
	}

	async play(src: string, onend?: () => void) {
		if (!playable(src)) return;
		const el = (this.#el ??= new Audio());
		el.pause();
		this.current = src;
		this.#onend = onend;
		const at = where.get(src)!;
		try {
			if (!loaded.has(at.file)) {
				el.onended = null;
				el.src = SILENCE;
				el.play().catch(() => {});
				await load(at.file);
				if (this.current !== src) return; // replaced by another clip meanwhile
			}
			URL.revokeObjectURL(this.#url);
			this.#url = URL.createObjectURL(new Blob([loaded.get(at.file)!.slice(at.from, at.to)], { type: 'audio/mpeg' }));
			el.src = this.#url;
			el.preservesPitch = true;
			el.defaultPlaybackRate = el.playbackRate = progress.prefs.rate;
			el.onended = () => {
				if (this.current !== src) return;
				const done = this.#onend;
				this.stop();
				done?.();
			};
			await el.play();
			delete this.failed[src];
		} catch (e) {
			if (this.current !== src) return;
			this.stop();
			// A blocked autoplay is not a broken file.
			if ((e as Error)?.name !== 'NotAllowedError') this.failed[src] = true;
		}
	}

	toggle(src: string, onend?: () => void) {
		if (this.current === src) this.stop();
		else void this.play(src, onend);
	}
}

export const player = new Player();
