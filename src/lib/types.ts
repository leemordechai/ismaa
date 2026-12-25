export type Register = 'street' | 'news' | 'shared';
export type CognateKind = 'true' | 'shifted' | 'false-friend' | 'loan';

export interface CognateNote {
	kind: CognateKind;
	he: string;
	note: string;
}

export interface VocabItem {
	id: string;
	ar: string; // vowelized headword
	arPlain: string;
	en: string;
	he: string;
	root?: string;
	pos: 'verb' | 'noun' | 'adj' | 'adv' | 'particle' | 'phrase';
	register: Register;
	cognate?: CognateNote;
	example: { ar: string; en: string };
	audio?: string; // path under /audio, tts-generated paths start with audio/tts/
	audioEx?: string; // example-sentence audio
	note?: string;
}

export interface DialogueLine {
	speaker: string;
	ar: string;
	en: string;
	audio?: string; // per-line audio
}

export interface QuizQuestion {
	prompt: string;
	promptAr?: string;
	audio?: string;
	options: string[];
	answer: number; // index
	why?: string;
}

export interface ClozeItem {
	ar: string; // contains ____
	en: string;
	options: string[];
	answer: number;
	audio?: string; // the completed sentence, revealed after answering
}

export interface CognateEntry {
	ar: string;
	he: string;
	kind: CognateKind;
	story: string;
}

export interface GrammarPoint {
	ar: string;
	explanation: string;
	examples: { ar: string; en: string; audio?: string }[];
}

export interface MatchPair {
	ar: string;
	en: string;
	audio?: string; // played when the Arabic side is tapped
}

/** A short stretch of a real video, played from YouTube. Kept in content/clips.json, shown at the end of its lesson. */
export interface Clip {
	unit: string;
	lesson: number;
	youtubeId: string;
	start: number; // seconds
	end: number;
	source: string;
	check: 'subtitles' | 'captions'; // what the transcript was compared with
	title: string;
	titleAr: string;
	brief: string;
	words: { ar: string; en: string; he: string }[];
	lines: { ar: string; en: string }[];
	questions: QuizQuestion[];
	note?: string;
}

export type Block =
	| { type: 'intro'; body: string }
	| { type: 'vocab'; title: string; items: VocabItem[] }
	| {
			type: 'dialogue';
			title: string;
			titleAr: string;
			situation: string;
			lines: DialogueLine[];
			audio?: string;
			// TTS metadata: maps Arabic speaker names to Latin labels + Gemini voices
			// news: true = this speaker reads in formal MSA broadcast style (anchor register)
			ttsVoices?: Record<string, { label: string; voice: string; news?: boolean }>;
	  }
	| {
			type: 'listen';
			title: string;
			titleAr: string;
			brief: string;
			audio?: string;
			ttsVoice?: string;
			ttsStyle?: string; // custom style prompt override (e.g. mixed headline/street registers)
			youtubeId?: string;
			preQuestions: string[];
			transcript: DialogueLine[];
			questions: QuizQuestion[];
	  }
	| { type: 'grammar'; title: string; points: GrammarPoint[] }
	| { type: 'quiz'; title: string; questions: QuizQuestion[] }
	| { type: 'match'; title: string; pairs: MatchPair[] }
	| { type: 'cloze'; title: string; items: ClozeItem[] }
	| { type: 'cognates'; title: string; items: CognateEntry[] };

export interface Lesson {
	n: number;
	title: string;
	titleAr: string;
	canDo: string;
	status: 'ready' | 'planned';
	weight?: 'normal' | 'heavy';
	blocks: Block[];
}

export interface Unit {
	id: string;
	n: number;
	arc: number;
	title: string;
	titleAr: string;
	mission: string;
	cover?: string;
	registerMix: { street: number; news: number; shared: number };
	sources: string[];
	lessons: Lesson[];
}
