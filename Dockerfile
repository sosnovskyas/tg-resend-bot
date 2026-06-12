FROM node:20-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

VOLUME /app/data

CMD ["node", "src/index.js"]
