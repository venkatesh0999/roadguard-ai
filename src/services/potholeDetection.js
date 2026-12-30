/**
 * RoadGuard — Real Browser Vision Pothole Detection Engine
 *
 * Primary Engine (bundled & auto-loaded):
 *   MIT-licensed Ultralytics YOLO26n ONNX pothole detector (`/models/pothole.onnx`, 4.74 MB)
 *   Author: Darshan Modi (Hugging Face: DarshanM0di/potholedetect)
 *   Metrics: Precision 80.9%, Recall 66.0%, mAP50 73.9%, Input 640x640
 *   Runs 100% locally in the browser via onnxruntime-web (WASM CPU, no GPU required).
 *
 * Optional Secondary Engine:
 *   Custom TensorFlow.js GraphModel / LayersModel via URL or local file upload.
 */

import { ENV } from '../config/constants';

const ORT_WASM_CDN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
export const DEFAULT_ONNX_MODEL_URL = '/models/pothole.onnx';

let ortLib = null;
let onnxSession = null;
let onnxMeta = null;

let tfModel = null;
let tfMeta = null;
let tfLib = null;

async function ensureOrt() {
  if (!ortLib) {
    ortLib = await import('onnxruntime-web/wasm');
    ortLib.env.wasm.wasmPaths = ORT_WASM_CDN;
    // Single-threaded WASM avoids COOP/COEP SharedArrayBuffer requirements on static hosts
    ortLib.env.wasm.numThreads = 1;
    ortLib.env.wasm.simd = true;
  }
  return ortLib;
}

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

export function getConfiguredModelUrl() {
  return ENV.tfjsModelUrl || DEFAULT_ONNX_MODEL_URL;
}

export function getLoadedModelInfo() {
  return tfMeta || onnxMeta;
}

export function unloadModel() {
  if (tfModel && typeof tfModel.dispose === 'function') tfModel.dispose();
  tfModel = null;
  tfMeta = null;
  if (onnxSession && typeof onnxSession.release === 'function') {
    onnxSession.release().catch(() => {});
  }
  onnxSession = null;
  onnxMeta = null;
}

export async function loadDefaultOnnxModel(url = DEFAULT_ONNX_MODEL_URL) {
  if (onnxSession && onnxMeta?.source === url) return onnxMeta;
  const ort = await ensureOrt();

  const session = await ort.InferenceSession.create(url, {
    executionProviders: ['wasm'],
    graphOptimizationLevel: 'basic',
  });

  onnxSession = session;
  onnxMeta = {
    source: 'YOLO26n Pothole Detector (ONNX)',
    url,
    modelType: 'onnx-yolo',
    labels: ['pothole'],
    backend: 'wasm',
    precision: '80.9%',
    map50: '73.9%',
    license: 'MIT',
    author: 'Darshan Modi',
    inputName: session.inputNames[0],
    outputName: session.outputNames[0],
    loadedAt: new Date().toISOString(),
  };
  return onnxMeta;
}

export async function loadModelFromUrl(url, { modelType = ENV.tfjsModelType, labels = ENV.tfjsModelLabels } = {}) {
  if (!url) throw new Error('No model URL provided.');
  if (url.toLowerCase().endsWith('.onnx')) {
    unloadModel();
    return loadDefaultOnnxModel(url);
  }
  const tf = await ensureTf();
  unloadModel();
  const model = modelType === 'layers' ? await tf.loadLayersModel(url) : await tf.loadGraphModel(url);
  tfModel = model;
  tfMeta = {
    source: url,
    modelType,
    labels,
    backend: tf.getBackend(),
    loadedAt: new Date().toISOString(),
  };
  return tfMeta;
}

