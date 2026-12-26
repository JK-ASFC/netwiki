// Écrans construits à partir des articles : comparateur, aide au choix, ports, parcours, révision, Docker Compose.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import catalogue from 'netwiki:catalogue';
import { icon } from '../icons.js';
import { $, $$, debounce, esc, toast } from '../ui.js';
import { blocCode, wireContent } from '../markdown.js';
import { crumbText, iconOf, store, tintOf } from '../store.js';
import { actions, state } from '../state.js';
import { chercherPorts, comparer, conseils, conseiller, fermerPorts, fichiersCompose, indexPorts, pagesDe, simple } from '../savoir/services.js';
import { avancement, PARCOURS } from '../savoir/parcours.js';
import { cartesCommandes, cartesPorts, jourDe, noter, seance } from '../savoir/revision.js';

// Calculés à la première utilisation, jetés quand le contenu change.
let cache = {};
export const invaliderSavoir = () => (cache = {});
const garde = (k, f) => (cache[k] ??= f());
const pages = () => garde('pages', () => [...store.pages.values()]);
const ports = () => garde('ports', () => indexPorts(pages()));
const avis = () => garde('avis', () => conseils(pages()));
const compose = () => garde('compose', () => fichiersCompose(pages()));
const services = () => garde('services', () => catalogue.filter((s) => pagesDe(s, pages()).length).sort((a, b) => a.nom.localeCompare(b.nom, 'fr')));

