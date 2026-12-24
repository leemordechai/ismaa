<script lang="ts">
	import { arcs } from '../lib/content/trajectory.ts';
	import { contentUnits, unitList } from '../lib/content/index.ts';
	import { progress } from '../lib/progress.svelte.ts';
	import Icon from '../lib/components/Icon.svelte';

	// The first unfinished lesson after the furthest finished one, so skipping ahead is respected.
	const lessons = Object.values(contentUnits).flatMap((unit) => unit.lessons.map((lesson) => ({ unit, lesson })));
	const next = $derived.by(() => {
		const last = lessons.findLastIndex(({ unit, lesson }) => progress.isDone(unit.id, lesson.n));
		return lessons.find(({ unit, lesson }, i) => i > last && !progress.isDone(unit.id, lesson.n)) ?? null;
	});
	const started = $derived(Object.keys(progress.saved.lessonsDone).length > 0);
	const due = $derived(progress.dueIds().length);
	const openArcs = arcs.filter((a) => unitList.some((u) => u.arc === a.n && contentUnits[u.id]));
	const laterArcs = arcs.filter((a) => !openArcs.includes(a));
</script>

<section class="py-6 md:py-10">
	<h1 class="font-display text-[2.4rem] leading-[1.05] tracking-[-0.02em] md:text-5xl">Palestinian Arabic, by ear</h1>
	{#if next}
		<a
			href="#{next.unit.id}-lesson-{next.lesson.n}"
			class="mt-6 grid overflow-hidden rounded-[14px] bg-[light-dark(#45522c,#2c341d)] text-[#f8f5ee] transition-transform duration-200 active:scale-[0.99] sm:grid-cols-[1fr_240px]"
		>
			<img src="./img/covers/{next.unit.id}.webp" alt="" class="h-40 w-full object-cover sm:order-2 sm:h-full" />
			<div class="p-5">
				<p class="text-[15px] opacity-85">{started ? 'Continue' : 'Start here'}: unit {next.unit.n}, lesson {next.lesson.n}</p>
				<p class="font-ar mt-1 text-right text-4xl leading-normal" dir="rtl" lang="ar">{next.lesson.titleAr}</p>
				<p class="text-lg font-medium">{next.lesson.title}</p>
				<p class="mt-1 text-[15px] leading-relaxed opacity-85">{next.lesson.canDo}</p>
			</div>
		</a>
	{:else}
		<p class="card mt-6 p-5">You have finished every lesson there is. Keep the review queue warm while the next unit is written.</p>
	{/if}
	{#if due}
		<a href="#review" class="btn mt-3 w-full"><Icon name="repeat" />{due} {due === 1 ? 'word is' : 'words are'} ready to review</a>
	{/if}
</section>

{#each openArcs as arc}
	<section class="border-line border-t py-8">
		<div class="flex items-baseline justify-between gap-4">
			<h2 class="font-display text-2xl">{arc.title}</h2>
			<p class="font-ar text-2xl" dir="rtl" lang="ar">{arc.titleAr}</p>
		</div>
		<p class="text-ink-soft mt-1 max-w-[62ch]">{arc.mission}</p>
		<ul class="divide-line mt-3 divide-y">
			{#each unitList.filter((u) => u.arc === arc.n) as u}
				{const unit = $derived(contentUnits[u.id])}
				<li>
					{#if unit}
						{const done = $derived(progress.unitDone(u.id))}
						<a href="#{u.id}" class="flex items-center gap-4 py-3.5">
							<img src="./img/covers/{u.id}.webp" alt="" loading="lazy" class="h-16 w-16 shrink-0 rounded-[10px] object-cover" />
							<span class="min-w-0 flex-1">
								<span class="flex flex-wrap items-baseline justify-between gap-x-3">
									<span class="font-medium">{u.n}. {u.title}</span>
									<span class="font-ar text-xl" dir="rtl" lang="ar">{u.titleAr}</span>
								</span>
								<span class="text-ink-soft block text-sm">{u.focus}</span>
								{#if done}
									<span class="bg-line mt-2 block h-1 overflow-hidden rounded-full" role="img" aria-label="{done} of {unit.lessons.length} lessons done">
										<span class="bg-olive block h-full" style="width:{(100 * done) / unit.lessons.length}%"></span>
									</span>
								{/if}
							</span>
						</a>
					{:else}
						<div class="text-ink-faint flex items-baseline justify-between gap-4 py-3 text-[15px]">
							<span>{u.n}. {u.title}, not written yet</span>
							<span class="font-ar text-lg" dir="rtl" lang="ar">{u.titleAr}</span>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	</section>
{/each}

<section class="border-line border-t py-8">
	<h2 class="font-display text-2xl">Still ahead</h2>
	<ul class="mt-3 space-y-4">
		{#each laterArcs as arc}
			<li>
				<p class="flex items-baseline justify-between gap-4">
					<span class="font-medium">{arc.title}</span>
					<span class="font-ar text-xl" dir="rtl" lang="ar">{arc.titleAr}</span>
				</p>
				<p class="text-ink-soft text-[15px]">{arc.mission}</p>
			</li>
		{/each}
	</ul>
</section>
