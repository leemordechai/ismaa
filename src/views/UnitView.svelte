<script lang="ts">
	import { contentUnits } from '../lib/content/index.ts';
	import { progress } from '../lib/progress.svelte.ts';
	import Icon from '../lib/components/Icon.svelte';

	let { id }: { id: string } = $props();
	const unit = $derived(contentUnits[id]);
	const mix = $derived(
		unit
			? [
					{ label: 'street', n: unit.registerMix.street, cls: 'bg-olive' },
					{ label: 'news', n: unit.registerMix.news, cls: 'bg-clay' },
					{ label: 'shared with MSA', n: unit.registerMix.shared, cls: 'bg-ink-faint' }
				].filter((m) => m.n)
			: []
	);
</script>

<a href="#path" class="link"><Icon name="arrow-left" />All units</a>

{#if !unit}
	<p class="py-10">This unit has not been written yet.</p>
{:else}
	<img src="./img/covers/{unit.id}.webp" alt="" class="mt-1 h-44 w-full rounded-[14px] object-cover sm:h-64" />
	<h1 class="mt-5">
		<span class="font-ar block text-right text-5xl leading-[1.5]" dir="rtl" lang="ar">{unit.titleAr}</span>
		<span class="font-display block text-2xl">Unit {unit.n}: {unit.title}</span>
	</h1>
	<p class="text-ink-soft mt-3 max-w-[62ch] leading-relaxed">{unit.mission}</p>

	<div class="mt-5 flex h-2 overflow-hidden rounded-full" aria-hidden="true">
		{#each mix as m}<div class={m.cls} style="width:{m.n}%"></div>{/each}
	</div>
	<p class="text-ink-soft mt-2 flex flex-wrap gap-x-4 text-sm">
		{#each mix as m}
			<span class="inline-flex items-center gap-1.5"><span class="h-2 w-2 rounded-full {m.cls}"></span>{m.n}% {m.label}</span>
		{/each}
	</p>

	<ol class="border-line divide-line mt-6 divide-y border-y">
		{#each unit.lessons as lesson}
			{const done = $derived(progress.isDone(unit.id, lesson.n))}
			{const score = $derived(progress.score(unit.id, lesson.n))}
			<li>
				<a href="#{unit.id}-lesson-{lesson.n}" class="flex items-start gap-4 py-4">
					<span
						class="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full {done
							? 'bg-olive text-paper'
							: 'border-line text-ink-soft border'}"
						aria-label={done ? `Lesson ${lesson.n}, done` : `Lesson ${lesson.n}`}
					>
						{#if done}<Icon name="check" size={16} />{:else}{lesson.n}{/if}
					</span>
					<span class="min-w-0 flex-1">
						<span class="flex flex-wrap items-baseline justify-between gap-x-3">
							<span class="font-medium">{lesson.title}</span>
							<span class="font-ar text-xl" dir="rtl" lang="ar">{lesson.titleAr}</span>
						</span>
						<span class="text-ink-soft block text-[15px] leading-relaxed">{lesson.canDo}</span>
						{#if lesson.weight === 'heavy'}<span class="tag bg-clay-wash text-clay-deep mt-1">heavy content</span>{/if}
						{#if score}<span class="text-ink-faint mt-1 block text-sm">{score[0]} of {score[1]} right first time</span>{/if}
					</span>
				</a>
			</li>
		{/each}
	</ol>
	<details class="text-ink-faint mt-6 text-sm">
		<summary class="flex min-h-11 cursor-pointer items-center">Sources and checking</summary>
		<ul class="list-disc space-y-1 ps-5">{#each unit.sources as s}<li>{s}</li>{/each}</ul>
	</details>
{/if}
