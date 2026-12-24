<script lang="ts">
	import { playable, player } from '../audio.svelte.ts';
	import Icon from './Icon.svelte';

	let {
		src,
		size = 'sm',
		label = 'Play',
		onend
	}: { src?: string; size?: 'sm' | 'lg'; label?: string; onend?: () => void } = $props();

	const playing = $derived(player.current === src);
	const failed = $derived(!!src && player.failed[src]);
</script>

{#if playable(src)}
	<button
		type="button"
		onclick={() => player.toggle(src, onend)}
		aria-label={failed ? 'This recording did not load. Try again' : playing ? 'Stop' : label}
		class="flex shrink-0 items-center justify-center rounded-full border transition-transform duration-200 active:scale-[0.94] {failed ? 'opacity-40' : ''}
		{size === 'lg' ? 'h-16 w-16' : 'h-11 w-11'}
		{playing ? 'border-clay bg-clay text-paper' : 'border-olive/40 bg-olive-wash text-olive-deep hover:border-olive'}"
	>
		<Icon name={playing ? 'pause-fill' : 'play-fill'} size={size === 'lg' ? 26 : 17} />
	</button>
{/if}
