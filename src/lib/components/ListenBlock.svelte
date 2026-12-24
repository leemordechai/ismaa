<script lang="ts">
	import type { DialogueLine, QuizQuestion } from '../types.ts';
	import { inClaude } from '../claude.svelte.ts';
	import Icon from './Icon.svelte';
	import ListenFirst from './ListenFirst.svelte';
	import QuizBlock from './QuizBlock.svelte';

	let {
		brief,
		audio,
		youtubeId,
		preQuestions,
		transcript,
		questions,
		onanswer
	}: {
		brief: string;
		audio?: string;
		youtubeId?: string;
		preQuestions: string[];
		transcript: DialogueLine[];
		questions: QuizQuestion[];
		onanswer?: (right: boolean) => void;
	} = $props();
</script>

<p class="text-ink-soft max-w-[62ch] leading-relaxed">{brief}</p>

{#if preQuestions.length}
	<div class="bg-olive-wash my-5 rounded-[14px] px-5 py-4">
		<h3 class="text-olive-deep font-medium">Listen for</h3>
		<ul class="mt-1 list-disc space-y-1 ps-5">
			{#each preQuestions as pq}<li>{pq}</li>{/each}
		</ul>
	</div>
{/if}

<div class="mt-5">
	{#if youtubeId}
		{#if !inClaude}
			<div class="card mb-3 aspect-video overflow-hidden">
				<iframe
					class="h-full w-full"
					src="https://www.youtube-nocookie.com/embed/{youtubeId}"
					title="Listening clip"
					allow="encrypted-media; picture-in-picture; fullscreen"
				></iframe>
			</div>
		{/if}
		<a class="btn w-full" href="https://www.youtube.com/watch?v={youtubeId}" target="_blank" rel="noreferrer">
			<Icon name="youtube-logo" size={24} />{inClaude ? 'Watch the clip on YouTube' : 'Open on YouTube'}
		</a>
		<p class="text-ink-faint mt-2 text-sm">Real, unscripted speech. If it runs away from you, set YouTube's speed to 0.75.</p>
	{:else}
		<ListenFirst {audio} lines={transcript} />
	{/if}
</div>

{#if questions.length}
	<h3 class="font-display mt-10 mb-4 text-xl">After listening</h3>
	<QuizBlock {questions} {onanswer} />
{/if}
