// Tâches planifiées : lecture d'une expression cron, traduction en phrase, conversion en minuteur systemd.
// Syntaxe : crontab(5) de cronie et systemd.time(7).
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const J3 = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const M3 = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const CHAMPS = [
  { nom: 'minutes', min: 0, max: 59 },
  { nom: 'heures', min: 0, max: 23 },
  { nom: 'jour du mois', min: 1, max: 31 },
  { nom: 'mois', min: 1, max: 12, noms: M3, base: 1 },
  { nom: 'jour de la semaine', min: 0, max: 7, noms: J3, base: 0 },
];
export const RACCOURCIS = { '@yearly': '0 0 1 1 *', '@annually': '0 0 1 1 *', '@monthly': '0 0 1 * *', '@weekly': '0 0 * * 0', '@daily': '0 0 * * *', '@midnight': '0 0 * * *', '@hourly': '0 * * * *' };

function lireChamp(texte, c) {
  const erreur = () => new Error(`Champ « ${c.nom} » non compris : ${texte}`);
  const nombre = (t) => {
    const i = c.noms ? c.noms.indexOf(t.toLowerCase()) : -1;
    if (i >= 0) return i + c.base;
    if (!/^\d+$/.test(t) || +t < c.min || +t > c.max) throw erreur();
    return +t;
  };
  if (texte.includes('~')) throw new Error('Le tirage au sort « ~ » n’existe que dans certaines versions de cron : il n’est pas pris en charge ici.');
  const valeurs = new Set();
  for (const morceau of texte.split(',')) {
    const m = /^(\*|[a-z0-9]+)(?:-([a-z0-9]+))?(?:\/(\d+))?$/i.exec(morceau);
    if (!m || (m[1] === '*' && m[2]) || (m[3] !== undefined && (+m[3] < 1 || (m[1] !== '*' && !m[2])))) throw erreur();
    const a = m[1] === '*' ? c.min : nombre(m[1]);
    const b = m[1] === '*' ? (c.max === 7 ? 6 : c.max) : m[2] ? nombre(m[2]) : a;
    if (b < a) throw erreur();
    for (let i = a; i <= b; i += +(m[3] || 1)) valeurs.add(c.max === 7 ? i % 7 : i);
  }
  return { valeurs: [...valeurs].sort((x, y) => x - y), etoile: texte.includes('*'), tout: valeurs.size === (c.max === 7 ? 7 : c.max - c.min + 1) };
}

/** Expression à cinq champs (ou raccourci @daily…) → { minutes, heures, jours, mois, semaine, texte }. */
export function lireCron(texte) {
  const brut = String(texte || '').trim().replace(/\s+/g, ' ');
  if (brut.toLowerCase() === '@reboot') throw new Error('« @reboot » s’exécute au démarrage du service cron et n’a pas d’horaire.');
  const e = RACCOURCIS[brut.toLowerCase()] || brut;
  const champs = e.split(' ');
  if (champs.length !== 5) throw new Error('Une expression cron compte cinq champs : minute, heure, jour du mois, mois, jour de la semaine.');
  const [minutes, heures, jours, mois, semaine] = champs.map((t, i) => lireChamp(t, CHAMPS[i]));
  return { minutes, heures, jours, mois, semaine, texte: e };
}

