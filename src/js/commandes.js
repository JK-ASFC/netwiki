// Analyse des commandes affichées : découpage, avertissements, commandes inverses, explication morceau par morceau
// et assemblage en un script. Les explications viennent de la référence de commandes du wiki (27-commandes).
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

export const SHELLS = new Set(['bash', 'sh', 'shell', 'zsh', 'console', 'powershell', 'ps1']);
export const estPowerShell = (l) => l === 'powershell' || l === 'ps1';

/** Commandes d'un bloc, une par ligne logique : suites « \ » réunies, commentaires et documents « << » retirés. */
export function lignesCommandes(code, ps = false) {
  const out = [];
  const lignes = String(code).split('\n');
  for (let i = 0; i < lignes.length; i++) {
    let l = lignes[i];
    while ((ps ? /`\s*$/ : /\\\s*$/).test(l) && i + 1 < lignes.length) l = l.replace(ps ? /`\s*$/ : /\\\s*$/, ' ') + lignes[++i].trim();
    const doc = !ps && /<<-?\s*(['"]?)(\w+)\1/.exec(l);
    if (doc) while (i + 1 < lignes.length && lignes[++i].trim() !== doc[2]);
    l = l.trim().replace(/^[$#%]\s+(?=[a-z./])/, (m) => (m[0] === '#' ? m : ''));
    if (l && !l.startsWith('#')) out.push(l);
  }
  return out;
}

/** Jetons d'une ligne : [{ t: texte, op: opérateur du shell ? }], guillemets respectés, commentaire de fin retiré. */
export function jetons(ligne) {
  const re = /\s+|(#.*$)|(\|\||&&|\||;|\d?>>?&?\d?|&>>?|<<<|<(?=\s))|((?:"(?:[^"\\]|\\.)*"|'[^']*'|\$\([^()]*\)|\\.|<[^<>\s|&;]+>|[^\s"'|;<>&\\]|&(?!&|>)|\\$|["'<])+)/gy;
  const out = [];
  let m;
  let espace = true;
  while (re.lastIndex < ligne.length && (m = re.exec(ligne))) {
    if (m[1]) {
      if (espace) break;
      out.at(-1).t += m[1].split(/\s/)[0]; // « # » collé au mot précédent
    } else if (m[2]) out.push({ t: m[2], op: true });
    else if (m[3]) out.push({ t: m[3] });
    espace = !m[2] && !m[3];
  }
  return out;
}

const SEPARE = /^(\|\||&&|\||;)$/;
/** Commandes simples d'une ligne : [{ outil, args: [texte] }], sans sudo ni variables d'environnement. */
export function commandesSimples(ligne) {
  const out = [];
  let c = [];
  for (const j of [...jetons(ligne), { t: ';', op: true }]) {
    if (!(j.op && SEPARE.test(j.t))) {
      c.push(j.op ? '\u0000' + j.t : j.t);
      continue;
    }
    while (c.length && (/^[A-Za-z_]\w*=/.test(c[0]) || c[0] === 'sudo' || c[0] === 'doas')) {
      const p = c.shift();
      if (p === 'sudo') while (c[0]?.startsWith('-')) c.splice(0, /^-[ughpC]$/.test(c[0]) ? 2 : 1);
    }
    const fin = c.findIndex((x) => x[0] === '\u0000');
    const args = fin < 0 ? c : c.slice(0, fin);
    if (args.length) out.push({ outil: args[0].replace(/^.*\//, ''), args: args.slice(1) });
    c = [];
  }
  return out;
}

// ---------------------------------------------------------------- avertissements

const a = (re) => (c) => re.test(c);
const EFFACE = 'Efface des données';
const RESEAU = 'Peut couper le réseau';
const ARRET = 'Arrête ou redémarre la machine';
// Chaque règle reçoit « outil arguments » : expression, catégorie, conséquence.
const RISQUES = [
  [/^rm\s(.*\s)?(-\w*[rRf]|--recursive|--force)/, EFFACE, 'les fichiers supprimés ne passent pas par une corbeille'],
  [/^(mkfs|mke2fs|mkswap)\b/, EFFACE, 'le contenu du volume est remplacé'],
  [/^(wipefs|shred|blkdiscard)\s/, EFFACE, 'le disque ou le fichier indiqué devient illisible'],
  [/^dd\s.*\bof=\/dev\/(?!null|stdout)/, EFFACE, 'le disque indiqué par of= est écrasé'],
  [/^sgdisk\s.*(--zap|-Z|-o\b)|^parted\s.*\b(mklabel|mktable|rm)\b/, EFFACE, 'la table de partitions est modifiée'],
  [/^(lvremove|vgremove|pvremove)\b/, EFFACE, 'le volume et son contenu disparaissent'],
  [/^(zpool|zfs)\s+destroy\b|^btrfs\s+subvolume\s+delete\b/, EFFACE, 'les données du volume disparaissent'],
  [/^mdadm\s.*--zero-superblock/, EFFACE, 'le disque n’est plus reconnu comme membre du RAID'],
  [/^cryptsetup\s.*\bluksFormat\b/, EFFACE, 'le contenu du volume est remplacé'],
  [/^docker\s+(volume\s+(rm|prune)|system\s+prune\s.*--volumes)\b/, EFFACE, 'les données des volumes disparaissent'],
  [/^docker(-|\s+)compose\s(.*\s)?down\s(.*\s)?(-v|--volumes)\b/, EFFACE, 'les volumes du projet sont supprimés avec les conteneurs'],
  [/^kubectl\s(.*\s)?delete\b/, EFFACE, 'les objets indiqués sont supprimés du cluster'],
  [/^(terraform|tofu)\s(.*\s)?destroy\b/, EFFACE, 'l’infrastructure décrite est supprimée'],
  [/^git\s(.*\s)?(reset\s(.*\s)?--hard|clean\s(.*\s)?-\w*f)/, EFFACE, 'les modifications non enregistrées sont perdues'],
  [/^git\s(.*\s)?push\s(.*\s)?(--force(?!-with-lease)|-f\b)/, EFFACE, 'l’historique distant est remplacé'],
  [/^userdel\s(.*\s)?(-r|--remove)\b/, EFFACE, 'le dossier personnel est supprimé avec le compte'],
  [/^rsync\s(?!.*(--dry-run|\s-\w*n)).*--delete/, EFFACE, 'les fichiers absents de la source sont supprimés de la destination'],
  [/^find\s.*\s-delete\b/, EFFACE, 'tous les fichiers trouvés sont supprimés'],
  [/^(Format-Volume|Clear-Disk|Remove-Partition|Initialize-Disk)\b/i, EFFACE, 'le contenu du disque ou du volume est perdu'],
  [/^Remove-Item\s.*-Recurse/i, EFFACE, 'le dossier et tout son contenu sont supprimés'],
  [/^Remove-(AD\w+|VM|VMSnapshot|SmbShare|Website)\b/i, EFFACE, 'l’objet indiqué est supprimé'],
  [/^ip\s(.*\s)?link\s+set\s.*\bdown\b|^(ifdown|ifconfig\s+\S+\s+down)\b/, RESEAU, 'l’interface est arrêtée'],
  [/^ip\s(.*\s)?(a|addr|address|route|r)\s+(flush|del|delete)\b/, RESEAU, 'une adresse ou une route est retirée'],
  [/^nft\s(.*\s)?flush\s+ruleset\b|^ip6?tables\s(.*\s)?(-F|--flush)\b/, RESEAU, 'toutes les règles sont retirées : avec une politique DROP, plus rien ne passe'],
  [/^ip6?tables\s(.*\s)?(-P|--policy)\s+(INPUT|OUTPUT|FORWARD)\s+DROP\b/, RESEAU, 'tout ce qui n’est pas déjà autorisé est bloqué, SSH compris'],
  [/^ufw\s(.*\s)?(enable|reset)\b/, RESEAU, 'autorisez SSH avant, sinon la connexion distante est perdue'],
  [/^firewall-cmd\s.*--(panic-on|complete-reload)/, RESEAU, 'les connexions en cours sont coupées'],
  [/^systemctl\s(.*\s)?(stop|restart|disable)\s(.*\s)?(networking|NetworkManager|systemd-networkd|network|ssh|sshd|wg-quick@\S+)(\.service)?(\s|$)/, RESEAU, 'votre connexion distante passe peut-être par ce service'],
  [/^netplan\s+apply\b/, RESEAU, 'une erreur de configuration coupe la machine : « netplan try » revient seul en arrière'],
  [/^nmcli\s(.*\s)?((con|connection|c)\s+(down|delete)|networking\s+off|(dev|device|d)\s+disconnect)\b/, RESEAU, 'la connexion est arrêtée'],
  [/^wg-quick\s+down\b/, RESEAU, 'le tunnel est arrêté'],
  [/^(Disable-NetAdapter|Restart-NetAdapter|Remove-NetIPAddress|Remove-NetRoute)\b/i, RESEAU, 'la carte ou l’adresse n’est plus disponible'],
  [/^Set-NetFirewallProfile\s.*-DefaultInboundAction\s+Block/i, RESEAU, 'tout ce qui n’est pas déjà autorisé est bloqué, Bureau à distance compris'],
  [/^(shutdown|reboot|poweroff|halt)(\s(?!-c)|$)|^systemctl\s(.*\s)?(reboot|poweroff|halt)\b|^(Restart|Stop)-Computer\b/i, ARRET, 'les services de la machine sont interrompus'],
].map(([re, type, detail]) => ({ test: a(re), type, detail }));
const RISQUES_SQL = [[/\bDROP\s+(DATABASE|TABLE|SCHEMA|USER|ROLE|TABLESPACE)\b/i, 'la suppression est immédiate'], [/\bTRUNCATE\b/i, 'toutes les lignes de la table sont supprimées']];
const RISQUES_CISCO = [[/^\s*(write erase|erase startup-config|erase nvram:|delete\s.*vlan\.dat)/im, EFFACE, 'la configuration enregistrée est perdue'], [/^\s*reload\b/im, ARRET, 'l’équipement redémarre']];

/** Avertissements d'un bloc de code : [{ type, detail, commande }], sans doublon. */
export function risques(code, lang) {
  const out = [];
  const ajouter = (type, detail, commande) => out.some((x) => x.type === type && x.detail === detail) || out.push({ type, detail, commande });
  if (SHELLS.has(lang))
    for (const l of lignesCommandes(code, estPowerShell(lang)))
      for (const c of commandesSimples(l)) {
        const t = [c.outil, ...c.args].join(' ');
        const r = RISQUES.find((x) => x.test(t));
        if (r) ajouter(r.type, r.detail, t);
      }
  const sansCommentaires = () => code.replace(/^\s*(--|!|#).*$/gm, '');
  if (/^(sql|mysql|pgsql)$/.test(lang)) for (const [re, d] of RISQUES_SQL) if (re.test(sansCommentaires())) ajouter(EFFACE, d, '');
  if (/^(cisco|ios)$/.test(lang)) for (const [re, t, d] of RISQUES_CISCO) if (re.test(sansCommentaires())) ajouter(t, d, '');
  return out;
}

// ---------------------------------------------------------------- revenir en arrière

const SANS_RETOUR = 'Pas de retour possible : seule une sauvegarde permet de récupérer les données.';
const paquets = (args) => args.filter((x) => !x.startsWith('-') && !x.startsWith('.') && !x.includes('/'));
const valeurDe = (args, ...noms) => {
  for (let i = 0; i < args.length; i++) for (const n of noms) {
    if (args[i].toLowerCase() === n.toLowerCase()) {
      let j = i + 1;
      while (args[j]?.endsWith(',') && j + 1 < args.length) j++; // liste PowerShell « A, B, C »
      return args.slice(i + 1, j + 1).join(' ') || undefined;
    }
    if (args[i].startsWith(n + '=')) return args[i].slice(n.length + 1);
  }
  return undefined;
};
const echanger = (args, table) => {
  const i = args.findIndex((x) => table[x]);
  return i < 0 ? null : [...args.slice(0, i), table[args[i]], ...args.slice(i + 1)];
};

/** Commande inverse d'une commande simple : { commande?, note? }, ou null si aucune n'est connue. */
export function inverse({ outil, args }) {
  const sans = args.filter((x) => !x.startsWith('-'));
  const reste = (n) => sans.slice(n).join(' ');
  const cmd = (commande, note = '') => ({ commande, note });
  const note = (n) => ({ commande: '', note: n });
  switch (outil) {
    case 'systemctl': {
      const e = echanger(args, { enable: 'disable', disable: 'enable', start: 'stop', stop: 'start', mask: 'unmask', unmask: 'mask' });
      return e && cmd(`systemctl ${e.join(' ')}`);
    }
    case 'ufw':
      if (args[0] === 'enable') return cmd('ufw disable');
      return /^(allow|deny|reject|limit)$/.test(args[0]) ? cmd(`ufw delete ${args.join(' ')}`) : null;
    case 'firewall-cmd': {
      const e = args.map((x) => x.replace(/^--add-/, '--remove-'));
      return e.join() === args.join() ? null : cmd(`firewall-cmd ${e.join(' ')}`, args.includes('--permanent') ? 'Puis « firewall-cmd --reload ».' : '');
    }
    case 'iptables':
    case 'ip6tables': {
      const i = args.findIndex((x) => /^(-A|--append|-I|--insert)$/.test(x));
      if (i < 0) return null;
      const suite = args.slice(i + 2);
      if (/^\d+$/.test(suite[0] || '')) suite.shift(); // position donnée à -I
      return cmd([outil, ...args.slice(0, i), '-D', args[i + 1], ...suite].join(' '));
    }
    case 'ip': {
      const i = args.findIndex((x) => !x.startsWith('-'));
      const [objet, action] = args.slice(i);
      if (/^(a|addr|address|r|route|rule)$/.test(objet) && action === 'add') return cmd(`ip ${args.map((x, k) => (k === i + 1 ? 'del' : x)).join(' ')}`);
      if (objet === 'link' && action === 'set') {
        const e = echanger(args, { up: 'down', down: 'up' });
        return e && cmd(`ip ${e.join(' ')}`);
      }
      return null;
    }
    case 'mount': {
      const cibles = args.filter((x, k) => !x.startsWith('-') && !/^-[otLU]$/.test(args[k - 1] || ''));
      return cibles.length === 2 ? cmd(`umount ${cibles[1]}`) : null;
    }
    case 'usermod': {
      const k = args.findIndex((x) => /^-(aG|Ga)$/.test(x));
      return k < 0 || !args[k + 2] ? null : cmd(args[k + 1].split(',').map((g) => `gpasswd -d ${args.at(-1)} ${g}`).join('\n'), 'Effectif à la prochaine ouverture de session.');
    }
    case 'apt':
    case 'apt-get':
    case 'dnf':
    case 'yum': {
      const p = paquets(args.slice(1));
      return args[0] === 'install' || (args[0]?.startsWith('-') && sans[0] === 'install') ? (p.filter((x) => x !== 'install').length ? cmd(`${outil} remove ${p.filter((x) => x !== 'install').join(' ')}`, outil.startsWith('apt') ? 'Les fichiers de configuration restent en place ; « purge » les retire aussi.' : '') : null) : null;
    }
    case 'brew':
      return sans[0] === 'install' ? cmd(`brew uninstall ${reste(1)}`) : null;
    case 'winget':
      return sans[0] === 'install' ? cmd(`winget uninstall ${args.slice(args.indexOf('install') + 1).filter((x) => !/^--(accept|silent)/.test(x)).join(' ')}`) : null;
    case 'apk':
      return sans[0] === 'add' && sans.length > 1 ? cmd(`apk del ${reste(1)}`) : null;
    case 'pacman':
      return /^-S\w*$/.test(args[0]) && !/[ysciglw]{1}/.test(args[0].slice(2).replace(/[yu]/g, '')) && sans.length ? cmd(`pacman -R ${sans.join(' ')}`) : null;
    case 'docker':
      if (sans[0] === 'compose' && args.includes('up')) return cmd(`docker compose ${args.slice(1, args.indexOf('up')).concat('down').join(' ')}`, 'Les volumes nommés, donc les données, sont conservés.');
      if (sans[0] === 'run' && valeurDe(args, '--name')) return cmd(`docker stop ${valeurDe(args, '--name')}\ndocker rm ${valeurDe(args, '--name')}`, 'Les volumes restent en place.');
      return /^(volume|system)$/.test(sans[0]) && /^(rm|prune)$/.test(sans[1]) ? note(SANS_RETOUR) : null;
    case 'helm': {
      const ns = valeurDe(args, '-n', '--namespace');
      const s = ns ? ` -n ${ns}` : '';
      const nom = args[args.findIndex((x) => /^(install|upgrade)$/.test(x)) + 1];
      if (!nom || nom.startsWith('-')) return null;
      if (args[0] === 'install') return cmd(`helm uninstall ${nom}${s}`);
      return args[0] === 'upgrade' ? cmd(`helm rollback ${nom}${s}`, 'Revient à la révision précédente ; « helm history » les liste.') : null;
    }
    case 'kubectl':
      if (/^(cordon|drain)$/.test(sans[0])) return cmd(`kubectl uncordon ${sans[1]}`);
      return sans[0] === 'apply' ? note('Gardez l’ancien manifeste : le réappliquer rétablit la configuration précédente.') : null;
    case 'setsebool': {
      const e = echanger(args, { on: 'off', off: 'on', 1: '0', 0: '1' });
      return e && cmd(`setsebool ${e.join(' ')}`);
    }
    case 'semanage':
      return args.includes('-a') ? cmd(`semanage ${args.filter((x, k) => args[0] !== 'port' || (x !== '-t' && args[k - 1] !== '-t')).map((x) => (x === '-a' ? '-d' : x)).join(' ')}`) : null;
    case 'sed':
      if (!args.some((x) => x === '-i' || x === '--in-place')) return null;
      return /[*?$]/.test(sans.at(-1)) ? note('Copiez les fichiers visés AVANT la modification : ces copies serviront à revenir en arrière.') : cmd(`cp -a ${sans.at(-1)} ${sans.at(-1)}.avant`, 'À lancer AVANT la modification : cette copie servira à revenir en arrière.');
    case 'sysctl':
      return args.includes('-w') && sans[0]?.includes('=') ? cmd(`sysctl ${sans[0].split('=')[0]}`, 'À lancer AVANT : notez la valeur actuelle pour pouvoir la remettre.') : null;
    case 'hostnamectl':
      return args[0] === 'set-hostname' || args[0] === 'hostname' ? cmd('hostnamectl', 'À lancer AVANT : notez le nom actuel pour pouvoir le remettre.') : null;
    case 'New-NetFirewallRule': {
      const n = valeurDe(args, '-Name');
      const d = valeurDe(args, '-DisplayName');
      return n || d ? cmd(`Remove-NetFirewallRule ${n ? `-Name ${n}` : `-DisplayName ${d}`}`) : null;
    }
    case 'Install-WindowsFeature': {
      const n = valeurDe(args, '-Name') || (args[0]?.startsWith('-') ? '' : args[0]);
      return n ? cmd(`Uninstall-WindowsFeature -Name ${n}`, 'Un redémarrage peut être nécessaire.') : null;
    }
    case 'Enable-WindowsOptionalFeature':
      return cmd(`Disable-WindowsOptionalFeature -Online -FeatureName ${valeurDe(args, '-FeatureName') || '‹nom›'}`);
    case 'Set-ItemProperty':
    case 'New-ItemProperty': {
      const p = valeurDe(args, '-Path') || (args[0]?.startsWith('-') ? '' : args[0]);
      const n = valeurDe(args, '-Name') || (args[0]?.startsWith('-') ? '' : args[1]);
      if (!p || !n || n.startsWith('-')) return null;
      return outil[0] === 'N' ? cmd(`Remove-ItemProperty -Path ${p} -Name ${n}`) : cmd(`Get-ItemProperty -Path ${p} -Name ${n}`, 'À lancer AVANT : notez la valeur actuelle pour pouvoir la remettre.');
    }
  }
  return null;
}

/** Retour en arrière d'un bloc : { commandes: [], notes: [] } dans l'ordre inverse, ou null. */
export function retourArriere(code, lang) {
  if (!SHELLS.has(lang)) return null;
  const commandes = [];
  const notes = [];
  for (const l of lignesCommandes(code, estPowerShell(lang)))
    for (const c of commandesSimples(l)) {
      let r = inverse(c);
      const t = [c.outil, ...c.args].join(' ');
      if (!r && RISQUES.find((x) => x.test(t))?.type === EFFACE) r = { commande: '', note: SANS_RETOUR };
      if (!r) continue;
      if (r.commande && !commandes.some((x) => x.commande === r.commande)) commandes.unshift({ ...r, pour: t });
      else if (!r.commande && !notes.includes(r.note)) notes.push(r.note);
    }
  return commandes.length || notes.length ? { commandes, notes } : null;
}

// ---------------------------------------------------------------- référence et explication

const nettoyer = (t) => t.replace(/⚠️\s*/, '').replace(/\\\|/g, '|').replace(/^`+|`+$/g, '').trim();

/** Noms d'option d'une cellule « -f ‹archive› », « -a, --all », « -A/-B N » → [{ nom, valeur }]. */
export function nomsOption(cellule) {
  const t = nettoyer(cellule);
  if (t.startsWith('(')) return [];
  return t.split(/\s*,\s*|\s+\/\s+|\/(?=-)|\s+ou\s+|\|(?=-)/).map((p) => {
    const m = /^([^\s=‹<[]+)(.*)$/.exec(p.trim());
    return m && { nom: m[1], valeur: /[‹<]|\s[A-Z]/.test(m[2]) };
  }).filter(Boolean);
}

/** Fiche de commande du wiki → { noms, role, options }. */
export function lireFiche(titre, corps) {
  const role = /^## Rôle\s+([\s\S]*?)(?=\n## |\n*$)/m.exec(corps)?.[1].trim().split('\n')[0] || '';
  const options = new Map();
  const bloc = /^## Options\s+([\s\S]*?)(?=\n## |$(?![\s\S]))/m.exec(corps)?.[1] || '';
  for (const l of bloc.split('\n')) {
    const m = /^\|\s*(.+?)\s*(?<!\\)\|\s*(.*?)\s*(?<!\\)\|\s*$/.exec(l);
    if (!m || /^-+$/.test(m[1]) || m[1] === 'Option' || !m[2]) continue;
    for (const o of nomsOption(m[1])) if (!options.has(o.nom)) options.set(o.nom, { ...o, role: nettoyer(m[2]).replace(/\\\|/g, '|'), risque: m[1].includes('⚠️') });
  }
  // « git switch / checkout » → « git switch » et « git checkout » ; « top / htop » → les deux.
  const [premier, ...autres] = titre.split(/\s+\/\s+/);
  const prefixe = premier.split(' ').slice(0, -1);
  return { noms: [premier, ...autres.map((x) => [...prefixe, x].join(' '))], role, options };
}

/** Dictionnaire d'après les pages de 27-commandes : Map « bash|tar » → fiche. */
export function construireReference(pages) {
  const ref = new Map();
  for (const p of pages) {
    const m = /^27-commandes\/\d+-(bash|powershell|macos)\/./.exec(p.path);
    if (!m) continue;
    const f = { ...lireFiche(p.title, p.body), path: p.path };
    for (const n of f.noms) {
      const k = `${m[1]}|${n.toLowerCase()}`;
      if (!ref.has(k)) ref.set(k, f);
    }
  }
  return ref;
}

export function trouverFiche(ref, outil, args, shell) {
  const mots = [outil, ...args.filter((x) => !x.startsWith('-')).slice(0, 2)].map((x) => x.toLowerCase());
  for (const s of shell === 'powershell' ? ['powershell', 'bash'] : ['bash', 'macos', 'powershell'])
    for (let n = mots.length; n > 0; n--) {
      const f = ref.get(`${s}|${mots.slice(0, n).join(' ')}`);
      if (f) return { ...f, mots: n };
    }
  return null;
}

const OPERATEURS = { '|': 'envoie le résultat à la commande suivante', '||': 'lance la suite seulement si la commande précédente échoue', '&&': 'lance la suite seulement si la commande précédente réussit', ';': 'lance ensuite la commande suivante, quel que soit le résultat', '>': 'écrit le résultat dans un fichier, en le remplaçant', '>>': 'ajoute le résultat à la fin d’un fichier', '2>': 'écrit les erreurs dans un fichier', '2>>': 'ajoute les erreurs à la fin d’un fichier', '2>&1': 'réunit les erreurs et le résultat', '&>': 'écrit le résultat et les erreurs dans un fichier', '<': 'lit l’entrée dans un fichier', '<<<': 'donne ce texte en entrée' };

function argument(t) {
  const s = t.replace(/^["']|["']$/g, '');
  if (/^\$\(/.test(s)) return 'résultat de la commande entre parenthèses';
  if (/^\$\{?\w+\}?$/.test(s)) return 'variable';
  if (/^<.+>$/.test(s)) return 'à remplacer par votre valeur';
  if (/^https?:\/\//.test(s)) return 'adresse web';
  if (/^\d{1,3}(\.\d{1,3}){3}(\/\d+)?$/.test(s)) return s.includes('/') ? 'réseau IPv4' : 'adresse IPv4';
  if (/^(\/|~|\.{1,2}\/|[A-Z]:\\)/i.test(s)) return 'chemin';
  if (/^\d+$/.test(s)) return 'nombre';
  return 'argument';
}

/**
 * Explique une ligne : [{ t, role, genre: 'outil'|'option'|'valeur'|'arg'|'op'|'inconnu', path?, risque? }].
 * Une option absente de la référence est signalée comme telle : rien n'est deviné.
 */
export function expliquer(ligne, ref, shell = 'bash') {
  const out = [];
  let segment = [];
  const vider = () => {
    let i = 0;
    for (; i < segment.length; i++) {
      const t = segment[i];
      if (/^[A-Za-z_]\w*=/.test(t)) out.push({ t, role: 'variable d’environnement pour cette commande', genre: 'valeur' });
      else if (t === 'sudo') {
        out.push({ t, role: 'exécute la suite avec les droits d’administrateur', genre: 'outil' });
        while (segment[i + 1]?.startsWith('-')) {
          out.push({ t: segment[++i], role: segment[i] === '-u' ? 'choisit l’utilisateur' : 'option de sudo', genre: 'option' });
          if (segment[i] === '-u' && segment[i + 1]) out.push({ t: segment[++i], role: 'utilisateur', genre: 'valeur' });
        }
      } else break;
    }
    if (i >= segment.length) return void (segment = []);
    const outil = segment[i].replace(/^.*\//, '');
    const args = segment.slice(i + 1);
    const f = trouverFiche(ref, outil, args, shell);
    out.push(f ? { t: segment[i], role: f.role, genre: 'outil', path: f.path } : { t: segment[i], role: 'commande absente de la référence de NetWiki', genre: 'inconnu' });
    const casse = shell === 'powershell' && /^\w+-\w+/.test(outil);
    const chercher = (n) => f?.options.get(n) || (casse && f ? [...f.options.entries()].find(([k]) => k.toLowerCase() === n.toLowerCase())?.[1] : undefined);
    let attendue = null;
    let sousMots = (f?.mots || 1) - 1;
    for (const t of args) {
      if (attendue && !(t.startsWith('-') && t.length > 1)) {
        out.push({ t, role: `valeur de ${attendue}`, genre: 'valeur' });
        attendue = null;
        continue;
      }
      attendue = null;
      const [nom, ...v] = t.split('=');
      const o = chercher(t) || (t.startsWith('-') && v.length ? chercher(nom) : undefined);
      if (o && (t.startsWith('-') || !/^[\/~.]/.test(t) || t[0] === '/')) {
        out.push({ t, role: o.role, genre: 'option', risque: o.risque });
        if ((o.valeur && !v.length) || (casse && t.startsWith('-'))) attendue = nom;
        continue;
      }
      if (sousMots > 0 && !t.startsWith('-')) {
        sousMots--;
        out.push({ t, role: 'sous-commande', genre: 'option' });
        continue;
      }
      if (/^-[A-Za-z]{2,}$/.test(t) && f && !casse) {
        // Options courtes groupées : -xzf = -x -z -f. Toutes doivent être connues.
        const lettres = [...t.slice(1)].map((l) => ['-' + l, f.options.get('-' + l)]);
        if (lettres.every(([, x]) => x)) {
          out.push({ t, role: lettres.map(([l, x]) => `${l} : ${x.role}`).join(' ; '), genre: 'option', risque: lettres.some(([, x]) => x.risque) });
          if (lettres.at(-1)[1].valeur) attendue = lettres.at(-1)[0];
          continue;
        }
      }
      if (t.startsWith('-') && t.length > 1) {
        const libelle = t === '--' ? 'fin des options : ce qui suit est un argument' : 'option non décrite dans NetWiki : consultez l’aide de la commande';
        out.push({ t, role: libelle, genre: t === '--' ? 'option' : 'inconnu' });
        if (casse) attendue = t;
      } else out.push({ t, role: argument(t), genre: 'arg' });
    }
    segment = [];
  };
  for (const j of jetons(ligne)) {
    if (!j.op) segment.push(j.t);
    else {
      vider();
      const role = OPERATEURS[j.t] || (/^\d?>/.test(j.t) ? 'redirige la sortie' : 'opérateur du shell');
      out.push({ t: j.t, role, genre: 'op' });
      if (/[<>]/.test(j.t) && !/&\d$/.test(j.t)) segment = ['\u0000'];
    }
    if (segment[0] === '\u0000' && segment.length === 2) {
      out.push({ t: segment[1], role: 'fichier', genre: 'arg' });
      segment = [];
    }
  }
  if (segment[0] !== '\u0000') vider();
  return out;
}

// ---------------------------------------------------------------- script

/** Blocs de commandes d'un article, avec le titre de leur section : [{ section, lang, titre, code }]. */
export function blocsCommandes(corps) {
  const out = [];
  let section = '';
  let bloc = null;
  for (const l of String(corps).split('\n')) {
    const f = /^\s*```+\s*(\S*)\s*(.*)$/.exec(l);
    if (bloc) {
      if (/^\s*```+\s*$/.test(l)) {
        if (SHELLS.has(bloc.lang)) out.push({ ...bloc, code: bloc.lignes.join('\n') });
        bloc = null;
      } else bloc.lignes.push(l);
    } else if (f) bloc = { section, lang: f[1].toLowerCase(), titre: f[2].replace(/^title=/, '').replace(/^["']|["']$/g, ''), lignes: [] };
    else {
      const h = /^#{2,4}\s+(.+?)\s*$/.exec(l);
      if (h) section = h[1].replace(/[`*]/g, '').replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, '$1');
    }
  }
  return out.map(({ lignes, ...b }) => b);
}

/** Réunit des blocs en un script commenté. */
export function assemblerScript(titre, blocs, ps, source = '') {
  const out = ps ? [] : ['#!/usr/bin/env bash'];
  out.push(`# ${titre}`, `# Assemblé par NetWiki${source ? ` depuis ${source}` : ''}. Relisez chaque commande avant de lancer ce script.`);
  out.push(ps ? "$ErrorActionPreference = 'Stop'" : 'set -e  # arrêt à la première erreur');
  let section = null;
  for (const b of blocs) {
    out.push('');
    if (b.section !== section) out.push(`# ===== ${b.section || titre} =====`);
    section = b.section;
    if (b.titre) out.push(`# ${b.titre}`);
    for (const r of risques(b.code, b.lang)) out.push(`# ATTENTION : ${r.type.toLowerCase()} (${r.detail})`);
    out.push(b.code.replace(/\s+$/, ''));
  }
  return out.join('\n') + '\n';
}
