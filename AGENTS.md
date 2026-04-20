# AGENTS.md

This file provides guidance to Codex (Codex.ai/code) when working with code in this repository.

## Project Overview

VietFi Advisor is an AI-powered personal finance app for Vietnamese users, featuring Vẹt Vàng (Golden Parrot) AI — a sarcastic Duolingo-style mascot. Built with Next.js 16 + React 19, deployed on Vercel.

---

## WDA2026 Task Delegation (Hưng vs Hoàng)

- **Hoàng (Human Dev/Night Shift):** Responsible for Data Crawling, Security enhancements, and UI refinements.
- **Hưng (AI Agent/Day Shift):** Responsible for Feature Development (Business Logic/Calculations), writing Prompts, and strictly validating all features against the WDA2026 Competition Rules (Problem 1: Centralized Debt Hub & Problem 2: AI Financial Advisor).

---

## Commands

```bash
npm run dev     # Start dev server → http://localhost:3000
npm run build   # Production build
npm run lint    # ESLint (eslint.config.mjs, ESLint 9)
npm test        # Vitest unit tests (watch mode)
npm run test:run      # Vitest unit tests (single run)
npm run test:e2e     # Playwright E2E tests
npm run test:e2e:ui  # Playwright E2E with UI mode
npm run test:e2e:headed # Playwright E2E in headed mode
npm run test:e2e:debug  # Playwright E2E debug mode
```

**Required env vars:**
```
GEMINI_API_KEY=          # Google AI API key (primary)
OPENAI_API_KEY=          # OpenAI API key (fallback)
ZEN_API_KEY=             # OpenCode Zen API key (optional)
AI_PROVIDER=             # "gemini" | "openai" | "zen" (default: gemini)
GEMINI_BASE_URL=         # Optional — proxy URL
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
CRON_SECRET=             # Auth for /api/cron/* endpoints
```

---

## Architecture

### Strategic Guidelines (WDA2026 Core Philosophy)

1. **Vercel Cron Limits & Client-Side First:** Vercel Hobby limits cron jobs to 1/day and 10s execution. Therefore, MAXIMIZE client-side processing (localStorage) and avoid heavy server-side background tasks.
2. **Generative AI Usage:** Use `infrastructure/llm/batch.ts` for bulk AI processing (Morning Briefs, News summaries) to save costs. Reserve interactive streaming for user conversations only.
3. **Mascot Persona (CRITICAL VIRAL FEATURE):** Vẹt Vàng MUST BE the most sarcastic, street-smart, and brutally honest financial advisor in Vietnam. Do not write polite, generic AI responses.
4. **DDD Layers:** Follow Domain → Application → Infrastructure separation. Domain logic has ZERO imports from infrastructure.

### DDD Architecture (3 layers)

```
src/lib/
├── domain/           # Pure logic, no I/O, no framework imports
│   ├── gamification/rules.ts    # XP table, levels, RBAC roles
│   ├── market/types.ts          # Market snapshot types
│   ├── personal-finance/types.ts
│   └── backtest/types.ts
├── application/      # Use cases / orchestration
│   ├── gamification/            # Gamification use-case (orchestrates domain + persistence)
│   ├── market-data/             # DataService, Indicators, MarketRegime
│   ├── market-alert/            # Push notification logic
│   ├── morning-brief/           # Morning brief generation
│   └── strategy-engine/         # StrategyManager, Ranking, strategies/
└── infrastructure/   # External integrations
    ├── llm/                     # Unified LLM client (Gemini/OpenAI/Zen)
    ├── market-api/              # Market data API adapters
    └── persistence/             # localStorage adapter
```

**Rules:**
- `domain/` can NEVER import from `application/` or `infrastructure/`
- `application/` can import from `domain/` and `infrastructure/`
- `infrastructure/` can import from `domain/` only
- Legacy barrel files (`gemini.ts`, `storage.ts`, `rbac.ts`) re-export from new locations with `@deprecated` tags

### AI Chat Pipeline (3-tier fallback — always check tiers in order)

1. **Regex expense parser** (`src/lib/expense-parser.ts`) — parses `"phở 30k"` → `{item, amount, category}` with 0 API calls.
2. **Scripted responses** (`src/lib/scripted-responses.ts`) — 500+ canned responses across 25 intents. Each entry has `ttsText` (emoji-free, for TTS).
3. **LLM streaming** (`src/lib/infrastructure/llm/client.ts`) — Multi-provider unified client with 3-attempt retry. Supports Gemini, OpenAI, Zen.

### LLM Infrastructure (`src/lib/infrastructure/llm/`)

