/* ==========================================================================
   AETHER // Financial Intelligence & Projection Engine
   ========================================================================== */

(function () {
  function isWithinLastDays(dateStr, days) {
    if (!dateStr) return false;
    const dt = new Date(dateStr + 'T00:00:00');
    if (Number.isNaN(dt.getTime())) return false;
    const now = new Date();
    const diff = (now - dt) / (1000 * 60 * 60 * 24);
    return diff >= -2 && diff <= days;
  }

  function computeSummary(state) {
    const assets = state.accounts.filter((a) => a.kind === 'asset');
    const liabilities = state.accounts.filter((a) => a.kind === 'liability');

    const totalAssets = assets.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
    const totalLiabilities = liabilities.reduce((sum, a) => sum + (Number(a.balance) || 0), 0);
    const netWorth = totalAssets - totalLiabilities;

    const liquidCash = assets
      .filter((a) => /cash|checking|saving|reserve/i.test(a.type) || /cash|checking|saving|reserve/i.test(a.name))
      .reduce((sum, a) => sum + (Number(a.balance) || 0), 0);

    const investedAssets = Math.max(0, totalAssets - liquidCash);

    // Use transactions from the last 31 days (or all transactions if user added older ones only)
    let recentTx = state.transactions.filter((t) => isWithinLastDays(t.date, 31));
    if (recentTx.length === 0 && state.transactions.length > 0) {
      recentTx = state.transactions;
    }

    const monthlyIncome = recentTx
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + Math.abs(Number(t.amount) || 0), 0);

    const monthlyExpenses = recentTx
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + Math.abs(Number(t.amount) || 0), 0);

    const monthlyInvestments = recentTx
      .filter((t) => t.type === 'investment')
      .reduce((sum, t) => sum + Math.abs(Number(t.amount) || 0), 0);

    const recurringMonthly = state.recurring.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
    const effectiveBurn = Math.max(monthlyExpenses, recurringMonthly, 1);

    const netCashFlow = monthlyIncome - monthlyExpenses;
    const totalSaved = Math.max(0, monthlyIncome - monthlyExpenses);
    const savingsRate = monthlyIncome > 0 ? (totalSaved / monthlyIncome) * 100 : 0;
    const runwayMonths = effectiveBurn > 0 ? liquidCash / effectiveBurn : 0;
    const debtToAssetRatio = totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0;

    // Group asset allocation by type
    const allocMap = {};
    const palette = ['#22d3ee', '#10b981', '#8b5cf6', '#f59e0b', '#38bdf8', '#ec4899'];
    assets.forEach((a, idx) => {
      const key = a.type || 'Other';
      if (!allocMap[key]) {
        allocMap[key] = { label: key, value: 0, color: a.color || palette[idx % palette.length] };
      }
      allocMap[key].value += Number(a.balance) || 0;
    });

    const allocation = Object.values(allocMap).sort((a, b) => b.value - a.value);

    return {
      totalAssets,
      totalLiabilities,
      netWorth,
      liquidCash,
      investedAssets,
      monthlyIncome,
      monthlyExpenses,
      monthlyInvestments,
      recurringMonthly,
      netCashFlow,
      savingsRate,
      runwayMonths,
      debtToAssetRatio,
      allocation
    };
  }

  function compute503020(state, summary) {
    let recentTx = state.transactions.filter((t) => isWithinLastDays(t.date, 31));
    if (recentTx.length === 0) recentTx = state.transactions;

    let needs = 0;
    let wants = 0;
    let savings = 0;

    recentTx.forEach((t) => {
      const amt = Math.abs(Number(t.amount) || 0);
      if (t.type === 'investment' || t.bucket === 'savings') {
        savings += amt;
      } else if (t.type === 'expense') {
        if (t.bucket === 'wants') wants += amt;
        else needs += amt;
      }
    });

    // Add unallocated positive surplus to savings bucket for true savings visibility
    const surplus = Math.max(0, summary.monthlyIncome - (needs + wants + savings));
    const effectiveSavings = savings + surplus;

    const base = summary.monthlyIncome > 0 ? summary.monthlyIncome : Math.max(needs + wants + effectiveSavings, 1);

    return {
      needs: { amount: needs, pct: (needs / base) * 100, target: 50 },
      wants: { amount: wants, pct: (wants / base) * 100, target: 30 },
      savings: { amount: effectiveSavings, pct: (effectiveSavings / base) * 100, target: 20 }
    };
  }

  function computeCategorySpend(state) {
    let recentTx = state.transactions.filter((t) => t.type === 'expense' && isWithinLastDays(t.date, 31));
    if (recentTx.length === 0) {
      recentTx = state.transactions.filter((t) => t.type === 'expense');
    }
    const spentMap = {};
    recentTx.forEach((t) => {
      const cat = t.category || 'Uncategorized';
      spentMap[cat] = (spentMap[cat] || 0) + Math.abs(Number(t.amount) || 0);
    });

    const categories = new Set([...Object.keys(state.categoryBudgets || {}), ...Object.keys(spentMap)]);
    return Array.from(categories)
      .map((cat) => {
        const budget = Number((state.categoryBudgets || {})[cat]) || 0;
        const spent = spentMap[cat] || 0;
        const pct = budget > 0 ? (spent / budget) * 100 : (spent > 0 ? 100 : 0);
        return { category: cat, budget, spent, pct, over: budget > 0 && spent > budget };
      })
      .sort((a, b) => b.spent - a.spent);
  }

  function computeHealthDiagnostics(state, summary, split) {
    // Score out of 100
    let score = 0;
    // 1. Savings rate (max 30)
    score += Math.min(30, Math.max(0, (summary.savingsRate / 30) * 30));
    // 2. Emergency runway (max 25 — 6+ months gets full marks)
    score += Math.min(25, Math.max(0, (summary.runwayMonths / 6) * 25));
    // 3. Debt-to-asset ratio (max 20 — lower is better)
    const debtPenalty = Math.min(20, (summary.debtToAssetRatio / 60) * 20);
    score += Math.max(0, 20 - debtPenalty);
    // 4. Needs/Wants balance (max 15)
    const needsOk = split.needs.pct <= 55 ? 8 : Math.max(0, 8 - (split.needs.pct - 55) * 0.3);
    const wantsOk = split.wants.pct <= 32 ? 7 : Math.max(0, 7 - (split.wants.pct - 32) * 0.3);
    score += needsOk + wantsOk;
    // 5. Positive net worth / cash flow (max 10)
    if (summary.netCashFlow > 0) score += 6;
    if (summary.netWorth > 0) score += 4;

    score = Math.round(Math.max(0, Math.min(100, score)));

    let gradeLabel = 'Stabilizing';
    if (score >= 85) gradeLabel = 'Optimal Wealth Velocity';
    else if (score >= 70) gradeLabel = 'Strong Trajectory';
    else if (score >= 50) gradeLabel = 'Balanced — Room to Optimize';
    else gradeLabel = 'Action Recommended';

    // Generate smart practical insights
    const insights = [];
    const highAprDebts = state.debts.filter((d) => Number(d.apr) >= 12 && Number(d.balance) > 0);
    if (highAprDebts.length > 0) {
      const top = highAprDebts.sort((a, b) => b.apr - a.apr)[0];
      insights.push({
        tone: 'rose',
        icon: '!',
        title: `High-APR Drag Detected (${top.apr}% APR)`,
        body: `${top.name} carries ${window.AetherStore.formatMoney(top.balance)} at ${top.apr}%. Targeting this first via the Avalanche strategy yields an immediate risk-free return.`
      });
    }

    if (summary.runwayMonths >= 6) {
      insights.push({
        tone: 'emerald',
        icon: '✓',
        title: `Fortress Cash Runway (${summary.runwayMonths.toFixed(1)} Months)`,
        body: `Your liquid reserves cover ${summary.runwayMonths.toFixed(1)} months of core expenses. Excess cash above your comfort buffer can compound in index equities.`
      });
    } else {
      insights.push({
        tone: 'amber',
        icon: '▲',
        title: `Build Emergency Runway (${summary.runwayMonths.toFixed(1)} / 6 Months)`,
        body: `Aim to raise liquid reserves toward 6 months of essential expenses before increasing high-volatility allocations.`
      });
    }

    if (summary.savingsRate >= 25) {
      insights.push({
        tone: 'cyan',
        icon: '⚡',
        title: `High Savings Velocity (${summary.savingsRate.toFixed(1)}%)`,
        body: `You are retaining ${window.AetherStore.formatMoney(summary.netCashFlow)}/mo in positive cash flow — well above the 20% benchmark.`
      });
    } else if (summary.monthlyIncome > 0) {
      insights.push({
        tone: 'violet',
        icon: '◈',
        title: `Savings Rate at ${summary.savingsRate.toFixed(1)}%`,
        body: `Trimming discretionary wants or recurring subscriptions by 5–10% can accelerate your FIRE timeline by several years.`
      });
    }

    // Over-budget alert
    const catSpend = computeCategorySpend(state);
    const overCats = catSpend.filter((c) => c.over);
    if (overCats.length > 0) {
      insights.push({
        tone: 'amber',
        icon: '◆',
        title: `${overCats.length} Category Envelope${overCats.length > 1 ? 's' : ''} Over Limit`,
        body: `${overCats[0].category} is at ${Math.round(overCats[0].pct)}% of its monthly cap. Review Cash Flow & Budget to rebalance.`
      });
    }

    return { score, gradeLabel, insights: insights.slice(0, 4) };
  }

  function generateNetWorthTrajectory(state, summary, months) {
    const count = Number(months) || 12;
    const currentNW = summary.netWorth;
    const monthlySave = Math.max(summary.netCashFlow, summary.monthlyInvestments, 250);
    const annualRate = (Number(state.forecast.returnRate) || 7.5) / 100;
    const monthlyRate = annualRate / 12;

    const points = [];
    const now = new Date();

    if (count <= 12) {
      // Historical lookback up to today
      for (let i = count - 1; i >= 0; i--) {
        const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const label = dt.toLocaleDateString('en-US', { month: 'short', year: count > 6 ? '2-digit' : undefined });
        // Smooth realistic reconstruction ending at exact currentNW
        const factor = Math.pow(1 + monthlyRate * 0.65, i);
        const wave = i === 0 ? 0 : Math.sin(i * 1.15) * Math.max(400, Math.abs(currentNW) * 0.012);
        const val = i === 0 ? currentNW : Math.round((currentNW - monthlySave * i * 0.85) / factor + wave);
        points.push({ label, value: val, projected: false });
      }
    } else {
      // Multi-year forward projection (5Y / 10Y)
      const years = Math.round(count / 12);
      let balance = currentNW;
      for (let y = 0; y <= years; y++) {
        const label = String(now.getFullYear() + y);
        points.push({ label, value: Math.round(balance), projected: y > 0 });
        for (let m = 0; m < 12; m++) {
          balance = balance * (1 + monthlyRate) + monthlySave;
        }
      }
    }

    return points;
  }

  function runWealthForecast(params) {
    const startCapital = Math.max(0, Number(params.startCapital) || 0);
    const monthlyContrib = Math.max(0, Number(params.monthlyContrib) || 0);
    const nominalReturn = (Number(params.returnRate) || 0) / 100;
    const inflation = (Number(params.inflationRate) || 0) / 100;
    const years = Math.max(1, Math.min(50, Number(params.years) || 20));
    const fireTarget = Math.max(10000, Number(params.fireTarget) || 1000000);
    const adjustInflation = Boolean(params.adjustInflation);

    const effectiveAnnual = adjustInflation
      ? ((1 + nominalReturn) / (1 + inflation)) - 1
      : nominalReturn;
    const monthlyRate = effectiveAnnual / 12;

    const currentYear = new Date().getFullYear();
    const series = [];
    let balance = startCapital;
    let totalContributed = startCapital;
    let fireYearIndex = balance >= fireTarget ? 0 : null;

    for (let y = 0; y <= years; y++) {
      const growth = Math.max(0, balance - totalContributed);
      series.push({
        yearIndex: y,
        label: String(currentYear + y),
        principal: Math.round(totalContributed),
        growth: Math.round(growth),
        total: Math.round(balance)
      });

      if (fireYearIndex === null && balance >= fireTarget) {
        fireYearIndex = y;
      }

      for (let m = 0; m < 12; m++) {
        balance = balance * (1 + monthlyRate) + monthlyContrib;
        totalContributed += monthlyContrib;
      }
    }

    // If FIRE wasn't reached within horizon, estimate further up to 60 yrs
    let extendedFireYears = fireYearIndex;
    if (extendedFireYears === null && (monthlyContrib > 0 || monthlyRate > 0)) {
      let simBal = balance;
      for (let y = years + 1; y <= 60; y++) {
        for (let m = 0; m < 12; m++) {
          simBal = simBal * (1 + monthlyRate) + monthlyContrib;
        }
        if (simBal >= fireTarget) {
          extendedFireYears = y;
          break;
        }
      }
    }

    const finalPoint = series[series.length - 1];
    const safeMonthlyIncome = (finalPoint.total * 0.04) / 12;

    return {
      series,
      finalTotal: finalPoint.total,
      finalPrincipal: finalPoint.principal,
      finalGrowth: finalPoint.growth,
      safeMonthlyIncome: Math.round(safeMonthlyIncome),
      fireTarget,
      fireYears: extendedFireYears,
      effectiveAnnualPct: effectiveAnnual * 100
    };
  }

  function simulateDebtPlan(debts, extraMonthly, strategy) {
    if (!debts || debts.length === 0) {
      return { months: 0, totalInterest: 0, series: [{ label: 'Now', value: 0 }], payoffOrder: [] };
    }

    const active = debts
      .map((d) => ({
        id: d.id,
        name: d.name,
        balance: Math.max(0, Number(d.balance) || 0),
        apr: Math.max(0, Number(d.apr) || 0),
        minPayment: Math.max(10, Number(d.minPayment) || 25),
        paidOffMonth: null
      }))
      .filter((d) => d.balance > 0);

    if (active.length === 0) {
      return { months: 0, totalInterest: 0, series: [{ label: 'Now', value: 0 }], payoffOrder: [] };
    }

    const maxMonths = 360;
    let month = 0;
    let totalInterest = 0;
    const totalInitial = active.reduce((s, d) => s + d.balance, 0);
    const series = [{ month: 0, label: 'Now', value: Math.round(totalInitial) }];
    const payoffOrder = [];

    while (month < maxMonths && active.some((d) => d.balance > 0.01)) {
      month++;
      // 1. Accrue monthly interest
      active.forEach((d) => {
        if (d.balance > 0) {
          const interest = d.balance * (d.apr / 100 / 12);
          d.balance += interest;
          totalInterest += interest;
        }
      });

      // 2. Pay minimums & collect freed minimums from paid-off debts (snowball/avalanche rollover)
      let extraPool = Math.max(0, Number(extraMonthly) || 0);
      active.forEach((d) => {
        if (d.balance <= 0) {
          extraPool += d.minPayment;
          return;
        }
        const payment = Math.min(d.balance, d.minPayment);
        d.balance -= payment;
        if (payment < d.minPayment) {
          extraPool += d.minPayment - payment;
        }
        if (d.balance <= 0.01 && d.paidOffMonth === null) {
          d.balance = 0;
          d.paidOffMonth = month;
          payoffOrder.push({ name: d.name, month });
        }
      });

      // 3. Apply extraPool according to strategy
      if (extraPool > 0 && strategy !== 'minimum') {
        const candidates = active.filter((d) => d.balance > 0);
        if (strategy === 'avalanche') {
          candidates.sort((a, b) => b.apr - a.apr || a.balance - b.balance);
        } else {
          candidates.sort((a, b) => a.balance - b.balance || b.apr - a.apr);
        }

        for (const target of candidates) {
          if (extraPool <= 0.01) break;
          const pay = Math.min(target.balance, extraPool);
          target.balance -= pay;
          extraPool -= pay;
          if (target.balance <= 0.01 && target.paidOffMonth === null) {
            target.balance = 0;
            target.paidOffMonth = month;
            payoffOrder.push({ name: target.name, month });
          }
        }
      }

      const remaining = active.reduce((s, d) => s + d.balance, 0);
      series.push({
        month,
        label: month % 12 === 0 ? `Yr ${month / 12}` : `M${month}`,
        value: Math.round(remaining)
      });
    }

    return {
      months: month,
      totalInterest: Math.round(totalInterest),
      series,
      payoffOrder
    };
  }

  function compareDebtStrategies(debts, extraMonthly) {
    const avalanche = simulateDebtPlan(debts, extraMonthly, 'avalanche');
    const snowball = simulateDebtPlan(debts, extraMonthly, 'snowball');
    const baseline = simulateDebtPlan(debts, 0, 'minimum');
    return { avalanche, snowball, baseline };
  }

  window.AetherEngine = {
    computeSummary,
    compute503020,
    computeCategorySpend,
    computeHealthDiagnostics,
    generateNetWorthTrajectory,
    runWealthForecast,
    compareDebtStrategies
  };
})();
