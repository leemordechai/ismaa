<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { DIALECT_RULES, learnerProfile, tutor, type Turn } from '../lib/claude.svelte.ts';
	import { chatPrompt, readReply, readStory, scenes, storyPrompt, type Reply, type Story } from '../lib/practice.ts';
	import Icon from '../lib/components/Icon.svelte';
	import Lines from '../lib/components/Lines.svelte';
	import NewWords from '../lib/components/NewWords.svelte';
	import QuizBlock from '../lib/components/QuizBlock.svelte';

	type Said = { me: string } | { them: Reply };
	interface Chat {
		title: string;
		who: string;
		said: Said[];
	}
	const KEY = 'ismaa-practice';

	let chat = $state<Chat | null>(null);
	let story = $state<Story | null>(null);
	let draft = $state('');
	let custom = $state('');
	let topic = $state('');
	let busy = $state<'chat' | 'story' | null>(null);
	let error = $state('');
	let shown = $state<Record<number, boolean>>({});
	let ctl: AbortController | null = null;

	onMount(() => {
		try {
			const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null');
			if (Array.isArray(kept?.chat?.said)) chat = kept.chat;
			if (Array.isArray(kept?.story?.lines)) story = kept.story;
		} catch {
			// nothing kept
		}
		return () => ctl?.abort();
	});
	function keep() {
		try {
			localStorage.setItem(KEY, JSON.stringify({ chat, story }));
		} catch {
			// not kept
		}
	}

	async function turn() {
		if (!chat || busy) return;
		busy = 'chat';
		error = '';
		ctl = new AbortController();
		const turns: Turn[] = [
			{ role: 'user', content: `${chatPrompt(learnerProfile(), DIALECT_RULES, chat.who)}\n\nOpen the conversation now.` },
			...chat.said.slice(-24).map((s): Turn =>
				'me' in s ? { role: 'user', content: s.me } : { role: 'assistant', content: JSON.stringify(s.them) }
			)
		];
		void toEnd();
		try {
			const reply = readReply(await tutor.json(turns, { signal: ctl.signal }));
			chat?.said.push({ them: reply });
			keep();
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = null;
			void toEnd();
		}
	}
	async function toEnd() {
		await tick();
		scrollTo({ top: document.body.scrollHeight });
	}
	function open(title: string, who: string) {
		story = null;
		shown = {};
		chat = { title, who, said: [] };
		void turn();
	}
	function say(text: string) {
		const t = text.trim();
		if (!t || !chat || busy) return;
		// After a failed turn the learner's last line is still unanswered: replace it.
		if (chat.said.length && 'me' in chat.said[chat.said.length - 1]) chat.said.pop();
		chat.said.push({ me: t });
		draft = '';
		void turn();
	}
	async function write() {
		if (busy) return;
		busy = 'story';
		error = '';
		ctl = new AbortController();
		try {
			story = readStory(await tutor.json(storyPrompt(learnerProfile(), DIALECT_RULES, topic.trim()), { signal: ctl.signal, effort: 'medium' }));
			chat = null;
			keep();
			scrollTo(0, 0);
		} catch (e) {
			error = (e as Error).message;
		} finally {
			busy = null;
		}
	}
	function leave() {
		ctl?.abort();
		chat = story = null;
		error = '';
		keep();
		scrollTo(0, 0);
	}
	const last = $derived(chat?.said.at(-1));
</script>

