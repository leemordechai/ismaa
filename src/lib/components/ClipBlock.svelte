<script lang="ts">
	// A short real recording: a few words first, then the ear, then the questions, and the text last.
	import type { Clip } from '../types.ts';
	import Icon from './Icon.svelte';
	import Lines from './Lines.svelte';
	import QuizBlock from './QuizBlock.svelte';
	import YouTubeClip from './YouTubeClip.svelte';

	let { clip, onanswer }: { clip: Clip; onanswer?: (right: boolean) => void } = $props();

	let open = $state(false);
</script>

<p class="text-ink-soft max-w-[62ch] leading-relaxed">{clip.brief}</p>

<h3 class="font-display mt-6 text-xl">Words to know first</h3>
<dl class="divide-line mt-2 mb-7 divide-y">
	{#each clip.words as w}
		<div class="flex items-baseline justify-between gap-4 py-2">
			<dt class="font-ar order-last shrink-0 text-2xl leading-relaxed" dir="rtl" lang="ar">{w.ar}</dt>
			<dd class="min-w-0">{w.en} <span class="text-ink-faint text-sm" dir="rtl" lang="he">{w.he}</span></dd>
		</div>
	{/each}
</dl>

<YouTubeClip youtubeId={clip.youtubeId} start={clip.start} end={clip.end} />

<h3 class="font-display mt-9 mb-4 text-xl">What did you catch?</h3>
<QuizBlock questions={clip.questions} {onanswer} />

<div class="mt-9">
	{#if !open}
		<button type="button" class="btn w-full" onclick={() => (open = true)}><Icon name="eye" />Show the text</button>
	{:else}
		<Lines lines={clip.lines} />
		{#if clip.note}<p class="text-ink-soft mt-4 max-w-[62ch] text-[15px]">{clip.note}</p>{/if}
		<p class="text-ink-faint mt-4 max-w-[62ch] text-sm">
			{clip.check === 'subtitles'
				? "Text: YouTube's automatic captions, tidied by Claude and compared with the channel's own subtitles."
				: "Text: YouTube's automatic captions, tidied by Claude. Nobody has checked it by ear, so trust your ear over the page."}
			{#if clip.lines.some((l) => l.ar.includes('(…)'))}The mark (…) stands for words the captions leave unclear or that were left out.{/if}
		</p>
	{/if}
	<p class="text-ink-faint mt-3 text-sm">Clip: {clip.source}, on YouTube.</p>
</div>
