<script lang="ts">
	import type { CognateEntry } from '../types.ts';
	import { cognateKind } from './cognate.ts';

	let { items }: { items: CognateEntry[] } = $props();
</script>

<div class="divide-line divide-y">
	{#each items as entry}
		<article class="py-6">
			<div class="flex flex-wrap items-baseline gap-x-4">
				<span class="font-ar text-3xl leading-normal" dir="rtl" lang="ar">{entry.ar}</span>
				<span class="font-he text-2xl" dir="rtl" lang="he">{entry.he}</span>
				<span class="tag ms-auto {cognateKind[entry.kind].wash}">{cognateKind[entry.kind].label}</span>
			</div>
			<p class="text-ink-soft mt-2 max-w-[62ch] leading-relaxed">{entry.story}</p>
		</article>
	{/each}
</div>