/** Titre compréhensible hors de son dossier : « Présentation et installation » devient « WireGuard : présentation et installation ». */
const titreSeul = (p) => {
  const d = p.parent?.parent ? p.parent.title : '';
  return !d || simple(p.title).includes(simple(d).split(/[\s,(]/)[0]) ? p.title : `${d} : ${p.title}`;
};
const vide = (t) => `<p class="empty-hint">${esc(t)}</p>`;
const lien = (path, texte) => {
  const p = store.pages.get(path);
  return p ? `<a class="er-lien" data-page="${esc(path)}">${icon('book-open', 15)}<span>${esc(texte || p.title)}<small>${esc(crumbText(p))}</small></span></a>` : '';
};
const champ = (id, label, html, large) => `<div class="field ${large ? 'large' : ''}"><label for="${id}">${esc(label)}</label>${html}</div>`;
const saisie = (id, placeholder = '', valeur = '', liste = '') => `<input class="input" id="${id}" value="${esc(valeur)}" placeholder="${esc(placeholder)}" ${liste ? `list="${liste}"` : ''} spellcheck="false" autocomplete="off">`;

// ---------------------------------------------------------------- comparateur

const trouverService = (nom) => {
  const n = simple(nom).trim();
  return n ? services().find((s) => simple(s.nom) === n) || services().find((s) => simple(s.nom).replace(/\s*\(.*\)/, '') === n) : null;
};

export function rendreComparateur(zone) {
  const noms = state.settings.comparateur || ['Zabbix', 'LibreNMS', ''];
  zone.innerHTML = `<datalist id="cp-liste">${services().map((s) => `<option value="${esc(s.nom)}">${esc(s.role || '')}</option>`).join('')}</datalist>
    <div class="ot-champs">${[0, 1, 2].map((i) => champ(`cp-${i}`, i < 2 ? `Service ${i + 1}` : 'Service 3 (facultatif)', saisie(`cp-${i}`, 'Commencez à taper un nom', noms[i] || '', 'cp-liste'))).join('')}</div>
    <div class="ot-resultat" aria-live="polite"></div>`;
  const sortie = $('.ot-resultat', zone);
  const calculer = () => {
    const saisis = [0, 1, 2].map((i) => $(`#cp-${i}`, zone).value.trim());
    const choisis = [...new Set(saisis.map(trouverService).filter(Boolean))];
    if (choisis.length < 2) return void (sortie.innerHTML = vide('Choisissez au moins deux services de la liste.'));
    actions.saveSettings({ comparateur: saisis });
    const r = comparer(choisis, pages(), ports(), avis());
    const ligne = (titre, f) => {
      const v = r.fiches.map(f);
      return v.some(Boolean) ? `<tr><th scope="row">${esc(titre)}</th>${v.map((x, i) => `<td data-nom="${esc(choisis[i].nom)}">${x || '<span class="cp-rien">Non précisé dans la fiche</span>'}</td>`).join('')}</tr>` : '';
    };
    const dits = ['Licence', 'Mise en route', 'Données', 'Taille', 'Limites'];
    sortie.innerHTML = `<table class="cp-table" style="--n:${choisis.length}"><thead><tr><td></td>${choisis.map((s) => `<th scope="col">${esc(s.nom)}</th>`).join('')}</tr></thead><tbody>
      ${ligne('Rôle', (f) => esc(f.service.role || ''))}
      ${ligne('En bref', (f) => esc(f.description))}
      ${ligne('Plateformes', (f) => esc(f.service.plateformes || ''))}
      ${dits.map((d) => ligne(d, (f) => esc(f.dit[d] || ''))).join('')}
      ${r.criteres.map((c) => `<tr><th scope="row">${esc(c.critere)}</th>${c.valeurs.map((v, i) => `<td data-nom="${esc(choisis[i].nom)}">${v ? esc(v) : '<span class="cp-rien">Non précisé dans la fiche</span>'}</td>`).join('')}</tr>`).join('')}
      ${ligne('Conseillé pour', (f) => r.avis[r.fiches.indexOf(f)].map((a) => esc(a.besoin)).join('<br>'))}
      ${ligne('Ports', (f) => f.ports.slice(0, 6).map((p) => `<b>${esc(p.texte)}</b> ${esc(p.usage)}`).join('<br>'))}
      ${ligne('Essai avec Docker', (f) => (f.compose ? 'Fichier Compose dans la fiche' : ''))}
      ${ligne('Version vérifiée', (f) => esc(f.verifiee))}
      ${ligne('Articles', (f) => f.pages.slice(0, 5).map((p) => `<a data-page="${esc(p.path)}">${esc(p.title)}</a>`).join('<br>'))}
      </tbody></table><p class="ot-note">Tout vient des articles du wiki. Une case vide veut dire que la fiche n’en parle pas, pas que la fonction manque.</p>`;
  };
  zone.addEventListener('input', debounce(calculer, 250));
  calculer();
}

// ---------------------------------------------------------------- aide au choix

const EXEMPLES_CHOIX = ['J’ai 20 postes et peu de temps, quelle supervision prendre ?', 'Un VPN simple pour 10 personnes', 'Une base vectorielle pour un prototype', 'Partage de fichiers pour 2000 utilisateurs'];

export function rendreChoix(zone) {
  const garde = state.settings.choix || {};
  zone.innerHTML = `<div class="ot-champs">
      ${champ('ch-besoin', 'Votre besoin, avec vos mots', saisie('ch-besoin', EXEMPLES_CHOIX[0], garde.besoin || '') + `<div class="ot-raccourcis">${EXEMPLES_CHOIX.map((e) => `<button type="button" class="chip" data-ex="${esc(e)}">${esc(e)}</button>`).join('')}</div>`, true)}
      ${champ('ch-systeme', 'Serveur', `<select class="input" id="ch-systeme"><option value="">Peu importe</option><option value="linux">Linux</option><option value="windows">Windows</option></select>`)}
      <label class="ot-case"><input type="checkbox" id="ch-presse" ${garde.presse ? 'checked' : ''}><span>J’ai peu de temps</span></label></div>
    <div class="ot-resultat" aria-live="polite"></div>`;
  $('#ch-systeme', zone).value = garde.systeme || '';
  const sortie = $('.ot-resultat', zone);
  const calculer = () => {
    const q = { besoin: $('#ch-besoin', zone).value, systeme: $('#ch-systeme', zone).value, presse: $('#ch-presse', zone).checked };
    actions.saveSettings({ choix: q });
    if (!q.besoin.trim()) return void (sortie.innerHTML = vide('Décrivez ce que vous voulez faire : le sujet, le nombre de postes, le temps disponible.'));
    const r = conseiller(q, catalogue, pages(), avis());
    if (!r.avis.length && !r.services.length) return void (sortie.innerHTML = vide('Aucun article ne correspond. Essayez avec un mot plus général, par exemple « supervision », « sauvegarde » ou « VPN ».'));
    const [premier, ...suite] = r.services;
    const carte = ({ service: s, page, raisons }, tete) => `<section class="ch-carte ${tete ? 'tete' : ''}"><h3>${esc(s.nom)}</h3><p>${esc(s.role || '')}${s.plateformes ? ` · ${esc(s.plateformes)}` : ''}</p>
      ${raisons.map((x) => `<blockquote><b>${esc(x.genre)}</b> ${esc(x.phrase)}</blockquote>`).join('') || (tete ? `<blockquote>${esc(page.description)}</blockquote>` : '')}
      <div class="ch-actions"><a class="btn sm" data-page="${esc(page.path)}">${icon('book-open', 14)}Lire la fiche</a></div></section>`;
    sortie.innerHTML = `${premier ? `<h2 class="ch-titre">À regarder en premier</h2>${carte(premier, true)}` : ''}
      ${r.avis.length ? `<h2 class="ch-titre">Ce que conseillent les articles</h2><div class="ch-avis">${r.avis.map((a) => `<a data-page="${esc(a.path)}"><span>${esc(a.besoin)}</span><b>${esc(a.conseil)}</b></a>`).join('')}</div>` : ''}
      ${suite.length ? `<h2 class="ch-titre">Autres solutions du wiki</h2><div class="ch-grille">${suite.map((x) => carte(x)).join('')}</div>` : ''}
      ${r.services.length > 1 ? `<button type="button" class="btn ch-comparer">${icon('table', 15)}Comparer les trois premières</button>` : ''}
      <p class="ot-note">L’ordre vient des mots des fiches${r.presse ? ', en favorisant celles qui se disent simples ou prêtes à l’emploi' : ''}${r.postes ? `, pour ${r.postes} postes` : ''}. Les phrases citées sont celles des articles. Vérifiez licence et besoins avant de décider.</p>`;
    const b = $('.ch-comparer', sortie);
    if (b) b.onclick = () => {
      actions.saveSettings({ comparateur: r.services.slice(0, 3).map((x) => x.service.nom) });
      actions.navigate({ type: 'outils', id: 'comparateur' });
    };
  };
  zone.addEventListener('input', debounce(calculer, 250));
  zone.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ex]');
    if (!b) return;
    $('#ch-besoin', zone).value = b.dataset.ex;
    calculer();
  });
  calculer();
}

