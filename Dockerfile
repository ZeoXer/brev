FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Debian slim（不是 alpine）：Claude Code 的安裝程式用 glibc 版本
FROM node:22-bookworm-slim AS runtime
# Claude Code：容器裡的伺服器用 /api/ai/recognize-bean 辨識豆袋（需要 CLAUDE_CODE_OAUTH_TOKEN）
# 瀏覽器連不到本機 bridge（例如從手機開網址）時，前端會自動改走這條
RUN apt-get update && apt-get install -y --no-install-recommends curl ca-certificates \
 && curl -fsSL https://claude.ai/install.sh | bash \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080
ENV PATH="/root/.local/bin:$PATH"
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY server ./server
COPY bridge ./bridge
EXPOSE 8080
CMD ["node", "server/index.mjs"]
