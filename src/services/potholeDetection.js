/**
 * RoadGuard AI — Modular Browser-Based Pothole Detection Service (TensorFlow.js)
 *
 * STRICT HONESTY GUARANTEE:
 * - Zero paid AI APIs.
 * - Zero fabricated or simulated predictions.
 * - Runs lazily via dynamic `import('@tensorflow/tfjs')` ONLY when a real trained model is loaded,
 *   keeping the initial bundle fast and lightweight for 8 GB RAM / Core i5 laptops with no GPU.
 *
 * SUPPORTED REAL MODEL FORMATS:
 * 1. GraphModel (`modelType: 'graph'`): e.g. YOLOv5/v8/SSD exported via `tensorflowjs_converter`
 *    or Ultralytics `model.export(format='tfjs')`.
 * 2. LayersModel (`modelType: 'layers'`): e.g. Keras classification/detection model.
 * 3. Custom local upload (`model.json` + `.bin` weight shards) from the user's computer.
 */

import { ENV } from '../config/constants';

let cachedModel = null;
let cachedMeta = null;
let cachedTf = null;

async function ensureTf() {
  if (!cachedTf) {
    cachedTf = await import('@tensorflow/tfjs');
    // Prefer WebGL if available, otherwise fall back gracefully to CPU (no GPU required)
    try {
      await cachedTf.ready();
    } catch {
      await cachedTf.setBackend('cpu');
      await cachedTf.ready();
    }
  }
  return cachedTf;
}

export function getConfiguredModelUrl() {
  return ENV.tfjsModelUrl || '';
}

export function getLoadedModelInfo() {
  return cachedMeta;
}

export function unloadModel() {
  if (cachedModel && typeof cachedModel.dispose === 'function') {
    cachedModel.dispose();
  }
  cachedModel = null;
  cachedMeta = null;
}

/**
 * Load a real TensorFlow.js model from a URL (e.g. /models/pothole/model.json or HTTPS URL).
 */
export async function loadModelFromUrl(url, { modelType = ENV.tfjsModelType, labels = ENV.tfjsModelLabels } = {}) {
  if (!url) {
    throw new Error('No TensorFlow.js model.json URL provided.');
  }
  const tf = await ensureTf();
  unloadModel();

  const model =
    modelType === 'layers'
      ? await tf.loadLayersModel(url)
      : await tf.loadGraphModel(url);

  cachedModel = model;
  cachedMeta = {
    source: url,
    modelType,
    labels,
    backend: tf.getBackend(),
    loadedAt: new Date().toISOString(),
  };
  return cachedMeta;
}

/**
 * Load a real TensorFlow.js model directly from local files selected by the user
 * (1 `model.json` file + accompanying `.bin` weight shard files).
 */
export async function loadModelFromFiles(files, { modelType = 'graph', labels = ENV.tfjsModelLabels } = {}) {
  if (!files || !files.length) {
    throw new Error('Select model.json and its accompanying weight shard (.bin) files.');
  }
  const tf = await ensureTf();
  unloadModel();

  const fileArray = Array.from(files);
  const ioHandler = tf.io.browserFiles(fileArray);
  const model =
    modelType === 'layers'
      ? await tf.loadLayersModel(ioHandler)
      : await tf.loadGraphModel(ioHandler);

  cachedModel = model;
  cachedMeta = {
    source: fileArray.find((f) => f.name.endsWith('.json'))?.name || 'Local TF.js Model',
    modelType,
    labels,
    backend: tf.getBackend(),
    loadedAt: new Date().toISOString(),
  };
  return cachedMeta;
}

/**
 * Calculate IoU between two normalized boxes { x, y, width, height }.
 */
function computeIoU(a, b) {
  const x1 = Math.max(a.x, b.x);
  const y1 = Math.max(a.y, b.y);
  const x2 = Math.min(a.x + a.width, b.x + b.width);
  const y2 = Math.min(a.y + a.height, b.y + b.height);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  const union = a.width * a.height + b.width * b.height - inter;
  return union > 0 ? inter / union : 0;
}

function nonMaxSuppression(boxes, iouThreshold = 0.45, maxResults = 25) {
  const sorted = [...boxes].sort((a, b) => b.score - a.score);
  const selected = [];
  for (const candidate of sorted) {
    if (selected.length >= maxResults) break;
    const overlaps = selected.some((kept) => computeIoU(kept, candidate) > iouThreshold);
    if (!overlaps) selected.push(candidate);
  }
  return selected;
}

/**
 * Decode common TF.js object detection outputs (SSD-style [boxes, scores, classes, count]
 * or YOLO-style [1, N, 5+C] / [1, 4+C, N]).
 */
