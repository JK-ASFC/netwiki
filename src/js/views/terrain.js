// Sur le terrain : mode intervention, code QR d'un article, deux articles côte à côte.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import qrcode from 'qrcode-generator';
import { icon } from '../icons.js';
import { $, $$, esc, modal, toast } from '../ui.js';
import { blocCode, renderMarkdown, wireContent } from '../markdown.js';
import { crumbText, store } from '../store.js';
import { actions, api, state } from '../state.js';
import { blocsCommandes } from '../commandes.js';
import { adaptation } from '../exemples.js';
import { remplacerValeurs } from '../valeurs.js';

// ---------------------------------------------------------------- mode intervention

let intervention = null;

actions.intervention = (page) => {
  const general = adaptation(state.settings.exemples) || ((t) => t);
  const perso = remplacerValeurs(state.settings.valeurs?.[page.path]) || ((t) => t);
  const blocs = blocsCommandes(page.body).map((b) => ({ ...b, code: perso(general(b.code)) }));
  if (!blocs.length) return toast('Cet article ne contient pas de commande', 'info');
  intervention?.fermer();
  const el = document.createElement('div');
  el.className = 'terrain';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-modal', 'true');
  el.setAttribute('aria-label', `Intervention : ${page.title}`);
  let i = 0;
  let verrou = null;
  const retour = document.activeElement;
  const veille = async () => {
    try {
      verrou = await navigator.wakeLock.request('screen');
    } catch {
      verrou = null;
    }
    $('.tr-veille', el)?.classList.toggle('non', !verrou);
    const s = $('.tr-veille span', el);
    if (s) s.textContent = verrou ? 'Écran maintenu allumé' : 'Cet appareil peut se mettre en veille';
  };
  // Le système libère le verrou quand l'application passe à l'arrière-plan.
  const visible = () => document.visibilityState === 'visible' && veille();
  const fermer = () => {
    verrou?.release().catch(() => {});
    document.removeEventListener('visibilitychange', visible);
    document.removeEventListener('keydown', clavier, true);
    el.remove();
    intervention = null;
    retour?.focus?.();
  };
  const afficher = () => {
    const b = blocs[i];
    $('.tr-corps', el).innerHTML = `<p class="tr-section">${esc([b.section, b.titre].filter(Boolean).join(' : ') || `Étape ${i + 1}`)}</p>${blocCode(b.code, b.lang)}`;
    wireContent($('.tr-corps', el));
    $('.tr-corps', el).scrollTop = 0;
    $('.tr-rang', el).textContent = `${i + 1} sur ${blocs.length}`;
    $('.tr-avant', el).disabled = i === 0;
    $('.tr-apres', el).disabled = i === blocs.length - 1;
  };
  const aller = (d) => {
    const n = i + d;
    if (n < 0 || n >= blocs.length) return;
    i = n;
    afficher();
  };
  const clavier = (e) => {
    if (document.querySelector('#overlays .modal')) return;
    if (e.key === 'Escape') fermer();
    else if (e.key === 'ArrowRight') aller(1);
    else if (e.key === 'ArrowLeft') aller(-1);
    else if (e.key === 'Tab') {
      const f = $$('button:not(:disabled)', el);
      const k = f.indexOf(document.activeElement) + (e.shiftKey ? -1 : 1);
      f.at(k % f.length).focus();
    } else return;
    e.preventDefault();
    e.stopPropagation();
  };
  el.innerHTML = `<header><div><b>${esc(page.title)}</b><small>${esc(crumbText(page))}</small></div><button type="button" class="btn tr-fermer">${icon('x', 20)}Quitter</button></header>
    <div class="tr-corps"></div>
    <footer><p class="tr-veille">${icon('sun', 15)}<span></span></p><button type="button" class="btn tr-avant" aria-label="Commande précédente">${icon('arrow-left', 26)}</button><span class="tr-rang" aria-live="polite"></span><button type="button" class="btn primary tr-apres">Suivante${icon('arrow-right', 26)}</button></footer>`;
  $('.tr-fermer', el).onclick = fermer;
  $('.tr-avant', el).onclick = () => aller(-1);
  $('.tr-apres', el).onclick = () => aller(1);
  document.body.append(el);
  document.addEventListener('visibilitychange', visible);
  document.addEventListener('keydown', clavier, true);
  intervention = { fermer };
  afficher();
  veille();
  $('.tr-apres', el).focus();
};
export const fermerIntervention = () => (intervention ? (intervention.fermer(), true) : false);

// ---------------------------------------------------------------- code QR

const EN_LIGNE = 'https://jk-asfc.github.io/netwiki/app/';
/** Adresse d'un article dans la version en ligne de NetWiki. */
export const adresse = (path) => `${EN_LIGNE}#/${path.replace(/\.md$/, '').split('/').map(encodeURIComponent).join('/')}`;
/** Article demandé par l'adresse de la page (« #/dossier/article »), ou null. */
export function articleDemande(hash = location.hash) {
  if (!hash.startsWith('#/')) return null;
  try {
    const p = hash.slice(2).split('/').map(decodeURIComponent).join('/');
    return store.pages.has(`${p}.md`) ? `${p}.md` : null;
  } catch {
    return null;
  }
}

