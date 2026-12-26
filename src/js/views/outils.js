// Boîte à outils : calculateurs et générateurs. Tout est calculé sur l'appareil, rien n'est envoyé.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { icon } from '../icons.js';
import { $, debounce, esc, formatDate } from '../ui.js';
import { blocCode, wireContent } from '../markdown.js';
import { actions, state } from '../state.js';
import * as ip from '../outils/ip.js';
import * as cron from '../outils/planification.js';
import * as droits from '../outils/droits.js';
import * as pare from '../outils/parefeu.js';
import * as sto from '../outils/stockage.js';
import * as cert from '../outils/certificat.js';
import { crumbText, store } from '../store.js';
import { construireReference, estPowerShell, expliquer, lignesCommandes, retourArriere, risques } from '../commandes.js';
import { chercherErreur, indexErreurs } from '../erreurs.js';
import { chercher, EXEMPLES } from '../outils/regex.js';
import { OUTILS_SAVOIR } from './savoir.js';
import { rendreLiens } from './liens.js';
import { rendreVersions } from './versions.js';
import { rendreGlossaire } from './glossaire.js';
import { rendreModeles, rendreRecherches } from './modeles.js';
import { rendreMarques } from './article-perso.js';

const nf = (n) => n.toLocaleString('fr-FR');
const fiche = (lignes) => `<dl class="ot-fiche">${lignes.filter(Boolean).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
const tableau = (tetes, lignes) => `<div class="table-wrap"><table><thead><tr>${tetes.map((t) => `<th>${esc(t)}</th>`).join('')}</tr></thead><tbody>${lignes.map((l) => `<tr>${l.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const note = (t) => `<p class="ot-note">${esc(t)}</p>`;
const alerte = (t) => `<p class="ot-alerte">${icon('triangle-alert', 16)}<span>${esc(t)}</span></p>`;
const titre = (t) => `<h3>${esc(t)}</h3>`;
const nombre = (v) => (String(v).trim() === '' ? NaN : Number(String(v).replace(',', '.')));

// ---------------------------------------------------------------- sous-réseaux et plan d'adressage

function calculSousReseau(v) {
  const c = ip.lireCidr(v.reseau) || (ip.lireIP(v.reseau) && { ...ip.lireIP(v.reseau), prefixe: ip.lireIP(v.reseau).v === 4 ? 32 : 128 });
  if (!c) throw new Error('Indiquez une adresse et sa longueur, par exemple 10.0.20.5/22, 192.168.1.10 255.255.255.0 ou 2001:db8::1/64.');
  const r = ip.sousReseau(c);
  const e = (n) => ip.ecrireIP(c.v, n);
  let html = fiche([
    ['Réseau', `${e(r.reseau)}/${c.prefixe}`],
    c.v === 4 && ['Masque', e(r.masque)],
    c.v === 4 && ['Masque générique (ACL Cisco)', e(r.generique)],
    [r.hotes === 1n ? 'Adresse' : 'Première adresse utilisable', e(r.premierHote)],
    r.hotes > 1n && ['Dernière adresse utilisable', e(r.dernierHote)],
    r.diffusion !== null && ['Diffusion', e(r.diffusion)],
    [c.v === 4 ? 'Adresses utilisables' : 'Adresses', nf(r.hotes)],
    ['Type', ip.typeAdresse(c)],
    c.v === 6 && ['Écriture complète', ip.ipv6Complete(c.n)],
  ]);
  if (c.v === 4) {
    html += titre('Le calcul') + `<pre class="ot-binaire">${[['Adresse', c.n], ['Masque', r.masque], ['Réseau', r.reseau], ['Diffusion', r.derniere]].map(([k, n]) => `${k.padEnd(10)}${ip.binaire4(n, c.prefixe).padEnd(38)}${e(n)}`).join('\n')}</pre>` +
      note(`Le trait « | » sépare les ${c.prefixe} bits du réseau des ${32 - c.prefixe} bits des machines. Réseau = adresse ET masque ; diffusion = tous les bits des machines à 1. Il y a 2^${32 - c.prefixe} = ${nf(r.total)} adresse(s)${r.diffusion !== null ? ', moins le réseau et la diffusion' : ''}.`);
  } else html += note(`Il reste ${128 - c.prefixe} bits pour les machines, soit 2^${128 - c.prefixe} adresses. IPv6 n’a pas d’adresse de diffusion.`);
  const vers = parseInt(String(v.vers).replace('/', ''), 10);
  if (String(v.vers).trim()) {
    const d = ip.decouper(c, vers);
    if (!d) throw new Error(`Le découpage doit aller de /${c.prefixe} à /${c.v === 4 ? 32 : 128}.`);
    html += titre(`Découpage en /${vers} : ${nf(d.total)} sous-réseau(x)`) + tableau(['Sous-réseau', 'Première adresse', 'Dernière adresse', ...(c.v === 4 ? ['Diffusion'] : [])], d.liste.map((s) => [`${e(s.reseau)}/${vers}`, e(s.premierHote), e(s.dernierHote), ...(c.v === 4 ? [s.diffusion === null ? '—' : e(s.diffusion)] : [])]));
    if (d.total > d.liste.length) html += note(`Seuls les ${d.liste.length} premiers sont affichés.`);
  }
  return html;
}

function calculPlan(v) {
  const base = ip.lireCidr(v.base);
  const sites = String(v.sites).split('\n').map((x) => x.trim()).filter(Boolean);
  const marge = nombre(v.marge || 0);
  if (!(marge >= 0 && marge <= 1000)) throw new Error('La croissance prévue va de 0 à 1000 %.');
  if (sites.length > 200) throw new Error('Deux cents sites au maximum.');
  const p = ip.planAdressage({ base, sites, vlans: ip.lireVlans(v.vlans), marge });
  const e = (n) => ip.ecrireIP(4, n);
  const tetes = ['VLAN', 'Nom', 'Sous-réseau', 'Masque', 'Passerelle', 'Machines', 'Capacité'];
  const ligne = (l) => [String(l.id), l.nom, `${e(l.r.reseau)}/${l.prefixe}`, e(l.r.masque), e(l.r.premierHote), `${e(l.r.premierHote + 1n)} – ${e(l.r.dernierHote)}`, nf(l.r.hotes - 1n)];
  // Une cellule qui commence par = + - @ serait lue comme une formule par le tableur.
  const cellule = (c) => (/^[=+\-@]/.test(c) ? "'" + c : c).replace(/"/g, '""');
  const csv = [['Site', ...tetes], ...p.sites.flatMap((s) => s.lignes.map((l) => [s.nom, ...ligne(l)]))].map((l) => l.map((c) => `"${cellule(c)}"`).join(';')).join('\n');
  return note(`Chaque site reçoit un /${p.prefixeSite}. La passerelle est la première adresse de chaque sous-réseau.`) +
    p.sites.map((s) => titre(`${s.nom} : ${e(s.bloc.reseau)}/${p.prefixeSite}`) + tableau(tetes, s.lignes.map(ligne))).join('') +
    titre('Pour un tableur') + blocCode(csv, '', 'plan-adressage.csv');
}

// ---------------------------------------------------------------- cron et systemd

function calculCron(v) {
  const c = cron.lireCron(v.expression);
  const commande = String(v.commande).replace(/[\r\n]+/g, ' ').trim() || '/usr/local/bin/sauvegarde.sh';
  const nom = String(v.nom).trim() || 'sauvegarde';
  if (!/^[A-Za-z0-9][\w.-]{0,60}$/.test(nom)) throw new Error('Nom de la tâche : lettres, chiffres, tiret, point et souligné seulement.');
  const u = cron.unitesSystemd(c, { nom, commande });
  const suivantes = cron.prochaines(c);
  const df = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'full', timeStyle: 'short' });
  return `<p class="ot-phrase">${esc(cron.decrireCron(c))}</p>` +
    titre('Prochaines exécutions') + (suivantes.length ? `<ul class="ot-liste">${suivantes.map((d) => `<li>${esc(df.format(d))}</li>`).join('')}</ul>` : note('Aucune dans les huit prochaines années : cette date n’existe pas.')) +
    titre('Avec cron') + blocCode(cron.ligneCrontab(c, commande), 'bash', 'crontab -e') +
    titre('Avec systemd') + blocCode(u.service, 'ini', `/etc/systemd/system/${nom}.service`) + blocCode(u.minuteur, 'ini', `/etc/systemd/system/${nom}.timer`) +
    blocCode(`systemctl daemon-reload\nsystemctl enable --now ${nom}.timer\nsystemctl list-timers ${nom}.timer`, 'bash') +
    note('Persistent=true rattrape une exécution manquée quand la machine était éteinte. Sans autre réglage, le service s’exécute en root.');
}

// ---------------------------------------------------------------- droits

function calculDroits(v) {
  const n = droits.lireDroits(v.droits);
  if (n === null) throw new Error('Indiquez des droits en chiffres (755, 2775) ou en lettres (rwxr-xr-x).');
  const x = droits.expliquerDroits(n);
  let html = fiche([['En chiffres', droits.octal(n)], ['En lettres', droits.symbolique(n)]]) +
    tableau(['Qui', 'Chiffre', 'Sur un fichier', 'Sur un dossier'], x.lignes.map((l) => [l.qui, String(l.chiffre), l.fichier, l.dossier])) +
    x.speciaux.map(note).join('') + x.alertes.map(alerte).join('') + blocCode(`chmod ${droits.octal(n)} fichier`, 'bash');
  if (String(v.umask).trim()) {
    const u = droits.appliquerUmask(v.umask);
    if (!u) throw new Error('Le masque umask s’écrit en chiffres de 0 à 7, par exemple 027.');
    html += titre(`Avec umask ${String(v.umask).trim()}`) + fiche([['Nouveau fichier', `${droits.octal(u.fichier)} (${droits.symbolique(u.fichier)})`], ['Nouveau dossier', `${droits.octal(u.dossier)} (${droits.symbolique(u.dossier)})`]]) +
      note('umask retire des droits : un fichier part de 666 et un dossier de 777.');
  }
  if (String(v.aclNom).trim()) {
    const a = droits.commandesAcl({ type: v.aclType, nom: v.aclNom.trim(), droits: v.aclDroits, chemin: String(v.aclChemin).trim() || '/srv/partage', recursif: v.aclRecursif, defaut: v.aclDefaut });
    html += titre('ACL') + blocCode(a.appliquer.join('\n'), 'bash', 'Accorder') + blocCode(a.verifier, 'bash', 'Vérifier') + blocCode(a.retirer.join('\n'), 'bash', 'Retirer') +
      note('Le masque de l’ACL limite les droits accordés : getfacl affiche « #effective » quand il en retire. Un X majuscule n’accorde l’exécution qu’aux dossiers et aux fichiers déjà exécutables.');
  }
  return html;
}

// ---------------------------------------------------------------- expressions régulières

let ouvrier = null;
/** Exécute la recherche à part et l'abandonne au bout de deux secondes. Sans « worker », calcul direct. */
function executerRegex(v) {
  ouvrier?.terminate();
  ouvrier = null;
  return new Promise((ok, ko) => {
    let w;
    const direct = () => {
      try {
        ok(chercher(v.regex, v.options, v.texte));
      } catch (err) {
        ko(err);
      }
    };
    try {
      w = ouvrier = new Worker((window.NETWIKI_ASSET_BASE || '../dist/') + 'regex-worker.js');
    } catch {
      return direct();
    }
    let fin;
    const minuter = () => (fin = setTimeout(() => {
      w.terminate();
      ko(new Error('Expression trop lente : arrêtée après deux secondes. Évitez les répétitions imbriquées comme (a+)+.'));
    }, 2000));
    w.onmessage = ({ data }) => {
      if (data.pret) return minuter(); // le démarrage du « worker » ne compte pas : il peut être long sur une machine chargée
      clearTimeout(fin);
      w.terminate();
      data.erreur ? ko(new Error(data.erreur)) : ok(data.lignes);
    };
    w.onerror = () => {
      clearTimeout(fin);
      w.terminate();
      direct();
    };
    w.postMessage({ regex: v.regex, options: v.options, texte: v.texte });
  });
}

async function calculRegex(v) {
  if (!v.regex) throw new Error('Écrivez une expression.');
  const lignes = await executerRegex(v);
  const total = lignes.reduce((n, l) => n + l.trouves.length, 0);
  const groupes = lignes.flatMap((l, i) => l.trouves.filter((t) => t.groupes.length).map((t) => ({ i, t })));
  return note(`${total} correspondance(s) sur ${lignes.filter((l) => l.trouves.length).length} ligne(s), pour ${lignes.length} ligne(s) lue(s).`) +
    `<pre class="ot-regex">${lignes.map(({ ligne, trouves }) => {
      let out = '';
      let i = 0;
      for (const t of trouves) {
        out += esc(ligne.slice(i, t.debut)) + `<mark>${esc(ligne.slice(t.debut, t.fin))}</mark>`;
        i = t.fin;
      }
      return `<span class="${trouves.length ? 'oui' : 'non'}">${out}${esc(ligne.slice(i)) || ' '}</span>`;
    }).join('')}</pre>` +
    (groupes.length ? titre('Groupes capturés') + tableau(['Ligne', 'Groupe', 'Valeur'], groupes.slice(0, 200).flatMap(({ i, t }) => t.groupes.map(([k, x]) => [String(i + 1), k, x]))) : '') +
    note('Syntaxe JavaScript, proche de PCRE. Différences courantes : un groupe nommé s’écrit (?P<nom>…) en Python et dans Fail2ban ; grep -E ne connaît ni \\d ni (?:…), grep -P oui.');
}

// ---------------------------------------------------------------- pare-feu

function calculParefeu(v) {
  const r = pare.lireRegle(v);
  const pf = pare.versPfsense(r);
  return (r.action === 'autoriser' ? note('Une règle qui autorise ne sert que si le reste est refusé : politique par défaut « drop », ou règle de refus placée après. Pensez aussi aux réponses des connexions déjà établies.') : alerte('Une règle de blocage trop large peut couper votre propre accès : gardez une console ouverte pendant l’essai.')) +
    titre('nftables') + blocCode(pare.versNftables(r), 'bash') +
    titre('iptables') + blocCode(pare.versIptables(r), 'bash') + note('-A ajoute la règle à la fin de la chaîne : une règle placée avant peut déjà avoir décidé.') +
    titre('pfSense') + (pf ? blocCode(pf, 'bash', 'easyrule, en SSH ou dans la console') : note('easyrule ne sait pas créer cette règle : saisissez-la dans l’interface web.')) +
    tableau(['Firewall › Rules', 'Valeur'], pare.champsPfsense(r)) +
    (r.sens === 'sortie' ? note('pfSense filtre le trafic à son entrée dans le pare-feu : pour limiter la sortie d’un réseau, placez la règle sur l’interface de ce réseau (LAN), pas sur WAN.') : '') +
    titre('Windows') + blocCode(pare.versWindows(r), 'powershell', 'PowerShell en administrateur');
}

// ---------------------------------------------------------------- RAID, transfert

function calculRaid(v) {
  const r = sto.calculerRaid({ niveau: v.niveau, disques: nombre(v.disques), groupes: nombre(v.groupes), tailleTo: nombre(v.taille), secours: nombre(v.secours || 0), debit: nombre(v.debit) });
  const pertes = r.garantis === 0 ? 'Aucune' : `${r.garantis} disque(s)${v.groupes > 1 ? ' par groupe' : ''}${r.maximum > r.garantis ? `, jusqu’à ${r.maximum} s’ils sont bien répartis` : ''}`;
  return `<p class="ot-phrase">${esc(sto.ecrireTaille(r.utile))} utiles</p>` + fiche([
    ['Capacité brute', sto.ecrireTaille(r.brut)],
    ['Rendement', `${nf(Math.round((r.utile / r.brut) * 100))} %`],
    ['Pannes supportées', pertes],
    ['Disques à acheter', nf(r.total)],
    r.remplissage > 0 && ['Perdu en remplissage RAIDZ', sto.ecrireTaille(r.remplissage)],
    r.reserve > 0 && ['Gardé libre par ZFS', sto.ecrireTaille(r.reserve)],
    r.reconstruction && ['Reconstruction d’un disque', `environ ${sto.ecrireDuree(r.reconstruction)}`],
  ]) + (r.garantis === 0 ? alerte('RAID 0 : la perte d’un seul disque efface toutes les données.') : '') + (r.garantis === 1 && nombre(v.taille) >= 8 ? alerte('Avec de gros disques, la reconstruction est longue et une seconde panne pendant ce temps fait tout perdre : préférez une double parité.') : '') +
    note(`Durée = taille du disque ÷ vitesse. ${r.zfs ? 'ZFS ne reconstruit que les données présentes : un volume à moitié plein va plus vite. ' : 'Comptez davantage si le volume est utilisé pendant ce temps. '}Calcul fait pour des disques identiques${r.parite ? ', des secteurs de 4 Kio et des blocs de 128 Kio' : ''}. Un RAID ne remplace pas une sauvegarde.`);
}

function calculTransfert(v) {
  const o = sto.enOctets(nombre(v.taille), v.unite);
  const debit = nombre(v.debit) * (v.debitUnite === 'Gbit' ? 1000 : v.debitUnite === 'Mo' ? 8 : 1);
  const rendement = nombre(v.rendement);
  const s = sto.dureeTransfert(o, debit, rendement);
  let html = `<p class="ot-phrase">${esc(sto.ecrireDuree(s))}</p>` + fiche([['Taille', sto.ecrireTaille(o)], ['Débit utile', `${nf(Math.round((debit * rendement) / 8) / 100)} Mo/s`]]);
  const h = nombre(v.fenetre);
  if (h > 0) html += (s > h * 3600 ? alerte(`Ne tient pas dans ${nf(h)} h : il faudrait un lien d’au moins ${nf(Math.ceil(sto.debitNecessaire(o, h, rendement)))} Mbit/s.`) : note(`Tient dans la fenêtre de ${nf(h)} h.`));
  const completes = nombre(v.completes || 0);
  const incr = nombre(v.incr || 0);
  if (completes || incr) {
    const modif = nombre(v.modif || 0);
    html += titre('Place pour les sauvegardes') + fiche([
      ['À prévoir', sto.ecrireTaille(sto.espaceSauvegarde(o, { completes, incr, modif, reduction: nombre(v.reduction || 0) }))],
      incr > 0 && modif > 0 && ['Durée d’une incrémentale', sto.ecrireDuree(sto.dureeTransfert(o * (modif / 100), debit, rendement))],
    ]);
  }
  return html + note('Un octet vaut 8 bits : 1 Gbit/s donne au mieux 125 Mo/s. Les en-têtes réseau, le chiffrement et les petits fichiers font baisser le débit réel ; mesurez-le avec iPerf3.');
}

// ---------------------------------------------------------------- certificats

function calculCertificat(v) {
  const cleVue = /-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(v.pem);
  const certs = cert.lirePem(v.pem);
  const ch = cert.verifierChaine(certs);
  const jours = Math.floor((ch.suite[0].fin - Date.now()) / 864e5);
  return (cleVue ? alerte('Ce texte contient aussi une clé privée. Elle n’est ni lue, ni enregistrée, ni envoyée, mais ne la collez jamais ailleurs.') : '') +
    `<p class="ot-phrase">${jours < 0 ? 'Certificat expiré' : `Encore ${nf(jours)} jour(s) de validité`}</p>` +
    ch.problemes.map(alerte).join('') +
    note(ch.complete ? 'La chaîne va jusqu’à une racine autosignée. Un serveur n’a pas besoin d’envoyer la racine.' : `Le certificat suivant de la chaîne n’est pas fourni : ${ch.manquant}.`) +
    [...ch.suite, ...ch.reste].map((c, i) => titre(`${i + 1}. ${cert.ecrireNom(c.sujet)}`) + fiche([
      ['Émis par', cert.ecrireNom(c.emetteur)],
      ['Valable du', formatDate(c.debut)],
      ['Valable jusqu’au', formatDate(c.fin)],
      c.noms.length > 0 && ['Noms alternatifs (SAN)', c.noms.join(', ')],
      ['Rôle', c.ac ? 'Autorité de certification' : 'Certificat final'],
      ['Clé', c.typeCle],
      ['Signature', c.signature],
      c.usages.length > 0 && ['Usages', c.usages.join(', ')],
      c.etendus.length > 0 && ['Usages étendus', c.etendus.join(', ')],
      ['Numéro de série', c.serie],
    ])).join('') +
    note('La chaîne est reconstituée d’après les noms. Les signatures et la révocation ne sont pas contrôlées : pour cela, utilisez openssl verify.');
}

// ---------------------------------------------------------------- commandes et erreurs

let reference = null; // { pages, ref } : reconstruit seulement si le contenu change
let erreurs = null;
const pagesActuelles = () => [...store.pages.values()];
export function invaliderReferences() {
  reference = null;
  erreurs = null;
}

/** Explication d'un bloc : chaque morceau se touche pour retrouver son rôle. */
export function expliquerHtml(code, lang) {
  reference ||= construireReference(pagesActuelles());
  const ps = estPowerShell(lang) || (!lang && /^\s*[A-Z][a-z]+-[A-Z]\w+/m.test(code));
  const lignes = lignesCommandes(code, ps);
  if (!lignes.length) return note('Aucune commande à expliquer dans ce texte.');
  const morceaux = lignes.slice(0, 40).map((l) => expliquer(l, reference, ps ? 'powershell' : 'bash'));
  return morceaux.map((m, i) => `<div class="ex-ligne"><div class="ex-jetons">${m.map((x, k) => `<button type="button" class="ex-j ${x.genre} ${x.risque ? 'risque' : ''}" data-ex="${i}-${k}">${esc(x.t)}</button>`).join(' ')}</div>
    <dl class="ex-roles">${m.map((x, k) => `<div class="${x.genre} ${x.risque ? 'risque' : ''}" data-role="${i}-${k}"><dt>${esc(x.t)}</dt><dd>${esc(x.role)}${x.path ? ` <a data-page="${esc(x.path)}">Fiche complète</a>` : ''}</dd></div>`).join('')}</dl></div>`).join('') +
    (lignes.length > 40 ? note('Seules les 40 premières commandes sont expliquées.') : '');
}

/** Lien entre un morceau de commande et sa ligne d'explication (clic, clavier ou survol). */
export function brancherExplication(root) {
  const montrer = (e) => {
    const b = e.target.closest?.('.ex-j');
    if (!b) return;
    const l = b.closest('.ex-ligne');
    l.querySelectorAll('.on').forEach((x) => x.classList.remove('on'));
    b.classList.add('on');
    const r = l.querySelector(`[data-role="${b.dataset.ex}"]`);
    r.classList.add('on');
    if (e.type === 'click') r.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  };
  root.addEventListener('click', montrer);
  root.addEventListener('mouseover', montrer);
}

function calculExplication(v) {
  const lang = v.shell === 'auto' ? '' : v.shell;
  const ps = lang === 'powershell' || (!lang && /^\s*[A-Z][a-z]+-[A-Z]\w+/m.test(v.commande));
  const l = ps ? 'powershell' : 'bash';
  const r = retourArriere(v.commande, l);
  return risques(v.commande, l).map((x) => alerte(`${x.type} : ${x.detail}.`)).join('') + expliquerHtml(v.commande, l) +
    (r ? titre('Revenir en arrière') + r.notes.map(note).join('') + r.commandes.map((c) => (c.note ? note(c.note) : '') + blocCode(c.commande, l)).join('') : '');
}

const sansBalises = (t) => t.replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (_, a, b) => b || a).replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[`*]/g, '');

