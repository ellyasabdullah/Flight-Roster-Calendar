const SHARE_CACHE_NAME = 'flight-roster-share-cache-v1';

self.addEventListener('install', () => {
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  if (event.request.method === 'POST' && url.pathname.endsWith('/share-target')) {
    event.respondWith((async () => {
      try {
        const formData = await event.request.formData();
        let file = formData.get('roster_file');
        if (!file) {
          for (const val of formData.values()) {
            if (val && typeof val === 'object' && 'arrayBuffer' in val) {
              file = val;
              break;
            }
          }
        }

        if (file) {
          const cache = await caches.open(SHARE_CACHE_NAME);
          const cacheKey = new URL('shared-roster-file', self.registration.scope).href;
          const safeName = encodeURIComponent(file.name || 'shared-roster.pdf');
          await cache.put(
            cacheKey,
            new Response(file, {
              headers: {
                'Content-Type': file.type || 'application/pdf',
                'X-File-Name': safeName
              }
            })
          );

          const clientsList = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
          for (const client of clientsList) {
            client.postMessage({ type: 'SHARED_ROSTER_READY' });
          }
        }
      } catch (err) {
        console.error('Share target error:', err);
      }

      const redirectUrl = new URL('./?shared=1', self.registration.scope).href;
      return Response.redirect(redirectUrl, 303);
    })());
  }
});
