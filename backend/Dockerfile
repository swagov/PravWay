# Backend Dockerfile (NestJS)
FROM node:lts-alpine AS base
WORKDIR /app

# Install dependencies first
COPY package*.json ./
RUN npm ci --omit=dev || npm ci

# Copy sources
COPY . .

# Build (expect tsconfig and build scripts)
RUN npm run build || true

EXPOSE 3001
CMD ["npm", "run", "start:prod"]
