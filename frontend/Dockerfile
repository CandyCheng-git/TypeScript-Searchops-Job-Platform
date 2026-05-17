FROM node:20-alpine

WORKDIR /app

ENV NEXT_TELEMETRY_DISABLED=1
ARG BACKEND_API_URL=http://localhost:5000
ARG FRONTEND_SITE_URL=http://localhost:3000
ENV BACKEND_API_URL=$BACKEND_API_URL
ENV FRONTEND_SITE_URL=$FRONTEND_SITE_URL

COPY package.json package-lock.json ./

RUN npm ci

COPY . .

RUN npm run build

EXPOSE 3000

CMD ["npm", "start"]
