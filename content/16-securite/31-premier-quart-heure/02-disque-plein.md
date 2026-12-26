---
title: Disque plein, le premier quart d'heure
description: Un disque ou une partition est plein — trouver ce qui prend la place (df, du, inodes, fichiers supprimés encore ouverts), libérer de l'espace sans rien casser sous Linux et Windows, agrandir, et ce qu'il ne faut pas supprimer.
tags: [disque plein, no space left on device, espace disque, inodes, journalctl, incident, urgence]
icon: hard-drive
---

Le message est souvent `No space left on device`, mais une base qui refuse d'écrire, une connexion impossible ou un service qui ne démarre plus ont parfois la même cause.

> [!CAUTION]
> Ne supprimez jamais à la main les fichiers d'une base de données, même ceux qui s'appellent « log » : les journaux de transactions de PostgreSQL (`pg_wal`), MySQL (`binlog`) ou SQL Server (`.ldf`) **sont** des données. Ne lancez pas de redémarrage « pour voir » : un système plein peut ne pas repartir.

## Minutes 0 à 5 : trouver

```bash Linux : quel système de fichiers est plein
df -h
df -i
```

`df -i` compte les inodes, c'est-à-dire le nombre de fichiers. À 100 %, le disque refuse d'écrire même s'il reste de la place : chercher un dossier qui contient des centaines de milliers de petits fichiers.

```bash Linux : ce qui prend la place, dossier par dossier
sudo du -xh --max-depth=1 / 2>/dev/null | sort -h | tail
sudo du -xh --max-depth=1 /var 2>/dev/null | sort -h | tail
```

`-x` reste sur le même système de fichiers. Descendre ensuite dans le dossier le plus gros.

```bash Linux : fichiers supprimés mais encore ouverts
sudo lsof +L1
```

Si `df` annonce plein et que `du` ne trouve rien, un programme garde ouvert un fichier déjà supprimé. La place revient quand ce programme redémarre.

```powershell Windows : volumes, puis plus gros fichiers
Get-Volume | Format-Table DriveLetter, FileSystemLabel, SizeRemaining, Size
Get-ChildItem C:\ -Recurse -File -ErrorAction SilentlyContinue | Sort-Object Length -Descending | Select-Object -First 20 Length, LastWriteTime, FullName
```

## Minutes 5 à 10 : libérer sans risque

Ces commandes ne retirent que des données recréées toutes seules ou des journaux anciens.

```bash Linux : journaux de systemd
journalctl --disk-usage
sudo journalctl --vacuum-size=500M
```

```bash Linux : cache des paquets
sudo apt clean          # Debian, Ubuntu
sudo dnf clean all      # RHEL, Rocky, AlmaLinux
```

```bash Docker : voir, puis retirer ce qui ne sert plus
docker system df
docker image prune
```

Un journal d'application énorme se vide sans être supprimé, ce qui évite de redémarrer le service :

```bash
sudo truncate -s 0 /var/log/application/enorme.log
```

```powershell Windows : outil de nettoyage du disque
cleanmgr /d C:
```

> [!WARNING]
> `docker system prune --volumes` et `docker volume prune` suppriment des **volumes**, donc parfois des données. Pas dans l'urgence.

## Minutes 10 à 15 : remettre en route

1. Vérifier la place : `df -h`. Viser au moins 10 % de libre, pas quelques mégaoctets.
2. Redémarrer les services qui se sont arrêtés, la base de données en premier.
3. Vérifier qu'elle accepte les écritures, et que la dernière sauvegarde est complète : elle a peut-être échoué faute de place.

Si rien ne peut être supprimé, agrandir. Avec LVM et de la place dans le groupe de volumes :

```bash
sudo vgs
sudo lvextend -r -L +10G /dev/mapper/vg0-var
```

`-r` agrandit aussi le système de fichiers.

## Causes fréquentes

| Ce qui remplit | Où regarder | Suite |
| --- | --- | --- |
| Journaux sans rotation | `/var/log` | Régler `logrotate`, trouver l'erreur répétée |
| WAL de PostgreSQL | `pg_wal` | Archivage en échec ou emplacement de réplication abandonné : [[02-postgresql/08-exploitation-depannage\|PostgreSQL]] |
| Images et journaux Docker | `/var/lib/docker` | [[01-docker/05-securite-exploitation\|Docker]] |
| Instantanés oubliés | baie, hyperviseur, `vssadmin list shadowstorage` | Fixer une durée de conservation |
| Sauvegarde locale | dossier de la sauvegarde | L'envoyer ailleurs que sur le disque sauvegardé |

## Pour que cela ne revienne pas

- [ ] Alerte à 80 %, puis à 90 %, sur l'espace **et** sur les inodes
- [ ] `/var` ou les journaux sur leur propre volume
- [ ] Taille limitée des journaux : `SystemMaxUse=` dans `/etc/systemd/journald.conf`
