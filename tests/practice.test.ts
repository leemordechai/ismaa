// Claude's answers are outside input: a malformed one must fail cleanly, not break the screen.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readReply, readStory } from '../src/lib/practice.ts';

test('a reply with the optional parts missing still works', () => {
	const r = readReply({ ar: 'شو صار؟', en: 'What happened?', fix: 'none', suggest: 'x', words: [{ ar: 'باص' }] });
	assert.deepEqual([r.fix, r.suggest, r.words], [null, [], []]);
});
test('a reply without a line is an error the learner can retry', () => {
	assert.throws(() => readReply({ en: 'hi' }), /Try again/);
	assert.throws(() => readReply(null), /Try again/);
});
test('a question whose answer points nowhere is dropped', () => {
	const line = { ar: 'أ', en: 'a' };
	const q = { prompt: 'Who?', options: ['a', 'b'], why: '' };
	const s = readStory({ lines: [line, line, line], questions: [{ ...q, answer: 1 }, { ...q, answer: 2 }, { ...q, answer: '0' }] });
	assert.equal(s.questions.length, 1);
	assert.throws(() => readStory({ lines: [line] }), /Try again/);
});
