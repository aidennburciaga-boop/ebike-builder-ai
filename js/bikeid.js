/* ===== Photo-based bike identification =====
 * Matches the scanned photo against neural-net fingerprints of 25 bike
 * models (js/embeddings.json, built from ~10 reference photos per model).
 * MobileNet runs fully in-browser; loaded lazily on first scan.
 */

const BIKEID = {
  net: null,
  refs: null,       // { modelKey: [unit-normalized embeddings] }
  loading: null,
  failed: false
};

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('script load failed: ' + src));
    document.head.appendChild(s);
  });
}

/* Kick this off early (page load) so the scan feels instant. */
function ensureBikeId() {
  if (BIKEID.loading) return BIKEID.loading;
  BIKEID.loading = (async () => {
    const [refs] = await Promise.all([
      fetch('js/embeddings.json').then(r => {
        if (!r.ok) throw new Error('no embeddings');
        return r.json();
      }),
      loadScript('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.20.0/dist/tf.min.js')
        .then(() => loadScript('https://cdn.jsdelivr.net/npm/@tensorflow-models/mobilenet@2.1.1/dist/mobilenet.min.js'))
    ]);
    BIKEID.net = await mobilenet.load({ version: 2, alpha: 1.0 });
    BIKEID.refs = refs;
    return true;
  })().catch(err => {
    console.warn('Bike ID unavailable:', err);
    BIKEID.failed = true;
    return false;
  });
  return BIKEID.loading;
}

/* Same flip/crop variants the reference embeddings were built with, so a
 * left-facing photo still matches right-facing references and vice versa. */
function queryVariants(imgEl) {
  const w = imgEl.naturalWidth || imgEl.width;
  const h = imgEl.naturalHeight || imgEl.height;
  const make = draw => {
    const c = document.createElement('canvas');
    c.width = 384;
    c.height = Math.round(384 * h / w) || 288;
    draw(c.getContext('2d'), c);
    return c;
  };
  return [
    make((ctx, c) => ctx.drawImage(imgEl, 0, 0, c.width, c.height)),
    make((ctx, c) => {
      ctx.translate(c.width, 0); ctx.scale(-1, 1);
      ctx.drawImage(imgEl, 0, 0, c.width, c.height);
    }),
    make((ctx, c) => ctx.drawImage(imgEl, w * 0.125, h * 0.125, w * 0.75, h * 0.75, 0, 0, c.width, c.height))
  ];
}

function softmax(z) {
  const m = Math.max(...z);
  const exps = z.map(v => Math.exp(v - m));
  const sum = exps.reduce((a, v) => a + v, 0);
  return exps.map(v => v / sum);
}

/* Returns [{ key, label, confidence }] best-first, or null if unavailable.
 * Ensemble: trained linear head blended with nearest-centroid similarity,
 * averaged over the query variants. */
async function identifyBike(imgEl) {
  const ok = await ensureBikeId();
  if (!ok || !BIKEID.net || !BIKEID.refs) return null;

  const { classes, W, b, centroids } = BIKEID.refs;
  const probs = new Array(classes.length).fill(0);
  let nVariants = 0;

  for (const variant of queryVariants(imgEl)) {
    const emb = tf.tidy(() => {
      const t = BIKEID.net.infer(variant, true);
      return [...t.div(t.norm()).dataSync()];
    });

    // Head: logits = W^T · emb + b
    const z = b.slice();
    for (let i = 0; i < emb.length; i++) {
      const wi = W[i], e = emb[i];
      for (let c = 0; c < z.length; c++) z[c] += wi[c] * e;
    }
    const headP = softmax(z);

    // Centroids: sharpened softmax over cosine similarity
    let centP = null;
    if (centroids) {
      const sims = classes.map(k => {
        const cen = centroids[k];
        let s = 0;
        for (let i = 0; i < emb.length; i++) s += emb[i] * cen[i];
        return s * 25;
      });
      centP = softmax(sims);
    }

    // Measured on the held-out set: the pure trained head beats blending
    // in centroid similarity (51.3%/80.8% vs 50%/78.2%), so head-only.
    const w = window.BIKEID_BLEND ?? 1.0;
    for (let c = 0; c < probs.length; c++) {
      probs[c] += centP ? w * headP[c] + (1 - w) * centP[c] : headP[c];
    }
    nVariants++;
  }

  return probs
    .map((p, c) => ({
      key: classes[c],
      label: BIKE_PRESETS[classes[c]]?.label || classes[c],
      confidence: Math.round((p / nVariants) * 100),
      similarity: p / nVariants
    }))
    .sort((a, b2) => b2.confidence - a.confidence)
    .slice(0, 3);
}
