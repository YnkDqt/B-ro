// Service worker B/ro : installation PWA et notifications. Aucun cache de données.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()))

// Push serveur : le message porte { titre, texte, lien }. lien : la page à ouvrir (« /?groupe=…&page=… ») ; avec « cible », quelqu'un vient de te battre.
self.addEventListener('push', (e) => {
  const { titre = 'B/ro', texte = '', lien = null } = e.data?.json() ?? {}
  e.waitUntil(self.registration.showNotification(titre, {
    body: texte,
    icon: '/icones/icone-192.png',
    badge: '/icones/icone-192.png',
    data: { lien },
    actions: lien?.includes('&cible=') ? [{ action: 'revanche', title: 'Revanche' }] : [], // l'iPhone ne montre pas de bouton : toucher ouvre la page, qui le propose
  }))
})

self.addEventListener('notificationclick', (e) => {
  e.notification.close()
  const { lien } = e.notification.data ?? {}
  const adresse = lien && (e.action === 'revanche' ? `${lien}&revanche=1` : lien)
  e.waitUntil((async () => {
    const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const ouverte = fenetres.find((c) => 'focus' in c)
    if (!ouverte) return self.clients.openWindow(adresse ?? '/?notification')
    if (adresse) ouverte.postMessage({ lien: adresse })
    return ouverte.focus()
  })())
})
