// NetWiki — point d'entrée du renderer : navigation, actions sur le contenu, raccourcis clavier.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { hasIcon, icon } from './icons.js';
import { $, closeContextMenu, confirmDialog, contextMenu, debounce, esc, modal, promptDialog, toast } from './ui.js';
import { buildStore, getNode, store } from './store.js';
import { buildSearchIndex, ensureIndex, invalidateIndex, search, snippet } from './search.js';
import { actions, api, state } from './state.js';
import { initSidebar, renderSidebar, revealInSidebar } from './sidebar.js';
import { renderHome } from './views/home.js';
import { renderFolder } from './views/folder.js';
import { renderPage, scrollToAnchor } from './views/page.js';
import { brancherExplication, expliquerHtml, invaliderReferences, outil, renderOutil, renderOutils } from './views/outils.js';
import { invaliderSavoir } from './views/savoir.js';
import { invaliderLiens } from './views/liens.js';
import { invaliderVersions } from './views/versions.js';
import { CLES_PAR_CHEMIN } from './views/article-perso.js';
import { afficherCote, articleDemande, fermerIntervention, initCote, peutCote } from './views/terrain.js';
import { initSigles } from './views/glossaire.js';
import { renderEditor } from './views/editor.js';
import { isPaletteOpen, openPalette } from './views/palette.js';
import { openSettings } from './views/settings.js';
import { TEMPLATES, folderPropsDialog, moveDialog, newFolderDialog, newPageDialog } from './dialogs.js';
import { stringifyFrontmatter } from './frontmatter.js';
import { renderMarkdown, renderMermaid } from './markdown.js';
import hljs from './hl.js';
import './views/article-outils.js';
import { initUpdates } from './updates.js';
import { openAbout } from './legal.js';

const view = $('#view');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ================================================================ paramètres & apparence

const persist = debounce(() => api.setSettings(state.settings), 300);
actions.saveSettings = (patch) => {
  Object.assign(state.settings, patch);
  persist();
};

const media = matchMedia('(prefers-color-scheme: dark)');
const effectiveTheme = () => (state.settings.theme === 'system' ? (media.matches ? 'dark' : 'light') : state.settings.theme);

actions.applyAppearance = (rerender = false) => {
  const root = document.documentElement;
  const theme = effectiveTheme();
  root.dataset.theme = theme;
  root.style.setProperty('--accent', state.settings.accent || '#6366f1');
  root.style.setProperty('--fs', (state.settings.fontSize || 16) + 'px');
  root.style.setProperty('--sidebar-w', (state.settings.sidebarWidth || 300) + 'px');
  root.classList.toggle('no-fx', state.settings.effects === false);
  api.setTitleBar({ color: '#00000000', symbolColor: theme === 'light' ? '#3b4152' : '#c9cdd8' });
  $('#btn-theme').innerHTML = icon(theme === 'light' ? 'moon' : 'sun', 18);
  if (rerender && state.view.type !== 'edit') actions.rerender();
};
media.addEventListener('change', () => state.settings.theme === 'system' && actions.applyAppearance(true));

actions.toggleTheme = () => {
  actions.saveSettings({ theme: effectiveTheme() === 'dark' ? 'light' : 'dark' });
  actions.applyAppearance(true);
};

actions.toggleSidebar = () => {
  const hidden = !document.body.classList.contains('sidebar-hidden');
  document.body.classList.toggle('sidebar-hidden', hidden);
  actions.saveSettings({ sidebarHidden: hidden });
};

actions.openSettings = (section) => openSettings(typeof section === 'string' ? section : undefined);
actions.openDataDir = () => api.openDataDir();

// ================================================================ chargement des données

// Construit l'index de recherche hors du chemin critique : la page d'accueil et la barre latérale
// n'en ont pas besoin. Programmé pendant un temps mort après le premier affichage ; la recherche
// le force à la demande si on l'ouvre avant (voir search.js).
function scheduleIndex() {
  const build = () => ensureIndex();
  if (typeof requestIdleCallback === 'function') requestIdleCallback(build, { timeout: 2000 });
  else setTimeout(build, 200);
}

