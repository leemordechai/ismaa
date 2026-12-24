// What Claude is asked for in the Practice tab, and the checks on what comes back.
import type { QuizQuestion } from './types.ts';
import type { ExtraWord } from './store.ts';

export interface Line {
	ar: string;
	en: string;
}
export interface Reply extends Line {
	fix: { better: string; why: string } | null;
	suggest: Line[];
	words: ExtraWord[];
}
export interface Story {
	title: string;
	titleAr: string;
	lines: Line[];
	questions: QuizQuestion[];
	words: ExtraWord[];
}

export const scenes = [
	{ id: 'neighbour', title: 'The neighbour at the door', ar: 'الجارة عالباب', who: 'Umm Khalil, the neighbour downstairs, who has just heard something and wants to know what the learner knows' },
	{ id: 'family', title: 'Whose son are you?', ar: 'ابن مين إنت؟', who: 'an older man at a family lunch in Ramallah who places everyone by family, town and work' },
	{ id: 'serveece', title: 'In the serveece', ar: 'بالسرفيس', who: 'a serveece driver from Nablus to Ramallah, stuck in traffic before the checkpoint' },
	{ id: 'market', title: 'At the vegetable stall', ar: 'عند الخضرجي', who: 'a vegetable seller in the Nablus market who enjoys bargaining' },
	{ id: 'headline', title: 'Did you see the news?', ar: 'شفت الأخبار؟', who: 'a colleague at work who has just read a headline and wants to go over it in plain speech' },
	{ id: 'olives', title: 'The olive harvest', ar: 'موسم الزيتون', who: 'a farmer from a village near Salfit, talking during a break in the olive harvest' }
];

const str = (x: unknown): x is string => typeof x === 'string' && x.trim() !== '';
const isLine = (x: any): x is Line => str(x?.ar) && str(x?.en);
const toWords = (x: unknown): ExtraWord[] =>
	Array.isArray(x)
		? x
				.filter((w) => isLine(w) && str((w as any).he))
				.slice(0, 5)
				.map((w: any) => ({ ar: w.ar, en: w.en, he: w.he, ...(isLine(w.ex) ? { ex: { ar: w.ex.ar, en: w.ex.en } } : {}) }))
		: [];

const WORDS = `"words": up to 3 useful words from your Arabic that are NOT in their studied list, each {"ar","en","he","ex":{"ar","en"}}, with "he" a Hebrew translation and "ex" a short everyday sentence; [] if there are none`;

export function chatPrompt(profile: string, rules: string, who: string): string {
	return `Play a character in a spoken conversation that gives a learner practice in Palestinian Arabic.
${profile}

${rules}

THE CHARACTER: ${who}. Stay in character and in the scene. Be a real person: have opinions, news, humour. Do not teach inside "ar".

EACH TURN
- 1 to 3 short sentences, as people talk, and usually something that calls for an answer.
- Mostly words they have studied, plus one or two new ones at most.
- They may answer in Arabic, or in English or Hebrew when stuck. If they were stuck, "fix" gives the Palestinian way to say it. If their Arabic had a mistake or was clearly not Palestinian, "fix" gives the natural version. Ignore missing vowel marks and small spelling differences. If it was fine, "fix" is null.

Reply with only one JSON object:
{"ar": your line, "en": its translation, "fix": null or {"better": Arabic, "why": one short English sentence}, "suggest": three different short answers they could give, each {"ar","en"}, ${WORDS}}`;
}

export function storyPrompt(profile: string, rules: string, topic: string): string {
	return `Write a short spoken piece for a learner of Palestinian Arabic to understand.
${profile}

${rules}

THE PIECE: one person telling something that happened, or an exchange between two people. 8 to 10 lines of one sentence each. Give it a turn or a detail worth reading for. At least nine words in ten should be ones they have studied or very common ones. ${topic ? `They asked for this subject: ${topic}` : 'Choose a subject from ordinary Palestinian life, and not the most obvious one.'}
Do not present invented events as real news, and do not put words in the mouths of real people.

Reply with only one JSON object:
{"titleAr": string, "title": English title, "lines": [{"ar","en"}], "questions": exactly 3 of {"prompt": English question about the content, "options": 4 short answers with exactly one correct, "answer": index from 0, "why": one English sentence pointing to the line that settles it}, ${WORDS}}`;
}

export function readReply(x: any): Reply {
	if (!isLine(x)) throw new Error('The answer came back garbled. Try again.');
	const r = x as any;
	return {
		ar: r.ar,
		en: r.en,
		fix: str(r.fix?.better) ? { better: r.fix.better, why: str(r.fix.why) ? r.fix.why : '' } : null,
		suggest: Array.isArray(r.suggest) ? r.suggest.filter(isLine).slice(0, 3) : [],
		words: toWords(r.words)
	};
}

export function readStory(x: any): Story {
	const lines = Array.isArray(x?.lines) ? x.lines.filter(isLine) : [];
	if (lines.length < 3) throw new Error('The story came back garbled. Try again.');
	return {
		title: str(x.title) ? x.title : '',
		titleAr: str(x.titleAr) ? x.titleAr : '',
		lines,
		questions: (Array.isArray(x.questions) ? x.questions : []).filter(
			(q: any) =>
				str(q?.prompt) && Array.isArray(q.options) && q.options.length > 1 && q.options.every(str) && Number.isInteger(q.answer) && q.answer >= 0 && q.answer < q.options.length
		),
		words: toWords(x.words)
	};
}
