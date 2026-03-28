# ---- Build Stage ----
FROM node:20-alpine AS build

WORKDIR /app

COPY package.json package-lock.json* ./
RUN npm install

COPY . .

# Vite inlines VITE_* env vars at build time, so we pass them as build args
ARG VITE_API_URL=https://api.verigreen.ddns.net
ARG VITE_COGNITO_USER_POOL_ID
ARG VITE_COGNITO_CLIENT_ID
ARG VITE_COGNITO_REGION=eu-west-1
ARG VITE_COGNITO_DOMAIN
ARG VITE_COGNITO_REDIRECT_URI
ARG VITE_COGNITO_GOOGLE_PROVIDER

ENV VITE_API_URL=$VITE_API_URL
ENV VITE_COGNITO_USER_POOL_ID=$VITE_COGNITO_USER_POOL_ID
ENV VITE_COGNITO_CLIENT_ID=$VITE_COGNITO_CLIENT_ID
ENV VITE_COGNITO_REGION=$VITE_COGNITO_REGION
ENV VITE_COGNITO_DOMAIN=$VITE_COGNITO_DOMAIN
ENV VITE_COGNITO_REDIRECT_URI=$VITE_COGNITO_REDIRECT_URI
ENV VITE_COGNITO_GOOGLE_PROVIDER=$VITE_COGNITO_GOOGLE_PROVIDER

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