// ---------------------------------------------------------------- ports

export function rendrePorts(zone) {
  zone.innerHTML = `<div class="ot-champs">${champ('po-q', 'Numéro, service ou usage', saisie('po-q', '8080, zabbix, syslog udp…'), true)}</div><div class="ot-resultat" aria-live="polite"></div>`;
  const sortie = $('.ot-resultat', zone);
  let max = 100;
  const afficher = () => {
    const l = chercherPorts(ports(), $('#po-q', zone).value);
    sortie.innerHTML = l.length
      ? `<p class="ot-note">${l.length} ligne${l.length > 1 ? 's' : ''}, par numéro de port. Cliquez sur une ligne pour ouvrir l’article.</p><div class="table-wrap"><table class="po-table"><thead><tr><th>Port</th><th>Protocole</th><th>Service</th><th>Usage</th></tr></thead><tbody>${l.slice(0, max).map((x) => `<tr data-page="${esc(x.path)}" tabindex="0" role="link"><td><b>${esc(x.texte)}</b></td><td>${esc(x.proto)}</td><td>${esc(x.service)}</td><td>${esc(x.usage)}</td></tr>`).join('')}</tbody></table></div>
        ${l.length > max ? `<button type="button" class="btn po-plus">Afficher les ${l.length - max} autres</button>` : ''}`
      : vide('Aucun article ne cite ce port.');
    const b = $('.po-plus', sortie);
    if (b) b.onclick = () => ((max = Infinity), afficher());
  };
  zone.addEventListener('input', debounce(() => ((max = 100), afficher()), 150));
  afficher();
}

// ---------------------------------------------------------------- parcours

