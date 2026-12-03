# Stage 1: Build native modules
FROM node:24-alpine AS builder

WORKDIR /app

# Install build dependencies for native modules (bcrypt, sqlite3)
RUN apk add --no-cache python3 make g++

# Install app dependencies
COPY package*.json ./
RUN npm ci --omit=dev

# sqlite3, node-gyp and @mapbox/node-pre-gyp (the last two for roaring) still depend on tar 7,
# which has no patched release. They only use it while installing, so those copies are left out
# of the runtime image. The check fails the build if any tar older than 8 is left in node_modules.
RUN rm -rf node_modules/sqlite3/node_modules/tar     node_modules/node-gyp/node_modules/tar     node_modules/@mapbox/node-pre-gyp/node_modules/tar   && node -e "const fs=require('fs'),path=require('path');const old=[];(function walk(d){for(const e of fs.readdirSync(d,{withFileTypes:true})){if(!e.isDirectory())continue;const p=path.join(d,e.name);if(e.name==='tar'&&path.basename(d)==='node_modules'){const v=require(path.resolve(p,'package.json')).version;if(Number(v.split('.')[0])<8)old.push(p+'@'+v);}walk(p);}})('node_modules');if(old.length){console.error('tar older than 8 in the image: '+old.join(', '));process.exit(1);}"

# Stage 2: Runtime image (no build tools)
FROM node:24-alpine

WORKDIR /app

# Copy installed node_modules from builder
COPY --from=builder /app/node_modules ./node_modules

# Bundle app source
COPY package*.json ./
COPY . .

# Define build arguments for provenance. VERSION is also handed to the running
# server as APP_VERSION; the three of them become OCI labels so that the image
# itself says which release it is, which is what links the package to this repo
# on GHCR and what `docker inspect` reports.
ARG VERSION=development
ARG REVISION=unknown
ARG CREATED=unknown
ENV APP_VERSION=$VERSION
# Express (and the libraries that check it) run in production mode
ENV NODE_ENV=production

LABEL org.opencontainers.image.title="FHIRsmith" \
      org.opencontainers.image.description="A Node.js server that provides a collection of tools to serve the FHIR ecosystem" \
      org.opencontainers.image.vendor="Health Intersections Pty Ltd" \
      org.opencontainers.image.licenses="BSD-3-Clause" \
      org.opencontainers.image.url="https://github.com/HealthIntersections/fhirsmith" \
      org.opencontainers.image.source="https://github.com/HealthIntersections/fhirsmith" \
      org.opencontainers.image.documentation="https://github.com/HealthIntersections/fhirsmith#readme" \
      org.opencontainers.image.version="${VERSION}" \
      org.opencontainers.image.revision="${REVISION}" \
      org.opencontainers.image.created="${CREATED}"

# Expose port and define command
EXPOSE 3000
# --expose-gc: the memory guard forces a GC while it refuses requests (library/monitor/memory-guard.js)
CMD ["node", "--expose-gc", "server.js"]