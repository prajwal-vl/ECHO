FROM nginx:stable-alpine
COPY --chmod=755 dist/ /usr/share/nginx/html/