function calculErreur(v) {
  erreurs ||= indexErreurs(pagesActuelles());
  const res = chercherErreur(v.message, erreurs);
  if (!res.length) return note('Aucun article n’explique ce message. Essayez avec la ligne qui contient « error », « failed » ou « denied », sans le reste du journal.') + `<button class="btn" data-act="search">${icon('search', 16)}Chercher dans tout le wiki</button>`;
  return res.map((r) => {
    const p = store.pages.get(r.path);
    return `<section class="er-cas"><h3>${esc(sansBalises(r.message))}</h3>${fiche(r.colonnes.filter(([, x]) => x).map(([k, x]) => [k, sansBalises(x)]))}
      <a class="er-lien" data-page="${esc(r.path)}" data-repere="${esc(sansBalises(r.message))}">${icon('book-open', 15)}<span>${esc(p.title)}<small>${esc(crumbText(p))}</small></span></a></section>`;
  }).join('');
}

// ---------------------------------------------------------------- registre

const choix = (id, label, options, defaut) => ({ id, label, type: 'choix', options, defaut: defaut ?? options[0][0] });
const FREQUENCES = [['*/15 * * * *', 'Toutes les 15 min'], ['0 * * * *', 'Chaque heure'], ['30 2 * * *', 'Chaque nuit'], ['0 8 * * 1-5', 'Jours ouvrés'], ['0 3 * * 0', 'Chaque dimanche'], ['0 4 1 * *', 'Chaque mois']];

