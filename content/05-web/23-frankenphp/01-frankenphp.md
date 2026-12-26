---
title: FrankenPHP
description: Serveur d'applications PHP construit sur Caddy — installation (script, paquets, Docker), Caddyfile et php_server, mode worker, extensions, passage depuis Nginx et PHP-FPM, supervision, limites connues, sauvegarde et dépannage.
tags: [frankenphp, php, caddy, serveur web, worker, laravel, symfony, https]
icon: rocket
verifie: 2026-12-26
version_testee: FrankenPHP 1.14.3
source: https://frankenphp.dev/docs/
---

**FrankenPHP** réunit dans un seul programme le serveur web [[05-web/04-caddy/01-presentation-installation|Caddy]] et l'interpréteur PHP. Il remplace le couple Nginx et [[05-web/05-php-fpm/01-presentation-installation-pools|PHP-FPM]] : HTTPS automatique, HTTP/2, HTTP/3 et compression sont déjà là.

| Mode | Fonctionnement | Usage |
| --- | --- | --- |
| **Classique** | Chaque requête repart de zéro, comme avec PHP-FPM | N'importe quelle application PHP |
| **Worker** | L'application est chargée une fois et reste en mémoire | Symfony, Laravel ou code prévu pour cela |

## Installer

### Paquet Debian et Ubuntu

```bash
VERSION=85
sudo curl https://pkg.henderkes.com/api/packages/${VERSION}/debian/repository.key -o /etc/apt/keyrings/static-php${VERSION}.asc
echo "deb [signed-by=/etc/apt/keyrings/static-php${VERSION}.asc] https://pkg.henderkes.com/api/packages/${VERSION}/debian php-zts main" | sudo tee /etc/apt/sources.list.d/static-php${VERSION}.list
sudo apt update
sudo apt install frankenphp
```

`VERSION` choisit la version de PHP (`85` pour PHP 8.5). Une extension s'ajoute avec `sudo apt install php-zts-<extension>`.

| Élément | Emplacement |
| --- | --- |
| Configuration | `/etc/frankenphp/Caddyfile` |
| Un fichier par site | `/etc/frankenphp/Caddyfile.d/*.caddyfile` |
| Réglages PHP | `/etc/php-zts/php.ini` |
| Service | `frankenphp.service`, utilisateur `frankenphp` |

### Script, macOS et Windows

```bash
curl https://frankenphp.dev/install.sh | sh          # Linux et macOS : lire le script avant de le lancer
brew install dunglas/frankenphp/frankenphp           # macOS avec Homebrew
```

```powershell
irm https://frankenphp.dev/install.ps1 | iex
```

### Docker

```yaml
services:
  php:
    image: dunglas/frankenphp
    restart: always
    environment:
      SERVER_NAME: appli.corp.exemple.fr
    ports:
      - "80:80"
      - "443:443"
      - "443:443/udp"
    volumes:
      - ./:/app/public
      - caddy_data:/data
      - caddy_config:/config

volumes:
  caddy_data:
  caddy_config:
```

Le volume `caddy_data` contient les certificats : le conserver évite de les redemander à chaque recréation du conteneur.

## Essayer dans un dossier

```bash
frankenphp php-server --root public/ --listen :8080
frankenphp php-cli script.php
frankenphp version
```

## Configurer un site

```caddyfile
appli.corp.exemple.fr {
	root /var/www/appli/public
	encode zstd br gzip
	php_server
}
```

`php_server` sert les fichiers statiques et envoie le reste à `index.php`. Contrôler puis appliquer :

```bash
frankenphp validate --config /etc/frankenphp/Caddyfile
sudo systemctl reload frankenphp
```

## Mode worker

Le script de l'application contient une boucle qui traite les requêtes sans recharger le code :

```php
<?php
// public/worker.php
$traiter = function () {
    static $compteur = 0;
    echo 'Requête ', ++$compteur;
};
while (frankenphp_handle_request($traiter)) {
    gc_collect_cycles();
}
```

```caddyfile
appli.corp.exemple.fr {
	root /var/www/appli/public
	php_server {
		root /var/www/appli/public
		worker {
			file worker.php
			num 4
			match *
		}
	}
}
```

`num` fixe le nombre de workers et `match *` leur envoie toutes les adresses. Pour Laravel, Octane fait ce travail : `php artisan octane:install --server=frankenphp`.

> [!WARNING]
> En mode worker, les variables statiques et globales **survivent d'une requête à l'autre**. Ne jamais y garder les données d'un utilisateur.

Après une mise à jour du code, redémarrer les workers par l'API d'administration, accessible seulement depuis la machine :

```bash
curl -X POST http://localhost:2019/frankenphp/workers/restart
```

## Remplacer Nginx et PHP-FPM

1. Installer FrankenPHP et les extensions PHP de l'application.
2. Écrire un site avec `root` et `php_server`, sur un autre port.
3. Tester l'application, puis arrêter Nginx et PHP-FPM et passer sur les ports 80 et 443.

Derrière un autre proxy, déclarer son adresse avec l'option `trusted_proxies static` de Caddy, sinon l'application voit l'adresse du proxy.

## Surveiller

Ajouter `metrics` dans le bloc global du Caddyfile, puis lire les mesures au format [[06-supervision/02-prometheus/01-presentation-installation|Prometheus]] :

```bash
curl http://localhost:2019/metrics
```

## Limites connues

- Les extensions `imap` et `pcov` ne sont pas compatibles.
- Un dépassement de la limite de mémoire **stricte** arrête tout le serveur : garder un service qui redémarre seul.
- Préférer une image Debian à Alpine : la bibliothèque musl est moins rapide et pose plus de problèmes.

## Sauvegarde et mise à jour

- **À sauvegarder** : `/etc/frankenphp`, `/etc/php-zts`, le code et les données de l'application. Sous Docker, ajouter le volume `caddy_data`.
- **Mise à jour** : `sudo apt update && sudo apt install --only-upgrade frankenphp`, ou `docker compose pull` puis `docker compose up -d`.
- **Vérifier un binaire** téléchargé sur GitHub : `gh attestation verify frankenphp-linux-x86_64 --repo php/frankenphp`.

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Le service ne démarre pas | Caddyfile invalide | `frankenphp validate --config …`, puis `journalctl -u frankenphp` |
| Ancien code toujours servi | Workers non redémarrés | Appeler `/frankenphp/workers/restart` |
| Le worker ne reçoit pas la requête | Adresse hors de son `match` | Mettre `match *` et vérifier le `root` du bloc `php_server` |
| Extension absente | Paquet `php-zts-…` manquant | L'installer, puis contrôler avec `frankenphp php-cli -r 'print_r(get_loaded_extensions());'` |
| Pas de certificat | Ports 80 et 443 fermés ou DNS faux | Voir [[05-web/04-caddy/05-exploitation-depannage\|le dépannage de Caddy]] |

## Voir aussi

- [[90-aide-memoire|Aide-mémoire FrankenPHP]]
- [[05-web/26-roadrunner/01-roadrunner|RoadRunner]]
- [[05-web/04-caddy/02-caddyfile-https|Caddyfile et HTTPS]]
