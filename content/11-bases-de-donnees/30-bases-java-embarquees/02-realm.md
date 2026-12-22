---
title: Realm
description: Realm — base de données objet embarquée pour applications mobiles et de bureau (Android, iOS, .NET, Flutter, React Native, Node.js), composants communautaires (Apache 2.0) : modèle objet, fichiers .realm, chiffrement, migrations de schéma, Realm Studio pour inspecter et modifier les fichiers, fin du service MongoDB Atlas Device Sync (2025) et alternatives (SQLite, PowerSync, ObjectBox).
tags: [realm, mobile, base embarquée, android, ios, realm studio]
icon: info
---

**Realm** stocke des **objets** directement dans un fichier `.realm` au sein d'une application mobile ou de bureau, avec mises à jour réactives de l'interface. Racheté par MongoDB, il servait de client hors ligne à **Atlas Device Sync** ; MongoDB a arrêté ce service et ses SDK le **30 septembre 2025**. La base locale continue sous forme de projet libre, sans synchronisation.

Pour l'administrateur ou le support, Realm apparaît surtout lors du **diagnostic d'une application** : examiner ou corriger un fichier `.realm` récupéré sur un poste ou un appareil.

## Realm Studio

Application de bureau (Windows, macOS, Linux) depuis les versions GitHub `realm/realm-studio` : ouvrir un fichier `.realm` (clé de chiffrement de 64 octets en hexadécimal si l'application chiffre), parcourir les classes, modifier ou exporter (CSV, schéma).

<!-- CAPTURE: Realm Studio — ouverture d'un fichier .realm et vue des objets | _assets/realm-studio.png -->

## Points d'attention

- Les fichiers sont liés à une **version de format** : une ancienne version de Studio ne lit pas un fichier écrit par un SDK récent (et inversement, l'ouverture peut **mettre à jour** le format — travailler sur une copie).
- Chiffrement AES-256 optionnel ; la clé est gérée par l'application (Keychain/Keystore).
- Nouveau projet : SQLite (avec Room, GRDB, Drift…), ou des solutions de synchronisation maintenues (PowerSync, ObjectBox, Couchbase Lite).

## Reprendre une application existante

| Situation | Conséquence |
| --- | --- |
| Base **locale** uniquement | L'application continue de fonctionner ; les SDK ne reçoivent plus de mises à jour de MongoDB |
| **Device Sync** utilisé | La synchronisation est arrêtée : il faut la remplacer ou la retirer |
| Comptes gérés par **App Services** | Authentification arrêtée également : prévoir un autre fournisseur d'identité |

MongoDB indique que les versions **20 et suivantes** des SDK n'ont plus de synchronisation. Des branches `community`, sans le code de Device Sync, existent pour C++, Flutter, Kotlin, .NET, JavaScript et Swift. Contrôlez leur activité récente avant de vous engager : une application mobile doit suivre chaque nouvelle version d'Android et d'iOS.

## Récupérer les données

1. Travailler sur une **copie** du fichier `.realm` ; ignorer les fichiers `.lock` et `.management`, propres à la session.
2. Obtenir la clé de chiffrement auprès de l'éditeur si le fichier est protégé : sans elle, il est illisible.
3. Ouvrir la copie avec Realm Studio et exporter les classes en CSV.
4. Importer ces fichiers dans la nouvelle base, puis comparer le nombre d'objets.

Pour une migration sans intervention des utilisateurs, la nouvelle version de l'application lit l'ancien fichier au premier lancement, recopie les objets dans SQLite, puis le supprime.

Commandes : [[90-aide-memoire|aide-mémoire]].
