FROM node:20-alpine

WORKDIR /app

COPY prisma ./prisma
COPY server ./server

WORKDIR /app/server

RUN npm install
RUN npx prisma generate --schema ../prisma/schema.prisma
RUN npm run build

EXPOSE 4000

CMD ["sh", "-c", "npm run db:push && npm run db:seed && node dist/index.js"]