export const OUTILS = [
  { id: 'erreur', titre: 'Trouver une erreur', desc: 'Collez un message : l’article qui l’explique s’affiche, avec la cause et la solution.', icon: 'bug', mots: 'message panne depannage log journal', prive: true, invite: 'Collez une ou plusieurs lignes d’un journal ou d’un terminal.',
    champs: [{ id: 'message', label: 'Message d’erreur', type: 'texte', defaut: '', placeholder: 'bind() to 0.0.0.0:80 failed (98: Address already in use)', mono: true, large: true }], calculer: calculErreur },
  { id: 'expliquer', titre: 'Expliquer une commande', desc: 'Chaque morceau d’une commande trouvée ailleurs, avec ses dangers.', icon: 'circle-help', mots: 'option shell bash powershell comprendre', prive: true, invite: 'Collez une commande. Elle n’est jamais exécutée.',
    champs: [{ id: 'commande', label: 'Commande', type: 'texte', defaut: '', placeholder: 'tar -xzf sauvegarde.tar.gz -C /tmp/restauration', mono: true, large: true }, choix('shell', 'Langage', [['auto', 'Reconnaître'], ['bash', 'Linux ou macOS'], ['powershell', 'PowerShell']])], calculer: calculExplication },
  { id: 'sous-reseaux', titre: 'Calculateur de sous-réseaux', desc: 'IPv4 et IPv6 : réseau, masque, plage, découpage et détail du calcul.', icon: 'network', mots: 'cidr masque vlsm ip',
    champs: [{ id: 'reseau', label: 'Adresse et longueur', defaut: '10.0.20.5/22' }, { id: 'vers', label: 'Découper en (facultatif)', placeholder: '/24', defaut: '' }], calculer: calculSousReseau },
  { id: 'plan-adressage', titre: 'Plan d’adressage', desc: 'Un bloc par site, un sous-réseau par VLAN, sans chevauchement.', icon: 'table', mots: 'vlan site ip vlsm',
    champs: [{ id: 'base', label: 'Réseau de départ', defaut: '10.0.0.0/16' }, { id: 'marge', label: 'Croissance prévue (%)', defaut: '20', num: true }, { id: 'sites', label: 'Sites, un par ligne', type: 'texte', defaut: 'Siège\nAgence Lyon' }, { id: 'vlans', label: 'VLAN : numéro, nom, machines', type: 'texte', defaut: '10 Postes 120\n20 Serveurs 30\n30 Téléphones 60\n40 Imprimantes 10\n99 Administration 12' }], calculer: calculPlan },
  { id: 'planification', titre: 'Tâche cron et minuteur systemd', desc: 'L’expression traduite en phrase, les prochaines exécutions et les fichiers prêts.', icon: 'calendar-clock', mots: 'crontab timer oncalendar planifier',
    champs: [{ id: 'expression', label: 'Expression cron', defaut: '30 2 * * *', raccourcis: FREQUENCES, mono: true }, { id: 'commande', label: 'Commande', defaut: '/usr/local/bin/sauvegarde.sh', mono: true }, { id: 'nom', label: 'Nom de la tâche', defaut: 'sauvegarde' }], calculer: calculCron },
  { id: 'droits', titre: 'Droits Linux', desc: 'chmod, umask et ACL, expliqués en clair.', icon: 'lock', mots: 'chmod permissions setfacl octal',
    champs: [{ id: 'droits', label: 'Droits', defaut: '750', mono: true, raccourcis: [['644', '644'], ['755', '755'], ['600', '600'], ['2775', '2775'], ['1777', '1777']] }, { id: 'umask', label: 'umask (facultatif)', defaut: '027', mono: true },
      choix('aclType', 'ACL pour', [['u', 'Un utilisateur'], ['g', 'Un groupe']]), { id: 'aclNom', label: 'Son nom (facultatif)', defaut: '', placeholder: 'alice' }, choix('aclDroits', 'Droits de l’ACL', [['r-X', 'Lire'], ['rwX', 'Lire et modifier'], ['---', 'Aucun']]), { id: 'aclChemin', label: 'Dossier ou fichier', defaut: '/srv/partage', mono: true }, { id: 'aclRecursif', label: 'Avec tout le contenu', type: 'case', defaut: true }, { id: 'aclDefaut', label: 'Aussi pour les futurs fichiers', type: 'case', defaut: true }], calculer: calculDroits },
  { id: 'regex', titre: 'Testeur d’expressions régulières', desc: 'Essai en direct sur des lignes de journal, avec les groupes capturés.', icon: 'regex', mots: 'regexp grep fail2ban journal log',
    champs: [{ id: 'exemple', label: 'Partir d’un exemple', type: 'exemples' }, { id: 'regex', label: 'Expression', defaut: EXEMPLES[0].regex, mono: true, large: true }, { id: 'options', label: 'Options : i, u, s', defaut: '', mono: true }, { id: 'texte', label: 'Lignes à analyser', type: 'texte', defaut: EXEMPLES[0].texte, mono: true, large: true }], calculer: calculRegex },
  { id: 'parefeu', titre: 'Règles de pare-feu', desc: 'La même règle pour nftables, iptables, pfSense et Windows.', icon: 'brick-wall', mots: 'firewall nft netfilter port bloquer autoriser',
    champs: [choix('action', 'Action', [['autoriser', 'Autoriser'], ['bloquer', 'Bloquer']]), choix('sens', 'Sens', [['entree', 'Vers cette machine'], ['sortie', 'Depuis cette machine']]), choix('proto', 'Protocole', [['tcp', 'TCP'], ['udp', 'UDP'], ['icmp', 'ICMP (ping)'], ['tous', 'Tous']]), { id: 'ports', label: 'Ports de destination', defaut: '443', placeholder: '80, 443, 8000-8010' }, { id: 'source', label: 'Source (vide : partout)', defaut: '10.0.20.0/24' }, { id: 'destination', label: 'Destination (vide : partout)', defaut: '' }, { id: 'interfaceLinux', label: 'Interface Linux (facultatif)', defaut: '', placeholder: 'eth0' }, { id: 'interfacePf', label: 'Interface pfSense', defaut: 'lan' }, { id: 'nom', label: 'Description', defaut: 'Acces web interne' }], calculer: calculParefeu },
  { id: 'raid', titre: 'Calculateur RAID et ZFS', desc: 'Place utile, pannes supportées et temps de reconstruction.', icon: 'hard-drive', mots: 'raidz disque stockage mdadm',
    champs: [choix('niveau', 'Niveau', Object.entries(sto.NIVEAUX).map(([k, n]) => [k, n.nom]), 'raid6'), { id: 'disques', label: 'Disques par groupe', defaut: '6', num: true }, { id: 'groupes', label: 'Nombre de groupes', defaut: '1', num: true }, { id: 'taille', label: 'Taille d’un disque (To)', defaut: '8', num: true }, { id: 'secours', label: 'Disques de secours', defaut: '1', num: true }, { id: 'debit', label: 'Vitesse de reconstruction (Mo/s)', defaut: '150', num: true }], calculer: calculRaid },
  { id: 'transfert', titre: 'Temps de transfert et de sauvegarde', desc: 'Durée d’une copie, fenêtre de sauvegarde et place à prévoir.', icon: 'timer', mots: 'debit bande passante backup copie',
    champs: [{ id: 'taille', label: 'Taille', defaut: '2', num: true }, choix('unite', 'Unité', ['To', 'Go', 'Mo', 'Tio', 'Gio', 'Mio'].map((x) => [x, x])), { id: 'debit', label: 'Débit', defaut: '1', num: true }, choix('debitUnite', 'Unité du débit', [['Gbit', 'Gbit/s'], ['Mbit', 'Mbit/s'], ['Mo', 'Mo/s']]), { id: 'rendement', label: 'Part utilisable (%)', defaut: '80', num: true }, { id: 'fenetre', label: 'Fenêtre disponible (h)', defaut: '8', num: true }, { id: 'completes', label: 'Sauvegardes complètes gardées', defaut: '4', num: true }, { id: 'incr', label: 'Incrémentales gardées', defaut: '24', num: true }, { id: 'modif', label: 'Données modifiées par incrémentale (%)', defaut: '3', num: true }, { id: 'reduction', label: 'Gain de compression (%)', defaut: '30', num: true }], calculer: calculTransfert },
  { id: 'certificat', titre: 'Lecteur de certificat', desc: 'Dates, noms et chaîne d’un certificat, sans rien envoyer.', icon: 'file-badge', mots: 'tls ssl x509 pem openssl expiration', prive: true, invite: 'Collez un certificat : il commence par « -----BEGIN CERTIFICATE----- ».',
    champs: [{ id: 'pem', label: 'Certificat au format PEM, avec sa chaîne si vous l’avez', type: 'texte', defaut: '', placeholder: '-----BEGIN CERTIFICATE-----', mono: true, large: true, fichier: '.pem,.crt,.cer' }], calculer: calculCertificat },
];

