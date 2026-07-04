/* ===== Upgrade plan generator =====
 * Greedy knapsack over the catalog: filter by fitment + riding style,
 * rank by value-per-dollar for this bike's weaknesses, fill the budget.
 */

function relevanceBoost(upg, scores) {
  // Upgrades that fix this bike's weakest metrics get a value boost.
  let boost = 0;
  if (upg.powerGain > 0.05 && scores.power < 65) boost += 2;
  if (upg.speedGain > 0.05 && scores.speed < 65) boost += 2;
  if (upg.rangeGain > 0.1 && scores.range < 60) boost += 2.5;
  if ((upg.handlingGain || 0) > 0 && scores.handling < 65) boost += 2;
  return boost;
}

function estimateGains(upg, input, scores) {
  const speedMph = Math.round(input.topSpeed * upg.speedGain);
  const powerW = Math.round(scores.derived.peakPowerW * upg.powerGain);
  const rangeMiles = Math.round(scores.derived.rangeMi * upg.rangeGain);
  return { speedMph, powerW, rangeMiles, handlingPts: upg.handlingGain || 0 };
}

function buildUpgradePlan(input, scores, budget) {
  const cap = budget >= 2000 ? 3500 : budget;
  const maxItems = budget <= 250 ? 4 : budget <= 500 ? 5 : budget <= 1000 ? 6 : 8;

  // Square-root cost density softens the cheap-item bias so big-ticket
  // unlocks (battery, controller, voltage) compete on large budgets.
  const candidates = UPGRADE_CATALOG
    .filter(u => u.styles.includes(input.ridingStyle))
    .filter(u => !u.requires || u.requires(input))
    .filter(u => u.cost <= cap)
    .map(u => {
      const adjValue = Math.min(10, u.value + relevanceBoost(u, scores));
      return { ...u, adjValue, gains: estimateGains(u, input, scores) };
    })
    .sort((a, b) => b.adjValue / Math.sqrt(b.cost) - a.adjValue / Math.sqrt(a.cost));

  const plan = [];
  let spent = 0;
  for (const u of candidates) {
    if (plan.length >= maxItems) break;
    if (spent + u.cost <= cap) {
      plan.push(u);
      spent += u.cost;
    }
  }

  // Order the final plan by impact (adjusted value), not cost efficiency.
  plan.sort((a, b) => b.adjValue - a.adjValue);

  const totals = plan.reduce((t, u) => ({
    speedMph: t.speedMph + u.gains.speedMph,
    powerW: t.powerW + u.gains.powerW,
    rangeMiles: t.rangeMiles + u.gains.rangeMiles,
    handlingPts: t.handlingPts + u.gains.handlingPts,
    cost: t.cost + u.cost
  }), { speedMph: 0, powerW: 0, rangeMiles: 0, handlingPts: 0, cost: 0 });

  return { plan, totals, spent };
}

/* Projected post-upgrade scores for the before/after comparison. */
function projectAfter(input, scores, planResult) {
  const t = planResult.totals;
  const after = { ...input };
  after.topSpeed = input.topSpeed + t.speedMph;

  // Approximate the new electrical peak by scaling controller amps.
  const newPeakW = scores.derived.peakPowerW + t.powerW;
  after.controllerAmps = Math.round(newPeakW / input.voltage);

  // Range gain modeled as extra effective capacity.
  const newRangeMi = Math.max(5, scores.derived.rangeMi + t.rangeMiles);
  after.capacity = (newRangeMi * STYLE_CONSUMPTION[input.ridingStyle]) / input.voltage;

  const afterScores = scoreBike(after);
  afterScores.handling = Math.min(100, afterScores.handling + t.handlingPts);

  const w = STYLE_WEIGHTS[input.ridingStyle];
  afterScores.overall = Math.round(
    afterScores.power * w.power + afterScores.speed * w.speed +
    afterScores.range * w.range + afterScores.handling * w.handling
  );

  // 0-60ft-style acceleration proxy from power-to-weight (higher = quicker).
  const accelBefore = Math.round(scores.derived.peakPowerW / input.riderWeight);
  const accelAfter = Math.round(newPeakW / input.riderWeight);

  return {
    afterScores,
    compare: {
      topSpeed: { before: input.topSpeed, after: after.topSpeed, unit: 'mph' },
      accel: { before: accelBefore, after: accelAfter, unit: 'W/lb' },
      range: { before: scores.derived.rangeMi, after: newRangeMi, unit: 'mi' },
      peakPower: {
        before: +(scores.derived.peakPowerW / 1000).toFixed(1),
        after: +(newPeakW / 1000).toFixed(1), unit: 'kW'
      },
      overall: { before: scores.overall, after: afterScores.overall, unit: '/100' }
    }
  };
}

function buildCosmeticPlan(budget) {
  const cap = budget >= 2000 ? 3000 : budget;
  const affordable = COSMETIC_CATALOG.filter(c => c.cost <= cap)
    .sort((a, b) => a.cost - b.cost);

  const picks = [];
  let spent = 0;
  for (const c of affordable) {
    if (spent + c.cost <= cap) {
      picks.push(c);
      spent += c.cost;
    }
  }
  // Show at least the 3 cheapest as "save up for" ideas if budget is tiny.
  if (picks.length < 3) {
    for (const c of affordable) {
      if (!picks.includes(c) && picks.length < 3) picks.push({ ...c, stretch: true });
    }
    if (picks.length < 3) {
      for (const c of COSMETIC_CATALOG.slice().sort((a, b) => a.cost - b.cost)) {
        if (!picks.some(p => p.id === c.id) && picks.length < 3) picks.push({ ...c, stretch: true });
      }
    }
  }
  return picks.slice(0, 8);
}
