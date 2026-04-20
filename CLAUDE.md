# CLAUDE.md — VietFi Advisor

> **Claude Code context file.** Keep this updated as the codebase evolves.

## Quick Reference

```bash
npm run dev          # Dev server → http://localhost:3000
npm run build        # Production build
npm run lint         # ESLint
npm test             # Vitest (watch)
npm run test:run     # Vitest (single run)
npm run test:e2e     # Playwright E2E
npm run test:e2e:ui  # Playwright with UI
```

## Project Identity

VietFi Advisor — AI-powered personal finance app for Vietnamese users. Vẹt Vàng (Golden Parrot) as sarcastic mascot. Next.js 16 + React 19, deployed on Vercel.

**Competition:** WDA2026 (Problem 1: Centralized Debt Hub, Problem 2: AI Financial Advisor).

## Architecture Overview

### DDD Layers (`src/lib/`)

```
domain/              # Pure logic, NO I/O, NO framework imports
├── gamification/rules.ts   # XP, levels, RBAC (MEMBER/PRO/MASTER/LEGEND)
├── market/types.ts         # Market snapshot types
├── personal-finance/types.ts
└── backtest/types.ts

application/         # Use cases / orchestration
├── gamification/           # Orchestrate domain + persistence
├── market-data/            # DataService, Indicators, MarketRegime
├── market-alert/           # Push notification logic
├── morning-brief/          # Morning brief generation
└── strategy-engine/        # StrategyManager, Ranking, strategies/

infrastructure/      # External integrations
├── llm/                    # Unified LLM client (Gemini/OpenAI/Zen)
├── market-api/             # Market data API adapters
└── persistence/            # localStorage adapter
```

**Import rules:**
- `domain/` → NEVER imports from `application/` or `infrastructure/`
- `application/` → imports from `domain/` and `infrastructure/`
- `infrastructure/` → imports from `domain/` only

### AI Pipeline (3-tier)

1. **Regex** (`expense-parser.ts`) — 0 API calls
2. **Scripted** (`scripted-responses.ts`) — 500+ canned responses
3. **LLM** (`infrastructure/llm/client.ts`) — Gemini/OpenAI/Zen with fallback

### LLM Providers

```
AI_PROVIDER=gemini | openai | zen (default: gemini)
GEMINI_API_KEY=     # Primary
OPENAI_API_KEY=     # Fallback
ZEN_API_KEY=        # OpenCode Zen (optional)
```

`infrastructure/llm/client.ts` — `callGemini`, `callGeminiJSON`, `streamLLM`, `getLlmModel`
`infrastructure/llm/batch.ts` — Bulk processing (50% cheaper) for Morning Briefs & News

### Backtest Engine (`market-data/backtest-engine.ts`)

- **7 strategies:** buy-and-hold, sma-cross, breakout-52w, ma30w-stage2, tactical-allocation, wq-mean-reversion, wq-vol-breakout
- **T+2.5 settlement:** SELL blocked until `bars_passed >= 2`
- **Slippage:** ATC/ATO models, panic selling penalty
- **Signal at bar(i), fill at bar(i+1) Open** (look-ahead fix)

### Strategy Engine (`application/strategy-engine/`)

- `strategy-manager.ts` — Interface + manager
- `ranking-module.ts` — RS ranking (IBD-style)
- `strategies/pullback-uptrend.ts` — MA50>MA200 + pullback MA20 + volume
- `strategies/volatility-contraction.ts` — VCP (Minervini)

### Guru System

`guru-personas.ts` + `market-data/guru-strategies.ts`:
- Livermore → breakout-52w
- Minervini → volatility-contraction / ma30w-stage2
- Darvas → breakout-52w
- Buffett → sma-cross
- Simons → wq-mean-reversion

### Data Persistence

- **Guest:** localStorage via `infrastructure/persistence/storage.ts`
- **Logged-in:** Supabase PostgreSQL (RLS)
- **Hybrid DAL:** `supabase/user-data.ts`
- **Migration:** `supabase/migrate-local.ts`

