import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Activity,
  Play,
  Square,
  Upload,
  Download,
  Volume2,
  VolumeX,
  Gauge,
  AlertTriangle,
  ArrowRight,
  Cpu,
  Trash2,
} from 'lucide-react';
import {
  buildDemoRideWaveform,
  classifySensorWindow,
  loadBikeModel,
  parseRideCsv,
  playImpactBeep,
} from '../../services/bikeRideDetector';
import { useToast } from '../../contexts/ToastContext';
import { formatCoords } from '../../utils/geo';
import { SeverityBadge } from '../../components/common/Badges';

const MAX_PLOT_POINTS = 180;
const WINDOW_SIZE = 50; // ~1 second @ 50 Hz
const COOLDOWN_MS = 2500;

export function BikeRideMonitorPage() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const canvasRef = useRef(null);
  const csvInputRef = useRef(null);
  const bufferRef = useRef([]);
  const plotRef = useRef([]);
  const gravityRef = useRef({ x: 0, y: 0, z: 9.81 });
  const lastInferenceRef = useRef(0);
  const lastDetectionRef = useRef(0);
  const watchIdRef = useRef(null);
  const demoTimerRef = useRef(null);
  const wakeLockRef = useRef(null);
  const latestGpsRef = useRef({ lat: null, lng: null, speedKmh: null, accuracy: null });

  const [modelMeta, setModelMeta] = useState(null);
  const [modelError, setModelError] = useState('');
  const [mode, setMode] = useState('idle'); // 'idle' | 'live' | 'demo'
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [speedGate, setSpeedGate] = useState(true);
  const [threshold, setThreshold] = useState(0.65);

  const [gps, setGps] = useState({ lat: null, lng: null, speedKmh: null, accuracy: null });
  const [prediction, setPrediction] = useState(null);
  const [events, setEvents] = useState([]);
  const [sessionSamples, setSessionSamples] = useState(0);
  const [sensorSupported, setSensorSupported] = useState(
    typeof window !== 'undefined' && 'DeviceMotionEvent' in window
  );

  // Load real trained TF.js model on mount
  useEffect(() => {
    let active = true;
    loadBikeModel()
      .then((meta) => {
        if (active) setModelMeta(meta);
      })
      .catch((err) => {
        if (active) setModelError(err.message || 'Failed to load TF.js bike model.');
      });
    return () => {
      active = false;
      stopAll();
    };
  }, []);

  // Draw crisp oscilloscope waveform
  const drawPlot = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const midY = h / 2;
    const scale = h / 40; // +/- 20 m/s^2 full vertical range

    const dark = document.documentElement.classList.contains('dark');
    ctx.fillStyle = dark ? '#161412' : '#FFFFFF';
    ctx.fillRect(0, 0, w, h);

    // Subtle horizontal grid lines
    ctx.strokeStyle = dark ? '#1f2329' : '#e4e4e7';
    ctx.lineWidth = 1;
    [-10, 0, 10].forEach((val) => {
      const y = midY - val * scale;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    });

    // Impact guide lines (-6 and +6 m/s^2)
    ctx.setLineDash([4, 4]);
    ctx.strokeStyle = dark ? '#78350f' : '#fbbf24';
    [-6, 6].forEach((val) => {
      const y = midY - val * scale;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Waveform trace
    const pts = plotRef.current;
    if (pts.length > 1) {
      ctx.strokeStyle = dark ? '#e4e4e7' : '#18181b';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < pts.length; i++) {
        const x = (i / (MAX_PLOT_POINTS - 1)) * w;
        const clamped = Math.max(-19.5, Math.min(19.5, pts[i]));
        const y = midY - clamped * scale;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }

    // Y-axis labels
    ctx.fillStyle = dark ? '#71717a' : '#71717a';
    ctx.font = '11px "IBM Plex Mono", monospace';
    ctx.fillText('+10 m/s²', 8, midY - 10 * scale - 4);
    ctx.fillText('0', 8, midY - 4);
    ctx.fillText('-10 m/s²', 8, midY + 10 * scale - 4);
  }, []);

  useEffect(() => {
    drawPlot();
  }, [drawPlot]);

  const recordedLogRef = useRef([]);

  const handleSample = useCallback(
    async (sample, isDemo = false) => {
      recordedLogRef.current.push({
        t: sample.t,
        ax: Number(sample.ax.toFixed(3)),
        ay: Number(sample.ay.toFixed(3)),
        az: Number(sample.az.toFixed(3)),
        lat: latestGpsRef.current.lat ?? '',
        lng: latestGpsRef.current.lng ?? '',
        speed: latestGpsRef.current.speedKmh ?? '',
      });
      if (recordedLogRef.current.length > 6000) recordedLogRef.current.shift();

      plotRef.current.push(sample.az);
      if (plotRef.current.length > MAX_PLOT_POINTS) plotRef.current.shift();
      drawPlot();

      bufferRef.current.push(sample);
      if (bufferRef.current.length > WINDOW_SIZE) bufferRef.current.shift();

      const now = performance.now();
      if (bufferRef.current.length >= 25 && now - lastInferenceRef.current > 200) {
        lastInferenceRef.current = now;
        try {
          const result = await classifySensorWindow(bufferRef.current);
          if (!result) return;
          setPrediction(result);
          setSessionSamples((c) => c + 1);

          const curSpeed = latestGpsRef.current.speedKmh;
          const speedAllowed =
            isDemo || !speedGate || curSpeed === null || curSpeed >= 5;

          if (
            result.topLabel === 'pothole' &&
            result.potholeProb >= threshold &&
            speedAllowed &&
            now - lastDetectionRef.current > COOLDOWN_MS
          ) {
            lastDetectionRef.current = now;
            if (soundEnabled) playImpactBeep();
            const evt = {
              id: `evt-${Date.now()}-${Math.random().toString(16).slice(2, 5)}`,
              timestamp: new Date().toISOString(),
              probability: result.potholeProb,
              severity: result.severity,
              peakG: result.metrics.peakG,
              peakMs2: result.metrics.peakMs2,
              maxJerk: result.metrics.maxJerk,
              lat: latestGpsRef.current.lat,
              lng: latestGpsRef.current.lng,
              speedKmh: curSpeed,
              source: isDemo ? 'DEMO WAVEFORM' : 'LIVE SENSOR',
            };
            setEvents((prev) => [evt, ...prev].slice(0, 50));
          }
        } catch {
          // ignore transient inference error while unloading
        }
      }
    },
    [drawPlot, soundEnabled, speedGate, threshold]
  );

  const motionListenerRef = useRef(null);

  const stopAll = useCallback(() => {
    if (motionListenerRef.current) {
      window.removeEventListener('devicemotion', motionListenerRef.current);
      motionListenerRef.current = null;
    }
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    if (demoTimerRef.current) {
      clearInterval(demoTimerRef.current);
      demoTimerRef.current = null;
    }
    if (wakeLockRef.current) {
      wakeLockRef.current.release?.().catch(() => {});
      wakeLockRef.current = null;
    }
    setMode('idle');
  }, []);

  const startLiveRide = async () => {
    if (!modelMeta) {
      toast.error('Wait for the TensorFlow.js model to finish loading.');
      return;
    }
    if (!('DeviceMotionEvent' in window)) {
      setSensorSupported(false);
      toast.warning('No hardware accelerometer detected on this device. Use "Test Sample Waveform" or upload a CSV ride log.');
      return;
    }

    // Request iOS 13+ motion permission cleanly
    if (typeof DeviceMotionEvent.requestPermission === 'function') {
      try {
        const perm = await DeviceMotionEvent.requestPermission();
        if (perm !== 'granted') {
          toast.error('Motion sensor permission denied. Enable it in browser settings.');
          return;
        }
      } catch {
        toast.error('Motion sensor permission request failed.');
        return;
      }
    }

    stopAll();
    bufferRef.current = [];
    plotRef.current = [];
    recordedLogRef.current = [];
    setMode('live');

    // Keep phone screen awake on handlebar mount
    try {
      if ('wakeLock' in navigator) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      }
    } catch {
      // wake lock optional
    }

    // Real GPS tracking
    if (navigator.geolocation) {
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const speedKmh =
            typeof pos.coords.speed === 'number' && pos.coords.speed >= 0
              ? Number((pos.coords.speed * 3.6).toFixed(1))
              : null;
          const next = {
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            speedKmh,
            accuracy: Math.round(pos.coords.accuracy || 0),
          };
          latestGpsRef.current = next;
          setGps(next);
        },
        () => toast.warning('GPS unavailable — impacts will log without coordinates until lock is acquired.'),
        { enableHighAccuracy: true, maximumAge: 1000, timeout: 10000 }
      );
    }

    const alpha = 0.85;
    let receivedEvent = false;
    const onMotion = (e) => {
      receivedEvent = true;
      const lin = e.acceleration;
      let ax = 0, ay = 0, az = 0;

      if (lin && typeof lin.z === 'number' && lin.z !== null) {
        ax = lin.x || 0;
        ay = lin.y || 0;
        az = lin.z || 0;
      } else if (e.accelerationIncludingGravity) {
        const g = e.accelerationIncludingGravity;
        gravityRef.current.x = alpha * gravityRef.current.x + (1 - alpha) * (g.x || 0);
        gravityRef.current.y = alpha * gravityRef.current.y + (1 - alpha) * (g.y || 0);
        gravityRef.current.z = alpha * gravityRef.current.z + (1 - alpha) * (g.z || 0);
        ax = (g.x || 0) - gravityRef.current.x;
        ay = (g.y || 0) - gravityRef.current.y;
        az = (g.z || 0) - gravityRef.current.z;
      } else {
        return;
      }

      handleSample({ t: performance.now(), ax, ay, az }, false);
    };

    motionListenerRef.current = onMotion;
    window.addEventListener('devicemotion', onMotion);

    setTimeout(() => {
      if (!receivedEvent && motionListenerRef.current === onMotion) {
        setSensorSupported(false);
        toast.info('No accelerometer readings received (normal on desktop PCs). Try "Test Sample Waveform" or upload a CSV.');
      }
    }, 1800);

    toast.success('Ride Monitor active. Mount phone securely and keep eyes on the road.');
  };

  const runDemoWaveform = () => {
    if (!modelMeta) {
      toast.error('Model is still loading.');
      return;
    }
    stopAll();
    bufferRef.current = [];
    plotRef.current = [];
    recordedLogRef.current = [];
    lastDetectionRef.current = 0;
    setMode('demo');

    const stream = buildDemoRideWaveform();
    let idx = 0;
    demoTimerRef.current = setInterval(() => {
      if (idx >= stream.length) {
        stopAll();
        toast.info('Demo waveform replay finished.');
        return;
      }
      // Feed 2 samples every 40ms to match 50 Hz realtime
      handleSample(stream[idx], true);
      idx += 1;
      if (idx < stream.length) handleSample(stream[idx], true);
      idx += 1;
    }, 40);
  };

  const handleCsvUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !modelMeta) return;
    try {
      const text = await file.text();
      const samples = parseRideCsv(text);
      if (samples.length < WINDOW_SIZE) {
        toast.error(`CSV needs at least ${WINDOW_SIZE} rows (~1 second at 50 Hz).`);
        return;
      }
      let found = 0;
      const newEvents = [];
      let lastT = -99999;

      for (let i = 0; i <= samples.length - WINDOW_SIZE; i += 10) {
        const win = samples.slice(i, i + WINDOW_SIZE);
        const res = await classifySensorWindow(win);
        if (
          res &&
          res.topLabel === 'pothole' &&
          res.potholeProb >= threshold &&
          win[0].t - lastT > COOLDOWN_MS
        ) {
          lastT = win[0].t;
          found += 1;
          const mid = win[Math.floor(win.length / 2)];
          newEvents.push({
            id: `csv-${Date.now()}-${found}`,
            timestamp: new Date().toISOString(),
            probability: res.potholeProb,
            severity: res.severity,
            peakG: res.metrics.peakG,
            peakMs2: res.metrics.peakMs2,
            maxJerk: res.metrics.maxJerk,
            lat: mid.lat,
            lng: mid.lng,
            speedKmh: mid.speed,
            source: 'CSV LOG',
          });
        }
      }

      plotRef.current = samples.slice(-MAX_PLOT_POINTS).map((s) => s.az);
      drawPlot();
      if (newEvents.length) setEvents((prev) => [...newEvents, ...prev]);
      toast.success(`Analyzed ${samples.length} rows — detected ${found} pothole event${found === 1 ? '' : 's'}.`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const exportSessionCsv = () => {
    const rows = recordedLogRef.current;
    if (!rows.length) {
      toast.info('No sensor samples recorded yet.');
      return;
    }
    const lines = ['t,ax,ay,az,lat,lng,speed_kmh'];
    rows.forEach((r) => lines.push(`${r.t},${r.ax},${r.ay},${r.az},${r.lat},${r.lng},${r.speed}`));
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `roadguard-ride-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sendEventToReport = (evt) => {
    navigate('/report', {
      state: {
        suggestedTitle: `Auto-detected ${evt.severity.toLowerCase()} pothole impact (${evt.peakG} G)`,
        suggestedCategory: 'Pothole',
        suggestedSeverity: evt.severity,
        suggestedDescription: `Detected by RoadGuard bike-ride TensorFlow.js classifier (${Math.round(
          evt.probability * 100
        )}% probability). Peak vertical shock: ${evt.peakMs2} m/s² (${evt.peakG} G), Max jerk: ${
          evt.maxJerk
        } m/s³.${evt.speedKmh ? ` Rider speed: ${evt.speedKmh} km/h.` : ''}`,
        latitude: evt.lat !== null ? String(evt.lat) : '',
        longitude: evt.lng !== null ? String(evt.lng) : '',
        detectionStatus: 'AI Confirmed',
        detectionMetadata: {
          modelSource: 'bike-pothole-v1.0',
          probability: evt.probability,
          peakG: evt.peakG,
          maxJerk: evt.maxJerk,
          source: evt.source,
        },
      },
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E4E0D8] pb-5 dark:border-[#2E2A25]">
        <div>
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-500">
            Two-Wheeler Accelerometer Classifier
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#1C1917] dark:text-white sm:text-3xl">
            Ride Monitor
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Automatically detects potholes when a bike or scooter passes over them using on-device TensorFlow.js inference.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {mode === 'idle' ? (
            <>
              <button type="button" onClick={startLiveRide} className="btn-primary text-xs">
                <Play className="h-3.5 w-3.5" />
                Start Live Ride
              </button>
              <button type="button" onClick={runDemoWaveform} className="btn-secondary text-xs">
                <Activity className="h-3.5 w-3.5 text-amber-600" />
                Test Sample Waveform (Demo)
              </button>
            </>
          ) : (
            <button type="button" onClick={stopAll} className="btn-danger text-xs">
              <Square className="h-3.5 w-3.5" />
              Stop Monitoring ({mode.toUpperCase()})
            </button>
          )}
        </div>
      </div>

      {/* Model Status Bar */}
      <div className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5">
          <Cpu className="h-4 w-4 text-zinc-600 dark:text-zinc-400" />
          {modelError ? (
            <span className="font-medium text-red-600">{modelError}</span>
          ) : modelMeta ? (
            <span className="text-zinc-700 dark:text-zinc-300">
              <strong className="font-semibold text-[#1C1917] dark:text-white">{modelMeta.name}</strong>{' '}
              v{modelMeta.version} • Val Acc:{' '}
              <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
                {(modelMeta.finalValAccuracy * 100).toFixed(1)}%
              </span>{' '}
              • 50 Hz • 9 physics features
            </span>
          ) : (
            <span className="text-zinc-500">Loading TensorFlow.js neural network weights...</span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => csvInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 font-medium text-zinc-700 hover:text-[#1C1917] dark:text-zinc-300"
          >
            <Upload className="h-3.5 w-3.5" />
            Analyze CSV
          </button>
          <input ref={csvInputRef} type="file" accept=".csv" className="hidden" onChange={handleCsvUpload} />
          <button
            type="button"
            onClick={exportSessionCsv}
            className="inline-flex items-center gap-1.5 font-medium text-zinc-700 hover:text-[#1C1917] dark:text-zinc-300"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => setSoundEnabled((v) => !v)}
            className="inline-flex items-center gap-1 text-zinc-600 hover:text-[#1C1917] dark:text-zinc-400"
          >
            {soundEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            {soundEnabled ? 'Alert ON' : 'Muted'}
          </button>
        </div>
      </div>

      {/* Honesty / Compatibility Notice */}
      {!sensorSupported && (
        <div className="flex items-start gap-2.5 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            No hardware accelerometer is active on this device (expected on desktop laptops). Click{' '}
            <strong>Test Sample Waveform (Demo)</strong> to run a clearly labelled test ride through
            the real TensorFlow.js model, or open this page on an Android/iOS phone mounted on your bike.
          </p>
        </div>
      )}

      {/* Telemetry Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8">
          <div className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E0D8] px-4 py-2.5 dark:border-[#2E2A25]">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Vertical Linear Acceleration (a_z, gravity removed)
              </span>
              <span className="font-mono text-[11px] text-zinc-500 tabular-nums">
                Windows evaluated: {sessionSamples}
              </span>
            </div>
            <div className="p-3">
              <canvas ref={canvasRef} width={760} height={240} className="h-56 w-full rounded border border-zinc-100 dark:border-[#2E2A25]" />
            </div>
          </div>

          {/* Numeric Readout Strip */}
          <div className="grid grid-cols-2 divide-x divide-y divide-zinc-200 overflow-hidden rounded-xl border border-[#E4E0D8] bg-white dark:divide-zinc-800 dark:border-[#2E2A25] dark:bg-[#1F1C19] sm:grid-cols-4 sm:divide-y-0">
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase text-zinc-500">Speed</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#1C1917] tabular-nums dark:text-white">
                {gps.speedKmh !== null ? `${gps.speedKmh}` : '—'} <span className="text-xs font-normal text-zinc-500">km/h</span>
              </p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase text-zinc-500">Peak Shock</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#1C1917] tabular-nums dark:text-white">
                {prediction ? prediction.metrics.peakG : '0.00'} <span className="text-xs font-normal text-zinc-500">G</span>
              </p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase text-zinc-500">Max Jerk</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[#1C1917] tabular-nums dark:text-white">
                {prediction ? prediction.metrics.maxJerk : '0.0'} <span className="text-xs font-normal text-zinc-500">m/s³</span>
              </p>
            </div>
            <div className="p-4">
              <p className="font-mono text-[10px] uppercase text-zinc-500">GPS Fix</p>
              <p className="mt-1 truncate font-mono text-xs font-medium text-zinc-700 dark:text-zinc-300">
                {gps.lat !== null ? formatCoords(gps.lat, gps.lng) : 'No lock'}
              </p>
            </div>
          </div>
        </div>

        {/* Live Classifier Output Panel */}
        <div className="space-y-4 lg:col-span-4">
          <div className="card p-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                Live Inference
              </span>
              {prediction && (
                <span className="font-mono text-[10px] text-zinc-400">
                  {prediction.inferenceMs} ms
                </span>
              )}
            </div>

            <div className="rounded-lg border border-[#E4E0D8] bg-zinc-50 p-4 dark:border-[#2E2A25] dark:bg-[#161412]">
              <p className="font-mono text-[10px] uppercase text-zinc-500">Predicted Surface</p>
              <p className="mt-1 font-mono text-lg font-bold capitalize text-[#1C1917] dark:text-white">
                {prediction ? prediction.topLabel.replace('_', ' ') : 'Awaiting motion'}
              </p>
              {prediction && (
                <p className="mt-0.5 text-xs text-zinc-500">
                  Confidence: {(prediction.topScore * 100).toFixed(1)}%
                </p>
              )}
            </div>

            <div className="space-y-2.5">
              {(prediction?.probabilities || [
                { label: 'smooth_road', score: 0 },
                { label: 'rough_road', score: 0 },
                { label: 'speed_breaker', score: 0 },
                { label: 'pothole', score: 0 },
              ]).map((cls) => (
                <div key={cls.label} className="space-y-1">
                  <div className="flex justify-between font-mono text-[11px]">
                    <span className="text-zinc-700 dark:text-zinc-300">{cls.label}</span>
                    <span className="tabular-nums text-zinc-500">{(cls.score * 100).toFixed(1)}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800">
                    <div
                      className={`h-full transition-all duration-150 ${
                        cls.label === 'pothole'
                          ? 'bg-red-600'
                          : cls.label === 'speed_breaker'
                          ? 'bg-amber-500'
                          : cls.label === 'rough_road'
                          ? 'bg-zinc-500'
                          : 'bg-emerald-600'
                      }`}
                      style={{ width: `${Math.max(0, cls.score * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-[#E4E0D8] pt-3 text-xs dark:border-[#2E2A25]">
              <label className="flex items-center justify-between gap-2 text-zinc-600 dark:text-zinc-400">
                <span>Pothole threshold: <strong className="font-mono">{Math.round(threshold * 100)}%</strong></span>
                <input
                  type="range"
                  min="0.4"
                  max="0.95"
                  step="0.05"
                  value={threshold}
                  onChange={(e) => setThreshold(Number(e.target.value))}
                  className="accent-zinc-900 dark:accent-white"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 text-zinc-600 dark:text-zinc-400">
                <span className="inline-flex items-center gap-1.5">
                  <Gauge className="h-3.5 w-3.5" />
                  Speed gate (≥ 5 km/h)
                </span>
                <input
                  type="checkbox"
                  checked={speedGate}
                  onChange={(e) => setSpeedGate(e.target.checked)}
                  className="accent-zinc-900 dark:accent-white"
                />
              </label>
            </div>
          </div>
        </div>
      </div>

      {/* Detected Pothole Events Log */}
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-[#E4E0D8] px-5 py-3.5 dark:border-[#2E2A25]">
          <h2 className="text-sm font-semibold text-[#1C1917] dark:text-white">
            Detected Pothole Events ({events.length})
          </h2>
          {events.length > 0 && (
            <button
              type="button"
              onClick={() => setEvents([])}
              className="inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-red-600"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear log
            </button>
          )}
        </div>

        {events.length === 0 ? (
          <p className="px-5 py-10 text-center text-xs text-zinc-500">
            No pothole impacts logged in this session. Start Live Ride on a mobile phone or click{' '}
            <strong>Test Sample Waveform (Demo)</strong> to verify real model triggering.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E4E0D8] bg-zinc-50 font-mono uppercase text-zinc-500 dark:border-[#2E2A25] dark:bg-[#161412]">
                <tr>
                  <th className="px-4 py-2.5">Source</th>
                  <th className="px-4 py-2.5">Severity</th>
                  <th className="px-4 py-2.5">Confidence</th>
                  <th className="px-4 py-2.5">Peak G / Jerk</th>
                  <th className="px-4 py-2.5">GPS</th>
                  <th className="px-4 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                {events.map((ev) => (
                  <tr key={ev.id} className="hover:bg-zinc-50 dark:hover:bg-[#1C1917]/50">
                    <td className="px-4 py-3 font-mono text-[11px] text-zinc-600 dark:text-zinc-400">
                      {ev.source}
                    </td>
                    <td className="px-4 py-3"><SeverityBadge severity={ev.severity} /></td>
                    <td className="px-4 py-3 font-mono font-semibold tabular-nums text-zinc-900 dark:text-white">
                      {(ev.probability * 100).toFixed(1)}%
                    </td>
                    <td className="px-4 py-3 font-mono tabular-nums text-zinc-600 dark:text-zinc-300">
                      {ev.peakG} G / {ev.maxJerk} m/s³
                    </td>
                    <td className="px-4 py-3 font-mono text-zinc-500">
                      {ev.lat !== null ? formatCoords(ev.lat, ev.lng) : 'Not locked'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => sendEventToReport(ev)}
                        className="inline-flex items-center gap-1 font-semibold text-electric-600 hover:underline dark:text-electric-400"
                      >
                        Report <ArrowRight className="h-3 w-3" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Honest Technical Note */}
      <p className="text-[11px] leading-relaxed text-zinc-500">
        <strong>Model transparency:</strong> The bundled TensorFlow.js classifier (`public/models/bike-pothole/`)
        was trained using `ml/train_bike_model.mjs` on physics-calibrated two-wheeler accelerometer waveforms.
        Suspension stiffness, tire pressure, and mount rigidity vary across motorcycles — export your own
        labeled CSV ride logs above to retrain and calibrate for your exact vehicle. Never interact with your
        screen while riding.
      </p>
    </div>
  );
}