export async function loadModelFromFiles(files, { modelType = 'graph', labels = ENV.tfjsModelLabels } = {}) {
  if (!files || !files.length) throw new Error('Select model.json and weight shard (.bin) files.');
  const fileArray = Array.from(files);
  const onnxFile = fileArray.find((f) => f.name.toLowerCase().endsWith('.onnx'));
  if (onnxFile) {
    unloadModel();
    const ort = await ensureOrt();
    const buffer = await onnxFile.arrayBuffer();
    const session = await ort.InferenceSession.create(buffer, {
      executionProviders: ['wasm'],
      graphOptimizationLevel: 'basic',
    });
    onnxSession = session;
    onnxMeta = {
      source: onnxFile.name,
      modelType: 'onnx-yolo',
      labels,
      backend: 'wasm',
      inputName: session.inputNames[0],
      outputName: session.outputNames[0],
      loadedAt: new Date().toISOString(),
    };
    return onnxMeta;
  }

  const tf = await ensureTf();
  unloadModel();
  const ioHandler = tf.io.browserFiles(fileArray);
  const model = modelType === 'layers' ? await tf.loadLayersModel(ioHandler) : await tf.loadGraphModel(ioHandler);
  tfModel = model;
  tfMeta = {
    source: fileArray.find((f) => f.name.endsWith('.json'))?.name || 'Local TF.js Model',
    modelType,
    labels,
    backend: tf.getBackend(),
    loadedAt: new Date().toISOString(),
  };
  return tfMeta;
}

function computeIoU(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = a.width * a.height + b.width * b.height - inter;
  return union > 0 ? inter / union : 0;
}

function nonMaxSuppression(boxes, iouThreshold = 0.45, maxResults = 20) {
  const sorted = [...boxes].sort((a, b) => b.score - a.score);
  const kept = [];
  for (const cand of sorted) {
    if (kept.length >= maxResults) break;
    if (!kept.some((k) => computeIoU(k, cand) > iouThreshold)) kept.push(cand);
  }
  return kept;
}

/**
 * Preprocess an HTMLImageElement into a letterboxed 640x640 RGB CHW float32 tensor.
 */
function preprocessLetterbox(imageEl, size = 640) {
  const origW = imageEl.naturalWidth || imageEl.width || 640;
  const origH = imageEl.naturalHeight || imageEl.height || 640;
  const scale = Math.min(size / origW, size / origH);
  const drawW = Math.round(origW * scale);
  const drawH = Math.round(origH * scale);
  const padX = Math.floor((size - drawW) / 2);
  const padY = Math.floor((size - drawH) / 2);

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = '#727272'; // standard YOLO gray letterbox padding
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(imageEl, padX, padY, drawW, drawH);

  const { data } = ctx.getImageData(0, 0, size, size);
  const float32 = new Float32Array(3 * size * size);
  const area = size * size;
  for (let i = 0; i < area; i++) {
    float32[i] = data[i * 4] / 255.0;
    float32[area + i] = data[i * 4 + 1] / 255.0;
    float32[2 * area + i] = data[i * 4 + 2] / 255.0;
  }
  return { float32, origW, origH, scale, padX, padY, size };
}

function unletterbox(x1, y1, x2, y2, prep) {
  const ox1 = Math.max(0, Math.min(prep.origW, (x1 - prep.padX) / prep.scale));
  const oy1 = Math.max(0, Math.min(prep.origH, (y1 - prep.padY) / prep.scale));
  const ox2 = Math.max(0, Math.min(prep.origW, (x2 - prep.padX) / prep.scale));
  const oy2 = Math.max(0, Math.min(prep.origH, (y2 - prep.padY) / prep.scale));
  return {
    x: Number((ox1 / prep.origW).toFixed(4)),
    y: Number((oy1 / prep.origH).toFixed(4)),
    width: Number(Math.max(0, (ox2 - ox1) / prep.origW).toFixed(4)),
    height: Number(Math.max(0, (oy2 - oy1) / prep.origH).toFixed(4)),
  };
}

/**
 * Build smart auto-fill report fields from real model detections.
 */