{#snippet speak(id: string, lines: string[])}
	{#if tutor.canSpeak}
		<button type="button" class="link" onclick={() => tutor.speak(id, lines)}>
			<Icon name={tutor.speaking === id ? 'stop' : 'speaker-high'} />{tutor.speaking === id ? 'Stop' : 'Read aloud'}
		</button>
	{/if}
{/snippet}

{#if tutor.state !== 'ready'}
	<h1 class="font-display py-4 text-3xl">Practice</h1>
	<p>{tutor.state === 'waiting' ? 'Connecting to Claude…' : 'Claude is not available here. Lessons, review and words all work without it.'}</p>
{:else if chat}
	<div class="flex items-center justify-between gap-3">
		<button type="button" class="link" onclick={leave}><Icon name="arrow-left" />Leave</button>
		<h1 class="font-medium">{chat.title}</h1>
	</div>
	<ol class="space-y-5 py-4" aria-live="polite">
		{#each chat.said as s, i}
			{#if 'me' in s}
				<li class="bg-paper-deep ms-auto w-fit max-w-[88%] rounded-[14px] px-4 py-2" dir="auto"><span class="text-lg">{s.me}</span></li>
			{:else}
				<li>
					{#if s.them.fix}
						<div class="bg-clay-wash mb-3 rounded-[10px] px-4 py-2.5">
							<p class="ar-text text-xl" lang="ar">{s.them.fix.better}</p>
							<p class="text-ink-soft text-[15px]">{s.them.fix.why}</p>
						</div>
					{/if}
					<div class="bg-olive-wash max-w-[92%] rounded-[14px] px-4 py-2">
						<p class="ar-text text-[1.5rem]" lang="ar">{s.them.ar}</p>
						{#if shown[i]}<p class="text-ink-soft pb-1">{s.them.en}</p>{/if}
					</div>
					<div class="flex flex-wrap gap-x-5">
						<button type="button" class="link" onclick={() => (shown[i] = !shown[i])}>
							<Icon name={shown[i] ? 'eye-slash' : 'eye'} />{shown[i] ? 'Hide meaning' : 'Meaning'}
						</button>
						{@render speak(`chat-${i}`, [s.them.ar])}
					</div>
					{#if shown[i]}<NewWords words={s.them.words} />{/if}
				</li>
			{/if}
		{/each}
		{#if busy}<li class="text-ink-soft" role="status">Thinking…</li>{/if}
	</ol>
	{#if error}
		<p class="text-clay-deep" role="alert">{error}</p>
		<button type="button" class="btn mt-2" onclick={turn}>Try again</button>
	{/if}
	{#if last && 'them' in last && !busy}
		{#if last.them.suggest.length}
			<h2 class="text-ink-soft mb-2 text-[15px]">You could say</h2>
			<div class="space-y-2">
				{#each last.them.suggest as a}
					<button type="button" class="border-line hover:border-olive w-full rounded-[10px] border px-4 py-2 text-right" onclick={() => say(a.ar)}>
						<span class="font-ar block text-xl leading-relaxed" dir="rtl" lang="ar">{a.ar}</span>
						<span class="text-ink-faint block text-sm" dir="ltr">{a.en}</span>
					</button>
				{/each}
			</div>
		{/if}
		<form
			class="mt-4 flex gap-2"
			onsubmit={(e) => {
				e.preventDefault();
				say(draft);
			}}
		>
			<input id="say" class="field" dir="auto" autocomplete="off" aria-label="Your answer" placeholder="عربي, or English when stuck" bind:value={draft} />
			<button class="btn btn-main" aria-label="Send" disabled={!draft.trim()}><Icon name="paper-plane-right" /></button>
		</form>
	{/if}
{:else if story}
	<button type="button" class="link" onclick={leave}><Icon name="arrow-left" />Leave</button>
	<h1 class="pt-2">
		<span class="font-ar block text-right text-4xl leading-[1.6]" dir="rtl" lang="ar">{story.titleAr}</span>
		<span class="font-display block text-xl">{story.title}</span>
	</h1>
	<p class="text-ink-faint mt-1 text-sm">Written by Claude just now. The events are invented.</p>
	{@render speak('story', story.lines.map((l) => l.ar))}
	<div class="mt-2"><Lines lines={story.lines} /></div>
	{#if story.questions.length}
		<h2 class="font-display mt-10 mb-4 text-xl">Did you follow it?</h2>
		{#key story}<QuizBlock questions={story.questions} />{/key}
	{/if}
	{#if story.words.length}
		<h2 class="font-display mt-10 text-xl">Worth keeping</h2>
		<NewWords words={story.words} />
	{/if}
{:else}
	<h1 class="font-display py-4 text-3xl">Practice with Claude</h1>
	{#if error}<p class="text-clay-deep mb-4" role="alert">{error}</p>{/if}

	<section class="bg-olive-wash rounded-[14px] p-5">
		<h2 class="text-lg font-medium">A story at your level</h2>
		<p class="text-ink-soft mt-1">Built from words you have studied, with extra turns for the ones that keep slipping.</p>
		<label class="mt-4 block text-[15px]" for="topic">Subject, if you have one in mind</label>
		<input id="topic" class="field mt-1" dir="auto" autocomplete="off" bind:value={topic} disabled={!!busy} />
		<button type="button" class="btn btn-main mt-3 w-full" disabled={!!busy} onclick={write}>
			{busy === 'story' ? 'Writing. This can take a minute…' : 'Write me a story'}
		</button>
		{#if busy === 'story'}<button type="button" class="link" onclick={() => ctl?.abort()}>Stop</button>{/if}
	</section>

	<section class="pt-8">
		<h2 class="font-display text-2xl">Or have a conversation</h2>
		<p class="text-ink-soft mt-1 max-w-[62ch]">Claude plays the other person and corrects you gently. Answer in Arabic, tap a suggestion, or say it in English or Hebrew to learn how it goes.</p>
		<ul class="divide-line mt-2 divide-y">
			{#each scenes as s}
				<li>
					<button type="button" class="flex min-h-14 w-full items-center justify-between gap-4 py-2 text-start" disabled={!!busy} onclick={() => open(s.title, s.who)}>
						<span class="font-medium">{s.title}</span>
						<span class="font-ar text-xl" dir="rtl" lang="ar">{s.ar}</span>
					</button>
				</li>
			{/each}
		</ul>
		<form
			class="border-line border-t pt-4"
			onsubmit={(e) => {
				e.preventDefault();
				if (custom.trim()) open('Your scene', `as the learner describes it: ${custom.trim()}`);
			}}
		>
			<label class="block text-[15px]" for="scene">Set your own scene</label>
			<div class="mt-1 flex gap-2">
				<input id="scene" class="field" dir="auto" autocomplete="off" placeholder="An archivist in Birzeit shows me old newspapers" bind:value={custom} />
				<button class="btn" disabled={!custom.trim() || !!busy}>Start</button>
			</div>
		</form>
	</section>
{/if}
