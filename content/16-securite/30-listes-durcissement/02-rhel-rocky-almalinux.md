---
title: Durcissement de RHEL, Rocky et AlmaLinux
description: Liste de durcissement d’un serveur RHEL, Rocky Linux ou AlmaLinux : pour chaque point, la commande de contrôle, le résultat attendu et la correction (dnf-automatic, signatures, SSH, authselect et faillock, sudo, noyau, SELinux, firewalld, chiffrement, fichiers), avec les repères du guide ANSSI-BP-028.
tags: [durcissement, sécurité, rhel, rocky, almalinux, anssi, contrôle, selinux, faillock]
icon: shield-check
source: https://github.com/ComplianceAsCode/content/blob/master/controls/anssi.yml
---

Chaque point se lit en trois temps : contrôler, comparer, corriger si besoin. Les repères « R… » renvoient au guide **ANSSI-BP-028** (recommandations de configuration d’un système GNU/Linux). Les contrôles et les valeurs suivent les règles du projet [ComplianceAsCode](https://github.com/ComplianceAsCode/content), qui traduit ce guide en vérifications.

> [!WARNING]
> Essayez d'abord sur une machine de test et gardez une session ouverte pendant les changements de SSH, de PAM ou de pare-feu. Un contrôle ne modifie rien ; une correction, si.

## Mises à jour

### Mises à jour automatiques (R61)

Les correctifs s’installent sans attendre quelqu’un.

```bash Contrôle
systemctl is-active dnf-automatic.timer
sudo grep apply_updates /etc/dnf/automatic.conf
```

**Attendu :** `active`, puis `apply_updates = yes`

```bash Correction
sudo dnf install dnf-automatic
sudo sed -i 's/^apply_updates.*/apply_updates = yes/' /etc/dnf/automatic.conf
sudo systemctl enable --now dnf-automatic.timer
```

### Paquets signés (R59)

`gpgcheck=0` accepte un paquet modifié en route.

```bash Contrôle
grep -r "gpgcheck=0" /etc/yum.repos.d/ ; grep gpgcheck /etc/dnf/dnf.conf
```

**Attendu :** aucun `gpgcheck=0`, et `gpgcheck=1` dans `dnf.conf`

```bash Correction
sudo sed -i 's/gpgcheck\s*=.*/gpgcheck=1/g' /etc/yum.repos.d/*
```

La correction change aussi `repo_gpgcheck` : la relire si un dépôt ne signe pas ses métadonnées.

### Services inutiles (R58, R62)

Un service absent ne peut pas être attaqué. Chaque port ouvert doit avoir une raison.

```bash Contrôle
sudo ss -tulpn
rpm -q telnet-server rsh-server tftp-server ypserv xinetd
```

**Attendu :** seuls les services voulus écoutent ; aucun des paquets cités n’est installé

```bash Correction
sudo systemctl disable --now SERVICE
sudo dnf remove PAQUET
```

## Accès distant

### Pas de connexion SSH en root (R33)

Chaque administrateur se connecte avec son compte, puis utilise `sudo` : on sait qui a fait quoi.

```bash Contrôle
sudo sshd -T | grep -i permitrootlogin
```

**Attendu :** `permitrootlogin no`

```sshconfig /etc/ssh/sshd_config.d/10-durcissement.conf
PermitRootLogin no
PermitEmptyPasswords no
ClientAliveInterval 600
```

```bash Correction
sudo sshd -t && sudo systemctl restart sshd
```

`sshd -T` montre la configuration réellement appliquée. Pour aller plus loin (clés seules, groupes autorisés) : [[01-openssh/03-configuration-durcissement|durcissement d’OpenSSH]].

### Pas de mot de passe vide en SSH

Un compte sans mot de passe ne doit jamais ouvrir une session à distance.

```bash Contrôle
sudo sshd -T | grep -i permitemptypasswords
```

**Attendu :** `permitemptypasswords no`

La correction est dans le fichier du point précédent.

## Comptes

### Un seul compte avec l’UID 0

Un second compte d’UID 0 est un autre root, souvent laissé par une intrusion.

```bash Contrôle
awk -F: '$3 == 0 {print $1}' /etc/passwd
```

**Attendu :** `root`, seul

Un autre nom apparaît : chercher d’où il vient avant de le supprimer.

### Mots de passe dans /etc/shadow

Aucune empreinte ne doit se trouver dans `/etc/passwd`, lisible par tous.

```bash Contrôle
awk -F: '$2 != "x" {print $1}' /etc/passwd
```

**Attendu :** aucune ligne

Un compte affiché avec `*` ou `!` en deuxième champ est verrouillé : ce n’est pas une empreinte.

### Longueur des mots de passe (R31)

Quinze caractères au moins, selon la valeur retenue pour ce guide.

```bash Contrôle
grep -rE "^\s*minlen" /etc/security/pwquality.conf /etc/security/pwquality.conf.d/
```

**Attendu :** `minlen = 15`

```bash Correction
echo "minlen = 15" | sudo tee /etc/security/pwquality.conf.d/10-durcissement.conf
```

S’applique au prochain changement de mot de passe, pas aux mots de passe existants.

### Blocage après des échecs (R31)

Trois essais ratés en quinze minutes bloquent le compte pendant quinze minutes.

```bash Contrôle
authselect current
grep -E '^(deny|fail_interval|unlock_time)' /etc/security/faillock.conf
```

**Attendu :** `with-faillock` dans la liste, puis les trois valeurs ci-dessous

```ini /etc/security/faillock.conf
deny = 3
fail_interval = 900
unlock_time = 900
```

```bash Correction
sudo authselect enable-feature with-faillock
```

`faillock --user alice --reset` débloque un compte. Ne jamais modifier à la main les fichiers de `/etc/pam.d/` gérés par authselect.

### Droits de /etc/shadow (R50)

Le fichier contient les empreintes des mots de passe.

```bash Contrôle
stat -c "%a %U %G" /etc/shadow
```

**Attendu :** `0 root root`

```bash Correction
sudo chown root:root /etc/shadow
sudo chmod 0000 /etc/shadow
```

### Déconnexion des sessions oubliées (R32)

Une console laissée ouverte sur un compte d’administration est une porte ouverte.

```bash Contrôle
grep TMOUT /etc/profile /etc/profile.d/*.sh
```

**Attendu :** `TMOUT=600` (dix minutes)

```bash /etc/profile.d/tmout.sh
TMOUT=600
readonly TMOUT
export TMOUT
```

S’applique aux sessions ouvertes ensuite.

### sudo dans un vrai terminal (R39)

Empêche un programme lancé par `sudo` de rester accroché au terminal après sa fin.

```bash Contrôle
sudo grep -ri 'use_pty' /etc/sudoers /etc/sudoers.d/
```

**Attendu :** une ligne `Defaults use_pty`

```bash Correction
echo 'Defaults use_pty' | sudo tee /etc/sudoers.d/10-durcissement
sudo chmod 0440 /etc/sudoers.d/10-durcissement
sudo visudo -c
```

### Pas d’exclusion dans sudo (R42)

« Tout sauf cette commande » se contourne : il suffit de copier la commande sous un autre nom.

```bash Contrôle
sudo grep -rE '^[^#]*=.*!' /etc/sudoers /etc/sudoers.d/
```

**Attendu :** aucune règle de la forme `ALL, !/usr/bin/…`

```bash Correction
sudo visudo
```

Donner la liste des commandes permises, jamais celle des commandes interdites.

## Noyau et réseau

### Fuites d’information et débogage (R9, R11)

Limite ce qu’un compte ordinaire peut apprendre du noyau ou des programmes des autres.

```bash Contrôle
sudo sysctl kernel.dmesg_restrict \
  kernel.kptr_restrict \
  kernel.perf_event_paranoid \
  kernel.randomize_va_space \
  kernel.sysrq \
  kernel.unprivileged_bpf_disabled \
  kernel.yama.ptrace_scope \
  net.core.bpf_jit_harden
```

**Attendu :** les valeurs du fichier ci-dessous

```ini /etc/sysctl.d/60-noyau.conf
kernel.dmesg_restrict = 1
kernel.kptr_restrict = 2
kernel.perf_event_paranoid = 2
kernel.randomize_va_space = 2
kernel.sysrq = 0
kernel.unprivileged_bpf_disabled = 1
kernel.yama.ptrace_scope = 1
net.core.bpf_jit_harden = 2
```

```bash Correction
sudo sysctl --system
```

`sysctl --system` recharge tous les fichiers sans redémarrer. `kernel.sysrq = 0` supprime les raccourcis clavier de secours sur la console. `kernel.unprivileged_bpf_disabled = 2`, valeur par défaut d’Ubuntu, convient aussi.

### Fichiers et liens (R14)

Bloque des attaques classiques dans les dossiers partagés comme `/tmp`, et les copies de mémoire des programmes privilégiés.

```bash Contrôle
sysctl fs.suid_dumpable \
  fs.protected_fifos \
  fs.protected_regular \
  fs.protected_symlinks \
  fs.protected_hardlinks
```

**Attendu :** les valeurs du fichier ci-dessous

```ini /etc/sysctl.d/61-fichiers.conf
fs.suid_dumpable = 0
fs.protected_fifos = 2
fs.protected_regular = 2
fs.protected_symlinks = 1
fs.protected_hardlinks = 1
```

```bash Correction
sudo sysctl --system
```

### Pile IPv4 et IPv6 (R12, R13)

Refuse les redirections et les paquets dont la source est falsifiée.

```bash Contrôle
sysctl net.ipv4.conf.all.accept_redirects \
  net.ipv4.conf.default.accept_redirects \
  net.ipv4.conf.all.send_redirects \
  net.ipv4.conf.default.send_redirects \
  net.ipv4.conf.all.accept_source_route \
  net.ipv4.conf.default.accept_source_route \
  net.ipv4.conf.all.rp_filter \
  net.ipv4.conf.default.rp_filter \
  net.ipv4.tcp_syncookies \
  net.ipv6.conf.all.accept_redirects
```

**Attendu :** les valeurs du fichier ci-dessous

```ini /etc/sysctl.d/62-reseau.conf
net.ipv4.conf.all.accept_redirects = 0
net.ipv4.conf.default.accept_redirects = 0
net.ipv4.conf.all.send_redirects = 0
net.ipv4.conf.default.send_redirects = 0
net.ipv4.conf.all.accept_source_route = 0
net.ipv4.conf.default.accept_source_route = 0
net.ipv4.conf.all.rp_filter = 1
net.ipv4.conf.default.rp_filter = 1
net.ipv4.tcp_syncookies = 1
net.ipv6.conf.all.accept_redirects = 0
```

```bash Correction
sudo sysctl --system
```

Le filtrage par chemin inverse (`rp_filter`) ne convient pas à un routeur dont l’aller et le retour passent par des liens différents. `net.ipv4.ip_forward` n’est pas dans la liste : Docker, Kubernetes et les VPN en ont besoin. Sur une machine qui ne route rien, il doit valoir 0.

## Confinement et pare-feu

### SELinux en mode bloquant (R37)

SELinux limite ce qu’un service compromis peut lire ou lancer.

```bash Contrôle
getenforce
grep ^SELINUX= /etc/selinux/config
```

**Attendu :** `Enforcing`, puis `SELINUX=enforcing`

```bash Correction
sudo sed -i 's/^SELINUX=.*/SELINUX=enforcing/' /etc/selinux/config
sudo fixfiles onboot
sudo systemctl reboot
```

Si SELinux était désactivé, passer d’abord par `permissive` et lire les refus dans le journal d’audit. `fixfiles onboot` remet les étiquettes au redémarrage, ce qui peut être long.

### Pare-feu actif

Seuls les ports voulus sont joignables, même si un service de trop démarre.

```bash Contrôle
sudo systemctl is-active firewalld
sudo firewall-cmd --list-all
```

**Attendu :** `active`, et seulement les services voulus

```bash Correction
sudo dnf install firewalld
sudo systemctl enable --now firewalld
```

### Algorithmes de chiffrement

Une seule règle fixe les algorithmes de TLS, SSH et Kerberos pour tout le système.

```bash Contrôle
update-crypto-policies --show
update-crypto-policies --is-applied
```

**Attendu :** `DEFAULT` ou plus strict, et `The configured policy is applied`

```bash Correction
sudo update-crypto-policies --set DEFAULT
```

Une valeur `LEGACY` rouvre d’anciens algorithmes : chercher quel service l’a demandée.

### Journal d’audit (R33, R73)

auditd garde la trace des actions sensibles.

```bash Contrôle
sudo systemctl is-active auditd
```

**Attendu :** `active`

```bash Correction
sudo dnf install audit
sudo systemctl enable --now auditd
```

## Fichiers

### Fichiers sans propriétaire (R53)

Le prochain compte créé avec le même numéro en deviendrait propriétaire.

```bash Contrôle
sudo find / -xdev -nouser 2>/dev/null
```

**Attendu :** aucune ligne

```bash Correction
sudo chown UTILISATEUR FICHIER
```

`-xdev` reste sur un seul système de fichiers : relancer la commande pour `/var`, `/home` et les autres montages.

### Dossiers ouverts à tous (R54)

Sans le bit « sticky », n’importe qui peut supprimer les fichiers des autres.

```bash Contrôle
sudo find / -type d \( -perm -0002 -a ! -perm -1000 \) -print 2>/dev/null
```

**Attendu :** aucune ligne

```bash Correction
sudo chmod a+t DOSSIER
```

### Fichiers modifiables par tous (R54)

Un script modifiable par tous et lancé par root donne la machine.

```bash Contrôle
sudo find / -xdev -type f -perm -002
```

**Attendu :** aucune ligne

```bash Correction
sudo chmod o-w FICHIER
```

### Programmes à droits élevés (R56)

Un fichier SUID s’exécute avec les droits de son propriétaire. Chacun doit venir d’un paquet connu.

```bash Contrôle
sudo find / -xdev -type f -perm -4000
```

**Attendu :** uniquement des programmes venus d’un paquet et utiles

```bash Correction
rpm -qf FICHIER
sudo chmod u-s FICHIER
```

La première commande dit de quel paquet vient le fichier. La seconde retire le droit, seulement si personne n’en a besoin.

## Aller plus loin

- [[08-lynis/01-installation-audit|Lynis]] refait ce tour en une commande et donne une note.
- [[17-openscap/01-presentation-installation|OpenSCAP]] vérifie un profil complet, dont ceux de l'ANSSI, et produit un rapport.