/** Groupes de la page « Outils », dans l'ordre d'affichage. */
const GROUPES = [
  ['Choisir', 'compass', ['choix', 'comparateur', 'ports', 'compose', 'liens', 'versions']],
  ['Dépanner', 'bug', ['erreur', 'expliquer']],
  ['Apprendre', 'graduation-cap', ['parcours', 'glossaire', 'revision', 'marques']],
  ['Écrire', 'pencil', ['modeles', 'recherches']],
  ['Calculer', 'calculator', OUTILS.map((o) => o.id).filter((id) => id !== 'erreur' && id !== 'expliquer')],
];
OUTILS.push(
  ...OUTILS_SAVOIR,
  { id: 'liens', titre: 'Carte des liens', desc: 'Ce dont un service a besoin, et ce qui a besoin de lui.', icon: 'waypoints', mots: 'dependance prerequis graphe relation', rendre: rendreLiens },
  { id: 'versions', titre: 'Changer de version', desc: 'Versions maintenues, fins de support et changements à lire avant une mise à jour.', icon: 'calendar-clock', mots: 'eol fin support mise jour migration notes', rendre: rendreVersions },
  { id: 'glossaire', titre: 'Glossaire', desc: 'Le sens des sigles, en une phrase.', icon: 'book-a', mots: 'sigle acronyme abreviation definition dictionnaire signification', rendre: rendreGlossaire },
  { id: 'modeles', titre: 'Modèles à imprimer', desc: 'Plan de sauvegarde, plan de reprise, fiche de recette.', icon: 'printer', mots: 'document pra pca sauvegarde reprise recette formulaire papier', rendre: rendreModeles },
  { id: 'recherches', titre: 'Recherches sans résultat', desc: 'Ce que vous avez cherché sans le trouver, pour savoir quoi écrire.', icon: 'search-x', mots: 'manque absent article ecrire', rendre: rendreRecherches },
  { id: 'marques', titre: 'Mes notes et surlignages', desc: 'Tout ce que vous avez noté ou surligné, au même endroit.', icon: 'highlighter', mots: 'note surligner passage marque', rendre: rendreMarques },
);

