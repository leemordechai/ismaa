// Losing a learner's history is the one bug this app must not have.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { delayLabel, due, fromSm2, lapses, newCard, preview, rate, reps } from '../src/lib/srs.ts';
import { canonical, empty, merge, parseSaved } from '../src/lib/store.ts';

const DAY = 86400000;
const now = Date.UTC(2026, 11, 25);

test('progress from the first version carries over with its due dates', () => {
	const s = parseSaved({
		lessonsDone: { 'unit-01/1': true },
		cards: {
			'u1-sar': { id: 'u1-sar', due: now + 5 * DAY, interval: 12, ease: 2.5, reps: 4, lapses: 1 },
			'u1-ishi': { id: 'u1-ishi', due: now, interval: 0, ease: 2.5, reps: 0, lapses: 0 }
		},
		audioVerdict: 'tts-ok',
		lastStudied: now
	})!;
	assert.equal(s.lessonsDone['unit-01/1'], now);
	assert.equal(due(s.cards['u1-sar']), now + 5 * DAY);
	assert.equal(lapses(s.cards['u1-sar']), 1);
	// and both kinds of card can be reviewed from where they were
	assert.ok(due(rate(s.cards['u1-sar'], 3, now + 5 * DAY)) > now + 12 * DAY);
	assert.ok(due(rate(s.cards['u1-ishi'], 3, now)) > now);
});

test('any old card survives any grade', () => {
	for (const ease of [1.3, 2.5, 3]) for (const interval of [1, 3, 200]) for (const g of [1, 2, 3, 4] as const) {
		const c = rate(fromSm2({ due: now, interval, ease, reps: 3, lapses: 0 }), g, now + DAY);
		assert.ok(c.every(Number.isFinite), `${ease}/${interval}/${g}`);
	}
});

test('a better answer never brings the card back sooner', () => {
	let c = newCard(now);
	for (let i = 0, t = now; i < 6; i++) {
		const p = preview(c, t);
		assert.ok(p[1] <= p[2] && p[2] <= p[3] && p[3] <= p[4], JSON.stringify(p));
		c = rate(c, 3, t);
		assert.equal(due(c) - t, p[3], 'the button must tell the truth');
		t = due(c);
	}
	assert.equal(reps(c), 6);
});

test('two devices end up with the same state, and neither loses work', () => {
	const a = empty();
	const b = empty();
	a.lessonsDone['unit-01/1'] = now;
	b.lessonsDone['unit-01/2'] = now;
	a.cards.x = rate(newCard(now), 3, now);
	b.cards.x = rate(newCard(now), 1, now + DAY); // reviewed later: wins
	a.cards.y = newCard(now);
	b.scores['unit-01/2'] = [5, 6];
	a.extra['x-باص'] = { ar: 'باص', en: 'bus', he: 'אוטובוס' };
	const ab = merge(a, b);
	assert.equal(canonical(ab), canonical(merge(b, a)));
	assert.equal(canonical(merge(ab, a)), canonical(ab), 'merging again changes nothing, so devices do not ping-pong');
	assert.deepEqual(Object.keys(ab.lessonsDone).sort(), ['unit-01/1', 'unit-01/2']);
	assert.deepEqual(ab.cards.x, b.cards.x);
	assert.ok(ab.cards.y && ab.extra['x-باص'] && ab.scores['unit-01/2']);
});

test('a pasted text that is not a backup is refused', () => {
	for (const x of [null, 3, 'hello', [], {}, { cards: {} }]) assert.equal(parseSaved(x), null);
});

test('waiting times read naturally', () => {
	assert.equal(delayLabel(60000), '1 min');
	assert.equal(delayLabel(DAY), '1 day');
	assert.equal(delayLabel(54 * DAY), '2 months');
});