export function codeQr(texte) {
  const q = qrcode(0, 'M');
  q.addData(texte, 'Byte');
  q.make();
  const n = q.getModuleCount();
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  return `<svg class="qr" viewBox="0 0 ${n + 8} ${n + 8}" shape-rendering="crispEdges" role="img" aria-label="Code QR"><path fill="#fff" d="M0 0h${n + 8}v${n + 8}H0z"/><path fill="#000" d="${d}"/></svg>`;
}

/** Imprime un fragment seul, sans le reste de l'application. */
export function imprimer(html, classe = '') {
  $('#impression')?.remove();
  const z = document.createElement('div');
  z.id = 'impression';
  z.className = classe;
  z.innerHTML = html;
  document.body.append(z);
  document.body.classList.add('impression');
  const fin = () => {
    document.body.classList.remove('impression');
    z.remove();
  };
  addEventListener('afterprint', fin, { once: true });
  setTimeout(() => window.print(), 60);
}
/** L'impression du navigateur n'existe pas dans l'application Android. */
export const peutImprimer = () => !state.info?.mobile || !!api.pwa;

actions.qrPage = (page) => {
  const officiel = /^\d\d-/.test(page.path) || page.path.startsWith('00-');
  const url = adresse(page.path);
  const etiquette = (nom) => `<div class="etiquette">${codeQr(url)}<div>${nom ? `<b>${esc(nom)}</b>` : ''}<p>${esc(page.title)}</p><small>${esc(crumbText(page))}</small></div></div>`;
  return modal({
    title: 'Code QR de l’article',
    width: 560,
    body: `<div class="field"><label for="qr-nom">Équipement (facultatif)</label><input class="input" id="qr-nom" placeholder="Baie A3, srv-web-01…" maxlength="60" autocomplete="off"></div>
      <div class="qr-apercu">${etiquette('')}</div>
      <p class="hint">${officiel ? 'Le téléphone ouvre l’article dans la version en ligne de NetWiki, même sans l’application.' : 'Cet article a été créé sur cet appareil : le code ne marchera que s’il est publié dans NetWiki.'} Ne collez pas ce code là où le nom d’un équipement ne doit pas être visible.</p>`,
    actions: [{ label: 'Copier l’adresse', value: 'copier' }, ...(peutImprimer() ? [{ label: 'Imprimer l’étiquette', kind: 'primary', icon: 'printer', value: (b) => ({ nom: $('#qr-nom', b).value.trim() }) }] : [])],
    onMount: (b) => ($('#qr-nom', b).oninput = (e) => ($('.qr-apercu', b).innerHTML = etiquette(e.target.value.trim()))),
  }).then((r) => {
    if (r === 'copier') navigator.clipboard.writeText(url).then(() => toast('Adresse copiée', 'info', 1800));
    else if (r) imprimer(etiquette(r.nom), 'imp-etiquette');
  });
};

// ---------------------------------------------------------------- deux articles côte à côte

const large = () => matchMedia('(min-width: 1080px)').matches;
export const peutCote = large;

export function afficherCote(path = state.cote) {
  const zone = $('#cote');
  const page = path && store.pages.get(path);
  state.cote = page ? path : null;
  zone.hidden = !page;
  document.body.classList.toggle('deux-articles', !!page);
  if (!page) return void (zone.innerHTML = '');
  const { el } = renderMarkdown(page.body.replace(/^\s*#\s+.+\n/, ''), page);
  zone.innerHTML = `<header><div><b>${esc(page.title)}</b><small>${esc(crumbText(page))}</small></div>
      <button type="button" class="icon-btn" data-cote="echanger" data-tip="Échanger les deux articles" aria-label="Échanger les deux articles">${icon('arrow-left-right', 17)}</button>
      <button type="button" class="icon-btn" data-cote="fermer" data-tip="Fermer ce côté" aria-label="Fermer ce côté">${icon('x', 17)}</button></header><div class="cote-corps page"></div>`;
  $('.cote-corps', zone).append(el);
  wireContent($('.cote-corps', zone));
  $('.cote-corps', zone).scrollTop = 0;
}

actions.ouvrirCote = (path) => {
  if (!large()) return toast('Agrandissez la fenêtre pour afficher deux articles', 'info');
  afficherCote(path);
};

export function initCote() {
  const zone = $('#cote');
  zone.addEventListener('click', (e) => {
    const el = e.target.closest('[data-cote], [data-page], [data-anchor], [data-href], [data-folder]');
    if (!el) return;
    const d = el.dataset;
    if (d.cote === 'fermer') return afficherCote(null);
    if (d.cote === 'echanger') {
      const autre = state.view.type === 'page' ? state.view.path : null;
      const ici = state.cote;
      if (!autre || autre === ici) return;
      return Promise.resolve(actions.navigate({ type: 'page', path: ici })).then((ok) => ok && afficherCote(autre));
    }
    if (d.href) return api.openExternal(d.href);
    if (d.folder !== undefined) return actions.navigate({ type: 'folder', path: d.folder });
    if (d.page && d.page !== state.cote) afficherCote(d.page);
    if (d.anchor) $(`#${CSS.escape(d.anchor)}`, zone)?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  matchMedia('(min-width: 1080px)').addEventListener('change', (e) => !e.matches && state.cote && afficherCote(null));
}
