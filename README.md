# Ops Queue

Full-stack operational request management application that automatically assigns incoming requests to agents based on required skills, priority, creation time, and available capacity.

## Technology Stack

- **Framework:** Next.js (App Router) with TypeScript (`strict: true`)
- **Styling:** Tailwind CSS
- **Database:** SQLite (`better-sqlite3`) + Drizzle ORM
- **Validation:** Zod
- **Testing:** Vitest
- **Icons:** Lucide React

## Installation

```bash
npm install
```

## Database Initialization

The application initializes the SQLite database (`./data/ops-queue.db` by default, or `DATABASE_URL` if set) and automatically seeds it from the root `seed.json` on first run.

Seeding runs inside a `BEGIN IMMEDIATE` transaction guarded by an `app_meta` completion marker, existing row checks, and `ON CONFLICT DO NOTHING`, so repeated startups or invocations never duplicate records or overwrite existing assignments.

To initialize and seed manually before starting the server:

```bash
npm run db:seed
```

## Development Commands

```bash
npm run dev        # Start local development server
npm run typecheck  # Run TypeScript compiler checks
npm run lint       # Run ESLint
npm run build      # Create production build
npm run start      # Start production server
```

## Testing

```bash
npm test           # Run Vitest suite once
npm run test:watch # Run Vitest in watch mode
```

Tests use isolated temporary SQLite databases in the OS temp directory and never touch `./data/ops-queue.db`.

## API Documentation

### `GET /api/agents`

Returns all agents with computed `usedCapacity` and `remainingCapacity`.

### `GET /api/requests`

Returns all requests sorted by priority ascending, creation timestamp ascending, and ID ascending, including `assignedAgentName` and `unassignedReason`.

### `POST /api/requests`

Creates a new unassigned request with server-generated ID and ISO timestamp.

Validation rules:
- `title`: string (trimmed), 3–120 characters
- `priority`: integer `1` (High), `2` (Medium), or `3` (Low)
- `skill`: `api`, `ui`, `data`, or `security`
- `effortPoints`: integer between `1` and `5`

Returns `201 Created` with `{ request }` on success, or `400 Bad Request` with `{ error, fieldErrors? }` on invalid JSON or validation failures.

### `POST /api/assignments/run`

Executes the automatic assignment algorithm inside a serialized SQLite `BEGIN IMMEDIATE` transaction.

Returns `200 OK`:

```json
{
  "assignedCount": 6,
  "unassigned": [
    { "id": "R105", "reason": "no_matching_skill" },
    { "id": "R106", "reason": "no_capacity" },
    { "id": "R108", "reason": "no_capacity" }
  ]
}
```

## Assignment Rules

1. Retrieve only unassigned requests (`assignedAgentId === null`).
2. Sort unassigned requests by `priority` ASC, `createdAt` ASC, and `id` ASC.
3. Calculate each agent's remaining capacity from all existing assignments.
4. Filter to agents possessing the required skill; if none match, record `no_matching_skill`.
5. Exclude agents whose remaining capacity is less than `effortPoints`; if none remain, record `no_capacity`.
6. Select the eligible agent with the highest remaining capacity after assignment.
7. Tie-break equal remaining capacity by the lowest agent `id` (lexicographic code-unit order).
8. Persist the assignment and clear any prior `unassignedReason`.
9. Decrement the chosen agent's remaining capacity before evaluating the next request.

Existing assignments are never modified. Repeated runs with no new requests are deterministic and idempotent.

## Design Notes

- **Data Models:** `agents` stores `skills` as a JSON string parsed and filtered against `VALID_SKILLS`. `requests` enforces SQLite `CHECK` constraints mirroring Zod validation rules.
- **Separation of Concerns:** The core assignment algorithm (`lib/services/assignment.service.ts`) is a pure function with zero database or HTTP dependencies. Data access and transactions live in `lib/services/ops-queue.service.ts`.
- **Concurrency:** `runAssignmentTransaction` uses SQLite WAL mode + `busy_timeout = 5000` + `BEGIN IMMEDIATE` to serialize concurrent assignment runs so remaining capacity can never be oversubscribed.
- **Assumptions:** `seed.json` at the project root is the single source of truth for initial seed data. Requests created via the UI receive server-generated UUID-prefixed IDs (`R-XXXXXXXX`).
- **Potential Improvements:** Adding pagination/sorting controls for very large queues, and migrating to PostgreSQL with row-level locks (`SELECT ... FOR UPDATE`) for multi-instance horizontal scaling.

## Known Limitations

- Single-node SQLite persistence (not designed for multi-region writes).
- No authentication, RBAC, or manual assignment/unassignment controls (intentionally out of scope).
- No automated browser E2E suite (logic, validation, and SQLite persistence are covered via Vitest).

## AI Assistance Disclosure

This application was developed with AI coding assistance (Antigravity) for scaffolding, implementation, automated tests, and documentation. All code, rules, and outputs should be reviewed by the developer before submission.

## Actual Development Time

_To be filled in by the developer._
