# VietFi Advisor — Cố Vấn Tài Chính AI Cho Người Việt

<!-- ALL BADGES -->
<div align="center">

[![Next.js](https://img.shields.io/badge/Next.js-16.2-black?logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-blue?logo=react)](https://react.dev/)
[![Gemini](https://img.shields.io/badge/Gemini-LLM_Infra-4285F4?logo=google)](https://ai.google.dev/)
[![Tailwind v4](https://img.shields.io/badge/Tailwind-v4-06B6D4?logo=tailwindcss)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Auth_%26_DB-3ECF8E?logo=supabase)](https://supabase.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/Vitest-Unit_Tests-6AB04C?logo=vitest)](https://vitest.dev/)
[![Playwright](https://img.shields.io/badge/Playwright-E2E-45ba4c?logo=playwright)](https://playwright.dev/)

**AI tài chính · Gamification · Thị trường thời gian thực · Backtest Engine · Tiếng Việt**

[🚀 Live Demo](https://vietfi-advisor.vercel.app) · [🐛 Báo lỗi](https://github.com/hungpixi/vietfi-advisor/issues) · [📂 CLAUDE.md](./CLAUDE.md)

</div>

---

## 🎯 Tổng Quan

VietFi Advisor là ứng dụng tài chính cá nhân AI dành cho người Việt, nổi bật với **Vẹt Vàng (Golden Parrot)** — mascot AI sarcastic theo phong cách Duolingo. Kết hợp sức mạnh của **Mint**, **ChatGPT** và Trading Dashboard vào một hệ sinh thái All-In-One.

### Vấn Đề Giải Quyết

1. **Thiếu tính bản địa:** Ứng dụng quốc tế không nắm được Local Context VN (Vàng SJC, VN-Index, ETF VN, USD/VND, lãi suất ngân hàng).
2. **Lỗ hổng quản trị nợ:** Thẻ tín dụng, SPayLater, Margin dễ gây vỡ nợ dây chuyền mà App Finance truyền thống không tính toán.

### Tính Năng Cốt Lõi

- **Centralized Debt Hub:** DTI calculation, Snowball/Avalanche debt payoff simulation
- **AI Chat (Vẹt Vàng):** 3-tier pipeline (Regex → Scripted → Gemini streaming), 3 persona modes (Mỏ Hỗn / Chữa Lành / Chuyên Gia)
- **Guru System:** 5 investor personas (Livermore, Minervini, Darvas, Buffett, Simons) với backtest strategy riêng
- **Backtest Pro Engine:** T+2.5 settlement, ATC/ATO slippage, panic selling, 7 strategies
- **Strategy Engine:** Pullback Uptrend, Volatility Contraction, RS Ranking across universe
- **Market Data:** VN-Index, Gold SJC, USD/VND real-time + OHLCV historical data
- **Gamification:** XP engine, 5 levels, daily quests, streaks, 8 badges
- **Portfolio Allocation:** Risk scoring, rebalancing, projection

---

## ⚙️ Kiến Trúc (DDD Architecture)

Dự án tuân thủ **Domain-Driven Design** với 3 lớp rõ ràng:

### AI Chat Pipeline (3-tier fallback)

1. **Regex expense parser** (`src/lib/expense-parser.ts`) — parse `"phở 30k"` → `{item, amount, category}`, 0 API calls
2. **Scripted responses** (`src/lib/scripted-responses.ts`) — 500+ canned responses, 25 intents, có `ttsText` cho TTS
3. **LLM streaming** (`src/lib/infrastructure/llm/client.ts`) — Multi-provider (Gemini/OpenAI/Zen), Edge Runtime, 3-attempt retry

### LLM Infrastructure (`src/lib/infrastructure/llm/`)

Unified client hỗ trợ **Gemini**, **OpenAI**, và **Zen** (OpenCode). Tự động fallback qua provider. Batch processing (`batch.ts`) cho Morning Briefs & News summaries (50% cost savings).

### Backtest Engine (`src/lib/market-data/backtest-engine.ts`)

- **7 strategies:** buy-and-hold, sma-cross, breakout-52w, ma30w-stage2, tactical-allocation, wq-mean-reversion, wq-vol-breakout
- **T+2.5 settlement:** Locked days enforcement, không cho bán trước khi cổ về tài khoản
- **Realistic slippage:** ATC/ATO models, panic selling penalty
- **Metrics:** CAGR, Sharpe, Max Drawdown, Win Rate, Total Fees

### Strategy Engine (`src/lib/application/strategy-engine/`)

- `strategy-manager.ts` — Core engine, register & run strategies
- `ranking-module.ts` — Relative Strength ranking across ticker universe
- `strategies/pullback-uptrend.ts` — MA50>MA200 + pullback to MA20 + volume confirmation
- `strategies/volatility-contraction.ts` — VCP pattern (Minervini style)

### Guru System (`src/lib/gur-personas.ts`)

5 investor personas with distinct philosophies, backtest configs (`guru-strategies.ts`), and chat prompts:

| Guru | Style | Strategy |
|------|-------|----------|
| Jesse Livermore | Breakout trading | breakout-52w |
| Mark Minervini | SEPA & VCP | volatility-contraction / ma30w-stage2 |
| Nicolas Darvas | Box theory | breakout-52w |
| Warren Buffett | Value investing | sma-cross (value filter) |
| Jim Simons | Quant/statistical | wq-mean-reversion |

### Domain Layer (`src/lib/domain/`)

Pure logic, no I/O:
- `gamification/rules.ts` — XP table, levels, RBAC roles (MEMBER/PRO/MASTER/LEGEND)
- `market/types.ts` — Market snapshot types
- `personal-finance/types.ts` — Finance domain types
- `backtest/types.ts` — Backtest domain types

---

## 📦 Tech Stack

| Layer | Tech |
|-------|------|
| **Framework** | Next.js 16.2, React 19.2 |
| **Styling** | Tailwind CSS v4 + Framer Motion |
| **Charts** | lightweight-charts (candlestick), recharts (bar/line) |
| **AI** | Vercel AI SDK, @ai-sdk/google, @ai-sdk/openai, edge-tts-universal |
| **Auth** | Supabase Auth (SSR) |
| **Database** | Supabase PostgreSQL (RLS-protected) |
| **State** | localStorage (guest) / Supabase (logged-in), TanStack Query |
| **Testing** | Vitest (unit) + Playwright (E2E) |

---

## 🗄️ Cấu Trúc Mã Nguồn

```text
vietfi-advisor/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── backtest/              # Backtest Pro API
│   │   │   ├── cron/
│   │   │   │   ├── macro-update/      # Macro data cron
│   │   │   │   ├── market-alert/      # Push alerts cron
│   │   │   │   ├── market-data/       # Market data refresh cron
│   │   │   │   ├── morning-brief/     # Morning brief generation cron
│   │   │   │   └── sync-market/       # OHLCV EOD sync cron
│   │   │   ├── market-data/           # Live market snapshot
│   │   │   ├── morning-brief/         # AI Morning Brief
│   │   │   ├── news/                  # CafeF news + sentiment
│   │   │   ├── portfolio/             # Portfolio backtest & projection
│   │   │   ├── stock-screener/        # VN stock screening
│   │   │   ├── strategy-engine/       # Strategy signal generation
│   │   │   └── tts/                   # Text-to-Speech (vi-VN)
│   │   ├── dashboard/
│   │   │   ├── backtest/              # Backtest Pro UI
│   │   │   ├── cashflow/              # Budget + Ledger (consolidated)
│   │   │   ├── debt/                  # Debt Hub (DTI, payoff plans)
│   │   │   ├── gurus/                 # Investor Guru system
│   │   │   ├── housing/               # Housing affordability
│   │   │   ├── leaderboard/           # XP leaderboard
│   │   │   ├── learn/                 # Gamification onboarding
│   │   │   ├── market-overview/       # Market data + sentiment (consolidated)
│   │   │   ├── news/                  # News feed
│   │   │   ├── portfolio/             # Portfolio allocation
│   │   │   ├── risk-profile/          # Risk scoring
│   │   │   ├── spending-insights/     # Personal CPI + analysis (consolidated)
│   │   │   ├── components/            # Shared dashboard components
│   │   │   └── layout.tsx             # Sidebar + GamificationBar + VetVangFloat
│   │   ├── auth/                      # Auth callback
│   │   ├── login/                     # Login page
│   │   └── test/                      # Lottie test page
│   ├── components/
│   │   ├── auth/                      # LoginForm, RegisterForm, OAuthButtons
│   │   ├── charts/                    # TradingViewChart (lightweight-charts)
│   │   ├── dashboard/                 # SmartWeightSlider
│   │   ├── debt/                      # AddDebtModal, DTIDominoGauge, etc.
│   │   ├── gamification/              # Badges, Celebration, ShareCard, etc.
│   │   ├── onboarding/                # QuickSetupWizard
│   │   ├── portfolio/                 # CashflowDNA, GoldTracker
│   │   └── ui/                        # CyberBackground, CyberCard, CyberTypography
│   ├── lib/
│   │   ├── domain/                    # Pure domain logic (no I/O)
│   │   │   ├── backtest/types.ts
│   │   │   ├── gamification/rules.ts  # XP, levels, RBAC
│   │   │   ├── market/types.ts
│   │   │   └── personal-finance/types.ts
│   │   ├── application/               # Use cases / orchestration
│   │   │   ├── gamification/          # Gamification use-case
│   │   │   ├── market-alert/          # Push notification logic
│   │   │   ├── market-data/           # DataService, Indicators, MarketRegime
│   │   │   ├── morning-brief/         # Morning brief generation
│   │   │   └── strategy-engine/       # StrategyManager, Ranking, strategies/
│   │   ├── infrastructure/            # External integrations
│   │   │   ├── llm/                   # Unified LLM client (Gemini/OpenAI/Zen)
│   │   │   ├── market-api/            # Market data API adapters
│   │   │   └── persistence/           # localStorage adapter
│   │   ├── stores/                    # State stores (ledger-store.ts)
│   │   ├── security/                  # Origin validation
│   │   ├── calculations/              # Pure math engines
│   │   │   ├── debt-optimizer.ts      # DTI + Snowball/Avalanche
│   │   │   ├── fg-index.ts            # Fear & Greed Index
│   │   │   ├── personal-cpi.ts        # Personal inflation
│   │   │   ├── rebalance.ts           # Portfolio rebalancing
│   │   │   ├── risk-scoring.ts        # Risk profile
│   │   │   └── ledger-summary.ts      # Ledger aggregation
│   │   ├── market-data/               # Market data processing
│   │   │   ├── backtest-engine.ts     # T+2.5 backtest engine
│   │   │   ├── crawler.ts             # Data crawling
│   │   │   ├── guru-strategies.ts     # Guru → strategy mapping
│   │   │   ├── ohlcv-db.ts            # OHLCV database queries
│   │   │   ├── price-history.ts       # Price history
│   │   │   ├── stock-screener.ts      # Stock screening
│   │   │   └── parser.ts              # Data parsing
│   │   ├── market-overview/           # Market overview module
│   │   ├── news/                      # CafeF RSS crawler
│   │   ├── supabase/                  # Supabase client/server/middleware
│   │   ├── types/                     # Shared types (BudgetPot, Expense)
│   │   └── [legacy barrels]           # gemini.ts, storage.ts, rbac.ts (deprecated)
│   └── utils/                         # Supabase middleware utilities
├── supabase/migrations/               # Database migrations
├── scripts/                           # EOD sync, TTS generation, backtest scripts
├── public/                            # Static assets, animations
├── package.json
├── vitest.config.ts
└── playwright.config.ts
```

---

## 🗄️ Database Schema

Supabase PostgreSQL với RLS policies:

| Table | Purpose |
|-------|---------|
| `sectors` | Sector classification for tickers |
| `tickers` | Symbol registry (VN30, HNX, UPCOM) |
| `daily_ohlcv` | Historical OHLCV data (indexed by symbol+date) |
| `market_regime` | Daily VN-Index regime (Bull/Bear/Neutral) |

Migrations: `supabase/migrations/`
- `20260416000000_security_rls_policies.sql`
- `20260417000000_app_settings.sql`
- `20260418112300_market_data_schema.sql`

---

## 🚀 API Routes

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

---

## 🛡️ Testing

```bash
npm test              # Vitest unit tests (watch)
npm run test:run      # Vitest single run
npm run test:e2e      # Playwright E2E
npm run test:e2e:ui   # Playwright with UI
npm run test:e2e:headed # Playwright headed mode
npm run test:e2e:debug  # Playwright debug mode
```

**Test coverage:**
- `src/lib/market-data/backtest-engine.test.ts` — Backtest engine validation
- `src/lib/morning-brief.test.ts` — Morning brief generation
- `src/lib/market-data/crawler.test.ts` — Market data crawling
- `src/lib/market-data/parser.test.ts` — Data parsing
- `src/lib/news/crawler.test.ts` — News crawling
- `src/lib/calculations/rebalance.test.ts` — Portfolio rebalancing
- `src/lib/domain/gamification/rules.test.ts` — Gamification rules
- `src/lib/market-overview/*.test.tsx` — Market overview hooks & mappers
- `src/app/api/**/route.test.ts` — API route tests

---

## 🚀 Deploy

```bash
npm run build   # Production build
npm run lint    # ESLint
npm run dev     # Dev server → http://localhost:3000
```

Deployed on **Vercel**. Pre-deploy checklist: `tsc --noEmit` + `eslint` + `npm test` + `npm run test:e2e`.

---

## 👥 Team

- **Hưng (hungpixi):** System Architecture, Business Logic, Backtest Engine, Data Crawler, Strategy Engine, DB Migrations
- **Hoàng:** UX/UI, Security, Data Crawling (News/Gold), Mascot & Animations

---

<div align="center">
<b>VietFi Advisor</b> — <i>Vì mục tiêu nâng tầm sức khỏe tài chính người Việt 🇻🇳</i>
</div>
