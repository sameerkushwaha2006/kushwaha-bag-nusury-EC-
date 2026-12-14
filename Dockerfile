FROM node:24-bookworm-slim AS frontend
WORKDIR /app
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
ARG VITE_PUBLIC_STOREFRONT_URL
RUN VITE_API_URL=/api npm run build

FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production SERVE_STOREFRONT=true AUTH_COOKIE_SESSIONS=true PORT=5000
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY --from=frontend /app/dist ./public
RUN chmod -R a+rX /app
USER node
EXPOSE 5000
CMD ["node", "server.js"]
