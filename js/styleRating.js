/* ===== Style rating from an uploaded photo =====
 * Runs entirely in-browser: samples the image on a canvas and derives
 * scores from real pixel statistics (colorfulness, contrast, saturation,
 * hue variety) so the same photo always gets the same rating.
 */

function analyzeImagePixels(img) {
  const canvas = document.createElement('canvas');
  const size = 96;
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  let sumL = 0, sumSat = 0, n = 0;
  const hueBuckets = new Array(12).fill(0);
  const lumas = [];

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i] / 255, g = data[i + 1] / 255, b = data[i + 2] / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    const l = (max + min) / 2;
    const sat = max === min ? 0 : (max - min) / (1 - Math.abs(2 * l - 1) || 1);

    let h = 0;
    if (max !== min) {
      const d = max - min;
      if (max === r) h = ((g - b) / d) % 6;
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h = (h * 60 + 360) % 360;
    }
    if (sat > 0.25 && l > 0.12 && l < 0.92) hueBuckets[Math.floor(h / 30)]++;

    sumL += l;
    sumSat += sat;
    lumas.push(l);
    n++;
  }

  const meanL = sumL / n;
  const meanSat = sumSat / n;
  const variance = lumas.reduce((s, l) => s + (l - meanL) ** 2, 0) / n;
  const contrast = Math.sqrt(variance);
  const activeHues = hueBuckets.filter(c => c > n * 0.02).length;
  const dominantHueShare = Math.max(...hueBuckets) / Math.max(1, hueBuckets.reduce((a, b) => a + b, 0));
  const dominantHue = hueBuckets.indexOf(Math.max(...hueBuckets));

  return { meanL, meanSat, contrast, activeHues, dominantHueShare, dominantHue };
}

function clampScore(v) { return Math.max(28, Math.min(98, Math.round(v))); }

function rateStyle(img) {
  const px = analyzeImagePixels(img);

  // Appearance: overall photo pop — contrast + healthy exposure.
  const exposurePenalty = Math.abs(px.meanL - 0.5) * 60;
  const appearance = clampScore(58 + px.contrast * 160 - exposurePenalty + px.meanSat * 40);

  // Customization: color/hue activity suggests non-stock parts & accents.
  const customization = clampScore(42 + px.activeHues * 7 + px.meanSat * 55);

  // Color scheme: cohesion — a strong dominant hue with support scores best.
  const cohesion = px.dominantHueShare * 70 + (px.activeHues >= 2 && px.activeHues <= 4 ? 22 : 6);
  const colorScheme = clampScore(34 + cohesion);

  // Cleanliness: bright, high-contrast images read as clean machines.
  const cleanliness = clampScore(46 + px.meanL * 55 + px.contrast * 60 - px.meanSat * 12);

  // Uniqueness: many hues + strong saturation = stands out from stock.
  const uniqueness = clampScore(38 + px.activeHues * 8 + px.meanSat * 70 - px.dominantHueShare * 25);

  const overall = Math.round(
    (appearance + customization + colorScheme + cleanliness + uniqueness) / 5
  );

  return { appearance, customization, colorScheme, cleanliness, uniqueness, overall };
}

function styleVerdict(s) {
  const best = Object.entries({
    Appearance: s.appearance, Customization: s.customization,
    'Color scheme': s.colorScheme, Cleanliness: s.cleanliness, Uniqueness: s.uniqueness
  }).sort((a, b) => b[1] - a[1]);
  const [topName] = best[0];
  const [lowName, lowVal] = best[best.length - 1];

  let opener;
  if (s.overall >= 85) opener = 'This build has serious show-bike energy.';
  else if (s.overall >= 70) opener = 'A clean, dialed look with real character.';
  else if (s.overall >= 55) opener = 'A solid look with clear potential to level up.';
  else opener = 'A blank canvas — the cosmetic plan below will transform it.';

  return `${opener} Strongest trait: ${topName.toLowerCase()}. Biggest style opportunity: ${lowName.toLowerCase()} (${lowVal}/100) — check the cosmetic upgrades below to boost it.`;
}