export const outil = (id) => OUTILS.find((o) => o.id === id);

const carte = (o) => `<div class="card" data-outil="${o.id}" tabindex="0" role="link"><div class="card-icon">${icon(o.icon, 21)}</div><h4>${esc(o.titre)}</h4><p>${esc(o.desc)}</p></div>`;
export const cartesOutils = (liste = OUTILS) => `<div class="cards">${liste.map(carte).join('')}</div>`;

export function renderOutils(view) {
  view.innerHTML = `<div class="home ot-page"><header class="ot-tete"><h1>Outils</h1><p>Tout est calculé sur votre appareil. Rien n’est envoyé.</p></header>
    ${GROUPES.map(([nom, ic, ids]) => `<div class="section-title"><span class="tint">${icon(ic, 16)}</span>${nom}</div>${cartesOutils(ids.map(outil))}`).join('')}</div>`;
}

function champHtml(c, v) {
  const id = `ot-${c.id}`;
  const cls = `input${c.mono ? ' mono' : ''}`;
  let html;
  if (c.type === 'case') return `<label class="ot-case"><input type="checkbox" id="${id}" ${v ? 'checked' : ''}><span>${esc(c.label)}</span></label>`;
  if (c.type === 'choix') html = `<select class="input" id="${id}">${c.options.map(([k, t]) => `<option value="${esc(k)}" ${k === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>`;
  else if (c.type === 'exemples') html = `<div class="ot-raccourcis">${EXEMPLES.map((e) => `<button type="button" class="chip" data-exemple="${e.id}">${esc(e.nom)}</button>`).join('')}</div>`;
  else if (c.type === 'texte') html = `<textarea class="${cls}" id="${id}" rows="6" spellcheck="false" placeholder="${esc(c.placeholder || '')}">${esc(v)}</textarea>`;
  else html = `<input class="${cls}" id="${id}" value="${esc(v)}" placeholder="${esc(c.placeholder || '')}" spellcheck="false" autocapitalize="off" autocomplete="off" ${c.num ? 'inputmode="decimal"' : ''}>`;
  if (c.raccourcis) html += `<div class="ot-raccourcis">${c.raccourcis.map(([k, t]) => `<button type="button" class="chip" data-pour="${c.id}" data-valeur="${esc(k)}">${esc(t)}</button>`).join('')}</div>`;
  if (c.fichier) html += `<label class="btn sm ot-fichier">${icon('file-up', 15)}Choisir un fichier<input type="file" accept="${c.fichier}" data-fichier="${c.id}"></label>`;
  return `<div class="field ${c.large || c.type === 'exemples' ? 'large' : ''}"><label for="${id}">${esc(c.label)}</label>${html}</div>`;
}

export function renderOutil(view, o) {
  if (o.rendre) {
    view.innerHTML = `<div class="home ot-page"><nav class="crumbs"><a data-act="outils">Outils</a></nav>
      <header class="ot-tete"><h1>${esc(o.titre)}</h1><p>${esc(o.desc)}</p></header><div class="ot-zone"></div></div>`;
    return o.rendre($('.ot-zone', view));
  }
  const gardees = (!o.prive && state.settings.outils?.[o.id]) || {};
  const valeur = (c) => gardees[c.id] ?? c.defaut;
  const champs = o.champs.filter((c) => c.type !== 'exemples');
  view.innerHTML = `<div class="home ot-page">
    <nav class="crumbs"><a data-act="outils">Outils</a></nav>
    <header class="ot-tete"><h1>${esc(o.titre)}</h1><p>${esc(o.desc)}</p></header>
    <div class="ot-champs">${o.champs.map((c) => champHtml(c, valeur(c))).join('')}</div>
    <div class="ot-resultat md" id="ot-resultat" aria-live="polite"></div></div>`;
  const sortie = $('#ot-resultat', view);
  const lire = () => Object.fromEntries(champs.map((c) => [c.id, c.type === 'case' ? $(`#ot-${c.id}`, view).checked : $(`#ot-${c.id}`, view).value]));
  let tour = 0;
  const calculer = async () => {
    const n = ++tour;
    const v = lire();
    if (!o.prive) actions.saveSettings({ outils: { ...state.settings.outils, [o.id]: v } });
    let html;
    try {
      html = o.prive && !String(v[champs[0].id]).trim() ? note(o.invite) : await o.calculer(v);
    } catch (err) {
      html = alerte(err.message || String(err));
    }
    if (n !== tour || !sortie.isConnected) return; // une saisie plus récente est en cours
    sortie.innerHTML = html;
    wireContent(sortie);
  };
  brancherExplication(sortie);
  const bientot = debounce(calculer, 200);
  const zone = $('.ot-champs', view);
  zone.addEventListener('input', bientot);
  zone.addEventListener('change', async (e) => {
    const f = e.target.dataset.fichier && e.target.files?.[0];
    if (!f) return;
    if (f.size > 1e6) return void (sortie.innerHTML = alerte('Fichier trop gros pour un certificat.'));
    const b = new Uint8Array(await f.arrayBuffer());
    // Un fichier .cer ou .crt peut être binaire (DER) : on le convertit en PEM.
    const pem = b[0] === 0x30 ? `-----BEGIN CERTIFICATE-----\n${btoa(String.fromCharCode(...b)).replace(/(.{64})/g, '$1\n')}\n-----END CERTIFICATE-----` : new TextDecoder().decode(b);
    $(`#ot-${e.target.dataset.fichier}`, view).value = pem;
    e.target.value = '';
    calculer();
  });
  zone.addEventListener('click', (e) => {
    const b = e.target.closest('button.chip');
    if (!b) return;
    const ex = EXEMPLES.find((x) => x.id === b.dataset.exemple);
    if (ex) for (const k of ['regex', 'options', 'texte']) $(`#ot-${k}`, view).value = ex[k];
    else $(`#ot-${b.dataset.pour}`, view).value = b.dataset.valeur;
    calculer();
  });
  calculer();
}
