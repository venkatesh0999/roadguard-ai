/**
 * RoadGuard AI — Real Bike-Ride Pothole Detection Service (TensorFlow.js)
 *
 * Loads the trained lightweight MLP neural network from `/models/bike-pothole/`
 * and classifies 1-second sliding accelerometer windows (~50 Hz) into:
 *   - smooth_road
 *   - rough_road
 *   - speed_breaker
 *   - pothole
 *
 * Works 100% locally in the browser (CPU/WebGL, ₹0 cost, zero paid APIs).
 */

let bikeModel = null;
let bikeMeta = null;
let tfLib = null;

async function ensureTf() {
  if (!tfLib) {
    tfLib = await import('@tensorflow/tfjs');
    try {
      await tfLib.ready();
    } catch {
      await tfLib.setBackend('cpu');
      await tfLib.ready();
    }
  }
  return tfLib;
}

export async function loadBikeModel(basePath = '/models/bike-pothole') {
  if (bikeModel && bikeMeta) return bikeMeta;
  const tf = await ensureTf();

  const metaRes = await fetch(`${basePath}/metadata.json`);
  if (!metaRes.ok) {
    throw new Error('Could not load bike-pothole model metadata.json.');
  }
  const meta = await metaRes.json();
  const model = await tf.loadLayersModel(`${basePath}/model.json`);

  bikeModel = model;
  bikeMeta = meta;
  return meta;
}

export function getBikeModelMeta() {
  return bikeMeta;
}

export function unloadBikeModel() {
  if (bikeModel && typeof bikeModel.dispose === 'function') {
    bikeModel.dispose();
  }
  bikeModel = null;
  bikeMeta = null;
}

/**
 * Exact feature extraction pipeline matching ml/train_bike_model.mjs.
 * Input: array of { az, ax, ay, t? } linear accel samples (m/s^2, gravity removed).
 */
export function extractWindowFeatures(samples, fallbackDt = 0.02) {
  const n = samples.length;
  if (n < 5) return null;

  let peakAbsAz = 0;
  let minAz = Infinity;
  let maxAz = -Infinity;
  let sumAz = 0;
  let sumSqAz = 0;
  let sumSqH = 0;
  let maxJerk = 0;
  let dropSamples = 0;

  for (let i = 0; i < n; i++) {
    const az = samples[i].az;
    const ax = samples[i].ax;
    const ay = samples[i].ay;
    const absAz = Math.abs(az);

    if (absAz > peakAbsAz) peakAbsAz = absAz;
    if (az < minAz) minAz = az;
    if (az > maxAz) maxAz = az;
    sumAz += az;
    sumSqAz += az * az;
    sumSqH += ax * ax + ay * ay;
    if (az < -1.5) dropSamples += 1;

    if (i > 0) {
      let dt = fallbackDt;
      if (typeof samples[i].t === 'number' && typeof samples[i - 1].t === 'number') {
        const diff = (samples[i].t - samples[i - 1].t) / 1000;
        if (diff > 0.002 && diff < 0.25) dt = diff;
      }
      const jerk = Math.abs(az - samples[i - 1].az) / dt;
      if (jerk > maxJerk) maxJerk = jerk;
    }
  }

  const meanAz = sumAz / n;
  let varAz = 0;
  for (let i = 0; i < n; i++) {
    const d = samples[i].az - meanAz;
    varAz += d * d;
  }

  const stdAz = Math.sqrt(varAz / n);
  const rmsAz = Math.sqrt(sumSqAz / n);
  const rmsH = Math.sqrt(sumSqH / n);
  const crestFactor = peakAbsAz / (rmsAz + 0.05);
  const horizRatio = rmsH / (rmsAz + 0.05);

  const avgDt =
    samples.length > 1 && typeof samples[n - 1].t === 'number' && typeof samples[0].t === 'number'
      ? Math.max(0.005, Math.min(0.1, (samples[n - 1].t - samples[0].t) / 1000 / (n - 1)))
      : fallbackDt;
  const dropDurationMs = dropSamples * avgDt * 1000;

  return {
    vector: [peakAbsAz, minAz, maxAz, rmsAz, maxJerk, stdAz, crestFactor, horizRatio, dropDurationMs],
    metrics: {
      peakG: Number((peakAbsAz / 9.81).toFixed(2)),
      peakMs2: Number(peakAbsAz.toFixed(2)),
      minAz: Number(minAz.toFixed(2)),
      maxAz: Number(maxAz.toFixed(2)),
      rmsAz: Number(rmsAz.toFixed(2)),
      maxJerk: Number(maxJerk.toFixed(1)),
      crestFactor: Number(crestFactor.toFixed(2)),
      horizRatio: Number(horizRatio.toFixed(2)),
      dropDurationMs: Math.round(dropDurationMs),
    },
  };
}

/**
 * Run REAL TensorFlow.js inference on a 1-second sensor window.
 */
