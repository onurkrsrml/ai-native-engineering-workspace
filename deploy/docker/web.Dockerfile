FROM node:24.24.0-alpine AS build
WORKDIR /app
COPY src/frontend/package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --maxsockets=4 --no-audit --no-fund
COPY src/frontend/ ./
RUN npm run build
FROM nginx:1.30.0-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY deploy/docker/nginx.conf /etc/nginx/templates/default.conf.template
