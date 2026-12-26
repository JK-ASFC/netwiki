// NetWiki — service worker de la version web : wiki complet utilisable hors ligne et application installable.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
// FICHIERS est rempli par scripts/build-web.mjs (--pwa) : { chemin: sha256 }. Une version n'est installée que si tous ses
// fichiers sont complets et conformes, sauf ceux des catégories que l'utilisateur n'a pas gardées ; l'ancienne reste utilisée jusqu'à l'accord de l'utilisateur (message « activer »).
const FICHIERS = '__FICHIERS__';
const PREFIXE = 'netwiki-app-';
const CACHE = PREFIXE + '__VERSION__';
const cle = (chemin) => new URL(chemin, self.registration.scope).href;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Catégorie d'un fichier d'articles ou d'une image d'article ; '' pour l'application elle-même. */
const categorieDe = (chemin) => (/^articles\/([^/]+)\.json$/.exec(chemin) || /^content\/([^/]+)\//.exec(chemin))?.[1] || '';

/** Catégories retirées par l'utilisateur : écrites par la page dans IndexedDB (src/platform/web.js). Aucune en cas d'erreur. */
const lireExclues = () =>
  new Promise((resolve) => {
    const r = indexedDB.open('netwiki', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onerror = () => resolve(new Set());
    r.onsuccess = () => {
      const db = r.result;
      const q = db.transaction('kv').objectStore('kv').get('exclues');
      q.onsuccess = () => resolve(new Set(Array.isArray(q.result) ? q.result : []));
      q.onerror = () => resolve(new Set());
      q.transaction.oncomplete = () => db.close();
    };
  });

/** Télécharge ce qui manque, puis retire les fichiers des catégories non gardées. */
async function installer() {
  const exclues = await lireExclues();
  const cache = await caches.open(CACHE);
  const anciens = [];
  for (const n of await caches.keys()) if (n.startsWith(PREFIXE) && n !== CACHE) anciens.push(await caches.open(n));
  const conforme = async (rep, sha) => hex(await crypto.subtle.digest('SHA-256', await rep.arrayBuffer())) === sha;
  const file = Object.entries(FICHIERS).filter(([chemin]) => !exclues.has(categorieDe(chemin)));
  const ouvrier = async () => {
    for (let e; (e = file.shift()); ) {
      const [chemin, sha] = e;
      if (await cache.match(cle(chemin))) continue; // reprise après une installation interrompue
      let rep = null;
      for (const a of anciens) {
        const r = await a.match(cle(chemin));
        if (r && (await conforme(r.clone(), sha))) { rep = r; break; } // fichier inchangé : pas de nouveau téléchargement
      }
      if (!rep) {
        rep = await fetch(cle(chemin), { cache: 'no-cache' });
        if (!rep.ok || !(await conforme(rep.clone(), sha))) throw new Error('Fichier incomplet : ' + chemin);
      }
      await cache.put(cle(chemin), rep);
    }
  };
  await Promise.all(Array.from({ length: 6 }, ouvrier));
  for (const chemin of Object.keys(FICHIERS)) if (exclues.has(categorieDe(chemin))) await cache.delete(cle(chemin));
}

self.addEventListener('install', (e) => e.waitUntil(installer()));

self.addEventListener('activate', (e) =>
  e.waitUntil((async () => {
    for (const n of await caches.keys()) if (n.startsWith(PREFIXE) && n !== CACHE) await caches.delete(n);
    // Choix modifié pendant l'installation : les catégories retirées ne restent pas dans le cache.
    const exclues = await lireExclues();
    const cache = await caches.open(CACHE);
    for (const chemin of Object.keys(FICHIERS)) if (exclues.has(categorieDe(chemin))) await cache.delete(cle(chemin));
    await self.clients.claim();
  })())
);

self.addEventListener('message', (e) => {
  if (e.data === 'activer') self.skipWaiting();
  if (e.data === 'categories') {
    e.waitUntil(installer().then(() => e.ports[0]?.postMessage({ ok: true }), () => e.ports[0]?.postMessage({ ok: false })));
  }
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return; // GitHub et le reste du site : réseau
  url.search = '';
  url.hash = '';
  const chemin = decodeURI(url.href.slice(self.registration.scope.length));
  const cible = e.request.mode === 'navigate' && chemin === '' ? 'index.html' : chemin;
  if (!Object.hasOwn(FICHIERS, cible)) return;
  e.respondWith((async () => (await (await caches.open(CACHE)).match(cle(cible))) || fetch(e.request))());
});
