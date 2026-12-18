# LRU Cache 3D

> An LRU Cache written from scratch in Java, explained by a 3D hand that picks up, moves and throws away blocks every time the cache changes.

<p align="center"><img src="docs/images/demo.png" width="800" /></p>

Live demo: **[lrucache-eta.vercel.app](https://lrucache-eta.vercel.app/)**

## Documentation guide

- [What is an LRU Cache?](#what-is-an-lru-cache)
- [How it works](#how-it-works)
  - [The Java side](#the-java-side)
  - [From a response to an animation](#from-a-response-to-an-animation)
  - [One cache per visitor](#one-cache-per-visitor)
- [Getting started](#getting-started)
  - [Requirements](#requirements)
  - [Backend](#backend)
  - [Frontend](#frontend)
  - [Docker (backend only)](#docker-backend-only)
- [Configuration](#configuration)
- [API](#api)
- [Limitations](#limitations)
- [Running the tests](#running-the-tests)
- [Project structure](#project-structure)
- [Troubleshooting](#troubleshooting)
- [Credits](#credits)
- [Contribute](#contribute)
- [Submit Feedback](#submit-feedback)

## What is an LRU Cache?

A cache keeps a few things close to whoever needs them. When it gets full, someone has to leave.

**Least Recently Used** decides who leaves by time: every entry that gets used goes back to the front of the line, and the one that was forgotten the longest, at the end, is the first one thrown away.

## How it works

### The Java side

The algorithm lives **only** in Java (`lru-back/.../core/LRUcache.java`), built with two structures, each doing what it does best:

- a **HashMap**, which finds any entry straight by its key, in O(1);
- a **doubly linked list**, which keeps the order of use. Moving or removing a node is just swapping two pointers, also O(1).

```
HEAD <-> [most recent] <-> [...] <-> [least recent] <-> TAIL
```

Every operation returns the whole state of the cache (items in order, size, capacity, the last operation and the evicted key, if any).

> The frontend NEVER calculates the LRU order. It only compares two states the backend returned and decides how to animate the difference.

### From a response to an animation

```
click -> request queue -> Java -> store -> diffState -> plan -> director -> hand + blocks
```

1. The command goes through a queue, so responses are applied in the same order the commands were sent, even if you click like crazy.
2. `diffState` compares the previous state with the new one and turns it into events (`TOUCH`, `MOVE_TO_FRONT`, `EVICT`, `INSERT_FRONT`, `SEARCH_EMPTY`...). Anything the operation doesn't explain (like a change made in another tab) becomes `RECONCILE`.
3. `plan` turns the events into steps, and the `director` plays one batch at a time with GSAP.
4. At the end of every batch there's a **final settle**: each block goes to the exact position the backend said. If an animation fails halfway, the scene still ends up in the official state.

If the queue gets long, animations speed up (up to 3x) instead of lagging behind. With `prefers-reduced-motion`, they jump straight to the end.

### One cache per visitor

Each browser gets its own cache, identified by the `X-Session-Id` header (a UUID stored in `localStorage`). The demo section uses a separate session, so it never messes with your playground.

Sessions are also evicted by LRU: past 500 sessions, the one used the longest ago is dropped. Yes, an LRU of LRUs.

## Getting started

### Requirements

- Java 17+
- Node.js 20.19+ (or 22.12+)
- Docker (optional, only if you want to run the backend in a container)

### Backend

From the project root:

```bash
./mvnw spring-boot:run
```

The API comes up at `http://localhost:8080`.

### Frontend

```bash
cd lru-frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

### Docker (backend only)

```bash
docker build -t lru-cache-api .
docker run -p 8080:8080 lru-cache-api
```

## Configuration

Everything has a default that works locally, so you only need this when deploying.

**Backend** (environment variables)

**PORT**
*(number)(Optional)*
Port the API listens on.
*Default value:* `8080`

=====

**CORS_ALLOWED_ORIGINS**
*(string)(Optional)*
Origins allowed to call the API, separated by commas. Put your frontend URL here when you deploy it, or the browser will block every request.
*Default value:* `http://localhost:5173,https://lrucache-eta.vercel.app`

**Frontend** (`lru-frontend/.env`)

**VITE_API_URL**
*(string)(Optional)*
Where the backend is.
*Default value:* `http://localhost:8080`

```bash
# lru-frontend/.env
VITE_API_URL=https://your-api.example.com
```

> `VITE_` variables are baked into the build. If you change it, build again.

## API

Every route needs the `X-Session-Id` header with a valid UUID.

| Method | Route | What it does |
|--------|-------|--------------|
| `GET` | `/cache/{key}` | Reads a key (`GET HIT` or `GET MISS`) |
| `PUT` | `/cache/{key}?value={value}` | Inserts or updates a key (may evict the least recent) |
| `DELETE` | `/cache/{key}` | Removes a key (`DELETE` or `KEY NOT FOUND`) |
| `GET` | `/cache/state` | Returns the current state |
| `DELETE` | `/cache` | Clears the cache |

Example:

```bash
curl -X PUT "http://localhost:8080/cache/abc?value=42" \
  -H "X-Session-Id: 3f1c2a6e-9b1d-4c1e-8f2a-1a2b3c4d5e6f"
```

```json
{
  "items": [{ "key": "abc", "value": "42", "position": 0 }],
  "size": 1,
  "capacity": 5,
  "lastEvicted": null,
  "lastOperation": "PUT"
}
```

Errors are handled in one place (`@ControllerAdvice`) and always come back in the same shape, never as a raw stack trace:

```json
{
  "status": "400 BAD_REQUEST",
  "message": "Somente letras, até 12."
}
```

## Limitations

> Keys only accept letters (1 to 12) and values only accept digits (1 to 9). It's a public API that keeps everything in memory, and the label has to fit on the face of a block.

> Capacity is fixed at **5** entries per session.

> Everything lives in memory. If the server restarts, every cache is gone. The demo notices it and starts over by itself.

> On a free host that sleeps, the first request may take a while. The frontend waits up to 30 seconds before giving up.

## Running the tests

```bash
# backend
./mvnw test

# frontend
cd lru-frontend
npm test
npm run typecheck
npm run lint
```

The backend tests cover the service (including concurrent PUTs on the same session) and the session registry. The frontend tests cover `diffState`, the animation plan, the director, the camera framing and the API error handling.

## Project structure

```
lru-back/src/main/java/LRUcache/project/
├── core/          LRUcache.java, Node.java   the algorithm (HashMap + doubly linked list)
├── service/       CacheService               validation, one lock per session
│                  SessionRegistry            one LRUcache per visitor
├── controller/    CacheController            REST routes
├── dto/           CacheStateDTO, CacheEntryDTO
├── exceptions/    InvalidKey / InvalidValue / InvalidSession
└── infra/         RestExceptionHandler, RestErrorMessage, CorsConfig

lru-frontend/src/
├── api/           HTTP client, request queue, error parsing
├── store/         zustand store, commands, history
├── events/        diffState: two states -> animation events
├── choreography/  plan, director, gestures (GSAP)
├── scene/         three.js scene: blocks, hand, camera, theme
├── interface/     page sections, playground, diagram, footer
└── studio/        dev-only tool that renders the hero image
```

The 3D scene is only downloaded when you scroll near it, and it stops drawing frames when it's off screen.

## Troubleshooting

**Every command says "servidor indisponível"**
The backend is not running, or `VITE_API_URL` points to the wrong place.

**Requests fail only in production, with a CORS error in the console**
Your frontend URL is not in `CORS_ALLOWED_ORIGINS`. Add it and restart the backend.

**`Required header 'X-Session-Id' is not present`**
You're calling the API directly. Add the header with any UUID (see the [API](#api) example).

## Credits

- Hand model: "generic-hand" from [@webxr-input-profiles/assets](https://github.com/immersive-web/webxr-input-profiles), MIT License (`lru-frontend/public/models/LICENSE-hand-right.md`).
- Fonts: Instrument Serif and IBM Plex Mono, SIL Open Font License (`lru-frontend/public/fonts/`). The footer signature is generated from Herr Von Muellerhoff, also OFL.

## Contribute

Contributions are always welcome! Found a bug, a weird animation or a better way to do something? Open an issue or a pull request.

## Submit Feedback

Feel free to open an issue telling me your experience, what you liked and what you didn't. There are no stupid questions.

Made by [Mateus Petris](https://github.com/mateuspetris).
