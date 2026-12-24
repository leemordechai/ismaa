<script lang="ts">
	import { untrack } from 'svelte';
	import type { ClozeItem } from '../types.ts';
	import { playable, player } from '../audio.svelte.ts';
	import { permutation } from '../shuffle.ts';
	import AudioButton from './AudioButton.svelte';

	let { items, onanswer }: { items: ClozeItem[]; onanswer?: (right: boolean) => void } = $props();

	let picked = $state<Record<number, number>>({});
	const order = untrack(() => items.map((item) => permutation(item.options.length)));

	function pick(i: number, oi: number) {
		const item = items[i];
		picked[i] = oi;
		onanswer?.(oi === item.answer);
		if (playable(item.audio)) void player.play(item.audio); // hear the finished sentence
	}
</script>

<ol class="divide-line divide-y">
	{#each items as item, i}
		{const answered = $derived(picked[i] !== undefined)}
		{const right = $derived(picked[i] === item.answer)}
		{const parts = $derived(item.ar.split('____'))}
		<li class="py-6 first:pt-0">
			<p class="ar-text text-2xl" lang="ar">
				{parts[0]}<span
					class="mx-1 inline-block min-w-16 border-b-2 text-center {!answered
						? 'border-ink-faint text-transparent'
						: right
							? 'border-olive text-olive-deep'
							: 'border-clay text-clay-deep'}">{answered ? item.options[item.answer] : '——'}</span
				>{parts[1] ?? ''}
			</p>
			{#if answered}
				<div class="mt-2 flex items-center gap-3" role="status">
					<AudioButton src={item.audio} label="Hear the full sentence" />
					<p class="text-ink-soft text-[15px]">{item.en}</p>
				</div>
			{/if}
			<div class="mt-3 flex flex-wrap gap-2" dir="rtl">
				{#each order[i] as oi (oi)}
					<button
						type="button"
						disabled={answered}
						onclick={() => pick(i, oi)}
						class="font-ar min-h-11 rounded-[10px] border px-5 text-xl transition-transform duration-200 active:scale-[0.97]
						{!answered
							? 'border-line hover:border-olive'
							: oi === item.answer
								? 'border-olive bg-olive-wash text-olive-deep'
								: picked[i] === oi
									? 'border-clay bg-clay-wash text-clay-deep line-through'
									: 'border-line opacity-50'}"
					>
						{item.options[oi]}
					</button>
				{/each}
			</div>
		</li>
	{/each}
</ol>
