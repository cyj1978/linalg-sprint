FROM node:20-alpine
WORKDIR /app
COPY package.json server.mjs ./
COPY index.html manifest.webmanifest sw.js offline.html ./
COPY assets ./assets
RUN mkdir -p /data/sync && chown -R node:node /data /app
ENV NODE_ENV=production PORT=8787 HOST=0.0.0.0 DATA_DIR=/data/sync
USER node
EXPOSE 8787
VOLUME ["/data"]
CMD ["node", "server.mjs"]
