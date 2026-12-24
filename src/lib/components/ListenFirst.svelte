<script lang="ts">
	// The ear before the eye: the text stays closed until the recording has played or is asked for.
	import type { DialogueLine } from '../types.ts';
	import { playable } from '../audio.svelte.ts';
	import { tutor } from '../claude.svelte.ts';
	import AudioButton from './AudioButton.svelte';
	import Icon from './Icon.svelte';
	import Lines from './Lines.svelte';

	let { audio, lines }: { audio?: string; lines: DialogueLine[] } = $props();

	let opened = $state(false);
	let heard = $state(false);
	const hasAudio = $derived(playable(audio));
	const open = $derived(opened || !hasAudio);
	const id = $props.id();
</script>

{#if hasAudio}
	<div class="card flex items-center gap-4 p-4">
		<AudioButton src={audio} size="lg" label="Play the whole recording" onend={() => (heard = true)} />
		<div class="min-w-0">
			<p class="font-medium">{heard ? 'Once more, then open the text' : 'Listen before you read'}</p>
			<p class="text-ink-soft text-sm">Aim for the gist. Two listens usually beat one.</p>
		</div>
	</div>
	{#if !open}
		<button type="button" class="btn mt-3 w-full" onclick={() => (opened = true)}>
			<Icon name="eye" />Show the text
		</button>
	{/if}
{:else if audio}
	<div class="text-ink-soft flex flex-wrap items-center gap-x-4 gap-y-1 text-[15px]">
		<p>There is no recording for this one yet, so read it instead.</p>
		{#if tutor.canSpeak}
			<button type="button" class="link" onclick={() => tutor.speak(id, lines.map((l) => l.ar))}>
				<Icon name={tutor.speaking === id ? 'stop' : 'speaker-high'} />
				{tutor.speaking === id ? 'Stop' : 'Read aloud by Claude (accent not Palestinian)'}
			</button>
		{/if}
	</div>
{/if}

{#if open && lines.length}
	<div class="mt-4"><Lines {lines} /></div>
{/if}
