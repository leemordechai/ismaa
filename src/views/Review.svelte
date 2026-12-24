<script lang="ts">
	import { allWords, type Word } from '../lib/content/index.ts';
	import { playable, player } from '../lib/audio.svelte.ts';
	import { progress } from '../lib/progress.svelte.ts';
	import { delayLabel, due, preview, reps, type Card, type Grade } from '../lib/srs.ts';
	import AudioButton from '../lib/components/AudioButton.svelte';
	import Icon from '../lib/components/Icon.svelte';

	const ROUND = 20;
	const grades: { g: Grade; label: string; cls: string }[] = [
		{ g: 1, label: 'Again', cls: 'border-clay text-clay-deep' },
		{ g: 2, label: 'Hard', cls: '' },
		{ g: 3, label: 'Good', cls: 'border-olive text-olive-deep' },
		{ g: 4, label: 'Easy', cls: '' }
	];

	let queue = $state<string[]>([]);
	let seen = $state(0);
	let shown = $state(false);
	let peek = $state(false);

	function start() {
		queue = progress.dueIds().filter((id) => allWords(id)).slice(0, ROUND);
		seen = 0;
		reset();
	}
	function reset() {
		shown = peek = false;
	}
	start();

	const id = $derived(queue[0]);
	const word = $derived<Word | undefined>(id ? allWords(id) : undefined);
	const card = $derived(id ? ($state.snapshot(progress.saved.cards[id]) as Card) : null);
	const delays = $derived(card && shown ? preview(card, Date.now()) : null);
	// Once a word has been recalled twice, the ear gets it before the eye does.
	const byEar = $derived(!!card && reps(card) >= 2 && playable(word?.audio));
	const total = $derived(Object.keys(progress.saved.cards).length);
	const waiting = $derived(progress.dueIds().filter((x) => allWords(x)).length);
	const nextAt = $derived(Math.min(...Object.values(progress.saved.cards).map((c) => due(c as Card))));

	function grade(g: Grade) {
		const current = id;
		progress.rateCard(current, g);
		queue = queue.slice(1);
		if (g === 1) queue.push(current); // comes round again before the session ends
		else seen++;
		reset();
		const w = queue[0] && allWords(queue[0]);
		const c = queue[0] && (progress.saved.cards[queue[0]] as Card);
		if (w && c && reps(c) >= 2 && playable(w.audio)) void player.play(w.audio!);
	}
	function key(e: KeyboardEvent) {
		if (!word || (e.target as HTMLElement).closest('button, a, input')) return;
		if (!shown && (e.key === ' ' || e.key === 'Enter')) {
			e.preventDefault();
			shown = true;
		} else if (shown && '1234'.includes(e.key)) grade(Number(e.key) as Grade);
	}
</script>

<svelte:window onkeydown={key} />

<div class="flex items-baseline justify-between py-4">
	<h1 class="font-display text-3xl">Review</h1>
	{#if word}<p class="text-ink-soft tabular-nums">{queue.length} to go</p>{/if}
</div>

{#if word && card}
	<div class="card flex min-h-[46dvh] flex-col p-5 sm:p-8">
		<div class="flex flex-1 flex-col items-center justify-center gap-4 text-center">
			<AudioButton src={word.audio} size="lg" label="Hear the word" />
			{#if byEar && !peek && !shown}
				<p class="text-ink-soft">What does it mean?</p>
				<button type="button" class="link" onclick={() => (peek = true)}><Icon name="eye" />Show it written</button>
			{:else}
				<p class="font-ar text-6xl leading-[1.5]" dir="rtl" lang="ar">{word.ar}</p>
			{/if}
		</div>
		{#if shown}
			<div class="border-line mt-5 border-t pt-5 text-center">
				<p class="text-xl font-medium">{word.en}</p>
				<p class="font-he text-ink-soft text-xl" dir="rtl" lang="he">{word.he}</p>
				{#if word.example}
					<div class="mt-4 flex items-center justify-center gap-3">
						<AudioButton src={word.audioEx} label="Hear the example" />
						<p class="ar-text text-[1.4rem]" lang="ar">{word.example.ar}</p>
					</div>
					<p class="text-ink-soft text-sm">{word.example.en}</p>
				{/if}
			</div>
		{/if}
	</div>
	{#if shown && delays}
		<div class="mt-3 grid grid-cols-4 gap-2">
			{#each grades as { g, label, cls }}
				<button type="button" class="btn flex-col gap-0 px-1! {cls}" onclick={() => grade(g)}>
					{label}<span class="text-ink-faint text-[13px] font-normal">{delayLabel(delays[g])}</span>
				</button>
			{/each}
		</div>
	{:else}
		<button type="button" class="btn btn-main mt-3 w-full" onclick={() => (shown = true)}>Show the answer</button>
	{/if}
{:else if !total}
	<p class="max-w-[52ch] text-lg">Nothing here yet. Finish a lesson and its words come back to you just before you would forget them.</p>
	<a class="btn btn-main mt-5" href="#path">Go to the lessons</a>
{:else}
	<p class="font-ar text-right text-5xl leading-[1.6]" dir="rtl" lang="ar">{seen ? 'يعطيك العافية' : 'كل إشي تمام'}</p>
	<p class="mt-2 text-lg">
		{seen ? `${seen} ${seen === 1 ? 'word' : 'words'} reviewed.` : 'Nothing is due.'}
		{#if !waiting && Number.isFinite(nextAt)}The next one is ready in {delayLabel(Math.max(60000, nextAt - Date.now()))}.{/if}
	</p>
	{#if waiting}<button type="button" class="btn btn-main mt-5" onclick={start}>Review {Math.min(ROUND, waiting)} more</button>{/if}
{/if}
