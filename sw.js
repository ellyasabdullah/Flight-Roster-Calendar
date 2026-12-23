const SHARE_CACHE = 'flight-calendar-shared-v1';

self.addEventListener('install', () => {
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);

    // Intercept files shared from Android's Share sheet
    if (event.request.method === 'POST' && url.pathname.endsWith('/share-target')) {
        event.respondWith((async () => {
            try {
                const formData = await event.request.formData();
                const file = formData.get('roster');
                if (file) {
                    const cache = await caches.open(SHARE_CACHE);
                    const headers = new Headers({
                        'Content-Type': file.type || 'application/octet-stream',
                        'X-File-Name': encodeURIComponent(file.name || 'shared-roster.pdf')
                    });
                    await cache.put('./pending-shared-roster', new Response(file, { headers }));
                }
            } catch (err) {
                console.error('Share target error:', err);
            }
            return Response.redirect('./?shared=1', 303);
        })());
    }
});
