# Prestige Match

A small user-matching service: create users, list them, and get the top 3 most
compatible matches for a given user. Built with Fastify + PostgreSQL.

## Stack

- Node.js 20+ / TypeScript
- Fastify 5 (with TypeBox schema validation)
- PostgreSQL 16, accessed with raw SQL via `pg` (no ORM)

## Running it

You need Docker (for Postgres) and Node 20+.

```bash
# 1. start postgres
docker compose up -d

# 2. install deps
npm install

# 3. set up env (defaults match docker-compose)
cp .env.example .env

# 4. create the schema
npm run migrate

# 5. optional: seed some sample users so /match returns results
npm run seed

# 6. run the API
npm run dev      # watch mode
# or
npm start
```

The server listens on `http://localhost:3000`.

Run the matching unit tests with:

```bash
npm test
```

## API

### `POST /users`

```bash
curl -X POST http://localhost:3000/users \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Sara",
    "age": 28,
    "city": "Tehran",
    "educationLevel": "master",
    "goals": ["fitness", "reading", "startup"],
    "scoreSelfGrowth": 85
  }'
```

`educationLevel` is one of: `high_school`, `diploma`, `associate`, `bachelor`,
`master`, `phd`, `other`. Returns `201` with the created user.

### `GET /users`

Returns all users. Supports `?limit=` (default 100, max 200) and `?offset=`.

### `GET /users/:id/match`

Returns the top 3 most compatible users, highest score first, each with the
per-dimension breakdown:

```json
[
  {
    "user": { "id": "...", "name": "Reza", "city": "Tehran", ... },
    "score": 96.2,
    "breakdown": { "city": 100, "age": 90, "goals": 100, "selfGrowth": 94, "total": 96.2 }
  }
]
```

`404` if the user id doesn't exist, `400` if it isn't a valid UUID.

## Compatibility score

The score is `0..100`, a weighted sum of four dimensions:

```
S = 0.2*City + 0.2*Age + 0.3*Goals + 0.3*SelfGrowth
```

- **City (20%)** — 100 if the two cities match (case-insensitive), else 0.
- **Age (20%)** — `100 * max(0, 1 - |Δage| / 20)`. Same age = 100, a 20-year
  gap or more = 0, linear in between.
- **Goals (30%)** — Jaccard similarity of the goal sets as a percentage:
  `100 * |A ∩ B| / |A ∪ B|`. Two users with no goals at all get 0 (no evidence
  of shared direction rather than a misleading 100).
- **Self-growth (30%)** — `100 - |Δscore|`. Both values are in `0..100`, so the
  result is too.

The weights live in one place (`src/matching/compatibility.ts`) so they're easy
to tune, and each dimension is a small pure function with unit tests.

## Suggested indexes

Defined in `src/db/migrations/001_init.sql`:

- `lower(city)` — city is the main equality/boost field in matching.
- GIN on `goals` — lets us fetch "users sharing at least one goal" with the
  `&&` array-overlap operator (used in the scaling plan below).
- `age` and `score_self_growth` — range filtering when narrowing candidates.

## Scaling to 1M+ users

The current `/match` scores every other user in the app layer. That's clean and
correct for an MVP but it's O(n) per request, so for a large table I'd change
the candidate generation, not the scoring:

1. **Blocking / candidate pre-filter.** Don't score everyone. Pull a candidate
   set in SQL first using the indexes: same (or nearby) city, age within ±20,
   and at least one overlapping goal (`goals && $1`). That cuts a million rows
   down to hundreds before any scoring happens.
2. **Push scoring into SQL.** Compute the weighted score in the query and
   `ORDER BY score DESC LIMIT 3`, so only the top 3 cross the wire instead of
   the whole candidate set.
3. **Precompute when needed.** If matching becomes a hot path, materialise
   matches with a background worker (e.g. BullMQ) and serve them from a table,
   recomputing on profile changes instead of on every request.
4. **Read replicas / connection pooling** (PgBouncer) once read traffic grows.
5. Longer term, swap the array-overlap heuristic for a real similarity search
   (e.g. Elasticsearch/Meilisearch over profiles, or vector similarity).

## Where caching helps

- **Match results per user** in Redis with a short TTL. They only change when
  someone in the candidate set updates their profile, so a few minutes of
  staleness is fine and saves recomputation on repeat views.
- **Hot user profiles** (`GET /users/:id`) read-through cached.
- **List/pagination** responses for common pages.

Invalidate the relevant keys on `POST`/profile update.
