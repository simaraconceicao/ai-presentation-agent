FROM node:20-alpine AS builder

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM node:20-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install --omit=dev

COPY server.js ./
COPY geminiService.js ./
COPY firestoreClient.js ./

COPY --from=builder /app/dist ./dist

EXPOSE 8080
CMD ["npm", "start"]