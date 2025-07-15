// Service Worker for PWA functionality
const CACHE_NAME = 'nsea-warranty-v1.0.0';
const OFFLINE_PAGE = '/offline.html';

// Files to cache for offline functionality
const CACHE_FILES = [
  '/',
  '/offline.html',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/static/js/bundle.js',
  '/static/css/main.css',
];

// Install event - cache essential files
self.addEventListener('install', (event) => {
  console.log('Service Worker installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Caching essential files');
        return cache.addAll(CACHE_FILES);
      })
      .then(() => {
        console.log('Service Worker installed successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('Service Worker installation failed:', error);
      })
  );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
  console.log('Service Worker activating...');
  
  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log('Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('Service Worker activated successfully');
        return self.clients.claim();
      })
  );
});

// Fetch event - serve from cache, fallback to network
self.addEventListener('fetch', (event) => {
  // Skip non-GET requests
  if (event.request.method !== 'GET') {
    return;
  }

  // Skip API requests for caching
  if (event.request.url.includes('/api/')) {
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then((cachedResponse) => {
        // Return cached version if available
        if (cachedResponse) {
          return cachedResponse;
        }

        // Otherwise, fetch from network
        return fetch(event.request)
          .then((response) => {
            // Don't cache non-successful responses
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clone the response for caching
            const responseToCache = response.clone();

            caches.open(CACHE_NAME)
              .then((cache) => {
                cache.put(event.request, responseToCache);
              });

            return response;
          })
          .catch(() => {
            // If network fails, show offline page for navigation requests
            if (event.request.mode === 'navigate') {
              return caches.match(OFFLINE_PAGE);
            }
          });
      })
  );
});

// Push notification event
self.addEventListener('push', (event) => {
  console.log('Push notification received');

  let notificationData = {
    title: 'NSEA Warranty System',
    body: 'New notification received',
    icon: '/icons/icon-192x192.png',
    badge: '/icons/badge-72x72.png',
    tag: 'default',
    data: {},
    actions: []
  };

  if (event.data) {
    try {
      const payload = event.data.json();
      notificationData = { ...notificationData, ...payload };
    } catch (error) {
      console.error('Failed to parse push notification data:', error);
    }
  }

  const options = {
    body: notificationData.body,
    icon: notificationData.icon,
    badge: notificationData.badge,
    tag: notificationData.tag,
    data: notificationData.data,
    actions: notificationData.actions,
    vibrate: [200, 100, 200],
    requireInteraction: true,
    timestamp: Date.now(),
  };

  event.waitUntil(
    self.registration.showNotification(notificationData.title, options)
  );
});

// Notification click event
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event.notification.tag);
  
  event.notification.close();

  const action = event.action;
  const data = event.notification.data;

  let url = '/';
  
  // Handle different actions
  switch (action) {
    case 'view':
      if (data.deviceId) {
        url = `/devices/${data.deviceId}`;
      } else if (data.ticketId) {
        url = `/tickets/${data.ticketId}`;
      }
      break;
    case 'schedule':
      url = `/schedule`;
      break;
    case 'extend':
      url = `/warranty/extend`;
      break;
    case 'snooze':
      // Handle snooze action
      return;
    case 'dismiss':
      // Just close the notification
      return;
    default:
      // Default action - go to relevant page
      if (data.deviceId) {
        url = `/devices/${data.deviceId}`;
      } else if (data.ticketId) {
        url = `/tickets/${data.ticketId}`;
      }
  }

  event.waitUntil(
    self.clients.matchAll({ type: 'window' })
      .then((clients) => {
        // Check if there's already a window open
        for (const client of clients) {
          if (client.url === url && 'focus' in client) {
            return client.focus();
          }
        }

        // Open new window if none exists
        if (self.clients.openWindow) {
          return self.clients.openWindow(url);
        }
      })
  );
});

// Background sync event
self.addEventListener('sync', (event) => {
  console.log('Background sync triggered:', event.tag);
  
  switch (event.tag) {
    case 'sync-data':
      event.waitUntil(syncData());
      break;
    case 'sync-notifications':
      event.waitUntil(syncNotifications());
      break;
    default:
      console.log('Unknown sync tag:', event.tag);
  }
});

// Sync data when back online
async function syncData() {
  try {
    console.log('Syncing data...');
    
    // Get pending data from IndexedDB
    const pendingData = await getPendingData();
    
    if (pendingData.length > 0) {
      // Send pending data to server
      for (const data of pendingData) {
        await fetch('/api/sync', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(data),
        });
      }
      
      // Clear pending data after successful sync
      await clearPendingData();
      console.log('Data synced successfully');
    }
  } catch (error) {
    console.error('Data sync failed:', error);
  }
}

// Sync notifications
async function syncNotifications() {
  try {
    console.log('Syncing notifications...');
    
    const response = await fetch('/api/notifications/sync');
    const notifications = await response.json();
    
    // Show any new notifications
    for (const notification of notifications) {
      await self.registration.showNotification(notification.title, {
        body: notification.body,
        icon: notification.icon,
        data: notification.data,
      });
    }
    
    console.log('Notifications synced successfully');
  } catch (error) {
    console.error('Notification sync failed:', error);
  }
}

// IndexedDB helpers for offline storage
async function getPendingData() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('nsea-offline-db', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction(['pending'], 'readonly');
      const store = transaction.objectStore('pending');
      const getRequest = store.getAll();
      
      getRequest.onerror = () => reject(getRequest.error);
      getRequest.onsuccess = () => resolve(getRequest.result);
    };
    
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains('pending')) {
        db.createObjectStore('pending', { keyPath: 'id', autoIncrement: true });
      }
    };
  });
}

async function clearPendingData() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('nsea-offline-db', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      const transaction = db.transaction(['pending'], 'readwrite');
      const store = transaction.objectStore('pending');
      const clearRequest = store.clear();
      
      clearRequest.onerror = () => reject(clearRequest.error);
      clearRequest.onsuccess = () => resolve();
    };
  });
}

// Handle message from main thread
self.addEventListener('message', (event) => {
  console.log('Service Worker received message:', event.data);
  
  switch (event.data.type) {
    case 'CACHE_UPDATE':
      // Update cache with new data
      event.waitUntil(updateCache(event.data.data));
      break;
    case 'CLEAR_CACHE':
      // Clear all caches
      event.waitUntil(clearAllCaches());
      break;
    case 'SYNC_REQUEST':
      // Request background sync
      event.waitUntil(self.registration.sync.register(event.data.tag));
      break;
    default:
      console.log('Unknown message type:', event.data.type);
  }
});

async function updateCache(data) {
  const cache = await caches.open(CACHE_NAME);
  await cache.put(data.url, new Response(JSON.stringify(data.response)));
  console.log('Cache updated:', data.url);
}

async function clearAllCaches() {
  const cacheNames = await caches.keys();
  await Promise.all(cacheNames.map(name => caches.delete(name)));
  console.log('All caches cleared');
}