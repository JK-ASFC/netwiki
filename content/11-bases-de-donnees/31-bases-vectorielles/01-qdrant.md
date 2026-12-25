---
title: Qdrant
description: Qdrant — base de données vectorielle open source (Rust, Apache 2.0) pour la recherche sémantique et le RAG : installation (Docker, binaire, Helm Kubernetes, Qdrant Cloud), API REST (6333) et gRPC (6334), collections et métriques de distance (Cosine, Dot, Euclid, Manhattan), insertion de points avec charge utile (payload), index HNSW et ses paramètres, recherche et recherche par lots, filtrage par payload et index de payload, quantification (scalaire, binaire, produit), instantanés, multitenancy, alias, API key et exploitation.
tags: [qdrant, base vectorielle, embeddings, rag, hnsw, recherche sémantique]
icon: info
verifie: 2026-12-25
version_testee: Qdrant 1.21
source: https://qdrant.tech/documentation/
---

**Qdrant** (Rust, Apache 2.0) est une base **vectorielle** dédiée : elle stocke des vecteurs (*embeddings*) avec une **charge utile** JSON (métadonnées) et retrouve les plus proches voisins avec un **filtrage** riche. On l'emploie pour la recherche sémantique, le RAG, la recommandation et la déduplication, quand [[13-extensions-postgresql/04-pgvector|pgvector]] ne suffit plus (très gros volumes, filtrage avancé, quantification, API dédiée).

## Installation

```bash
# Docker (le plus simple) — API REST 6333, gRPC 6334, tableau de bord /dashboard
docker run -d --name qdrant -p 6333:6333 -p 6334:6334 \
  -v $PWD/qdrant_storage:/qdrant/storage qdrant/qdrant
curl -s http://localhost:6333/healthz
```

