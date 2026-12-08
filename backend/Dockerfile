FROM node:24-alpine@sha256:c20202e30389495313c0525dea9595a486ff2b09dda6bdf40bf95706e2498a54
ENV NODE_ENV=production
RUN --mount=type=bind,target=/source --mount=type=secret,id=npm_ca \
    mkdir -p /app && cp -R /source/. /app/ && cd /app && \
    if [ -f /run/secrets/npm_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/npm_ca; fi && \
    npm ci --omit=dev --no-audit --fetch-retries=1 --fetch-timeout=20000 && \
    npm cache clean --force
WORKDIR /app
USER node
EXPOSE 5000
CMD ["node", "server.js"]
