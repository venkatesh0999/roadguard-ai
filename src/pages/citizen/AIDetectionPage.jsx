import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ScanSearch,
  Cpu,
  PenTool,
  Upload,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Trash2,
} from 'lucide-react';
import { ImageUploader } from '../../components/ai/ImageUploader';
import { DetectionOverlay } from '../../components/ai/DetectionOverlay';
import { DetectionResult } from '../../components/ai/DetectionResult';
import {
  detectPotholes,
  getConfiguredModelUrl,
  getLoadedModelInfo,
  loadModelFromFiles,
  loadModelFromUrl,
  unloadModel,
} from '../../services/potholeDetection';
import { ENV } from '../../config/constants';
import { useToast } from '../../contexts/ToastContext';

export function AIDetectionPage() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const imageRef = useRef(null);
  const modelFilesRef = useRef(null);

  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [modelUrl, setModelUrl] = useState(getConfiguredModelUrl());
  const [modelType, setModelType] = useState(ENV.tfjsModelType || 'graph');
  const [confidence, setConfidence] = useState(0.35);
  const [modelInfo, setModelInfo] = useState(getLoadedModelInfo());
  const [loadingModel, setLoadingModel] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [drawMode, setDrawMode] = useState(true);
  const [selectedId, setSelectedId] = useState(null);
  const [manualLabel, setManualLabel] = useState('pothole');
  const [result, setResult] = useState(null);
  const [detections, setDetections] = useState([]);

  const handleImageSelect = (file) => {
    if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
    setResult(null);
    setDetections([]);
  };

  const handleImageRemove = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl('');
    setResult(null);
    setDetections([]);
  };

  const handleLoadUrlModel = async () => {
    if (!modelUrl.trim()) {
      toast.error('Enter a valid URL pointing to a TensorFlow.js model.json file.');
      return;
    }
    setLoadingModel(true);
    try {
      const info = await loadModelFromUrl(modelUrl.trim(), { modelType });
      setModelInfo(info);
      setDrawMode(false);
      toast.success(`Loaded real TF.js model on ${info.backend.toUpperCase()} backend.`);
    } catch (err) {
      toast.error(`Model load failed: ${err.message}`);
    } finally {
      setLoadingModel(false);
    }
  };

  const handleLoadLocalModel = async (e) => {
    const files = e.target.files;
    if (!files?.length) return;
    setLoadingModel(true);
    try {
      const info = await loadModelFromFiles(files, { modelType });
      setModelInfo(info);
      setDrawMode(false);
      toast.success(`Loaded local TF.js model "${info.source}".`);
    } catch (err) {
      toast.error(`Local model load failed: ${err.message}`);
    } finally {
      setLoadingModel(false);
      e.target.value = '';
    }
  };

  const handleUnload = () => {
    unloadModel();
    setModelInfo(null);
    setDrawMode(true);
    toast.info('Model unloaded from browser memory.');
  };

  const handleAnalyze = async () => {
    if (!imageRef.current) {
      toast.error('Please upload a road photograph first.');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await detectPotholes(imageRef.current, { confidenceThreshold: confidence });
      setResult(res);
      if (res.detections.length > 0) {
        setDetections(res.detections);
      } else if (!res.modelLoaded) {
        setDrawMode(true);
      }
      toast.info(res.modelLoaded ? res.message : 'No model loaded — manual annotation fallback ready.');
    } catch (err) {
      toast.error(`Inference error: ${err.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAddManualBox = (box) => {
    const newBox = {
      id: `manual-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
      label: manualLabel,
      score: null,
      ...box,
      source: 'manual',
      status: 'confirmed',
    };
    setDetections((prev) => [...prev, newBox]);
    setSelectedId(newBox.id);
  };

  const handleConfirm = (id) =>
    setDetections((prev) => prev.map((d) => (d.id === id ? { ...d, status: 'confirmed' } : d)));
  const handleReject = (id) =>
    setDetections((prev) => prev.map((d) => (d.id === id ? { ...d, status: 'rejected' } : d)));
  const handleDelete = (id) => setDetections((prev) => prev.filter((d) => d.id !== id));

  const handleProceedToReport = () => {
    const confirmedBoxes = detections.filter((d) => d.status === 'confirmed');
    const hasAiConfirmed = confirmedBoxes.some((d) => d.source === 'ai');
    const hasRejectedOnly = detections.length > 0 && confirmedBoxes.length === 0;

    navigate('/report', {
      state: {
        imageFile,
        previewUrl,
        detectionStatus: hasAiConfirmed
          ? 'AI Confirmed'
          : hasRejectedOnly
          ? 'AI Rejected'
          : 'Manual',
        detectionMetadata: {
          modelSource: modelInfo?.source || 'none',
          confirmedBoxes,
          totalDetected: detections.length,
          analyzedAt: new Date().toISOString(),
        },
        suggestedCategory: confirmedBoxes[0]?.label === 'crack' ? 'Cracked road' : 'Pothole',
        suggestedTitle:
          confirmedBoxes.length > 0
            ? `${confirmedBoxes.length} road damage region${confirmedBoxes.length > 1 ? 's' : ''} marked`
            : '',
      },
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          AI Pothole Detection Studio
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Browser-based TensorFlow.js inference — zero paid AI APIs, zero GPU required, and zero fabricated predictions.
        </p>
      </div>

      {/* Honest Model Status Banner */}
      <div
        className={`card flex flex-wrap items-start justify-between gap-4 p-4 sm:p-5 ${
          modelInfo
            ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-500/30 dark:bg-emerald-500/10'
            : 'border-amber-200 bg-amber-50/70 dark:border-amber-500/30 dark:bg-amber-500/10'
        }`}
      >
        <div className="flex items-start gap-3">
          {modelInfo ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
          ) : (
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          )}
          <div className="space-y-1 text-sm">
            <p className="font-bold text-slate-900 dark:text-white">
              {modelInfo
                ? `Real TF.js Model Loaded: ${modelInfo.source}`
                : 'No Trained Model Loaded — Honest Fallback Mode'}
            </p>
            <p className="text-xs text-slate-700 dark:text-slate-300">
              {modelInfo
                ? `Architecture: ${modelInfo.modelType} • Backend: ${modelInfo.backend?.toUpperCase()} • Labels: ${modelInfo.labels.join(', ')}`
                : 'To guarantee zero fabricated AI scores, RoadGuard AI does not ship fake detections. Load any real TensorFlow.js pothole model.json below, or use the interactive manual bounding box tool to annotate damage and send it directly to the report form.'}
            </p>
          </div>
        </div>
        {modelInfo && (
          <button type="button" onClick={handleUnload} className="btn-secondary py-1.5 text-xs">
            <Trash2 className="h-3.5 w-3.5" />
            Unload Model
          </button>
        )}
      </div>

      {/* Model Loader Card */}
      <div className="card p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="h-5 w-5 text-electric-600 dark:text-electric-400" />
          <h2 className="font-bold text-slate-900 dark:text-white">Load Real TensorFlow.js Model (Optional)</h2>
        </div>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <input
            type="text"
            value={modelUrl}
            onChange={(e) => setModelUrl(e.target.value)}
            placeholder="/models/pothole/model.json or HTTPS URL"
            className="input-field md:col-span-2"
          />
          <select
            value={modelType}
            onChange={(e) => setModelType(e.target.value)}
            className="input-field"
          >
            <option value="graph">GraphModel (YOLO / SSD)</option>
            <option value="layers">LayersModel (Keras)</option>
          </select>
          <button
            type="button"
            onClick={handleLoadUrlModel}
            disabled={loadingModel}
            className="btn-primary text-xs"
          >
            {loadingModel ? 'Loading...' : 'Load from URL'}
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 dark:border-navy-800">
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <button
              type="button"
              onClick={() => modelFilesRef.current?.click()}
              disabled={loadingModel}
              className="btn-secondary py-1.5 text-xs"
            >
              <Upload className="h-3.5 w-3.5" />
              Upload Local model.json + .bin shards
            </button>
            <input
              ref={modelFilesRef}
              type="file"
              multiple
              accept=".json,.bin"
              onChange={handleLoadLocalModel}
              className="hidden"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            Confidence: <strong>{Math.round(confidence * 100)}%</strong>
            <input
              type="range"
              min="0.15"
              max="0.9"
              step="0.05"
              value={confidence}
              onChange={(e) => setConfidence(Number(e.target.value))}
              className="accent-electric-600"
            />
          </label>
        </div>
      </div>

      {/* Main Analysis Workspace */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {!previewUrl ? (
            <div className="card p-6">
              <ImageUploader
                file={imageFile}
                previewUrl={previewUrl}
                onSelect={handleImageSelect}
                onRemove={handleImageRemove}
                label="Upload a Road Photograph to Inspect"
              />
            </div>
          ) : (
            <div className="card space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAnalyze}
                    disabled={analyzing}
                    className="btn-primary py-2 text-xs"
                  >
                    <ScanSearch className={`h-4 w-4 ${analyzing ? 'animate-pulse' : ''}`} />
                    {analyzing ? 'Running Inference...' : 'Run TF.js Detection'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawMode((v) => !v)}
                    className={`py-2 text-xs ${drawMode ? 'btn-primary bg-orange-600 hover:bg-orange-700' : 'btn-secondary'}`}
                  >
                    <PenTool className="h-3.5 w-3.5" />
                    {drawMode ? 'Manual Draw: ON' : 'Manual Draw: OFF'}
                  </button>
                  {drawMode && (
                    <select
                      value={manualLabel}
                      onChange={(e) => setManualLabel(e.target.value)}
                      className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-navy-700 dark:bg-navy-950"
                    >
                      <option value="pothole">Label: pothole</option>
                      <option value="crack">Label: crack</option>
                      <option value="waterlogging">Label: waterlogging</option>
                      <option value="road_damage">Label: road_damage</option>
                    </select>
                  )}
                </div>
                <button
                  type="button"
                  onClick={handleImageRemove}
                  className="text-xs font-semibold text-red-600 hover:underline dark:text-red-400"
                >
                  Change Photo
                </button>
              </div>

              <DetectionOverlay
                imageUrl={previewUrl}
                imageRef={imageRef}
                detections={detections}
                drawEnabled={drawMode}
                onAddManualBox={handleAddManualBox}
                selectedId={selectedId}
                onSelectBox={setSelectedId}
              />
            </div>
          )}
        </div>

        <div className="space-y-4">
          <DetectionResult
            result={result}
            detections={detections}
            onConfirm={handleConfirm}
            onReject={handleReject}
            onDelete={handleDelete}
            onProceedToReport={handleProceedToReport}
          />
        </div>
      </div>

      {/* Integration Guide */}
      <div className="card p-5 sm:p-6">
        <div className="flex items-center gap-2 text-slate-900 dark:text-white">
          <BookOpen className="h-5 w-5 text-electric-600 dark:text-electric-400" />
          <h2 className="font-bold">How to Integrate a Free Trained Pothole Model</h2>
        </div>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          <li>
            Find a free open-source pothole dataset/model (e.g. Roboflow Universe free pothole model,
            RDD2022, or a YOLOv8n/SSD-MobileNet model trained on Google Colab free tier).
          </li>
          <li>
            Convert it to TensorFlow.js format using Python:{' '}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-slate-800 dark:bg-navy-800 dark:text-slate-200">
              tensorflowjs_converter --input_format=tf_saved_model ./saved_model ./public/models/pothole
            </code>
          </li>
          <li>
            Place <code className="font-mono">model.json</code> and <code className="font-mono">group1-shard*.bin</code> inside{' '}
            <code className="font-mono">public/models/pothole/</code>, set{' '}
            <code className="font-mono">VITE_TFJS_MODEL_URL=/models/pothole/model.json</code> in <code className="font-mono">.env</code>, and restart Vite.
          </li>
          <li>
            Everything runs 100% client-side in your browser on CPU/WebGL — no paid GPU server or API key needed.
          </li>
        </ol>
      </div>
    </div>
  );
}
