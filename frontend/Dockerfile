# ---- Build Stage ----
FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

# Vite inlines env vars at build time, so we need them here
ARG VITE_API_URL=https://api.greenwashscanner.hopto.org
ENV VITE_API_URL=$VITE_API_URL

RUN npm run build

# ---- Production Stage ----
FROM node:20-alpine

WORKDIR /app

RUN npm install -g serve@14

# Copy only the built static files
COPY --from=build /app/dist ./dist

EXPOSE 5173

# serve -s enables SPA mode (all routes -> index.html)
CMD ["serve", "-s", "dist", "-l", "5173"]
