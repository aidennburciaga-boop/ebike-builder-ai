/* ===== App controller ===== */

const $ = sel => document.querySelector(sel);
const $$ = sel => document.querySelectorAll(sel);

let currentInput = null;
let currentScores = null;
let currentBudget = 500;

/* ---------- Nav ---------- */
$('#navToggle').addEventListener('click', () => $('#mainNav').classList.toggle('open'));
$$('#mainNav a').forEach(a => a.addEventListener('click', () => $('#mainNav').classList.remove('open')));

/* ---------- Bike model options (from the preset catalog) ---------- */
$('#bikeModel').innerHTML = Object.entries(BIKE_PRESETS)
  .map(([key, p]) => `<option value="${key}">${p.label}</option>`)
  .join('');

/* ---------- Riding style picker ---------- */
$$('#ridingStylePicker .style-opt').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('#ridingStylePicker .style-opt').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    $('#ridingStyle').value = btn.dataset.style;
  });
});

/* ---------- Budget picker ---------- */
$$('#budgetPicker .budget-opt').forEach(btn => {
  btn.addEventListener('click', () => {
    $$('#budgetPicker .budget-opt').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentBudget = parseInt(btn.dataset.budget, 10);
    if (currentInput) renderUpgradeSections();
  });
});

/* ---------- Build full analysis (from the AI scan section) ---------- */
$('#buildAnalysisBtn').addEventListener('click', () => {
  const model = $('#bikeModel').value;
  const p = BIKE_PRESETS[model] || BIKE_PRESETS.custom;

  // Specs come from the confirmed platform preset; rider details from the panel.
  currentInput = {
    bikeModel: model,
    motorPower: p.motorPower,
    voltage: p.voltage,
    capacity: p.capacity,
    controllerAmps: p.controllerAmps,
    tireSize: p.tireSize,
    topSpeed: p.topSpeed,
    riderWeight: 175, // average rider assumption — field removed from the UI
    ridingStyle: $('#ridingStyle').value
  };

  currentScores = scoreBike(currentInput);

  // Reveal before rendering so Chart.js can measure its containers.
  const results = $('#results');
  results.classList.remove('hidden');
  results.classList.add('reveal');

  renderDashboard();
  renderUpgradeSections();
  renderCosmetics();
  document.getElementById('dashboard-section').scrollIntoView({ behavior: 'smooth' });
});

/* ---------- Dashboard ---------- */
function renderDashboard() {
  const s = currentScores;
  const modelLabel = BIKE_PRESETS[currentInput.bikeModel]?.label || 'Custom Build';
  const d = s.derived;

  $('#bikeSummaryLine').textContent =
    `${modelLabel} · ${currentInput.voltage}V ${currentInput.capacity}Ah (${(d.packWh / 1000).toFixed(1)}kWh) · ` +
    `~${(d.peakPowerW / 1000).toFixed(1)}kW peak · est. ${d.rangeMi} mi ${STYLE_LABELS[currentInput.ridingStyle].toLowerCase()} range`;

  animateNumber($('#overallScoreNum'), s.overall);
  renderOverallRing(s.overall);

  const grade = gradeFor(s.overall);
  $('#overallGrade').textContent = grade.label;

  $$('.bars-panel .score-bar').forEach(bar => {
    const metric = bar.dataset.metric;
    const val = s[metric];
    bar.querySelector('.score-bar-val').textContent = val;
    requestAnimationFrame(() => {
      bar.querySelector('.score-bar-fill').style.width = val + '%';
    });
  });

  renderRadar(s);

  $('#weaknessList').innerHTML = analyzeWeaknesses(currentInput, s).map(w => `
    <div class="weakness-item${w.positive ? ' positive' : ''}">
      <span class="weakness-icon">${w.icon}</span>
      <div><h4>${w.title}</h4><p>${w.text}</p></div>
    </div>
  `).join('');
}

