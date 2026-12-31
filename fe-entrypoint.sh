#! /bin/sh

rm -rf node_modules packages/blog/node_modules packages/donate/node_modules packages/events/node_modules packages/form/node_modules packages/manager/node_modules packages/pages/node_modules packages/site/node_modules

pnpm install --frozen-lockfile --ignore-scripts
pnpm run build:watch
