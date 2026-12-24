// Spaced repetition on FSRS-7 (ts-fsrs). Cards are stored as small arrays so that the
// whole queue fits comfortably in one synced document.
import { DefaultScheduler } from 'ts-fsrs';

export type Grade = 1 | 2 | 3 | 4; // again, hard, good, easy
const scheduler = await DefaultScheduler();
type FsrsCard = ReturnType<typeof scheduler.newCard>;
type FsrsGrade = Parameters<typeof scheduler.review>[0]['grade'];

/** [due, lastReview, stability, stabilityFast, difficulty, state, reps, lapses, scheduledDays, learningStep] */
export type Card = [number, number, number, number, number, number, number, number, number, number];

const STATUS = ['new', 'learning', 'review', 'relearning'];
const round = (n: number) => Math.round(n * 1e4) / 1e4;

export const due = (c: Card) => c[0];
export const lastReview = (c: Card) => c[1];
export const reps = (c: Card) => c[6];
export const lapses = (c: Card) => c[7];

function unpack(c: Card): FsrsCard {
	return {
		cardId: 'card',
		dueAt: new Date(c[0]),
		lastReviewAt: c[1] ? new Date(c[1]) : null,
		stability: c[2],
		stabilityFast: c[3],
		difficulty: c[4],
		state: c[5],
		scheduleStatus: STATUS[c[5]],
		reps: c[6],
		lapses: c[7],
		scheduledDays: c[8],
		learningStep: c[9]
	} as unknown as FsrsCard;
}

function pack(raw: FsrsCard): Card {
	const f = raw as unknown as Record<string, number> & { dueAt: Date; lastReviewAt: Date | null };
	return [
		+new Date(f.dueAt),
		f.lastReviewAt ? +new Date(f.lastReviewAt) : 0,
		round(f.stability),
		round(f.stabilityFast),
		round(f.difficulty),
		f.state,
		f.reps,
		f.lapses,
		round(f.scheduledDays),
		f.learningStep ?? 0
	];
}

export function newCard(now: number): Card {
	return [now, 0, 0, 0, 0, 0, 0, 0, 0, 0];
}

export function rate(card: Card, grade: Grade, now: number): Card {
	return pack(scheduler.review({ card: unpack(card), grade: grade as FsrsGrade, now: new Date(now) }).card);
}

/** When the card would come back for each grade, as a delay in ms. */
export function preview(card: Card, now: number): Record<Grade, number> {
	const out = {} as Record<Grade, number>;
	for (const p of scheduler.preview({ card: unpack(card), now: new Date(now) })) {
		out[p.grade as Grade] = pack(p.card)[0] - now;
	}
	return out;
}

export function delayLabel(ms: number): string {
	const min = ms / 60000;
	if (min < 60) return `${Math.max(1, Math.round(min))} min`;
	if (min < 60 * 20) return `${Math.round(min / 60)} h`;
	const d = Math.max(1, Math.round(min / 1440));
	if (d < 31) return d === 1 ? '1 day' : `${d} days`;
	if (d < 365) return d < 46 ? '1 month' : `${Math.round(d / 30.4)} months`;
	return `${Math.round((d / 365) * 10) / 10} years`;
}

/** Cards saved by the first version of the app (SM-2: interval in days, ease 1.3 to 3). */
export function fromSm2(old: { due: number; interval: number; ease: number; reps: number; lapses: number }): Card {
	if (!old.interval) return [old.due, 0, 0, 0, 0, 0, 0, 0, 0, 0];
	const difficulty = Math.min(10, Math.max(1, 5 + (2.5 - old.ease) * 4));
	return [
		old.due,
		old.due - old.interval * 86400000,
		old.interval,
		round(old.interval * 0.8),
		round(difficulty),
		2,
		Math.max(1, old.reps),
		old.lapses,
		old.interval,
		0
	];
}