export async function classifySensorWindow(samples) {
  if (!bikeModel || !bikeMeta) {
    throw new Error('Bike-ride model is not loaded yet.');
  }
  const extracted = extractWindowFeatures(samples);
  if (!extracted) return null;

  const tf = await ensureTf();
  const { mean, std } = bikeMeta.normalization;
  const normalized = extracted.vector.map((v, i) => (v - mean[i]) / (std[i] || 1));

  const start = performance.now();
  const probs = tf.tidy(() => {
    const input = tf.tensor2d([normalized]);
    const out = bikeModel.predict(input);
    return out.dataSync();
  });

  const ranked = bikeMeta.labels
    .map((label, idx) => ({
      label,
      score: Number(probs[idx].toFixed(4)),
    }))
    .sort((a, b) => b.score - a.score);

  const potholeProb = Number((probs[bikeMeta.labels.indexOf('pothole')] || 0).toFixed(4));
  const inferenceMs = Math.max(0.1, Number((performance.now() - start).toFixed(2)));

  // Infer severity from measured physical peak acceleration (real physics, not guessed)
  let severity = 'Low';
  if (extracted.metrics.peakMs2 >= 14.5) severity = 'Critical';
  else if (extracted.metrics.peakMs2 >= 10.5) severity = 'High';
  else if (extracted.metrics.peakMs2 >= 7.0) severity = 'Medium';

  return {
    topLabel: ranked[0].label,
    topScore: ranked[0].score,
    potholeProb,
    probabilities: ranked,
    metrics: extracted.metrics,
    severity,
    inferenceMs,
  };
}

/**
 * Short subtle Web Audio alert beep when bike passes over a detected pothole.
 */
export function playImpactBeep() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    setTimeout(() => ctx.close?.(), 250);
  } catch {
    // Audio blocked by browser policy
  }
}

/**
 * Parse a recorded accelerometer CSV file with columns: t/timestamp, ax, ay, az [, lat, lng, speed]
 */
export function parseRideCsv(text) {
  const lines = String(text || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const header = lines[0].toLowerCase().split(',').map((h) => h.trim());
  const idx = (names) => header.findIndex((h) => names.includes(h));
  const iT = idx(['t', 'time', 'timestamp', 'ms']);
  const iX = idx(['ax', 'acc_x', 'x']);
  const iY = idx(['ay', 'acc_y', 'y']);
  const iZ = idx(['az', 'acc_z', 'z']);
  const iLat = idx(['lat', 'latitude']);
  const iLng = idx(['lng', 'lon', 'longitude']);
  const iSpeed = idx(['speed', 'speed_kmh', 'kmh']);

  if (iZ === -1) {
    throw new Error('CSV must contain at least an "az" (vertical acceleration in m/s²) column.');
  }

  const samples = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const az = parseFloat(cols[iZ]);
    if (!Number.isFinite(az)) continue;
    samples.push({
      t: iT !== -1 && Number.isFinite(parseFloat(cols[iT])) ? parseFloat(cols[iT]) : i * 20,
      ax: iX !== -1 && Number.isFinite(parseFloat(cols[iX])) ? parseFloat(cols[iX]) : 0,
      ay: iY !== -1 && Number.isFinite(parseFloat(cols[iY])) ? parseFloat(cols[iY]) : 0,
      az,
      lat: iLat !== -1 && Number.isFinite(parseFloat(cols[iLat])) ? parseFloat(cols[iLat]) : null,
      lng: iLng !== -1 && Number.isFinite(parseFloat(cols[iLng])) ? parseFloat(cols[iLng]) : null,
      speed: iSpeed !== -1 && Number.isFinite(parseFloat(cols[iSpeed])) ? parseFloat(cols[iSpeed]) : null,
    });
  }
  return samples;
}

/**
 * Generates a clearly labelled DEMO waveform (10 seconds at 50 Hz) containing:
 *  - smooth road (0–2s)
 *  - speed breaker (2.5–4s)
 *  - sharp pothole impact (5–6.5s)
 *  - rough road patch (7.5–9s)
 * Passed straight through the REAL TensorFlow.js classifier so desktop users without
 * hardware accelerometers can inspect live neural network inference & graph rendering.
 */
export function buildDemoRideWaveform() {
  const samples = [];
  const total = 500; // 10s @ 50 Hz
  for (let i = 0; i < total; i++) {
    const t = i * 20;
    let az = (Math.sin(i * 0.45) * 0.25) + (Math.random() - 0.5) * 0.65;
    let ax = (Math.random() - 0.5) * 0.45;
    let ay = (Math.random() - 0.5) * 0.5;

    // Speed breaker around sample 155
    const sb = i - 155;
    if (Math.abs(sb) < 28) {
      az += 7.2 * Math.exp(-(sb * sb) / (2 * 5.8 * 5.8));
      az -= 1.8 * Math.exp(-((sb - 11) ** 2) / (2 * 6.2 * 6.2));
    }

    // Sharp pothole impact around sample 285
    const ph = i - 285;
    if (ph > -10 && ph < 25) {
      az -= 11.8 * Math.exp(-(ph * ph) / (2 * 1.4 * 1.4));
      az += 14.2 * Math.exp(-((ph - 3.0) ** 2) / (2 * 1.2 * 1.2));
      if (ph > 3) {
        az -= 5.2 * Math.exp(-(ph - 3) / 4.2) * Math.sin((ph - 3) * 1.15);
      }
      ay += 1.6 * Math.exp(-((ph - 1.5) ** 2) / 3);
    }

    // Rough patch around samples 380–445
    if (i >= 380 && i <= 445) {
      az += Math.sin(i * 1.2) * 2.4 + (Math.random() - 0.5) * 2.8;
      ax += (Math.random() - 0.5) * 1.4;
    }

    samples.push({ t, ax, ay, az });
  }
  return samples;
}
