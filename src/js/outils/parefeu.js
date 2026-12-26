// Générateur de règles de pare-feu : nftables, iptables, pfSense (easyrule) et Windows (New-NetFirewallRule).
// Syntaxes : nft(8), iptables(8) et iptables-extensions(8), easyrule de pfSense, module NetSecurity de Microsoft.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).
import { ecrireIP, lireCidr, lireIP, sousReseau } from './ip.js';

/** Adresse ou réseau saisi → { v, texte }, null si « partout ». */
function lireAdresse(texte, quoi) {
  const s = String(texte || '').trim();
  if (!s) return null;
  const c = s.includes('/') ? lireCidr(s) : lireIP(s);
  if (!c) throw new Error(`${quoi} : adresse ou réseau invalide.`);
  return { v: c.v, texte: c.prefixe === undefined ? ecrireIP(c.v, c.n) : `${ecrireIP(c.v, sousReseau(c).reseau)}/${c.prefixe}` };
}

/** « 80, 443, 8000-8010 » → [[80, 80], [443, 443], [8000, 8010]]. */
export function lirePorts(texte) {
  const s = String(texte || '').trim();
  if (!s) return [];
  return s.split(/[\s,;]+/).filter(Boolean).map((p) => {
    const m = /^(\d{1,5})(?:[-:](\d{1,5}))?$/.exec(p);
    const a = m && +m[1];
    const b = m && +(m[2] ?? m[1]);
    if (!m || a < 1 || b > 65535 || b < a) throw new Error(`Port invalide : ${p}`);
    return [a, b];
  });
}

export function lireRegle(r) {
  const source = lireAdresse(r.source, 'Source');
  const destination = lireAdresse(r.destination, 'Destination');
  if (source && destination && source.v !== destination.v) throw new Error('La source et la destination doivent être toutes les deux en IPv4 ou toutes les deux en IPv6.');
  const ports = r.proto === 'tcp' || r.proto === 'udp' ? lirePorts(r.ports) : [];
  // Limite du module multiport : 15 ports, une plage comptant pour deux.
  if (ports.reduce((n, [a, b]) => n + (a === b ? 1 : 2), 0) > 15) throw new Error('Quinze ports au maximum par règle (une plage compte pour deux) : faites plusieurs règles.');
  const interfaceLinux = String(r.interfaceLinux || '').trim();
  if (interfaceLinux && !/^[a-zA-Z0-9][\w.@-]{0,14}$/.test(interfaceLinux)) throw new Error('Nom d’interface Linux invalide.');
  const interfacePf = String(r.interfacePf || '').trim() || 'wan';
  if (!/^\w{1,32}$/.test(interfacePf)) throw new Error('Nom d’interface pfSense invalide.');
  const nom = String(r.nom || '').replace(/[^\p{L}\p{N} _.,:()/-]/gu, '').trim().slice(0, 60);
  return { sens: r.sens === 'sortie' ? 'sortie' : 'entree', action: r.action === 'bloquer' ? 'bloquer' : 'autoriser', proto: r.proto, source, destination, ports, interfaceLinux, interfacePf, nom, v: (source || destination)?.v || 0 };
}

const plage = (sep) => ([a, b]) => (a === b ? String(a) : `${a}${sep}${b}`);

export function versNftables(r) {
  const chaine = r.sens === 'entree' ? 'input' : 'output';
  const t = [];
  if (r.interfaceLinux) t.push(`${r.sens === 'entree' ? 'iifname' : 'oifname'} "${r.interfaceLinux}"`);
  const ip = r.v === 6 ? 'ip6' : 'ip';
  if (r.source) t.push(`${ip} saddr ${r.source.texte}`);
  if (r.destination) t.push(`${ip} daddr ${r.destination.texte}`);
  if (r.proto === 'icmp') t.push(r.v === 4 ? 'meta l4proto icmp' : r.v === 6 ? 'meta l4proto ipv6-icmp' : 'meta l4proto { icmp, ipv6-icmp }');
  else if (r.ports.length) t.push(`${r.proto} dport ${r.ports.length > 1 ? `{ ${r.ports.map(plage('-')).join(', ')} }` : plage('-')(r.ports[0])}`);
  else if (r.proto !== 'tous') t.push(`meta l4proto ${r.proto}`);
  t.push(r.action === 'autoriser' ? 'accept' : 'drop');
  if (r.nom) t.push(`comment "${r.nom}"`);
  return [
    '# Table et chaîne : sans effet si elles existent déjà',
    'nft add table inet filter',
    `nft 'add chain inet filter ${chaine} { type filter hook ${chaine} priority 0; policy accept; }'`,
    '# Règle',
    `nft 'add rule inet filter ${chaine} ${t.join(' ')}'`,
    '# Contrôle',
    `nft list chain inet filter ${chaine}`,
  ].join('\n');
}

