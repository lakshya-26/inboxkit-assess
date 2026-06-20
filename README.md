# GridWars — Real-Time Shared Grid App

A multiplayer real-time territory game where users claim tiles on a shared 40×40 grid and see each other's moves instantly.

---

## What It Does

- **40×40 grid** (1,600 tiles) rendered in the browser
- Any user can **click a tile to claim it** — it becomes their color instantly
- All connected users **see every claim in real time** via WebSockets
- Per-user **3-second cooldown** between claims (server-enforced)
- **Race condition protection** — atomic SQL ensures only one user wins a contested tile
- **Live leaderboard** showing top 10 players by tile count
- **Zoom & pan** the grid with scroll and Alt+drag
- **Toast notifications** for claims and rejections
- **Cooldown progress bar** shows exactly when you can claim again

---

## Why These Decisions

### Backend: Node.js + Express

Express is the thinnest viable HTTP layer in Node — no ceremony, no abstractions you don't ask for. The route → controller → service → helper layering keeps responsibilities separated without over-engineering. Each layer has a clear contract:

- **Routes** — declare the URL shape and plug in middleware
- **Controllers** — validate input, call service, shape response
- **Services** — all business logic, owns the DB queries
- **Helpers** — cross-cutting concerns (DB connection, response formatting)

### Database: SQLite via `better-sqlite3`

**Why SQLite instead of Postgres/Redis?**  
SQLite's synchronous, single-writer model is actually an *advantage* here. Every tile claim is a single `UPDATE WHERE owner_id IS NULL` — if two users race to claim the same tile, SQLite serialises the writes and only one succeeds. No transactions, no locking code needed.

`better-sqlite3` specifically gives us a synchronous JS API which means no async/await noise in service methods and zero risk of dangling promises causing partial state.

WAL journal mode (`PRAGMA journal_mode = WAL`) is enabled so reads don't block writes — important when the leaderboard is being polled while claims are flying in.

### Real-Time: Socket.IO

Socket.IO over raw `ws` because:
1. Automatic reconnection with exponential backoff
2. Transport fallback (WebSocket → long-polling) for corporate networks
3. The event emitter API maps naturally to game events (`tile:claimed`, `tile:claim_rejected`, `leaderboard:updated`)

The server does **not** do claim-via-HTTP and then emit — the client emits `tile:claim` over the socket, the server processes it atomically, then **broadcasts** `tile:claimed` to all clients including the claimer. This means the UI stays consistent: you only see the tile turn your color after the server has confirmed it.

### Frontend: React + Vite + TypeScript

- **Vite** — sub-100ms HMR, zero config for TypeScript
- **TypeScript** — shared `types/index.ts` defines `Tile`, `User`, `LeaderboardUser`; catches shape mismatches at compile time
- **Zustand** over Redux — a single `useAppStore` holds all shared state (tiles, user, leaderboard, toasts, cooldown). No boilerplate reducers, no context providers to nest. `get()` inside actions gives clean cross-slice reads

### Styling: Tailwind CSS v4

Tailwind v4 ships as a Vite plugin — no `postcss.config.js`, no `tailwind.config.js` for basic usage. The `@import "tailwindcss"` line in `index.css` does everything. Custom animations (tile pulse, tile shake, toast slide-up) live in `Grid.css` as raw `@keyframes` because they're stateful and conditionally applied via className.

### Conflict Resolution Design

```
Client clicks tile
       │
       ▼
Socket.IO emit: tile:claim { tileId, userId }
       │
       ▼
Server: UPDATE tiles SET owner_id=? WHERE id=? AND owner_id IS NULL
       │
  ┌────┴────┐
  │         │
changes=1  changes=0
  │         │
  ▼         ▼
io.emit    socket.emit
tile:      tile:claim_
claimed    rejected
```

The `changes` count from SQLite tells us atomically whether the update landed. No SELECT-then-UPDATE race.

### Cooldown Design

