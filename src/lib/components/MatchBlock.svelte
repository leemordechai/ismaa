<script lang="ts">
	import { untrack } from 'svelte';
	import type { MatchPair } from '../types.ts';
	import { playable, player } from '../audio.svelte.ts';
	import { permutation } from '../shuffle.ts';

	let { pairs }: { pairs: MatchPair[] } = $props();

	// Both columns shuffle separately; every index refers to the original pairs.
	const arOrder = untrack(() => permutation(pairs.length));
	const enOrder = untrack(() => permutation(pairs.length));
	let selAr = $state<number | null>(null);
	let selEn = $state<number | null>(null);
	let matched = $state<Record<number, true>>({});
	let wrong = $state<{ ar: number; en: number } | null>(null);
	const done = $derived(Object.keys(matched).length);

	function pickAr(i: number) {
		if (playable(pairs[i].audio)) void player.play(pairs[i].audio!);
		selAr = selAr === i ? null : i;
		check();
	}
	function pickEn(i: number) {
		selEn = selEn === i ? null : i;
		check();
	}
	function check() {
		if (selAr === null || selEn === null) return;
		// Two words can share a meaning, so compare the text, not the position.
		if (selAr === selEn || pairs[selAr].en === pairs[selEn].en) {
			matched[selAr] = true;
		} else {
			wrong = { ar: selAr, en: selEn };
			setTimeout(() => (wrong = null), 500);
		}
		selAr = selEn = null;
	}
	const look = (isDone: boolean, isWrong: boolean, isSel: boolean) =>
		isDone
			? 'border-transparent bg-olive-wash text-olive-deep'
			: isWrong
				? 'border-clay bg-clay-wash'
				: isSel
					? 'border-ink bg-paper-deep'
					: 'border-line';
</script>

<p class="text-ink-soft mb-4">
	Tap a word, then its meaning. <span class="tabular-nums">{done} of {pairs.length}</span> matched.
</p>
<div class="grid grid-cols-2 gap-2 sm:gap-x-6">
	<div class="space-y-2">
		{#each enOrder as i (i)}
			<button
				type="button"
				disabled={matched[i]}
				aria-pressed={selEn === i}
				onclick={() => pickEn(i)}
				class="min-h-14 w-full rounded-[10px] border px-3 py-2 text-start text-[15px] leading-snug {look(!!matched[i], wrong?.en === i, selEn === i)}"
				>{pairs[i].en}</button
			>
		{/each}
	</div>
	<div class="space-y-2">
		{#each arOrder as i (i)}
			<button
				type="button"
				disabled={matched[i]}
				aria-pressed={selAr === i}
				onclick={() => pickAr(i)}
				dir="rtl"
				lang="ar"
				class="font-ar min-h-14 w-full rounded-[10px] border px-3 text-start text-xl {look(!!matched[i], wrong?.ar === i, selAr === i)}"
				>{pairs[i].ar}</button
			>
		{/each}
	</div>
</div>
{#if done === pairs.length}
	<p class="text-olive-deep mt-4 font-medium" role="status">كله مزبوط. All matched.</p>
{/if}
