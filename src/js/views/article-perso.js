// Notes privées et surlignages, gardés sur l'appareil avec les réglages.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { icon } from '../icons.js';
import { $, contextMenu, debounce, esc, formatDate, toast } from '../ui.js';
import { crumbText, store } from '../store.js';
import { actions, state } from '../state.js';
import { creerRepere, retrouver } from '../savoir/surlignage.js';

/** Écrit la valeur d'un article dans un réglage indexé par chemin (vide = retiré). */
function ranger(cle, path, valeur) {
  const tout = { ...state.settings[cle] };
  if (valeur && (typeof valeur === 'string' || valeur.length)) tout[path] = valeur;
  else delete tout[path];
  actions.saveSettings({ [cle]: tout });
}

// ---------------------------------------------------------------- notes

export function noteHtml(page) {
  const t = state.settings.notes?.[page.path] || '';
  return `<details class="note-perso" ${t ? 'open' : ''}><summary>${icon('sticky-note', 15)}Ma note</summary>
    <textarea class="input" rows="${Math.min(12, Math.max(3, t.split('\n').length + 1))}" maxlength="20000" aria-label="Ma note sur cet article" placeholder="Visible par vous seul, sur cet appareil.">${esc(t)}</textarea></details>`;
}

export function brancherNote(view, page) {
  const zone = $('.note-perso textarea', view);
  if (!zone) return;
  const garder = () => ranger('notes', page.path, zone.value.trim() ? zone.value : '');
  zone.addEventListener('input', debounce(garder, 250));
  zone.addEventListener('blur', garder);
}

// ---------------------------------------------------------------- surlignages

const noeuds = (racine) => {
  const w = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement.closest('button, .code-head, .mermaid, .h-anchor, .code-retour, .etapes') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  const l = [];
  let pos = 0;
  while (w.nextNode()) {
    l.push({ n: w.currentNode, d: pos });
    pos += w.currentNode.length;
  }
  return { l, texte: l.map((x) => x.n.data).join('') };
};

function marquer(racine, debut, fin, id) {
  for (const { n, d } of noeuds(racine).l) {
    const a = Math.max(debut, d);
    const b = Math.min(fin, d + n.length);
    if (a >= b) continue;
    let cible = n;
    if (a > d) cible = cible.splitText(a - d);
    if (b - a < cible.length) cible.splitText(b - a);
    // Les blancs entre deux lignes d'un tableau ou d'une liste ne peuvent pas porter de marque.
    if (/^(TABLE|THEAD|TBODY|TR|UL|OL)$/.test(cible.parentElement.tagName)) continue;
    const m = document.createElement('mark');
    m.className = 'surligne';
    m.dataset.s = id;
    cible.replaceWith(m);
    m.append(cible);
  }
}

const des = (path) => state.settings.surlignages?.[path] || [];

export function brancherSurlignages(body, page, cible) {
  const md = $('.md', body) || body;
  for (const s of des(page.path)) {
    const r = retrouver(noeuds(md).texte, s);
    if (r) marquer(md, r[0], r[1], s.id);
  }
  if (cible) requestAnimationFrame(() => $(`mark[data-s="${CSS.escape(cible)}"]`, md)?.scrollIntoView({ block: 'center', behavior: 'instant' }));
  md.addEventListener('click', (e) => {
    const m = e.target.closest('mark.surligne');
    if (!m || String(getSelection()).trim() || e.target.closest('a')) return;
    e.stopPropagation();
    contextMenu(e.clientX, e.clientY, [
      { label: 'Copier le passage', icon: 'copy', action: () => navigator.clipboard.writeText(des(page.path).find((s) => s.id === m.dataset.s)?.texte || '').then(() => toast('Passage copié', 'info', 1500)) },
      { label: 'Voir tous mes surlignages', icon: 'highlighter', action: () => actions.navigate({ type: 'outils', id: 'marques' }) },
      '-',
      { label: 'Retirer le surlignage', icon: 'trash-2', danger: true, action: () => {
        ranger('surlignages', page.path, des(page.path).filter((s) => s.id !== m.dataset.s));
        actions.rerender();
      } },
    ]);
  });
}

let bulle = null;
const fermer = () => {
  bulle?.remove();
  bulle = null;
};

/** Passage choisi dans l'article affiché : { page, debut, fin, texte } ou null. */
function choisi() {
  const sel = getSelection();
  if (state.view.type !== 'page' || !sel.rangeCount || sel.isCollapsed) return null;
  const md = $('#view .page-body .md');
  const r = sel.getRangeAt(0);
  if (!md || !md.contains(r.commonAncestorContainer)) return null;
  const { l, texte } = noeuds(md);
  let debut = -1;
  let fin = -1;
  for (const { n, d } of l) {
    if (!r.intersectsNode(n)) continue;
    const a = n === r.startContainer ? r.startOffset : 0;
    const b = n === r.endContainer ? r.endOffset : n.length;
    if (a >= b) continue;
    if (debut < 0) debut = d + a;
    fin = d + b;
  }
  while (debut < fin && /\s/.test(texte[debut])) debut++;
  while (fin > debut && /\s/.test(texte[fin - 1])) fin--;
  return debut >= 0 && fin - debut >= 2 ? { page: store.pages.get(state.view.path), debut, fin, texte, rect: r.getBoundingClientRect() } : null;
}