- `client.ts` — Unified client: `callGemini`, `callGeminiJSON`, `streamLLM`, `getLlmModel`. Provider selection via `AI_PROVIDER` env var. Auto-fallback between providers.
- `batch.ts` — Batch processing (50% cheaper vs interactive). Used for Morning Briefs & News summaries.

### Backtest Engine (`src/lib/market-data/backtest-engine.ts`)

- **7 strategies:** buy-and-hold, sma-cross, breakout-52w, ma30w-stage2, tactical-allocation, wq-mean-reversion, wq-vol-breakout
- **T+2.5 settlement:** Locked days enforcement — SELL blocked until `bars_passed >= 2`
- **Realistic slippage:** ATC/ATO models, panic selling penalty
- **Look-ahead fix:** Signal at bar(i), fill at bar(i+1) Open price

### Strategy Engine (`src/lib/application/strategy-engine/`)

- `strategy-manager.ts` — Strategy interface + manager, register & run all strategies
- `ranking-module.ts` — Relative Strength ranking across ticker universe (IBD-style)
- `report-module.ts` — Strategy report generation
- `strategies/pullback-uptrend.ts` — MA50>MA200 + pullback to MA20 + volume confirmation
- `strategies/volatility-contraction.ts` — VCP pattern (Minervini style)

### Guru System

5 investor personas (`src/lib/guru-personas.ts`) with mapped backtest configs (`src/lib/market-data/guru-strategies.ts`):
- Livermore → breakout-52w, Minervini → volatility-contraction/ma30w-stage2, Darvas → breakout-52w, Buffett → sma-cross, Simons → wq-mean-reversion

### News System

- **Crawl source**: CafeF RSS feeds via `src/lib/news/crawler.ts`
- **Sentiment analysis**: Gemini-powered sentiment tagging per article
- **AI summaries**: `infrastructure/llm/batch.ts` for cost-efficient bulk summarization
- **Cache**: Results cached to avoid redundant API calls

### Morning Brief

- **Endpoint**: `POST /api/morning-brief` — AI Morning Brief (Node.js runtime)
- **Generation**: `src/lib/morning-brief.ts` with `getMorningBriefCached`
- **Sources**: `'gemini'` (full AI) or `'heuristic'` (rule-based fallback)
- **Cache**: 24-hour TTL

### API Routes

| Route | Runtime | Description |
|-------|---------|-------------|
| `POST /api/tts` | Node.js | Edge TTS (vi-VN-HoaiMyNeural) |
| `GET /api/market-data` | Node.js | Live market snapshot (VN-Index, Gold SJC, USD/VND) |
| `POST /api/morning-brief` | Node.js | AI Morning Brief (24h cache) |
| `GET /api/news` | Node.js | CafeF news + Gemini sentiment |
| `GET /api/stock-screener` | Node.js | VN stock screening (30min cache) |
| `POST /api/backtest` | Node.js | Backtest Pro engine |
| `POST /api/strategy-engine` | Node.js | Strategy signal generation |
| `GET /api/portfolio/backtest` | Node.js | Portfolio backtest |
| `GET /api/portfolio/projection` | Node.js | Portfolio projection |
| `POST /api/cron/sync-market` | Node.js | EOD OHLCV sync (CRON_SECRET) |
| `POST /api/cron/market-data` | Node.js | Market data refresh (CRON_SECRET) |
| `POST /api/cron/morning-brief` | Node.js | Morning brief cron (CRON_SECRET) |
| `POST /api/cron/macro-update` | Node.js | Macro data update (CRON_SECRET) |
| `POST /api/cron/market-alert` | Node.js | Market alert push (CRON_SECRET) |

### Dashboard Page Redirects (`src/proxy.ts`)

Old routes are redirected to consolidated pages:
- `/dashboard/budget` → `/dashboard/cashflow?tab=budget`
- `/dashboard/ledger` → `/dashboard/cashflow?tab=ledger`
- `/dashboard/personal-cpi` → `/dashboard/spending-insights?tab=inflation`
- `/dashboard/sentiment` → `/dashboard/market-overview?tab=tam-ly`
- `/dashboard/market` → `/dashboard/market-overview?tab=tai-san`
- `/dashboard/macro` → `/dashboard/market-overview?tab=vi-mo`

### Data Persistence

