# filepath: Frontend/banking-web/Dockerfile
# Build context: Frontend/banking-web
#   docker build -t banking-web .
#   docker run -p 8081:80 -e API_UPSTREAM=http://banking-api:8080 banking-web

# ---- Build stage ----
FROM node:22-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---- Runtime stage ----
FROM nginx:1.27-alpine

# In-cluster backend service URL; override with -e API_UPSTREAM=... or your orchestrator.
ENV API_UPSTREAM=http://banking-api:8080

# Patch OS packages (fixes CRITICAL CVEs in brotli-libs/libcrypto3/libssl3)
# and prepare nginx to run as non-root (AVD-DS-0002):
#   - cap_net_bind_service lets the nginx master bind :80 without root
#   - nginx-owned dirs let envsubst write conf.d and nginx write pid/cache/logs
USER root
RUN apk update && apk upgrade --no-cache \
    && apk add --no-cache libcap \
    && setcap 'cap_net_bind_service=+ep' /usr/sbin/nginx \
    && chown -R nginx:nginx /var/cache/nginx /var/log/nginx /etc/nginx/conf.d /run

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

USER nginx

EXPOSE 80
