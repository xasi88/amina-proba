// Калькулятор рассрочки: работа без сети.
// Сначала сеть (человек видит новую версию), нет сети: сохранённая копия.
// Хранилище копий общее у всех приложений адреса xasi88.github.io: трогаем только своё.
// Приложение: имя с «amina-», у пробы (amina-proba) с «amina-kalk-». Друг друга они не стирают.
const KOREN = new URL(self.registration.scope).pathname;
const PROBA = KOREN.startsWith('/amina-proba/');
const IMYA = (PROBA ? 'amina-kalk-' : 'amina-') + '0.23.0';
const moyo = (k) => (PROBA ? k.startsWith('amina-kalk-') : k.startsWith('amina-') && !k.startsWith('amina-kalk-'));
const svoy = (u) => u.origin === location.origin && u.pathname.startsWith(KOREN);

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys()
    .then((ks) => Promise.all(ks.filter((k) => moyo(k) && k !== IMYA).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Сохранить ответ. Прежние номера версии (?v=) того же файла убрать.
async function sohranit(key, resp) {
  const c = await caches.open(IMYA);
  const u = new URL(key.url || key, location.origin);
  for (const k of await c.keys()) {
    const x = new URL(k.url);
    if (x.pathname === u.pathname && x.search !== u.search) await c.delete(k);
  }
  await c.put(key, resp);
}

// Страница прислала список своих файлов: сохранить их при первом же открытии.
self.addEventListener('message', (e) => {
  if (!Array.isArray(e.data)) return;
  e.waitUntil(Promise.all(e.data.map(async (x) => {
    const u = new URL(x, location.origin);
    if (!svoy(u)) return;
    const key = u.pathname === KOREN || u.pathname.endsWith('.html') ? KOREN : u.href;
    const r = await fetch(u.href).catch(() => null);
    if (r?.ok) await sohranit(key, r);
  })));
});

self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || !svoy(u)) return;
  // Страницы по ссылке (k/ клиенту, s/ инвестору) не трогаем: иначе они лягут в память вместо приложения
  if (r.mode === 'navigate' && /^[ks](\/|$)/.test(u.pathname.slice(KOREN.length))) return;
  const key = r.mode === 'navigate' ? new Request(KOREN) : r;
  e.respondWith(fetch(r).then((resp) => {
    if (resp.ok && resp.type === 'basic') e.waitUntil(sohranit(key, resp.clone()).catch(() => {}));
    return resp;
  }).catch(() => caches.open(IMYA).then((c) => c.match(key)).then((x) => x || Response.error())));
});
