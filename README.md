A real time chat application and challenge for me to learn encryption

## Build 

`pnpm build`

## Dev

`pnpm dev`

## Deploy

`pnpm deploy` deploys the static SPA Worker `chat` to Cloudflare Workers at [chat.nandanvarma.com](https://chat.nandanvarma.com).

Firebase client config is read at build time from `VITE_FIREBASE_*` (see `.env.example`).

## Features

- Realtime Update
- Nice UI
- Chat rooms

## TODO
- Implement encryption
- Transfer from Firebase to SQL

## What I learnt

- Realtime DB updates
- Encryption
- DB migrations
- SQL ORMs


## Built with

- [Vite](https://vite.dev) + [React Router](https://reactrouter.com)
- [Firebase](https://firebase.google.com) — Auth and Realtime Database
- [shadcn-ui](https://ui.shadcn.com/)
- Deployed on [Cloudflare Workers](https://workers.cloudflare.com) (static assets)
- [Drizzle ORM](https://orm.drizzle.team/)
- PostgreSQL deployed on [Turso](https://turso.tech/)
