<script lang="ts">
	import { onMount } from 'svelte';
	import type { Lesson, Unit } from '../types.ts';
	import { DIALECT_RULES, learnerProfile, tutor, type Turn } from '../claude.svelte.ts';
	import Icon from './Icon.svelte';

	let { unit, lesson, step, onclose }: { unit: Unit; lesson: Lesson; step: { type: string }; onclose: () => void } = $props();

	let dialog: HTMLDialogElement;
	let question = $state('');
	let asked = $state('');
	let turns = $state<Turn[]>([]);
	let live = $state('');
	let error = $state('');
	let ctl: AbortController | null = $state(null);

	onMount(() => {
		dialog.showModal();
		return () => ctl?.abort();
	});

	// Drops the parts that say nothing about the language, to keep the prompt short.
	const strip = (b: object) =>
		JSON.stringify(b, (k, v) => (/^(audio|audioEx|arPlain|id|tts.*|youtubeId|start|end|check|unit|lesson|status)$/.test(k) ? undefined : v));

	async function ask() {
		const q = question.trim();
		if (!q || ctl) return;
		asked = q;
		question = live = error = '';
		const mine = new AbortController();
		ctl = mine;
		const brief = `You answer a learner's question in the middle of a Palestinian Arabic lesson.
${learnerProfile()}

${DIALECT_RULES}

ANSWER in English, in plain text without Markdown, in at most 120 words. Answer the question itself first. Give one or two short Arabic examples, each on its own line with its translation after a colon. Say so if usage varies or you are not sure.

UNIT ${unit.n} ${unit.titleAr}, LESSON ${lesson.n} ${lesson.titleAr}. ON SCREEN NOW: ${strip(step)}`;
		try {
			const text = await tutor.text([{ role: 'user', content: brief }, ...$state.snapshot(turns), { role: 'user', content: q }], (t) => (live = t), mine.signal);
			turns.push({ role: 'user', content: q }, { role: 'assistant', content: text });
			asked = live = '';
		} catch (e) {
			error = (e as Error).message;
			question = q;
		} finally {
			ctl = null;
		}
	}
</script>

<dialog
	bind:this={dialog}
	{onclose}
	aria-label="Ask Claude"
	class="bg-paper text-ink border-line m-0 mt-auto max-h-[85dvh] w-full max-w-none flex-col rounded-t-[20px] border-t p-0 backdrop:bg-black/40 open:flex sm:m-auto sm:max-w-xl sm:rounded-[20px] sm:border"
>
	<div class="flex items-center justify-between px-5 pt-3">
		<h2 class="font-display text-xl">Ask about this step</h2>
		<button type="button" class="flex h-11 w-11 items-center justify-center" aria-label="Close" onclick={() => dialog.close()}><Icon name="x" size={22} /></button>
	</div>
	<div class="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-2" aria-live="polite">
		{#if !turns.length && !asked}
			<p class="text-ink-soft">For example: why is it مرتي and not مرة + ي? Would a Gazan say this differently?</p>
		{/if}
		{#each turns as t}
			<p dir="auto" class="leading-relaxed whitespace-pre-line {t.role === 'user' ? 'bg-paper-deep w-fit rounded-[10px] px-4 py-2' : 'text-[17px]'}">{t.content}</p>
		{/each}
		{#if asked}
			<p dir="auto" class="bg-paper-deep w-fit rounded-[10px] px-4 py-2">{asked}</p>
			{#if ctl}<p dir="auto" class="text-[17px] leading-relaxed whitespace-pre-line">{live || 'Thinking…'}</p>{/if}
		{/if}
		{#if error}<p class="text-clay-deep">{error}</p>{/if}
	</div>
	<form
		class="flex gap-2 px-5 pt-2 pb-[calc(16px+env(safe-area-inset-bottom))]"
		onsubmit={(e) => {
			e.preventDefault();
			void ask();
		}}
	>
		<input id="ask-question" class="field" dir="auto" autocomplete="off" aria-label="Your question" placeholder="English, עברית or عربي" bind:value={question} />
		{#if ctl}
			<button type="button" class="btn" aria-label="Stop" onclick={() => ctl?.abort()}><Icon name="stop" /></button>
		{:else}
			<button class="btn btn-main" aria-label="Ask" disabled={!question.trim()}><Icon name="paper-plane-right" /></button>
		{/if}
	</form>
</dialog>
