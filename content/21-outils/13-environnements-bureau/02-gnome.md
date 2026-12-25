---
title: Administrer GNOME
description: Réglages et verrouillage de GNOME pour un parc de postes Linux — gsettings, dconf, profils et bases système, clés verrouillées, bannière et liste des utilisateurs de GDM, extensions gnome-extensions, bureau à distance RDP avec grdctl.
tags: [gnome, dconf, gsettings, gdm, verrouillage, parc, rdp]
icon: settings
---

Sur un parc de postes Linux, l'administrateur impose quelques réglages : **verrouillage de l'écran**, bannière légale, applications favorites, désactivation de fonctions. Pour KDE Plasma, voir [[13-kde-plasma/04-administration-parc|sa propre fiche]].

## GNOME

### gsettings : réglages d'un utilisateur

```bash
gsettings list-recursively org.gnome.desktop.screensaver      # clés et valeurs
gsettings get org.gnome.desktop.session idle-delay
gsettings set org.gnome.desktop.session idle-delay 300        # écran éteint après 5 min
gsettings set org.gnome.desktop.screensaver lock-enabled true
gsettings set org.gnome.desktop.interface clock-show-seconds true
gsettings reset org.gnome.desktop.session idle-delay
dconf watch /                                                 # voir quelles clés changent quand on clique dans Paramètres
```

`dconf watch /` est le moyen le plus rapide de trouver la clé correspondant à une option de l'interface.

### dconf : réglages imposés à tous

1. Déclarer une base système dans le profil `user` :

```ini /etc/dconf/profile/user
user-db:user
system-db:local
```

2. Écrire les valeurs par défaut :

```ini /etc/dconf/db/local.d/00-securite
[org/gnome/desktop/session]
idle-delay=uint32 300

[org/gnome/desktop/screensaver]
lock-enabled=true
lock-delay=uint32 0

[org/gnome/desktop/lockdown]
disable-user-switching=true
```

3. Verrouiller les clés que l'utilisateur ne doit pas modifier :

```text /etc/dconf/db/local.d/locks/securite
/org/gnome/desktop/session/idle-delay
/org/gnome/desktop/screensaver/lock-enabled
/org/gnome/desktop/screensaver/lock-delay
```

4. Compiler la base (à refaire après chaque modification) :

```bash
sudo dconf update
```

Les nouvelles valeurs s'appliquent à la prochaine ouverture de session.

### Écran de connexion (GDM)

```ini /etc/dconf/profile/gdm
user-db:user
system-db:gdm
file-db:/usr/share/gdm/greeter-dconf-defaults
```

```ini /etc/dconf/db/gdm.d/01-connexion
[org/gnome/login-screen]
banner-message-enable=true
banner-message-text='Accès réservé aux personnes autorisées. Les connexions sont journalisées.'
disable-user-list=true
```

```bash
sudo dconf update && sudo systemctl restart gdm     # coupe les sessions ouvertes
```

### Extensions

```bash
gnome-extensions list --enabled
gnome-extensions info appindicatorsupport@rgcjonas.gmail.com
gnome-extensions enable  appindicatorsupport@rgcjonas.gmail.com
gnome-extensions disable appindicatorsupport@rgcjonas.gmail.com
```

Sur un parc, installer les extensions par paquets (par exemple `gnome-shell-extension-appindicator`) et les activer pour tous par la clé dconf `org/gnome/shell/enabled-extensions`. Les extensions peuvent casser à chaque nouvelle version de GNOME : les limiter au nécessaire.

### Bureau à distance (RDP)

```bash
grdctl status
grdctl rdp enable
grdctl rdp set-credentials alice 'Mot-De-Passe-RDP'
grdctl rdp disable-view-only           # autoriser le contrôle (et pas seulement l'affichage)
```

Ce partage concerne la session ouverte de l'utilisateur. Les versions récentes de GNOME proposent aussi une **connexion à distance** à l'écran de connexion (*Paramètres → Système → Bureau à distance → Connexion à distance*), utilisable sans session ouverte.

## KDE Plasma

Valeurs par défaut dans `/etc/xdg/`, verrouillage `[$i]`, restrictions Kiosk et bureau à distance : voir [[13-kde-plasma/04-administration-parc|administrer KDE Plasma sur un parc]].

Voir aussi : [[01-panorama-choix|choisir un bureau]] · [[03-xfce-mate-cinnamon-lxqt-cosmic|XFCE, MATE, Cinnamon, LXQt, COSMIC]]. Commandes : [[90-aide-memoire|aide-mémoire]].
