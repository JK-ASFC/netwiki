// Construit la version web / mobile de NetWiki dans mobile/www (Capacitor : Android et iOS).
//   node scripts/build-web.mjs [--prod] [--out <dossier>] [--pwa]
// --pwa : version navigateur seulement (manifeste d'installation et service worker hors ligne), inutile dans Capacitor.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import * as esbuild from 'esbuild';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { catalogueApp } from './catalogue-app.mjs';

const { contentVersion } = createRequire(import.meta.url)('./content-version.js');

const prod = process.argv.includes('--prod');
const pwa = process.argv.includes('--pwa');
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
// Dossier de sortie : mobile/www par défaut (Capacitor), ou « --out <dossier> » pour la version
// publiée sur GitHub Pages (ex. _site/app). Le contenu produit est identique : application entièrement
// relative, utilisable sous n'importe quel sous-chemin.
const outArg = (() => {
  const i = process.argv.indexOf('--out');
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : null;
})();
const www = outArg ? path.resolve(root, outArg) : path.join(root, 'mobile', 'www');
const dist = path.join(www, 'dist');
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));

fs.rmSync(www, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

await esbuild.build({
  absWorkingDir: root,
  entryPoints: { app: 'src/js/app.js', 'regex-worker': 'src/js/outils/regex-worker.js', styles: 'src/css/main.css', platform: 'src/platform/web.js' },
  bundle: true,
  outdir: dist,
  format: 'iife',
  target: ['chrome110', 'safari16'],
  minify: prod,
  sourcemap: !prod,
  legalComments: 'none',
  plugins: [catalogueApp],
  loader: { '.woff2': 'file', '.woff': 'file' },
  logLevel: 'info',
});
const platformJs = path.join(dist, 'platform.js');
fs.writeFileSync(platformJs, fs.readFileSync(platformJs, 'utf8').replace('__NETWIKI_VERSION__', version));
fs.copyFileSync(path.join(root, 'node_modules/mermaid/dist/mermaid.min.js'), path.join(dist, 'mermaid.min.js'));

// Page d'entrée : mêmes éléments que la version de bureau, CSP adaptée (pas de wikifile:, API GitHub autorisée).
let html = fs.readFileSync(path.join(root, 'src', 'index.html'), 'utf8');
html = html
  .replace(/content="default-src[^"]*"/, `content="default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; connect-src 'self' https://api.github.com https://raw.githubusercontent.com; object-src 'none'; base-uri 'none'; form-action 'none'; frame-src 'none'"`)
  .replace('width=device-width, initial-scale=1', 'width=device-width, initial-scale=1, viewport-fit=cover')
  // Icône d'onglet / d'installation et couleur de thème (version navigateur).
  .replace('<link rel="stylesheet" href="../dist/styles.css" />', '<link rel="icon" href="./icon.png" />\n    <link rel="apple-touch-icon" href="./icon.png" />\n    <meta name="theme-color" content="#0b0d14" />\n    <link rel="stylesheet" href="../dist/styles.css" />')
  .replaceAll('../dist/', './dist/')
  .replace('<script defer src="./dist/app.js"></script>', '<script defer src="./dist/platform.js"></script>\n    <script defer src="./dist/app.js"></script>');
if (pwa) html = html.replace('<meta name="theme-color"', '<link rel="manifest" href="./manifest.webmanifest" />\n    <meta name="theme-color"');
fs.writeFileSync(path.join(www, 'index.html'), html);

// Contenu livré : articles Markdown et métadonnées de dossiers (content.json), images des articles (www/content/).
const IMAGE_EXT = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.avif']);
const files = {};
const imageSums = {};
let images = 0;
fs.rmSync(path.join(www, 'content'), { recursive: true, force: true });
const walk = (dir, rel = '') => {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) walk(path.join(dir, e.name), r);
    else if (e.name.endsWith('.md') || e.name === '_folder.json') files[r] = fs.readFileSync(path.join(dir, e.name), 'utf8');
    else if (r.split('/').includes('_assets') && IMAGE_EXT.has(path.extname(e.name).toLowerCase())) {
      fs.mkdirSync(path.join(www, 'content', path.dirname(r)), { recursive: true });
      fs.copyFileSync(path.join(dir, e.name), path.join(www, 'content', r));
      imageSums[r] = crypto.createHash('sha1').update(fs.readFileSync(path.join(dir, e.name))).digest('hex');
      images++;
    }
  }
};
walk(path.join(root, 'content'));
// contentVersion : même numérotation que les paquets hebdomadaires (date du dernier commit), pour ne jamais
// appliquer sur l'appareil un contenu plus ancien que celui livré avec l'application.
const cv = contentVersion(root);
// Version navigateur : date du contenu et non de la construction, pour qu'une page inchangée ne soit pas téléchargée à nouveau.
const dateContenu = /^(\d{4})\.(\d{1,2})\.(\d{1,2})/.exec(cv);
const built = pwa && dateContenu ? Date.UTC(+dateContenu[1], dateContenu[2] - 1, +dateContenu[3]) : Date.now();
// content.json : pages d'accueil, titres des dossiers et liste des catégories ; articles/<catégorie>.json : ses articles.
// L'utilisateur peut ainsi ne garder sur son téléphone que les catégories voulues.
const socle = {};
const parCategorie = {};
for (const [r, texte] of Object.entries(files)) {
  if (!r.includes('/') || r.endsWith('/_folder.json')) socle[r] = texte;
  else (parCategorie[r.slice(0, r.indexOf('/'))] ||= {})[r] = texte;
}
fs.mkdirSync(path.join(www, 'articles'), { recursive: true });
const categories = Object.entries(parCategorie).map(([id, articles]) => {
  const donnees = JSON.stringify({ files: articles });
  fs.writeFileSync(path.join(www, 'articles', `${id}.json`), donnees);
  const poidsImages = Object.keys(imageSums).filter((r) => r.startsWith(`${id}/`)).reduce((n, r) => n + fs.statSync(path.join(www, 'content', r)).size, 0);
  return { id, articles: Object.keys(articles).length, taille: Buffer.byteLength(donnees) + poidsImages };
});
fs.writeFileSync(path.join(www, 'content.json'), JSON.stringify({ version, contentVersion: cv, built, files: socle, images: imageSums, categories }));
fs.copyFileSync(path.join(root, 'LICENSE'), path.join(www, 'LICENSE.txt'));
fs.copyFileSync(path.join(root, 'build', 'icon.png'), path.join(www, 'icon.png'));

