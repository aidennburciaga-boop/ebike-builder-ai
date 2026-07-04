/* ===== AI Part Finder =====
 * Photo in → animated scan → "what part do you want?" → routes the user
 * to the right section of the site and an online search for their bike.
 */

const PARTS = [
  { id: 'controller', icon: '⚡', label: 'Controller', type: 'performance', query: 'controller upgrade',
    blurb: 'The controller is the #1 power unlock. Your upgrade plan ranks the best options for your setup.' },
  { id: 'battery', icon: '🔋', label: 'Battery', type: 'performance', query: 'battery upgrade high capacity',
    blurb: 'More capacity means more range and less voltage sag — the upgrade that pays off every ride.' },
  { id: 'motor', icon: '🌀', label: 'Motor', type: 'performance', query: 'performance motor upgrade',
    blurb: 'A bigger motor gives you thermal headroom and raw power. Pair it with a controller for full effect.' },
  { id: 'tires', icon: '🛞', label: 'Tires', type: 'performance', query: 'tires',
    blurb: 'Rubber is the cheapest handling transformation there is — street or knobby, matched to how you ride.' },
  { id: 'brakes', icon: '🛑', label: 'Brakes', type: 'performance', query: 'brake upgrade 4 piston',
    blurb: 'Fast bikes need to stop harder. Big rotors and 4-piston calipers are the safety upgrade that feels like a performance one.' },
  { id: 'suspension', icon: '🔩', label: 'Suspension', type: 'performance', query: 'suspension fork shock upgrade',
    blurb: 'Proper damping sprung for your weight changes the whole character of the bike.' },
  { id: 'sprocket', icon: '⚙️', label: 'Chain & Sprocket', type: 'performance', query: 'sprocket chain kit',
    blurb: 'Gearing is the $55 top-speed hack. Smaller rear sprocket for mph, bigger for hit.' },
  { id: 'lighting', icon: '💡', label: 'Lighting', type: 'cosmetic', query: 'led light kit',
    blurb: 'Underglow, headlights, wheel lights — the fastest way to make the bike unmistakably yours.' },
  { id: 'graphics', icon: '🎨', label: 'Graphics', type: 'cosmetic', query: 'graphics kit',
    blurb: 'A full graphics kit is the biggest visual transformation per dollar you can buy.' },
  { id: 'handlebars', icon: '🎛️', label: 'Handlebars', type: 'cosmetic', query: 'handlebars pro taper',
    blurb: 'Tapered bars, fresh grips, CNC levers — sharper cockpit feel and a more aggressive stance.' },
  { id: 'seat', icon: '🪑', label: 'Seat', type: 'cosmetic', query: 'seat upgrade',
    blurb: 'A gripper seat locks you in under acceleration and cleans up the whole profile.' },
  { id: 'wheels', icon: '⭕', label: 'Wheels', type: 'cosmetic', query: 'wheel set anodized',
    blurb: 'Anodized hubs and rims with fresh spokes — instant factory-race look.' }
];

const HUE_NAMES = ['red', 'orange', 'yellow', 'lime', 'green', 'teal', 'cyan', 'sky blue', 'blue', 'purple', 'magenta', 'pink'];

const finderPreview = document.getElementById('finderPreview');
const finderScanBtn = document.getElementById('finderScanBtn');
const finderZone = document.getElementById('finderZone');
const finderInput = document.getElementById('finderInput');
const finderCameraInput = document.getElementById('finderCameraInput');

finderZone.addEventListener('click', () => finderInput.click());
finderZone.addEventListener('dragover', e => { e.preventDefault(); finderZone.classList.add('dragover'); });
finderZone.addEventListener('dragleave', () => finderZone.classList.remove('dragover'));
finderZone.addEventListener('drop', e => {
  e.preventDefault();
  finderZone.classList.remove('dragover');
  if (e.dataTransfer.files[0]) loadFinderPhoto(e.dataTransfer.files[0]);
});
finderInput.addEventListener('change', () => {
  if (finderInput.files[0]) loadFinderPhoto(finderInput.files[0]);
});

// Opens the device camera on mobile (capture attribute); file picker on desktop.
document.getElementById('finderCameraBtn').addEventListener('click', () => finderCameraInput.click());
finderCameraInput.addEventListener('change', () => {
  if (finderCameraInput.files[0]) loadFinderPhoto(finderCameraInput.files[0]);
});

function loadFinderPhoto(file) {
  if (!file.type.startsWith('image/')) return;
  finderPreview.src = URL.createObjectURL(file);
  finderPreview.classList.remove('hidden');
  document.getElementById('finderZoneEmpty').classList.add('hidden');
  finderScanBtn.disabled = false;
}

finderScanBtn.addEventListener('click', () => {
  finderScanBtn.disabled = true;
  document.getElementById('scanOverlay').classList.remove('hidden');
  document.getElementById('finderIdle').classList.add('hidden');
  document.getElementById('finderFlow').classList.add('hidden');
  document.getElementById('partResult').innerHTML = '';

  // Real identification runs while the scan animation plays.
  const matching = identifyBike(finderPreview).catch(() => null);
  const minAnimation = new Promise(res => setTimeout(res, 2200));

  Promise.all([matching, minAnimation]).then(([matches]) => {
    window.bikeMatches = matches;
    if (matches && matches.length && BIKE_PRESETS[matches[0].key]) {
      document.getElementById('bikeModel').value = matches[0].key;
    }
    document.getElementById('scanOverlay').classList.add('hidden');
    showFinderResults();
    finderScanBtn.textContent = '⚡ Re-Scan';
    finderScanBtn.disabled = false;
  });
});