- **Guest users**: localStorage (budget pots, expenses, debts, gamification, onboarding state)
- **Logged-in users**: Supabase PostgreSQL (RLS-protected)
- `src/lib/supabase/client.ts` — Browser singleton
- `src/lib/supabase/server.ts` — Server-side client
- `src/lib/supabase/middleware.ts` — SSR auth helper
- `src/lib/supabase/migrate-local.ts` — localStorage → Supabase migration
- `src/lib/supabase/user-data.ts` — Hybrid DAL (Supabase for logged-in, localStorage for guests)

### Gamification System

**Domain** (`src/lib/domain/gamification/rules.ts`): Pure logic — XP table, levels, RBAC (MEMBER/PRO/MASTER/LEGEND).
**Application** (`src/lib/application/gamification/index.ts`): Orchestration — daily quests, streaks, badges, XP events.

### Calculation Engines (pure TypeScript, no AI calls)

| File | Purpose |
|------|---------|
| `src/lib/calculations/debt-optimizer.ts` | DTI + Snowball/Avalanche simulation |
| `src/lib/calculations/fg-index.ts` | Fear & Greed Index for VN market |
| `src/lib/calculations/personal-cpi.ts` | Personal inflation vs official CPI |
| `src/lib/calculations/risk-scoring.ts` | Prospect theory → risk profile + allocation |
| `src/lib/calculations/rebalance.ts` | Portfolio rebalancing logic |
| `src/lib/calculations/ledger-summary.ts` | Ledger transaction aggregation |

### Dashboard Layout (`src/app/dashboard/`)

All dashboard pages share `dashboard/layout.tsx` which mounts: sidebar navigation, `GamificationBar`, and `VetVangFloat` mascot.

**Active pages**: backtest, cashflow, debt, gurus, housing, leaderboard, learn, market-overview, news, portfolio, risk-profile, spending-insights

### Components (`src/components/`)

| Folder | Contents |
|--------|----------|
| `auth/` | LoginForm, RegisterForm, OAuthButtons |
| `charts/` | TradingViewChart (lightweight-charts candlestick) |
| `dashboard/` | SmartWeightSlider |
| `debt/` | AddDebtModal, DTIDominoGauge, ExtraPaymentSlider, FinancialTriageModal, PayDebtModal, TriageDoctor |
| `gamification/` | Badges, Celebration, RequireTier, ShareCard, WeeklyReport, XPToast |
| `onboarding/` | QuickSetupWizard |
| `portfolio/` | CashflowDNA, GoldTracker |
| `ui/` | CyberBackground, CyberCard, CyberTypography |

### Market Overview Module (`src/lib/market-overview/`)

| File | Purpose |
|------|---------|
| `types.ts` | Market overview type definitions |
| `mappers.ts` | Data transformation mappers |
| `formatters.ts` | Display formatters |
| `useMarketOverview.ts` | React hook for market overview data |

### Key lib Files

| File | Purpose |
|------|---------|
| `src/lib/infrastructure/persistence/storage.ts` | Typed localStorage wrapper (server-safe) |
| `src/lib/types/budget.ts` | Shared BudgetPot and Expense types |
| `src/lib/supabase/useUserData.ts` | React hooks: useUserBudget, useUserDebts, useUserGamification |
| `src/lib/market-data/ohlcv-db.ts` | OHLCV database query layer |
| `src/lib/market-data/price-history.ts` | Price history utilities |
| `src/lib/market-alert.ts` | Push notification alerts for price movements |
| `src/lib/api-security.ts` | Rate limiting + client identification |
| `src/lib/llm-limiter.ts` | LLM-specific rate limiting |
| `src/lib/saved-strategies.ts` | Saved strategy management |
| `src/lib/stores/ledger-store.ts` | Ledger state store |
| `src/lib/constants/allocations.ts` | Default allocation constants |

---

## Code Style

- **Path alias**: `@/*` maps to `./src/*` (tsconfig.json)
- **Styling**: Tailwind CSS v4 (`src/app/globals.css`). CSS custom properties + `.glass-card`, `.text-gradient`, `.bg-gradient-primary` utility classes. No inline styles for these.
- **Animations**: Framer Motion for component animations. Lottie JSON parts for the mascot in `public/animations/`.
- **TypeScript**: Strict mode. Small, focused files (200–500 lines typical). Extract utilities rather than adding to large modules.
- **Vietnamese context**: All UI text, canned responses, and financial logic must use Vietnamese currency (VND), Vietnamese financial terminology, and VN-specific financial context (SJC gold, VN-Index, USD/VND).
- **DDD compliance**: New code MUST follow the 3-layer architecture. Domain logic in `domain/`, orchestration in `application/`, external integrations in `infrastructure/`.
- **Deprecation pattern**: When moving files, create barrel re-exports with `@deprecated` tags pointing to new location.

---
