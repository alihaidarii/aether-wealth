/* ==========================================================================
   AETHER // High-DPI Interactive Canvas Charts (Zero Dependencies)
   ========================================================================== */

(function () {
  const hoverState = new WeakMap();

  function getThemeColors() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    return {
      isLight,
      grid: isLight ? 'rgba(15, 23, 42, 0.08)' : 'rgba(148, 163, 184, 0.11)',
      text: isLight ? '#475569' : '#94a3b8',
      crosshair: isLight ? 'rgba(8, 145, 178, 0.45)' : 'rgba(34, 211, 238, 0.48)',
      bgDot: isLight ? '#ffffff' : '#060912'
    };
  }

  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(240, Math.round(rect.width));
    const height = Math.max(160, Math.round(rect.height));
    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    return { ctx, width, height };
  }

  function drawSmoothPath(ctx, coords) {
    if (coords.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(coords[0].x, coords[0].y);
    if (coords.length === 1) return;
    for (let i = 0; i < coords.length - 1; i++) {
      const p0 = coords[i];
      const p1 = coords[i + 1];
      const mx = (p0.x + p1.x) / 2;
      ctx.bezierCurveTo(mx, p0.y, mx, p1.y, p1.x, p1.y);
    }
  }

  function bindHover(canvas, tooltipEl, renderer) {
    hoverState.set(canvas, { renderer, hoverIndex: -1 });
    if (canvas.dataset.chartBound === '1') return;
    canvas.dataset.chartBound = '1';

    canvas.addEventListener('mousemove', (e) => {
      const entry = hoverState.get(canvas);
      if (!entry) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      entry.renderer(x, y, true);
    });

    canvas.addEventListener('mouseleave', () => {
      const entry = hoverState.get(canvas);
      if (!entry) return;
      if (tooltipEl) tooltipEl.hidden = true;
      entry.renderer(null, null, false);
    });
  }

  function positionTooltip(tooltipEl, canvasWidth, x, y) {
    if (!tooltipEl) return;
    tooltipEl.hidden = false;
    const tipW = tooltipEl.offsetWidth || 170;
    const left = x + 16 + tipW > canvasWidth ? Math.max(8, x - tipW - 14) : x + 14;
    const top = Math.max(8, y - 24);
    tooltipEl.style.left = `${left}px`;
    tooltipEl.style.top = `${top}px`;
  }

  /* ------------------------------------------------------------------------
     1. Net Worth Trajectory Area Chart
     ------------------------------------------------------------------------ */
  function drawTrajectoryChart(canvas, tooltipEl, points) {
    if (!canvas || !points || points.length === 0) return;

    const render = (mouseX, mouseY, isHovering) => {
      const { ctx, width, height } = setupCanvas(canvas);
      const colors = getThemeColors();
      const pad = { top: 22, right: 18, bottom: 32, left: 62 };
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;

      const values = points.map((p) => p.value);
      let minVal = Math.min(...values);
      let maxVal = Math.max(...values);
      if (minVal === maxVal) {
        minVal -= 1000;
        maxVal += 1000;
      }
      const span = maxVal - minVal;
      minVal = minVal - span * 0.14;
      maxVal = maxVal + span * 0.12;

      const toX = (i) => pad.left + (points.length === 1 ? plotW / 2 : (i / (points.length - 1)) * plotW);
      const toY = (v) => pad.top + plotH - ((v - minVal) / (maxVal - minVal)) * plotH;

      // Grid lines & Y-axis labels
      const ticks = 4;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let t = 0; t <= ticks; t++) {
        const val = minVal + ((maxVal - minVal) * t) / ticks;
        const y = toY(val);
        ctx.strokeStyle = colors.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(width - pad.right, y);
        ctx.stroke();

        ctx.fillStyle = colors.text;
        ctx.fillText(window.AetherStore.formatCompact(val), pad.left - 10, y);
      }

      const coords = points.map((p, i) => ({ x: toX(i), y: toY(p.value), point: p }));

      // Area fill
      const areaGrad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
      areaGrad.addColorStop(0, 'rgba(34, 211, 238, 0.32)');
      areaGrad.addColorStop(0.65, 'rgba(139, 92, 246, 0.09)');
      areaGrad.addColorStop(1, 'rgba(34, 211, 238, 0.0)');

      drawSmoothPath(ctx, coords);
      ctx.lineTo(coords[coords.length - 1].x, pad.top + plotH);
      ctx.lineTo(coords[0].x, pad.top + plotH);
      ctx.closePath();
      ctx.fillStyle = areaGrad;
      ctx.fill();

      // Main luminous stroke
      const lineGrad = ctx.createLinearGradient(pad.left, 0, width - pad.right, 0);
      lineGrad.addColorStop(0, '#8b5cf6');
      lineGrad.addColorStop(0.5, '#22d3ee');
      lineGrad.addColorStop(1, '#10b981');

      ctx.save();
      ctx.shadowColor = 'rgba(34, 211, 238, 0.45)';
      ctx.shadowBlur = 12;
      drawSmoothPath(ctx, coords);
      ctx.strokeStyle = lineGrad;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();

      // X-axis labels
      ctx.fillStyle = colors.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const step = Math.max(1, Math.ceil(points.length / 7));
      coords.forEach((c, idx) => {
        if (idx % step === 0 || idx === coords.length - 1) {
          ctx.fillText(c.point.label, c.x, pad.top + plotH + 10);
        }
      });

      // Hover state
      if (isHovering && mouseX !== null) {
        let closestIdx = 0;
        let minDist = Infinity;
        coords.forEach((c, idx) => {
          const dist = Math.abs(c.x - mouseX);
          if (dist < minDist) {
            minDist = dist;
            closestIdx = idx;
          }
        });
        const active = coords[closestIdx];

        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = colors.crosshair;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(active.x, pad.top);
        ctx.lineTo(active.x, pad.top + plotH);
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        ctx.arc(active.x, active.y, 7, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(34, 211, 238, 0.25)';
        ctx.fill();

        ctx.beginPath();
        ctx.arc(active.x, active.y, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#22d3ee';
        ctx.fill();
        ctx.strokeStyle = colors.bgDot;
        ctx.lineWidth = 2;
        ctx.stroke();

        if (tooltipEl) {
          const modeLabel = active.point.projected ? 'Projected Net Worth' : 'Estimated Net Worth';
          tooltipEl.innerHTML = `
            <div class="tooltip-title">${active.point.label}</div>
            <div class="tooltip-row">
              <span><span class="tooltip-dot" style="background:#22d3ee"></span>${modeLabel}</span>
              <strong class="mono">${window.AetherStore.formatMoney(active.point.value)}</strong>
            </div>
          `;
          positionTooltip(tooltipEl, width, active.x, active.y);
        }
      }
    };

    bindHover(canvas, tooltipEl, render);
    render(null, null, false);
  }

  /* ------------------------------------------------------------------------
     2. Asset Allocation Donut Chart
     ------------------------------------------------------------------------ */
  function drawDonutChart(canvas, items) {
    if (!canvas) return;
    const { ctx, width, height } = setupCanvas(canvas);
    const cx = width / 2;
    const cy = height / 2;
    const radius = Math.min(cx, cy) - 12;
    const thickness = 18;

    const total = (items || []).reduce((s, it) => s + (Number(it.value) || 0), 0);

    // Base track ring
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = thickness;
    ctx.stroke();

    if (total <= 0) return;

    let startAngle = -Math.PI / 2;
    const gap = items.length > 1 ? 0.04 : 0;

    items.forEach((item) => {
      const share = item.value / total;
      const sweep = Math.max(0.02, share * Math.PI * 2 - gap);
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAngle, startAngle + sweep);
      ctx.strokeStyle = item.color || '#22d3ee';
      ctx.lineWidth = thickness;
      ctx.lineCap = 'round';
      ctx.shadowColor = item.color || '#22d3ee';
      ctx.shadowBlur = 10;
      ctx.stroke();
      ctx.restore();
      startAngle += share * Math.PI * 2;
    });
  }

  /* ------------------------------------------------------------------------
     3. Wealth Forecast Stacked Compounding Chart + FIRE Target Line
     ------------------------------------------------------------------------ */
  function drawForecastChart(canvas, tooltipEl, result) {
    if (!canvas || !result || !result.series || result.series.length === 0) return;
    const series = result.series;

    const render = (mouseX, mouseY, isHovering) => {
      const { ctx, width, height } = setupCanvas(canvas);
      const colors = getThemeColors();
      const pad = { top: 24, right: 20, bottom: 32, left: 66 };
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;

      const maxSeries = Math.max(...series.map((s) => s.total), result.fireTarget * 1.05, 10000);
      const maxVal = maxSeries * 1.08;

      const toX = (i) => pad.left + (series.length === 1 ? plotW / 2 : (i / (series.length - 1)) * plotW);
      const toY = (v) => pad.top + plotH - (v / maxVal) * plotH;

      // Grid & Y labels
      const ticks = 4;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let t = 0; t <= ticks; t++) {
        const val = (maxVal * t) / ticks;
        const y = toY(val);
        ctx.strokeStyle = colors.grid;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(width - pad.right, y);
        ctx.stroke();

        ctx.fillStyle = colors.text;
        ctx.fillText(window.AetherStore.formatCompact(val), pad.left - 10, y);
      }

      const totalCoords = series.map((s, i) => ({ x: toX(i), y: toY(s.total), item: s }));
      const principalCoords = series.map((s, i) => ({ x: toX(i), y: toY(s.principal), item: s }));

      // Total wealth gradient fill (compound growth zone)
      const growthGrad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
      growthGrad.addColorStop(0, 'rgba(16, 185, 129, 0.34)');
      growthGrad.addColorStop(0.6, 'rgba(34, 211, 238, 0.14)');
      growthGrad.addColorStop(1, 'rgba(34, 211, 238, 0.02)');

      drawSmoothPath(ctx, totalCoords);
      ctx.lineTo(totalCoords[totalCoords.length - 1].x, pad.top + plotH);
      ctx.lineTo(totalCoords[0].x, pad.top + plotH);
      ctx.closePath();
      ctx.fillStyle = growthGrad;
      ctx.fill();

      // Principal contributed area fill
      const prinGrad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
      prinGrad.addColorStop(0, 'rgba(139, 92, 246, 0.32)');
      prinGrad.addColorStop(1, 'rgba(139, 92, 246, 0.04)');

      drawSmoothPath(ctx, principalCoords);
      ctx.lineTo(principalCoords[principalCoords.length - 1].x, pad.top + plotH);
      ctx.lineTo(principalCoords[0].x, pad.top + plotH);
      ctx.closePath();
      ctx.fillStyle = prinGrad;
      ctx.fill();

      // Principal stroke
      drawSmoothPath(ctx, principalCoords);
      ctx.strokeStyle = '#8b5cf6';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Total wealth luminous stroke
      ctx.save();
      ctx.shadowColor = 'rgba(16, 185, 129, 0.45)';
      ctx.shadowBlur = 12;
      drawSmoothPath(ctx, totalCoords);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();

      // FIRE Target horizontal dashed line
      if (result.fireTarget <= maxVal) {
        const fireY = toY(result.fireTarget);
        ctx.save();
        ctx.setLineDash([6, 5]);
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(pad.left, fireY);
        ctx.lineTo(width - pad.right, fireY);
        ctx.stroke();
        ctx.restore();

        // Label badge
        const badgeText = `FIRE TARGET ${window.AetherStore.formatCompact(result.fireTarget)}`;
        ctx.font = '600 10px "JetBrains Mono", monospace';
        const tw = ctx.measureText(badgeText).width + 14;
        ctx.fillStyle = 'rgba(245, 158, 11, 0.18)';
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        const badgeY = Math.max(pad.top + 2, fireY - 22);
        if (typeof ctx.roundRect === 'function') {
          ctx.roundRect(pad.left + 8, badgeY, tw, 18, 6);
        } else {
          ctx.rect(pad.left + 8, badgeY, tw, 18);
        }
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#f59e0b';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(badgeText, pad.left + 15, Math.max(pad.top + 11, fireY - 13));
      }

      // X-axis labels
      ctx.fillStyle = colors.text;
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const step = Math.max(1, Math.ceil(series.length / 8));
      totalCoords.forEach((c, idx) => {
        if (idx % step === 0 || idx === totalCoords.length - 1) {
          ctx.fillText(c.item.label, c.x, pad.top + plotH + 10);
        }
      });

      // Interactive hover tooltip
      if (isHovering && mouseX !== null) {
        let closestIdx = 0;
        let minDist = Infinity;
        totalCoords.forEach((c, idx) => {
          const dist = Math.abs(c.x - mouseX);
          if (dist < minDist) {
            minDist = dist;
            closestIdx = idx;
          }
        });
        const actTotal = totalCoords[closestIdx];
        const actPrin = principalCoords[closestIdx];
        const item = actTotal.item;

        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = colors.crosshair;
        ctx.beginPath();
        ctx.moveTo(actTotal.x, pad.top);
        ctx.lineTo(actTotal.x, pad.top + plotH);
        ctx.stroke();
        ctx.restore();

        [
          { c: actTotal, color: '#22d3ee' },
          { c: actPrin, color: '#8b5cf6' }
        ].forEach(({ c, color }) => {
          ctx.beginPath();
          ctx.arc(c.x, c.y, 4.5, 0, Math.PI * 2);
          ctx.fillStyle = color;
          ctx.fill();
          ctx.strokeStyle = colors.bgDot;
          ctx.lineWidth = 2;
          ctx.stroke();
        });

        if (tooltipEl) {
          tooltipEl.innerHTML = `
            <div class="tooltip-title">Year ${item.label} (+${item.yearIndex} yrs)</div>
            <div class="tooltip-row">
              <span><span class="tooltip-dot" style="background:#22d3ee"></span>Total Value</span>
              <strong class="mono">${window.AetherStore.formatMoney(item.total)}</strong>
            </div>
            <div class="tooltip-row">
              <span><span class="tooltip-dot" style="background:#10b981"></span>Compound Growth</span>
              <strong class="mono">${window.AetherStore.formatMoney(item.growth)}</strong>
            </div>
            <div class="tooltip-row">
              <span><span class="tooltip-dot" style="background:#8b5cf6"></span>Contributed</span>
              <strong class="mono">${window.AetherStore.formatMoney(item.principal)}</strong>
            </div>
          `;
          positionTooltip(tooltipEl, width, actTotal.x, actTotal.y);
        }
      }
    };

    bindHover(canvas, tooltipEl, render);
    render(null, null, false);
  }

  /* ------------------------------------------------------------------------
     4. Debt Payoff Comparison Chart (Active Plan vs Minimum-Only)
     ------------------------------------------------------------------------ */
  function drawDebtChart(canvas, tooltipEl, comparison, activeStrategy) {
    if (!canvas || !comparison) return;
    const plan = activeStrategy === 'snowball' ? comparison.snowball : comparison.avalanche;
    const base = comparison.baseline;
    const maxLen = Math.max(plan.series.length, base.series.length);

    if (maxLen <= 1) {
      const { ctx, width, height } = setupCanvas(canvas);
      ctx.fillStyle = getThemeColors().text;
      ctx.font = '13px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Debt-free! Add liabilities to simulate payoff strategies.', width / 2, height / 2);
      return;
    }

    const render = (mouseX, mouseY, isHovering) => {
      const { ctx, width, height } = setupCanvas(canvas);
      const colors = getThemeColors();
      const pad = { top: 20, right: 18, bottom: 30, left: 60 };
      const plotW = width - pad.left - pad.right;
      const plotH = height - pad.top - pad.bottom;

      const maxVal = Math.max(base.series[0]?.value || 1000, 1000) * 1.08;
      const toX = (m) => pad.left + (m / Math.max(1, maxLen - 1)) * plotW;
      const toY = (v) => pad.top + plotH - (v / maxVal) * plotH;

      // Grid
      ctx.font = '11px "JetBrains Mono", monospace';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      for (let t = 0; t <= 3; t++) {
        const val = (maxVal * t) / 3;
        const y = toY(val);
        ctx.strokeStyle = colors.grid;
        ctx.beginPath();
        ctx.moveTo(pad.left, y);
        ctx.lineTo(width - pad.right, y);
        ctx.stroke();
        ctx.fillStyle = colors.text;
        ctx.fillText(window.AetherStore.formatCompact(val), pad.left - 8, y);
      }

      const baseCoords = base.series.map((s, i) => ({ x: toX(i), y: toY(s.value), item: s }));
      const planCoords = plan.series.map((s, i) => ({ x: toX(i), y: toY(s.value), item: s }));

      // Minimum baseline dashed line
      ctx.save();
      ctx.setLineDash([5, 5]);
      drawSmoothPath(ctx, baseCoords);
      ctx.strokeStyle = 'rgba(244, 63, 94, 0.72)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();

      // Accelerated plan area & curve
      const grad = ctx.createLinearGradient(0, pad.top, 0, pad.top + plotH);
      grad.addColorStop(0, 'rgba(16, 185, 129, 0.28)');
      grad.addColorStop(1, 'rgba(16, 185, 129, 0.0)');

      drawSmoothPath(ctx, planCoords);
      ctx.lineTo(planCoords[planCoords.length - 1].x, pad.top + plotH);
      ctx.lineTo(planCoords[0].x, pad.top + plotH);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      ctx.save();
      ctx.shadowColor = 'rgba(16, 185, 129, 0.45)';
      ctx.shadowBlur = 10;
      drawSmoothPath(ctx, planCoords);
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 2.6;
      ctx.stroke();
      ctx.restore();

      // X-axis labels
      ctx.fillStyle = colors.text;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const step = Math.max(1, Math.ceil(maxLen / 6));
      for (let i = 0; i < maxLen; i += step) {
        ctx.fillText(i === 0 ? 'Now' : `M${i}`, toX(i), pad.top + plotH + 9);
      }

      if (isHovering && mouseX !== null) {
        const ratio = Math.max(0, Math.min(1, (mouseX - pad.left) / plotW));
        const idx = Math.round(ratio * (maxLen - 1));
        const x = toX(idx);
        const planVal = plan.series[idx]?.value ?? 0;
        const baseVal = base.series[idx]?.value ?? 0;

        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = colors.crosshair;
        ctx.beginPath();
        ctx.moveTo(x, pad.top);
        ctx.lineTo(x, pad.top + plotH);
        ctx.stroke();
        ctx.restore();

        if (tooltipEl) {
          tooltipEl.innerHTML = `
            <div class="tooltip-title">Month ${idx}</div>
            <div class="tooltip-row">
              <span><span class="tooltip-dot" style="background:#10b981"></span>${activeStrategy === 'snowball' ? 'Snowball' : 'Avalanche'}</span>
              <strong class="mono">${window.AetherStore.formatMoney(planVal)}</strong>
            </div>
            <div class="tooltip-row">
              <span><span class="tooltip-dot" style="background:#f43f5e"></span>Minimum Only</span>
              <strong class="mono">${window.AetherStore.formatMoney(baseVal)}</strong>
            </div>
          `;
          positionTooltip(tooltipEl, width, x, toY(planVal));
        }
      }
    };

    bindHover(canvas, tooltipEl, render);
    render(null, null, false);
  }

  window.AetherCharts = {
    drawTrajectoryChart,
    drawDonutChart,
    drawForecastChart,
    drawDebtChart
  };
})();
