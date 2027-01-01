// Service worker B/ro : installation PWA et notifications. Aucun cache de données.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

// Push serveur (S9) : le message porte { titre, texte }. Aucun contenu sensible dans le push.
self.addEventListener('push', (e) => {
  const donnees = e.data?.json() ?? {}
  e.waitUntil(self.registration.showNotification(donnees.titre ?? 'B/ro', {
    body: donnees.texte ?? '',
    icon: '/icones/icone-192.png',
    badge: '/icones/icone-192.png',
  }))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  e.waitUntil((async () => {
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const ouverte = fenetres.find((c) => 'focus' in c)
    return ouverte ? ouverte.focus() : self.clients.openWindow('/?notification')
  })())
})
