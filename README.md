# Paper Trading & Portfolio Visualizer

A dark-themed, multi-asset paper trading dashboard built with React (Vite), Tailwind CSS, Recharts, and pure JavaScript. Start with **$25,000** in simulated cash, track live crypto and US stock prices, place Market and Limit orders, visualize portfolio allocation, and export your trade history to CSV.


#Live Demo: portfolio-tracker-and-market-visualizer-1d5g4agbz.vercel.app
## Features

- **Real-Time Market Feed (`Live` / `Simulated` toggle)**
  - **Crypto (`BTC`, `ETH`, `SOL`)**: Streams 24/7 from the free Binance Spot combined WebSocket (`btcusdt@miniTicker`, `ethusdt@miniTicker`, `solusdt@miniTicker`) — no API key required.
  - **US Stocks (`AAPL`, `NVDA`, `MSFT`)**: Fetches initial quotes via Finnhub REST and streams trades via Finnhub WebSocket when `VITE_FINNHUB_KEY` is set.
  - **Automatic Fallback**: If `VITE_FINNHUB_KEY` is missing, US markets are closed (no WS trades for 10s), or a socket disconnects, those symbols seamlessly fall back to a 3-second simulated random walk so the dashboard never freezes.
  - **Throttled Updates**: Buffers incoming WebSocket ticks in a ref and flushes every `1500ms` into React state and a rolling 20-point price history.
  - **Header Toggle**: Click the status badge (**Live** / **Connecting** / **Simulated**) next to **Reset Portfolio** to switch between live and simulated modes.
- **Market & Limit Order Execution**
  - Defaults to **Market** orders for instant execution.
  - Switch to **Limit** mode to queue `BUY` (`livePrice <= targetPrice`) or `SELL` (`livePrice >= targetPrice`) orders, auto-executed FIFO when `marketPrices` updates.
  - View and cancel active pending orders directly inside the Order Execution card.
- **Portfolio Analytics**
  - **Top KPI Cards**: Total Portfolio Value, Unrealized P&L (with percentage and secondary Realized P&L line), and Available Cash.
  - **Live Price Chart**: Recharts `AreaChart` tracking the last 20 ticks for the selected asset.
  - **Portfolio Allocation Donut**: Recharts `PieChart` showing how total value is split across cash and open positions with dollar values and percentage shares.
  - **Current Holdings**: Position table with average cost, live value, and unrealized P&L; click any row to select that asset.
- **Virtualized Transaction Ledger & CSV Export**
  - Uses `@tanstack/react-virtual` for smooth scrolling through trade history.
  - One-click **Export CSV** download (`trade-ledger-YYYY-MM-DD.csv`).
- **Browser Persistence**
  - All portfolio state persists in `localStorage` and can be cleared with **Reset Portfolio**.

## Tech Stack

- **UI**: React 19 (pure JavaScript — `.js` / `.jsx`)
- **Build Tool**: Vite 8
- **Styling**: Tailwind CSS 3 + `lucide-react`
- **Charts**: Recharts 3
- **Virtualization**: `@tanstack/react-virtual`
- **Linting**: Oxlint

## Project Structure

```text
├── .env.example                                   # Environment variable template
├── index.html
├── package.json
├── tailwind.config.js
├── vite.config.ts
└── src/
    ├── App.jsx                                    # Dashboard header, KPI row, and layout
    ├── main.jsx                                   # React StrictMode entrypoint
    ├── TransactionLedger.jsx                      # Virtualized trade history + CSV export
    ├── hooks/
    │   └── useMarketFeed.js                       # Binance/Finnhub WS + simulated fallback
    ├── context/
    │   ├── PortfolioContext.js                    # React Context object
    │   └── PortfolioContextProvider.jsx           # State, orders, P&L, localStorage, usePortfolio()
    └── Components/
        ├── AllocationChartCard.jsx                # Recharts donut allocation chart
        ├── HoldingsCard.jsx                       # Open positions table
        ├── OrderExecution.jsx                     # Market/Limit order form + pending queue
        ├── PriceChartCard.jsx                     # Recharts area price chart
        ├── AssetWatch/AssetWatch.jsx              # Searchable asset watchlist
        ├── Available Cash/AvailableCashCard.jsx   # Available cash KPI card
        ├── Portfolio_Value/PortfolioValueCard.jsx # Total portfolio value KPI card
        └── Unrealised PL/UnrealizedPnLCard.jsx    # Unrealized & Realized P&L KPI card
```

### `localStorage` Keys