The cooldown (3 seconds) is stored as `locked_until` on each tile. The server checks:
1. Is the tile already owned? → ALREADY_CLAIMED
2. Is the tile's `locked_until > now`? → TILE_LOCKED (won't happen in normal flow since owned tiles can't be reclaimed)
3. Does this user own any tile with `locked_until > now`? → USER_COOLDOWN

Storing `locked_until` on the tile (rather than a separate users table column) means the cooldown persists across server restarts and no cleanup job is needed.

---

## Folder Structure

```
inboxkit-assess/
├── server/                        # Express + Socket.IO backend
│   ├── src/
│   │   ├── config/
│   │   │   └── constants.js       # Grid size, cooldown, env vars
│   │   ├── controllers/
│   │   │   ├── tiles.controller.js
│   │   │   └── users.controller.js
│   │   ├── db/
│   │   │   └── schema.sql         # SQLite DDL
│   │   ├── helpers/
│   │   │   ├── db.helper.js       # Singleton DB connection + seeding
│   │   │   └── response.helper.js # Consistent JSON response shapes
│   │   ├── middleware/
│   │   │   ├── error.middleware.js
│   │   │   ├── rateLimit.middleware.js
│   │   │   └── validate.middleware.js
│   │   ├── routes/
│   │   │   ├── tiles.routes.js
│   │   │   └── users.routes.js
│   │   ├── services/
│   │   │   ├── tiles.service.js   # Atomic claim, getAllTiles, stats
│   │   │   └── users.service.js   # CRUD, leaderboard query
│   │   ├── socket/
│   │   │   └── socket.handler.js  # Socket.IO event registry
│   │   └── app.js                 # Express app (middleware, routes)
│   ├── data/                      # SQLite file lives here (git-ignored)
│   ├── index.js                   # HTTP server + Socket.IO bootstrap
│   ├── .env                       # Local env (git-ignored)
│   └── package.json
│
└── client/                        # React + Vite frontend
    ├── src/
    │   ├── components/
    │   │   ├── Grid/              # Grid.tsx, Tile.tsx, Grid.css
    │   │   ├── Header/            # Connection status, progress, user badge
    │   │   ├── Leaderboard/       # Live top-10 sidebar
    │   │   ├── OnboardModal/      # First-time username + color picker
    │   │   ├── Toast/             # Floating notifications
    │   │   └── UserPanel/         # Profile, color picker, cooldown bar
    │   ├── hooks/
    │   │   ├── useSocket.ts       # Socket.IO connection, event wiring
    │   │   └── useGrid.ts         # Claim dispatcher, cooldown guard
    │   ├── services/
    │   │   └── api.ts             # Axios wrappers for all REST calls
    │   ├── store/
    │   │   └── useAppStore.ts     # Zustand store (all shared state)
    │   ├── types/
    │   │   └── index.ts           # Tile, User, LeaderboardUser, etc.
    │   └── utils/
    │       └── colorUtils.ts      # Palette, hash→color, contrast helpers
    └── package.json
```

---

## Local Development Setup

### Prerequisites

- Node.js ≥ 18 (tested on v24)
- npm ≥ 9

### 1. Clone and install

```bash
# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### 2. Configure environment

Server `.env` is already pre-configured for local dev. To customise:

```bash
cp server/.env.example server/.env
```

| Variable      | Default                  | Description                      |
|---------------|--------------------------|----------------------------------|
| `PORT`        | `3001`                   | HTTP + WebSocket port             |
| `CLIENT_URL`  | `http://localhost:5173`  | CORS origin for the frontend      |
| `COOLDOWN_MS` | `3000`                   | Milliseconds between claims       |
| `GRID_COLS`   | `40`                     | Grid width                        |
| `GRID_ROWS`   | `40`                     | Grid height                       |

Client `.env`:
```bash
cp client/.env.example client/.env
```