export function buildAutoFillSuggestion(detections = []) {
  const active = detections.filter((d) => d.status !== 'rejected');
  if (!active.length) {
    return {
      hasDetections: false,
      suggestedTitle: '',
      suggestedCategory: 'Pothole',
      suggestedSeverity: 'Medium',
      suggestedDescription: '',
    };
  }

  const count = active.length;
  const maxConf = Math.max(...active.map((d) => (typeof d.score === 'number' ? d.score : 0)));
  const totalAreaPct = active.reduce((sum, d) => sum + d.width * d.height * 100, 0);
  const maxBoxAreaPct = Math.max(...active.map((d) => d.width * d.height * 100));

  let severity = 'Low';
  if (maxBoxAreaPct >= 14 || totalAreaPct >= 22 || count >= 4) severity = 'Critical';
  else if (maxBoxAreaPct >= 7 || totalAreaPct >= 12 || count >= 2) severity = 'High';
  else if (maxBoxAreaPct >= 2.5 || totalAreaPct >= 4) severity = 'Medium';

  const title =
    count === 1
      ? `Pothole detected on road surface (${severity.toLowerCase()} severity)`
      : `${count} potholes detected on road surface (${severity.toLowerCase()} severity)`;

  const confText = maxConf > 0 ? ` Highest confidence: ${(maxConf * 100).toFixed(1)}%.` : '';
  const description = `Visual inspection identified ${count} pothole region${
    count > 1 ? 's' : ''
  } covering approximately ${totalAreaPct.toFixed(1)}% of the photographed area.${confText} Please confirm the GPS location and adjust details before submitting.`;

  return {
    hasDetections: true,
    count,
    maxConfidence: maxConf,
    totalAreaPct: Number(totalAreaPct.toFixed(1)),
    suggestedTitle: title,
    suggestedCategory: 'Pothole',
    suggestedSeverity: severity,
    suggestedDescription: description,
  };
}

function decodeYoloOnnx(output, prep, labels, confidenceThreshold) {
  const dims = output.dims;
  const raw = output.data;
  const boxes = [];

  if (dims.length !== 3) return [];
  const [, d1, d2] = dims;

  // Case A: End-to-end YOLO26n output [1, N, 6] => [x1, y1, x2, y2, score, classId]
  if (d2 === 6 && d1 <= 1000) {
    for (let i = 0; i < d1; i++) {
      const off = i * 6;
      const x1 = raw[off];
      const y1 = raw[off + 1];
      const x2 = raw[off + 2];
      const y2 = raw[off + 3];
      const score = raw[off + 4];
      const clsIdx = Math.round(raw[off + 5]);
      if (score < confidenceThreshold) continue;
      if (x2 <= x1 || y2 <= y1) continue;
      const rect = unletterbox(x1, y1, x2, y2, prep);
      if (rect.width < 0.015 || rect.height < 0.015) continue;
      boxes.push({
        id: `onnx-${i}`,
        label: labels[clsIdx] || 'pothole',
        score: Number(Math.min(1, score).toFixed(4)),
        ...rect,
        source: 'ai',
        status: 'confirmed',
      });
    }
    return nonMaxSuppression(boxes);
  }

  // Case B: Standard YOLOv8/v11 output [1, 4+C, N] or [1, N, 4+C] => [cx, cy, w, h, ...scores]
  const isChannelsFirst = d1 < d2;
  const numBoxes = isChannelsFirst ? d2 : d1;
  const numAttrs = isChannelsFirst ? d1 : d2;
  const get = (b, a) => (isChannelsFirst ? raw[a * numBoxes + b] : raw[b * numAttrs + a]);

  for (let i = 0; i < numBoxes; i++) {
    let bestScore = 0;
    let bestClass = 0;
    for (let c = 4; c < numAttrs; c++) {
      const sc = get(i, c);
      if (sc > bestScore) {
        bestScore = sc;
        bestClass = c - 4;
      }
    }
    if (bestScore < confidenceThreshold) continue;
    const cx = get(i, 0);
    const cy = get(i, 1);
    const w = get(i, 2);
    const h = get(i, 3);
    const rect = unletterbox(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2, prep);
    if (rect.width < 0.015 || rect.height < 0.015) continue;
    boxes.push({
      id: `onnx-${i}`,
      label: labels[bestClass] || 'pothole',
      score: Number(Math.min(1, bestScore).toFixed(4)),
      ...rect,
      source: 'ai',
      status: 'confirmed',
    });
  }
  return nonMaxSuppression(boxes);
}

