# Has every compiler the judge needs. The server starts as root inside the container
# so it can hand each submission to a separate user that has no rights at all.
FROM node:22-bookworm-slim

RUN apt-get update \
  && apt-get install -y --no-install-recommends g++ python3 openjdk-17-jdk-headless util-linux \
  && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY . .
# Submitted programs run as other users and must not read the app or its settings.
RUN chmod 700 /app

EXPOSE 3000
CMD ["node", "server.js"]