| Variable          | Default                  | Description                  |
|-------------------|--------------------------|------------------------------|
| `VITE_API_URL`    | `http://localhost:3001`  | Backend base URL             |
| `VITE_SOCKET_URL` | `http://localhost:3001`  | Socket.IO server URL         |

### 3. Run

Open two terminals:

```bash
# Terminal 1 — backend
cd server
npm run dev    # uses nodemon for auto-reload

# Terminal 2 — frontend
cd client
npm run dev    # Vite HMR on http://localhost:5173
```

Open `http://localhost:5173` in multiple browser tabs to test multiplayer.

---

## API Reference

### Users

| Method | Path                    | Body                              | Description               |
|--------|-------------------------|-----------------------------------|---------------------------|
| POST   | `/api/users`            | `{ id, username, color }`         | Register or re-join       |
| GET    | `/api/users/:id`        | —                                 | Fetch user by ID          |
| PATCH  | `/api/users/:id`        | `{ username?, color? }`           | Update profile            |
| GET    | `/api/users/leaderboard`| —                                 | Top 10 players            |

### Tiles

| Method | Path                    | Body           | Description                       |
|--------|-------------------------|----------------|-----------------------------------|
| GET    | `/api/tiles`            | —              | Full board snapshot (initial load) |
| GET    | `/api/tiles/stats`      | —              | claimed / total / unclaimed counts |
| POST   | `/api/tiles/:id/claim`  | `{ userId }`   | Attempt to claim a tile            |

### Socket.IO Events

**Client → Server**

| Event         | Payload                     | Description              |
|---------------|-----------------------------|--------------------------|
| `user:join`   | `{ userId }`                | Register session mapping |
| `tile:claim`  | `{ tileId, userId }`        | Attempt claim via socket |

**Server → Client**

| Event                  | Payload                              | Description                           |
|------------------------|--------------------------------------|---------------------------------------|
| `user:joined`          | `{ socketId, userId }`               | Confirmation of join                  |
| `tile:claimed`         | `{ tile }`                           | Broadcast to all — tile was claimed   |
| `tile:claim_rejected`  | `{ tileId, reason, retryAfterMs }`   | Sent only to requester on failure     |
| `leaderboard:updated`  | `{ users }`                          | Broadcast after each successful claim |
| `users:online_count`   | `{ count }`                          | Broadcast on connect/disconnect       |

---

1. **Backend (Web Service)**:
   - Root directory: `server`
   - Build: `npm install`
   - Start: `node index.js`
   - Add a **Persistent Disk** mounted at `/app/data` for SQLite
   - Set `CLIENT_URL` to your Netlify/Vercel URL
2. **Frontend (Static Site)**:
   - Root directory: `client`
   - Build: `npm run build`
   - Publish directory: `dist`
   - Set `VITE_API_URL` and `VITE_SOCKET_URL` to your Render backend URL

### Production CORS

In `server/src/app.js`, the CORS origin reads from `CLIENT_URL` env var — just set that to your deployed frontend URL and no code changes are needed.

### WebSocket on Load Balancers

Socket.IO requires **sticky sessions** if you run more than one backend instance (so all socket events for one user always hit the same server). Both Railway and Render handle this automatically for single-instance deployments. For horizontal scaling, add Redis adapter:

```bash
npm install @socket.io/redis-adapter redis
```

---

## Design Decisions Summary

| Decision | Choice | Why |
|---|---|---|
| Database | SQLite (better-sqlite3) | Synchronous writes = atomic claims without distributed locking |
| Real-time | Socket.IO | Reconnection, transport fallback, clean event API |
| State management | Zustand | Zero boilerplate, cross-component access without Provider hell |
| Claim flow | Socket-primary (not HTTP) | Single roundtrip, instant broadcast, consistent UX |
| Cooldown storage | `locked_until` on tile row | Persistent across restarts, no cleanup job needed |
| Grid size | 40×40 = 1600 tiles | Loads instantly (~6KB JSON), no virtualisation needed |
| Color identity | Persistent in DB + localStorage | Works across tabs and page reloads |
