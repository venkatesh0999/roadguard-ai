import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ScanSearch,
  Cpu,
  PenTool,
  Upload,
  CheckCircle2,
  Loader2,
  Trash2,
} from 'lucide-react';
import { ImageUploader } from '../../components/ai/ImageUploader';
import { DetectionOverlay } from '../../components/ai/DetectionOverlay';
import { DetectionResult } from '../../components/ai/DetectionResult';
import {
  buildAutoFillSuggestion,
  detectPotholes,
  getLoadedModelInfo,
  loadDefaultOnnxModel,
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
  const [modelUrl, setModelUrl] = useState('');
  const [modelType, setModelType] = useState(ENV.tfjsModelType || 'graph');
  const [confidence, setConfidence] = useState(0.25);
  const [modelInfo, setModelInfo] = useState(getLoadedModelInfo());
  const [loadingModel, setLoadingModel] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [drawMode, setDrawMode] = useState(false);
  const [selectedId, setSelectedId] = useState(null);
  const [manualLabel, setManualLabel] = useState('pothole');
  const [result, setResult] = useState(null);
  const [detections, setDetections] = useState([]);

  // Automatically load the bundled MIT-licensed YOLO26n ONNX pothole model
  useEffect(() => {
    let active = true;
    if (!getLoadedModelInfo()) {
      setLoadingModel(true);
      loadDefaultOnnxModel()
        .then((info) => {
          if (active) setModelInfo(info);
        })
        .catch((err) => {
          if (active) toast.warning(`Vision model load delayed: ${err.message}`);
        })
        .finally(() => {
          if (active) setLoadingModel(false);
        });
    }
    return () => {
      active = false;
    };
  }, []);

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

  const handleAnalyze = async () => {
    if (!imageRef.current) {
      toast.error('Please upload a road photograph first.');
      return;
    }
    setAnalyzing(true);
    try {
      const res = await detectPotholes(imageRef.current, { confidenceThreshold: confidence });
      setModelInfo(getLoadedModelInfo());
      setResult(res);
      setDetections(res.detections || []);
      if (res.detections?.length > 0) {
        toast.success(`Found ${res.detections.length} pothole region${res.detections.length > 1 ? 's' : ''}!`);
      } else {
        toast.info(res.message);
      }
    } catch (err) {
      toast.error(`Analysis failed: ${err.message}`);
    } finally {
      setAnalyzing(false);
    }
  };

  // Auto-run detection as soon as a newly selected image finishes loading
  const handleImageLoaded = () => {
    if (previewUrl && !result && !analyzing) {
      handleAnalyze();
    }
  };

  const handleLoadCustomUrl = async () => {
    if (!modelUrl.trim()) {
      toast.error('Enter a valid .onnx or TF.js model.json URL.');
      return;
    }
    setLoadingModel(true);
    try {
      const info = await loadModelFromUrl(modelUrl.trim(), { modelType });
      setModelInfo(info);
      toast.success(`Loaded ${info.source}`);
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
      toast.success(`Loaded local model "${info.source}".`);
    } catch (err) {
      toast.error(`Local model load failed: ${err.message}`);
    } finally {
      setLoadingModel(false);
      e.target.value = '';
    }
  };

  const handleRestoreDefault = async () => {
    unloadModel();
    setLoadingModel(true);
    try {
      const info = await loadDefaultOnnxModel();
      setModelInfo(info);
      toast.success('Restored built-in YOLO26n pothole detector.');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoadingModel(false);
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
    const suggestion = buildAutoFillSuggestion(confirmedBoxes);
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
          modelSource: modelInfo?.source || 'YOLO26n Pothole Detector (ONNX)',
          confirmedBoxes,
          totalDetected: detections.length,
          analyzedAt: new Date().toISOString(),
        },
        suggestedCategory: suggestion.suggestedCategory,
        suggestedSeverity: suggestion.suggestedSeverity,
        suggestedTitle: suggestion.suggestedTitle,
        suggestedDescription: suggestion.suggestedDescription,
      },
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-5 dark:border-stone-800">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1B5E4A] dark:text-[#4A967A]">
            Visual Road Inspection
          </p>
          <h1 className="mt-1 text-2xl font-bold text-stone-900 dark:text-stone-100 sm:text-3xl">
            Photo Analysis
          </h1>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            Upload a road photo — the built-in pothole detector highlights damage and auto-fills your report.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3.5 py-2 text-xs dark:border-stone-800 dark:bg-[#1F1C19]">
          {loadingModel ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1B5E4A]" />
              <span className="text-stone-600 dark:text-stone-300">Loading YOLO26n model...</span>
            </>
          ) : modelInfo ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-[#1B5E4A] dark:text-[#4A967A]" />
              <span className="font-medium text-stone-800 dark:text-stone-200">
                {modelInfo.source}
                {modelInfo.precision ? ` • ${modelInfo.precision} precision` : ''}
              </span>
            </>
          ) : (
            <span className="text-stone-500">Model not loaded</span>
          )}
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
                label="Upload a road photograph to analyze automatically"
              />
            </div>
          ) : (
            <div className="card space-y-4 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleAnalyze}
                    disabled={analyzing || loadingModel}
                    className="btn-primary py-2 text-xs"
                  >
                    {analyzing ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ScanSearch className="h-3.5 w-3.5" />
                    )}
                    {analyzing ? 'Scanning image...' : 'Re-scan Photo'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setDrawMode((v) => !v)}
                    className={`py-2 text-xs ${drawMode ? 'btn-accent' : 'btn-secondary'}`}
                  >
                    <PenTool className="h-3.5 w-3.5" />
                    {drawMode ? 'Manual Box: ON' : 'Add Box Manually'}
                  </button>
                  {drawMode && (
                    <select
                      value={manualLabel}
                      onChange={(e) => setManualLabel(e.target.value)}
                      className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs dark:border-stone-700 dark:bg-[#161412]"
                    >
                      <option value="pothole">pothole</option>
                      <option value="crack">crack</option>
                      <option value="waterlogging">waterlogging</option>
                      <option value="road_damage">road_damage</option>
                    </select>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-xs text-stone-600 dark:text-stone-400">
                    Threshold <strong className="font-mono">{Math.round(confidence * 100)}%</strong>
                    <input
                      type="range"
                      min="0.1"
                      max="0.85"
                      step="0.05"
                      value={confidence}
                      onChange={(e) => setConfidence(Number(e.target.value))}
                      className="w-20 accent-[#1B5E4A]"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={handleImageRemove}
                    className="text-xs font-semibold text-[#B91C1C] hover:underline"
                  >
                    Change photo
                  </button>
                </div>
              </div>

              <div className="relative" onLoad={handleImageLoaded}>
                <DetectionOverlay
                  imageUrl={previewUrl}
                  imageRef={imageRef}
                  detections={detections}
                  drawEnabled={drawMode}
                  onAddManualBox={handleAddManualBox}
                  selectedId={selectedId}
                  onSelectBox={setSelectedId}
                />
                {analyzing && (
                  <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-stone-950/50 backdrop-blur-[1px]">
                    <div className="flex items-center gap-2.5 rounded-lg bg-white px-4 py-2.5 text-xs font-semibold text-stone-900 shadow-lg">
                      <Loader2 className="h-4 w-4 animate-spin text-[#1B5E4A]" />
                      Analyzing road surface...
                    </div>
                  </div>
                )}
              </div>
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

      {/* Collapsible Advanced Custom Model Loader */}
      <details className="card p-5">
        <summary className="cursor-pointer text-sm font-semibold text-stone-800 dark:text-stone-200">
          Advanced: Load a custom ONNX or TensorFlow.js model
        </summary>
        <div className="mt-4 space-y-3 border-t border-stone-100 pt-4 dark:border-stone-800">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <input
              type="text"
              value={modelUrl}
              onChange={(e) => setModelUrl(e.target.value)}
              placeholder="URL to custom .onnx or model.json"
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
            <button type="button" onClick={handleLoadCustomUrl} disabled={loadingModel} className="btn-secondary text-xs">
              <Cpu className="h-3.5 w-3.5" />
              Load URL
            </button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={() => modelFilesRef.current?.click()} className="btn-secondary py-1.5 text-xs">
              <Upload className="h-3.5 w-3.5" />
              Upload local model
            </button>
            <input ref={modelFilesRef} type="file" multiple accept=".onnx,.json,.bin" onChange={handleLoadLocalModel} className="hidden" />
            <button type="button" onClick={handleRestoreDefault} className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-stone-900 dark:text-stone-400">
              <Trash2 className="h-3.5 w-3.5" />
              Reset to built-in YOLO26n model
            </button>
          </div>
          <p className="text-xs text-stone-500">
            Default model: Ultralytics YOLO26n ONNX pothole detector (MIT License, Darshan Modi — mAP50 73.9%, Precision 80.9%).
          </p>
        </div>
      </details>
    </div>
  );
}