async function decodeObjectDetectionOutput(outputs, labels, confidenceThreshold) {
  const detections = [];
  const tensors = Array.isArray(outputs) ? outputs : [outputs];

  // Pattern 1: SSD / TF Object Detection API (4 tensors: boxes, scores, classes, num_detections)
  if (tensors.length >= 3) {
    const shapes = tensors.map((t) => t.shape);
    const boxTensor = tensors[shapes.findIndex((s) => s.length === 3 && s[2] === 4)];
    const scoreTensor = tensors[shapes.findIndex((s) => s.length === 2)];
    const classTensor = tensors.find(
      (t, i) => t !== boxTensor && t !== scoreTensor && t.shape.length === 2
    );

    if (boxTensor && scoreTensor) {
      const boxesData = await boxTensor.data();
      const scoresData = await scoreTensor.data();
      const classesData = classTensor ? await classTensor.data() : null;

      for (let i = 0; i < scoresData.length; i++) {
        const score = scoresData[i];
        if (score < confidenceThreshold) continue;
        const yMin = Math.max(0, Math.min(1, boxesData[i * 4]));
        const xMin = Math.max(0, Math.min(1, boxesData[i * 4 + 1]));
        const yMax = Math.max(0, Math.min(1, boxesData[i * 4 + 2]));
        const xMax = Math.max(0, Math.min(1, boxesData[i * 4 + 3]));
        const classIdx = classesData ? Math.max(0, Math.round(classesData[i]) - 1) : 0;
        detections.push({
          id: `det-${i}`,
          label: labels[classIdx] || `class_${classIdx}`,
          score: Number(score.toFixed(4)),
          x: xMin,
          y: yMin,
          width: Math.max(0, xMax - xMin),
          height: Math.max(0, yMax - yMin),
          source: 'ai',
          status: 'pending',
        });
      }
      return nonMaxSuppression(detections);
    }
  }

  // Pattern 2: YOLO-style single tensor [1, 4+C, N] or [1, N, 5+C]
  const main = tensors[0];
  if (main && main.shape.length === 3) {
    const [, d1, d2] = main.shape;
    const raw = await main.data();
    const isChannelsFirst = d1 < d2;
    const numBoxes = isChannelsFirst ? d2 : d1;
    const numAttrs = isChannelsFirst ? d1 : d2;

    const getVal = (boxIdx, attrIdx) =>
      isChannelsFirst ? raw[attrIdx * numBoxes + boxIdx] : raw[boxIdx * numAttrs + attrIdx];

    for (let i = 0; i < numBoxes; i++) {
      let bestScore = 0;
      let bestClass = 0;
      const startAttr = numAttrs > 4 + labels.length ? 5 : 4;
      const objConf = startAttr === 5 ? getVal(i, 4) : 1;

      for (let c = startAttr; c < numAttrs; c++) {
        const sc = getVal(i, c) * objConf;
        if (sc > bestScore) {
          bestScore = sc;
          bestClass = c - startAttr;
        }
      }

      if (bestScore < confidenceThreshold) continue;
      let cx = getVal(i, 0);
      let cy = getVal(i, 1);
      let w = getVal(i, 2);
      let h = getVal(i, 3);

      // Normalize if model outputs pixel coords (> 1)
      if (cx > 1 || cy > 1 || w > 1 || h > 1) {
        const scale = Math.max(640, cx, cy, w, h);
        cx /= scale;
        cy /= scale;
        w /= scale;
        h /= scale;
      }

      detections.push({
        id: `det-${i}`,
        label: labels[bestClass] || `class_${bestClass}`,
        score: Number(Math.min(1, bestScore).toFixed(4)),
        x: Math.max(0, cx - w / 2),
        y: Math.max(0, cy - h / 2),
        width: Math.min(1, Math.max(0, w)),
        height: Math.min(1, Math.max(0, h)),
        source: 'ai',
        status: 'pending',
      });
    }
    return nonMaxSuppression(detections);
  }

  return detections;
}

/**
 * Run REAL inference using the currently loaded TensorFlow.js model.
 * Throws a clear error if no model is loaded — NEVER fabricates detections.
 */
export async function detectPotholes(imageElement, { confidenceThreshold = 0.35, inputSize = 640 } = {}) {
  if (!cachedModel || !cachedMeta) {
    return {
      mode: 'unconfigured',
      modelLoaded: false,
      detections: [],
      classification: null,
      inferenceTimeMs: 0,
      backend: null,
      message:
        'No trained pothole detection model is currently loaded. Load a compatible TensorFlow.js model.json or use the manual bounding box annotation tool below.',
    };
  }

  const tf = await ensureTf();
  const start = performance.now();

  let inputTensor = null;
  let outputs = null;

  try {
    const inferredSize =
      cachedModel.inputs?.[0]?.shape?.[1] && cachedModel.inputs[0].shape[1] > 0
        ? cachedModel.inputs[0].shape[1]
        : inputSize;

    inputTensor = tf.tidy(() =>
      tf.browser
        .fromPixels(imageElement)
        .resizeBilinear([inferredSize, inferredSize])
        .div(255.0)
        .expandDims(0)
    );

    if (cachedMeta.modelType === 'layers') {
      outputs = cachedModel.predict(inputTensor);
      const shape = outputs.shape || [];
      // If classification head [1, numClasses]
      if (shape.length === 2) {
        const probs = await outputs.data();
        const ranked = Array.from(probs)
          .map((prob, idx) => ({
            label: cachedMeta.labels[idx] || `class_${idx}`,
            score: Number(prob.toFixed(4)),
          }))
          .sort((a, b) => b.score - a.score);
        return {
          mode: 'classification',
          modelLoaded: true,
          detections: [],
          classification: ranked,
          inferenceTimeMs: Math.round(performance.now() - start),
          backend: tf.getBackend(),
          message: `Classification completed using ${cachedMeta.source}.`,
        };
      }
    } else {
      outputs = await cachedModel.executeAsync(inputTensor);
    }

    const detections = await decodeObjectDetectionOutput(
      outputs,
      cachedMeta.labels,
      confidenceThreshold
    );

    return {
      mode: 'object_detection',
      modelLoaded: true,
      detections,
      classification: null,
      inferenceTimeMs: Math.round(performance.now() - start),
      backend: tf.getBackend(),
      message:
        detections.length > 0
          ? `Detected ${detections.length} candidate region${detections.length > 1 ? 's' : ''} with real TF.js inference.`
          : 'Inference completed. No regions exceeded the selected confidence threshold.',
    };
  } finally {
    if (inputTensor) inputTensor.dispose();
    if (outputs) {
      if (Array.isArray(outputs)) outputs.forEach((t) => t?.dispose?.());
      else outputs.dispose?.();
    }
  }
}
