# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

Hosts the Forge fitness tracker — a strength training journal with workout logging, exercise catalog, personal records, streak tracking, and a stats dashboard.

## Artifacts

- `artifacts/fitness-tracker` — React + Vite frontend at `/` (Forge fitness tracker)
- `artifacts/api-server` — Express 5 API at `/api`
- `artifacts/mockup-sandbox` — Canvas mockup sandbox

## Domain Model

- `exercises` — exercise catalog with name, muscle group, equipment, optional instructions, isCustom flag
- `workouts` — training sessions (name, notes, startedAt, endedAt)
- `workout_sets` — individual sets within a workout (workoutId, exerciseId, setNumber, reps, weight, optional rpe)

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
