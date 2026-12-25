---
title: Référence complète des commandes
description: Référence de nft (options, commandes, objets, réinitialisation, surveillance), iptables, iptables-save, iptables-restore, iptables-apply et iptables-translate, firewall-cmd et firewall-offline-cmd (zones, politiques, services, ipset, règles enrichies, mode panique), ufw (syntaxe complète, routes, rapports, journalisation) et sshguard, avec des exemples testés.
tags: [nftables, iptables, firewalld, ufw, sshguard, référence, commandes]
icon: terminal
verifie: 2026-12-25
version_testee: nftables 1.0.9, iptables 1.8.10, firewalld 2.1.1, ufw 0.36.2, SSHGuard 2.4.2
source: https://www.netfilter.org/projects/nftables/manpage.html
---

Référence relevée avec l'aide et les pages de manuel de chaque outil. Explications : [[01-nftables-iptables|nftables et iptables]] · [[02-firewalld-ufw|firewalld et UFW]] · [[03-sshguard|SSHGuard]].

## `nft`

`nft [options] [commandes]`, `nft -f fichier` ou `nft -i` (interactif). Un fichier est appliqué **en entier ou pas du tout**.

| Option | Rôle |
| --- | --- |
| `-f, --file` · `-c, --check` | Lire un fichier (`-` pour l'entrée standard) · vérifier sans appliquer |
| `-D, --define nom=valeur` · `-I, --includepath` | Définir une variable · dossier des fichiers inclus |
| `-o, --optimize` | Proposer des règles regroupées ; avec `-c`, sans rien changer |
| `-a, --handle` · `-e, --echo` | Afficher les numéros de règle · afficher ce qui vient d'être ajouté |
| `-s, --stateless` · `-t, --terse` | Sans les compteurs · sans le contenu des ensembles |
| `-j, --json` | Format JSON |
| `-n, --numeric` · `-y` · `-p` · `-T` | Tout en nombres · priorités · protocoles · heures |
| `-S, --service` · `-N, --reversedns` · `-u, --guid` | Noms de services · noms DNS · noms d'utilisateurs |
| `-d, --debug <niveau>` | `scanner`, `parser`, `eval`, `netlink`, `mnl`, `proto-ctx`, `segtree`, `all` |

| Commande | Objets et effet |
| --- | --- |
| `add` · `create` | Ajouter ; `create` échoue si l'objet existe déjà |
| `insert rule` | Placer en tête, ou à `index <n>` ou `position <numéro>` |
| `replace rule` · `delete rule` | Avec `handle <numéro>` |
| `delete` · `destroy` | Supprimer ; `destroy` ne se plaint pas si l'objet est absent |
| `list` | `ruleset`, `tables`, `table`, `chains`, `chain`, `sets`, `set`, `maps`, `map`, `counters`, `quotas`, `limits`, `flowtables`, `hooks` |
| `flush` | `ruleset`, `table`, `chain`, `set`, `map` |
| `rename chain` | Renommer une chaîne |
| `get element` | Un élément est-il dans l'ensemble ? |
| `reset` | Lire puis remettre à zéro : `counter`, `counters`, `quota`, `quotas`, `rule`, `rules`, `set`, `map`, `element` |
| `monitor` | Suivre les changements ; `monitor trace` suit les paquets marqués par `meta nftrace set 1` |
| `describe` | Type et valeurs d'une expression |

```bash
sudo nft -c -f /etc/nftables.conf
sudo nft -a list chain inet filtre entree
sudo nft insert rule inet filtre entree index 0 tcp dport 25 drop
sudo nft replace rule inet filtre entree handle 14 tcp dport 8080 accept
sudo nft add element inet filtre bannis '{ 198.51.100.77 timeout 5m comment "balayage" }'
sudo nft get element inet filtre bannis '{ 198.51.100.77 }'
sudo nft reset counter inet filtre c_web
sudo nft reset rules table inet filtre
sudo nft describe ct state
sudo nft destroy table inet ancienne
```

> [!NOTE]
> Entourer d'apostrophes tout ce qui contient `{`, `;` ou `"` : l'interpréteur de commandes les traiterait lui-même.

### Exemple complet

Ce fichier a été chargé sans erreur avec nftables 1.0.9 :

```text
define ADMINS = { 10.0.99.0/24 }
table inet filtre {
  counter c_web { }
  quota q_jour { over 100 mbytes; }
  limit l_web { rate 10/second burst 20 packets; }
  set force_brute {
    type ipv4_addr
    flags dynamic,timeout
    timeout 1h
    size 1000
  }
  set couples { type ipv4_addr . inet_service; elements = { 10.0.20.1 . 5432 }; }
  map decisions { type inet_service : verdict; elements = { 443 : accept }; }
  chain entree {
    type filter hook input priority filter; policy accept;
    ip saddr $ADMINS tcp dport 22 accept
    tcp dport 22 ct state new add @force_brute { ip saddr limit rate over 10/minute } drop
    tcp dport vmap @decisions
    ip saddr . tcp dport @couples accept
    tcp dport 80 limit name "l_web" counter name "c_web" accept
    tcp dport 8443 ct count over 100 reject with tcp reset
    udp dport 53 reject with icmpx port-unreachable
    log prefix "nft: " group 2
  }
}
```

La politique y est `accept` pour l'essai ; en production, `drop` après avoir autorisé l'administration.

## `iptables` et `ip6tables`

| Commande | Rôle |
| --- | --- |
| `-A` · `-I [n]` · `-R <n>` | Ajouter à la fin · insérer (en tête par défaut) · remplacer |
| `-D <n>` ou `-D <règle>` | Supprimer par numéro ou par contenu |
| `-C <règle>` | La règle existe-t-elle ? Code 0 si oui, pratique dans un script |
| `-L [chaîne]` · `-S [chaîne]` | Lister · lister sous forme de commandes |
| `-F` · `-Z` | Vider · remettre les compteurs à zéro |
| `-N` · `-X` · `-E <ancien> <nouveau>` | Créer · supprimer · renommer une chaîne |
| `-P <chaîne> ACCEPT\|DROP` | Politique par défaut |

> [!WARNING]
> `-F` ne change pas la politique. Vider `INPUT` quand elle est à `DROP` coupe l'accès : exécuter d'abord `iptables -P INPUT ACCEPT`.

| Option | Rôle |
| --- | --- |
| `-t` | Table : `filter` (défaut), `nat`, `mangle`, `raw`, `security` |
| `-p` · `-s` · `-d` · `-i` · `-o` | Protocole · source · destination · interface d'entrée · de sortie (`eth+` : toutes celles qui commencent ainsi) |
| `!` avant l'option | Inverser le critère |
| `-j` · `-g` | Cible · aller à une chaîne sans revenir |
| `-m` | Module de correspondance |
| `-f` | Fragments suivants uniquement |
| `-n` · `-v` · `-x` · `--line-numbers` | Sans résolution de noms · détails · valeurs exactes · numéros |
| `-w [secondes]` | Attendre le verrou, à mettre dans les scripts |
| `-c <paquets> <octets>` | Initialiser les compteurs |
| `-4` · `-6` | Ligne réservée à IPv4 · à IPv6 dans un fichier commun |

### Options des modules

| Module ou cible | Options |
| --- | --- |
| `conntrack` | `--ctstate`, `--ctproto`, `--ctorigsrc`, `--ctorigdst`, `--ctorigdstport`, `--ctstatus`, `--ctexpire`, `--ctdir` |
| `multiport` | `--sports`, `--dports`, `--ports` |
| `hashlimit` | `--hashlimit-name`, `--hashlimit-upto`, `--hashlimit-above`, `--hashlimit-burst`, `--hashlimit-mode srcip,dstport`, `--hashlimit-srcmask`, `--hashlimit-htable-expire` |
| `recent` | `--name`, `--set`, `--rcheck`, `--update`, `--remove`, `--seconds`, `--hitcount`, `--reap`, `--rttl`, `--rsource`, `--rdest`, `--mask` |
| `REJECT` | `--reject-with` : `icmp-port-unreachable` (défaut), `icmp-host-unreachable`, `icmp-admin-prohibited`, `tcp-reset` |
| `LOG` | `--log-prefix`, `--log-level`, `--log-uid`, `--log-ip-options`, `--log-tcp-options`, `--log-tcp-sequence`, `--log-macdecode` |
| `DNAT` | `--to-destination`, `--random`, `--persistent` |

`iptables -m <module> -h` et `iptables -j <cible> -h` affichent l'aide complète.

```bash
sudo iptables -A INPUT -p tcp --dport 22 -m hashlimit --hashlimit-name ssh \
  --hashlimit-above 10/minute --hashlimit-mode srcip -j DROP
```

### Sauvegarder, tester, traduire

| Commande | Options |
| --- | --- |
| `iptables-save` | `-c` (avec compteurs), `-t <table>`, `-f <fichier>` |
| `iptables-restore` | `--test`, `-n, --noflush` (ajouter sans vider), `-c`, `-T <table>`, `-w`, `-v` |
| `iptables-apply` | `-t <secondes>`, `-w <fichier>` (garder si tout va bien), `-c <commande>` |
| `iptables-restore-translate` | `-f <fichier>` : traduire toute une sauvegarde en nftables |

```bash
sudo iptables-restore --test /etc/iptables/rules.v4
sudo iptables-apply -t 60 /etc/iptables/rules.v4          # retour arrière si vous ne confirmez pas
iptables-restore-translate -f /etc/iptables/rules.v4 > regles.nft
```

## `firewall-cmd`

Sans `--permanent`, le changement est immédiat et temporaire. Avec, il n'est actif qu'après `--reload`.

| Domaine | Options |
| --- | --- |
| État | `--state`, `--reload`, `--complete-reload` (coupe les connexions), `--check-config`, `--runtime-to-permanent`, `--reset-to-defaults` |
| Refus journalisés | `--get-log-denied`, `--set-log-denied=all\|unicast\|broadcast\|multicast\|off` |
| Zones | `--get-zones`, `--get-active-zones`, `--get-default-zone`, `--set-default-zone=`, `--list-all-zones`, `--info-zone=`, `--new-zone=`, `--delete-zone=`, `--get-zone-of-interface=`, `--get-zone-of-source=` |
| Portée | `--zone=`, `--policy=`, `--permanent`, `--timeout=` (`30s`, `10m`, `1h`) |
| Interfaces et sources | `--add-interface=`, `--change-interface=`, `--remove-interface=`, `--list-interfaces`, `--add-source=`, `--change-source=`, `--remove-source=`, `--list-sources` |
| Urgence | `--panic-on` (**coupe tout**, SSH compris), `--panic-off`, `--query-panic` |

Contenu d'une zone ou d'une politique : chaque élément accepte `--add-…`, `--remove-…`, `--query-…` et `--list-…`.

| Élément | Exemple |
| --- | --- |
| Service · port · port source | `--add-service=https` · `--add-port=8443/tcp` · `--add-source-port=68/udp` |
| Protocole · blocage ICMP | `--add-protocol=gre` · `--add-icmp-block=echo-request` |
| Redirection | `--add-forward-port=port=443:proto=tcp:toport=8443:toaddr=10.0.20.10` |
| Masquerade · transit dans la zone | `--add-masquerade` · `--add-forward` |
| Règle enrichie | `--add-rich-rule='rule family="ipv4" source address="10.0.20.0/24" accept'` |

| Réglage permanent | Valeurs |
| --- | --- |
| `--set-target=` | Zone : `default`, `ACCEPT`, `DROP`, `REJECT` ; politique : `CONTINUE`, `ACCEPT`, `DROP`, `REJECT` |
| `--set-priority=` | Priorité (aussi `--set-ingress-priority=` et `--set-egress-priority=` pour une zone) |
| `--add-icmp-block-inversion` | N'autoriser que les types ICMP listés |

### Politiques : filtrer entre deux zones

```bash
sudo firewall-cmd --permanent --new-policy=lan-vers-dmz
sudo firewall-cmd --permanent --policy=lan-vers-dmz --add-ingress-zone=internal
sudo firewall-cmd --permanent --policy=lan-vers-dmz --add-egress-zone=dmz
sudo firewall-cmd --permanent --policy=lan-vers-dmz --add-service=https
sudo firewall-cmd --permanent --policy=lan-vers-dmz --set-target=REJECT
sudo firewall-cmd --reload && sudo firewall-cmd --info-policy=lan-vers-dmz
```

Autres : `--get-policies`, `--get-active-policies`, `--list-all-policies`, `--delete-policy=`, `--list-ingress-zones`, `--list-egress-zones`.

### Services, ipset et règles enrichies

```bash
sudo firewall-cmd --permanent --new-service=monapp
sudo firewall-cmd --permanent --service=monapp --add-port=8443/tcp
sudo firewall-cmd --permanent --new-ipset=bannis --type=hash:net
sudo firewall-cmd --permanent --ipset=bannis --add-entry=203.0.113.0/24
sudo firewall-cmd --permanent --zone=drop --add-source=ipset:bannis
sudo firewall-cmd --permanent --add-rich-rule='rule family="ipv4" service name="ssh" log prefix="ssh " level="info" limit value="3/m" accept limit value="10/m"'
```

| Objet | Options |
| --- | --- |
| Service | `--get-services`, `--info-service=`, `--new-service=`, `--delete-service=` ; avec `--service=` : `--add-port=`, `--add-protocol=`, `--add-source-port=`, `--add-helper=`, `--set-destination=`, `--add-include=`, `--set-description=`, `--set-short=` |
| ipset | `--get-ipsets`, `--get-ipset-types`, `--info-ipset=`, `--new-ipset=` avec `--type=` et `--option=`, `--delete-ipset=` ; avec `--ipset=` : `--add-entry=`, `--remove-entry=`, `--query-entry=`, `--get-entries`, `--add-entries-from-file=`, `--remove-entries-from-file=` |
| Type ICMP · assistant | `--get-icmptypes`, `--info-icmptype=`, `--new-icmptype=` · `--get-helpers`, `--info-helper=`, `--new-helper=` avec `--module=` |

Forme d'une règle enrichie, dans cet ordre : `rule [family] [priority]`, `source` ou `destination` (`address`, `mac`, `ipset`), un élément (`service`, `port`, `protocol`, `icmp-block`, `icmp-type`, `masquerade`, `forward-port`, `source-port`), puis `log`, `nflog` ou `audit`, puis `accept`, `reject`, `drop` ou `mark`. La priorité va de -32768 à 32767, la plus basse passe en premier. `limit value` s'écrit `nombre/durée` avec `s`, `m`, `h` ou `d`.

> [!NOTE]
> L'interface directe (`--direct`) est dépréciée et disparaîtra : utiliser les règles enrichies et les politiques. `--lockdown-on`, `--lockdown-off` et `--query-lockdown` limitent les programmes autorisés à modifier le pare-feu.

`firewall-offline-cmd` accepte la plupart de ces options quand le service est arrêté (image système, installation automatisée) et écrit directement la configuration permanente. Codes de retour : `0` réussite, `2` mauvaise option, autre valeur selon l'erreur ; les `--query-…` renvoient `0` pour oui et `1` pour non.

## `ufw`

```text
ufw [--dry-run] [rule] [delete] [insert N | prepend] allow|deny|reject|limit
    [in|out [on INTERFACE]] [log|log-all] [proto PROTOCOLE]
    [from ADRESSE [port PORT | app PROFIL]] [to ADRESSE [port PORT | app PROFIL]] [comment TEXTE]
```

| Commande | Rôle |
| --- | --- |
| `enable` · `disable` · `reload` · `reset` | Activer, y compris au démarrage · désactiver · relire · revenir à l'état d'origine |
| `default allow\|deny\|reject incoming\|outgoing\|routed` | Politique par défaut |
| `status` · `status verbose` · `status numbered` | État · avec politiques et journal · avec numéros |
| `allow` · `deny` · `reject` · `limit` | Autoriser · ignorer · refuser en répondant · limiter (6 connexions en 30 s) |
| `insert <n>` · `prepend` | Placer la règle au rang voulu · en tête |
| `delete <n>` · `delete <règle>` | Supprimer |
| `route …` | Même syntaxe pour le trafic **traversant** la machine |
| `app list` · `app info <profil>` · `app update <profil>` · `app default <politique>` | Profils d'applications |
| `show <rapport>` | `raw`, `builtins`, `before-rules`, `user-rules`, `after-rules`, `logging-rules`, `listening`, `added` |
| `logging off\|low\|medium\|high\|full` | `low` : paquets bloqués ; `medium` : nouvelles connexions en plus ; au-delà, très bavard |
| `--dry-run` · `--force` | Montrer sans appliquer · sans confirmation (`enable`, `delete`, `reset`) |

```bash
sudo ufw --dry-run allow in on eth0 to any port 80 proto tcp comment 'site public'
sudo ufw allow proto tcp from any to any port 80,443
sudo ufw allow 6000:6007/tcp                       # plage : le protocole est obligatoire
sudo ufw route allow in on eth1 out on eth2
sudo ufw allow log-all 22/tcp
sudo ufw show added                                # règles saisies, même si ufw est désactivé
sudo ufw show listening                            # ports ouverts et règles qui s'y appliquent
```

## `sshguard`

Le service lit `sshguard.conf` ; ces options remplacent ses réglages si on lance le programme à la main.

| Option | Rôle |
| --- | --- |
| `-a <score>` | Seuil de blocage (30) |
| `-b <score>:<fichier>` | Liste noire permanente |
| `-p <secondes>` · `-s <secondes>` | Durée du premier blocage (120) · mémoire des attaques (1800) |
| `-w <adresse ou fichier>` | Liste blanche (répétable) ; un chemin commence par `/` ou `.` |
| `-i <fichier>` | Fichier du numéro de processus |
| `-h` · `-v` | Aide · version |

`SSHGUARD_DEBUG=1` rend le blocage bavard. *Backends* fournis par le paquet Debian et Ubuntu, dans `/usr/libexec/sshguard/` : `sshg-fw-nft-sets`, `sshg-fw-iptables`, `sshg-fw-ipset`, `sshg-fw-firewalld`, `sshg-fw-hosts`, `sshg-fw-pf`, `sshg-fw-ipfw`, `sshg-fw-ipfilter`, `sshg-fw-null` (détection seule).

Aide-mémoire condensé : [[90-aide-memoire|aide-mémoire]].
