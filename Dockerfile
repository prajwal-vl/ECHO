FROM nginx:stable-alpine
COPY voice.conf.template /etc/nginx/templates/default.conf.template
COPY --chmod=755 dist/ /usr/share/nginx/html/
