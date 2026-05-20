# UCAT — Ushnik Construction Analysis Tracker

## Quick Start

### Server
```zsh
cd /home/soni-lap/Desktop/Construction-Tracker-UCAT/server
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run seed
npm run dev
```

### Client
```zsh
cd /home/soni-lap/Desktop/Construction-Tracker-UCAT/client
npm install
npm start
```

## Default Login
- Super Admin: `superadmin` / `superadmin`

## Environment
- Update `/server/.env` and `/client/.env` as needed.