| Key | Description |
| --- | --- |
| `pt_cash` | Available cash balance (defaults to `25000`) |
| `pt_holdings` | Array of open positions (`symbol`, `shares`, `avgCost`) |
| `pt_transactions` | Array of executed trades |
| `pt_limit_orders` | Array of pending limit orders |
| `pt_realized_pnl` | Cumulative realized P&L from closed/partial `SELL` orders |

## Local Development

### Prerequisites

- Node.js 20.19+ or 22.12+ (recommended for Vite 8)
- `npm`

### Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. (Optional) Enable live US stock quotes via Finnhub by copying `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
   On Windows PowerShell:
   ```powershell
   Copy-Item .env.example .env
   ```
   Then set your key in `.env`:
   ```env
   VITE_FINNHUB_KEY=your_actual_finnhub_api_key
   ```
   Get a free API key at [finnhub.io](https://finnhub.io/). If you skip this step, crypto still streams live from Binance and stocks run on the 3s simulated fallback.

3. Start the dev server:
   ```bash
   npm run dev
   ```

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Vite development server |
| `npm run build` | Build the production bundle into `dist/` |
| `npm run preview` | Preview the production `dist/` build locally |
| `npm run lint` | Run Oxlint checks |

## Security Note on `VITE_FINNHUB_KEY`

- `.env` is listed in `.gitignore`, so your local key is not committed to Git.
- Because this is a pure frontend Vite app, any variable prefixed with `VITE_` is **embedded into the compiled JavaScript bundle inside `dist/`** at build time and visible to anyone inspecting browser network requests or source code.
- Use a free-tier/non-privileged Finnhub key for public deployments. If you ever need to keep an API key strictly private, proxy Finnhub requests through a backend or serverless function instead.

## Deployment

This app builds to static files in `dist/` and can be hosted on any static hosting platform.

### Build Settings (All Platforms)

- **Install Command**: `npm install`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable** *(optional)*: `VITE_FINNHUB_KEY`

> Never commit `.env` to Git. Configure `VITE_FINNHUB_KEY` in your hosting provider's dashboard environment settings, and trigger a redeploy whenever you change it (since Vite reads env vars at build time).

---

### Option 1: Vercel

1. Push your repository to GitHub, GitLab, or Bitbucket (confirm `.env` is not tracked).
2. Go to [vercel.com](https://vercel.com/) → **Add New Project** → import your repository.
3. Verify the detected settings:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Open **Environment Variables**, add:
   - **Name**: `VITE_FINNHUB_KEY`
   - **Value**: your Finnhub API key *(optional)*
5. Click **Deploy**.

### Option 2: Netlify

1. Push your repository to GitHub, GitLab, or Bitbucket.
2. Go to [app.netlify.com](https://app.netlify.com/) → **Add new site** → **Import an existing project**.
3. Set:
   - **Build command**: `npm run build`
   - **Publish directory**: `dist`
4. Under **Site configuration → Environment variables**, add `VITE_FINNHUB_KEY` *(optional)*.
5. Click **Deploy site**.

### Option 3: Cloudflare Pages

1. Push your repository to GitHub or GitLab.
2. In Cloudflare Dashboard → **Workers & Pages** → **Create** → **Pages** → **Connect to Git**.
3. Configure:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Under **Environment variables (Production)**, add `VITE_FINNHUB_KEY` *(optional)*.
5. Click **Save and Deploy**.

### Option 4: GitHub Pages (Subpath Hosting)

If deploying to `https://<username>.github.io/<repo-name>/`:

1. Set `base` in `vite.config.ts`:
   ```js
   export default defineConfig({
     base: '/<repo-name>/',
     plugins: [react()],
   })
   ```
2. Add `VITE_FINNHUB_KEY` *(optional)* under **Settings → Secrets and variables → Actions** in your GitHub repository.
3. Create `.github/workflows/deploy.yml` to build `./dist` with `npm ci` and `npm run build` (passing `VITE_FINNHUB_KEY: ${{ secrets.VITE_FINNHUB_KEY }}`) and deploy it with `actions/upload-pages-artifact` + `actions/deploy-pages`.
4. Enable **Settings → Pages → Source: GitHub Actions**.

### Post-Deployment Checklist

- Confirm the header status badge switches to **Live** (green dot) on load.
- Verify crypto prices (`BTC`, `ETH`, `SOL`) tick from Binance WebSocket.
- Check stock prices (`AAPL`, `NVDA`, `MSFT`): during US market hours they stream from Finnhub; outside market hours Finnhub seeds the latest quote and the 3s fallback simulator keeps prices moving.
- Test placing a Market order, placing & canceling a Limit order, reloading the page (to confirm `localStorage` persistence), and exporting the CSV ledger.
- Keep `dist/` out of Git (already ignored in `.gitignore`).
