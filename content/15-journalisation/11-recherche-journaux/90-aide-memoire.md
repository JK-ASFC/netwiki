---
title: OpenSearch, Quickwit et VictoriaLogs — aide-mémoire
description: Commandes de recherche de journaux — API OpenSearch/Elasticsearch (_cat/health, _cat/indices, _cat/nodes, _search, _bulk, _reindex, ISM), Quickwit (run, index create/list/describe/delete/ingest/search, source, tool gc), VictoriaLogs (insert jsonline, elasticsearch bulk, select logsql query, field_names, streams, LogsQL courant) avec exemples.
tags: [aide-mémoire, opensearch, quickwit, victorialogs, logsql]
icon: terminal
---

Explications : [[01-alternatives-elk|alternatives à ELK]] · [[02-quickwit-victorialogs|Quickwit et VictoriaLogs]].

```bash
curl -sku admin:$MDP "https://os:9200/_cat/health?v" ; curl -sku admin:$MDP "https://os:9200/_cat/indices?v&s=store.size:desc" | head
curl -sku admin:$MDP "https://os:9200/nginx-*/_search?q=status:500&size=5" | jq '.hits.hits[]._source'
curl -sku admin:$MDP -XPOST "https://os:9200/_reindex" -H 'Content-Type: application/json' -d '{"source":{"index":"ancien"},"dest":{"index":"nouveau"}}'
./quickwit index list ; ./quickwit index describe --index journaux-nginx ; ./quickwit index delete --index test --yes ; ./quickwit tool gc --index journaux-nginx
curl -s 'http://vl:9428/select/logsql/query' -d 'query=_time:15m error' ; curl -s 'http://vl:9428/select/logsql/field_names' -d 'query=_time:1h'
```

LogsQL : `_time:1h app:nginx` · `"timeout" -healthcheck` · `_stream:{host="srv-web-01"}` · `| stats by (app) count()` · `| sort by (_time desc) | limit 20`.

## Quickwit

```bash
./quickwit run                                     # tout-en-un (REST 7280, gRPC 7281)
./quickwit index create --index-config index-logs.yaml
./quickwit index ingest --index logs --input-path journaux.ndjson
curl -X POST localhost:7280/api/v1/logs/ingest -H 'Content-Type: application/x-ndjson' --data-binary @j.ndjson
./quickwit index search --index logs --query 'severity:ERROR AND service:api' --max-hits 20
curl "localhost:7280/api/v1/logs/search?query=severity:ERROR&start_timestamp=1764000000&max_hits=20"
./quickwit index list ; ./quickwit index describe --index logs ; ./quickwit split list --index logs
./quickwit tool gc --index logs ; ./quickwit index clear --index logs
```
