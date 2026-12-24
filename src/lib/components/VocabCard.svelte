<script lang="ts">
	import type { VocabItem } from '../types.ts';
	import AudioButton from './AudioButton.svelte';
	import { cognateKind } from './cognate.ts';

	let { item, known, onknown }: { item: VocabItem; known?: boolean; onknown?: (v: boolean) => void } = $props();

	const register = $derived(
		{
			street: { label: 'street', cls: 'bg-olive-wash text-olive-deep' },
			news: { label: 'news', cls: 'bg-clay-wash text-clay-deep' },
			shared: { label: 'shared with MSA', cls: 'bg-paper-deep text-ink-soft' }
		}[item.register]
	);
</script>

<article class="border-line border-b py-6">
	<div class="flex items-center justify-between gap-4">
		<AudioButton src={item.audio} label="Hear {item.arPlain}" />
		<p class="font-ar text-right text-4xl leading-normal" dir="rtl" lang="ar">{item.ar}</p>
	</div>
	<div class="mt-2 flex flex-wrap items-baseline gap-x-3">
		<span class="text-lg font-medium">{item.en}</span>
		<span class="font-he text-ink-soft text-lg" dir="rtl" lang="he">{item.he}</span>
	</div>
	<div class="text-ink-faint mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
		<span class="tag {register.cls}">{register.label}</span>
		<span>{item.pos}</span>
		{#if item.root}<span class="font-ar text-base" dir="rtl">{item.root}</span>{/if}
	</div>

	<div class="mt-4 flex items-start gap-3">
		<AudioButton src={item.audioEx} label="Hear the example" />
		<div class="min-w-0 flex-1">
			<p class="ar-text text-[1.4rem]" lang="ar">{item.example.ar}</p>
			<p class="text-ink-soft text-sm">{item.example.en}</p>
		</div>
	</div>

	{#if item.note}
		<p class="text-ink-soft mt-3 max-w-[62ch] text-[15px] leading-relaxed">{item.note}</p>
	{/if}
	{#if item.cognate}
		<div class="mt-4 rounded-[10px] px-4 py-3 {cognateKind[item.cognate.kind].wash}">
			<span class="text-sm font-medium">{cognateKind[item.cognate.kind].label}</span>
			<span class="font-he mx-1.5 text-lg" dir="rtl" lang="he">{item.cognate.he}</span>
			<p class="text-ink-soft mt-0.5 text-[15px] leading-relaxed">{item.cognate.note}</p>
		</div>
	{/if}
	{#if onknown}
		<label class="text-ink-soft mt-3 flex min-h-11 w-fit cursor-pointer items-center gap-2.5 text-sm">
			<input
				type="checkbox"
				class="accent-olive h-5 w-5"
				checked={known}
				onchange={(e) => onknown(e.currentTarget.checked)}
			/>
			I already know this one
		</label>
	{/if}
</article>
