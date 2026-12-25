---
title: Milvus
description: Milvus — base de données vectorielle distribuée open source (LF AI & Data, Apache 2.0) pour l'IA à grande échelle (milliards de vecteurs) : modes Milvus Lite, standalone (Docker) et cluster (Helm/Operator), architecture (etcd, MinIO, Pulsar/Kafka), collections et schémas, types d'index (FLAT, IVF_FLAT, IVF_PQ, HNSW, DISKANN, SCANN), métriques (L2, IP, COSINE), insertion, chargement en mémoire, recherche et recherche hybride, expressions de filtrage, partitions, cohérence, outil Attu, pymilvus et exploitation.
tags: [milvus, base vectorielle, embeddings, ann, diskann, cluster, rag]
icon: info
verifie: 2026-12-25
version_testee: Milvus 3.0.8, pymilvus 3.0.7
source: https://milvus.io/docs
---

**Milvus** est une base vectorielle **distribuée** conçue pour le **très grand volume** (jusqu'à des milliards de vecteurs) : architecture en microservices, stockage objet, plusieurs types d'index et une recherche hybride dense + creux. Pour un prototype ou une petite application, **Milvus Lite** (bibliothèque Python embarquée) ou [[13-extensions-postgresql/04-pgvector|pgvector]] suffisent ; Milvus prend tout son sens en production à grande échelle.

## Modes de déploiement

| Mode | Usage |
| --- | --- |
| **Milvus Lite** | `pip install "pymilvus[milvus-lite]"` : base dans un dossier local (`MilvusClient("./essai.db")`), pour le développement |
| **Standalone** | Un seul conteneur (script) ou Milvus + etcd + MinIO (Docker Compose) : petite production |
| **Cluster** | Microservices (proxy, coordinateur, nœuds de données, de requête et de flux) sur Kubernetes (Helm ou Operator) : haute disponibilité et montée en charge |

```bash
# Standalone (Docker) : script officiel
curl -sfL https://raw.githubusercontent.com/milvus-io/milvus/master/scripts/standalone_embed.sh -o standalone_embed.sh
bash standalone_embed.sh start          # expose les ports 19530 (gRPC), 9091 (santé, métriques) et 2379 (etcd)
```

Le script embarque etcd et stocke les données dans `./volumes/milvus`. Avec Docker Compose (etcd et MinIO séparés) :

```bash
wget https://github.com/milvus-io/milvus/releases/download/v3.0.8/milvus-standalone-docker-compose.yaml -O docker-compose.yaml
sudo docker compose up -d && sudo docker compose ps
```

> [!WARNING]
> Ces deux installations publient leurs ports sur **toutes les interfaces**, sans authentification, et MinIO garde `minioadmin` comme identifiants. Préfixer les ports par `127.0.0.1:` et activer l'authentification (voir plus bas).

```bash
# Kubernetes (cluster)
helm repo add zilliztech https://zilliztech.github.io/milvus-helm/ && helm repo update
helm install milvus zilliztech/milvus -n milvus --create-namespace \
  --set image.all.tag=v3.0.8 --set pulsarv3.enabled=false \
  --set woodpecker.enabled=true --set woodpecker.image.tag=v0.1.50 \
  --set streaming.enabled=true --set streaming.woodpecker.embedded=false \
  --set indexNode.enabled=false
```

Dépendances d'infrastructure : **etcd** (métadonnées), **MinIO** ou S3 (stockage objet), et un journal des opérations : **Woodpecker** par défaut depuis la 2.6 (Pulsar ou Kafka restent possibles ; RocksMQ était le choix par défaut du mode standalone en 2.5). Interfaces web : **Milvus WebUI**, intégrée (`http://localhost:9091/webui/`, état et configuration), et **Attu** (`zilliz/attu`, gestion des collections).

### Activer l'authentification

Dans `user.yaml` (à côté du script, ou monté sur `/milvus/configs/user.yaml` avec Compose), puis redémarrer :

```yaml
common:
  security:
    authorizationEnabled: true
```

Le compte initial est `root`, mot de passe `Milvus`, à changer aussitôt :

```python
client.update_password(user_name="root", old_password="Milvus", new_password="MotDePasseSolide2026", reset_connection=True)
client.create_user(user_name="appli", password="MotDePasseAppli2026")
```

## Collection et index

```python
from pymilvus import MilvusClient, DataType

client = MilvusClient(uri="http://localhost:19530", token="root:Milvus")

schema = client.create_schema(auto_id=True, enable_dynamic_field=True)
schema.add_field("id", DataType.INT64, is_primary=True)
schema.add_field("embedding", DataType.FLOAT_VECTOR, dim=1536)
schema.add_field("categorie", DataType.VARCHAR, max_length=64)

index = client.prepare_index_params()
index.add_index(field_name="embedding", index_type="HNSW", metric_type="COSINE",
                params={"M": 16, "efConstruction": 100})

client.create_collection("documents", schema=schema, index_params=index)
client.load_collection("documents")        # charger en mémoire avant de rechercher
```

| Type d'index | Quand |
| --- | --- |
| `FLAT` | Recherche exacte (petites collections) |
| `IVF_FLAT`, `IVF_SQ8`, `IVF_PQ` | Partitionnement (listes) + quantification, compromis mémoire/rappel |
| `HNSW` | Graphe : excellent rappel, rapide, plus de mémoire |
| `DISKANN` | Index sur **disque** (collections trop grandes pour la RAM) |
| `SCANN`, `GPU_*` | Optimisés (CPU vectoriel, GPU) |

Métriques : `L2`, `IP` (produit scalaire), `COSINE`.

## Insérer et rechercher

```python
client.insert("documents", [{"embedding": emb, "categorie": "reseau"}])

res = client.search(
    collection_name="documents",
    data=[emb_requete],
    limit=5,
    search_params={"metric_type": "COSINE", "params": {"ef": 128}},
    filter='categorie == "reseau"',             # expression booléenne sur les champs scalaires
    output_fields=["categorie"],
)
```

Expressions de filtrage : `==`, `!=`, `>`, `in`, `like`, `and`/`or`, `json_contains(...)`. Milvus prend en charge la **recherche hybride** (plusieurs vecteurs, dense + creux BM25, fusion RRF/pondérée) et les **partitions** (`create_partition`) pour isoler des sous-ensembles (par client, par date).

## Cohérence et exploitation

- **Niveaux de cohérence** : `Strong`, `Bounded` (défaut), `Session`, `Eventually` — compromis fraîcheur/latence au moment de la recherche.
- **Compactage et flush** : les insertions vont dans des segments, compactés en arrière-plan ; `client.flush()` force la persistance.
- **Montée en charge** : ajuster le nombre de *query nodes* / *data nodes* (cluster) ; `DISKANN` pour dépasser la RAM.
- **Sauvegarde** : outil **milvus-backup**, configuré par `backup.yaml` (adresse de Milvus et du stockage objet). Supervision : endpoint `9091/metrics` (Prometheus) + tableau de bord Grafana fourni.

```bash
# Santé et métriques (standalone)
curl -s http://localhost:9091/healthz
curl -s http://localhost:9091/metrics | head
bash standalone_embed.sh stop        # ou restart, upgrade ; delete efface aussi les données
```

```bash
# Sauvegarde et restauration
milvus-backup check                          # tester la connexion
milvus-backup create -n sauvegarde_1
milvus-backup list
milvus-backup restore -n sauvegarde_1 -s _restaure    # restaurer sous un autre nom de collection
```

### Mise à jour

Sauvegarder d'abord. De la 2.6 à la 3.0 avec Docker Compose, **garder son fichier Compose** : changer l'image de Milvus et ajouter le service `milvus-volume-init` décrit dans la documentation, car Milvus 3.0 ne tourne plus en `root`. Revenir à l'ancienne image après coup n'est pas garanti. Une installation encore sur RocksMQ doit le fixer dans `user.yaml` avant la mise à jour.

Milvus Lite 3 ne sait pas ouvrir une base créée avec Milvus Lite 2 : exporter les données avant de changer de version.

Commandes : [[90-aide-memoire|aide-mémoire]]. Suite : [[03-weaviate-chroma|Weaviate et Chroma]].