export function versIptables(r) {
  const chaine = r.sens === 'entree' ? 'INPUT' : 'OUTPUT';
  const ligne = (v) => {
    const t = [v === 6 ? 'ip6tables' : 'iptables', '-A', chaine];
    if (r.interfaceLinux) t.push(r.sens === 'entree' ? '-i' : '-o', r.interfaceLinux);
    if (r.proto !== 'tous') t.push('-p', r.proto === 'icmp' && v === 6 ? 'ipv6-icmp' : r.proto);
    if (r.source) t.push('-s', r.source.texte);
    if (r.destination) t.push('-d', r.destination.texte);
    if (r.ports.length === 1) t.push('--dport', plage(':')(r.ports[0]));
    else if (r.ports.length) t.push('-m multiport --dports', r.ports.map(plage(':')).join(','));
    if (r.nom) t.push(`-m comment --comment "${r.nom}"`);
    t.push('-j', r.action === 'autoriser' ? 'ACCEPT' : 'DROP');
    return t.join(' ');
  };
  const versions = r.v ? [r.v] : [4, 6];
  return [...versions.map(ligne), '# Contrôle', ...versions.map((v) => `${v === 6 ? 'ip6tables' : 'iptables'} -L ${chaine} -n -v --line-numbers`)].join('\n');
}

/** Commandes easyrule, ou null quand easyrule ne sait pas exprimer la règle (à créer dans l'interface web). */
export function versPfsense(r) {
  if (r.sens === 'sortie') return null; // easyrule n'ajoute que des règles d'entrée sur une interface
  if (r.action === 'bloquer') return r.source && !r.destination && !r.ports.length && r.proto === 'tous' ? `easyrule block ${r.interfacePf} ${r.source.texte}\neasyrule showblock ${r.interfacePf}` : null;
  if (r.ports.some(([a, b]) => a !== b)) return null;
  const base = `easyrule pass ${r.interfacePf} ${r.proto === 'tous' ? 'any' : r.proto} ${r.source?.texte || 'any'} ${r.destination?.texte || 'any'}`;
  if (r.proto !== 'tcp' && r.proto !== 'udp') return base;
  return (r.ports.length ? r.ports.map(([a]) => a) : ['any']).map((p) => `${base} ${p}`).join('\n');
}

/** Même règle à saisir dans l'interface de pfSense (Firewall > Rules). */
export function champsPfsense(r) {
  return [
    ['Action', r.action === 'autoriser' ? 'Pass' : 'Block'],
    ['Interface', r.interfacePf.toUpperCase()],
    ['Address Family', r.v === 4 ? 'IPv4' : r.v === 6 ? 'IPv6' : 'IPv4+IPv6'],
    ['Protocol', { tcp: 'TCP', udp: 'UDP', icmp: 'ICMP', tous: 'Any' }[r.proto]],
    ['Source', r.source?.texte || 'any'],
    ['Destination', r.destination?.texte || 'any'],
    ...(r.proto === 'tcp' || r.proto === 'udp' ? [['Destination Port Range', r.ports.map(plage('-')).join(', ') || 'any']] : []),
    ...(r.nom ? [['Description', r.nom]] : []),
  ];
}

export function versWindows(r) {
  const entree = r.sens === 'entree';
  const nom = r.nom || `NetWiki ${r.action} ${r.proto}${r.ports.length ? ' ' + r.ports.map(plage('-')).join(' ') : ''}`;
  const protos = { tcp: ['TCP'], udp: ['UDP'], tous: ['Any'], icmp: r.v === 4 ? ['ICMPv4'] : r.v === 6 ? ['ICMPv6'] : ['ICMPv4', 'ICMPv6'] }[r.proto];
  const lignes = protos.map((p) => {
    const t = [`New-NetFirewallRule -DisplayName "${nom}${protos.length > 1 ? ' ' + p : ''}"`, `-Direction ${entree ? 'Inbound' : 'Outbound'}`, `-Action ${r.action === 'autoriser' ? 'Allow' : 'Block'}`, `-Protocol ${p}`];
    // En entrée, le port visé est celui de ce poste (LocalPort) ; en sortie, celui de la machine contactée (RemotePort).
    if (r.ports.length) t.push(`-${entree ? 'Local' : 'Remote'}Port ${r.ports.map(plage('-')).join(',')}`);
    if (r.source) t.push(`-${entree ? 'Remote' : 'Local'}Address ${r.source.texte}`);
    if (r.destination) t.push(`-${entree ? 'Local' : 'Remote'}Address ${r.destination.texte}`);
    return t.join(' ');
  });
  return [...lignes, '# Contrôle', `Get-NetFirewallRule -DisplayName "${nom}${protos.length > 1 ? '*' : ''}"`].join('\n');
}