export function rendreParcours(zone) {
  const lus = () => state.settings.lus || {};
  const existe = (p) => store.pages.has(p);
  const afficher = () => {
    const ouvert = PARCOURS.find((p) => p.id === state.settings.parcours);
    zone.innerHTML = `<div class="pa-choix">${PARCOURS.map((p) => {
      const a = avancement(p, lus(), existe);
      return `<button type="button" class="pa-carte ${p === ouvert ? 'on' : ''}" data-p="${p.id}" aria-pressed="${p === ouvert}">${icon(p.icon, 20)}<b>${esc(p.titre)}</b><span>${esc(p.but)}</span><progress max="${a.total}" value="${a.faits}"></progress><small>${a.faits} sur ${a.total} articles lus</small></button>`;
    }).join('')}</div>
    ${ouvert ? (() => {
      const { suivant, faits } = avancement(ouvert, lus(), existe);
      return `<div class="ot-resultat">${suivant ? `<button type="button" class="btn primary" data-page="${esc(suivant)}">${icon('play', 15)}${faits ? 'Continuer' : 'Commencer'} : ${esc(titreSeul(store.pages.get(suivant)))}</button>` : `<p class="ot-phrase">Parcours terminé.</p>`}
        <ol class="pa-etapes">${ouvert.etapes.map((e) => `<li><h3>${esc(e.titre)}</h3><ul>${e.pages.filter(existe).map((p) => {
          const page = store.pages.get(p);
          return `<li><input type="checkbox" data-lu="${esc(p)}" ${lus()[p] ? 'checked' : ''} aria-label="Lu : ${esc(page.title)}"><a data-page="${esc(p)}"><span style="${tintOf(page) ? `--tint:${tintOf(page)}` : ''}" class="pa-ico">${icon(iconOf(page), 15)}</span><span>${esc(titreSeul(page))}</span></a></li>`;
        }).join('')}</ul></li>`).join('')}</ol></div>`;
    })() : ''}`;
  };
  zone.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    actions.saveSettings({ parcours: b.dataset.p });
    afficher();
    $(`[data-p="${b.dataset.p}"]`, zone).focus();
  });
  zone.addEventListener('change', (e) => {
    const p = e.target.dataset.lu;
    if (!p) return;
    const l = { ...lus() };
    if (e.target.checked) l[p] = 1;
    else delete l[p];
    actions.saveSettings({ lus: l });
    afficher();
    $(`[data-lu="${CSS.escape(p)}"]`, zone)?.focus();
  });
  afficher();
}

/** Sous un article du parcours suivi : le marquer comme lu et passer au suivant. */
export function suiteParcours(page) {
  const p = PARCOURS.find((x) => x.id === state.settings.parcours);
  if (!p || !p.etapes.some((e) => e.pages.includes(page.path))) return '';
  const a = avancement(p, { ...state.settings.lus, [page.path]: 1 }, (x) => store.pages.has(x));
  return `<div class="pa-suite">${icon(p.icon, 18)}<span><b>Parcours « ${esc(p.titre)} »</b><small>${a.faits} sur ${a.total} avec cet article</small></span><button type="button" class="btn sm primary" data-act="parcours-suivant">${a.suivant ? `Lu, passer à « ${esc(titreSeul(store.pages.get(a.suivant)))} »` : 'Terminer le parcours'}</button></div>`;
}
actions.parcoursSuivant = (page) => {
  const p = PARCOURS.find((x) => x.id === state.settings.parcours);
  const lus = { ...state.settings.lus, [page.path]: 1 };
  actions.saveSettings({ lus });
  const { suivant } = avancement(p, lus, (x) => store.pages.has(x));
  actions.navigate(suivant ? { type: 'page', path: suivant } : { type: 'outils', id: 'parcours' });
};

// ---------------------------------------------------------------- révision

const PAR_JOUR = 10;

