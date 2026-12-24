<script lang="ts">
	import { untrack } from 'svelte';
	import type { QuizQuestion } from '../types.ts';
	import { playable } from '../audio.svelte.ts';
	import { vocab } from '../content/index.ts';
	import { permutation } from '../shuffle.ts';
	import AudioButton from './AudioButton.svelte';

	let { questions, onanswer }: { questions: QuizQuestion[]; onanswer?: (right: boolean) => void } = $props();

	// `picked` holds the original option index; the options are shown in a random order.
	let picked = $state<Record<number, number>>({});
	const order = untrack(() => questions.map((q) => permutation(q.options.length)));
	const isArabic = (s: string) => /[؀-ۿ]/.test(s);

	function pick(qi: number, oi: number) {
		picked[qi] = oi;
		onanswer?.(oi === questions[qi].answer);
	}
</script>

<ol class="space-y-9">
	{#each questions as q, qi}
		{const answered = $derived(picked[qi] !== undefined)}
		<li>
			<div class="flex items-start gap-3">
				<div class="min-w-0 flex-1">
					<p class="font-medium">{q.prompt}</p>
					{#if q.promptAr}<p class="ar-text text-[1.4rem]" lang="ar">{q.promptAr}</p>{/if}
					{#if q.audio && !playable(q.audio)}
						<!-- An ear question with nothing to hear shows the word instead. -->
						<p class="ar-text text-3xl" lang="ar">{vocab[String(q.audio).replace(/^.*\/|\.wav$/g, '')]?.ar ?? ''}</p>
					{/if}
				</div>
				<AudioButton src={q.audio} />
			</div>
			<div class="mt-3 grid gap-2 sm:grid-cols-2">
				{#each order[qi] as oi (oi)}
					{const opt = $derived(q.options[oi])}
					<button
						type="button"
						disabled={answered}
						onclick={() => pick(qi, oi)}
						dir={isArabic(opt) ? 'rtl' : 'ltr'}
						class="min-h-12 rounded-[10px] border px-4 py-2 text-start transition-transform duration-200 active:scale-[0.98] {isArabic(opt)
							? 'font-ar text-xl'
							: ''}
						{!answered
							? 'border-line hover:border-olive'
							: oi === q.answer
								? 'border-olive bg-olive-wash text-olive-deep'
								: picked[qi] === oi
									? 'border-clay bg-clay-wash text-clay-deep'
									: 'border-line opacity-50'}"
					>
						{opt}
					</button>
				{/each}
			</div>
			{#if answered}
				<p class="text-ink-soft mt-2 text-[15px]" role="status">
					<span class="font-medium {picked[qi] === q.answer ? 'text-olive-deep' : 'text-clay-deep'}"
						>{picked[qi] === q.answer ? 'Right.' : 'Not this time.'}</span
					>
					{q.why ?? ''}
				</p>
			{/if}
		</li>
	{/each}
</ol>
