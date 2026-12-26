// Glossaire : sens des sigles au survol (ou au toucher) dans les articles, et liste complète.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import lignes from 'netwiki:glossaire';
import { $, debounce, esc, normalize } from '../ui.js';
import { state } from '../state.js';
import { indexSigles, trouverSigles } from '../savoir/sigles.js';

const INDEX = indexSigles(lignes);
const HORS = 'a, button, code, pre, kbd, abbr, h1, h2, h3, h4, h5, h6, svg, .mermaid, .code-head, .katex';

/** Entoure la première apparition de chaque sigle, partie par partie (titres de niveau 2). */
export function brancherSigles(racine) {
  if (state.settings.sigles === false) return;
  const md = $('.md', racine) || racine;
  const w = document.createTreeWalker(md, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => (n.nodeType === 1 ? (n.tagName === 'H2' ? NodeFilter.FILTER_ACCEPT : n.matches(HORS) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : NodeFilter.FILTER_ACCEPT),
  });
  const textes = [];
  let vus = new Set();
  while (w.nextNode()) {
    const n = w.currentNode;
    if (n.nodeType === 1) vus = new Set();
    else if (!n.parentElement.closest('h2')) {
      const l = trouverSigles(n.data, INDEX, vus);
      if (l.length) textes.push([n, l]);
    }
  }
  for (const [n, l] of textes)
    for (const { sigle, debut } of l.reverse()) {
      const mot = n.splitText(debut);
      mot.splitText(sigle.length);
      const a = document.createElement('abbr');
      a.className = 'sigle';
      a.tabIndex = 0;
      mot.replaceWith(a);
      a.append(mot);
    }
}

// ---------------------------------------------------------------- bulle

let bulle = null;
let minuteur = 0;
const fermer = () => {
  clearTimeout(minuteur);
  bulle?.cible.removeAttribute('aria-describedby');
  bulle?.el.remove();
  bulle = null;
};
const sens = (sigle) => INDEX.get(sigle).map((s) => `<p><b>${esc(s.nom)}</b>${esc(s.texte)}</p>`).join('');

function montrer(cible) {
  if (bulle?.cible === cible || !cible.isConnected || !INDEX.has(cible.textContent)) return;
  fermer();
  const el = document.createElement('div');
  el.className = 'bulle-sigle';
  el.id = 'bulle-sigle';
  el.setAttribute('role', 'tooltip');
  el.innerHTML = sens(cible.textContent);
  document.body.append(el);
  cible.setAttribute('aria-describedby', el.id);
  const r = cible.getBoundingClientRect();
  const b = el.getBoundingClientRect();
  const dessous = r.bottom + 8 + b.height < innerHeight;
  el.style.left = `${Math.max(10, Math.min(innerWidth - b.width - 10, r.left - 12))}px`;
  el.style.top = `${dessous ? r.bottom + 8 : Math.max(10, r.top - b.height - 8)}px`;
  bulle = { el, cible };
}

export function initSigles() {
  const de = (e) => e.target.closest?.('abbr.sigle');
  document.addEventListener('pointerover', (e) => {
    if (e.pointerType === 'touch') return;
    clearTimeout(minuteur);
    const c = de(e);
    if (c) minuteur = setTimeout(() => montrer(c), 180);
    else if (bulle && !e.target.closest?.('.bulle-sigle')) minuteur = setTimeout(fermer, 160);
  });
  document.addEventListener('click', (e) => {
    const c = de(e);
    if (c && bulle?.cible !== c) montrer(c);
    else if (!e.target.closest?.('.bulle-sigle')) fermer();
  });
  document.addEventListener('focusin', (e) => (de(e) ? de(e).matches(':focus-visible') && montrer(de(e)) : fermer()));
  document.addEventListener('keydown', (e) => e.key === 'Escape' && fermer());
  document.addEventListener('scroll', () => bulle && fermer(), { capture: true, passive: true });
}

// ---------------------------------------------------------------- liste complète

export function rendreGlossaire(zone) {
  zone.innerHTML = `<div class="field large"><label for="gl-q">Sigle ou mot</label><input class="input" id="gl-q" placeholder="VLAN, certificat, sauvegarde…" autocomplete="off" spellcheck="false"></div>
    <p class="ot-note">Dans un article, passez la souris sur un sigle souligné de points, ou touchez-le, pour lire son sens.</p><dl class="gl-liste"></dl>`;
  const liste = $('.gl-liste', zone);
  const afficher = () => {
    const q = normalize($('#gl-q', zone).value.trim());
    const l = [...INDEX].filter(([s, x]) => !q || normalize(s).startsWith(q) || x.some((y) => normalize(`${y.nom} ${y.texte}`).includes(q)));
    // Le sigle exact d'abord, puis ceux qui commencent par la saisie.
    if (q) l.sort((a, b) => Number(normalize(b[0]) === q) - Number(normalize(a[0]) === q) || Number(normalize(b[0]).startsWith(q)) - Number(normalize(a[0]).startsWith(q)));
    liste.innerHTML = l.length ? l.map(([s]) => `<div><dt>${esc(s)}</dt><dd>${sens(s)}</dd></div>`).join('') : '<p class="empty-hint">Aucun sigle ne correspond.</p>';
  };
  $('#gl-q', zone).addEventListener('input', debounce(afficher, 80));
  afficher();
}
