// NoteQuick Service Worker
const CACHE_VERSION = 'v1.1.0';
const STATIC_CACHE = `notequick-static-${CACHE_VERSION}`;
const DYNAMIC_CACHE = `notequick-dynamic-${CACHE_VERSION}`;
const OFFLINE_URL = '/offline.html';

const PRECACHE_ASSETS = [
  OFFLINE_URL,
  '/manifest.json',
  '/favicon.svg',
  '/logo.png',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable.png'
];

// Routes that must NEVER be cached or intercepted by the service worker.
// Auth routes, API routes, and any route that sets/reads cookies must always
// go straight to the network so that login, logout, token-setting, and
// forgot-password flows work correctly in standalone PWA mode.
const NEVER_CACHE_PATTERNS = [
  /^\/api\//,          // All API routes (set-token, logout, etc.)
  /^\/auth(\/|$)/,     // Auth pages (login, register, forgot-password)
  /^\/_next\/data\//,   // Next.js data routes (JSON payloads for client navigation)
];

// Install: Pre-cache core shell & offline fallback
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

// Activate: Clean up ALL outdated caches & claim clients immediately
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== STATIC_CACHE && key !== DYNAMIC_CACHE) {
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

// Helper: Check if a URL should never be cached
function shouldNeverCache(url) {
  return NEVER_CACHE_PATTERNS.some((pattern) => pattern.test(url.pathname));
}

// Fetch: Strategic caching with auth-safety
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // === RULE 0: Only handle same-origin GET requests ===
  // Non-GET requests (POST login, POST set-token, etc.) must NEVER be
  // intercepted — just let them pass through to the network naturally.
  if (request.method !== 'GET') {
    return;
  }

  // Ignore non-http(s) requests (chrome-extension://, etc.)
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // === RULE 1: Auth & API routes → always network, never cache ===
  // This is the critical fix: /auth, /api/set-token, /api/logout, etc.
  // must always hit the real server so cookies are set/cleared properly
  // and the user sees the live auth UI, not a stale cached version.
  if (shouldNeverCache(url)) {
    // For navigation to auth pages, try network with offline fallback
    if (request.mode === 'navigate') {
      event.respondWith(
        fetch(request).catch(async () => {
          const offlinePage = await caches.match(OFFLINE_URL);
          return offlinePage || new Response('Offline', {
            status: 503,
            statusText: 'Offline'
          });
        })
      );
      return;
    }
    // For API calls, just pass through — no caching, no fallback
    return;
  }

  // === RULE 2: Navigation requests (HTML pages) → NetworkFirst ===
  // Cache successful page loads but always prefer the live version.
  // If offline, serve from cache or show the offline page.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Only cache clean 200 responses (not redirects, errors, etc.)
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(async () => {
          const cachedResponse = await caches.match(request);
          if (cachedResponse) {
            return cachedResponse;
          }
          const offlinePage = await caches.match(OFFLINE_URL);
          return offlinePage || new Response('Offline', {
            status: 503,
            statusText: 'Offline'
          });
        })
    );
    return;
  }

  // === RULE 3: Static assets → CacheFirst ===
  // Next.js chunks, fonts, images — these are content-hashed and safe to cache.
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.match(/\.(png|jpg|jpeg|svg|webp|woff2|woff|ttf|ico)$/)
  ) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((networkResponse) => {
          if (networkResponse && networkResponse.status === 200) {
            const clone = networkResponse.clone();
            caches.open(STATIC_CACHE).then((cache) => cache.put(request, clone));
          }
          return networkResponse;
        }).catch(() => {
          // If offline and not cached, just fail silently for assets
          return new Response('', { status: 408, statusText: 'Offline' });
        });
      })
    );
    return;
  }

  // === RULE 4: Everything else → NetworkFirst (no stale-while-revalidate) ===
  // Changed from StaleWhileRevalidate to NetworkFirst to avoid serving
  // stale data that could break interactive features.
  event.respondWith(
    fetch(request)
      .then((networkResponse) => {
        if (networkResponse && networkResponse.status === 200) {
          const clone = networkResponse.clone();
          caches.open(DYNAMIC_CACHE).then((cache) => cache.put(request, clone));
        }
        return networkResponse;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(request);
        return cachedResponse || new Response('', { status: 408, statusText: 'Offline' });
      })
  );
});

// Push notification handling
self.addEventListener('push', (event) => {
  let data = { title: 'NoteQuick', body: 'New notification', url: '/' };
  if (event.data) {
    try {
      data = event.data.json();
    } catch {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: '/icons/icon-192.png',
    badge: '/favicon.svg',
    data: {
      url: data.url || '/'
    }
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'NoteQuick', options)
  );
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const targetUrl = event.notification.data?.url || '/';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url === targetUrl && 'focus' in client) {
          return client.focus();
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
