---
title: Kured
description: Redémarrer automatiquement les nœuds Kubernetes un par un avec Kured — installation, créneaux horaires, blocage par alertes, verrou et dépannage.
tags: [kured, kubernetes, mises à jour, redémarrage, noeuds]
icon: refresh-cw
source: https://github.com/kubereboot/website/tree/main/content/en/docs
---

**Kured** (*Kubernetes Reboot Daemon*) surveille sur chaque nœud le fichier `/var/run/reboot-required`, créé par Debian et Ubuntu quand une mise à jour demande un redémarrage. Il vide alors le nœud, le redémarre et le remet en service, **un seul à la fois**.

> [!NOTE] Ce qui a été contrôlé
> Le manifeste de la version 1.23.0, les réglages ci-dessous et la pose du verrou ont été acceptés par un cluster K3s. Aucun nœud n'a été redémarré pour cette fiche.

Kured n'installe pas les mises à jour : il complète `unattended-upgrades` ou un outil équivalent.

## Choisir la version

| Kured | Kubernetes prévu |
| --- | --- |
| 1.23.0 | 1.35 à 1.37 |
| 1.22.1 | 1.34 à 1.36 |
| 1.21.0 | 1.33 à 1.35 |
| 1.20.0 | 1.32 à 1.34 |

## Installer

Télécharger le manifeste, le régler, puis l'appliquer :

```bash
curl -LO https://github.com/kubereboot/kured/releases/download/1.23.0/kured-1.23.0-combined.yaml
nano kured-1.23.0-combined.yaml
kubectl apply -f kured-1.23.0-combined.yaml
kubectl -n kube-system get ds kured
```

Une carte Helm existe aussi dans le dépôt `kubereboot/charts`.

## Limiter les créneaux

Par défaut, Kured redémarre à toute heure. Dans le manifeste, enlever le `#` des lignes utiles :

```yaml
          command:
            - /usr/bin/kured
            - --reboot-sentinel=/sentinel/reboot-required
            - --period=15m
            - --reboot-days=tue,wed,thu
            - --start-time=2am
            - --end-time=5am
            - --time-zone=Europe/Paris
```

Le contrôle a lieu toutes les heures par défaut. Réduire `--period` si le créneau est court.

| Option | Rôle |
| --- | --- |
| `--drain-timeout` | Abandonne si le nœud ne se vide pas à temps |
| `--force-reboot` | Redémarre même si le nœud ne s'est pas vidé : à éviter |
| `--lock-ttl` | Libère le verrou après ce délai |
| `--lock-release-delay` | Attend avant de passer au nœud suivant |
| `--concurrency` | Nombre de nœuds redémarrés en même temps, 1 par défaut |
| `--notify-url` | Envoie une notification |

Sur Red Hat et dérivés, le fichier témoin n'existe pas. Utiliser une commande à la place :

```yaml
            - --reboot-sentinel-command=sh -c "! needs-restarting --reboothint"
```

## Ne pas redémarrer pendant un incident

```yaml
            - --prometheus-url=http://prometheus.monitoring.svc.cluster.local
            - --alert-filter-regexp=^RebootRequired$
            - --alert-firing-only=true
```

Toute alerte active dans [[06-supervision/02-prometheus/01-presentation-installation|Prometheus]] bloque alors les redémarrages, sauf celles que l'expression ignore. Kured publie aussi la mesure `kured_reboot_required` : créer une alerte si elle reste à 1 plus de 24 heures.

## Tester et suspendre

Provoquer un redémarrage, sur un nœud d'essai :

```bash
sudo touch /var/run/reboot-required
```

Suspendre tous les redémarrages en prenant le verrou, puis le rendre :

```bash
kubectl -n kube-system annotate ds kured weave.works/kured-node-lock='{"nodeID":"manuel"}'
kubectl -n kube-system annotate ds kured weave.works/kured-node-lock-
```

Le tiret final de la seconde commande supprime l'annotation.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Aucun nœud ne redémarre | Hors créneau, ou fuseau horaire en UTC par défaut | Vérifier `--time-zone` et les journaux du DaemonSet |
| Tout est bloqué après une panne | Verrou gardé par un nœud disparu | Supprimer l'annotation, ou définir `--lock-ttl=30m` |
| Le nœud ne se vide pas | PodDisruptionBudget trop strict | Augmenter le nombre de copies ou ajuster le budget |
| Redémarrages bloqués par une alerte | Alerte permanente | L'ignorer avec `--alert-filter-regexp` |

## Voir aussi

- [[13-conteneurs/04-kubernetes/07-exploitation-depannage|Exploitation de Kubernetes]].
- [[13-conteneurs/25-talos-linux/01-presentation-installation|Talos Linux]], qui gère ses mises à jour autrement.
