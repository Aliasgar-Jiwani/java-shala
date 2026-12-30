# The Java server of JavaShala (see server.cjs). Vercel builds this by itself. To try it on a PC with Docker:
#   docker build -t javashala-java server && docker run -p 8080:80 javashala-java
FROM ubuntu:24.04

# The last "rm" takes out 3D drivers and icons, about 250 MB that these small windows never use.
RUN apt-get update \
 && DEBIAN_FRONTEND=noninteractive apt-get install -y --no-install-recommends \
      openjdk-8-jre xvfb nodejs node-ws fonts-dejavu-core fonts-lohit-deva fontconfig libxtst6 \
 && rm -rf /var/lib/apt/lists/* /usr/share/doc /usr/share/man /usr/share/locale \
      /usr/share/icons /usr/share/nodejs/@types /usr/lib/*/dri /usr/lib/*/libLLVM* \
 && java -Xshare:dump >/dev/null

WORKDIR /app
COPY server.cjs ./
COPY lib ./lib

# The server starts as root, and runs every student's program as a user without rights.
RUN mkdir -p /tmp/.X11-unix && chmod 1777 /tmp/.X11-unix
ENV PORT=80 NODE_PATH=/usr/share/nodejs
EXPOSE 80
CMD ["node", "server.cjs"]
