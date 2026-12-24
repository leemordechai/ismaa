import tailwindcss from '@tailwindcss/vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';
import { pendingAudio } from './scripts/pending-audio.mjs';

export default defineConfig({
	base: './', // relative, so one build runs as an Artifact, on GitHub Pages and from any folder
	plugins: [tailwindcss(), svelte()],
	define: { __PENDING_AUDIO__: JSON.stringify(pendingAudio()) },
	build: { outDir: 'build', chunkSizeWarningLimit: 1200, rolldownOptions: { output: { codeSplitting: false } } } // one file, so an offline start never misses a part
});
