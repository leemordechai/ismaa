<script lang="ts">
	// Real speech, always from YouTube itself. The private Artifact cannot embed it, so it gets a timed link.
	import { inClaude } from '../claude.svelte.ts';
	import Icon from './Icon.svelte';

	let { youtubeId, start, end }: { youtubeId: string; start?: number; end?: number } = $props();

	let plays = $state(0);
	const time = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
	const range = $derived(start === undefined ? '' : `start=${start}&end=${end}&`);
	const src = $derived(`https://www.youtube-nocookie.com/embed/${youtubeId}?${range}playsinline=1&rel=0${plays ? '&autoplay=1' : ''}`);
	const link = $derived(`https://www.youtube.com/watch?v=${youtubeId}${start === undefined ? '' : `&t=${start}s`}`);
</script>

{#if !inClaude}
	<div class="card mb-3 aspect-video overflow-hidden">
		{#key plays}
			<iframe
				class="h-full w-full"
				{src}
				title="Listening clip"
				loading="lazy"
				allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
				referrerpolicy="strict-origin-when-cross-origin"
			></iframe>
		{/key}
	</div>
{/if}
<div class="flex flex-wrap gap-2">
	{#if !inClaude && start !== undefined}
		<!-- YouTube forgets where a clip ends after the first play, so playing again loads it afresh. -->
		<button type="button" class="btn flex-1" onclick={() => plays++}><Icon name="play" />Play the clip again</button>
	{/if}
	<a class="btn flex-1" href={link} target="_blank" rel="noreferrer">
		<Icon name="youtube-logo" size={24} />{inClaude ? 'Watch on YouTube' : 'Open on YouTube'}
	</a>
</div>
<p class="text-ink-faint mt-2 text-sm">
	Real, unscripted speech{start === undefined ? '' : `, from ${time(start)} to ${time(end!)}`}. If it runs away from you, set YouTube's speed to 0.75.
</p>
