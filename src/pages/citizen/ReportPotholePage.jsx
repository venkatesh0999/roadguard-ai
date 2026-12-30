import { lazy, Suspense, useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams, Link } from 'react-router-dom';
import { Crosshair, Send, AlertTriangle, CheckCircle2, MapPin, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { useToast } from '../../contexts/ToastContext';
import { ImageUploader } from '../../components/ai/ImageUploader';
import { detectPotholes } from '../../services/potholeDetection';
import { createReport, findNearbyDuplicateReports } from '../../services/reportService';
import { DAMAGE_CATEGORIES, SEVERITY_LEVELS } from '../../config/constants';
import { formatDistance, isValidLatitude, isValidLongitude, reverseGeocode } from '../../utils/geo';

const LazyLocationPickerMap = lazy(() =>
  import('../../components/map/LocationPickerMap').then((m) => ({ default: m.LocationPickerMap }))
);

export function ReportPotholePage() {
  const { user } = useAuth();
  const { refresh: refreshNotifications } = useNotifications();
  const { toast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  // Carry over data from AI detection page or map click URL params
  const carried = location.state || {};
  const paramLat = searchParams.get('lat') || '';
  const paramLng = searchParams.get('lng') || '';

  const [imageFile, setImageFile] = useState(carried.imageFile || null);
  const [previewUrl, setPreviewUrl] = useState(carried.previewUrl || '');
  const [title, setTitle] = useState(carried.suggestedTitle || '');
  const [description, setDescription] = useState(carried.suggestedDescription || '');
  const [category, setCategory] = useState(carried.suggestedCategory || 'Pothole');
  const [severity, setSeverity] = useState(carried.suggestedSeverity || 'Medium');
  const [latitude, setLatitude] = useState(paramLat || carried.latitude || '');
  const [longitude, setLongitude] = useState(paramLng || carried.longitude || '');
  const [address, setAddress] = useState('');
  const [landmark, setLandmark] = useState('');
  const [city, setCity] = useState('');
  const [detectionStatus, setDetectionStatus] = useState(carried.detectionStatus || 'Manual');
  const [detectionMetadata, setDetectionMetadata] = useState(carried.detectionMetadata || null);
  const [autoScanning, setAutoScanning] = useState(false);
  const [autoFillBanner, setAutoFillBanner] = useState('');

  const [locating, setLocating] = useState(false);
  const [geocoding, setGeocoding] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [nearbyDuplicates, setNearbyDuplicates] = useState([]);
  const [formError, setFormError] = useState('');

  // Auto-check duplicate reports when valid GPS coordinates change
  useEffect(() => {
    if (!isValidLatitude(latitude) || !isValidLongitude(longitude)) {
      setNearbyDuplicates([]);
      return;
    }
    const timer = setTimeout(() => {
      findNearbyDuplicateReports(Number(latitude), Number(longitude), 100)
        .then(setNearbyDuplicates)
        .catch(() => setNearbyDuplicates([]));
    }, 450);
    return () => clearTimeout(timer);
  }, [latitude, longitude]);

  const handleImageSelect = (file) => {
    if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    const nextUrl = URL.createObjectURL(file);
    setImageFile(file);
    setPreviewUrl(nextUrl);
    setAutoFillBanner('');
    setDetectionStatus('Manual');
    setDetectionMetadata(null);

    // Automatically run built-in YOLO26n ONNX pothole detector and auto-fill form fields!
    setAutoScanning(true);
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      try {
        const res = await detectPotholes(img, { confidenceThreshold: 0.25 });
        if (res.detections?.length > 0 && res.autoFill?.hasDetections) {
          setCategory(res.autoFill.suggestedCategory);
          setSeverity(res.autoFill.suggestedSeverity);
          setTitle((prev) => prev.trim() || res.autoFill.suggestedTitle);
          setDescription((prev) => prev.trim() || res.autoFill.suggestedDescription);
          setDetectionStatus('AI Confirmed');
          setDetectionMetadata({
            modelSource: res.modelName,
            confirmedBoxes: res.detections,
            totalDetected: res.detections.length,
            analyzedAt: new Date().toISOString(),
          });
          setAutoFillBanner(
            `Detected ${res.detections.length} pothole${
              res.detections.length > 1 ? 's' : ''
            } (${Math.round(res.autoFill.maxConfidence * 100)}% max confidence). Category, severity, title, and description were auto-filled — please review.`
          );
          toast.success('Photo analyzed — report fields auto-filled!');
        } else {
          setAutoFillBanner(
            'Photo scanned — no high-confidence pothole found. Please fill in the damage details manually.'
          );
        }
      } catch {
        setAutoFillBanner('');
      } finally {
        setAutoScanning(false);
      }
    };
    img.onerror = () => setAutoScanning(false);
    img.src = nextUrl;
  };

  const handleImageRemove = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl('');
    setDetectionStatus('Manual');
    setDetectionMetadata(null);
    setAutoFillBanner('');
  };

  const applyCoordinates = async (lat, lng) => {
    setLatitude(Number(lat).toFixed(6));
    setLongitude(Number(lng).toFixed(6));
    setGeocoding(true);
    const geo = await reverseGeocode(lat, lng);
    setGeocoding(false);
    if (geo) {
      if (geo.address) setAddress(geo.address);
      if (geo.city) setCity(geo.city);
    }
  };

  const handleDetectLocation = () => {
    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported by your browser. Please pick on the map or enter coordinates manually.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        setLocating(false);
        await applyCoordinates(pos.coords.latitude, pos.coords.longitude);
        toast.success('GPS location detected from your device.');
      },
      (err) => {
        setLocating(false);
        toast.error(
          err.code === 1
            ? 'Location permission denied. Select a point manually on the map below.'
            : 'Could not detect GPS location. Try clicking directly on the map.'
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    if (title.trim().length < 3) {
      setFormError('Please provide a clear report title (at least 3 characters).');
      return;
    }
    if (!latitude || !longitude || !isValidLatitude(latitude) || !isValidLongitude(longitude)) {
      setFormError(
        'Please provide real GPS coordinates using "Detect My Location", clicking the map, or entering valid latitude (-90 to 90) and longitude (-180 to 180).'
      );
      return;
    }

    setSubmitting(true);
    setUploadProgress(5);
    try {
      const saved = await createReport({
        userId: user.id,
        payload: {
          title,
          description,
          category,
          severity,
          latitude: Number(latitude),
          longitude: Number(longitude),
          address,
          landmark,
          city,
          detection_status: detectionStatus,
          detection_metadata: detectionMetadata,
        },
        imageFile,
        onProgress: setUploadProgress,
      });
      await refreshNotifications();
      toast.success(`Report ${saved.report_code} saved successfully!`);
      navigate(`/reports/${saved.id}`, { replace: true });
    } catch (err) {
      setFormError(err.message || 'Failed to save report. Please try again.');
      toast.error(err.message || 'Submission failed.');
      setUploadProgress(0);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
            Report Road Damage
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Submit road hazard photographs with verified GPS coordinates for inspection and repair.
          </p>
        </div>
        <Link to="/ai-detection" className="btn-secondary text-xs">
          Detailed Photo Tool
        </Link>
      </div>

      {autoScanning && (
        <div className="flex items-center gap-2.5 rounded-lg border border-[#D7EBE2] bg-[#EFF6F3] p-3.5 text-xs font-medium text-[#154B3B] dark:border-[#2F8568]/40 dark:bg-[#1B5E4A]/20 dark:text-[#A7D4C0]">
          <Loader2 className="h-4 w-4 animate-spin shrink-0" />
          <span>Analyzing road photograph to detect potholes and auto-fill report details...</span>
        </div>
      )}

      {autoFillBanner && !autoScanning && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[#D7EBE2] bg-[#EFF6F3] p-3.5 text-xs text-[#154B3B] dark:border-[#2F8568]/40 dark:bg-[#1B5E4A]/20 dark:text-[#C5E4D6]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{autoFillBanner}</p>
        </div>
      )}

      {detectionMetadata && (
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            <strong>Attached from Analysis Tool:</strong> Status set to{' '}
            <span className="font-semibold">{detectionStatus}</span> with{' '}
            {detectionMetadata.confirmedBoxes?.length || 0} confirmed region(s).
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {formError && (
          <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
            {formError}
          </div>
        )}

        {/* Section 1: Evidence Photo */}
        <div className="card p-5 sm:p-6">
          <h2 className="mb-4 text-base font-bold text-slate-900 dark:text-white">
            1. Road Damage Photograph
          </h2>
          <ImageUploader
            file={imageFile}
            previewUrl={previewUrl}
            onSelect={handleImageSelect}
            onRemove={handleImageRemove}
            label=""
          />
          {submitting && uploadProgress > 0 && uploadProgress < 100 && (
            <div className="mt-4 space-y-1">
              <div className="flex justify-between text-xs text-slate-500">
                <span>Compressing & uploading image...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-navy-800">
                <div
                  className="h-full rounded-full bg-electric-600 transition-all"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Section 2: Damage Details */}
        <div className="card space-y-4 p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            2. Damage Details
          </h2>

          <div>
            <label htmlFor="report-title" className="label-text">Report Title *</label>
            <input
              id="report-title"
              type="text"
              required
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Deep pothole near bus stop on MG Road"
              className="input-field"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="report-category" className="label-text">Damage Category *</label>
              <select
                id="report-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="input-field"
              >
                {DAMAGE_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="report-severity" className="label-text">Severity Level *</label>
              <select
                id="report-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value)}
                className="input-field"
              >
                {SEVERITY_LEVELS.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="report-desc" className="label-text">Description</label>
            <textarea
              id="report-desc"
              rows={4}
              maxLength={2000}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the size, traffic impact, visibility hazards, or whether rain worsens it..."
              className="input-field"
            />
          </div>
        </div>

        {/* Section 3: GPS Location */}
        <div className="card space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                3. Exact GPS Location *
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Use your device GPS, click the map, or drag the marker. Coordinates are never fabricated.
              </p>
            </div>
            <button
              type="button"
              onClick={handleDetectLocation}
              disabled={locating}
              className="btn-secondary py-2 text-xs"
            >
              <Crosshair className={`h-4 w-4 text-electric-600 ${locating ? 'animate-spin' : ''}`} />
              {locating ? 'Detecting...' : 'Detect My Location'}
            </button>
          </div>

          <Suspense
            fallback={
              <div className="flex h-[280px] items-center justify-center rounded-2xl border border-slate-200 text-xs text-slate-500">
                Loading OpenStreetMap picker...
              </div>
            }
          >
            <LazyLocationPickerMap
              latitude={latitude}
              longitude={longitude}
              onChange={applyCoordinates}
              height="280px"
            />
          </Suspense>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="report-lat" className="label-text">Latitude *</label>
              <input
                id="report-lat"
                type="number"
                step="any"
                required
                value={latitude}
                onChange={(e) => setLatitude(e.target.value)}
                placeholder="e.g. 12.971599"
                className="input-field font-mono"
              />
            </div>
            <div>
              <label htmlFor="report-lng" className="label-text">Longitude *</label>
              <input
                id="report-lng"
                type="number"
                step="any"
                required
                value={longitude}
                onChange={(e) => setLongitude(e.target.value)}
                placeholder="e.g. 77.594566"
                className="input-field font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="report-city" className="label-text">City / Area</label>
              <input
                id="report-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={geocoding ? 'Fetching location...' : 'e.g. Bengaluru'}
                className="input-field"
              />
            </div>
            <div>
              <label htmlFor="report-landmark" className="label-text">Nearby Landmark</label>
              <input
                id="report-landmark"
                type="text"
                value={landmark}
                onChange={(e) => setLandmark(e.target.value)}
                placeholder="e.g. Opposite Metro Gate 2"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label htmlFor="report-address" className="label-text">Full Address</label>
            <input
              id="report-address"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={geocoding ? 'Looking up address via OpenStreetMap...' : 'Enter street name or area'}
              className="input-field"
            />
          </div>

          {/* Duplicate Report Detection Alert */}
          {nearbyDuplicates.length > 0 && (
            <div className="rounded-xl border border-orange-200 bg-orange-50 p-4 text-xs text-orange-900 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-200">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-orange-600 dark:text-orange-400" />
                <div className="space-y-1.5">
                  <p className="font-bold">
                    Possible Duplicate Reports Nearby (within 100 meters)
                  </p>
                  <ul className="space-y-1">
                    {nearbyDuplicates.map((dup) => (
                      <li key={dup.id} className="flex flex-wrap items-center gap-2">
                        <MapPin className="h-3.5 w-3.5" />
                        <span className="font-mono font-semibold">{dup.report_code}</span>
                        <span>— {dup.title} ({formatDistance(dup.distance_meters)})</span>
                        <span className="rounded bg-white/80 px-1.5 py-0.5 font-semibold text-orange-800 dark:bg-navy-900 dark:text-orange-300">
                          {dup.report_status}
                        </span>
                      </li>
                    ))}
                  </ul>
                  <p className="pt-1 opacity-80">
                    You may still submit if this is a distinct road hazard.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="btn-secondary"
            disabled={submitting}
          >
            Cancel
          </button>
          <button type="submit" disabled={submitting} className="btn-primary px-7 py-3">
            {submitting ? (
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {submitting ? 'Submitting Report...' : 'Submit Road Report'}
          </button>
        </div>
      </form>
    </div>
  );
}
