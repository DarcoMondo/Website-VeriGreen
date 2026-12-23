FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install
COPY . .
# Vite inlines these at build time (public Cognito identifiers, not secrets)
ARG COGNITO_REGION
ARG COGNITO_USER_POOL_ID
ARG COGNITO_CLIENT_ID
ENV COGNITO_REGION=$COGNITO_REGION \
    COGNITO_USER_POOL_ID=$COGNITO_USER_POOL_ID \
    COGNITO_CLIENT_ID=$COGNITO_CLIENT_ID
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