> [!WARNING]
> Une installation neuve n'a **aucune authentification** et écoute sur toutes les interfaces. Avant toute mise en réseau, définir une clé d'API et activer TLS (voir [Sécurité](#sécurité)).

Le stockage doit être un disque local ou un volume bloc : NFS et S3 ne conviennent pas. Sous Windows avec Docker, utiliser un **volume nommé** (`docker volume create qdrant-storage`) plutôt qu'un dossier Windows monté, qui peut provoquer des pertes de données.

| Méthode | Détail |
| --- | --- |
| Binaire | Archives par plate-forme (Linux, macOS, Windows) depuis les *releases* GitHub |
| Docker Compose | Service `qdrant/qdrant` + volume `/qdrant/storage` + fichier `config/production.yaml` |
| Kubernetes | `helm repo add qdrant https://qdrant.to/helm` puis `helm install qdrant qdrant/qdrant` |
| Qdrant Cloud | Service géré (offre gratuite pour tester) |

Ports : **6333** (HTTP, métriques), **6334** (gRPC), **6335** (échanges entre nœuds d'un cluster, à ne jamais exposer).

Configuration : `/qdrant/config/production.yaml` dans le conteneur (ou variables `QDRANT__SERVICE__API_KEY`, `QDRANT__SERVICE__HTTP_PORT`…). Le tableau de bord web est sur `http://localhost:6333/dashboard`.

## Collection

```bash
# Créer une collection : dimension + métrique de distance
# (4 pour l'exemple ; mettre la dimension du modèle d'embeddings, par exemple 1536)
curl -s -X PUT http://localhost:6333/collections/documents \
  -H 'Content-Type: application/json' -d '{
    "vectors": { "size": 4, "distance": "Cosine" },
    "hnsw_config": { "m": 16, "ef_construct": 100 },
    "optimizers_config": { "default_segment_number": 2 }
  }'
```

| Distance | Usage |
| --- | --- |
| `Cosine` | Similarité cosinus (la plus courante pour les *embeddings*) |
| `Dot` | Produit scalaire |
| `Euclid` | Distance L2 |
| `Manhattan` | Distance L1 |

Qdrant gère aussi les **vecteurs nommés** (plusieurs vecteurs par point), les **vecteurs creux** (`sparse_vectors`, recherche lexicale/hybride) et les vecteurs multiples (ColBERT).

## Insérer des points

```bash
curl -s -X PUT http://localhost:6333/collections/documents/points \
  -H 'Content-Type: application/json' -d '{
    "points": [
      { "id": 1, "vector": [0.12, -0.03, 0.44, 0.27],
        "payload": { "titre": "Panne WAN", "categorie": "reseau", "annee": 2026 } },
      { "id": 2, "vector": [0.08, 0.21, -0.15, 0.36],
        "payload": { "titre": "Sauvegarde", "categorie": "stockage", "annee": 2025 } }
    ]
  }'
```

## Rechercher et filtrer

```bash
# k plus proches voisins avec filtre sur la charge utile
curl -s -X POST http://localhost:6333/collections/documents/points/query \
  -H 'Content-Type: application/json' -d '{
    "query": [0.10, -0.01, 0.40, 0.30],
    "limit": 5,
    "with_payload": true,
    "filter": {
      "must": [ { "key": "categorie", "match": { "value": "reseau" } } ],
      "must_not": [ { "key": "annee", "range": { "lt": 2020 } } ]
    },
    "params": { "hnsw_ef": 128 }
  }'
```

Pour que le filtrage reste rapide, créez un **index de payload** sur les champs filtrés :

```bash
curl -s -X PUT http://localhost:6333/collections/documents/index \
  -H 'Content-Type: application/json' -d '{ "field_name": "categorie", "field_schema": "keyword" }'
```

`hnsw_ef` (au moment de la requête) règle le compromis rappel/latence ; `m` et `ef_construct` (à la création) règlent la qualité de l'index. La **quantification** réduit l'empreinte mémoire :

```bash
# Quantification scalaire (int8) : ~4× moins de RAM, reclassement sur les vecteurs d'origine
curl -s -X PATCH http://localhost:6333/collections/documents \
  -H 'Content-Type: application/json' -d '{
    "quantization_config": { "scalar": { "type": "int8", "quantile": 0.99, "memory": "pinned" } }
  }'
```

`memory` choisit où garder les données : `pinned` (toujours en RAM), `cached` (chargé au démarrage, le système peut l'évincer) ou `cold` (lu sur disque à la demande). Ce réglage date de la version 1.19 ; avant, on écrivait `"always_ram": true`.

| Méthode | Compression | Quand |
| --- | --- | --- |
| `turbo` (TurboQuant, depuis la 1.18) | 4× à 32× (8× par défaut) | Bon choix général, sauf avec la distance `Manhattan` |
| `scalar` (`int8`) | 4× | Perte de précision très faible |
| `binary` | 16× à 32× | Le plus rapide ; vecteurs de grande dimension, avec reclassement |
| `product` | jusqu'à 64× | Mémoire très limitée, précision secondaire |

## Client Python

`pip install qdrant-client`. Ici, `emb` est le vecteur (liste de nombres) produit par le modèle d'embeddings. L'ancienne méthode `recreate_collection` est dépréciée, et elle effaçait la collection existante.

```python
from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct, Filter, FieldCondition, MatchValue

cli = QdrantClient(url="http://localhost:6333", api_key="MA_CLE")
if not cli.collection_exists("documents"):
    cli.create_collection("documents", vectors_config=VectorParams(size=len(emb), distance=Distance.COSINE))
cli.upsert("documents", [PointStruct(id=1, vector=emb, payload={"categorie": "reseau"})])
res = cli.query_points("documents", query=emb, limit=5,
    query_filter=Filter(must=[FieldCondition(key="categorie", match=MatchValue(value="reseau"))]))
```

## Exploitation

```bash
curl -s http://localhost:6333/collections/documents | jq '.result.status, .result.points_count'
curl -s -X POST http://localhost:6333/collections/documents/snapshots       # instantané
curl -s http://localhost:6333/collections/documents/snapshots               # lister
curl -s -X POST http://localhost:6333/snapshots                             # tout le stockage (nœud unique)
curl -s http://localhost:6333/metrics                                       # métriques Prometheus
```

### Sécurité

```yaml
# production.yaml
service:
  host: 10.0.20.30
  enable_tls: true
  api_key: CLE_ADMINISTRATION
  read_only_api_key: CLE_LECTURE_SEULE
tls:
  cert: ./tls/cert.pem
  key: ./tls/key.pem
```

La clé se transmet dans l'en-tête `api-key`. Avec `jwt_rbac: true`, on peut aussi créer des jetons limités à certaines collections.

```bash
curl -s https://qdrant.corp.exemple.fr:6333/collections -H 'api-key: CLE_LECTURE_SEULE'
```

### Restaurer un instantané

```bash
curl -X POST 'http://localhost:6333/collections/documents/snapshots/upload?priority=snapshot' \
  -H 'Content-Type: multipart/form-data' -F 'snapshot=@/srv/sauvegardes/documents.snapshot'
```

- `priority=snapshot` est indispensable vers une collection neuve : avec la valeur par défaut (`replica`), elle resterait vide.
- Un instantané se restaure sur la **même version mineure ou la suivante**, pas au-delà.
- En cluster, créer un instantané **sur chaque nœud**. Les instantanés peuvent être écrits directement sur S3 (`storage.snapshots_config`).

### Mise à jour

Monter **une version mineure à la fois** (1.19, puis 1.20, puis 1.21), en prenant à chaque fois le dernier correctif. Mettre à jour le serveur avant les clients.

### Bonnes pratiques

- **Multitenancy** : une seule collection avec un champ `tenant_id` indexé (plutôt qu'une collection par client) ; créer son index avec `"field_schema": { "type": "keyword", "is_tenant": true }`.
- **Disponibilité** : en cluster, `replication_factor` d'au moins 2, ce qui permet aussi une mise à jour sans coupure.
- **Supervision** : `/metrics` sur **chaque nœud**, et les sondes `/healthz`, `/livez`, `/readyz`.

### Dépannage

| Symptôme | Cause | Correction |
| --- | --- | --- |
| HTTP 401 | Clé absente ou fausse | En-tête `api-key` |
| HTTP 403 | Clé en lecture seule, ou limitée à d'autres collections | Utiliser une clé avec les droits d'écriture |
| `Too many files open (OS error 24)` | Limite de fichiers ouverts | `docker run --ulimit nofile=10000:10000` |
| HTTP 507 | Quota de disque ou de mémoire atteint | Supprimer des points ou agrandir le disque |
| `Can't open Collections meta Wal` | Deux instances sur le même dossier | Un dossier de stockage par nœud |

Commandes : [[90-aide-memoire|aide-mémoire]]. Suite : [[02-milvus|Milvus]].
