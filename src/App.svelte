<script lang="ts">
	import { onMount } from 'svelte';
	import { inClaude, tutor } from './lib/claude.svelte.ts';
	import { sync } from './lib/sync.svelte.ts';
	import { player } from './lib/audio.svelte.ts';
	import { progress } from './lib/progress.svelte.ts';
	import { router } from './lib/router.svelte.ts';
	import Icon from './lib/components/Icon.svelte';
	import Path from './views/Path.svelte';
	import UnitView from './views/UnitView.svelte';
	import LessonView from './views/LessonView.svelte';
	import Review from './views/Review.svelte';
	import Talk from './views/Talk.svelte';
	import Words from './views/Words.svelte';
	import Options from './views/Options.svelte';

	const route = $derived(router.route);
	const due = $derived(progress.dueIds().length);
	const tabs = [
		{ view: 'path', label: 'Path', icon: 'path' },
		{ view: 'review', label: 'Review', icon: 'repeat' },
		...(inClaude ? [{ view: 'talk', label: 'Practice', icon: 'chats-circle' }] : []),
		{ view: 'words', label: 'Words', icon: 'text-aa' }
	];
	const active = $derived(route.view === 'unit' || route.view === 'lesson' ? 'path' : route.view);

	onMount(() => {
		void tutor.start();
		void sync.start();
	});
	$effect(() => {
		void route; // leaving a screen stops its audio
		return () => player.stop();
	});
</script>

{#snippet links(row: boolean)}
	{#each tabs as t}
		<a
			href="#{t.view}"
			aria-current={active === t.view ? 'page' : undefined}
			class="relative flex items-center justify-center rounded-[10px] {row
				? 'min-h-11 gap-2 px-4'
				: 'min-h-14 flex-1 flex-col gap-0.5 text-[13px]'} {active === t.view
				? 'text-olive-deep font-medium'
				: 'text-ink-soft'}"
		>
			<Icon name={t.icon} size={row ? 20 : 24} />
			<span>{t.label}{#if t.view === 'review' && due}<span class="text-clay ms-1 tabular-nums">{due}</span>{/if}</span>
		</a>
	{/each}
{/snippet}

<div class="mx-auto min-h-[100dvh] max-w-3xl px-4 pt-[env(safe-area-inset-top)] pb-[calc(96px+env(safe-area-inset-bottom))] sm:px-6 md:pb-16">
	<header class="flex items-center gap-2 py-2">
		<a href="#path" class="font-ar mr-auto text-3xl leading-[1.7]" dir="rtl" lang="ar" aria-label="Ismaʿ, home">اِسْمَع</a>
		<nav class="hidden md:flex" aria-label="Main">{@render links(true)}</nav>
		<button
			type="button"
			class="btn tabular-nums"
			aria-label="Audio speed"
			onclick={() => progress.setPrefs({ rate: progress.prefs.rate === 1 ? 0.8 : 1 })}
		>
			{progress.prefs.rate === 1 ? '1×' : '0.8×'}
		</button>
		<a href="#options" class="text-ink-soft flex h-11 w-11 items-center justify-center" aria-label="Options"><Icon name="gear-six" size={24} /></a>
	</header>

	<main>
		{#key JSON.stringify(route)}
			{#if route.view === 'unit'}<UnitView id={route.unit} />
			{:else if route.view === 'lesson'}<LessonView id={route.unit} n={route.n} />
			{:else if route.view === 'review'}<Review />
			{:else if route.view === 'talk'}<Talk />
			{:else if route.view === 'words'}<Words />
			{:else if route.view === 'options'}<Options />
			{:else}<Path />{/if}
		{/key}
	</main>
</div>

{#if route.view !== 'lesson'}
	<nav
		aria-label="Main"
		class="border-line bg-paper fixed inset-x-0 bottom-0 z-10 flex border-t px-2 pb-[env(safe-area-inset-bottom)] md:hidden"
	>
		{@render links(false)}
	</nav>
{/if}
