---
title: phpMyAdmin, Adminer et CloudBeaver — aide-mémoire des commandes
description: Commandes et chemins utiles pour phpMyAdmin (paquet, conf.d, Docker), Adminer (modules, empreinte SQLite) et CloudBeaver (Docker, sauvegarde).
tags: [aide-mémoire, phpmyadmin, adminer, cloudbeaver]
icon: terminal
---

Explications : [[01-phpmyadmin|phpMyAdmin]] · [[02-adminer|Adminer]] · [[03-cloudbeaver|CloudBeaver]].

## phpMyAdmin

```bash
sudo apt install phpmyadmin
php -l /etc/phpmyadmin/conf.d/99-local.php     # vérifier un réglage local
docker run --name phpmyadmin -d -e PMA_HOST=db.corp.exemple.fr -p 127.0.0.1:8080:80 phpmyadmin:latest
```

## Adminer

```bash
php -S 127.0.0.1:8099 -t /var/www/adminer      # essai sur son poste
php -m                                         # extensions PHP présentes
php -r 'echo password_hash("mot-de-passe-long", PASSWORD_DEFAULT), "\n";'
```

## CloudBeaver

```bash
docker logs -f cloudbeaver
docker stop cloudbeaver
sudo tar czf /srv/sauvegardes/cloudbeaver.tar.gz -C /var/cloudbeaver workspace
```
