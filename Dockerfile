FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY index.html LICENSE LICENSES.md /srv/
COPY fonts/ /srv/fonts/
COPY source/DM-Sans-OFL.txt /srv/source/
ENV XDG_DATA_HOME=/tmp
USER 10001:10001
EXPOSE 8080