export function rendreRevision(zone) {
  const paquets = garde('paquets', () => {
    const cmd = cartesCommandes(pages());
    return [{ id: 'ports', titre: 'Ports réseau', cartes: cartesPorts(ports()) }, ...store.root.children.filter((c) => c.type === 'folder').map((c) => ({ id: c.path, titre: c.title, cartes: cmd.filter((x) => x.path.startsWith(c.path + '/')) }))].filter((p) => p.cartes.length);
  });
  const lire = () => ({ paquets: ['ports'], cartes: {}, jour: 0, nouvelles: 0, ...state.settings.revision });
  const ecrire = (x) => actions.saveSettings({ revision: { ...lire(), ...x } });
  const jour = jourDe();
  if (lire().jour !== jour) ecrire({ jour, nouvelles: 0 });
  let visible = false;
  let suite = [];
  const composer = () => {
    const e = lire();
    suite = seance(paquets.filter((p) => e.paquets.includes(p.id)).flatMap((p) => p.cartes), e.cartes, jour, PAR_JOUR - e.nouvelles);
  };
  zone.innerHTML = `<details class="rv-choix" ${innerWidth > 760 ? 'open' : ''}><summary>Paquets de cartes</summary><div class="rv-paquets" role="group" aria-label="Paquets de cartes">${paquets.map((p) => `<button type="button" class="chip" data-paquet="${esc(p.id)}" aria-pressed="false">${esc(p.titre)} <small>${p.cartes.length}</small></button>`).join('')}</div></details><div class="rv-zone" aria-live="polite"></div>`;
  const carte = $('.rv-zone', zone);
  const afficher = () => {
    const e = lire();
    $$('[data-paquet]', zone).forEach((b) => {
      const on = e.paquets.includes(b.dataset.paquet);
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on);
    });
    const c = suite[0];
    if (!e.paquets.length) return void (carte.innerHTML = vide('Choisissez au moins un paquet.'));
    if (!c) {
      const vues = Object.values(e.cartes).filter(([n]) => n > 0);
      const demain = vues.filter(([, j]) => j === jour + 1).length;
      return void (carte.innerHTML = `<div class="rv-fin"><p class="ot-phrase">Séance terminée.</p><p>${vues.length} carte${vues.length > 1 ? 's' : ''} apprise${vues.length > 1 ? 's' : ''}, ${demain} à revoir demain.</p><button type="button" class="btn" data-plus>${icon('plus', 15)}Dix cartes de plus</button></div>`);
    }
    carte.innerHTML = `<article class="rv-carte"><small>${esc(c.sujet)} · ${suite.length} restante${suite.length > 1 ? 's' : ''}</small><p class="rv-question">${esc(c.question)}</p>
      ${visible ? `<div class="rv-reponse">${c.code ? blocCode(c.reponse, /^[A-Z][a-z]+-[A-Z]/.test(c.reponse) ? 'powershell' : 'bash') : `<p class="rv-port">${esc(c.reponse)}</p>`}</div>
        <div class="rv-notes"><button type="button" class="btn" data-note="oublie">Oublié<kbd>1</kbd></button><button type="button" class="btn" data-note="difficile">Difficile<kbd>2</kbd></button><button type="button" class="btn primary" data-note="su">Su<kbd>3</kbd></button></div>${lien(c.path)}`
      : `<button type="button" class="btn primary rv-voir" data-voir>Voir la réponse<kbd>Espace</kbd></button>`}</article>`;
    wireContent(carte);
    $(visible ? '[data-note="su"]' : '[data-voir]', carte).focus({ preventScroll: true });
  };
  const repondre = (r) => {
    const c = suite.shift();
    const e = lire();
    const nouvelle = !e.cartes[c.id];
    const etat = noter(e.cartes[c.id], r, jour);
    ecrire({ cartes: { ...e.cartes, [c.id]: etat }, nouvelles: e.nouvelles + (nouvelle ? 1 : 0) });
    if (r === 'oublie') suite.splice(Math.min(3, suite.length), 0, c); // elle revient dans la séance
    visible = false;
    afficher();
  };
  zone.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.paquet) {
      const p = new Set(lire().paquets);
      if (!p.delete(b.dataset.paquet)) p.add(b.dataset.paquet);
      ecrire({ paquets: [...p] });
      visible = false;
      composer();
      afficher();
    } else if ('voir' in b.dataset) {
      visible = true;
      afficher();
    } else if (b.dataset.note) repondre(b.dataset.note);
    else if ('plus' in b.dataset) {
      ecrire({ nouvelles: 0 });
      composer();
      if (!suite.length) toast('Toutes les cartes de ces paquets sont apprises', 'info');
      afficher();
    }
  });
  zone.addEventListener('keydown', (ev) => {
    const r = visible && { 1: 'oublie', 2: 'difficile', 3: 'su' }[ev.key];
    if (r) repondre(r);
  });
  composer();
  afficher();
}

// ---------------------------------------------------------------- Docker Compose

