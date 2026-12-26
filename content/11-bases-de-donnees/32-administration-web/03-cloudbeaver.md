---
title: CloudBeaver
description: Déployer CloudBeaver Community avec Docker, le placer derrière Nginx, sauvegarder son espace de travail, le mettre à jour et récupérer l'accès administrateur.
tags: [cloudbeaver, dbeaver, docker, administration web, sql]
icon: cloud
source: https://github.com/dbeaver/cloudbeaver/wiki
---

**CloudBeaver** est la version serveur de [[21-outils/04-developpement/07-dbeaver|DBeaver]]. À la différence de phpMyAdmin et d'Adminer, il a ses **propres comptes** : l'administrateur déclare les connexions aux bases et les partage avec l'équipe. L'édition Community est sous licence Apache 2.0.

> [!NOTE] Fiche écrite d'après la documentation
> Les commandes viennent du wiki officiel. Elles n'ont pas été rejouées pour cette fiche.

## Installer avec Docker

```bash
docker run --name cloudbeaver -d --restart unless-stopped \
  -p 127.0.0.1:8978:8978 \
  -v /var/cloudbeaver/workspace:/opt/cloudbeaver/workspace \
  dbeaver/cloudbeaver:latest
```

Le volume contient toute la configuration : comptes, connexions et scripts. Sans lui, tout est perdu à la suppression du conteneur.

Ouvrir ensuite la page sur le port 8978. L'assistant demande un nom de serveur et le **compte administrateur** : le faire aussitôt, avant d'exposer le service.

## Placer Nginx devant

CloudBeaver utilise des WebSockets, à laisser passer :

```nginx
server {
    listen 443 ssl;
    server_name bases.corp.exemple.fr;
    ssl_certificate     /etc/ssl/bases/fullchain.pem;
    ssl_certificate_key /etc/ssl/bases/privkey.pem;
    client_max_body_size 500M;

    location / {
        proxy_pass http://127.0.0.1:8978;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

Pour voir la vraie adresse des clients, ajouter le paramètre `forwardProxy:true` à la configuration du serveur.

## Base interne

CloudBeaver range ses comptes, ses droits et l'historique des requêtes dans une base interne. L'édition Community utilise **H2**, un fichier de l'espace de travail. PostgreSQL, MariaDB, Oracle et SQL Server sont aussi pris en charge.

## Sauvegarder et mettre à jour

Un espace de travail ouvert par une version récente ne peut pas revenir à une version plus ancienne. Le copier avant chaque mise à jour :

```bash
docker stop cloudbeaver
sudo tar czf /srv/sauvegardes/cloudbeaver.tar.gz -C /var/cloudbeaver workspace
docker rm cloudbeaver
docker pull dbeaver/cloudbeaver:latest
```

Relancer ensuite la commande `docker run` d'installation.

## Récupérer l'accès administrateur

1. Arrêter le conteneur.
2. Dans `workspace/.data/.cloudbeaver.runtime.conf`, supprimer la ligne `serverName`.
3. Redémarrer : l'assistant de première configuration revient et permet de définir un administrateur.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Page chargée mais interface figée | WebSockets bloqués par le proxy | Ajouter les en-têtes `Upgrade` et `Connection` |
| Base sur l'hôte injoignable | `localhost` désigne le conteneur | Indiquer l'adresse de l'hôte ou un réseau Docker commun |
| Export natif PostgreSQL impossible | `pg_dump` absent de l'image Community | Lancer `pg_dump` sur le serveur de base |
| Comptes perdus après recréation | Volume non monté | Monter `/opt/cloudbeaver/workspace` |

## Voir aussi

- [[01-phpmyadmin|phpMyAdmin]] et [[02-adminer|Adminer]], plus légers.
