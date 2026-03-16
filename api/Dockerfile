FROM node:20.17.0-slim AS base

WORKDIR /app

FROM base AS prod-deps

COPY package*.json  ./

RUN npm ci --omit=dev

FROM base AS build

COPY package*.json ./

RUN npm ci

COPY . .

RUN npm run build

FROM node:20.17.0-alpine3.20

WORKDIR /app

COPY --from=prod-deps /app/node_modules /app/node_modules
COPY --from=build /app/package.json /app/package.json
COPY --from=build /app/dist /app/dist

EXPOSE 3000

CMD ["npm", "run", "start:prod"]