export function rendreCompose(zone) {
  const liste = compose();
  let choisi = null;
  zone.innerHTML = `<div class="ot-champs">${champ('co-q', 'Service ou image', saisie('co-q', 'keycloak, jellyfin, postgres…'), true)}
      <label class="ot-case"><input type="checkbox" id="co-local" checked><span>Ports ouverts sur cette machine seulement</span></label></div>
    <div class="co-liste"></div><div class="ot-resultat" aria-live="polite"></div>`;
  const nom = (c) => {
    const p = store.pages.get(c.path);
    return /^(présentation|installation|utilisation)|aide-mémoire/i.test(c.titre) || !p.parent?.parent ? p.parent?.title || c.titre : c.titre;
  };
  const afficher = () => {
    const mots = simple($('#co-q', zone).value).split(/\s+/).filter(Boolean);
    const vus = liste.map((c, i) => ({ c, i })).filter(({ c }) => mots.every((m) => simple(`${nom(c)} ${c.titre} ${c.section} ${c.images.join(' ')}`).includes(m)));
    $('.co-liste', zone).innerHTML = vus.length ? vus.map(({ c, i }) => `<button type="button" class="co-ligne ${i === choisi ? 'on' : ''}" data-i="${i}" aria-pressed="${i === choisi}"><b>${esc(nom(c))}</b><small>${esc([c.section, c.images.map((x) => x.split('/').pop().split(':')[0]).join(', ')].filter(Boolean).join(' · '))}</small></button>`).join('') : vide('Aucun fichier Compose pour cette recherche.');
    const sortie = $('.ot-resultat', zone);
    const c = liste[choisi];
    if (!c) return void (sortie.innerHTML = '');
    const code = $('#co-local', zone).checked ? fermerPorts(c.code) : c.code;
    sortie.innerHTML = `<h3>${esc(nom(c))}</h3>${c.aRemplir ? `<p class="ot-alerte">${icon('triangle-alert', 16)}<span>Remplacez d’abord les valeurs à choisir (mots de passe, noms) dans ce fichier.</span></p>` : ''}
      ${/\benv_file:|\$\{[A-Z_]+/.test(code) ? `<p class="ot-alerte">${icon('triangle-alert', 16)}<span>Ce fichier lit des valeurs dans un fichier .env : la fiche dit lesquelles.</span></p>` : ''}
      ${blocCode(code, 'yaml', 'compose.yaml')}
      <h3>Essayer, puis tout effacer</h3>${blocCode('docker compose config --quiet   # vérifier le fichier\ndocker compose up -d\ndocker compose ps\ndocker compose logs -f', 'bash')}
      ${blocCode('docker compose down --volumes', 'bash', 'Arrêter et supprimer les volumes nommés')}
      <p class="ot-note">Pour un essai, travaillez dans un dossier vide et dédié. Les dossiers montés par leur chemin restent sur le disque après l’arrêt.</p>${lien(c.path)}`;
    wireContent(sortie);
  };
  zone.addEventListener('input', debounce(afficher, 150));
  zone.addEventListener('click', (e) => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    choisi = +b.dataset.i;
    afficher();
    $('.ot-resultat', zone).scrollIntoView({ block: 'start', behavior: 'smooth' });
  });
  afficher();
}

export const OUTILS_SAVOIR = [
  { id: 'choix', titre: 'Aide au choix', desc: 'Décrivez votre besoin : le wiki propose des solutions et cite ses raisons.', icon: 'compass', mots: 'quelle solution prendre conseil recommander', rendre: rendreChoix },
  { id: 'comparateur', titre: 'Comparateur de services', desc: 'Deux ou trois services côte à côte, d’après leurs fiches.', icon: 'columns-2', mots: 'comparer versus difference', rendre: rendreComparateur },
  { id: 'ports', titre: 'Ports réseau', desc: 'Tous les ports cités dans les fiches, avec recherche.', icon: 'plug', mots: 'port tcp udp ecoute', rendre: rendrePorts },
  { id: 'parcours', titre: 'Parcours guidés', desc: 'Débutant réseau, administrateur Linux, sécurité, auto-hébergement.', icon: 'route', mots: 'apprendre formation debutant cours', rendre: rendreParcours },
  { id: 'revision', titre: 'Cartes de révision', desc: 'Commandes et ports à retenir, revus au bon moment.', icon: 'layers', mots: 'flashcard apprendre memoriser quiz', rendre: rendreRevision },
  { id: 'compose', titre: 'Essais Docker Compose', desc: 'Un fichier prêt à lancer pour tester un service.', icon: 'container', mots: 'docker tester laboratoire yaml', rendre: rendreCompose },
];
