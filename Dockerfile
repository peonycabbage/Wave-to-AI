FROM node:24-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg ca-certificates && rm -rf /var/lib/apt/lists/* && ffmpeg -hide_banner -encoders 2>/dev/null | grep -q libx264
WORKDIR /app
COPY server/*.mjs ./server/
ENV NODE_ENV=production FFMPEG_BIN=/usr/bin/ffmpeg
USER node
CMD ["node","server/start.mjs"]
