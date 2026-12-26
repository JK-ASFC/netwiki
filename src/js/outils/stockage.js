// Calculs de stockage : RAID logiciel ou matériel, ZFS, durées de reconstruction, de transfert et de sauvegarde.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

const Tio = 1024 ** 4;
const Gio = 1024 ** 3;

/** min : disques au minimum ; perte : disques perdus sans perte de données dans le pire des cas. */
export const NIVEAUX = {
  raid0: { nom: 'RAID 0', min: 2 },
  raid1: { nom: 'RAID 1', min: 2 },
  raid5: { nom: 'RAID 5', min: 3 },
  raid6: { nom: 'RAID 6', min: 4 },
  raid10: { nom: 'RAID 10', min: 4, multiple: 2 },
  miroir: { nom: 'ZFS : miroirs de 2 disques', min: 2, multiple: 2, zfs: true },
  raidz1: { nom: 'ZFS : RAIDZ1', min: 2, parite: 1, zfs: true },
  raidz2: { nom: 'ZFS : RAIDZ2', min: 3, parite: 2, zfs: true },
  raidz3: { nom: 'ZFS : RAIDZ3', min: 4, parite: 3, zfs: true },
};

/**
 * Secteurs occupés par un bloc en RAIDZ, parité et remplissage compris
 * (vdev_raidz_psize_to_asize_width, module/zfs/vdev_raidz.c d'OpenZFS).
 */
export function secteursRaidz(taille, disques, parite, ashift = 12) {
  let s = Math.ceil(taille / 2 ** ashift);
  s += parite * Math.ceil(s / (disques - parite));
  return Math.ceil(s / (parite + 1)) * (parite + 1);
}

/**
 * tailleTo : taille d'un disque en To décimaux, comme sur l'étiquette. groupes : nombre de groupes identiques (vdevs, grappes).
 * debit : vitesse de reconstruction en Mo/s. Renvoie des octets et des secondes.
 */
export function calculerRaid({ niveau, disques, tailleTo, groupes = 1, secours = 0, debit = 150, blocKio = 128 }) {
  const t = NIVEAUX[niveau];
  if (!t) throw new Error('Niveau inconnu.');
  if (![disques, groupes].every((x) => Number.isInteger(x) && x >= 1) || !Number.isInteger(secours) || secours < 0) throw new Error('Indiquez des nombres entiers de disques et de groupes.');
  if (disques < t.min) throw new Error(`${t.nom} demande au moins ${t.min} disques par groupe.`);
  if (t.multiple && disques % t.multiple) throw new Error(`${t.nom} demande un nombre pair de disques.`);
  if (!(tailleTo > 0) || !(debit > 0)) throw new Error('La taille des disques et la vitesse doivent être supérieures à zéro.');
  const x = tailleTo * 1e12;
  const donnees = { raid0: disques, raid1: 1, raid5: disques - 1, raid6: disques - 2, raid10: disques / 2, miroir: disques / 2 }[niveau] ?? disques - t.parite;
  const garantis = { raid0: 0, raid1: disques - 1, raid5: 1, raid6: 2, raid10: 1, miroir: 1 }[niveau] ?? t.parite;
  const maximum = niveau === 'raid10' || niveau === 'miroir' ? (disques / 2) * groupes : garantis * groupes;
  const brut = disques * groupes * x;
  const theorique = donnees * groupes * x;
  let utile = theorique;
  let remplissage = 0;
  let reserve = 0;
  if (t.zfs) {
    if (t.parite) {
      const bloc = blocKio * 1024;
      utile = brut * (Math.ceil(bloc / 4096) / secteursRaidz(bloc, disques, t.parite));
      remplissage = theorique - utile;
    }
    // Espace gardé libre par ZFS : 1/32 (spa_slop_shift = 5), au plus 128 Gio.
    reserve = Math.min(utile / 32, 128 * Gio);
    utile -= reserve;
  }
  return { ...t, brut, theorique, utile, remplissage, reserve, garantis, maximum, total: disques * groupes + secours, reconstruction: garantis ? x / (debit * 1e6) : null };
}

const UNITES = { Mo: 1e6, Go: 1e9, To: 1e12, Mio: 1024 ** 2, Gio, Tio };
export const enOctets = (n, unite) => n * UNITES[unite];

/** Durée d'un transfert en secondes. debitMbit : débit du lien en Mbit/s ; rendement : part vraiment utilisable, en %. */
export function dureeTransfert(octets, debitMbit, rendement = 100) {
  if (!(octets > 0) || !(debitMbit > 0) || !(rendement > 0 && rendement <= 100)) throw new Error('Indiquez une taille et un débit supérieurs à zéro, et un rendement de 1 à 100 %.');
  return (octets * 8) / (debitMbit * 1e6 * (rendement / 100));
}

/** Débit (Mbit/s) nécessaire pour tenir dans une fenêtre de `heures`. */
export const debitNecessaire = (octets, heures, rendement = 100) => (octets * 8) / (heures * 3600 * 1e6 * (rendement / 100));

/** Place occupée par les sauvegardes : `completes` complètes et `incr` incrémentales de `modif` % de la source ; `reduction` : gain en %. */
export function espaceSauvegarde(octets, { completes, incr, modif, reduction = 0 }) {
  if (![completes, incr, modif, reduction].every((x) => x >= 0) || reduction >= 100) throw new Error('Valeurs de conservation invalides.');
  return octets * (completes + incr * (modif / 100)) * (1 - reduction / 100);
}

const nb = (n, d) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
/** Taille en unités décimales, puis binaires : « 16 To (14,55 Tio) ». */
export function ecrireTaille(o) {
  const [d, du] = o >= 1e12 ? [1e12, 'To'] : o >= 1e9 ? [1e9, 'Go'] : [1e6, 'Mo'];
  const [b, bu] = o >= Tio ? [Tio, 'Tio'] : o >= Gio ? [Gio, 'Gio'] : [1024 ** 2, 'Mio'];
  return `${nb(o / d, 2)} ${du} (${nb(o / b, 2)} ${bu})`;
}
export function ecrireDuree(s) {
  if (s < 1) return 'moins d’une seconde';
  if (s < 60) return `${Math.round(s)} s`;
  const min = Math.round(s / 60);
  const j = Math.floor(min / 1440);
  const h = Math.floor((min % 1440) / 60);
  const m = min % 60;
  return [j && `${nb(j, 0)} j`, h && `${h} h`, m && j < 2 && `${m} min`].filter(Boolean).join(' ');
}
