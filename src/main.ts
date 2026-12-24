import { mount } from 'svelte';
import './app.css';
import App from './App.svelte';
import { inClaude } from './lib/claude.svelte.ts';

const target = document.getElementById('app')!;
target.replaceChildren();
mount(App, { target });

// Offline support for the standalone phone app. Artifacts do not allow service workers.
if (!inClaude && import.meta.env.PROD && 'serviceWorker' in navigator && window.top === window) {
	navigator.serviceWorker.register('./sw.js').catch(() => {});
}
