FROM nextlearn-runtime:24
WORKDIR /app
COPY --chown=node:node node_modules/ ./node_modules/
COPY --chown=node:node package.json version.json ./
COPY --chown=node:node dist/ ./dist/
USER node
CMD ["node","dist/src/main.js"]
