<script lang="ts">
	import type { ExtraWord } from '../store.ts';
	import { vocab } from '../content/index.ts';
	import { progress } from '../progress.svelte.ts';
	import Icon from './Icon.svelte';

	let { words }: { words: ExtraWord[] } = $props();

	const plain = (s: string) => s.replace(/[\u064B-\u065F\u0670\u0640]/g, '').trim();
	const taught = new Set(Object.values(vocab).map((w) => plain(w.ar)));
	const fresh = $derived(words.filter((w) => !taught.has(plain(w.ar))));
</script>

{#if fresh.length}
	<ul class="mt-2 space-y-1.5">
		{#each fresh as w}
			{const added = $derived(!!progress.saved.extra[`x-${w.ar}`])}
			<li class="border-line flex items-center gap-3 rounded-[10px] border py-1 ps-1 pe-4">
				<button
					type="button"
					class="text-olive-deep flex h-11 w-11 items-center justify-center"
					disabled={added}
					aria-label={added ? 'In your review queue' : `Add to review: ${w.en}`}
					onclick={() => progress.addWord({ ...w })}><Icon name={added ? 'check' : 'plus'} /></button
				>
				<span class="min-w-0 flex-1 text-[15px]">{w.en} <span class="font-he text-ink-soft" dir="rtl" lang="he">{w.he}</span></span>
				<span class="font-ar text-right text-xl" dir="rtl" lang="ar">{w.ar}</span>
			</li>
		{/each}
	</ul>
{/if}