const deux = (n) => String(n).padStart(2, '0');
const liste = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} et ${a.at(-1)}`);

/** Pas régulier qui couvre tout le champ (0, 15, 30, 45 → 15), sinon 0. */
function pas(v, min, max) {
  if (v.length < 2 || v[0] !== min) return 0;
  const p = v[1] - v[0];
  return p > 1 && v.every((x, i) => x === min + i * p) && v.at(-1) + p > max ? p : 0;
}

/** Suite continue d'au moins trois valeurs → [début, fin], sinon null. */
const suite = (v) => (v.length > 2 && v.at(-1) - v[0] === v.length - 1 ? [v[0], v.at(-1)] : null);

/** Phrase française qui dit quand la tâche s'exécute. */
export function decrireCron(c) {
  const m = c.minutes.valeurs;
  const h = c.heures.valeurs;
  let quand;
  const pm = pas(m, 0, 59);
  const ph = pas(h, 0, 23);
  const sh = suite(h);
  const heures = c.heures.tout ? '' : ph && 24 % ph === 0 ? `une heure sur ${ph} (${h.map((x) => x + ' h').join(', ')})` : sh ? `pendant les heures de ${sh[0]} h à ${sh[1]} h` : `pendant ${h.length > 1 ? 'les heures' : 'l’heure'} de ${liste(h.map((x) => x + ' h'))}`;
  if (c.minutes.tout) quand = 'toutes les minutes' + (heures ? `, ${heures}` : '');
  else if (pm) quand = (60 % pm === 0 ? `toutes les ${pm} minutes` : `aux minutes ${liste(m)} de chaque heure`) + (heures ? `, ${heures}` : '');
  else if (c.heures.tout) quand = m.length === 1 && m[0] === 0 ? 'au début de chaque heure' : `${m.length > 1 ? 'aux minutes' : 'à la minute'} ${liste(m)} de chaque heure`;
  else if (m.length * h.length <= 8) quand = `à ${liste(h.flatMap((x) => m.map((y) => `${x} h ${deux(y)}`)))}`;
  else if (sh && m.length === 1) quand = `toutes les heures de ${sh[0]} h ${deux(m[0])} à ${sh[1]} h ${deux(m[0])}`;
  else quand = `${m.length > 1 ? 'aux minutes' : 'à la minute'} ${liste(m)}, ${heures}`;

  const s = c.semaine.valeurs;
  const jours = c.jours.valeurs;
  const semaine = s.join() === '1,2,3,4,5' ? 'du lundi au vendredi' : s.join() === '0,6' ? 'le samedi et le dimanche' : liste([...s].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((x) => 'le ' + JOURS[x]));
  const sj = suite(jours);
  const dates = sj ? `du ${sj[0] === 1 ? '1er' : sj[0]} au ${sj[1]} du mois` : `${jours.length > 1 ? 'les' : 'le'} ${liste(jours.map((x) => (x === 1 ? '1er' : x)))} du mois`;
  let jour;
  if (c.semaine.tout && c.jours.tout) jour = 'tous les jours';
  else if (c.semaine.tout) jour = dates;
  else if (c.jours.tout) jour = semaine;
  // Règle de cron : deux champs de jour limités, sans astérisque → l'un OU l'autre suffit.
  else jour = c.jours.etoile || c.semaine.etoile ? `${semaine}, seulement si la date tombe ${dates}` : `${dates}, et aussi ${semaine}`;
  const mois = c.mois.tout ? '' : `, en ${liste(c.mois.valeurs.map((x) => MOIS[x - 1]))}`;
  const phrase = `${quand}, ${jour}${mois}`;
  return phrase[0].toUpperCase() + phrase.slice(1) + '.';
}

const jourOk = (c, d) => {
  const a = c.jours.valeurs.includes(d.getDate());
  const b = c.semaine.valeurs.includes(d.getDay());
  return c.jours.etoile || c.semaine.etoile ? a && b : a || b;
};

/** Prochaines exécutions (heure locale), au plus `n`, cherchées sur huit ans (29 février compris). */
export function prochaines(c, n = 5, depuis = new Date()) {
  const out = [];
  const d = new Date(depuis.getFullYear(), depuis.getMonth(), depuis.getDate());
  for (let i = 0; i < 366 * 8 && out.length < n; i++, d.setDate(d.getDate() + 1)) {
    if (!c.mois.valeurs.includes(d.getMonth() + 1) || !jourOk(c, d)) continue;
    for (const h of c.heures.valeurs)
      for (const m of c.minutes.valeurs) {
        const t = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m);
        // Heure sautée au passage à l'heure d'été : cron n'exécute pas la tâche.
        if (t.getHours() === h && t > depuis && out.length < n) out.push(t);
      }
  }
  return out;
}

/** Expressions OnCalendar= équivalentes (deux lignes quand cron applique « jour du mois OU jour de semaine »). */
export function versOnCalendar(c) {
  const ecrire = (ch, min, max) => {
    if (ch.tout) return '*';
    const p = pas(ch.valeurs, min, max);
    return p ? `${deux(min)}/${p}` : ch.valeurs.map(deux).join(',');
  };
  const s = c.semaine.tout ? '' : c.semaine.valeurs.map((x) => J3[x][0].toUpperCase() + J3[x].slice(1)).join(',').replace('Mon,Tue,Wed,Thu,Fri', 'Mon..Fri') + ' ';
  const mois = ecrire(c.mois, 1, 12);
  const jours = ecrire(c.jours, 1, 31);
  const heure = `${ecrire(c.heures, 0, 23)}:${ecrire(c.minutes, 0, 59)}:00`;
  if (s && jours !== '*' && !c.jours.etoile && !c.semaine.etoile) return [`*-${mois}-${jours} ${heure}`, `${s}*-${mois}-* ${heure}`];
  return [`${s}*-${mois}-${jours} ${heure}`];
}

/** Ligne de crontab : un « % » non protégé y vaut un retour à la ligne. */
export const ligneCrontab = (c, commande) => `${c.texte} ${commande.replace(/(?<!\\)%/g, '\\%')}`;

/** Unités systemd équivalentes : { service, minuteur }. */
export function unitesSystemd(c, { nom, commande, utilisateur = '' }) {
  // Dans ExecStart=, « % » et « $ » sont interprétés par systemd et l'antislash introduit un caractère spécial.
  const protegee = commande.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/%/g, '%%').replace(/\$/g, '$$$$');
  return {
    service: `[Unit]\nDescription=${nom}\n\n[Service]\nType=oneshot\n${utilisateur ? `User=${utilisateur}\n` : ''}ExecStart=/bin/sh -c '${protegee}'\n`,
    minuteur: `[Unit]\nDescription=Minuteur de ${nom}\n\n[Timer]\n${versOnCalendar(c).map((x) => `OnCalendar=${x}\n`).join('')}Persistent=true\n\n[Install]\nWantedBy=timers.target\n`,
  };
}
