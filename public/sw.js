// Offline support for the standalone app. The page itself is fetched fresh when there is a
// connection; hashed assets, pictures and recordings are kept once used.
const CACHE = 'ismaa-2';

self.addEventListener('install', (e) => {
	// The page and the code it names, so the app opens offline from the first visit on.
	e.waitUntil(
		(async () => {
			const cache = await caches.open(CACHE);
			const page = await fetch('./', { cache: 'no-cache' });
			const html = await page.clone().text();
			await cache.put('./', page);
			await cache.addAll([...html.matchAll(/(?:src|href)="(\.\/assets\/[^"]+)"/g)].map((m) => m[1]));
			await self.skipWaiting();
		})()
	);
});
self.addEventListener('activate', (e) => {
	e.waitUntil(
		caches
			.keys()
			.then((ks) => Promise.all(ks.filter((k) => k.startsWith('ismaa-') && k !== CACHE).map((k) => caches.delete(k))))
			.then(() => self.clients.claim())
	);
});

self.addEventListener('fetch', (e) => {
	const { request } = e;
	const url = new URL(request.url);
	if (request.method !== 'GET' || url.origin !== location.origin) return;
	if (request.mode === 'navigate') {
		e.respondWith(
			fetch(request)
				.then((r) => {
					if (r.ok) {
						const copy = r.clone();
						e.waitUntil(caches.open(CACHE).then((c) => c.put('./', copy)));
					}
					return r;
				})
				.catch(() => caches.match('./'))
		);
		return;
	}
	e.respondWith(
		(async () => {
			const cache = await caches.open(CACHE);
			let hit = await cache.match(url.href);
			if (!hit) {
				const r = await fetch(url.href);
				if (!r.ok) return r;
				await cache.put(url.href, r.clone());
				hit = r;
			}
			return hit;
		})()
	);
});
