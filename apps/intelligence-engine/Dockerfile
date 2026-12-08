# syntax=docker/dockerfile:1.7
# Small, network-only intelligence service. Base images are pinned by the build caller.
ARG NODE_BUILD_IMAGE
ARG DISTROLESS_IMAGE

FROM \${NODE_BUILD_IMAGE} AS build
WORKDIR /app
COPY apps/intelligence-engine/server.mjs apps/intelligence-engine/targets.mjs ./
RUN node --check server.mjs && node --check targets.mjs

FROM \${DISTROLESS_IMAGE} AS runtime
WORKDIR /app
COPY --from=build --chown=65532:65532 /app /app
USER 65532:65532
ENV NODE_ENV=production
ENV PORT=8090
ENTRYPOINT ["/nodejs/bin/node"]
CMD ["server.mjs"]