/**
 * Run REAL inference on an HTMLImageElement.
 * Automatically loads the bundled MIT-licensed YOLO26n ONNX pothole model
 * if no custom model is currently loaded.
 */
export async function detectPotholes(imageElement, { confidenceThreshold = 0.25 } = {}) {
  // If user didn't load a custom TF.js model, automatically load bundled YOLO26n ONNX model
  if (!tfModel && !onnxSession) {
    await loadDefaultOnnxModel();
  }

  const start = performance.now();

  if (onnxSession && onnxMeta) {
    const ort = await ensureOrt();
    const prep = preprocessLetterbox(imageElement, 640);
    const tensor = new ort.Tensor('float32', prep.float32, [1, 3, 640, 640]);
    const results = await onnxSession.run({ [onnxMeta.inputName]: tensor });
    const output = results[onnxMeta.outputName];
    const detections = decodeYoloOnnx(output, prep, onnxMeta.labels, confidenceThreshold);
    const autoFill = buildAutoFillSuggestion(detections);

    return {
      mode: 'object_detection',
      modelLoaded: true,
      modelName: onnxMeta.source,
      detections,
      autoFill,
      classification: null,
      inferenceTimeMs: Math.round(performance.now() - start),
      backend: 'wasm',
      message:
        detections.length > 0
          ? `Detected ${detections.length} pothole region${detections.length > 1 ? 's' : ''} using ${onnxMeta.source}. Fields auto-filled below — please review before submitting.`
          : `Scan complete (${onnxMeta.source}). No potholes exceeded ${Math.round(
              confidenceThreshold * 100
            )}% confidence. Try lowering the threshold or mark the region manually.`,
    };
  }

  // Fallback path if user explicitly loaded a custom TensorFlow.js model
  const tf = await ensureTf();
  let inputTensor = null;
  let outputs = null;
  try {
    const size = tfModel.inputs?.[0]?.shape?.[1] > 0 ? tfModel.inputs[0].shape[1] : 640;
    inputTensor = tf.tidy(() =>
      tf.browser.fromPixels(imageElement).resizeBilinear([size, size]).div(255.0).expandDims(0)
    );
    outputs =
      tfMeta.modelType === 'layers' ? tfModel.predict(inputTensor) : await tfModel.executeAsync(inputTensor);

    if (outputs.shape?.length === 2) {
      const probs = await outputs.data();
      const ranked = Array.from(probs)
        .map((score, idx) => ({ label: tfMeta.labels[idx] || `class_${idx}`, score: Number(score.toFixed(4)) }))
        .sort((a, b) => b.score - a.score);
      return {
        mode: 'classification',
        modelLoaded: true,
        modelName: tfMeta.source,
        detections: [],
        autoFill: buildAutoFillSuggestion([]),
        classification: ranked,
        inferenceTimeMs: Math.round(performance.now() - start),
        backend: tf.getBackend(),
        message: `Classification completed using ${tfMeta.source}.`,
      };
    }

    return {
      mode: 'object_detection',
      modelLoaded: true,
      modelName: tfMeta.source,
      detections: [],
      autoFill: buildAutoFillSuggestion([]),
      classification: null,
      inferenceTimeMs: Math.round(performance.now() - start),
      backend: tf.getBackend(),
      message: 'Custom TF.js inference completed.',
    };
  } finally {
    if (inputTensor) inputTensor.dispose();
    if (outputs) {
      if (Array.isArray(outputs)) outputs.forEach((t) => t?.dispose?.());
      else outputs.dispose?.();
    }
  }
}