actions.reload = async (rerender = false) => {
  const tree = await api.load();
  buildStore(tree);
  invaliderReferences();
  invaliderSavoir();
  invaliderLiens();
  invaliderVersions();
  invalidateIndex(); // l'index sera reconstruit en tâche de fond à partir du nouveau contenu
  renderSidebar();
  if (rerender) actions.rerender();
  if (state.cote) afficherCote();
  scheduleIndex();
};

// ================================================================ navigation

function updateNavButtons() {
  $('#btn-back').disabled = state.hIndex <= 0;
  $('#btn-forward').disabled = state.hIndex >= state.history.length - 1;
}

function addRecent(path) {
  const recent = [path, ...(state.settings.recent || []).filter((p) => p !== path)].slice(0, 15);
  actions.saveSettings({ recent });
}

// Remise en haut immédiate : le défilement « smooth » du conteneur annulerait sinon un simple scrollTop = 0
// pendant le remplacement du contenu (la nouvelle page s'afficherait à l'ancienne position).
function scrollViewToTop() {
  view.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

function renderView({ anchor, terms, repere, surlignage, quiet = false } = {}) {
  const v = state.view;
  if (!quiet) {
    view.classList.remove('view-enter');
    void view.offsetWidth;
    view.classList.add('view-enter');
    scrollViewToTop();
  }
  let node = null;
  if (v.type === 'folder') {
    node = store.folders.get(v.path);
    if (!node) return actions.navigate({ type: 'home' }, { replace: true, force: true });
    renderFolder(view, node);
    document.title = `${node.title} — NetWiki`;
  } else if (v.type === 'page') {
    node = store.pages.get(v.path);
    if (!node) {
      toast(api.categories?.retirees() ? 'Article absent : supprimé, ou dans une catégorie retirée de cet appareil' : 'Cet article n’existe plus', 'error');
      return actions.navigate({ type: 'home' }, { replace: true, force: true });
    }
    renderPage(view, node, { anchor, terms, repere, surlignage });
    addRecent(node.path);
    document.title = `${node.title} — NetWiki`;
  } else if (v.type === 'edit') {
    node = v.draft ? null : store.pages.get(v.path);
    renderEditor(view, v.draft || node);
    document.title = `Édition — NetWiki`;
  } else if (v.type === 'outils' && (!v.id || outil(v.id))) {
    if (v.id) renderOutil(view, outil(v.id));
    else renderOutils(view);
    document.title = `${v.id ? outil(v.id).titre : 'Outils'} — NetWiki`;
  } else {
    renderHome(view);
    document.title = 'NetWiki';
  }
  revealInSidebar(node);
  // Version en ligne : l'adresse suit l'article affiché, pour le partager ou le retrouver dans l'historique.
  if (state.info.hostedWeb) history.replaceState(null, '', v.type === 'page' ? `#/${v.path.replace(/\.md$/, '').split('/').map(encodeURIComponent).join('/')}` : location.pathname + location.search);
  // Sans ancre ni termes à surligner, chaque navigation repart du haut de la page,
  // y compris après le calcul de mise en page (images, diagrammes, sommaire).
  if (!quiet && !anchor && !repere && !surlignage && !terms?.length) {
    scrollViewToTop();
    requestAnimationFrame(scrollViewToTop);
  }
}

actions.rerender = () => {
  const top = view.scrollTop;
  renderView({ quiet: true });
  view.scrollTop = top;
};

actions.navigate = async (target, opts = {}) => {
  if (!opts.force && state.view.type === 'edit' && state.editor?.dirty) {
    const ok = await confirmDialog('Modifications non enregistrées', 'Quitter l’éditeur et perdre les modifications en cours ?', {
      danger: true,
      ok: 'Quitter sans enregistrer',
    });
    if (!ok) return false;
  }
  if (state.view.type === 'edit' && target.type !== 'edit') state.editor = null;
  if (!opts.fromHistory) {
    const replace = opts.replace || (state.view.type === 'edit' && target.type !== 'edit');
    if (replace && state.hIndex >= 0) state.history[state.hIndex] = target;
    else {
      state.history = state.history.slice(0, state.hIndex + 1);
      state.history.push(target);
      state.hIndex = state.history.length - 1;
    }
  }
  state.view = target;
  renderView(opts);
  updateNavButtons();
  return true;
};

async function go(delta) {
  const i = state.hIndex + delta;
  if (i < 0 || i >= state.history.length) return;
  const prev = state.hIndex;
  state.hIndex = i;
  const ok = await actions.navigate(state.history[i], { fromHistory: true });
  if (!ok) state.hIndex = prev;
  updateNavButtons();
}

actions.back = (fallback) => {
  if (state.hIndex > 0) return go(-1);
  return actions.navigate(fallback || { type: 'home' }, { replace: true });
};

// ================================================================ actions sur le contenu

function currentFolderPath() {
  const v = state.view;
  if (v.type === 'folder') return v.path;
  if (v.type === 'page') return store.pages.get(v.path)?.parent?.path || '';
  return '';
}

function remapPaths(from, to) {
  const map = (p) => (p === from ? to : p.startsWith(from + '/') ? to + p.slice(from.length) : p);
  const drop = (p) => to !== null || (p !== from && !p.startsWith(from + '/'));
  const s = state.settings;
  actions.saveSettings({
    favorites: (s.favorites || []).filter(drop).map(map),
    recent: (s.recent || []).filter(drop).map(map),
    expanded: (s.expanded || []).filter(drop).map(map),
    ...Object.fromEntries(CLES_PAR_CHEMIN.filter((k) => s[k]).map((k) => [k, Object.fromEntries(Object.entries(s[k]).filter(([p]) => drop(p)).map(([p, x]) => [map(p), x]))])),
  });
  state.history = state.history.map((h) => (h.path && to !== null ? { ...h, path: map(h.path) } : h));
}

actions.openPalette = openPalette;

actions.newPage = async (folderPath) => {
  const res = await newPageDialog(folderPath ?? currentFolderPath());
  if (!res) return;
  const draft = { isNew: true, folder: res.folder, title: res.title, fm: { title: res.title }, body: TEMPLATES[res.template].body, tags: [] };
  actions.navigate({ type: 'edit', path: null, draft });
};

actions.newFolder = async (parentPath) => {
  const res = await newFolderDialog(parentPath ?? currentFolderPath());
  if (!res) return;
  const path = await api.createFolder(res.parent ?? '', res.meta);
  await actions.reload();
  toast(`Dossier « ${res.meta.title} » créé`);
  actions.navigate({ type: 'folder', path });
};

actions.folderProps = async (folder) => {
  const res = await folderPropsDialog(folder);
  if (!res) return;
  await api.setFolderMeta(folder.path, res.meta);
  await actions.reload(true);
  toast('Dossier mis à jour');
};

actions.renamePage = async (page) => {
  const title = await promptDialog('Renommer l’article', { label: 'Nouveau titre', value: page.title, ok: 'Renommer' });
  if (!title || title === page.title) return;
  await api.write(page.path, stringifyFrontmatter({ ...page.fm, title }, page.body));
  await actions.reload(true);
  toast('Article renommé');
};

actions.move = async (path, targetFolder) => {
  try {
    const newPath = await api.move(path, targetFolder);
    remapPaths(path, newPath);
    if (state.view.path && (state.view.path === path || state.view.path.startsWith(path + '/'))) {
      state.view = { ...state.view, path: newPath + state.view.path.slice(path.length) };
    }
    await actions.reload(true);
    toast('Élément déplacé');
  } catch (err) {
    toast(err.message, 'error', 5000);
  }
};

actions.moveNode = async (node) => {
  const target = await moveDialog(node);
  if (target === null || target === undefined) return;
  if (target === (node.parent?.path ?? '')) return;
  actions.move(node.path, target);
};

actions.deleteNode = async (node) => {
  const isFolder = node.type === 'folder';
  const ok = await confirmDialog(
    isFolder ? 'Supprimer le dossier' : 'Supprimer l’article',
    `« <b>${esc(node.title)}</b> »${isFolder ? ' et tout son contenu' : ''} sera déplacé dans la corbeille du système.`,
    { danger: true, ok: 'Supprimer' }
  );
  if (!ok) return;
  await api.remove(node.path);
  remapPaths(node.path, null);
  const inside = state.view.path && (state.view.path === node.path || state.view.path.startsWith(node.path + '/'));
  await actions.reload();
  toast(isFolder ? 'Dossier supprimé' : 'Article supprimé');
  if (inside) actions.navigate(node.parent?.path ? { type: 'folder', path: node.parent.path } : { type: 'home' }, { replace: true, force: true });
  else actions.rerender();
};

actions.duplicate = async (page) => {
  const path = await api.duplicate(page.path);
  await actions.reload();
  toast('Article dupliqué');
  actions.navigate({ type: 'page', path });
};

/** Fenêtre d'explication ouverte depuis un bloc de code. */
actions.expliquerCode = (code, lang) =>
  modal({
    title: 'Explication',
    width: 760,
    body: expliquerHtml(code, lang),
    onMount: (b, finish) => {
      brancherExplication(b);
      b.addEventListener('click', (e) => {
        const l = e.target.closest('[data-page]');
        if (l) finish(true).then(() => actions.navigate({ type: 'page', path: l.dataset.page }));
      });
    },
  });

actions.toggleFav = (path) => {
  const favs = new Set(state.settings.favorites || []);
  const added = !favs.has(path);
  if (added) favs.add(path);
  else favs.delete(path);
  actions.saveSettings({ favorites: [...favs] });
  toast(added ? 'Ajouté aux favoris' : 'Retiré des favoris', 'info', 1800);
  renderSidebar();
  if (state.view.type === 'page') actions.rerender();
};

/**
 * Export PDF de l'article affiché (thème clair le temps de la génération).
 * Sur mobile, `action` : « save » (Téléchargements), « share » (applications d'Android) ou « print » ; sans action,
 * une fenêtre propose le choix.
 */
actions.exportPdf = async (page, action) => {
  if (state.info.mobile && !action) return actions.sharePage(page);
  const root = document.documentElement;
  const theme = root.dataset.theme;
  root.dataset.theme = 'light';
  actions.rerender();
  await sleep(700);
  let r;
  try {
    r = await api.exportPdf(page.title, { action });
  } catch (err) {
    toast(err.message || String(err), 'error', 6000);
    return;
  } finally {
    root.dataset.theme = theme;
    actions.rerender();
  }
  if (!state.info.mobile) {
    if (r) toast('PDF exporté');
  } else if (r?.location) {
    const open = await modal({
      title: 'PDF enregistré',
      width: 460,
      body: `<p>${icon('file-check', 16)} <b>${esc(r.location)}</b></p><p class="hint">Retrouvez-le dans l'application « Fichiers », dossier Téléchargements.</p>`,
      actions: [
        { label: 'Fermer', kind: 'ghost', value: null },
        { label: 'Ouvrir', kind: 'primary', icon: 'external-link', value: true },
      ],
    });
    if (open) api.openFile(r.uri).catch((err) => toast(err.message || String(err), 'error', 5000));
  }
};

/** Mobile : partage ou export de l'article (PDF, texte Markdown, impression). */
actions.sharePage = async (page) => {
  const choice = await modal({
    title: 'Partager ou exporter',
    width: 480,
    body: `<p class="hint" style="margin-top:0">${esc(page.title)}</p>
      <div class="share-choices">
        <button class="share-choice" data-v="save">${icon('file-down', 22)}<span><b>Enregistrer en PDF</b><small>Dans Téléchargements/NetWiki</small></span></button>
        <button class="share-choice" data-v="share">${icon('share-2', 22)}<span><b>Partager le PDF</b><small>Messagerie, e-mail, Drive…</small></span></button>
        <button class="share-choice" data-v="text">${icon('file-text', 22)}<span><b>Partager le texte</b><small>Article au format Markdown</small></span></button>
        <button class="share-choice" data-v="print">${icon('printer', 22)}<span><b>Imprimer</b><small>Imprimante ou PDF via Android</small></span></button>
      </div>`,
    actions: [],
    onMount: (b, finish) => b.querySelectorAll('[data-v]').forEach((el) => (el.onclick = () => finish(el.dataset.v))),
  });
  if (!choice) return;
  if (choice === 'text') {
    try {
      const r = await api.share({ title: page.title, text: `${page.title}\n\n${page.body || ''}` });
      if (r?.copied) toast('Article copié dans le presse-papiers', 'info');
    } catch (err) {
      if (err?.name !== 'AbortError') toast(err.message || String(err), 'error', 5000);
    }
    return;
  }
  await actions.exportPdf(page, choice);
};

actions.nodeMenu = (node, x, y) => {
  if (node.type === 'page') {
    const fav = (state.settings.favorites || []).includes(node.path);
    contextMenu(x, y, [
      { label: 'Ouvrir', icon: 'file-text', action: () => actions.navigate({ type: 'page', path: node.path }) },
      { label: 'Modifier', icon: 'pencil', kbd: 'Ctrl E', action: () => actions.navigate({ type: 'edit', path: node.path }) },
      { label: 'Renommer', icon: 'text-cursor-input', action: () => actions.renamePage(node) },
      { label: fav ? 'Retirer des favoris' : 'Ajouter aux favoris', icon: 'star', action: () => actions.toggleFav(node.path) },
      '-',
      ...(peutCote() ? [{ label: 'Ouvrir à côté', icon: 'columns-2', action: () => actions.ouvrirCote(node.path) }] : []),
      { label: 'Code QR', icon: 'qr-code', action: () => actions.qrPage(node) },
      { label: 'Comparer avec une version précédente', icon: 'git-compare', action: () => actions.comparerVersions(node) },
      '-',
      { label: 'Dupliquer', icon: 'copy', action: () => actions.duplicate(node) },
      { label: 'Déplacer vers…', icon: 'folder-input', action: () => actions.moveNode(node) },
      state.info.mobile
        ? { label: 'Partager ou exporter (PDF)', icon: 'share-2', action: () => actions.navigate({ type: 'page', path: node.path }).then(() => actions.sharePage(node)) }
        : { label: 'Exporter en PDF', icon: 'file-down', action: () => actions.navigate({ type: 'page', path: node.path }).then(() => actions.exportPdf(node)) },
      ...(state.info.mobile ? [] : [{ label: 'Afficher dans le dossier', icon: 'folder-search', action: () => api.reveal(node.path) }]),
      '-',
      { label: 'Supprimer', icon: 'trash-2', danger: true, action: () => actions.deleteNode(node) },
    ]);
  } else {
    const isRoot = !node.path;
    contextMenu(x, y, [
      { label: 'Nouvel article ici', icon: 'file-plus', action: () => actions.newPage(node.path) },
      { label: 'Nouveau sous-dossier', icon: 'folder-plus', action: () => actions.newFolder(node.path) },
      ...(isRoot
        ? ['-', { label: 'Ouvrir le dossier des données', icon: 'folder-open', action: () => api.openDataDir() }]
        : [
            '-',
            { label: 'Ouvrir la vue dossier', icon: 'layout-grid', action: () => actions.navigate({ type: 'folder', path: node.path }) },
            { label: 'Propriétés (nom, icône, couleur)', icon: 'settings-2', action: () => actions.folderProps(node) },
            { label: 'Déplacer vers…', icon: 'folder-input', action: () => actions.moveNode(node) },
            { label: 'Afficher dans le dossier', icon: 'folder-search', action: () => api.reveal(node.path) },
            '-',
            { label: 'Supprimer le dossier', icon: 'trash-2', danger: true, action: () => actions.deleteNode(node) },
          ]),
    ]);
  }
};

// ================================================================ événements de la vue principale

view.addEventListener('click', (e) => {
  const el = e.target.closest('[data-page], [data-folder], [data-outil], [data-version], [data-act], [data-tag], [data-anchor], [data-href]');
  if (!el || !view.contains(el) || el.closest('.editor .ed-bar, .editor .ed-tools, .editor .ed-meta')) return;
  const d = el.dataset;
  if (d.href) return api.openExternal(d.href);
  if (d.page) {
    if (state.view.type === 'page' && d.page === state.view.path && d.anchor) return scrollToAnchor(view, d.anchor);
    return actions.navigate({ type: 'page', path: d.page }, { anchor: d.anchor, repere: d.repere });
  }
  if (d.anchor) return scrollToAnchor(view, d.anchor);
  if (d.folder !== undefined) return actions.navigate({ type: 'folder', path: d.folder });
  if (d.outil) return actions.navigate({ type: 'outils', id: d.outil });
  if (d.version) {
    actions.saveSettings({ versions: { id: d.version } });
    return actions.navigate({ type: 'outils', id: 'versions' });
  }
  if (d.tag) return openPalette('#' + d.tag);

  const node = state.view.path ? getNode(state.view.path) : null;
  switch (d.act) {
    case 'home':
      return actions.navigate({ type: 'home' });
    case 'outils':
      return actions.navigate({ type: 'outils' });
    case 'search':
      return openPalette();
    case 'new':
      return actions.newPage();
    case 'new-page':
      return actions.newPage(state.view.type === 'folder' ? state.view.path : undefined);
    case 'new-folder':
      return actions.newFolder(state.view.type === 'folder' ? state.view.path : undefined);
    case 'folder-props':
      return node && actions.folderProps(node);
    case 'edit':
      return actions.navigate({ type: 'edit', path: state.view.path });
    case 'fav':
      return actions.toggleFav(state.view.path);
    case 'valeurs':
      return node && actions.valeursPage(node);
    case 'parcours-suivant':
      return node && actions.parcoursSuivant(node);
    case 'intervention':
      return node && actions.intervention(node);
    case 'script':
      return node && actions.scriptPage(node);
    case 'share':
      return node && actions.sharePage(node);
    case 'more': {
      const r = el.getBoundingClientRect();
      return node && actions.nodeMenu(node, r.left - 160, r.bottom + 6);
    }
  }
});

// Cartes d'outils et lignes de tableau : utilisables au clavier.
view.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.matches?.('[data-outil], tr[data-page]')) e.target.click();
});