function animateNumber(el, target) {
  const dur = 1000;
  const start = performance.now();
  function tick(now) {
    const t = Math.min(1, (now - start) / dur);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(target * eased);
    if (t < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

/* ---------- Upgrade plan + before/after ---------- */
let currentPlan = [];

function renderUpgradeSections() {
  const planResult = buildUpgradePlan(currentInput, currentScores, currentBudget);
  currentPlan = planResult.plan;

  $('#upgradeCards').innerHTML = currentPlan.map((u, i) => {
    const stars = '★'.repeat(Math.round(u.adjValue / 2)) + '☆'.repeat(5 - Math.round(u.adjValue / 2));
    const g = u.gains;
    return `
      <article class="upgrade-card tilt reveal" data-id="${u.id}" style="animation-delay:${i * 0.07}s">
        ${i === 0 ? '<span class="rank-badge">BEST VALUE</span>' : ''}
        <div class="upgrade-card-head">
          <h3>${u.name}</h3>
          <span class="upgrade-price">$${u.cost}</span>
        </div>
        <p class="upgrade-desc">${u.desc}</p>
        <div class="upgrade-gains">
          <div class="gain"><span class="gain-val${g.speedMph ? '' : ' zero'}">${g.speedMph ? '+' + g.speedMph + ' mph' : '—'}</span><span class="gain-label">Speed</span></div>
          <div class="gain"><span class="gain-val${g.powerW ? '' : ' zero'}">${g.powerW ? '+' + (g.powerW >= 1000 ? (g.powerW / 1000).toFixed(1) + ' kW' : g.powerW + ' W') : '—'}</span><span class="gain-label">Power</span></div>
          <div class="gain"><span class="gain-val${g.rangeMiles ? '' : ' zero'}${g.rangeMiles < 0 ? ' zero' : ''}">${g.rangeMiles ? (g.rangeMiles > 0 ? '+' : '') + g.rangeMiles + ' mi' : '—'}</span><span class="gain-label">Range</span></div>
        </div>
        <div class="upgrade-meta">
          <span class="in-plan-pill"></span>
          <span class="difficulty ${u.difficulty.toLowerCase()}">${u.difficulty} Install</span>
          <span class="value-score">Value <span class="value-stars">${stars}</span></span>
        </div>
      </article>
    `;
  }).join('') || '<p class="section-desc">No upgrades fit this budget for your build — try a higher budget.</p>';

  updateSelectedPlan();
}

/* Recompute totals + before/after from only the cards left in the plan. */
function updateSelectedPlan() {
  const cards = [...$$('#upgradeCards .upgrade-card')];
  const selectedIds = new Set(
    cards.filter(c => !c.classList.contains('deselected')).map(c => c.dataset.id)
  );
  const selected = currentPlan.filter(u => selectedIds.has(u.id));

  const totals = selected.reduce((t, u) => ({
    speedMph: t.speedMph + u.gains.speedMph,
    powerW: t.powerW + u.gains.powerW,
    rangeMiles: t.rangeMiles + u.gains.rangeMiles,
    handlingPts: t.handlingPts + (u.gains.handlingPts || 0),
    cost: t.cost + u.cost
  }), { speedMph: 0, powerW: 0, rangeMiles: 0, handlingPts: 0, cost: 0 });

  $('#upgradePlanSummary').innerHTML = `
    <div><span class="plan-stat-num">$${totals.cost.toLocaleString()}</span><span class="plan-stat-label">Total Cost</span></div>
    <div><span class="plan-stat-num">+${totals.speedMph} mph</span><span class="plan-stat-label">Est. Speed Gain</span></div>
    <div><span class="plan-stat-num">+${(totals.powerW / 1000).toFixed(1)} kW</span><span class="plan-stat-label">Est. Power Gain</span></div>
    <div><span class="plan-stat-num">${totals.rangeMiles >= 0 ? '+' : ''}${totals.rangeMiles} mi</span><span class="plan-stat-label">Est. Range Gain</span></div>
    <div><span class="plan-stat-num">${selected.length}/${currentPlan.length}</span><span class="plan-stat-label">Upgrades Picked</span></div>
  `;

  const projection = projectAfter(currentInput, currentScores, { totals });
  renderBeforeAfter(projection.compare);
  renderCompareTable(projection.compare);
}

/* Tap a card to add/remove it from the plan. */
$('#upgradeCards').addEventListener('click', e => {
  const card = e.target.closest('.upgrade-card');
  if (!card || !card.dataset.id) return;
  card.classList.toggle('deselected');
  updateSelectedPlan();
});

function renderCompareTable(compare) {
  const rows = [
    ['Top Speed', compare.topSpeed],
    ['Acceleration (power-to-weight)', compare.accel],
    ['Range', compare.range],
    ['Peak Power', compare.peakPower],
    ['Overall Rating', compare.overall]
  ];
  $('#compareTable').innerHTML = `
    <table>
      <thead><tr><th>Metric</th><th>Before</th><th>After</th><th>Change</th></tr></thead>
      <tbody>
        ${rows.map(([name, m]) => {
          const delta = +(m.after - m.before).toFixed(1);
          const cls = delta > 0 ? 'delta-up' : 'delta-flat';
          const sign = delta > 0 ? '+' : '';
          return `<tr>
            <td>${name}</td>
            <td>${m.before} ${m.unit}</td>
            <td>${m.after} ${m.unit}</td>
            <td class="${cls}">${sign}${delta} ${m.unit}</td>
          </tr>`;
        }).join('')}
      </tbody>
    </table>
  `;
}

/* ---------- Cosmetics ---------- */
function renderCosmetics() {
  const picks = buildCosmeticPlan(currentBudget);
  $('#cosmeticCards').innerHTML = picks.map((c, i) => `
    <article class="cosmetic-card tilt reveal" style="animation-delay:${i * 0.06}s">
      <div class="cosmetic-icon">${c.icon}</div>
      <h3>${c.name}</h3>
      <p>${c.desc}</p>
      <div class="cosmetic-foot">
        <span class="cosmetic-price">$${c.cost}${c.stretch ? ' · save up' : ''}</span>
        <span class="cosmetic-tag">${c.category}</span>
      </div>
    </article>
  `).join('');
}

/* ---------- Photo upload & style rating ---------- */
const dropZone = $('#dropZone');
const photoInput = $('#photoInput');
const photoPreview = $('#photoPreview');
const analyzeBtn = $('#analyzePhotoBtn');

dropZone.addEventListener('click', () => photoInput.click());
dropZone.addEventListener('dragover', e => { e.preventDefault(); dropZone.classList.add('dragover'); });
dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
dropZone.addEventListener('drop', e => {
  e.preventDefault();
  dropZone.classList.remove('dragover');
  if (e.dataTransfer.files[0]) loadPhoto(e.dataTransfer.files[0]);
});
photoInput.addEventListener('change', () => {
  if (photoInput.files[0]) loadPhoto(photoInput.files[0]);
});

function loadPhoto(file) {
  if (!file.type.startsWith('image/')) return;
  const url = URL.createObjectURL(file);
  photoPreview.src = url;
  photoPreview.classList.remove('hidden');
  $('#dropZoneEmpty').classList.add('hidden');
  analyzeBtn.disabled = false;
}

analyzeBtn.addEventListener('click', () => {
  analyzeBtn.disabled = true;
  analyzeBtn.textContent = 'Analyzing…';

  // Brief delay so the "AI analysis" moment reads intentionally.
  setTimeout(() => {
    const scores = rateStyle(photoPreview);
    $('#styleChartBox').classList.remove('hidden');
    renderStyleRadar(scores);

    const rows = [
      ['Appearance', scores.appearance],
      ['Customization', scores.customization],
      ['Color Scheme', scores.colorScheme],
      ['Cleanliness', scores.cleanliness],
      ['Uniqueness', scores.uniqueness]
    ];
    $('#styleScoreList').innerHTML = rows.map(([name, val]) => `
      <div class="style-score-row">
        <span class="style-score-name">${name}</span>
        <div class="score-bar-track"><div class="score-bar-fill" style="width:${val}%"></div></div>
        <span class="style-score-num">${val}</span>
      </div>
    `).join('') + `
      <div class="style-verdict"><strong>Style Score: ${scores.overall}/100.</strong> ${styleVerdict(scores)}</div>
      <div class="post-score">
        <input type="text" id="riderName" maxlength="24" placeholder="Your rider name" />
        <button type="button" id="postScoreBtn" class="btn btn-primary">🏆 Post to Leaderboard</button>
      </div>
      <div id="postScoreStatus"></div>
    `;

    // leaderboard.js reads this when the user posts their score
    window.lastStyleScores = scores;

    analyzeBtn.textContent = 'Re-Analyze Style';
    analyzeBtn.disabled = false;
  }, 700);
});

/* ---------- Initial state ---------- */
$('#styleScoreList').innerHTML =
  '<p class="style-placeholder">Upload a photo and hit <strong>Analyze Style</strong> to see your ratings.</p>';
