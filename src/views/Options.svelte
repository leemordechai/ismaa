<script lang="ts">
	import { inClaude } from '../lib/claude.svelte.ts';
	import { progress } from '../lib/progress.svelte.ts';
	import { sync } from '../lib/sync.svelte.ts';

	let paste = $state('');
	let message = $state('');
	let fallback = $state('');

	const where = $derived(
		{
			device: 'Your progress is kept in this browser only. Copy a backup now and then.',
			connecting: 'Looking for progress from your other devices…',
			synced: 'Your progress is saved to your Claude account and shared between your devices.',
			saving: 'Saving…',
			problem: 'Saved on this device, but not to your account right now. The app keeps trying.'
		}[sync.state]
	);

	async function copy() {
		const text = JSON.stringify(progress.snapshot());
		try {
			await navigator.clipboard.writeText(text);
			message = 'Backup copied. Paste it here on the other device, or into a note.';
		} catch {
			fallback = text;
			message = 'Copying was blocked, so here is the backup to copy yourself.';
		}
	}
	function restore() {
		message = progress.importText(paste.trim()) ? 'Added to the progress on this device.' : 'That is not a backup from this app. Paste the whole text, from { to }.';
		if (message.startsWith('Added')) paste = '';
	}
</script>

<h1 class="font-display py-4 text-3xl">Options</h1>

<section class="border-line border-t py-6">
	<h2 class="text-lg font-medium">Sound</h2>
	<label class="mt-3 flex min-h-11 cursor-pointer items-start gap-3">
		<input
			type="checkbox"
			class="accent-olive mt-0.5 h-5 w-5 shrink-0"
			checked={progress.prefs.voices}
			onchange={(e) => progress.setPrefs({ voices: e.currentTarget.checked })}
		/>
		<span>
			Play the generated voices
			<span class="text-ink-soft block text-[15px]">Words, sentences and dialogues are computer voices directed to speak Palestinian. No native speaker has checked them. Turn them off to read instead; the real clips stay.</span>
		</span>
	</label>
</section>

<section class="border-line border-t py-6">
	<h2 class="text-lg font-medium">Your progress</h2>
	<p class="text-ink-soft mt-1 max-w-[62ch]">{where}</p>
	<button type="button" class="btn mt-4" onclick={copy}>Copy a backup</button>
	{#if fallback}<textarea class="field mt-3 h-24" readonly aria-label="Backup text">{fallback}</textarea>{/if}
	<label class="mt-6 block font-medium" for="restore">Bring in a backup</label>
	<p class="text-ink-soft text-[15px]">It is added to what is already here. Nothing is lost.</p>
	<textarea id="restore" class="field mt-2 h-24" placeholder="Paste the backup text" bind:value={paste}></textarea>
	<button type="button" class="btn mt-2" disabled={!paste.trim()} onclick={restore}>Add this progress</button>
	{#if message}<p class="mt-3" role="status">{message}</p>{/if}
</section>

<section class="border-line text-ink-soft border-t py-6 text-[15px] leading-relaxed">
	<h2 class="text-ink text-lg font-medium">About</h2>
	<p class="mt-1 max-w-[62ch]">
		Urban Palestinian Arabic as spoken in Jerusalem and Ramallah. The lessons were written by Claude, and Claude Opus 5.6 checked them in December 2026. No native speaker has reviewed them yet. The voices of Units 6 and 7, and of a few corrected lines in earlier units, were made with لهجتنا, built on OmniVoice (CC BY-NC), from the voices of the earlier units.
		{#if inClaude}Practice and questions use your own Claude account.{/if}
	</p>
</section>
