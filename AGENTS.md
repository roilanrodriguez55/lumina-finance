# Lumina Finance — AGENTS.md

## Stack

- **Expo SDK 56** / React Native 0.85.3, TypeScript 6.0 strict, pnpm
- **Local SQLite** via `expo-sqlite` — no backend
- **react-native-reanimated** + **react-native-gesture-handler** + **react-navigation** (native-stack + bottom-tabs)
- **Dark theme only** (`userInterfaceStyle: "dark"`), glass-morphism design

## Commands

```bash
pnpm start           # expo start
pnpm android         # expo start --android
pnpm ios             # expo start --ios
pnpm web             # expo start --web
```

No lint / test / typecheck scripts exist.

## Architecture

- `src/database/index.ts` — raw SQLite layer, schema auto-created with seed data on first init
- `src/context/AppContext.tsx` — single global state via `useApp()` hook; holds wallets, transactions, goals, budgets
- `src/navigation/index.tsx` — Stack > Tab (Home / Add / History). "Add" tab is a fake placeholder; tapping it navigates to `Transactions` with `{addNew: true}`
- `src/types/index.ts` — all domain types: `Wallet`, `Transaction`, `Goal`, `Budget`, `CategoryId`, etc.
- `src/utils/theme.ts` — `COLORS`, `CATEGORIES`, `EXCHANGE_RATES`, `formatCurrency`, `formatDate`
- Path alias `@/*` → `src/*` (handled by `babel-preset-expo` from tsconfig, no extra plugin)
- `babel.config.js`: can be minimal — `babel-preset-expo` alone is sufficient (Reanimated + Worklets plugins auto-configured by preset)

## Conventions

- **UI in Spanish** — all labels, messages, categories, and dates (es-ES locale)
- **Toast** is context-driven: call `showToast()` from `useApp()`, rendered per-screen (not a global overlay)
- **Tab bar** is a floating pill shape (`borderRadius: 35`, `position: 'absolute'`)
- **ID generation**: inline `w_${Date.now()}` / `t_${Date.now()}` — not UUID
- **No eslint/prettier** config present — no formatting tooling set up
- **No tests** — no test framework installed
