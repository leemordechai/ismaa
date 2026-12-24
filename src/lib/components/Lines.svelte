<script lang="ts">
	// Spoken lines: tap one for its translation. Used by dialogues, transcripts and Claude's stories.
	import type { DialogueLine } from '../types.ts';
	import AudioButton from './AudioButton.svelte';

	let { lines }: { lines: (Omit<DialogueLine, 'speaker'> & { speaker?: string })[] } = $props();

	let showAll = $state(false);
	let revealed = $state<Record<number, boolean>>({});
	const speakers = $derived([...new Set(lines.map((l) => l.speaker))]);
	const named = $derived(speakers.length > 1);
</script>

<div class="flex items-center justify-between gap-3">
	<p class="text-ink-faint text-sm">Tap a line for its meaning.</p>
	<button type="button" class="link shrink-0" onclick={() => (showAll = !showAll)}>
		{showAll ? 'Hide translations' : 'Translate all'}
	</button>
</div>
<ol class="mt-1 space-y-2">
	{#each lines as line, i}
		<li
			class="flex items-start gap-3 rounded-[10px] px-3 py-2 {named && line.speaker === speakers[0]
				? 'bg-paper-deep/60'
				: named
					? 'bg-olive-wash/60'
					: ''}"
		>
			<AudioButton src={line.audio} label="Hear this line" />
			<button
				type="button"
				class="min-w-0 flex-1 text-right"
				aria-expanded={showAll || !!revealed[i]}
				onclick={() => (revealed[i] = !revealed[i])}
			>
				{#if named}<span class="font-ar-ui text-ink-faint block text-sm" dir="rtl">{line.speaker}</span>{/if}
				<span class="ar-text block text-[1.4rem]" lang="ar">{line.ar}</span>
				{#if showAll || revealed[i]}
					<span class="text-ink-soft block pb-1 text-left text-[15px]" dir="ltr">{line.en}</span>
				{/if}
			</button>
		</li>
	{/each}
</ol>
