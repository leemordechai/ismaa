<script lang="ts">
	import type { GrammarPoint } from '../types.ts';
	import AudioButton from './AudioButton.svelte';

	let { points }: { points: GrammarPoint[] } = $props();
</script>

<div class="divide-line divide-y">
	{#each points as point}
		<article class="py-6 first:pt-0">
			<h3 class="ar-text text-2xl font-bold" lang="ar">{point.ar}</h3>
			<p class="text-ink-soft mt-2 max-w-[62ch] leading-relaxed">{point.explanation}</p>
			<ul class="mt-4 space-y-3">
				{#each point.examples as ex}
					<li class="flex items-start gap-3">
						<AudioButton src={ex.audio} label="Hear the example" />
						<div class="min-w-0 flex-1">
							<p class="ar-text text-[1.4rem]" lang="ar">{ex.ar}</p>
							<p class="text-ink-soft text-sm">{ex.en}</p>
						</div>
					</li>
				{/each}
			</ul>
		</article>
	{/each}
</div>
