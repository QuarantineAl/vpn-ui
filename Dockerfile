# syntax=docker/dockerfile:1

# Same pinned images as wishora/frontend. Bump both together, on purpose.
ARG NODE_IMAGE=node:26.13.1-alpine
ARG ALPINE_IMAGE=alpine:3.24.4

FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
# The npm token is a build secret: it exists only during this step and never
# lands in a layer. Build with: docker build --secret id=npm,env=NODE_AUTH_TOKEN .
RUN --mount=type=secret,id=npm,env=NODE_AUTH_TOKEN \
    --mount=type=cache,target=/root/.npm \
    npm ci
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
RUN npm run build

# Plain Alpine plus the node binary: no npm at runtime.
FROM ${ALPINE_IMAGE}
RUN apk add --no-cache libstdc++ libgcc libatomic \
  && addgroup -g 1000 node && adduser -u 1000 -G node -s /bin/sh -D node
COPY --from=build /usr/local/bin/node /usr/local/bin/node
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=8080 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
USER node
EXPOSE 8080
CMD ["node", "server.js"]
