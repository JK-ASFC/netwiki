// Test de la version web : installation, fonctionnement serveur arrêté, puis mise à jour sans tout retélécharger.
//   npm run test:web
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
const { app, BrowserWindow } = require('electron');
const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');

const dossier = path.join(__dirname, '..', '_site_test');
const profil = fs.mkdtempSync(path.join(os.tmpdir(), 'netwiki-web-'));
app.setPath('userData', profil);
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.webmanifest': 'application/manifest+json', '.woff2': 'font/woff2' };
let demandes = [];
const connexions = new Set();
const remplaces = new Map(); // fichiers modifiés pour simuler une nouvelle version
const serveur = http.createServer((q, r) => {
  let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p.endsWith('/')) p += 'index.html';
  demandes.push(p);
  const f = path.join(dossier, path.normalize(p));
  if (!f.startsWith(dossier) || !fs.existsSync(f)) return r.writeHead(404).end();
  r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(remplaces.get(p) || fs.readFileSync(f));
});
serveur.on('connection', (s) => connexions.add(s) && s.on('close', () => connexions.delete(s)));
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
const res = [];
const verifier = (nom, ok, detail = '') => res.push([nom, !!ok, detail]);

app.whenReady().then(async () => {
  let code = 2;
  const garde = setTimeout(() => { console.error('Délai global dépassé.'); app.exit(2); }, 100000);
  try {
    await new Promise((r) => serveur.listen(0, '127.0.0.1', r));
    const { port } = serveur.address();
    const url = `http://127.0.0.1:${port}/app/`;
    const win = new BrowserWindow({ show: false, width: 1200, height: 800 });
    win.webContents.setBackgroundThrottling(false);
    const js = (s) => win.webContents.executeJavaScript(s, true);
    const attendre = async (s, ms = 40000) => {
      for (const fin = Date.now() + ms; Date.now() < fin; await pause(100)) if (await js(s).catch(() => false)) return true;
      return false;
    };
    const pret = '!!(window.__netwiki && window.__netwiki.store.pages.size > 3000)';

    await win.loadURL(url);
    verifier('la version web démarre', await attendre(pret));
    verifier('hors ligne prêt (service worker actif)', await attendre('navigator.serviceWorker.controller !== null && navigator.serviceWorker.getRegistration().then((r) => !!r.active)'));
    const manifeste = await js("fetch(document.querySelector('link[rel=manifest]').href).then((r) => r.json())");
    verifier('manifeste installable', manifeste.display === 'standalone' && manifeste.icons.some((i) => i.sizes === '192x192') && manifeste.icons.some((i) => i.sizes === '512x512'));

    // Serveur arrêté : tout doit venir du cache.
    serveur.close();
    for (const s of connexions) s.destroy();
    demandes = [];
    await win.loadURL(url);
    verifier('hors ligne : le wiki complet s’ouvre', await attendre(pret));
    verifier('hors ligne : la recherche fonctionne', await js("window.__netwiki.ensureIndex().then(() => window.__netwiki.search('haproxy').length > 0)"));
    verifier('hors ligne : aucun accès au serveur', demandes.length === 0, demandes.join(' '));

    // Nouvelle version : un seul fichier change.
    const swFichier = fs.readFileSync(path.join(dossier, 'app/sw.js'), 'utf8');
    const licence = Buffer.from('MIT License\n\nCopyright (c) 2026 JK-ASFC\nnouvelle version de test\n');
    const sha = (b) => crypto.createHash('sha256').update(b).digest('hex');
    remplaces.set('/app/LICENSE.txt', licence);
    const nouveau = swFichier.replace(sha(fs.readFileSync(path.join(dossier, 'app/LICENSE.txt'))), sha(licence)).replace(/(PREFIXE \+ ')[0-9a-f]{16}/, '$1' + 'f'.repeat(16));
    remplaces.set('/app/sw.js', Buffer.from(nouveau));
    await new Promise((r) => serveur.listen(port, '127.0.0.1', r));
    demandes = [];
    await js('navigator.serviceWorker.getRegistration().then((r) => r.update()).then(() => true)');
    verifier('nouvelle version prête, en attente d’accord', await attendre('navigator.serviceWorker.getRegistration().then((r) => !!r.waiting)'));
    verifier('seul le fichier modifié est téléchargé', demandes.filter((d) => d !== '/app/sw.js').join() === '/app/LICENSE.txt', demandes.join(' '));
    verifier('l’accord est demandé', await attendre("[...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Recharger')"));
    await js("[...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Recharger').click()").catch(() => {});
    await pause(500);
    verifier('nouvelle version appliquée après accord', await attendre(`${pret} && fetch('./LICENSE.txt').then((r) => r.text()).then((t) => t.includes('nouvelle version de test'))`));

    for (const [n, ok, d] of res) console.log(`${ok ? 'ok    ' : 'ÉCHEC '} ${n}${ok || !d ? '' : ' → ' + d}`);
    const ko = res.filter((r) => !r[1]).length;
    console.log(`Version web : ${res.length - ko}/${res.length} tests réussis.`);
    code = ko ? 1 : 0;
  } catch (err) {
    for (const [n, ok, d] of res) console.log(`${ok ? 'ok    ' : 'ÉCHEC '} ${n} ${d}`);
    console.error('Échec du test web :', err);
  }
  clearTimeout(garde);
  app.exit(code);
});
app.on('quit', () => fs.rmSync(profil, { recursive: true, force: true }));