document.addEventListener('selectionchange', debounce(() => {
  const c = choisi();
  fermer();
  if (!c) return;
  bulle = document.createElement('button');
  bulle.type = 'button';
  bulle.className = 'btn sm bulle-surligner';
  bulle.innerHTML = `${icon('highlighter', 15)}Surligner`;
  bulle.onpointerdown = (e) => e.preventDefault(); // garde la sélection
  bulle.onclick = () => {
    if (c.fin - c.debut > 4000) return toast('Passage trop long : quatre mille caractères au maximum', 'error');
    const s = { id: Date.now().toString(36), date: Date.now(), ...creerRepere(c.texte, c.debut, c.fin) };
    ranger('surlignages', c.page.path, [...des(c.page.path), s]);
    marquer($('#view .page-body .md'), c.debut, c.fin, s.id);
    getSelection().removeAllRanges();
    fermer();
  };
  document.body.append(bulle);
  // Sous la sélection sur un écran tactile : le menu du téléphone s'affiche au-dessus.
  const t = bulle.getBoundingClientRect();
  const dessous = matchMedia('(hover: none)').matches || c.rect.top < 110;
  bulle.style.left = `${Math.max(8, Math.min(innerWidth - t.width - 8, c.rect.left + c.rect.width / 2 - t.width / 2))}px`;
  bulle.style.top = `${Math.min(innerHeight - t.height - 8, dessous ? c.rect.bottom + 14 : c.rect.top - t.height - 8)}px`;
}, 180));
document.addEventListener('scroll', fermer, true);

// ---------------------------------------------------------------- tout retrouver

export function rendreMarques(zone) {
  const q = { v: '' };
  zone.innerHTML = `<div class="ot-champs"><div class="field large"><label for="mq-q">Chercher dans mes notes et surlignages</label><input class="input" id="mq-q" autocomplete="off" spellcheck="false"></div></div><div class="ot-resultat"></div>`;
  const sortie = $('.ot-resultat', zone);
  const lister = () => {
    const chemins = [...new Set([...Object.keys(state.settings.notes || {}), ...Object.keys(state.settings.surlignages || {})])];
    const contient = (t) => t.toLowerCase().includes(q.v.toLowerCase());
    return chemins.map((path) => {
      const page = store.pages.get(path);
      const titre = page ? `${crumbText(page)} › ${page.title}` : `${path} (article absent)`;
      const tout = contient(titre);
      return { path, page, titre, note: tout || contient(state.settings.notes?.[path] || '') ? state.settings.notes?.[path] || '' : '', marques: des(path).filter((s) => tout || contient(s.texte)) };
    }).filter((x) => x.note || x.marques.length).sort((a, b) => a.titre.localeCompare(b.titre, 'fr'));
  };
  const afficher = () => {
    const l = lister();
    sortie.innerHTML = l.length
      ? `${l.map((x) => `<section class="mq-article"><h3>${x.page ? `<a data-page="${esc(x.path)}">${esc(x.page.title)}</a><small>${esc(crumbText(x.page))}</small>` : esc(x.titre)}</h3>
          ${x.note ? `<p class="mq-note">${esc(x.note)}</p>` : ''}
          ${x.marques.map((s) => `<div class="mq-ligne"><button type="button" data-aller="${esc(x.path)}" data-s="${esc(s.id)}"><mark class="surligne">${esc(s.texte)}</mark><small>${esc(formatDate(s.date))}</small></button><button type="button" class="icon-btn" data-oter="${esc(x.path)}" data-s="${esc(s.id)}" aria-label="Retirer ce surlignage">${icon('trash-2', 15)}</button></div>`).join('')}</section>`).join('')}
        <button type="button" class="btn mq-copier">${icon('copy', 15)}Tout copier en texte</button>`
      : `<p class="empty-hint">${q.v ? 'Rien ne correspond.' : 'Aucune note pour le moment. Dans un article, ouvrez « Ma note » ou sélectionnez un passage pour le surligner.'}</p>`;
    const c = $('.mq-copier', sortie);
    if (c) c.onclick = () => navigator.clipboard.writeText(l.map((x) => [`## ${x.titre}`, x.note, ...x.marques.map((s) => `> ${s.texte.replace(/\n/g, '\n> ')}`)].filter(Boolean).join('\n\n')).join('\n\n')).then(() => toast('Notes copiées', 'info', 1800));
  };
  $('#mq-q', zone).addEventListener('input', (e) => {
    q.v = e.target.value.trim();
    afficher();
  });
  zone.addEventListener('click', (e) => {
    const oter = e.target.closest('[data-oter]');
    const aller = e.target.closest('[data-aller]');
    if (oter) {
      ranger('surlignages', oter.dataset.oter, des(oter.dataset.oter).filter((s) => s.id !== oter.dataset.s));
      afficher();
    } else if (aller && store.pages.has(aller.dataset.aller)) actions.navigate({ type: 'page', path: aller.dataset.aller }, { surlignage: aller.dataset.s });
  });
  afficher();
}

/** Réglages indexés par le chemin d'un article : ils suivent un déplacement et disparaissent avec une suppression. */
export const CLES_PAR_CHEMIN = ['notes', 'surlignages', 'valeurs', 'etapes', 'lus'];
