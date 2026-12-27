// Chỉ dùng để hiện thông báo và mở lại sổ khi bấm vào.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil((async () => {
    const [tab] = await self.clients.matchAll({ type: 'window' });
    return tab ? tab.focus() : self.clients.openWindow('./');
  })());
});
