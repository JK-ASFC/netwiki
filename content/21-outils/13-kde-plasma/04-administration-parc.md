---
title: Administrer un parc
description: Imposer des réglages KDE Plasma 6 à un parc de postes Linux — valeurs par défaut dans /etc/xdg, kreadconfig6 et kwriteconfig6, verrouillage [$i], Kiosk et restrictions d'actions (shell_access, run_command), verrouillage de l'écran, bureau à distance KRDP.
tags: [kde plasma, kiosk, kwriteconfig6, verrouillage, parc, krdp, xdg]
icon: lock
---

Pour les réglages d'un seul poste, voir [[02-configuration-exploitation|Configuration et exploitation]].

## Fichiers de configuration

Plasma stocke ses réglages dans des fichiers texte `*rc` : `~/.config/` pour l'utilisateur, **`/etc/xdg/`** pour les valeurs par défaut de tous.

```bash
kreadconfig6 --file kscreenlockerrc --group Daemon --key Timeout
kwriteconfig6 --file kscreenlockerrc --group Daemon --key Timeout 5            # minutes avant verrouillage
kwriteconfig6 --file kscreenlockerrc --group Daemon --key Autolock true
kwriteconfig6 --file kdeglobals --group KDE --key SingleClick false
systemctl --user restart plasma-plasmashell     # relancer le panneau après certains changements
```

## Verrouiller un réglage : `[$i]`

Le marqueur `[$i]` (immuable) placé après un groupe ou une clé dans un fichier de `/etc/xdg` empêche l'utilisateur de le modifier :

```ini /etc/xdg/kscreenlockerrc
[Daemon][$i]
Autolock=true
LockOnResume=true
Timeout=5
```

## Kiosk : restreindre les actions

```ini /etc/xdg/kdeglobals
[KDE Action Restrictions][$i]
action/run_command=false
shell_access=false
action/lock_screen=true
action/logout=true
```

| Restriction | Effet |
| --- | --- |
| `shell_access=false` | Pas de terminal ni de commande shell depuis les applications KDE |
| `action/run_command=false` | Désactive le lanceur de commandes (KRunner) |
| `action/options_configure` | Accès aux boîtes de configuration des applications |
| `plasma/allow_configure_when_locked` | Modification du bureau et des panneaux verrouillés |

Pour verrouiller la disposition du bureau : clic droit sur le bureau → *Verrouiller les composants graphiques*, ou dans un script de mise en page Plasma déployé dans `/usr/share/plasma/layout-templates/`.

## Bureau à distance

Plasma 6 inclut **KRDP** (*Configuration du système → Bureau à distance*), un serveur RDP pour la session en cours. Pour des sessions indépendantes, utiliser xrdp.

Pour GNOME : [[13-environnements-bureau/02-gnome|administrer GNOME]]. Commandes : [[90-aide-memoire|aide-mémoire]].
