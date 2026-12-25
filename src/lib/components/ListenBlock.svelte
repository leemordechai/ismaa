<script lang="ts">
	import type { DialogueLine, QuizQuestion } from '../types.ts';
	import ListenFirst from './ListenFirst.svelte';
	import QuizBlock from './QuizBlock.svelte';
	import YouTubeClip from './YouTubeClip.svelte';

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
		<YouTubeClip {youtubeId} />
	{:else}
		<ListenFirst {audio} lines={transcript} />
	{/if}
</div>

{#if questions.length}
	<h3 class="font-display mt-10 mb-4 text-xl">After listening</h3>
	<QuizBlock {questions} {onanswer} />
{/if}
