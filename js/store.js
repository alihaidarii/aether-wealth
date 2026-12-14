/* ==========================================================================
   AETHER // Store & Persistence Layer
   ========================================================================== */

(function () {
  const STORAGE_KEY = 'aether_wealth_os_v1';

  const CURRENCIES = {
    USD: { symbol: '$', locale: 'en-US', decimals: 0 },
    EUR: { symbol: '€', locale: 'de-DE', decimals: 0 },
    GBP: { symbol: '£', locale: 'en-GB', decimals: 0 },
    MYR: { symbol: 'RM ', locale: 'en-MY', decimals: 0 },
    SGD: { symbol: 'S$', locale: 'en-SG', decimals: 0 },
    JPY: { symbol: '¥', locale: 'ja-JP', decimals: 0 }
  };

  function isoDaysAgo(days) {
    const d = new Date();
    d.setDate(d.getDate() - days);
    return d.toISOString().slice(0, 10);
  }

  function isoMonthsAhead(months) {
    const d = new Date();
    d.setMonth(d.getMonth() + months);
    return d.toISOString().slice(0, 10);
  }

  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function createDemoState() {
    return {
      settings: {
        currency: 'USD',
        theme: 'dark',
        trajectoryRange: 12,
        debtStrategy: 'avalanche',
        extraDebtPayment: 300
      },
      accounts: [
        { id: 'acc_1', name: 'Quantum Checking', type: 'Cash', kind: 'asset', balance: 8450, color: '#22d3ee' },
        { id: 'acc_2', name: 'High-Yield Reserve (4.6% APY)', type: 'Cash', kind: 'asset', balance: 24500, color: '#38bdf8' },
        { id: 'acc_3', name: 'Global Index ETF Portfolio', type: 'Equities', kind: 'asset', balance: 78400, color: '#10b981' },
        { id: 'acc_4', name: 'Retirement 401(k) / IRA', type: 'Retirement', kind: 'asset', balance: 62800, color: '#8b5cf6' },
        { id: 'acc_5', name: 'Digital & Alternative Assets', type: 'Alternatives', kind: 'asset', balance: 11200, color: '#f59e0b' },
        { id: 'acc_6', name: 'EV Auto Financing', type: 'Auto Loan', kind: 'liability', balance: 14800, color: '#f43f5e' },
        { id: 'acc_7', name: 'Graduate Student Loan', type: 'Education', kind: 'liability', balance: 9600, color: '#fb7185' },
        { id: 'acc_8', name: 'Rewards Credit Card', type: 'Credit Card', kind: 'liability', balance: 2850, color: '#fda4af' }
      ],
      transactions: [
        { id: 'tx_1', date: isoDaysAgo(1), description: 'Primary Salary Deposit', category: 'Salary', type: 'income', bucket: 'income', amount: 4650, note: 'Bi-weekly net payroll' },
        { id: 'tx_2', date: isoDaysAgo(2), description: 'Vanguard S&P 500 Auto-Invest', category: 'Index ETFs', type: 'investment', bucket: 'savings', amount: 1200, note: 'Recurring ETF allocation' },
        { id: 'tx_3', date: isoDaysAgo(3), description: 'Metropolitan Residence Lease', category: 'Housing', type: 'expense', bucket: 'needs', amount: 1950, note: 'Monthly apartment rent' },
        { id: 'tx_4', date: isoDaysAgo(4), description: 'Whole Foods Market', category: 'Groceries', type: 'expense', bucket: 'needs', amount: 245, note: 'Weekly household groceries' },
        { id: 'tx_5', date: isoDaysAgo(6), description: 'Kyoto Ramen & Lounge', category: 'Dining', type: 'expense', bucket: 'wants', amount: 88, note: 'Dinner with friends' },
        { id: 'tx_6', date: isoDaysAgo(8), description: 'Product Consulting Retainer', category: 'Side Income', type: 'income', bucket: 'income', amount: 1150, note: 'Advisory sprint invoice' },
        { id: 'tx_7', date: isoDaysAgo(10), description: 'High-Yield Reserve Transfer', category: 'Emergency Fund', type: 'investment', bucket: 'savings', amount: 650, note: 'Cash buffer top-up' },
        { id: 'tx_8', date: isoDaysAgo(12), description: 'Clean Grid Electricity & Fiber', category: 'Utilities', type: 'expense', bucket: 'needs', amount: 195, note: 'Power + 2Gbps fiber' },
        { id: 'tx_9', date: isoDaysAgo(14), description: 'EV Supercharging & Transit', category: 'Transport', type: 'expense', bucket: 'needs', amount: 140, note: 'Monthly mobility' },
        { id: 'tx_10', date: isoDaysAgo(15), description: 'Primary Salary Deposit', category: 'Salary', type: 'income', bucket: 'income', amount: 4650, note: 'Bi-weekly net payroll' },
        { id: 'tx_11', date: isoDaysAgo(17), description: 'Trader Joe’s Market', category: 'Groceries', type: 'expense', bucket: 'needs', amount: 218, note: 'Pantry & produce' },
        { id: 'tx_12', date: isoDaysAgo(19), description: 'Equinox / Athletics Club', category: 'Health', type: 'expense', bucket: 'wants', amount: 145, note: 'Monthly fitness membership' },
        { id: 'tx_13', date: isoDaysAgo(21), description: 'Tech Accessories & Books', category: 'Lifestyle', type: 'expense', bucket: 'wants', amount: 210, note: 'Desk upgrade & reading' },
        { id: 'tx_14', date: isoDaysAgo(23), description: 'Retirement 401(k) Contribution', category: 'Retirement', type: 'investment', bucket: 'savings', amount: 900, note: 'Tax-advantaged wealth build' },
        { id: 'tx_15', date: isoDaysAgo(25), description: 'Espresso Bar & Bistro', category: 'Dining', type: 'expense', bucket: 'wants', amount: 112, note: 'Coffee & lunches' }
      ],
      categoryBudgets: {
        Housing: 2050,
        Groceries: 600,
        Dining: 300,
        Transport: 250,
        Utilities: 240,
        Lifestyle: 350,
        Health: 200
      },
      recurring: [
        { id: 'rec_1', name: 'Metropolitan Residence Lease', category: 'Housing', amount: 1950, dayOfMonth: 1 },
        { id: 'rec_2', name: 'Health & Dental Coverage', category: 'Health', amount: 220, dayOfMonth: 5 },
        { id: 'rec_3', name: 'Fiber 2Gbps & Cloud Suite', category: 'Utilities', amount: 118, dayOfMonth: 11 },
        { id: 'rec_4', name: 'Athletics Club Membership', category: 'Health', amount: 145, dayOfMonth: 15 },
        { id: 'rec_5', name: 'AI Tools & Productivity Stack', category: 'Lifestyle', amount: 48, dayOfMonth: 20 },
        { id: 'rec_6', name: 'Streaming & Audio Bundle', category: 'Lifestyle', amount: 34, dayOfMonth: 24 }
      ],
      goals: [
        { id: 'goal_1', name: '12-Month Fortress Reserve', current: 24500, target: 36000, deadline: isoMonthsAhead(14), color: '#22d3ee' },
        { id: 'goal_2', name: 'Modern Home Down Payment', current: 42000, target: 90000, deadline: isoMonthsAhead(36), color: '#10b981' },
        { id: 'goal_3', name: 'Tokyo & Kyoto Sabbatical', current: 5400, target: 8500, deadline: isoMonthsAhead(9), color: '#8b5cf6' }
      ],
      debts: [
        { id: 'debt_1', name: 'Rewards Credit Card', balance: 2850, apr: 21.9, minPayment: 95 },
        { id: 'debt_2', name: 'EV Auto Financing', balance: 14800, apr: 5.9, minPayment: 345 },
        { id: 'debt_3', name: 'Graduate Student Loan', balance: 9600, apr: 4.5, minPayment: 160 }
      ],
      forecast: {
        startCapital: 152400,
        monthlyContrib: 2750,
        returnRate: 7.5,
        inflationRate: 2.5,
        years: 20,
        fireTarget: 1250000,
        adjustInflation: true
      }
    };
  }

  function createEmptyState() {
    return {
      settings: {
        currency: 'USD',
        theme: 'dark',
        trajectoryRange: 12,
        debtStrategy: 'avalanche',
        extraDebtPayment: 0
      },
      accounts: [],
      transactions: [],
      categoryBudgets: {
        Housing: 1500,
        Groceries: 500,
        Dining: 250,
        Transport: 200,
        Utilities: 200
      },
      recurring: [],
      goals: [],
      debts: [],
      forecast: {
        startCapital: 10000,
        monthlyContrib: 1000,
        returnRate: 7.5,
        inflationRate: 2.5,
        years: 20,
        fireTarget: 1000000,
        adjustInflation: true
      }
    };
  }

  let state = loadState();

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createDemoState();
      const parsed = JSON.parse(raw);
      const base = createDemoState();
      return {
        ...base,
        ...parsed,
        settings: { ...base.settings, ...(parsed.settings || {}) },
        forecast: { ...base.forecast, ...(parsed.forecast || {}) }
      };
    } catch (err) {
      console.warn('AetherStore load failed, using demo state:', err);
      return createDemoState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      console.warn('AetherStore save failed:', err);
    }
  }

  function getCurrencyConfig() {
    return CURRENCIES[state.settings.currency] || CURRENCIES.USD;
  }

  function formatMoney(value, showSign) {
    const cfg = getCurrencyConfig();
    const num = Number(value) || 0;
    const abs = Math.abs(num);
    const formatted = abs.toLocaleString(cfg.locale, {
      minimumFractionDigits: cfg.decimals,
      maximumFractionDigits: cfg.decimals
    });
    if (num < 0) return `-${cfg.symbol}${formatted}`;
    if (showSign && num > 0) return `+${cfg.symbol}${formatted}`;
    return `${cfg.symbol}${formatted}`;
  }

  function formatCompact(value) {
    const cfg = getCurrencyConfig();
    const num = Number(value) || 0;
    const sign = num < 0 ? '-' : '';
    const abs = Math.abs(num);
    if (abs >= 1_000_000) return `${sign}${cfg.symbol}${(abs / 1_000_000).toFixed(2)}M`;
    if (abs >= 1_000) return `${sign}${cfg.symbol}${(abs / 1_000).toFixed(abs >= 100_000 ? 0 : 1)}K`;
    return `${sign}${cfg.symbol}${Math.round(abs)}`;
  }

  function formatPct(value, digits = 1) {
    const num = Number(value) || 0;
    return `${num.toFixed(digits)}%`;
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJSON() {
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(`aether-wealth-backup-${stamp}.json`, JSON.stringify(state, null, 2), 'application/json');
  }

  function exportCSV() {
    const headers = ['Date', 'Description', 'Category', 'Type', 'Bucket', 'Amount', 'Note'];
    const rows = state.transactions.map((t) => [
      t.date,
      `"${String(t.description || '').replace(/"/g, '""')}"`,
      `"${String(t.category || '').replace(/"/g, '""')}"`,
      t.type,
      t.bucket || '',
      t.type === 'expense' ? -Math.abs(t.amount) : Math.abs(t.amount),
      `"${String(t.note || '').replace(/"/g, '""')}"`
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(`aether-ledger-${stamp}.csv`, csv, 'text/csv;charset=utf-8;');
  }

  function importJSON(rawText) {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.transactions)) {
      throw new Error('Invalid Aether backup format.');
    }
    const base = createEmptyState();
    state = {
      ...base,
      ...parsed,
      settings: { ...base.settings, ...(parsed.settings || {}) },
      forecast: { ...base.forecast, ...(parsed.forecast || {}) }
    };
    saveState();
    return state;
  }

  window.AetherStore = {
    getState: () => state,
    setState: (next) => {
      state = next;
      saveState();
    },
    save: saveState,
    resetDemo: () => {
      state = createDemoState();
      saveState();
      return state;
    },
    clearAll: () => {
      state = createEmptyState();
      saveState();
      return state;
    },
    uid,
    formatMoney,
    formatCompact,
    formatPct,
    exportJSON,
    exportCSV,
    importJSON
  };
})();