function describeScan() {
  // Real pixel stats from the photo (analyzeImagePixels lives in styleRating.js).
  const px = analyzeImagePixels(finderPreview);
  const finish = px.meanL < 0.35 ? 'Dark, murdered-out finish'
    : px.meanL > 0.65 ? 'Bright, clean finish'
    : 'Balanced finish';
  const color = px.meanSat < 0.15
    ? 'stealth mono palette'
    : `${HUE_NAMES[px.dominantHue]} accents`;
  const modelSel = document.getElementById('bikeModel');
  const model = BIKE_PRESETS[modelSel.value]?.label || 'Custom Build';
  return { model, finish, color };
}

function renderDetected() {
  const scan = describeScan();
  const matches = window.bikeMatches;
  const sel = document.getElementById('bikeModel');
  let head, idLine, altHtml = '';

  if (matches && matches.length) {
    const current = matches.find(m => m.key === sel.value) || matches[0];
    head = '✔ BIKE IDENTIFIED';
    idLine = `<strong>${current.label}</strong> · ${current.confidence}% match · ${scan.finish} · ${scan.color}`;
    const alts = matches.filter(m => m.key !== sel.value).slice(0, 2);
    altHtml = `
      <div class="alt-guesses">
        <span class="alt-label">Not it?</span>
        ${alts.map(a => `<button type="button" class="alt-chip" data-key="${a.key}">${a.label} · ${a.confidence}%</button>`).join('')}
        <button type="button" class="alt-chip" data-reveal>Other bike…</button>
      </div>`;
  } else {
    head = '✔ SCAN COMPLETE';
    idLine = `<strong>${scan.model}</strong> · ${scan.finish} · ${scan.color}`;
    // Identification unavailable (offline?) — fall back to manual choice.
    document.getElementById('modelFieldWrap').classList.remove('hidden');
  }

  document.getElementById('finderDetected').innerHTML = `
    <span class="detected-check">${head}</span>
    <p>${idLine}</p>
    ${altHtml}
  `;

  document.querySelectorAll('.alt-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      if (chip.hasAttribute('data-reveal')) {
        document.getElementById('modelFieldWrap').classList.remove('hidden');
        document.getElementById('bikeModel').focus();
        return;
      }
      sel.value = chip.dataset.key;
      renderDetected();
    });
  });
}

function showFinderResults() {
  renderDetected();

  document.getElementById('partChips').innerHTML = PARTS.map((p, i) => `
    <button type="button" class="part-chip pop-in" style="animation-delay:${i * 0.05}s" data-part="${p.id}">
      <span class="part-chip-icon">${p.icon}</span>${p.label}
    </button>
  `).join('');

  document.querySelectorAll('.part-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.part-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      showPartResult(chip.dataset.part);
    });
  });

  const flow = document.getElementById('finderFlow');
  flow.classList.remove('hidden');
  flow.classList.add('reveal');

  // Feed the same photo into the Style Rating section (step 04).
  const stylePhoto = document.getElementById('photoPreview');
  stylePhoto.src = finderPreview.src;
  stylePhoto.classList.remove('hidden');
  document.getElementById('dropZoneEmpty').classList.add('hidden');
  document.getElementById('analyzePhotoBtn').disabled = false;
}

// Keep the detected line in sync when the user corrects the model.
document.getElementById('bikeModel').addEventListener('change', () => {
  if (!document.getElementById('finderFlow').classList.contains('hidden') && finderPreview.src) {
    renderDetected();
  }
});

// Warm up the classifier in the background so the first scan is fast.
ensureBikeId();

function showPartResult(partId) {
  const part = PARTS.find(p => p.id === partId);
  const modelSel = document.getElementById('bikeModel');
  const model = BIKE_PRESETS[modelSel.value]?.label || 'Custom Build';
  const isCustom = modelSel.value === 'custom';
  const searchQ = encodeURIComponent(`${isCustom ? 'electric dirt bike' : model} ${part.query}`);
  const resultsVisible = !document.getElementById('results').classList.contains('hidden');

  // If the full analysis hasn't been built yet, the primary action builds it.
  const primaryAction = resultsVisible
    ? `onclick="goToSection('${part.type === 'performance' ? 'upgrade-section' : 'cosmetic-section'}')"`
    : `onclick="document.getElementById('buildAnalysisBtn').click()"`;
  const primaryLabel = resultsVisible
    ? (part.type === 'performance' ? 'Take Me to My Upgrade Plan' : 'Take Me to Cosmetic Upgrades')
    : 'Build My Full Plan First';

  document.getElementById('partResult').innerHTML = `
    <div class="part-result-card tilt slide-in">
      <div class="part-result-head">
        <span class="part-result-icon">${part.icon}</span>
        <h4>${part.label} for your ${model}</h4>
      </div>
      <p>${part.blurb}</p>
      <div class="part-result-actions">
        <button type="button" class="btn btn-primary" ${primaryAction}>${primaryLabel} ➜</button>
        <a class="btn btn-ghost" href="https://www.google.com/search?q=${searchQ}" target="_blank" rel="noopener">Shop This Part ↗</a>
      </div>
    </div>
  `;
}

function goToSection(id) {
  document.getElementById(id).scrollIntoView({ behavior: 'smooth' });
}
