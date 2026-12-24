<script lang="ts" module>
	// Phosphor icons (MIT), copied into src/lib/icons.
	const files = import.meta.glob<string>('../icons/*.svg', { eager: true, query: '?raw', import: 'default' });
	const icons: Record<string, string> = {};
	for (const [path, svg] of Object.entries(files)) {
		icons[path.slice(path.lastIndexOf('/') + 1, -4)] = svg.replace('<svg ', '<svg width="100%" height="100%" aria-hidden="true" ');
	}
</script>

<script lang="ts">
	let { name, size = 20 }: { name: string; size?: number } = $props();
</script>

<span class="inline-block shrink-0" style="width:{size}px;height:{size}px">{@html icons[name]}</span>
