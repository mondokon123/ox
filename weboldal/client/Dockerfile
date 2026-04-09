FROM node:20-alpine AS build

WORKDIR /app/client

COPY client/package.json ./package.json
COPY client/tsconfig.json ./tsconfig.json
COPY client/vite.config.ts ./vite.config.ts
COPY client/index.html ./index.html
COPY client/src ./src

RUN npm install
RUN npm run build

FROM nginx:1.27-alpine

COPY client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/client/dist /usr/share/nginx/html

EXPOSE 80
