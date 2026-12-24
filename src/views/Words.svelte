<script lang="ts">
	import { allWords, cognates, vocab, type Word } from '../lib/content/index.ts';
	import { progress } from '../lib/progress.svelte.ts';
	import AudioButton from '../lib/components/AudioButton.svelte';
	import CognatesBlock from '../lib/components/CognatesBlock.svelte';

	let q = $state('');
	let show = $state<'all' | 'mine' | 'weak' | 'bridges'>('all');
	let limit = $state(60);

	// Typing should not depend on vowel marks or on which alef was used.
	const fold = (s: string) =>
		s
			.toLowerCase()
			.replace(/[\u0591-\u05C7\u0610-\u061A\u064B-\u065F\u0670\u0640]/g, '')
			.replace(/[أإآٱ]/g, 'ا')
			.replace(/ى/g, 'ي')
			.replace(/ة/g, 'ه');
	const needle = $derived(fold(q.trim()));
	const hit = (...parts: (string | undefined)[]) => !needle || parts.some((p) => p && fold(p).includes(needle));

	const words = $derived.by(() => {
		const ids =
			show === 'weak'
				? progress.weakIds()
				: show === 'mine'
					? Object.keys(progress.saved.cards)
					: [...Object.keys(vocab), ...Object.keys(progress.saved.extra)];
		return ids.map(allWords).filter((w): w is Word => !!w && hit(w.ar, w.en, w.he, w.root?.replaceAll(' ', '')));
	});
	const bridges = $derived(cognates.filter((c) => hit(c.ar, c.he, c.story)));
	const count = $derived(show === 'bridges' ? bridges.length : words.length);
	const filters = [
		['all', 'All'],
		['mine', 'In review'],
		['weak', 'Slipping'],
		['bridges', 'Hebrew bridges']
	] as const;
</script>

<h1 class="font-display py-4 text-3xl">Words</h1>
<input id="word-search" class="field" type="search" dir="auto" placeholder="Search in عربي, עברית or English" aria-label="Search words" bind:value={q} oninput={() => (limit = 60)} />
<div class="mt-3 flex flex-wrap gap-2">
	{#each filters as [key, label]}
		<button
			type="button"
			class="btn px-3.5! {show === key ? 'bg-ink! text-paper' : ''}"
			aria-pressed={show === key}
			onclick={() => {
				show = key;
				limit = 60;
			}}>{label}</button
		>
	{/each}
</div>
<p class="text-ink-faint mt-3 text-sm">{count} {count === 1 ? 'entry' : 'entries'}</p>

{#if show === 'bridges'}
	<CognatesBlock items={bridges.slice(0, limit)} />
{:else}
	<ul class="divide-line divide-y">
		{#each words.slice(0, limit) as w (w.id)}
			<li class="flex items-center gap-3 py-3">
				<AudioButton src={w.audio} label="Hear {w.arPlain}" />
				<div class="min-w-0 flex-1">
					<p>{w.en} <span class="font-he text-ink-soft ml-1" dir="rtl" lang="he">{w.he}</span></p>
					<p class="text-ink-faint text-sm">
						{#if w.unit}<a class="underline underline-offset-4" href="#{w.unit.id}-lesson-{w.lesson}">Unit {w.unit.n}, lesson {w.lesson}</a>{:else}Added from practice{/if}
					</p>
				</div>
				<p class="font-ar text-right text-2xl leading-normal" dir="rtl" lang="ar">{w.ar}</p>
			</li>
		{/each}
	</ul>
{/if}
{#if !count}
	<p class="py-6">{needle ? 'No match. Try fewer letters, or another language.' : show === 'weak' ? 'No word has slipped so far.' : 'Finish a lesson to fill this list.'}</p>
{:else if count > limit}
	<button type="button" class="btn mt-4 w-full" onclick={() => (limit += 120)}>Show more</button>
{/if}
