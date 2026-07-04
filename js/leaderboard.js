/* ===== Public style leaderboard =====
 * Talks to the site's /api/leaderboard endpoint (server.py). Every visitor
 * sees the same board. Falls back to localStorage if the API is unreachable
 * (e.g. the site is hosted somewhere static).
 */

const LB_API = '/api/leaderboard';
const LB_LOCAL_KEY = 'ebba_leaderboard';

async function fetchLeaderboard() {
  try {
    const res = await fetch(LB_API, { cache: 'no-store' });
    if (!res.ok) throw new Error(res.status);
    return await res.json();
  } catch {
    try { return JSON.parse(localStorage.getItem(LB_LOCAL_KEY)) || []; }
    catch { return []; }
  }
}

async function postLeaderboardEntry(entry) {
  try {
    const res = await fetch(LB_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry)
    });
    if (!res.ok) throw new Error(res.status);
    return await res.json();
  } catch {
    // Local fallback so the feature still works without the API.
    const entries = await fetchLeaderboard();
    entries.push({ ...entry, ts: Date.now() });
    entries.sort((a, b) => b.score - a.score);
    const trimmed = entries.slice(0, 50);
    localStorage.setItem(LB_LOCAL_KEY, JSON.stringify(trimmed));
    return trimmed;
  }
}

function renderLeaderboard(entries) {
  const list = document.getElementById('leaderboardList');
  if (!entries.length) {
    list.innerHTML = `
      <div class="lb-empty">
        <div class="drop-zone-icon">🏆</div>
        <p>No builds on the board yet. Scan your bike, run a style rating,
        and be the first name up here.</p>
      </div>`;
    return;
  }
  const medals = ['🥇', '🥈', '🥉'];
  list.innerHTML = entries.map((e, i) => `
    <div class="lb-row${i === 0 ? ' lb-first' : ''}">
      <span class="lb-rank">${medals[i] || '#' + (i + 1)}</span>
      ${e.thumb
        ? `<img class="lb-thumb" src="${e.thumb}" alt="${escapeHtml(e.name)}'s bike" />`
        : '<span class="lb-thumb lb-thumb-empty">🏍️</span>'}
      <div class="lb-who">
        <strong>${escapeHtml(e.name)}</strong>
        <span>${escapeHtml(e.model || 'Unknown build')}</span>
      </div>
      <span class="lb-score">${e.score}<small>/100</small></span>
    </div>
  `).join('');
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

/* Small JPEG thumbnail of the rated photo for the public board. */
function makeThumb() {
  const img = document.getElementById('photoPreview');
  if (!img.src || img.classList.contains('hidden')) return '';
  try {
    const canvas = document.createElement('canvas');
    const w = 128;
    const h = Math.round(w * (img.naturalHeight / img.naturalWidth)) || 96;
    canvas.width = w;
    canvas.height = h;
    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', 0.6);
  } catch {
    return '';
  }
}

/* Post button lives in dynamically-rendered style results — delegate. */
document.addEventListener('click', async e => {
  if (e.target.id !== 'postScoreBtn') return;
  const btn = e.target;
  const scores = window.lastStyleScores;
  if (!scores) return;

  const name = document.getElementById('riderName').value.trim();
  const status = document.getElementById('postScoreStatus');
  if (!name) {
    status.innerHTML = '<p class="lb-status">Add a rider name first so everyone knows who to beat.</p>';
    return;
  }

  btn.disabled = true;
  btn.textContent = 'Posting…';

  const modelSel = document.getElementById('bikeModel');
  const entries = await postLeaderboardEntry({
    name,
    model: BIKE_PRESETS[modelSel.value]?.label || 'Custom Build',
    score: scores.overall,
    thumb: makeThumb()
  });

  renderLeaderboard(entries);
  const rank = entries.findIndex(en => en.name === name && en.score === scores.overall) + 1;
  status.innerHTML = `<p class="lb-status ok">You're on the board${rank ? ` at <strong>#${rank}</strong>` : ''}!
    <a href="#leaderboard-section">See the leaderboard ➜</a></p>`;

  btn.textContent = '🏆 Posted!';
});

/* Load the public board on page load. */
fetchLeaderboard().then(renderLeaderboard);
