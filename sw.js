// Service worker de avisos Web Push (Camino Real). Igual en todas las webs.
const API = 'https://rol-choferes.vercel.app/api';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { d = { cuerpo: e.data && e.data.text() }; }
  const titulo = d.titulo || 'Camino Real';
  e.waitUntil(self.registration.showNotification(titulo, {
    body: d.cuerpo || '',
    icon: 'icon-512.png',
    badge: 'icon-512.png',
    tag: d.tag || 'camino-real',
    renotify: true,
    vibrate: [120, 60, 120],
    data: { url: d.url || self.registration.scope },
  }));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const v of ventanas) {
      if (v.url.startsWith(self.registration.scope) && 'focus' in v) return v.focus();
    }
    return self.clients.openWindow(url);
  })());
});
// Si el navegador rota la suscripcion, se vuelve a registrar sola;
// la pagina le devuelve su identidad (chofer/cliente/equipo) al abrir.
self.addEventListener('pushsubscriptionchange', (e) => {
  e.waitUntil((async () => {
    try {
      const r = await fetch(API + '/push_clave', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const d = await r.json();
      if (!d.clave_publica) return;
      const clave = Uint8Array.from(atob(d.clave_publica.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
      const sub = e.newSubscription || await self.registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: clave });
      await fetch(API + '/push_suscribir', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ p_suscripcion: sub.toJSON(), p_app: self.registration.scope }) });
    } catch (_) {}
  })());
});
