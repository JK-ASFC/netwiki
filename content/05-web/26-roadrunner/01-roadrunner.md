---
title: RoadRunner
description: Serveur d'applications PHP écrit en Go — installation, worker PSR-7, fichier .rr.yaml, service systemd, Nginx en façade, état et mesures, passage à la version 3, sauvegarde et dépannage.
tags: [roadrunner, php, psr-7, worker, serveur d'applications, spiral, laravel]
icon: gauge
verifie: 2026-12-26
version_testee: RoadRunner 3.5.0
source: https://docs.roadrunner.dev/
---

**RoadRunner** lance plusieurs processus PHP, les garde en mémoire et leur distribue les requêtes. L'application n'est chargée qu'une fois par processus, ce qui évite le coût du démarrage à chaque page. Il se place à côté de [[05-web/05-php-fpm/01-presentation-installation-pools|PHP-FPM]] ou de [[05-web/23-frankenphp/01-frankenphp|FrankenPHP]].

L'application doit fournir un **worker**, un script PHP qui boucle sur les requêtes. Une application PHP ancienne, écrite pour repartir de zéro à chaque page, ne convient pas sans adaptation.

## Installer

Il faut PHP en ligne de commande avec l'extension `sockets`, et [[05-web/05-php-fpm/03-runtime-php-systemes-composer|Composer]].

```bash
curl --fail --location --output roadrunner-3.5.0-linux-amd64.deb \
  https://github.com/roadrunner-server/roadrunner/releases/download/v3.5.0/roadrunner-3.5.0-linux-amd64.deb
sudo dpkg -i roadrunner-3.5.0-linux-amd64.deb
rr --version
```

Un paquet `.rpm` existe aussi. Sur macOS : `brew install roadrunner`. Éviter les images Alpine, que la documentation déconseille.

## Écrire le worker

```bash
composer require spiral/roadrunner-http nyholm/psr7
```

```php
<?php
// psr-worker.php
require __DIR__ . '/vendor/autoload.php';

use Nyholm\Psr7\Factory\Psr17Factory;
use Nyholm\Psr7\Response;
use Spiral\RoadRunner\Http\PSR7Worker;
use Spiral\RoadRunner\Worker;

$fabrique = new Psr17Factory();
$psr7 = new PSR7Worker(Worker::create(), $fabrique, $fabrique, $fabrique);

while (true) {
    try {
        $requete = $psr7->waitRequest();
        if ($requete === null) {
            break;
        }
    } catch (\Throwable $e) {
        $psr7->respond(new Response(400));
        continue;
    }

    try {
        $psr7->respond(new Response(200, [], "Bonjour\n"));
    } catch (\Throwable $e) {
        $psr7->respond(new Response(500));
        $psr7->getWorker()->error((string) $e);
    }
}
```

> [!WARNING]
> Ne rien écrire avec `echo` dans un worker : la sortie standard sert au dialogue avec RoadRunner. Ne jamais garder les données d'un utilisateur dans une variable qui survit à la requête.

## Configurer

```yaml
# .rr.yaml
version: "3"

server:
  command: "php psr-worker.php"

http:
  address: 127.0.0.1:8080
  pool:
    num_workers: 4
    max_jobs: 500

rpc:
  listen: tcp://127.0.0.1:6001
status:
  address: 127.0.0.1:2114
metrics:
  address: 127.0.0.1:2112

logs:
  mode: production
  level: info
```

`max_jobs` remplace un processus après 500 requêtes, ce qui limite les fuites de mémoire. Le port `rpc` commande le serveur : ne jamais l'ouvrir au réseau. Pour qu'OPcache serve aux workers, mettre `opcache.enable_cli=1` dans la configuration PHP.

```bash
rr serve                # démarrer, dans le dossier du fichier .rr.yaml
rr workers              # processus, mémoire et nombre de requêtes
rr reset                # recharger le code sans arrêter le serveur
```

## Lancer comme service

```ini
# /etc/systemd/system/rr.service
[Unit]
Description=Serveur d'applications PHP RoadRunner
After=network.target

[Service]
Type=notify
User=www-data
ExecStart=/usr/bin/rr serve -c /var/www/appli/.rr.yaml
KillMode=mixed
TimeoutStopSec=30
Restart=always
RestartSec=30

[Install]
WantedBy=multi-user.target
```

```bash
command -v rr           # reporter ce chemin dans ExecStart
sudo systemctl daemon-reload
sudo systemctl enable --now rr
```

## Mettre Nginx en façade

```nginx
server {
    listen 80;
    server_name appli.corp.exemple.fr;

    location / {
        proxy_pass http://127.0.0.1:8080;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Forwarded-Port $server_port;
    }
}
```

FastCGI est possible : régler `http.fcgi.address` à `tcp://127.0.0.1:9000`, puis utiliser `fastcgi_pass 127.0.0.1:9000;` avec `include fastcgi_params;`.

## Surveiller

```bash
curl -i 'http://127.0.0.1:2114/health?plugin=http'    # le serveur répond
curl -i 'http://127.0.0.1:2114/ready?plugin=http'     # au moins un worker est prêt
curl http://127.0.0.1:2112/metrics                    # format Prometheus
```

## Sauvegarde et mise à jour

- **À sauvegarder** : le code, `.rr.yaml`, `composer.lock` et l'unité systemd. RoadRunner ne garde pas de données propres dans cette configuration.
- **Passage de la version 2025 à la 3** : la configuration commence par `version: "3"`, et l'ordre des middlewares, la compression, les journaux et AMQP changent. Le module TCP n'existe plus : rester en 2025 s'il est utilisé. Suivre le [guide de migration](https://docs.roadrunner.dev/).

## Dépannage

| Symptôme | Cause probable | Solution |
| --- | --- | --- |
| Le worker ne démarre pas | Extension `sockets` absente ou erreur PHP | `php -m`, puis `php psr-worker.php` pour voir l'erreur |
| Erreur de dialogue avec le worker | `echo` ou avertissement PHP sur la sortie standard | Écrire dans le journal, corriger l'avertissement |
| Ancien code toujours servi | Processus gardés en mémoire | `rr reset` |
| `rr workers` ou `rr reset` échoue | Bloc `rpc` absent ou autre dossier | Ajouter `rpc`, ou préciser `-c /var/www/appli/.rr.yaml` |
| `rr stop` ne trouve pas le serveur | Fichier `.pid` non créé | Démarrer avec `rr serve -p`, ou passer par systemd |

## Voir aussi

- [[90-aide-memoire|Aide-mémoire RoadRunner]]
- [[05-web/03-nginx/05-reverse-proxy-repartition|Nginx : proxy et répartition de charge]]
- [[05-web/05-php-fpm/02-securite-exploitation|Sécuriser et exploiter PHP-FPM]]
