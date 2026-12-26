// Parcours guidés : des articles existants dans un ordre d'apprentissage. Un test vérifie que chaque chemin existe.
// Copyright (c) 2026 JK-ASFC — licence MIT (voir LICENSE).

const suite = (dossier, ...noms) => noms.map((n) => `${dossier}/${n}.md`);

export const PARCOURS = [
  {
    id: 'reseau', titre: 'Débutant réseau', icon: 'network', but: 'Comprendre le trajet d’un paquet, nommer et adresser les machines, puis relier deux sites.',
    etapes: [
      { titre: 'Les couches', pages: suite('21-outils/24-diagnostic-osi', '01-demarche-et-encapsulation', '02-anatomie-en-tetes', '03-couches-1-2-physique-liaison', '04-couche-3-reseau', '05-couche-4-transport', '07-couche-7-application') },
      { titre: 'Observer', pages: suite('21-outils/02-reseau-diagnostic', '06-dig-mtr-curl', '01-wireshark-capture', '02-wireshark-analyse', '03-nmap') },
      { titre: 'Nommer et adresser', pages: [...suite('02-dns/03-dnsmasq', '01-presentation-installation', '02-dns', '03-dhcp'), '02-dns/01-bind9/01-presentation.md'] },
      { titre: 'S’entraîner et relier', pages: ['21-outils/19-labos-reseau/01-gns3-containerlab.md', ...suite('08-acces-distant-vpn/03-wireguard', '01-presentation-installation', '03-site-a-site-routage')] },
    ],
  },
  {
    id: 'linux', titre: 'Administrateur Linux', icon: 'terminal', but: 'Installer un serveur, l’administrer à distance, le surveiller, le sauvegarder, puis automatiser.',
    etapes: [
      { titre: 'Le système', pages: [...suite('24-systemes-exploitation/01-debian-ubuntu', '01-presentation-installation', '02-administration-securite'), '21-outils/10-shells-terminal/02-shells-bash-zsh-fish-nushell.md', '21-outils/16-gestion-reseau-linux/01-networkmanager-networkd-connman.md'] },
      { titre: 'L’accès à distance', pages: suite('08-acces-distant-vpn/01-openssh', '01-presentation', '03-configuration-durcissement', '04-cles-certificats') },
      { titre: 'Disques, heure et journaux', pages: ['09-fichiers-partage/29-lvm-mdadm/01-lvm2.md', '09-fichiers-partage/29-lvm-mdadm/02-mdadm.md', '18-infrastructure-systeme/01-chrony/01-presentation-client.md', '15-journalisation/12-systemd-journald/01-presentation-utilisation.md'] },
      { titre: 'Protéger et automatiser', pages: ['16-securite/27-pare-feu-linux/01-nftables-iptables.md', ...suite('19-sauvegarde/01-restic', '01-presentation-installation', '02-retention-automatisation-exploitation'), '14-devops/01-git/01-presentation-installation.md', ...suite('17-automatisation/01-ansible', '01-presentation-installation', '02-playbooks-roles')] },
    ],
  },
  {
    id: 'securite', titre: 'Sécurité', icon: 'shield-check', but: 'Réduire la surface d’attaque, contrôler les réglages, détecter les intrusions et garder des traces.',
    etapes: [
      { titre: 'Fermer les accès', pages: ['16-securite/27-pare-feu-linux/01-nftables-iptables.md', '08-acces-distant-vpn/01-openssh/03-configuration-durcissement.md', '08-acces-distant-vpn/01-openssh/07-mfa-annuaire-depannage.md', '16-securite/01-fail2ban/01-presentation-configuration.md'] },
      { titre: 'Mots de passe et certificats', pages: ['21-outils/03-cybersecurite/06-keepassxc-bitwarden.md', '16-securite/20-acme-certbot/01-certbot.md', '16-securite/19-audit-tls/01-presentation-utilisation.md'] },
      { titre: 'Contrôler', pages: ['16-securite/08-lynis/01-installation-audit.md', '16-securite/17-openscap/01-presentation-installation.md', '16-securite/03-aide/01-installation-utilisation.md', '21-outils/02-reseau-diagnostic/08-greenbone-openvas.md', '16-securite/18-scanners-web/01-nuclei.md'] },
      { titre: 'Détecter et garder des traces', pages: ['15-journalisation/01-rsyslog/02-centralisation-tls.md', ...suite('16-securite/05-suricata', '01-presentation-installation', '02-regles-ips'), ...suite('15-journalisation/05-wazuh', '01-presentation-installation', '02-detection-conformite')] },
    ],
  },
  {
    id: 'auto-hebergement', titre: 'Auto-hébergement', icon: 'house', but: 'Héberger ses services chez soi, avec un nom, un certificat, une sauvegarde et une surveillance.',
    etapes: [
      { titre: 'Les bases', pages: ['31-auto-hebergement/01-plateformes-auto-hebergement/01-presentation-comparatif.md', ...suite('13-conteneurs/01-docker', '01-presentation-installation', '03-reseaux-volumes', '04-compose', '05-securite-exploitation')] },
      { titre: 'Publier proprement', pages: ['07-proxy-cache/05-nginx-proxy-manager/01-presentation-installation-exploitation.md', '02-dns/09-dns-filtrants/01-adguard-home.md', '08-acces-distant-vpn/03-wireguard/02-acces-distant.md'] },
      { titre: 'Des services utiles', pages: ['01-annuaire-identite/08-vaultwarden/01-presentation-installation.md', '09-fichiers-partage/08-nextcloud/01-presentation-installation.md', '20-multimedia-services/01-jellyfin/01-presentation-installation.md', '31-auto-hebergement/07-dashboards/01-homepage-homarr-dashy.md'] },
      { titre: 'Tenir dans la durée', pages: ['19-sauvegarde/01-restic/01-presentation-installation.md', '19-sauvegarde/01-restic/03-backrest.md', '06-supervision/21-disponibilite-pages-statut/01-uptime-kuma-gatus.md', '31-auto-hebergement/06-gestion-docker/01-dockge-yacht-komodo.md'] },
    ],
  },
];

/** Avancement d'un parcours : articles présents, lus, et le prochain à lire. */
export function avancement(parcours, lus, existe = () => true) {
  const pages = parcours.etapes.flatMap((e) => e.pages).filter(existe);
  const faits = pages.filter((p) => lus[p]);
  return { total: pages.length, faits: faits.length, suivant: pages.find((p) => !lus[p]) || null };
}
