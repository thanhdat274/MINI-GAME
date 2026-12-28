FROM node:24-slim AS build
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend ./
RUN npm run build

FROM node:24-slim
WORKDIR /app
# Máy chủ dùng chung luật chơi và từ điển với frontend/src.
COPY frontend/src ./frontend/src
COPY backend ./backend
COPY serve.mjs pages.mjs package.json ./
COPY --from=build /app/frontend/dist ./frontend/dist
RUN mkdir /data && chown node:node /data
# TRUST_PROXY=1 chỉ đúng khi dịch vụ đặt proxy HTTPS phía trước container.
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 DB_PATH=/data/players.sqlite TRUST_PROXY=1
USER node
EXPOSE 8080
CMD ["node", "serve.mjs"]