if (pwa) {
  for (const f of fs.readdirSync(path.join(root, 'build', 'pwa'))) fs.copyFileSync(path.join(root, 'build', 'pwa', f), path.join(www, f));
  fs.writeFileSync(path.join(www, 'manifest.webmanifest'), JSON.stringify({
    name: 'NetWiki', short_name: 'NetWiki', description: "Le wiki de l'architecte réseau : installation, configuration et commandes des services d'infrastructure.",
    lang: 'fr', dir: 'ltr', id: './', start_url: './', scope: './', display: 'standalone', background_color: '#0b0d14', theme_color: '#0b0d14',
    categories: ['education', 'productivity', 'utilities'],
    icons: [
      { src: './icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: './icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: './icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  }, null, 2));
  // Empreinte de chaque fichier : le service worker ne télécharge que ce qui a changé et refuse une version incomplète.
  const sommes = {};
  const parcourir = (dir, rel = '') => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) parcourir(path.join(dir, e.name), r);
      else if (!r.endsWith('.map') && r !== 'sw.js') sommes[r] = crypto.createHash('sha256').update(fs.readFileSync(path.join(dir, e.name))).digest('hex');
    }
  };
  parcourir(www);
  const id = crypto.createHash('sha256').update(JSON.stringify(sommes)).digest('hex').slice(0, 16);
  const sw = fs.readFileSync(path.join(root, 'src/platform/sw.js'), 'utf8').replace("'__FICHIERS__'", () => JSON.stringify(sommes)).replace('__VERSION__', id);
  fs.writeFileSync(path.join(www, 'sw.js'), sw);
}
console.log(`${path.relative(root, www) || '.'} prêt : ${Object.keys(files).length} fichiers de contenu, ${images} image(s), version ${version}, contenu ${cv}.`);
