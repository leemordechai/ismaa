// Keeps one copy of the progress per person in the Artifact's database, so the phone and
// the computer share it. Every device merges; none overwrites.
import { capability, inClaude } from './claude.svelte.ts';
import { progress } from './progress.svelte.ts';
import { canonical, merge, parseSaved, type Saved } from './store.ts';

class Sync {
	state = $state<'device' | 'connecting' | 'synced' | 'saving' | 'problem'>(inClaude ? 'connecting' : 'device');
	#doc: any = null;
	#remote: Saved | null = null;
	#answered = false; // never write before the store has said what it holds
	#timer: ReturnType<typeof setTimeout> | undefined;
	#busy = false;

	async start() {
		if (!inClaude) return;
		const [db, user] = await Promise.all([capability('db'), capability('user')]);
		const id = await user?.id?.();
		if (!db || !id) {
			this.state = 'device';
			return;
		}
		this.#doc = db.doc(`data/users/${id}/progress`);
		progress.onchange = () => this.#later();
		const slow = setTimeout(() => {
			if (!this.#answered) this.state = 'problem';
		}, 10000);
		this.#doc.onSnapshot(
			(snap: any) => {
				const theirs = snap.exists ? parseSaved(snap.data()) : null;
				if (theirs) progress.absorb(theirs);
				if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
				clearTimeout(slow);
				this.#answered = true;
				this.#remote = theirs;
				if (this.#differs()) this.#later();
				else this.state = 'synced';
			},
			() => {
				clearTimeout(slow);
				this.#doc = null;
				this.#answered = false;
				this.state = 'problem';
				setTimeout(() => void this.start(), 30000);
			}
		);
	}

	#differs() {
		return !this.#remote || canonical(this.#remote) !== canonical(progress.snapshot());
	}

	#later() {
		clearTimeout(this.#timer);
		if (this.#answered) this.state = 'saving';
		this.#timer = setTimeout(() => void this.#push(), 1500);
	}

	async #push() {
		if (!this.#doc || !this.#answered) return;
		if (this.#busy) return this.#later();
		if (!this.#differs()) {
			this.state = 'synced';
			return;
		}
		this.#busy = true;
		const next = this.#remote ? merge(progress.snapshot(), this.#remote) : progress.snapshot();
		try {
			await this.#doc.set(next);
			this.#remote = next;
			this.state = 'synced';
		} catch {
			this.state = 'problem'; // still saved on this device
			clearTimeout(this.#timer);
			this.#timer = setTimeout(() => void this.#push(), 30000);
		} finally {
			this.#busy = false;
		}
	}
}

export const sync = new Sync();
