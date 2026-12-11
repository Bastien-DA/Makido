# Every app of the monorepo, from one Dockerfile:
#   docker build --target service --build-arg APP=gateway .
#   docker build --target front .

FROM node:26-alpine AS base
RUN npm install --global pnpm@11.22.0
WORKDIR /repo

# Dependencies are downloaded from the lockfile alone: cached until it changes
FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
RUN pnpm fetch
COPY . .
RUN pnpm install --offline --frozen-lockfile
# Built once for all the apps: this layer is shared by every image
RUN pnpm build

# Only the app, its production dependencies and the workspace packages it uses
FROM build AS deploy
ARG APP
RUN pnpm --filter "./apps/${APP}" --fail-if-no-match deploy --legacy --prod /app

FROM node:26-alpine AS service
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deploy /app .
USER node
CMD ["node", "dist/main.js"]

# The SPA, served by nginx, which also relays /api to the Gateway
FROM nginx:1-alpine AS front
# Gateway address and DNS server, read at container start
ENV GATEWAY_URL=http://gateway:3000
ENV NGINX_RESOLVER=127.0.0.11
COPY apps/spa/nginx/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /repo/apps/spa/dist /usr/share/nginx/html

