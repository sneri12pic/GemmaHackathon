# Project structure

GemmaHackathon is a pnpm workspace with an Expo client, a FastAPI service, and shared platform-neutral packages. The implementation follows the decisions in [`GemmaHackathon_Technical_Architecture_and_Model_Strategy.md`](./GemmaHackathon_Technical_Architecture_and_Model_Strategy.md).

```text
apps/
  client/                 Expo + React Native Web application
    app/                  Expo Router route entries
    features/             Feature-owned views, view models, state, APIs, and models
    src/theme/            React Native adapter for shared design tokens
  api/                    FastAPI service
    app/routes/           HTTP transport only
    app/services/         Onboarding and generation use cases
    app/repositories/     Persistence and upload adapters
    app/schemas/          Pydantic HTTP/domain schemas
    app/ai/               Gemma provider and deterministic development provider
    app/domain/           Roadmap DAG validation
    tests/                Unit and HTTP integration tests
packages/
  contracts/              Canonical TypeScript roadmap schema and DAG validation
  design-system/          Platform-neutral colour, spacing, and typography tokens
docs/                     Architecture, API, setup, and design-system documentation
```

## State ownership

- Zustand owns the resumable, device-local onboarding draft and transient UI state.
- TanStack Query owns documents, onboarding sessions, generation jobs, roadmaps, and mutation/polling state returned by the API.
- `@gemma/contracts` owns the canonical roadmap DAG used by manual and Gemma-generated flows.
- FastAPI services own workflow transitions; route handlers only translate HTTP requests and responses.
- Repository interfaces isolate durable local development storage from future PostgreSQL and object-storage adapters.

## Roadmap validation boundary

Untrusted roadmap JSON must first pass `roadmapSchema`, then `validateRoadmapGraph`, before it is persisted or rendered. The graph validator enforces unique IDs, valid endpoints, declared roots, reachability, acyclicity, no duplicate relationships, source traceability, and configurable depth/branch limits. The default limits are 12 edges of depth and 8 direct children per node.

The backend mirrors these invariants with Pydantic and Python graph validation. The TypeScript package is the client-side contract, while the API response documented in [`ONBOARDING.md`](./ONBOARDING.md) is the integration boundary between the two runtimes.

## Common workspace commands

Run these from the repository root after installing Node.js 20 or newer:

```powershell
corepack pnpm install
corepack pnpm typecheck
corepack pnpm lint
corepack pnpm test
corepack pnpm dev:web
```

Use `corepack pnpm test:contracts` to run only the shared roadmap schema and graph-invariant suite. See [`ONBOARDING.md`](./ONBOARDING.md) for the API environment, endpoint payloads, and end-to-end run instructions.
