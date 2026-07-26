# Project structure

The implementation follows the technical architecture decision record.

```text
apps/client/       Expo + React Native Web application
  app/             Expo Router routes
  features/        Screens, components, view models, APIs, models, validators
  src/theme/       React Native design-token adapter
apps/api/          FastAPI service boundary
packages/contracts Shared TypeScript domain contracts and graph validation
packages/design-system Platform-neutral design tokens
```

## State ownership

- Zustand: onboarding draft, selected node, editor mode, unsaved edits, and panel preferences.
- TanStack Query: roadmaps, documents, study sessions, learner progress, and AI mutation state.
- `@gemma/contracts`: the validated roadmap DAG used by manual and generated flows.

## Running the client

1. Enable Corepack, then run `pnpm install` from the repository root.
2. Run `pnpm dev:web` for the browser or `pnpm dev` to choose a target.

The current route is the first onboarding step. Its Continue action is intentionally not wired to navigation yet; the next onboarding routes should be added only once their product copy and acceptance criteria are agreed.