view.addEventListener('contextmenu', (e) => {
  const el = e.target.closest('[data-page], [data-folder]');
  if (!el || el.closest('.md')) return;
  const node = getNode(el.dataset.page ?? el.dataset.folder);
  if (!node) return;
  e.preventDefault();
  actions.nodeMenu(node, e.clientX, e.clientY);
});

// ================================================================ barre de titre, redimensionnement, raccourcis

function initChrome() {
  $('#btn-sidebar').innerHTML = icon('panel-left', 18);
  $('#btn-back').innerHTML = icon('arrow-left', 18);
  $('#btn-forward').innerHTML = icon('arrow-right', 18);
  $('#btn-new').innerHTML = icon('square-pen', 18);
  $('#btn-outils').innerHTML = icon('wrench', 18);
  $('#btn-settings').innerHTML = icon('settings', 18);
  $('#btn-donate').innerHTML = icon('heart', 18);
  $('.brand-logo').innerHTML = icon('network', 15);
  $('.st-icon').innerHTML = icon('search', 16);

  $('#btn-sidebar').onclick = actions.toggleSidebar;
  $('#btn-back').onclick = () => go(-1);
  $('#btn-forward').onclick = () => go(1);
  $('#btn-search').onclick = () => openPalette();
  $('#btn-new').onclick = () => actions.newPage();
  $('#btn-outils').onclick = () => actions.navigate({ type: 'outils' });
  $('#btn-theme').onclick = actions.toggleTheme;
  $('#btn-settings').onclick = openSettings;
  $('#btn-donate').onclick = () => openAbout('soutenir');
  $('#brand').onclick = () => actions.navigate({ type: 'home' });

  const resizer = $('#resizer');
  resizer.addEventListener('pointerdown', (e) => {
    resizer.setPointerCapture(e.pointerId);
    resizer.classList.add('dragging');
    const move = (ev) => {
      const w = Math.max(220, Math.min(560, ev.clientX));
      document.documentElement.style.setProperty('--sidebar-w', w + 'px');
      state.settings.sidebarWidth = w;
    };
    const up = () => {
      resizer.classList.remove('dragging');
      resizer.removeEventListener('pointermove', move);
      actions.saveSettings({ sidebarWidth: state.settings.sidebarWidth });
    };
    resizer.addEventListener('pointermove', move);
    resizer.addEventListener('pointerup', up, { once: true });
  });

  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented) return;
    const mod = e.ctrlKey || e.metaKey;
    const k = e.key.toLowerCase();
    const inModal = document.querySelector('#overlays .modal');
    if (mod && (k === 'k' || k === 'p')) {
      e.preventDefault();
      if (!inModal) openPalette();
    } else if (inModal || isPaletteOpen()) {
      return;
    } else if (mod && k === 'n') {
      e.preventDefault();
      actions.newPage();
    } else if (mod && k === 'e' && state.view.type === 'page') {
      e.preventDefault();
      actions.navigate({ type: 'edit', path: state.view.path });
    } else if (mod && k === 'b' && state.view.type !== 'edit') {
      e.preventDefault();
      actions.toggleSidebar();
    } else if (mod && k === ',') {
      e.preventDefault();
      openSettings();
    } else if (mod && k === 's' && state.view.type === 'edit') {
      e.preventDefault();
      state.editor?.save();
    } else if (e.altKey && e.key === 'ArrowLeft') {
      e.preventDefault();
      go(-1);
    } else if (e.altKey && e.key === 'ArrowRight') {
      e.preventDefault();
      go(1);
    } else if (e.key === 'F5') {
      e.preventDefault();
      actions.reload(true);
    }
  });

  // boutons « précédent / suivant » de la souris
  window.addEventListener('mouseup', (e) => {
    if (e.button === 3) go(-1);
    if (e.button === 4) go(1);
  });

  window.addEventListener('beforeunload', () => api.setSettings(state.settings));

  // Bouton Retour d'Android : ferme d'abord ce qui est ouvert, puis revient en arrière, puis quitte.
  api.mobile?.onBack(() => {
    if (fermerIntervention()) return;
    if (document.querySelector('#overlays > *, .ctxmenu, .img-lightbox') || isPaletteOpen()) {
      (document.activeElement || document).dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      closeContextMenu();
      return;
    }
    if (matchMedia('(max-width: 760px)').matches && !document.body.classList.contains('sidebar-hidden')) {
      document.body.classList.add('sidebar-hidden');
      return;
    }
    if (state.hIndex > 0) go(-1);
    else if (state.view.type !== 'home') actions.navigate({ type: 'home' });
    else api.mobile.exitApp();
  });
}

