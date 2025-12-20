FROM node:22 AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
ARG VITE_API_URL
ARG VITE_AUTHORITY
ARG VITE_CLIENT_ID
ARG VITE_USE_MOCK_AUTH
ENV VITE_API_URL=$VITE_API_URL
ENV VITE_AUTHORITY=$VITE_AUTHORITY
ENV VITE_CLIENT_ID=$VITE_CLIENT_ID
ENV VITE_USE_MOCK_AUTH=$VITE_USE_MOCK_AUTH
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/templates/default.conf.template
EXPOSE 8080
# nginx:alpine automatically processes templates in /etc/nginx/templates/ on startup
# using envsubst, substituting only variables defined in NGINX_ENVSUBST_TEMPLATE_SUFFIX
CMD ["/bin/sh", "-c", "envsubst '${OIDC_BASE_URL} ${OIDC_HOST}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]
