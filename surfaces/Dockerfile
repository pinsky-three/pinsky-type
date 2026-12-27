FROM node:24-slim AS build
WORKDIR /studio
COPY package.json package-lock.json ./
RUN npm ci --include=dev --no-audit --no-fund
COPY build.cjs ./
COPY src/ ./src/
RUN npm test && npm run build

FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /studio/index.html /srv/index.html
ENV XDG_DATA_HOME=/tmp
USER 10001:10001
EXPOSE 8080
