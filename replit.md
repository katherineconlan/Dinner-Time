# What's For Dinner?

A warm, calming mobile app that helps busy moms decide what to cook each night — using AI to generate dinner ideas from ingredients they already have, or from simple preferences.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- Required env: `AI_INTEGRATIONS_OPENAI_BASE_URL`, `AI_INTEGRATIONS_OPENAI_API_KEY` — auto-provisioned via Replit AI Integrations

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Mobile: Expo (React Native) + expo-router
- API: Express 5
- AI: OpenAI gpt-5-mini via Replit AI Integrations (no user API key needed)
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

- `artifacts/mobile/` — Expo mobile app
  - `app/index.tsx` — main screen (single-page, no tabs)
  - `app/_layout.tsx` — root layout with providers
  - `context/RecipeContext.tsx` — state for recipes, grocery list, mode, preferences
  - `components/RecipeCard.tsx` — recipe card with ingredients, steps, grocery button
  - `components/GroceryList.tsx` — grouped grocery list with AsyncStorage persistence
  - `constants/colors.ts` — warm terracotta/cream color palette
- `artifacts/api-server/` — Express API server
  - `src/routes/recipes.ts` — POST /api/recipes/generate (OpenAI-powered)
- `lib/api-spec/openapi.yaml` — OpenAPI spec (source of truth)
- `lib/api-client-react/src/generated/` — generated React Query hooks

## Architecture decisions

- AI calls happen server-side (API server → OpenAI) to keep credentials off the client
- OpenAI returns structured JSON with `response_format: { type: "json_object" }` for reliable parsing
- Grocery list persisted with AsyncStorage; deduplication happens in RecipeContext
- No database — fully frontend-driven except for the AI call
- Single-page design (no tabs); expo-router Stack with `headerShown: false`

## Product

- Enter ingredients OR pick preference tags (Quick, Healthy, Cheap, Comfort Food, Kid Friendly, High Protein, Crockpot)
- AI generates 3 dinner ideas with: title, why-it-matches blurb, cook time, have/need ingredient lists, step-by-step instructions
- "Add missing items to grocery list" per recipe card
- "Generate grocery list for all 3 meals" bulk action
- Grocery list grouped by category (Produce, Protein, Dairy, Pantry, Frozen, Other)
- Grocery list: check off, remove, clear all — persists across app restarts
- "Generate More Ideas" button for additional suggestions

## User preferences

- Warm, calming, non-technical UI — not a productivity tool feel
- Large buttons, friendly copy, encouraging empty states
- Mobile-first (Expo Go compatible)

## Gotchas

- `lib/api-zod/src/index.ts` should only export from `./generated/api` — the TypeScript types barrel was removed from orval config to avoid naming conflicts with Zod schema exports
- `lib/api-spec/orval.config.ts` has `schemas` option removed from the `zod` output to prevent the `GenerateRecipesResponse` naming conflict
- Always run codegen after changing `lib/api-spec/openapi.yaml`
- OpenAI env vars are auto-set — never hardcode or request them from user

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
