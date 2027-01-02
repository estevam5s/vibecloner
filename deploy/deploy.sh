#!/bin/bash
# No Mac, fora do HD: compila, envia só o resultado e monta a imagem na VPS (só cópia de arquivos).
set -e; cd "$(dirname "$0")/.."; V="ssh -i $HOME/.ssh/nexodesk-vps -o BatchMode=yes root@77.216.203.35"
NEXT_PUBLIC_SITE=https://vibecloner.77-216-203-35.sslip.io npx next build
T=$(mktemp -d); cp -R .next/standalone "$T/app"; find "$T/app" -maxdepth 1 -name '.env*' -delete; mkdir -p "$T/app/.next"; cp -R .next/static "$T/app/.next/"; cp -R public "$T/app/"; cp deploy/Dockerfile deploy/subir.sh "$T/"; [ -d "$T/app/node_modules/playwright-core/lib" ] || cp -R node_modules/playwright-core "$T/app/node_modules/"
COPYFILE_DISABLE=1 tar czf - --no-xattrs -C "$T" . | $V 'set -e; D=$(mktemp -d); tar xzf - -C $D; mkdir -p /opt/vibecloner/dados; chown 1001:1001 /opt/vibecloner/dados; cp $D/subir.sh /opt/vibecloner/; chmod +x /opt/vibecloner/subir.sh; docker image inspect vibecloner:1 >/dev/null 2>&1 && docker tag vibecloner:1 vibecloner:anterior; docker build -q -t vibecloner:1 $D; /opt/vibecloner/subir.sh'
