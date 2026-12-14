/* ==========================================================================
   AETHER // Application Controller & Interactive UI Layer
   ========================================================================== */

(function () {
  const Store = window.AetherStore;
  const Engine = window.AetherEngine;
  const Charts = window.AetherCharts;

  let activeView = 'dashboard';

  const VIEW_META = {
    dashboard: {
      title: 'Command Center',
      subtitle: 'Real-time wealth telemetry, cash flow velocity & predictive insights'
    },
    cashflow: {
      title: 'Cash Flow & Budget',
      subtitle: '50/30/20 architecture, category envelopes, recurring bills & full ledger'
    },
    forecast: {
      title: 'Wealth Forecast',
      subtitle: 'Interactive compounding simulator, inflation adjustment & FIRE horizon'
    },
    goals: {
      title: 'Goals & Debt Lab',
      subtitle: 'Mission progress telemetry & Avalanche vs. Snowball debt optimization'
    },
    portfolio: {
      title: 'Accounts & Net Worth',
      subtitle: 'Manage assets, investment accounts & liabilities in one unified balance sheet'
    }
  };

  function $(id) {
    return document.getElementById(id);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function showToast(message) {
    const stack = $('toastStack');
    if (!stack) return;
    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.innerHTML = `<span class="status-dot"></span><span>${escapeHtml(message)}</span>`;
    stack.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(6px)';
      toast.style.transition = 'all 0.25s ease';
      setTimeout(() => toast.remove(), 260);
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     Modal System
     ------------------------------------------------------------------------ */
  function openModal({ eyebrow, title, html, onMount }) {
    $('modalEyebrow').textContent = eyebrow || 'AETHER ENTRY';
    $('modalTitle').textContent = title || 'Dialog';
    $('modalBody').innerHTML = html;
    $('modalOverlay').hidden = false;
    if (typeof onMount === 'function') onMount($('modalBody'));
  }

  function closeModal() {
    $('modalOverlay').hidden = true;
    $('modalBody').innerHTML = '';
  }

  /* ------------------------------------------------------------------------
     View Navigation & Theme
     ------------------------------------------------------------------------ */
  function switchView(viewId) {
    if (!VIEW_META[viewId]) return;
    activeView = viewId;

    document.querySelectorAll('.nav-item').forEach((btn) => {
      const isActive = btn.dataset.view === viewId;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', String(isActive));
    });

    document.querySelectorAll('.view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${viewId}`);
    });

    $('pageTitle').textContent = VIEW_META[viewId].title;
    $('pageSubtitle').textContent = VIEW_META[viewId].subtitle;

    closeSidebar();
    renderAll();
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const isLight = theme === 'light';
    $('themeIconSun').hidden = isLight;
    $('themeIconMoon').hidden = !isLight;
  }

  function openSidebar() {
    $('sidebar').classList.add('open');
    $('sidebarBackdrop').classList.add('open');
  }

  function closeSidebar() {
    $('sidebar').classList.remove('open');
    $('sidebarBackdrop').classList.remove('open');
  }

  /* ------------------------------------------------------------------------
     Master Render Function
     ------------------------------------------------------------------------ */
  function renderAll() {
    const state = Store.getState();
    const summary = Engine.computeSummary(state);
    const split = Engine.compute503020(state, summary);
    const health = Engine.computeHealthDiagnostics(state, summary, split);

    // Sync top controls
    $('currencySelect').value = state.settings.currency;
    applyTheme(state.settings.theme);

    // Sidebar pulse
    $('sidebarHealthScore').textContent = `${health.score}/100`;
    $('sidebarHealthBar').style.width = `${health.score}%`;
    $('sidebarHealthLabel').textContent = health.gradeLabel;

    // Render active & shared views
    renderDashboard(state, summary, health);
    renderCashFlow(state, summary, split);
    renderForecast(state);
    renderGoalsAndDebt(state);
    renderPortfolio(state, summary);
  }

  /* ------------------------------------------------------------------------
     VIEW 1: Command Center
     ------------------------------------------------------------------------ */
  function renderDashboard(state, summary, health) {
    const savingsTone = summary.savingsRate >= 20 ? 'badge-emerald' : summary.savingsRate >= 10 ? 'badge-amber' : 'badge-rose';
    const runwayTone = summary.runwayMonths >= 6 ? 'badge-cyan' : summary.runwayMonths >= 3 ? 'badge-amber' : 'badge-rose';
    const flowTone = summary.netCashFlow >= 0 ? 'badge-emerald' : 'badge-rose';

    $('dashboardKpis').innerHTML = `
      <div class="kpi-card" style="--kpi-accent: var(--cyan)">
        <div class="kpi-top">
          <span class="kpi-label">Net Worth</span>
          <span class="badge badge-cyan mono">Assets ${Store.formatCompact(summary.totalAssets)}</span>
        </div>
        <div class="kpi-value">${Store.formatMoney(summary.netWorth)}</div>
        <div class="kpi-meta">
          <span>Liabilities: ${Store.formatMoney(summary.totalLiabilities)}</span>
          <span class="mono">${summary.debtToAssetRatio.toFixed(1)}% D/A</span>
        </div>
      </div>

      <div class="kpi-card" style="--kpi-accent: var(--emerald)">
        <div class="kpi-top">
          <span class="kpi-label">Monthly Cash Flow</span>
          <span class="badge ${flowTone} mono">${summary.netCashFlow >= 0 ? 'Surplus' : 'Deficit'}</span>
        </div>
        <div class="kpi-value">${Store.formatMoney(summary.netCashFlow, true)}</div>
        <div class="kpi-meta">
          <span>In: ${Store.formatCompact(summary.monthlyIncome)}</span>
          <span>Out: ${Store.formatCompact(summary.monthlyExpenses)}</span>
        </div>
      </div>

      <div class="kpi-card" style="--kpi-accent: var(--violet)">
        <div class="kpi-top">
          <span class="kpi-label">Savings Velocity</span>
          <span class="badge ${savingsTone} mono">${summary.savingsRate >= 20 ? 'On Target' : 'Target 20%'}</span>
        </div>
        <div class="kpi-value">${Store.formatPct(summary.savingsRate)}</div>
        <div class="kpi-meta">
          <span>Invested (30d): ${Store.formatMoney(summary.monthlyInvestments)}</span>
        </div>
      </div>

      <div class="kpi-card" style="--kpi-accent: var(--amber)">
        <div class="kpi-top">
          <span class="kpi-label">Emergency Runway</span>
          <span class="badge ${runwayTone} mono">${summary.runwayMonths >= 6 ? 'Fortress' : 'Build to 6m'}</span>
        </div>
        <div class="kpi-value">${summary.runwayMonths.toFixed(1)} <span style="font-size:14px;color:var(--text-secondary)">mos</span></div>
        <div class="kpi-meta">
          <span>Liquid Cash: ${Store.formatMoney(summary.liquidCash)}</span>
        </div>
      </div>
    `;

    // Trajectory segmented active state
    document.querySelectorAll('#trajectoryRangeControl .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', Number(btn.dataset.range) === Number(state.settings.trajectoryRange));
    });

    // Draw trajectory chart only when dashboard is visible (canvas has real dimensions)
    if (activeView === 'dashboard') {
      const traj = Engine.generateNetWorthTrajectory(state, summary, state.settings.trajectoryRange);
      requestAnimationFrame(() => {
        Charts.drawTrajectoryChart($('netWorthChart'), $('netWorthTooltip'), traj);
        Charts.drawDonutChart($('allocationChart'), summary.allocation);
      });
    }

    // Donut total & legend
    $('donutTotalAssets').textContent = Store.formatCompact(summary.totalAssets);
    if (summary.allocation.length === 0) {
      $('allocationLegend').innerHTML = `<div class="empty-state">Add asset accounts to see your allocation mix.</div>`;
    } else {
      $('allocationLegend').innerHTML = summary.allocation
        .map((item) => {
          const pct = summary.totalAssets > 0 ? (item.value / summary.totalAssets) * 100 : 0;
          return `
            <div class="legend-item">
              <div class="legend-left">
                <span class="legend-swatch" style="background:${item.color}"></span>
                <span>${escapeHtml(item.label)}</span>
              </div>
              <span class="mono">${Store.formatCompact(item.value)} <span style="color:var(--text-muted)">(${pct.toFixed(0)}%)</span></span>
            </div>
          `;
        })
        .join('');
    }

    // Smart Diagnostics
    $('healthScoreBadge').textContent = `Score ${health.score}/100`;
    const toneColor = {
      cyan: 'var(--cyan)',
      emerald: 'var(--emerald)',
      violet: 'var(--violet)',
      amber: 'var(--amber)',
      rose: 'var(--rose)'
    };
    $('smartInsightsList').innerHTML = health.insights
      .map(
        (ins) => `
        <div class="insight-card" style="--insight-color:${toneColor[ins.tone] || 'var(--cyan)'}">
          <div class="insight-icon">${ins.icon}</div>
          <div>
            <div class="insight-title">${escapeHtml(ins.title)}</div>
            <div class="insight-body">${escapeHtml(ins.body)}</div>
          </div>
        </div>
      `
      )
      .join('');

    // Recent transactions table
    const recent = [...state.transactions].sort((a, b) => (b.date || '').localeCompare(a.date || '')).slice(0, 6);
    if (recent.length === 0) {
      $('recentTxBody').innerHTML = `<tr><td colspan="4"><div class="empty-state">No entries logged yet. Click "+ Log Entry" to add your first transaction.</div></td></tr>`;
    } else {
      $('recentTxBody').innerHTML = recent
        .map((t) => {
          const cls = t.type === 'income' ? 'amount-pos' : t.type === 'investment' ? 'amount-inv' : 'amount-neg';
          const prefix = t.type === 'income' ? '+' : t.type === 'investment' ? '→ ' : '-';
          return `
            <tr>
              <td>
                <span class="tx-desc">${escapeHtml(t.description)}</span>
                ${t.note ? `<span class="tx-note">${escapeHtml(t.note)}</span>` : ''}
              </td>
              <td><span class="badge badge-cyan">${escapeHtml(t.category)}</span></td>
              <td class="mono" style="color:var(--text-secondary)">${escapeHtml(t.date)}</td>
              <td class="num mono ${cls}">${prefix}${Store.formatMoney(Math.abs(t.amount))}</td>
            </tr>
          `;
        })
        .join('');
    }
  }

  /* ------------------------------------------------------------------------
     VIEW 2: Cash Flow & Budget
     ------------------------------------------------------------------------ */
  function renderCashFlow(state, summary, split) {
    const netBadge = $('cashflowNetBadge');
    netBadge.textContent = `Net ${Store.formatMoney(summary.netCashFlow, true)}/mo`;
    netBadge.className = `badge mono ${summary.netCashFlow >= 0 ? 'badge-emerald' : 'badge-rose'}`;

    const buckets = [
      { key: 'needs', title: 'Core Needs', target: 50, color: 'var(--cyan)', data: split.needs },
      { key: 'wants', title: 'Lifestyle Wants', target: 30, color: 'var(--violet)', data: split.wants },
      { key: 'savings', title: 'Savings & Invest', target: 20, color: 'var(--emerald)', data: split.savings }
    ];

    $('budgetRuleBars').innerHTML = buckets
      .map((b) => {
        const pct = Math.min(100, Math.max(0, b.data.pct));
        const overNeedsWants = b.key !== 'savings' && b.data.pct > b.target + 2;
        const fillColor = overNeedsWants ? 'var(--rose)' : b.color;
        return `
          <div class="rule-box">
            <div class="rule-top">
              <span class="rule-name">${b.title}</span>
              <span class="rule-target">Target ${b.target}%</span>
            </div>
            <div class="rule-pct" style="color:${fillColor}">${b.data.pct.toFixed(0)}%</div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%;background:${fillColor}"></div>
            </div>
            <div class="rule-sub mono">${Store.formatMoney(b.data.amount)} / mo</div>
          </div>
        `;
      })
      .join('');

    // Category envelopes
    const catSpend = Engine.computeCategorySpend(state);
    if (catSpend.length === 0) {
      $('categoryBudgetsGrid').innerHTML = `<div class="empty-state">No budget envelopes configured yet.</div>`;
    } else {
      $('categoryBudgetsGrid').innerHTML = catSpend
        .map((c) => {
          const barW = Math.min(100, c.pct);
          const barColor = c.over ? 'var(--rose)' : c.pct > 80 ? 'var(--amber)' : 'var(--cyan)';
          return `
            <div class="budget-item ${c.over ? 'over' : ''}">
              <div class="budget-row">
                <strong>${escapeHtml(c.category)}</strong>
                <span class="mono" style="font-size:12px">
                  ${Store.formatMoney(c.spent)} / <span style="color:var(--text-secondary)">${c.budget > 0 ? Store.formatMoney(c.budget) : 'No cap'}</span>
                </span>
              </div>
              <div class="progress-track">
                <div class="progress-fill" style="width:${barW}%;background:${barColor}"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // Recurring Bills
    const recMonthly = summary.recurringMonthly;
    $('recurringSummary').innerHTML = `
      <div class="stat-mini">
        <span>Monthly Fixed Burn</span>
        <strong class="accent-cyan">${Store.formatMoney(recMonthly)}</strong>
      </div>
      <div class="stat-mini">
        <span>Annualized Total</span>
        <strong>${Store.formatMoney(recMonthly * 12)}</strong>
      </div>
    `;

    if (state.recurring.length === 0) {
      $('recurringList').innerHTML = `<div class="empty-state">No recurring bills tracked yet.</div>`;
    } else {
      $('recurringList').innerHTML = [...state.recurring]
        .sort((a, b) => a.dayOfMonth - b.dayOfMonth)
        .map(
          (r) => `
          <div class="recurring-item">
            <div>
              <div class="tx-desc">${escapeHtml(r.name)}</div>
              <span class="tx-note">${escapeHtml(r.category)} · Day ${r.dayOfMonth}</span>
            </div>
            <div class="row-actions" style="align-items:center">
              <strong class="mono">${Store.formatMoney(r.amount)}</strong>
              <button class="mini-action del" data-del-rec="${r.id}" title="Remove bill">&times;</button>
            </div>
          </div>
        `
        )
        .join('');
    }

    // Populate Category Filter Options cleanly
    const catSelect = $('txCategoryFilter');
    const prevCat = catSelect.value || 'all';
    const allCats = Array.from(new Set(state.transactions.map((t) => t.category).filter(Boolean))).sort();
    catSelect.innerHTML = `<option value="all">All Categories</option>` + allCats.map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('');
    if (allCats.includes(prevCat)) catSelect.value = prevCat;

    renderFullTransactionTable(state);
  }

  function renderFullTransactionTable(state) {
    const query = ($('txSearchInput').value || '').trim().toLowerCase();
    const typeFilter = $('txTypeFilter').value || 'all';
    const catFilter = $('txCategoryFilter').value || 'all';

    const filtered = [...state.transactions]
      .filter((t) => {
        if (typeFilter !== 'all' && t.type !== typeFilter) return false;
        if (catFilter !== 'all' && t.category !== catFilter) return false;
        if (query) {
          const hay = `${t.description} ${t.category} ${t.note || ''}`.toLowerCase();
          if (!hay.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    if (filtered.length === 0) {
      $('fullTxBody').innerHTML = `<tr><td colspan="6"><div class="empty-state">No matching transactions found.</div></td></tr>`;
      return;
    }

    $('fullTxBody').innerHTML = filtered
      .map((t) => {
        const cls = t.type === 'income' ? 'amount-pos' : t.type === 'investment' ? 'amount-inv' : 'amount-neg';
        const prefix = t.type === 'income' ? '+' : t.type === 'investment' ? '→ ' : '-';
        const bucketTone = t.bucket === 'savings' ? 'badge-emerald' : t.bucket === 'wants' ? 'badge-violet' : t.bucket === 'income' ? 'badge-cyan' : 'badge-amber';
        return `
          <tr>
            <td class="mono" style="color:var(--text-secondary)">${escapeHtml(t.date)}</td>
            <td>
              <span class="tx-desc">${escapeHtml(t.description)}</span>
              ${t.note ? `<span class="tx-note">${escapeHtml(t.note)}</span>` : ''}
            </td>
            <td>${escapeHtml(t.category)}</td>
            <td><span class="badge ${bucketTone}">${escapeHtml(t.bucket || t.type)}</span></td>
            <td class="num mono ${cls}">${prefix}${Store.formatMoney(Math.abs(t.amount))}</td>
            <td class="num">
              <div class="row-actions">
                <button class="mini-action" data-edit-tx="${t.id}">Edit</button>
                <button class="mini-action del" data-del-tx="${t.id}">Del</button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  /* ------------------------------------------------------------------------
     VIEW 3: Wealth Forecast Simulator
     ------------------------------------------------------------------------ */
  function renderForecast(state) {
    const f = state.forecast;

    $('simStartCapital').value = f.startCapital;
    $('simMonthlyContrib').value = f.monthlyContrib;
    $('simReturnRate').value = f.returnRate;
    $('simInflation').value = f.inflationRate;
    $('simYears').value = f.years;
    $('simFireTarget').value = f.fireTarget;
    $('simRealToggle').checked = Boolean(f.adjustInflation);

    $('simStartCapitalVal').textContent = Store.formatMoney(f.startCapital);
    $('simMonthlyContribVal').textContent = `${Store.formatMoney(f.monthlyContrib)}/mo`;
    $('simReturnRateVal').textContent = `${Number(f.returnRate).toFixed(1)}%`;
    $('simInflationVal').textContent = `${Number(f.inflationRate).toFixed(2)}%`;
    $('simYearsVal').textContent = `${f.years} yrs`;
    $('simFireTargetVal').textContent = Store.formatMoney(f.fireTarget);

    const result = Engine.runWealthForecast(f);
    const fireBadge = $('fireEtaBadge');
    if (result.fireYears === 0) {
      fireBadge.textContent = 'FIRE Target Achieved!';
    } else if (result.fireYears !== null) {
      fireBadge.textContent = `FIRE in ${result.fireYears} yrs (${new Date().getFullYear() + result.fireYears})`;
    } else {
      fireBadge.textContent = 'FIRE > 60 yrs';
    }

    const growthShare = result.finalTotal > 0 ? (result.finalGrowth / result.finalTotal) * 100 : 0;

    $('forecastMetrics').innerHTML = `
      <div class="forecast-stat">
        <span>Projected Portfolio (Yr ${f.years})</span>
        <strong class="accent-cyan">${Store.formatCompact(result.finalTotal)}</strong>
      </div>
      <div class="forecast-stat">
        <span>Total Contributed</span>
        <strong class="accent-violet">${Store.formatCompact(result.finalPrincipal)}</strong>
      </div>
      <div class="forecast-stat">
        <span>Compound Growth (${growthShare.toFixed(0)}%)</span>
        <strong class="accent-emerald">${Store.formatCompact(result.finalGrowth)}</strong>
      </div>
      <div class="forecast-stat">
        <span>4% Safe Withdrawal / Mo</span>
        <strong class="accent-amber">${Store.formatMoney(result.safeMonthlyIncome)}/mo</strong>
      </div>
    `;

    // Key milestones
    const picks = [
      Math.min(5, f.years),
      Math.min(10, f.years),
      Math.round(f.years * 0.75),
      f.years
    ];
    const uniquePicks = Array.from(new Set(picks)).sort((a, b) => a - b);
    $('forecastMilestones').innerHTML = uniquePicks
      .map((yrIdx) => {
        const pt = result.series[yrIdx] || result.series[result.series.length - 1];
        return `
          <div class="milestone-pill">
            <span>Year ${pt.label} (+${pt.yearIndex}y)</span>
            <strong>${Store.formatMoney(pt.total)}</strong>
          </div>
        `;
      })
      .join('');

    if (activeView === 'forecast') {
      requestAnimationFrame(() => {
        Charts.drawForecastChart($('forecastChart'), $('forecastTooltip'), result);
      });
    }
  }

  /* ------------------------------------------------------------------------
     VIEW 4: Goals & Debt Strategy Lab
     ------------------------------------------------------------------------ */
  function renderGoalsAndDebt(state) {
    // Goals
    if (state.goals.length === 0) {
      $('goalsGrid').innerHTML = `<div class="empty-state" style="grid-column:1/-1">No financial goals yet. Click "+ New Goal" to launch your first target.</div>`;
    } else {
      const now = new Date();
      $('goalsGrid').innerHTML = state.goals
        .map((g) => {
          const pct = g.target > 0 ? Math.min(100, (g.current / g.target) * 100) : 0;
          const remaining = Math.max(0, g.target - g.current);
          const targetDate = new Date((g.deadline || '') + 'T00:00:00');
          const monthsLeft = Math.max(1, Math.round((targetDate - now) / (1000 * 60 * 60 * 24 * 30.4)));
          const reqMonthly = remaining > 0 ? Math.ceil(remaining / monthsLeft) : 0;
          const circumference = 2 * Math.PI * 26;
          const offset = circumference * (1 - pct / 100);

          return `
            <div class="goal-card">
              <div class="goal-top">
                <div class="goal-ring">
                  <svg viewBox="0 0 64 64">
                    <circle cx="32" cy="32" r="26" fill="none" stroke="rgba(148,163,184,0.16)" stroke-width="5.5" />
                    <circle cx="32" cy="32" r="26" fill="none" stroke="${g.color || '#22d3ee'}" stroke-width="5.5"
                      stroke-linecap="round" stroke-dasharray="${circumference.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}" />
                  </svg>
                  <div class="goal-ring-pct">${Math.round(pct)}%</div>
                </div>
                <div class="goal-info">
                  <div class="goal-name">${escapeHtml(g.name)}</div>
                  <div class="goal-deadline">Target: ${escapeHtml(g.deadline || 'Open')}</div>
                  <div class="goal-deadline" style="color:var(--cyan)">
                    ${remaining > 0 ? `Need ~${Store.formatMoney(reqMonthly)}/mo` : 'Mission Complete!'}
                  </div>
                </div>
              </div>
              <div class="goal-amounts">
                <span>${Store.formatMoney(g.current)}</span>
                <span style="color:var(--text-muted)">of ${Store.formatMoney(g.target)}</span>
              </div>
              <div class="goal-footer">
                <button class="btn-ghost-sm" data-fund-goal="${g.id}">+ Add Funds</button>
                <div class="row-actions">
                  <button class="mini-action del" data-del-goal="${g.id}">Delete</button>
                </div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    // Debt List
    if (state.debts.length === 0) {
      $('debtList').innerHTML = `<div class="empty-state">Zero active debts tracked. You are operating debt-free!</div>`;
    } else {
      $('debtList').innerHTML = state.debts
        .map(
          (d) => `
          <div class="debt-item">
            <div class="debt-head">
              <strong>${escapeHtml(d.name)}</strong>
              <span class="badge ${d.apr >= 12 ? 'badge-rose' : 'badge-amber'} mono">${Number(d.apr).toFixed(1)}% APR</span>
            </div>
            <div class="debt-meta">
              <span class="mono" style="font-size:15px;color:var(--text-primary)">${Store.formatMoney(d.balance)}</span>
              <span>Min ${Store.formatMoney(d.minPayment)}/mo</span>
              <button class="mini-action del" data-del-debt="${d.id}">Remove</button>
            </div>
          </div>
        `
        )
        .join('');
    }

    // Debt Optimizer
    const strategy = state.settings.debtStrategy || 'avalanche';
    const extra = Number(state.settings.extraDebtPayment) || 0;
    $('extraDebtPayment').value = extra;
    $('extraDebtPaymentVal').textContent = `${Store.formatMoney(extra)}/mo`;

    document.querySelectorAll('#debtStrategyToggle .seg-btn').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.strategy === strategy);
    });

    const comparison = Engine.compareDebtStrategies(state.debts, extra);
    const activePlan = strategy === 'snowball' ? comparison.snowball : comparison.avalanche;
    const interestSaved = Math.max(0, comparison.baseline.totalInterest - activePlan.totalInterest);
    const monthsSaved = Math.max(0, comparison.baseline.months - activePlan.months);

    const fmtDuration = (m) => {
      if (m <= 0) return '0 mos';
      const yrs = Math.floor(m / 12);
      const rem = m % 12;
      return yrs > 0 ? `${yrs}y ${rem}m` : `${rem} mos`;
    };

    $('debtComparisonCards').innerHTML = `
      <div class="stat-mini">
        <span>Debt-Free Horizon</span>
        <strong class="accent-cyan">${fmtDuration(activePlan.months)}</strong>
      </div>
      <div class="stat-mini">
        <span>Interest Saved vs Min</span>
        <strong class="accent-emerald">${Store.formatMoney(interestSaved)}</strong>
      </div>
      <div class="stat-mini">
        <span>Time Accelerated</span>
        <strong class="accent-violet">${monthsSaved > 0 ? `${fmtDuration(monthsSaved)} faster` : 'Baseline'}</strong>
      </div>
    `;

    if (activeView === 'goals') {
      requestAnimationFrame(() => {
        Charts.drawDebtChart($('debtChart'), $('debtTooltip'), comparison, strategy);
      });
    }
  }

  /* ------------------------------------------------------------------------
     VIEW 5: Accounts & Net Worth
     ------------------------------------------------------------------------ */
  function renderPortfolio(state, summary) {
    $('portfolioSummaryKpis').innerHTML = `
      <div class="kpi-card" style="--kpi-accent: var(--emerald)">
        <div class="kpi-top"><span class="kpi-label">Total Assets</span><span class="badge badge-emerald">Positive</span></div>
        <div class="kpi-value">${Store.formatMoney(summary.totalAssets)}</div>
        <div class="kpi-meta"><span>Liquid: ${Store.formatMoney(summary.liquidCash)}</span><span>Invested: ${Store.formatMoney(summary.investedAssets)}</span></div>
      </div>
      <div class="kpi-card" style="--kpi-accent: var(--rose)">
        <div class="kpi-top"><span class="kpi-label">Total Liabilities</span><span class="badge badge-rose">Obligations</span></div>
        <div class="kpi-value">${Store.formatMoney(summary.totalLiabilities)}</div>
        <div class="kpi-meta"><span>Debt-to-Asset Ratio: ${summary.debtToAssetRatio.toFixed(1)}%</span></div>
      </div>
      <div class="kpi-card" style="--kpi-accent: var(--cyan)">
        <div class="kpi-top"><span class="kpi-label">Total Net Worth</span><span class="badge badge-cyan">Equity</span></div>
        <div class="kpi-value">${Store.formatMoney(summary.netWorth)}</div>
        <div class="kpi-meta"><span>${state.accounts.length} linked accounts</span></div>
      </div>
    `;

    const assets = state.accounts.filter((a) => a.kind === 'asset');
    const liabilities = state.accounts.filter((a) => a.kind === 'liability');

    const renderAccList = (list, isLiability) => {
      if (list.length === 0) {
        return `<div class="empty-state">No ${isLiability ? 'liabilities' : 'assets'} added yet.</div>`;
      }
      return list
        .map(
          (a) => `
          <div class="account-card">
            <div class="account-left">
              <span class="account-badge-dot" style="background:${a.color || (isLiability ? '#f43f5e' : '#22d3ee')}"></span>
              <div>
                <div class="account-name">${escapeHtml(a.name)}</div>
                <div class="account-type">${escapeHtml(a.type)}</div>
              </div>
            </div>
            <div class="account-right">
              <div class="account-balance" style="color:${isLiability ? 'var(--rose)' : 'var(--text-primary)'}">
                ${isLiability ? '-' : ''}${Store.formatMoney(a.balance)}
              </div>
              <div class="row-actions">
                <button class="mini-action" data-edit-acc="${a.id}">Edit</button>
                <button class="mini-action del" data-del-acc="${a.id}">Del</button>
              </div>
            </div>
          </div>
        `
        )
        .join('');
    };

    $('assetsList').innerHTML = renderAccList(assets, false);
    $('liabilitiesList').innerHTML = renderAccList(liabilities, true);
  }

  /* ------------------------------------------------------------------------
     Interactive Modals (Add / Edit Forms)
     ------------------------------------------------------------------------ */
  function openTransactionModal(editId) {
    const state = Store.getState();
    const existing = editId ? state.transactions.find((t) => t.id === editId) : null;
    const today = new Date().toISOString().slice(0, 10);

    openModal({
      eyebrow: existing ? 'EDIT ENTRY' : 'NEW LEDGER ENTRY',
      title: existing ? 'Update Transaction' : 'Log Cash Flow Entry',
      html: `
        <form id="txForm" class="form-stack">
          <div class="form-grid-2">
            <label class="field-label">
              Type
              <select name="type" id="txFormType" class="input-field" required>
                <option value="expense" ${(!existing || existing.type === 'expense') ? 'selected' : ''}>Expense</option>
                <option value="income" ${existing?.type === 'income' ? 'selected' : ''}>Income</option>
                <option value="investment" ${existing?.type === 'investment' ? 'selected' : ''}>Investment / Savings</option>
              </select>
            </label>
            <label class="field-label">
              Date
              <input type="date" name="date" class="input-field" value="${escapeHtml(existing?.date || today)}" required />
            </label>
          </div>

          <label class="field-label">
            Description
            <input type="text" name="description" class="input-field" placeholder="e.g. Monthly Salary, Whole Foods, S&P 500 ETF" value="${escapeHtml(existing?.description || '')}" required />
          </label>

          <div class="form-grid-2">
            <label class="field-label">
              Amount
              <input type="number" name="amount" step="0.01" min="0.01" class="input-field mono" placeholder="0.00" value="${existing ? Math.abs(existing.amount) : ''}" required />
            </label>
            <label class="field-label">
              Category
              <input type="text" name="category" class="input-field" list="catSuggestions" placeholder="Groceries, Salary..." value="${escapeHtml(existing?.category || 'Groceries')}" required />
              <datalist id="catSuggestions">
                <option value="Salary"></option>
                <option value="Side Income"></option>
                <option value="Housing"></option>
                <option value="Groceries"></option>
                <option value="Dining"></option>
                <option value="Transport"></option>
                <option value="Utilities"></option>
                <option value="Lifestyle"></option>
                <option value="Health"></option>
                <option value="Index ETFs"></option>
                <option value="Emergency Fund"></option>
                <option value="Retirement"></option>
              </datalist>
            </label>
          </div>

          <label class="field-label">
            50/30/20 Budget Bucket
            <select name="bucket" id="txFormBucket" class="input-field">
              <option value="needs" ${existing?.bucket === 'needs' ? 'selected' : ''}>Needs (50% Essential)</option>
              <option value="wants" ${existing?.bucket === 'wants' ? 'selected' : ''}>Wants (30% Flexible)</option>
              <option value="savings" ${existing?.bucket === 'savings' ? 'selected' : ''}>Savings / Investments (20%)</option>
              <option value="income" ${existing?.bucket === 'income' ? 'selected' : ''}>Income Inflow</option>
            </select>
          </label>

          <label class="field-label">
            Note (Optional)
            <input type="text" name="note" class="input-field" placeholder="Optional context..." value="${escapeHtml(existing?.note || '')}" />
          </label>

          <div class="modal-actions">
            <button type="button" class="btn-ghost-sm" id="cancelModalBtn">Cancel</button>
            <button type="submit" class="btn-primary">${existing ? 'Save Changes' : 'Add Entry'}</button>
          </div>
        </form>
      `,
      onMount: (root) => {
        const typeEl = root.querySelector('#txFormType');
        const bucketEl = root.querySelector('#txFormBucket');
        typeEl.addEventListener('change', () => {
          if (typeEl.value === 'income') bucketEl.value = 'income';
          else if (typeEl.value === 'investment') bucketEl.value = 'savings';
          else if (bucketEl.value === 'income' || bucketEl.value === 'savings') bucketEl.value = 'needs';
        });

        root.querySelector('#cancelModalBtn').addEventListener('click', closeModal);
        root.querySelector('#txForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const payload = {
            id: existing ? existing.id : Store.uid('tx'),
            date: String(fd.get('date')),
            description: String(fd.get('description')).trim(),
            category: String(fd.get('category')).trim() || 'General',
            type: String(fd.get('type')),
            bucket: String(fd.get('bucket')),
            amount: Math.abs(Number(fd.get('amount')) || 0),
            note: String(fd.get('note') || '').trim()
          };

          if (existing) {
            const idx = state.transactions.findIndex((t) => t.id === existing.id);
            if (idx >= 0) state.transactions[idx] = payload;
            showToast('Transaction updated.');
          } else {
            state.transactions.unshift(payload);
            showToast('Entry logged to ledger.');
          }
          Store.save();
          closeModal();
          renderAll();
        });
      }
    });
  }

  function openBudgetModal() {
    const state = Store.getState();
    openModal({
      eyebrow: 'BUDGET ENVELOPE',
      title: 'Set Monthly Category Limit',
      html: `
        <form id="budgetForm" class="form-stack">
          <label class="field-label">
            Category Name
            <input type="text" name="category" class="input-field" placeholder="e.g. Groceries, Dining, Travel" required />
          </label>
          <label class="field-label">
            Monthly Cap
            <input type="number" name="limit" min="1" step="10" class="input-field mono" placeholder="500" required />
          </label>
          <div class="modal-actions">
            <button type="button" class="btn-ghost-sm" id="cancelModalBtn">Cancel</button>
            <button type="submit" class="btn-primary">Save Limit</button>
          </div>
        </form>
      `,
      onMount: (root) => {
        root.querySelector('#cancelModalBtn').addEventListener('click', closeModal);
        root.querySelector('#budgetForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const cat = String(fd.get('category')).trim();
          const limit = Number(fd.get('limit')) || 0;
          if (cat && limit > 0) {
            state.categoryBudgets[cat] = limit;
            Store.save();
            closeModal();
            renderAll();
            showToast(`Budget cap set for ${cat}.`);
          }
        });
      }
    });
  }

  function openRecurringModal() {
    const state = Store.getState();
    openModal({
      eyebrow: 'RECURRING OBLIGATION',
      title: 'Add Monthly Bill / Subscription',
      html: `
        <form id="recForm" class="form-stack">
          <label class="field-label">
            Bill or Service Name
            <input type="text" name="name" class="input-field" placeholder="e.g. Cloud Hosting, Rent, Gym" required />
          </label>
          <div class="form-grid-2">
            <label class="field-label">
              Monthly Amount
              <input type="number" name="amount" min="1" step="0.01" class="input-field mono" required />
            </label>
            <label class="field-label">
              Billing Day (1–31)
              <input type="number" name="dayOfMonth" min="1" max="31" value="1" class="input-field mono" required />
            </label>
          </div>
          <label class="field-label">
            Category
            <input type="text" name="category" class="input-field" value="Utilities" required />
          </label>
          <div class="modal-actions">
            <button type="button" class="btn-ghost-sm" id="cancelModalBtn">Cancel</button>
            <button type="submit" class="btn-primary">Add Recurring Bill</button>
          </div>
        </form>
      `,
      onMount: (root) => {
        root.querySelector('#cancelModalBtn').addEventListener('click', closeModal);
        root.querySelector('#recForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          state.recurring.push({
            id: Store.uid('rec'),
            name: String(fd.get('name')).trim(),
            amount: Math.abs(Number(fd.get('amount')) || 0),
            dayOfMonth: Math.max(1, Math.min(31, Number(fd.get('dayOfMonth')) || 1)),
            category: String(fd.get('category')).trim() || 'Fixed'
          });
          Store.save();
          closeModal();
          renderAll();
          showToast('Recurring bill added.');
        });
      }
    });
  }

  function openGoalModal() {
    const state = Store.getState();
    const nextYear = new Date();
    nextYear.setFullYear(nextYear.getFullYear() + 1);
    const defaultDate = nextYear.toISOString().slice(0, 10);

    openModal({
      eyebrow: 'NEW MISSION',
      title: 'Create Financial Goal',
      html: `
        <form id="goalForm" class="form-stack">
          <label class="field-label">
            Goal Name
            <input type="text" name="name" class="input-field" placeholder="e.g. Emergency Reserve, Home Down Payment" required />
          </label>
          <div class="form-grid-2">
            <label class="field-label">
              Current Saved
              <input type="number" name="current" min="0" step="10" value="0" class="input-field mono" required />
            </label>
            <label class="field-label">
              Target Amount
              <input type="number" name="target" min="10" step="10" placeholder="25000" class="input-field mono" required />
            </label>
          </div>
          <div class="form-grid-2">
            <label class="field-label">
              Target Date
              <input type="date" name="deadline" value="${defaultDate}" class="input-field" required />
            </label>
            <label class="field-label">
              Telemetry Accent
              <select name="color" class="input-field">
                <option value="#22d3ee">Electric Cyan</option>
                <option value="#10b981">Quantum Emerald</option>
                <option value="#8b5cf6">Plasma Violet</option>
                <option value="#f59e0b">Solar Amber</option>
              </select>
            </label>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn-ghost-sm" id="cancelModalBtn">Cancel</button>
            <button type="submit" class="btn-primary">Launch Goal</button>
          </div>
        </form>
      `,
      onMount: (root) => {
        root.querySelector('#cancelModalBtn').addEventListener('click', closeModal);
        root.querySelector('#goalForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          state.goals.push({
            id: Store.uid('goal'),
            name: String(fd.get('name')).trim(),
            current: Math.max(0, Number(fd.get('current')) || 0),
            target: Math.max(1, Number(fd.get('target')) || 1000),
            deadline: String(fd.get('deadline')),
            color: String(fd.get('color'))
          });
          Store.save();
          closeModal();
          renderAll();
          showToast('New financial goal launched.');
        });
      }
    });
  }

  function openFundGoalModal(goalId) {
    const state = Store.getState();
    const goal = state.goals.find((g) => g.id === goalId);
    if (!goal) return;

    openModal({
      eyebrow: 'GOAL CONTRIBUTION',
      title: `Fund "${goal.name}"`,
      html: `
        <form id="fundGoalForm" class="form-stack">
          <p style="font-size:12.5px;color:var(--text-secondary)">
            Current progress: <strong class="mono">${Store.formatMoney(goal.current)}</strong> / <span class="mono">${Store.formatMoney(goal.target)}</span>
          </p>
          <label class="field-label">
            Contribution Amount
            <input type="number" name="amount" min="1" step="10" placeholder="500" class="input-field mono" required />
          </label>
          <div class="modal-actions">
            <button type="button" class="btn-ghost-sm" id="cancelModalBtn">Cancel</button>
            <button type="submit" class="btn-primary">Add Contribution</button>
          </div>
        </form>
      `,
      onMount: (root) => {
        root.querySelector('#cancelModalBtn').addEventListener('click', closeModal);
        root.querySelector('#fundGoalForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const amt = Number(new FormData(e.target).get('amount')) || 0;
          if (amt > 0) {
            goal.current += amt;
            Store.save();
            closeModal();
            renderAll();
            showToast(`Added ${Store.formatMoney(amt)} to ${goal.name}.`);
          }
        });
      }
    });
  }

  function openDebtModal() {
    const state = Store.getState();
    openModal({
      eyebrow: 'LIABILITY LAB',
      title: 'Add Debt to Optimizer',
      html: `
        <form id="debtForm" class="form-stack">
          <label class="field-label">
            Debt Name
            <input type="text" name="name" class="input-field" placeholder="e.g. Credit Card, Auto Loan" required />
          </label>
          <div class="form-grid-2">
            <label class="field-label">
              Current Balance
              <input type="number" name="balance" min="1" step="10" class="input-field mono" required />
            </label>
            <label class="field-label">
              Interest Rate (APR %)
              <input type="number" name="apr" min="0" max="60" step="0.1" value="8.5" class="input-field mono" required />
            </label>
          </div>
          <label class="field-label">
            Minimum Monthly Payment
            <input type="number" name="minPayment" min="10" step="5" value="150" class="input-field mono" required />
          </label>
          <div class="modal-actions">
            <button type="button" class="btn-ghost-sm" id="cancelModalBtn">Cancel</button>
            <button type="submit" class="btn-primary">Add Debt</button>
          </div>
        </form>
      `,
      onMount: (root) => {
        root.querySelector('#cancelModalBtn').addEventListener('click', closeModal);
        root.querySelector('#debtForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          state.debts.push({
            id: Store.uid('debt'),
            name: String(fd.get('name')).trim(),
            balance: Math.max(0, Number(fd.get('balance')) || 0),
            apr: Math.max(0, Number(fd.get('apr')) || 0),
            minPayment: Math.max(10, Number(fd.get('minPayment')) || 25)
          });
          Store.save();
          closeModal();
          renderAll();
          showToast('Debt added to payoff simulator.');
        });
      }
    });
  }

  function openAccountModal(kind, editId) {
    const state = Store.getState();
    const existing = editId ? state.accounts.find((a) => a.id === editId) : null;
    const isLiability = existing ? existing.kind === 'liability' : kind === 'liability';

    openModal({
      eyebrow: isLiability ? 'LIABILITY ACCOUNT' : 'ASSET ACCOUNT',
      title: existing ? 'Update Account Balance' : isLiability ? 'Add Liability' : 'Add Asset Account',
      html: `
        <form id="accForm" class="form-stack">
          <label class="field-label">
            Account Name
            <input type="text" name="name" class="input-field" placeholder="${isLiability ? 'e.g. Mortgage, Credit Card' : 'e.g. High-Yield Savings, Index Portfolio'}" value="${escapeHtml(existing?.name || '')}" required />
          </label>
          <div class="form-grid-2">
            <label class="field-label">
              Category
              <select name="type" class="input-field">
                ${
                  isLiability
                    ? `
                    <option value="Credit Card" ${existing?.type === 'Credit Card' ? 'selected' : ''}>Credit Card</option>
                    <option value="Auto Loan" ${existing?.type === 'Auto Loan' ? 'selected' : ''}>Auto Loan</option>
                    <option value="Education" ${existing?.type === 'Education' ? 'selected' : ''}>Education Loan</option>
                    <option value="Mortgage" ${existing?.type === 'Mortgage' ? 'selected' : ''}>Mortgage</option>
                    <option value="Personal Loan" ${existing?.type === 'Personal Loan' ? 'selected' : ''}>Personal Loan</option>
                  `
                    : `
                    <option value="Cash" ${existing?.type === 'Cash' ? 'selected' : ''}>Cash &amp; Savings</option>
                    <option value="Equities" ${existing?.type === 'Equities' ? 'selected' : ''}>Equities / ETFs</option>
                    <option value="Retirement" ${existing?.type === 'Retirement' ? 'selected' : ''}>Retirement</option>
                    <option value="Real Estate" ${existing?.type === 'Real Estate' ? 'selected' : ''}>Real Estate</option>
                    <option value="Alternatives" ${existing?.type === 'Alternatives' ? 'selected' : ''}>Crypto / Alternatives</option>
                  `
                }
              </select>
            </label>
            <label class="field-label">
              Current Balance
              <input type="number" name="balance" min="0" step="1" class="input-field mono" value="${existing ? existing.balance : ''}" required />
            </label>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn-ghost-sm" id="cancelModalBtn">Cancel</button>
            <button type="submit" class="btn-primary">${existing ? 'Save Account' : 'Add Account'}</button>
          </div>
        </form>
      `,
      onMount: (root) => {
        root.querySelector('#cancelModalBtn').addEventListener('click', closeModal);
        root.querySelector('#accForm').addEventListener('submit', (e) => {
          e.preventDefault();
          const fd = new FormData(e.target);
          const typeColors = {
            Cash: '#22d3ee',
            Equities: '#10b981',
            Retirement: '#8b5cf6',
            'Real Estate': '#38bdf8',
            Alternatives: '#f59e0b'
          };
          const type = String(fd.get('type'));
          const payload = {
            id: existing ? existing.id : Store.uid('acc'),
            name: String(fd.get('name')).trim(),
            type,
            kind: isLiability ? 'liability' : 'asset',
            balance: Math.max(0, Number(fd.get('balance')) || 0),
            color: isLiability ? '#f43f5e' : (typeColors[type] || '#22d3ee')
          };

          if (existing) {
            const idx = state.accounts.findIndex((a) => a.id === existing.id);
            if (idx >= 0) state.accounts[idx] = payload;
            showToast('Account balance updated.');
          } else {
            state.accounts.push(payload);
            showToast('Account added to balance sheet.');
          }
          Store.save();
          closeModal();
          renderAll();
        });
      }
    });
  }

  function openDataMenuModal() {
    openModal({
      eyebrow: 'DATA WORKSPACE',
      title: 'Manage Local Planner Data',
      html: `
        <div class="form-stack">
          <p style="font-size:13px;color:var(--text-secondary)">
            All financial records are stored privately in your browser's local storage. Choose an action below:
          </p>
          <button class="btn-ghost-sm full-width" id="restoreDemoAction">Restore Realistic Demo Dataset</button>
          <button class="btn-ghost-sm full-width danger-text" id="clearAllAction">Start Fresh (Clear All Data to Zero)</button>
          <div class="modal-actions">
            <button type="button" class="btn-ghost-sm" id="cancelModalBtn">Close</button>
          </div>
        </div>
      `,
      onMount: (root) => {
        root.querySelector('#cancelModalBtn').addEventListener('click', closeModal);
        root.querySelector('#restoreDemoAction').addEventListener('click', () => {
          Store.resetDemo();
          closeModal();
          renderAll();
          showToast('Demo financial profile restored.');
        });
        root.querySelector('#clearAllAction').addEventListener('click', () => {
          Store.clearAll();
          closeModal();
          renderAll();
          showToast('Workspace cleared — ready for your personal numbers.');
        });
      }
    });
  }

  /* ------------------------------------------------------------------------
     Event Listeners & Initialization
     ------------------------------------------------------------------------ */
  function bindEvents() {
    // Navigation tabs
    document.querySelectorAll('.nav-item').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Quick jump links
    document.querySelectorAll('[data-jump]').forEach((btn) => {
      btn.addEventListener('click', () => switchView(btn.dataset.jump));
    });

    // Mobile sidebar
    $('openSidebarBtn').addEventListener('click', openSidebar);
    $('closeSidebarBtn').addEventListener('click', closeSidebar);
    $('sidebarBackdrop').addEventListener('click', closeSidebar);

    // Currency & theme
    $('currencySelect').addEventListener('change', (e) => {
      const state = Store.getState();
      state.settings.currency = e.target.value;
      Store.save();
      renderAll();
      showToast(`Display currency switched to ${e.target.value}.`);
    });

    $('themeToggleBtn').addEventListener('click', () => {
      const state = Store.getState();
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      Store.save();
      renderAll();
    });

    // Trajectory timeframe buttons
    $('trajectoryRangeControl').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      const state = Store.getState();
      state.settings.trajectoryRange = Number(btn.dataset.range);
      Store.save();
      renderAll();
    });

    // Primary add buttons
    $('quickAddTxBtn').addEventListener('click', () => openTransactionModal());
    $('ledgerAddTxBtn').addEventListener('click', () => openTransactionModal());
    $('addBudgetCatBtn').addEventListener('click', openBudgetModal);
    $('addRecurringBtn').addEventListener('click', openRecurringModal);
    $('addGoalBtn').addEventListener('click', openGoalModal);
    $('addDebtBtn').addEventListener('click', openDebtModal);
    $('addAssetBtn').addEventListener('click', () => openAccountModal('asset'));
    $('addLiabilityBtn').addEventListener('click', () => openAccountModal('liability'));

    // Modal closing
    $('modalCloseBtn').addEventListener('click', closeModal);
    $('modalOverlay').addEventListener('click', (e) => {
      if (e.target === $('modalOverlay')) closeModal();
    });

    // Ledger search & filters
    ['txSearchInput', 'txTypeFilter', 'txCategoryFilter'].forEach((id) => {
      $(id).addEventListener('input', () => renderFullTransactionTable(Store.getState()));
      $(id).addEventListener('change', () => renderFullTransactionTable(Store.getState()));
    });

    // Forecast simulator sliders
    const bindSlider = (id, key, isCheckbox) => {
      const el = $(id);
      const evt = isCheckbox ? 'change' : 'input';
      el.addEventListener(evt, () => {
        const state = Store.getState();
        state.forecast[key] = isCheckbox ? el.checked : Number(el.value);
        Store.save();
        renderForecast(state);
      });
    };

    bindSlider('simStartCapital', 'startCapital');
    bindSlider('simMonthlyContrib', 'monthlyContrib');
    bindSlider('simReturnRate', 'returnRate');
    bindSlider('simInflation', 'inflationRate');
    bindSlider('simYears', 'years');
    bindSlider('simFireTarget', 'fireTarget');
    bindSlider('simRealToggle', 'adjustInflation', true);

    // Forecast presets
    document.querySelectorAll('.preset-row .chip-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.preset-row .chip-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        const state = Store.getState();
        const preset = btn.dataset.preset;
        state.forecast.returnRate = preset === 'conservative' ? 5 : preset === 'growth' ? 10 : 7.5;
        Store.save();
        renderForecast(state);
      });
    });

    $('syncForecastFromDataBtn').addEventListener('click', () => {
      const state = Store.getState();
      const summary = Engine.computeSummary(state);
      state.forecast.startCapital = Math.min(500000, Math.max(0, Math.round(summary.investedAssets / 1000) * 1000));
      state.forecast.monthlyContrib = Math.min(15000, Math.max(0, Math.round(Math.max(summary.monthlyInvestments, summary.netCashFlow, 0) / 100) * 100));
      const annualSpend = Math.max(12000, summary.monthlyExpenses * 12);
      state.forecast.fireTarget = Math.min(5000000, Math.max(250000, Math.round((annualSpend * 25) / 50000) * 50000));
      Store.save();
      renderForecast(state);
      showToast('Forecast synced with your live portfolio & cash flow.');
    });

    // Debt optimizer controls
    $('debtStrategyToggle').addEventListener('click', (e) => {
      const btn = e.target.closest('.seg-btn');
      if (!btn) return;
      const state = Store.getState();
      state.settings.debtStrategy = btn.dataset.strategy;
      Store.save();
      renderGoalsAndDebt(state);
    });

    $('extraDebtPayment').addEventListener('input', (e) => {
      const state = Store.getState();
      state.settings.extraDebtPayment = Number(e.target.value);
      Store.save();
      renderGoalsAndDebt(state);
    });

    // Delegated actions for dynamic cards & table rows
    document.addEventListener('click', (e) => {
      const state = Store.getState();

      const editTx = e.target.closest('[data-edit-tx]');
      if (editTx) return openTransactionModal(editTx.dataset.editTx);

      const delTx = e.target.closest('[data-del-tx]');
      if (delTx) {
        state.transactions = state.transactions.filter((t) => t.id !== delTx.dataset.delTx);
        Store.save();
        renderAll();
        showToast('Transaction deleted.');
        return;
      }

      const delRec = e.target.closest('[data-del-rec]');
      if (delRec) {
        state.recurring = state.recurring.filter((r) => r.id !== delRec.dataset.delRec);
        Store.save();
        renderAll();
        showToast('Recurring bill removed.');
        return;
      }

      const fundGoal = e.target.closest('[data-fund-goal]');
      if (fundGoal) return openFundGoalModal(fundGoal.dataset.fundGoal);

      const delGoal = e.target.closest('[data-del-goal]');
      if (delGoal) {
        state.goals = state.goals.filter((g) => g.id !== delGoal.dataset.delGoal);
        Store.save();
        renderAll();
        showToast('Goal deleted.');
        return;
      }

      const delDebt = e.target.closest('[data-del-debt]');
      if (delDebt) {
        state.debts = state.debts.filter((d) => d.id !== delDebt.dataset.delDebt);
        Store.save();
        renderAll();
        showToast('Debt removed from lab.');
        return;
      }

      const editAcc = e.target.closest('[data-edit-acc]');
      if (editAcc) return openAccountModal(null, editAcc.dataset.editAcc);

      const delAcc = e.target.closest('[data-del-acc]');
      if (delAcc) {
        state.accounts = state.accounts.filter((a) => a.id !== delAcc.dataset.delAcc);
        Store.save();
        renderAll();
        showToast('Account removed.');
      }
    });

    // Export / Import / Data Menu
    $('exportJsonBtn').addEventListener('click', () => {
      Store.exportJSON();
      showToast('JSON backup downloaded.');
    });

    $('exportCsvBtn').addEventListener('click', () => {
      Store.exportCSV();
      showToast('CSV ledger exported.');
    });

    $('importJsonInput').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          Store.importJSON(String(reader.result || ''));
          renderAll();
          showToast('Backup imported successfully.');
        } catch (err) {
          showToast('Could not import file — invalid JSON format.');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    $('resetDataBtn').addEventListener('click', openDataMenuModal);

    // Keyboard shortcuts (N = Quick log, Esc = close modal)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeModal();
        closeSidebar();
        return;
      }
      const tag = (e.target.tagName || '').toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
      if ((e.key === 'n' || e.key === 'N') && $('modalOverlay').hidden) {
        e.preventDefault();
        openTransactionModal();
      }
    });

    // Resize redraw for crisp charts
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => renderAll(), 120);
    });
  }

  function handleQuickLogUrl() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('quicklog') !== '1') return;
      const amount = Math.abs(Number(params.get('amount')) || 0);
      if (amount <= 0) return;
      const type = ['income', 'expense', 'investment'].includes(params.get('type')) ? params.get('type') : 'expense';
      const desc = (params.get('desc') || params.get('merchant') || 'Apple Pay Purchase').trim();
      const category = (params.get('category') || (type === 'income' ? 'Income' : 'Dining')).trim();
      const bucket = params.get('bucket') || (type === 'income' ? 'income' : type === 'investment' ? 'savings' : 'wants');
      const note = (params.get('note') || 'Logged via iPhone Shortcut').trim();

      const state = Store.getState();
      state.transactions.unshift({
        id: Store.uid('tx'),
        date: new Date().toISOString().slice(0, 10),
        description: desc,
        category,
        type,
        bucket,
        amount,
        note
      });
      Store.save();
      const cleanUrl = window.location.origin + window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
      showToast(`Logged ${Store.formatMoney(amount)} — ${desc}`);
    } catch (err) {
      console.warn('QuickLog parse failed:', err);
    }
  }

  function registerServiceWorker() {
    if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    handleQuickLogUrl();
    renderAll();
    registerServiceWorker();
  });
})();
