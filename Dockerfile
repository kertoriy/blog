# syntax=docker/dockerfile:1

# =========================================================
# Stage 1: 使用 Node 22 + pnpm 10 静态预渲染 Nuxt 4 博客
# =========================================================
FROM node:22-alpine AS builder

WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .

ARG NUXT_APP_BASE_URL=/
ENV NUXT_APP_BASE_URL=${NUXT_APP_BASE_URL}
# 只传递公开的上线时间。未指定时使用 Nuxt 中的站点默认值。
ARG NUXT_PUBLIC_SITE_LAUNCHED_AT
# IndexNow 公开验证文件的内容。COS 凭据和搜索平台令牌不传入镜像。
ARG INDEXNOW_VERIFICATION

RUN INDEXNOW_KEY="$INDEXNOW_VERIFICATION" pnpm generate

# =========================================================
# Stage 2: 极简 Caddy 2 Alpine 镜像托管静态产物（支持自动 HTTPS）
# =========================================================
FROM caddy:2-alpine AS runtime

COPY --from=builder /app/.output/public /srv/blog

EXPOSE 80 443 443/udp

CMD ["caddy", "run", "--config", "/etc/caddy/Caddyfile", "--adapter", "caddyfile"]

# 根目录 Compose 用于从源码构建，保留 SITE_ADDRESS 和本地 HTTP 预览。
FROM runtime AS preview
COPY Caddyfile /etc/caddy/Caddyfile

# 默认构建的发布镜像可独立运行，服务器无需准备配置文件。
FROM runtime AS production
RUN apk add --no-cache jq
COPY deploy/single-container/Caddyfile /etc/caddy/Caddyfile
COPY deploy/single-container/collect-visits.sh /usr/local/bin/collect-visits.sh
# 采集失败也不阻塞网站启动，Caddy 作为 PID 1 直接接收停机信号。
CMD ["sh", "-c", "sh /usr/local/bin/collect-visits.sh & exec caddy run --config /etc/caddy/Caddyfile --adapter caddyfile"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD ["wget", "-q", "-O", "/dev/null", "http://127.0.0.1/"]
