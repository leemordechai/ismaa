<script lang="ts">
	import { untrack } from 'svelte';
	import type { Block, Clip } from '../lib/types.ts';
	import { contentUnits, lessonClips, lessonVocab } from '../lib/content/index.ts';
	import { player, preload } from '../lib/audio.svelte.ts';
	import { progress } from '../lib/progress.svelte.ts';
	import { tutor } from '../lib/claude.svelte.ts';
	import AskClaude from '../lib/components/AskClaude.svelte';
	import ClipBlock from '../lib/components/ClipBlock.svelte';
	import ClozeBlock from '../lib/components/ClozeBlock.svelte';
	import CognatesBlock from '../lib/components/CognatesBlock.svelte';
	import GrammarBlock from '../lib/components/GrammarBlock.svelte';
	import Icon from '../lib/components/Icon.svelte';
	import ListenBlock from '../lib/components/ListenBlock.svelte';
	import ListenFirst from '../lib/components/ListenFirst.svelte';
	import MatchBlock from '../lib/components/MatchBlock.svelte';
	import QuizBlock from '../lib/components/QuizBlock.svelte';
	import VocabCard from '../lib/components/VocabCard.svelte';

	let { id, n }: { id: string; n: number } = $props();
	const unit = untrack(() => contentUnits[id]);
	const lesson = untrack(() => unit?.lessons.find((l) => l.n === n));
	type Step = Exclude<Block, { type: 'intro' }> | ({ type: 'clip' } & Clip);
	const steps: Step[] = [
		...((lesson?.blocks.filter((b) => b.type !== 'intro') ?? []) as Exclude<Block, { type: 'intro' }>[]),
		...untrack(() => lessonClips(id, n)).map((c) => ({ type: 'clip' as const, ...c }))
	];
	const intro = lesson?.blocks.find((b) => b.type === 'intro');
	const words = unit ? lessonVocab(unit, untrack(() => n)) : [];
	const following = unit?.lessons.find((l) => l.n === untrack(() => n) + 1);

	if (unit) untrack(() => preload(unit.n, n));

	const label: Record<string, string> = {
		vocab: 'New words',
		dialogue: 'Dialogue',
		listen: 'Listening',
		grammar: 'Patterns',
		quiz: 'Check',
		match: 'Match',
		cloze: 'Fill the gap',
		cognates: 'Hebrew bridges',
		clip: 'Real voices'
	};

	// The place in the lesson survives closing the app; the last step is the wrap-up.
	const PLACE = `ismaa-place-${untrack(() => id)}-${untrack(() => n)}`;
	const readPlace = () => {
		try {
			return Math.min(steps.length, Number(localStorage.getItem(PLACE)) || 0);
		} catch {
			return 0;
		}
	};
	let step = $state(readPlace());
	let known = $state<Record<string, boolean>>({});
	let right = $state(0);
	let total = $state(0);
	let asking = $state(false);
	let finished = $state(false);
	const newWords = $derived(words.filter((w) => !progress.saved.cards[w.id]).length);

	function go(to: number) {
		step = to;
		player.stop();
		scrollTo(0, 0);
		try {
			if (to >= steps.length) localStorage.removeItem(PLACE);
			else localStorage.setItem(PLACE, String(to));
		} catch {
			// place not remembered
		}
	}
	function answer(ok: boolean) {
		total++;
		if (ok) right++;
	}
	function finish() {
		progress.finishLesson(id, n, words.map((w) => w.id), $state.snapshot(known), [right, total]);
		finished = true;
	}
</script>

