FROM node:22-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY src src
# The scanner runs as an ordinary user that can write only the shared reports
RUN mkdir /reports && chown node /reports
ENV REPORTS_DIR=/reports
USER node
EXPOSE 3000
CMD ["node", "src/server.js"]
