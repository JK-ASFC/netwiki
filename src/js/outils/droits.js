// Droits Linux : octal, écriture symbolique, umask et ACL POSIX (chmod(1), umask(2), setfacl(1)).
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

/** « 755 », « 2775 » ou « rwxr-xr-x » → nombre, ou null. */
export function lireDroits(texte) {
  const s = String(texte || '').trim();
  if (/^[0-7]{3,4}$/.test(s)) return parseInt(s, 8);
  const m = /^[-dlbcps]?((?:[r-][w-][xsStT-]){3})[.+@]?$/.exec(s);
  if (!m) return null;
  let n = 0;
  for (let i = 0; i < 3; i++) {
    const [r, w, x] = m[1].slice(i * 3, i * 3 + 3);
    if (/[tT]/.test(x) !== (i === 2) && /[sStT]/.test(x)) return null; // s : propriétaire et groupe ; t : autres
    n |= ((r === 'r' ? 4 : 0) | (w === 'w' ? 2 : 0) | (/[xst]/.test(x) ? 1 : 0)) << (6 - 3 * i);
    if (/[sStT]/.test(x)) n |= [0o4000, 0o2000, 0o1000][i];
  }
  return n;
}

export const octal = (n) => n.toString(8).padStart(3, '0');

export function symbolique(n) {
  const bit = (d, special, lettre) => {
    const x = (n >> d) & 1;
    return n & special ? (x ? lettre : lettre.toUpperCase()) : x ? 'x' : '-';
  };
  const rw = (d) => ((n >> (d + 2)) & 1 ? 'r' : '-') + ((n >> (d + 1)) & 1 ? 'w' : '-');
  return rw(6) + bit(6, 0o4000, 's') + rw(3) + bit(3, 0o2000, 's') + rw(0) + bit(0, 0o1000, 't');
}

const permis = (n, dossier) => {
  const v = [n & 4 ? (dossier ? 'lister' : 'lire') : '', n & 2 ? (dossier ? 'créer et supprimer' : 'modifier') : '', n & 1 ? (dossier ? 'entrer' : 'exécuter') : ''].filter(Boolean);
  return v.length ? v.join(', ') : 'aucun droit';
};

/** Explication en français, pour un fichier et pour un dossier. */
export function expliquerDroits(n) {
  const lignes = [['Propriétaire', 6], ['Groupe', 3], ['Autres', 0]].map(([qui, d]) => ({ qui, chiffre: (n >> d) & 7, fichier: permis((n >> d) & 7, false), dossier: permis((n >> d) & 7, true) }));
  const speciaux = [];
  if (n & 0o4000) speciaux.push('setuid : le programme s’exécute avec l’identité du propriétaire du fichier.');
  if (n & 0o2000) speciaux.push('setgid : le programme s’exécute avec le groupe du fichier ; dans un dossier, les nouveaux fichiers héritent de son groupe.');
  if (n & 0o1000) speciaux.push('Sticky bit : dans ce dossier, seul le propriétaire d’un fichier (ou du dossier, ou root) peut le supprimer ou le renommer.');
  const alertes = [];
  if (n & 2 && !(n & 0o1000)) alertes.push('Tout le monde peut écrire : à éviter, sauf besoin précis.');
  if (n & 0o4000 && n & 0o022) alertes.push('Un programme setuid modifiable par d’autres que son propriétaire permet de prendre son identité.');
  return { lignes, speciaux, alertes };
}

/** Droits obtenus à la création avec ce masque : programmes ordinaires (666 pour un fichier, 777 pour un dossier). */
export function appliquerUmask(texte) {
  if (!/^[0-7]{1,4}$/.test(String(texte || '').trim())) return null;
  const u = parseInt(texte, 8) & 0o777;
  return { fichier: 0o666 & ~u, dossier: 0o777 & ~u };
}

const NOM = /^[a-z_][a-z0-9_.-]{0,31}\$?$/i;
/** Commandes setfacl pour un utilisateur ou un groupe. droits : « rwx », « r-x »… */
export function commandesAcl({ type, nom, droits, chemin, recursif, defaut }) {
  if (!NOM.test(nom)) throw new Error('Nom d’utilisateur ou de groupe invalide.');
  if (!/^[r-][w-][xX-]$/.test(droits)) throw new Error('Droits invalides.');
  if (!chemin || /[\n\r\0]/.test(chemin)) throw new Error('Indiquez un fichier ou un dossier.');
  const c = /^[\w./@:+-]+$/.test(chemin) && !chemin.startsWith('-') ? chemin : `-- '${chemin.replace(/'/g, "'\\''")}'`;
  const e = `${type === 'g' ? 'g' : 'u'}:${nom}`;
  const r = recursif ? '-R ' : '';
  const out = [`setfacl ${r}-m ${e}:${droits} ${c}`];
  if (defaut) out.push(`setfacl ${r}-d -m ${e}:${droits} ${c}`);
  return { appliquer: out, verifier: `getfacl ${c}`, retirer: [`setfacl ${r}-x ${e} ${c}`, ...(defaut ? [`setfacl ${r}-d -x ${e} ${c}`] : [])] };
}