{#if !unit || !lesson}
	<p class="py-10">This lesson has not been written yet. <a class="link" href="#path">Back to the path</a></p>
{:else}
	<div class="flex items-center gap-3">
		<a href="#{id}" class="link" aria-label="Back to unit {unit.n}"><Icon name="arrow-left" />Unit {unit.n}</a>
		<div class="flex flex-1 gap-1" role="img" aria-label="Step {Math.min(step + 1, steps.length)} of {steps.length}">
			{#each steps as _, i}<span class="h-1 flex-1 rounded-full {i <= step ? 'bg-olive' : 'bg-line'}"></span>{/each}
		</div>
		{#if tutor.state === 'ready'}
			<button type="button" class="link" onclick={() => (asking = true)}><Icon name="question" />Ask</button>
		{/if}
	</div>

	{#if step === 0}
		<header class="pt-4">
			<h1>
				<span class="font-ar block text-right text-[2.6rem] leading-[1.6]" dir="rtl" lang="ar">{lesson.titleAr}</span>
				<span class="font-display block text-2xl">{lesson.title}</span>
			</h1>
			{#if lesson.weight === 'heavy'}
				<p class="bg-clay-wash text-clay-deep mt-3 rounded-[10px] px-4 py-3">This lesson contains testimony about war. Take it at your own pace.</p>
			{/if}
			{#if intro?.type === 'intro'}<p class="mt-3 max-w-[62ch] text-[17px] leading-relaxed">{intro.body}</p>{/if}
			<p class="text-ink-soft mt-3 max-w-[62ch]">By the end: <q>{lesson.canDo}</q></p>
		</header>
	{/if}

	<!-- Every step stays mounted, so going back keeps the answers. -->
	{#each steps as block, i}
		<section hidden={i !== step} class="pt-6">
			<h2 class="font-display text-[1.7rem] leading-tight">{label[block.type]}</h2>
			{#if 'title' in block && block.title !== label[block.type] && (block.type === 'dialogue' || block.type === 'listen' || block.type === 'clip')}
				<p class="mt-1 mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
					<span class="font-medium">{block.title}</span>
					<span class="font-ar text-2xl" dir="rtl" lang="ar">{block.titleAr}</span>
				</p>
			{:else}
				<div class="h-4"></div>
			{/if}

			{#if block.type === 'vocab'}
				{#each block.items as item (item.id)}
					<VocabCard {item} known={known[item.id]} onknown={progress.saved.cards[item.id] ? undefined : (v) => (known[item.id] = v)} />
				{/each}
			{:else if block.type === 'dialogue'}
				<p class="text-ink-soft mb-4 max-w-[62ch]">{block.situation}</p>
				<ListenFirst audio={block.audio} lines={block.lines} />
			{:else if block.type === 'listen'}
				<ListenBlock
					brief={block.brief}
					audio={block.audio}
					youtubeId={block.youtubeId}
					preQuestions={block.preQuestions}
					transcript={block.transcript}
					questions={block.questions}
					onanswer={answer}
				/>
			{:else if block.type === 'grammar'}<GrammarBlock points={block.points} />
			{:else if block.type === 'quiz'}<QuizBlock questions={block.questions} onanswer={answer} />
			{:else if block.type === 'match'}<MatchBlock pairs={block.pairs} />
			{:else if block.type === 'cloze'}<ClozeBlock items={block.items} onanswer={answer} />
			{:else if block.type === 'cognates'}<CognatesBlock items={block.items} />
			{:else if block.type === 'clip'}<ClipBlock clip={block} onanswer={answer} />{/if}
		</section>
	{/each}

	{#if step >= steps.length}
		<section class="pt-10">
			<h2 class="font-ar text-right text-5xl leading-[1.6]" dir="rtl" lang="ar">{finished ? 'يعطيك العافية' : 'خلصنا'}</h2>
			<p class="mt-2 text-lg">{lesson.canDo}</p>
			{#if total}<p class="text-ink-soft mt-2">{right} of {total} right first time.</p>{/if}
			{#if !finished}
				<button type="button" class="btn btn-main mt-6 w-full" onclick={finish}>
					{newWords ? `Finish and add ${newWords} words to review` : 'Finish lesson'}
				</button>
			{:else}
				<div class="mt-6 grid gap-2">
					{#if following}
						<a class="btn btn-main" href="#{id}-lesson-{following.n}">Next: {following.title}</a>
					{/if}
					{#if tutor.state === 'ready'}<a class="btn" href="#talk">Practise these words with Claude</a>{/if}
					<a class="btn" href="#{id}">Back to unit {unit.n}</a>
				</div>
			{/if}
		</section>
	{/if}

	<div class="border-line bg-paper fixed inset-x-0 bottom-0 z-10 border-t pb-[env(safe-area-inset-bottom)]">
		<div class="mx-auto flex max-w-3xl gap-2 px-4 py-2.5 sm:px-6">
			<button type="button" class="btn" disabled={step === 0} onclick={() => go(step - 1)} aria-label="Previous step"><Icon name="arrow-left" /></button>
			{#if step < steps.length}
				<button type="button" class="btn btn-main flex-1" onclick={() => go(step + 1)}>
					{step + 1 < steps.length ? `Next: ${label[steps[step + 1].type]}` : 'Wrap up'}
				</button>
			{/if}
		</div>
	</div>

	{#if asking}<AskClaude {unit} {lesson} step={steps[Math.min(step, steps.length - 1)]} onclose={() => (asking = false)} />{/if}
{/if}
