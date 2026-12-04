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

COPY nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
