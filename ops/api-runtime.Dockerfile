FROM node:24.22.3-bookworm-slim AS base
RUN apt-get update && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends chromium ffmpeg libreoffice-writer libreoffice-impress libreoffice-calc fonts-noto-core ca-certificates xvfb && rm -rf /var/lib/apt/lists/*
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true UV_THREADPOOL_SIZE=16 NODE_ENV=production
WORKDIR /app
FROM base AS runtime
COPY --chown=node:node api/ ./
USER node
CMD ["node","dist/src/main.js"]
