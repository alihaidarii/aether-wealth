# AETHER // Wealth OS — Futuristic Personal Financial Planner

A sleek, futuristic, and practical personal financial planner built with zero build steps and zero external runtime dependencies. Everything runs privately in your browser with automatic `localStorage` persistence.

## Project Structure

```text
aether-wealth/
├── index.html          # Multi-module SPA shell & semantic layout
├── styles/
│   └── main.css        # Obsidian glassmorphic dark + frosted light themes
├── js/
│   ├── store.js        # Local persistence, demo dataset, currency formatter, JSON/CSV export
│   ├── engine.js       # 50/30/20 analytics, health score, FIRE forecast & debt optimizer math
│   ├── charts.js       # High-DPI interactive Canvas charts with hover tooltips
│   └── app.js          # Interactive UI controller, modals & keyboard shortcuts
└── README.md
```

## Key Features

- **Command Center**: Live KPI telemetry (Net Worth, Monthly Cash Flow, Savings Velocity, Emergency Runway), interactive Net Worth Trajectory (`6M` / `1Y` / `5Y` / `10Y`), glowing Asset Allocation Donut, and real-time Smart Financial Diagnostics.
- **Cash Flow & Budget**: Automated **50/30/20** allocation analyzer, customizable monthly category envelopes with over-budget alerts, recurring bills tracker, and a searchable/filterable transaction ledger (`N` shortcut to log quickly).
- **Wealth Forecast Simulator**: Interactive compounding & **FIRE (Financial Independence)** calculator with inflation adjustment toggle (Nominal vs. Real purchasing power), scenario presets, and one-click sync from your actual portfolio.
- **Goals & Debt Strategy Lab**: Circular progress telemetry for financial goals with monthly funding velocity, plus an **Avalanche vs. Snowball** debt payoff simulator showing exact interest and time saved.
- **Accounts & Net Worth**: Manage Assets and Liabilities in one unified balance sheet.
- **Practical Utilities**: Multi-currency display (`USD`, `EUR`, `GBP`, `MYR`, `SGD`, `JPY`), Dark/Light theme switcher, JSON backup import/export, CSV ledger export, and one-click reset or start-fresh mode.

## How to Run

Simply double-click `index.html` to open it directly in any modern browser — no build tools or server required.
