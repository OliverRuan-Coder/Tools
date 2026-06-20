# ================================================================
# Angular 17+ Standalone 前端 — 多阶段构建
# Stage 1: Node 构建
# ================================================================
FROM node:20-alpine AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ================================================================
# Stage 2: Nginx 提供静态文件服务
# ================================================================
FROM nginx:1.27-alpine

# 复制构建产物
COPY --from=build /app/dist/resume-editor/browser /usr/share/nginx/html

# 复制 Nginx 配置
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