### Dashboard Pages (Active)

backtest, cashflow, debt, gurus, housing, leaderboard, learn, market-overview, news, portfolio, risk-profile, spending-insights

**Consolidated routes** (via `src/proxy.ts`):
- `/dashboard/budget` → `/dashboard/cashflow?tab=budget`
- `/dashboard/ledger` → `/dashboard/cashflow?tab=ledger`
- `/dashboard/personal-cpi` → `/dashboard/spending-insights?tab=inflation`
- `/dashboard/sentiment` → `/dashboard/market-overview?tab=tam-ly`
- `/dashboard/market` → `/dashboard/market-overview?tab=tai-san`
- `/dashboard/macro` → `/dashboard/market-overview?tab=vi-mo`

### Components (`src/components/`)

```
auth/                # LoginForm, RegisterForm, OAuthButtons
charts/              # TradingViewChart (lightweight-charts)
dashboard/           # SmartWeightSlider
debt/                # AddDebtModal, DTIDominoGauge, ExtraPaymentSlider, etc.
gamification/        # Badges, Celebration, RequireTier, ShareCard, XPToast
onboarding/          # QuickSetupWizard
portfolio/           # CashflowDNA, GoldTracker
ui/                  # CyberBackground, CyberCard, CyberTypography
```

### Key Calculation Engines

| File | Purpose |
|------|---------|
| `calculations/debt-optimizer.ts` | DTI + Snowball/Avalanche |
| `calculations/fg-index.ts` | Fear & Greed Index |
| `calculations/personal-cpi.ts` | Personal inflation |
| `calculations/rebalance.ts` | Portfolio rebalancing |
| `calculations/risk-scoring.ts` | Risk profile + allocation |
| `calculations/ledger-summary.ts` | Ledger aggregation |

### API Routes

| Route | Description |
|-------|-------------|
| `POST /api/tts` | Edge TTS (vi-VN-HoaiMyNeural) |
| `GET /api/market-data` | Live market snapshot |
| `POST /api/morning-brief` | AI Morning Brief (24h cache) |
| `GET /api/news` | CafeF news + sentiment |
| `GET /api/stock-screener` | VN stock screening (30min cache) |
| `POST /api/backtest` | Backtest Pro engine |
| `POST /api/strategy-engine` | Strategy signal generation |
| `GET /api/portfolio/backtest` | Portfolio backtest |
| `GET /api/portfolio/projection` | Portfolio projection |
| `POST /api/cron/*` | 5 cron endpoints (CRON_SECRET) |

### Cron Jobs

sync-market (OHLCV EOD), market-data, morning-brief, macro-update, market-alert — all require `CRON_SECRET` Bearer auth.

### Gamification

Domain rules in `domain/gamification/rules.ts` (pure, no I/O).
Application layer in `application/gamification/index.ts` (orchestration).
8 action types, 5 levels, daily quests, streaks, badges.

## Code Style

- **Path alias:** `@/*` → `./src/*`
- **Styling:** Tailwind v4, `.glass-card`, `.text-gradient`, `.bg-gradient-primary` classes
- **Animations:** Framer Motion + Lottie
- **TypeScript:** Strict mode, small files (200-500 lines)
- **Vietnamese:** All text/VND/context must be VN-specific
- **DDD compliance:** New code MUST follow 3-layer architecture
- **Deprecation:** Barrel re-exports with `@deprecated` when moving files

## Environment

```
GEMINI_API_KEY=        # Primary LLM
OPENAI_API_KEY=        # Fallback LLM
ZEN_API_KEY=           # OpenCode Zen (optional)
AI_PROVIDER=           # gemini|openai|zen (default: gemini)
GEMINI_BASE_URL=       # Proxy URL (optional)
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
CRON_SECRET=           # Cron endpoint auth
```

## WDA2026 Delegation

- **Hoàng:** Data Crawling, Security, UI refinements
- **Hưng (AI):** Feature Development, Business Logic, Prompts, WDA2026 compliance validation
