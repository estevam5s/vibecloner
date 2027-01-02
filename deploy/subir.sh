#!/bin/sh
# Na VPS: /opt/vibecloner/subir.sh [etiqueta]. Sobe o contêiner com pouca permissão; se não responder, volta a imagem anterior.
set -e; I=vibecloner:${1:-1}
docker rm -f vibecloner >/dev/null 2>&1 || true
docker run -d --name vibecloner --restart unless-stopped --init --network easypanel --env-file /opt/vibecloner/.env --memory 3g --memory-swap 3500m --cpus 2.5 --cpu-shares 400 --pids-limit 600 --shm-size 512m --cap-drop ALL --security-opt no-new-privileges $(cat /opt/vibecloner/caixa 2>/dev/null) --read-only --tmpfs /tmp:size=1g,mode=1777 --tmpfs /app/.next/cache:size=64m,mode=1777 -v /opt/vibecloner/dados:/dados --log-opt max-size=5m --log-opt max-file=2 $I >/dev/null
for i in $(seq 20); do docker exec vibecloner node -e 'fetch("http://127.0.0.1:3000/api/sessao").then(r=>process.exit(r.status<500?0:1),()=>process.exit(1))' 2>/dev/null && { echo "no ar"; exit 0; }; sleep 1; done
docker logs --tail 30 vibecloner; [ "$1" = anterior ] || { docker image inspect vibecloner:anterior >/dev/null 2>&1 && exec "$0" anterior; }; exit 1