// ================================================================ démarrage

async function init() {
  document.documentElement.classList.add('platform-' + api.platform);
  state.info = await api.info();
  state.settings = await api.getSettings();
  initChrome();
  actions.applyAppearance();
  if (state.settings.sidebarHidden) document.body.classList.add('sidebar-hidden');
  initSidebar();
  initCote();
  initSigles();
  await actions.reload();
  const demande = articleDemande();
  actions.navigate(demande ? { type: 'page', path: demande } : { type: 'home' });
  addEventListener('hashchange', () => {
    const p = articleDemande();
    if (p && p !== state.view.path) actions.navigate({ type: 'page', path: p });
  });

  api.onChanged(async () => {
    await actions.reload();
    if (state.view.type !== 'edit') actions.rerender();
  });

  // Point d'accès pour le diagnostic depuis les outils de développement (F12) et les tests automatisés.
  window.__netwiki = { store, state, actions, hljs, hasIcon, renderMarkdown, renderMermaid, search, snippet, ensureIndex, buildSearchIndex };

  // Mises à jour : accord demandé une seule fois, jamais pendant les tests automatisés.
  // Pas de vérification de mise à jour sur la version web hébergée (GitHub Pages) : la page est
  // toujours servie à jour. Les applications installées (bureau, mobile) conservent ce mécanisme.
  // Version navigateur installable : wiki disponible hors ligne, mise à jour appliquée avec l'accord de l'utilisateur.
  if (api.pwa) {
    addEventListener('netwiki:hors-ligne', () => toast('NetWiki est maintenant disponible hors ligne.', 'info', 5000), { once: true });
    addEventListener('netwiki:nouvelle-version', async () => {
      if (state.view.type === 'edit') return; // appliquée à la prochaine ouverture
      if (await confirmDialog('Nouvelle version de NetWiki', 'De nouveaux articles ou améliorations sont prêts. Recharger la page maintenant ?', { ok: 'Recharger', cancel: 'Plus tard' })) api.pwa.appliquer();
    }, { once: true });
  }
  if (!state.info.automation && !state.info.hostedWeb) setTimeout(() => initUpdates().catch(() => {}), 1200);
}

init().catch((err) => {
  console.error(err);
  view.innerHTML = `<div class="page-wrap"><div class="page"><h2>Erreur au démarrage</h2><pre>${esc(err.stack || err)}</pre></div></div>`;
});
