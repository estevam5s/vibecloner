# A base já traz o Chromium da mesma versão do playwright-core. Aqui só se copia o que foi compilado no Mac.
FROM mcr.microsoft.com/playwright:v1.66.1-noble
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0 HOME=/tmp
WORKDIR /app
COPY --chown=root:root app/ ./
USER pwuser
CMD ["node", "server.js"]
