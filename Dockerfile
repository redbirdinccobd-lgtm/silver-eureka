# Redbird International — Google Cloud Run Production Container
FROM node:22-slim

WORKDIR /app

COPY package*.json ./
RUN npm ci --no-audit --no-fund || npm install --no-audit --no-fund

COPY . .

# Build Vite static production bundle into /app/dist
RUN npm run build

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

# Execute Express server + API routes + dist/ SPA fallback
CMD ["./node_modules/.bin/tsx", "server.ts"]
