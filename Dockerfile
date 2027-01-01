FROM golang:1.27-alpine AS outclimb-local-be-builder

WORKDIR /app

ENV OUTCLIMB_ENV="local"

# Ensure all packages are up to date
RUN apk -U upgrade

# Install tzdata to set timezone
RUN apk --no-cache add tzdata

# Install wgo to allow for watching changes
RUN go install github.com/bokwoon95/wgo@latest

# Set the timezone to be Central Time
RUN ln -s /usr/share/zoneinfo/America/Chicago /etc/localtime
RUN echo "America/Chicago" > /etc/timezone

ENTRYPOINT ["/app/be-entrypoint.sh"]

FROM node:lts-alpine AS outclimb-local-fe-builder

WORKDIR /app

# Ensure all packages are up to date
RUN apk -U upgrade && apk add --no-cache libc6-compat libatomic

# Install PNPM at the version pinned by packageManager in package.json
COPY package.json /app/package.json
ENV COREPACK_HOME=/usr/local/share/corepack
RUN npm install -g corepack && corepack enable && corepack install \
    && pnpm --version \
    && chmod -R a+rX /usr/local/share/corepack

ENTRYPOINT ["/app/fe-entrypoint.sh"]

FROM golang:alpine AS outclimb-builder

WORKDIR /app

# Install Dependencies
COPY go.mod go.sum ./
RUN go mod download

# Copy the backend files
COPY main.go ./
COPY cmd ./cmd
COPY internal ./internal

# Build the backend
RUN CGO_ENABLED=0 go build -v -o /app/outclimb main.go

FROM node:26-alpine AS outclimb-fe-builder

WORKDIR /app

# Install corepack
RUN apk add --no-cache libc6-compat
RUN npm install -g corepack

# Install PNPM at the version pinned by packageManager in package.json
COPY package.json ./
RUN corepack enable && corepack install

# Install Dependencies
COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/blog/package.json packages/blog/
COPY packages/donate/package.json packages/donate/
COPY packages/events/package.json packages/events/
COPY packages/form/package.json packages/form/
COPY packages/form-renderer/package.json packages/form-renderer/
COPY packages/manager/package.json packages/manager/
COPY packages/pages/package.json packages/pages/
COPY packages/site/package.json packages/site/
RUN HUSKY=0 pnpm install --frozen-lockfile

# Copy site files
COPY tsconfig.base.json ./
COPY packages/site packages/site/
COPY packages/form-renderer packages/form-renderer/

FROM outclimb-fe-builder AS outclimb-blog-builder

COPY packages/blog packages/blog/
RUN pnpm run build:blog

FROM outclimb-fe-builder AS outclimb-donate-builder

COPY packages/donate packages/donate/
RUN pnpm run build:donate

FROM outclimb-fe-builder AS outclimb-events-builder

COPY packages/events packages/events/
RUN pnpm run build:events

FROM outclimb-fe-builder AS outclimb-form-builder

COPY packages/form packages/form/
RUN pnpm run build:form

FROM outclimb-fe-builder AS outclimb-manager-builder

COPY packages/manager packages/manager/
RUN pnpm run build:manager

FROM outclimb-fe-builder AS outclimb-pages-builder

COPY packages/pages packages/pages/
RUN pnpm run build:pages

FROM alpine:latest AS outclimb

ENV OUTCLIMB_ENV="prod"

WORKDIR /app

RUN addgroup -g 65532 app && adduser -u 65532 -H -D -G app app

# Install Curl for health checks and tzdata to set timezone
RUN apk --no-cache add curl tzdata

# Set the timezone to be Central Time
RUN ln -s /usr/share/zoneinfo/America/Chicago /etc/localtime
RUN echo "America/Chicago" > /etc/timezone

# Copy the backend files
COPY --from=outclimb-builder /app/outclimb /app/outclimb
COPY web /app/web

# Copy the frontend files
COPY --from=outclimb-blog-builder /app/web/blog /app/web/blog
COPY --from=outclimb-donate-builder /app/web/donate /app/web/donate
COPY --from=outclimb-events-builder /app/web/events /app/web/events
COPY --from=outclimb-form-builder /app/web/form /app/web/form
COPY --from=outclimb-manager-builder /app/web/manager /app/web/manager
COPY --from=outclimb-pages-builder /app/web/pages /app/web/pages

USER app:app
ENTRYPOINT ["/app/outclimb", "service"]
