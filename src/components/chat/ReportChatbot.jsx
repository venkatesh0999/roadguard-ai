import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BotMessageSquare,
  X,
  Send,
  Camera,
  MapPin,
  RotateCcw,
  Loader2,
  CheckCircle2,
  Navigation,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNotifications } from '../../contexts/NotificationContext';
import { useToast } from '../../contexts/ToastContext';
import { DAMAGE_CATEGORIES, SEVERITY_LEVELS } from '../../config/constants';
import { detectPotholes } from '../../services/potholeDetection';
import {
  createReport,
  findNearbyDuplicateReports,
  getUserReports,
} from '../../services/reportService';
import { validateImageFile } from '../../utils/image';
import {
  formatCoords,
  formatDistance,
  getGoogleMapsDirectionsUrl,
  isValidLatitude,
  isValidLongitude,
  reverseGeocode,
  searchLocation,
} from '../../utils/geo';
import {
  answerGeneralQuery,
  looksLikeQuestionOrCancel,
  looksLikeReportIntent,
} from '../../utils/chatbotAssistant';

function parseCategory(text) {
  const t = text.toLowerCase();
  if (/water|flood|puddle|drain|stagnant/.test(t)) return 'Waterlogging';
  if (/speed\s*breaker|bump|hump/.test(t)) return 'Damaged speed breaker';
  if (/collapse|sinkhole|cave|sunk/.test(t)) return 'Road collapse';
  if (/crack|fracture|alligator|peel/.test(t)) return 'Cracked road';
  if (/pothole|pot hole|hole|pit|crater|ditch/.test(t)) return 'Pothole';
  if (/other|debris|manhole|sign|drainage/.test(t)) return 'Other';
  return DAMAGE_CATEGORIES.find((c) => c.toLowerCase() === t.trim()) || null;
}

function parseSeverity(text) {
  const t = text.toLowerCase();
  if (/critical|emergency|accident|huge|extreme|urgent|life/.test(t)) return 'Critical';
  if (/high|deep|severe|bad|dangerous|big|large|major/.test(t)) return 'High';
  if (/medium|moderate|normal|average/.test(t)) return 'Medium';
  if (/low|small|minor|tiny|shallow/.test(t)) return 'Low';
  return SEVERITY_LEVELS.find((s) => s.toLowerCase() === t.trim()) || null;
}

function parseRawCoords(text) {
  const match = text.match(/(-?\d{1,2}(?:\.\d+)?)\s*,\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (!match) return null;
  const lat = parseFloat(match[1]);
  const lng = parseFloat(match[2]);
  if (isValidLatitude(lat) && isValidLongitude(lng)) return { lat, lng };
  return null;
}

const INITIAL_DRAFT = {
  imageFile: null,
  previewUrl: '',
  category: '',
  severity: '',
  title: '',
  description: '',
  latitude: null,
  longitude: null,
  address: '',
  city: '',
  detectionStatus: 'Manual',
  detectionMetadata: null,
};

function makeMsg(role, text, extra = {}) {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    role,
    text,
    ...extra,
  };
}

export function ReportChatbot() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { refresh: refreshNotifications } = useNotifications();
  const { toast } = useToast();

  const [open, setOpen] = useState(false);
  // Default mode is 'chat' (answers any question naturally!) — report flow starts only on opt-in
  const [step, setStep] = useState('chat'); // chat | photo | category | severity | description | location | confirm | submitted
  const [draft, setDraft] = useState(INITIAL_DRAFT);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);

  const fileInputRef = useRef(null);
  const endRef = useRef(null);
  const initializedRef = useRef(false);

  const pushBot = (text, extra = {}) =>
    setMessages((prev) => [...prev, makeMsg('bot', text, extra)]);
  const pushUser = (text, extra = {}) =>
    setMessages((prev) => [...prev, makeMsg('user', text, extra)]);

  const resetToWelcome = () => {
    if (draft.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(draft.previewUrl);
    setDraft(INITIAL_DRAFT);
    setStep('chat');
    setInput('');
    setMessages([
      makeMsg(
        'bot',
        'Hi! Ask me anything about RoadGuard, check your report status, or tap "Report a Pothole" to submit one right here with auto-GPS.',
        {
          chips: ['Report a Pothole', 'My Reports', 'How Ride Monitor works', 'Open Map'],
        }
      ),
    ]);
  };

  useEffect(() => {
    if (open && !initializedRef.current) {
      initializedRef.current = true;
      resetToWelcome();
    }
  }, [open]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  const startReportFlow = () => {
    if (draft.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(draft.previewUrl);
    setDraft(INITIAL_DRAFT);
    setStep('photo');
    pushBot(
      'Sure! Upload a road photo (I will scan it automatically) or tap "Skip photo". You can type "cancel" anytime to go back to normal chat.'
    );
  };

  const respondAsAssistant = async (text) => {
    let userReports = [];
    if (
      isAuthenticated &&
      user?.id &&
      /\b(my report|my complaint|status|how many|check|track|RG-\d{4}-)/i.test(text)
    ) {
      setBusy(true);
      try {
        userReports = await getUserReports(user.id);
      } catch {
        userReports = [];
      } finally {
        setBusy(false);
      }
    }
    const reply = answerGeneralQuery(text, { isAuthenticated, isAdmin, userReports });
    pushBot(reply.text, {
      link: reply.link,
      chips: reply.chips,
    });
  };

  const handleChipClick = async (chip) => {
    if (busy) return;
    if (chip === 'Report a Pothole') {
      pushUser(chip);
      startReportFlow();
      return;
    }
    pushUser(chip);
    await respondAsAssistant(chip);
  };

  const captureGps = async (currentDraft = draft) => {
    if (!navigator.geolocation) {
      pushBot(
        'Automatic GPS is unavailable in this browser. Type a street/area name (e.g., "MG Road, Bengaluru") or coordinates like "12.9716, 77.5946".'
      );
      return;
    }

    setBusy(true);
    pushBot('Detecting your GPS location automatically...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        const geo = await reverseGeocode(lat, lng);
        const dups = await findNearbyDuplicateReports(lat, lng, 100).catch(() => []);

        const updated = {
          ...currentDraft,
          latitude: lat,
          longitude: lng,
          address: geo?.address || '',
          city: geo?.city || '',
        };
        setDraft(updated);
        setStep('confirm');
        setBusy(false);

        const dupNotice =
          dups.length > 0
            ? ` Heads up: ${dups.length} open report${dups.length > 1 ? 's' : ''} already exist nearby (${dups[0].report_code}, ${formatDistance(dups[0].distance_meters)}).`
            : '';

        pushBot(
          `Got your location: ${geo?.address ? `${geo.address} ` : ''}(${formatCoords(lat, lng)}).${dupNotice} Please confirm below to submit automatically!`,
          { isSummary: true, summary: updated, hasDuplicates: dups.length > 0 }
        );
      },
      (err) => {
        setBusy(false);
        pushBot(
          err.code === 1
            ? 'Location permission was denied. Type a street/place name (e.g., "Indiranagar, Bengaluru") or exact coordinates ("12.9716, 77.5946").'
            : 'Could not lock GPS automatically. Type the place name or coordinates ("lat, lng"), or tap Share My GPS to retry.'
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const moveToLocationStep = (updatedDraft) => {
    setDraft(updatedDraft);
    setStep('location');
    captureGps(updatedDraft);
  };

  const handlePhotoUpload = (file) => {
    if (!file) return;
    const { valid, error } = validateImageFile(file);
    if (!valid) {
      toast.error(error);
      return;
    }

    if (draft.previewUrl?.startsWith('blob:')) URL.revokeObjectURL(draft.previewUrl);
    const previewUrl = URL.createObjectURL(file);
    pushUser(file.name, { imageUrl: previewUrl });
    setBusy(true);

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = async () => {
      try {
        const res = await detectPotholes(img, { confidenceThreshold: 0.25 });
        if (res.detections?.length > 0 && res.autoFill?.hasDetections) {
          const nextDraft = {
            ...draft,
            imageFile: file,
            previewUrl,
            category: res.autoFill.suggestedCategory,
            severity: res.autoFill.suggestedSeverity,
            title: res.autoFill.suggestedTitle,
            description: res.autoFill.suggestedDescription,
            detectionStatus: 'AI Confirmed',
            detectionMetadata: {
              modelSource: res.modelName,
              confirmedBoxes: res.detections,
              totalDetected: res.detections.length,
              analyzedAt: new Date().toISOString(),
            },
          };
          setDraft(nextDraft);
          pushBot(
            `Scanned photo: found ${res.detections.length} pothole${
              res.detections.length > 1 ? 's' : ''
            } (${Math.round(res.autoFill.maxConfidence * 100)}% max confidence). Pre-filled Pothole (${res.autoFill.suggestedSeverity} severity). Let me capture your GPS location next!`
          );
          setBusy(false);
          moveToLocationStep(nextDraft);
          return;
        }

        const nextDraft = {
          ...draft,
          imageFile: file,
          previewUrl,
          detectionStatus: 'Manual',
          detectionMetadata: null,
        };
        setDraft(nextDraft);
        setStep('category');
        pushBot(
          'Photo attached! I could not confirm a pothole with high confidence automatically. Which type of road damage is it?'
        );
      } catch {
        const nextDraft = { ...draft, imageFile: file, previewUrl };
        setDraft(nextDraft);
        setStep('category');
        pushBot('Photo attached! Which type of road damage would you like to report?');
      } finally {
        setBusy(false);
      }
    };
    img.onerror = () => {
      setBusy(false);
      pushBot('Could not read that image. Please try another JPG, PNG, or WEBP file.');
    };
    img.src = previewUrl;
  };

  const handleSkipPhoto = () => {
    pushUser('Skip photo');
    setStep('category');
    pushBot('No problem. Which type of road damage are you reporting?');
  };

  const handleCategoryPick = (cat) => {
    pushUser(cat);
    setDraft((prev) => ({ ...prev, category: cat }));
    setStep('severity');
    pushBot(`Got it — ${cat}. How severe is the damage?`);
  };

  const handleSeverityPick = (sev) => {
    pushUser(sev);
    setDraft((prev) => ({ ...prev, severity: sev }));
    setStep('description');
    pushBot('Briefly describe the hazard (e.g., "Deep hole near bus stop, dangerous at night").');
  };

  const handleSubmitReport = async (finalDraft = draft) => {
    if (!isAuthenticated || !user?.id) {
      pushBot('Please sign in first so I can save this report to your account.');
      return;
    }
    if (!isValidLatitude(finalDraft.latitude) || !isValidLongitude(finalDraft.longitude)) {
      setStep('location');
      pushBot('I still need valid GPS coordinates before submitting. Tap Share My GPS or type a location name.');
      return;
    }

    setBusy(true);
    try {
      const saved = await createReport({
        userId: user.id,
        payload: {
          title:
            finalDraft.title?.trim() ||
            `${finalDraft.category || 'Road damage'} (${finalDraft.severity || 'Medium'} severity)`,
          description: finalDraft.description || '',
          category: finalDraft.category || 'Pothole',
          severity: finalDraft.severity || 'Medium',
          latitude: Number(finalDraft.latitude),
          longitude: Number(finalDraft.longitude),
          address: finalDraft.address || '',
          city: finalDraft.city || '',
          detection_status: finalDraft.detectionStatus || 'Manual',
          detection_metadata: finalDraft.detectionMetadata || null,
        },
        imageFile: finalDraft.imageFile,
      });
      await refreshNotifications();
      setStep('chat');
      setDraft(INITIAL_DRAFT);
      pushBot(`Report submitted successfully! Your tracking ID is ${saved.report_code}.`, {
        submitted: saved,
      });
      toast.success(`Report ${saved.report_code} submitted!`);
    } catch (err) {
      pushBot(`Sorry, could not submit report: ${err.message}`);
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleLocationText = async (text) => {
    const raw = parseRawCoords(text);
    if (raw) {
      setBusy(true);
      const geo = await reverseGeocode(raw.lat, raw.lng);
      const dups = await findNearbyDuplicateReports(raw.lat, raw.lng, 100).catch(() => []);
      const updated = {
        ...draft,
        latitude: Number(raw.lat.toFixed(6)),
        longitude: Number(raw.lng.toFixed(6)),
        address: geo?.address || '',
        city: geo?.city || '',
      };
      setDraft(updated);
      setStep('confirm');
      setBusy(false);
      pushBot(
        `Coordinates locked: ${formatCoords(updated.latitude, updated.longitude)}${
          updated.address ? ` — ${updated.address}` : ''
        }.${dups.length ? ` (${dups.length} open report nearby.)` : ''} Ready to submit?`,
        { isSummary: true, summary: updated, hasDuplicates: dups.length > 0 }
      );
      return;
    }

    setBusy(true);
    const results = await searchLocation(text);
    setBusy(false);
    if (!results.length) {
      pushBot('Could not find that place. Try adding the city name, or enter coordinates like "12.9716, 77.5946".');
      return;
    }
    pushBot('Pick the closest matching location:', { locationOptions: results });
  };

  const handlePickLocationOption = async (opt) => {
    pushUser(opt.displayName.split(',').slice(0, 2).join(', '));
    const lat = Number(opt.lat.toFixed(6));
    const lng = Number(opt.lng.toFixed(6));
    const dups = await findNearbyDuplicateReports(lat, lng, 100).catch(() => []);
    const updated = {
      ...draft,
      latitude: lat,
      longitude: lng,
      address: opt.displayName,
      city: opt.city || '',
    };
    setDraft(updated);
    setStep('confirm');
    pushBot(
      `Location set to ${opt.displayName.split(',').slice(0, 3).join(', ')} (${formatCoords(lat, lng)}).${
        dups.length ? ` Note: ${dups.length} open report nearby.` : ''
      } Ready to submit?`,
      { isSummary: true, summary: updated, hasDuplicates: dups.length > 0 }
    );
  };

  const handleSend = async (e) => {
    e?.preventDefault();
    const text = input.trim();
    if (!text || busy) return;
    setInput('');
    pushUser(text);

    const lower = text.toLowerCase();
    if (lower === 'restart' || lower === 'reset') {
      resetToWelcome();
      return;
    }

    // In general chat mode: answer ANY query naturally, and only start report flow if asked
    if (step === 'chat') {
      if (looksLikeReportIntent(text)) {
        startReportFlow();
        return;
      }
      await respondAsAssistant(text);
      return;
    }

    // Allow users to cancel or ask a side question mid-report without getting trapped!
    const interrupt = looksLikeQuestionOrCancel(text);
    if (interrupt === 'cancel') {
      setStep('chat');
      setDraft(INITIAL_DRAFT);
      pushBot('Okay, cancelled that report draft. Ask me anything or tap "Report a Pothole" whenever you are ready.', {
        chips: ['Report a Pothole', 'My Reports', 'Open Map'],
      });
      return;
    }
    if (interrupt === 'question' && step !== 'description' && step !== 'location') {
      await respondAsAssistant(text);
      pushBot('(Your report draft is still saved — continue above or type "cancel" to stop.)');
      return;
    }

    if (step === 'photo') {
      const cat = parseCategory(text);
      if (cat) {
        setDraft((prev) => ({ ...prev, category: cat, description: text, title: text.slice(0, 90) }));
        setStep('severity');
        pushBot(`Understood — ${cat}. How severe is it?`);
      } else {
        setStep('category');
        pushBot('Thanks! Which road damage category matches this best?');
      }
      return;
    }

    if (step === 'category') {
      const cat = parseCategory(text) || 'Other';
      setDraft((prev) => ({ ...prev, category: cat }));
      setStep('severity');
      pushBot(`Category set to ${cat}. How severe is the damage?`);
      return;
    }

    if (step === 'severity') {
      const sev = parseSeverity(text) || 'Medium';
      setDraft((prev) => ({ ...prev, severity: sev }));
      setStep('description');
      pushBot(`Severity set to ${sev}. Please add a short description of the road hazard.`);
      return;
    }

    if (step === 'description') {
      const next = {
        ...draft,
        description: text,
        title: draft.title || (text.length > 72 ? `${text.slice(0, 69)}...` : text),
      };
      moveToLocationStep(next);
      return;
    }

    if (step === 'location') {
      await handleLocationText(text);
      return;
    }

    if (step === 'confirm') {
      if (/^(yes|y|submit|confirm|send|ok|sure|go ahead)/.test(lower)) {
        await handleSubmitReport(draft);
      } else if (/change|location|gps|wrong/.test(lower)) {
        setStep('location');
        pushBot('Type a new place name or coordinates ("lat, lng"), or tap Share My GPS.');
      } else {
        await respondAsAssistant(text);
        pushBot('Tap Confirm & Submit Report above, type "yes" to submit, or "cancel" to stop.');
      }
    }
  };

  return (
    <>
      {/* Sleek circular chatbot icon button */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open RoadGuard Chatbot"
          title="RoadGuard Assistant"
          className="fixed bottom-5 right-5 z-[9990] flex items-center justify-center rounded-full bg-[#1B5E4A] text-white shadow-lg ring-2 ring-white/80 transition hover:scale-105 hover:bg-[#154B3B] focus:outline-none focus:ring-2 focus:ring-[#1B5E4A] focus:ring-offset-2 dark:ring-[#1F1C19]"
          style={{ height: '52px', width: '52px' }}
        >
          <BotMessageSquare className="h-6 w-6" />
        </button>
      )}

      {/* Chat Drawer */}
      {open && (
        <div
          className="fixed bottom-4 right-4 z-[9995] flex h-[560px] max-h-[84vh] w-[380px] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-2xl border border-[#E4E0D8] bg-white shadow-2xl dark:border-[#3A342E] dark:bg-[#1F1C19]"
          role="dialog"
          aria-label="RoadGuard Assistant"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#E4E0D8] bg-[#1B5E4A] px-4 py-3 text-white dark:border-[#2E2A25]">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
                <BotMessageSquare className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold leading-tight">RoadGuard Assistant</h2>
                <p className="text-[11px] text-[#D7EBE2]">Ask questions or submit a report</p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={resetToWelcome}
                title="Reset chat"
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-[#F6F5F1] p-3.5 dark:bg-[#161412]">
            {messages.map((m) => (
              <div
                key={m.id}
                className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-[#1B5E4A] text-white'
                      : 'border border-[#E4E0D8] bg-white text-[#1C1917] dark:border-[#2E2A25] dark:bg-[#1F1C19] dark:text-[#F5F3EF]'
                  }`}
                >
                  {m.imageUrl && (
                    <img
                      src={m.imageUrl}
                      alt="Uploaded road hazard"
                      className="mb-2 max-h-36 w-full rounded-lg object-cover"
                    />
                  )}
                  <p className="whitespace-pre-wrap">{m.text}</p>

                  {m.link && (
                    <Link
                      to={m.link.to}
                      onClick={() => setOpen(false)}
                      className="mt-2 inline-flex items-center gap-1 font-semibold text-[#1B5E4A] hover:underline dark:text-[#7CB9A2]"
                    >
                      {m.link.label} <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}

                  {m.locationOptions && (
                    <div className="mt-2 space-y-1.5">
                      {m.locationOptions.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handlePickLocationOption(opt)}
                          className="block w-full rounded-lg border border-[#E4E0D8] bg-[#F6F5F1] px-2.5 py-1.5 text-left text-[11px] text-stone-800 hover:border-[#1B5E4A] dark:border-[#3A342E] dark:bg-[#161412] dark:text-stone-200"
                        >
                          {opt.displayName}
                        </button>
                      ))}
                    </div>
                  )}

                  {m.isSummary && m.summary && (
                    <div className="mt-2.5 space-y-2 rounded-xl border border-[#E4E0D8] bg-[#F6F5F1] p-2.5 text-[11px] dark:border-[#3A342E] dark:bg-[#161412]">
                      {m.hasDuplicates && (
                        <div className="flex items-center gap-1.5 font-medium text-amber-700 dark:text-amber-300">
                          <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                          <span>Similar open report exists within 100 m</span>
                        </div>
                      )}
                      {m.summary.previewUrl && (
                        <img
                          src={m.summary.previewUrl}
                          alt="Summary preview"
                          className="h-24 w-full rounded-lg object-cover"
                        />
                      )}
                      <div className="space-y-0.5 text-stone-700 dark:text-stone-300">
                        <p><strong>Category:</strong> {m.summary.category}</p>
                        <p><strong>Severity:</strong> {m.summary.severity}</p>
                        <p><strong>Title:</strong> {m.summary.title}</p>
                        <p className="font-mono text-[10px]">
                          GPS: {formatCoords(m.summary.latitude, m.summary.longitude)}
                        </p>
                      </div>
                      {isAuthenticated ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => handleSubmitReport(m.summary)}
                          className="btn-primary w-full py-2 text-xs"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Confirm &amp; Submit Report
                        </button>
                      ) : (
                        <Link
                          to="/login"
                          onClick={() => setOpen(false)}
                          className="btn-primary w-full py-2 text-xs"
                        >
                          Sign in to Submit
                        </Link>
                      )}
                    </div>
                  )}

                  {m.submitted && (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      <Link
                        to={`/reports/${m.submitted.id}`}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1B5E4A] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#154B3B]"
                      >
                        View Report <ArrowRight className="h-3 w-3" />
                      </Link>
                      {getGoogleMapsDirectionsUrl(m.submitted.latitude, m.submitted.longitude) && (
                        <a
                          href={getGoogleMapsDirectionsUrl(m.submitted.latitude, m.submitted.longitude)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg border border-[#D8D3C9] bg-white px-2.5 py-1.5 text-[11px] font-semibold text-stone-800 hover:bg-stone-50"
                        >
                          <Navigation className="h-3 w-3" />
                          Directions
                        </a>
                      )}
                    </div>
                  )}
                </div>

                {/* Contextual chips attached to assistant replies */}
                {m.role === 'bot' && m.chips?.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {m.chips.map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        onClick={() => handleChipClick(chip)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                          chip === 'Report a Pothole'
                            ? 'border-[#1B5E4A] bg-[#EFF6F3] text-[#1B5E4A] hover:bg-[#D7EBE2]'
                            : 'border-[#D8D3C9] bg-white text-stone-700 hover:border-[#1B5E4A] dark:border-[#3A342E] dark:bg-[#1F1C19] dark:text-stone-300'
                        }`}
                      >
                        {chip}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="flex items-center gap-2 text-xs text-stone-500">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1B5E4A]" />
                <span>Thinking...</span>
              </div>
            )}

            {/* Step-specific report chips */}
            {!busy && step === 'photo' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#1B5E4A] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B5E4A] hover:bg-[#EFF6F3]"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Upload Photo
                </button>
                <button
                  type="button"
                  onClick={handleSkipPhoto}
                  className="rounded-full border border-[#D8D3C9] bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  Skip photo
                </button>
              </div>
            )}

            {!busy && step === 'category' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {DAMAGE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryPick(cat)}
                    className="rounded-full border border-[#D8D3C9] bg-white px-3 py-1 text-xs font-medium text-stone-800 hover:border-[#1B5E4A] hover:text-[#1B5E4A] dark:border-[#3A342E] dark:bg-[#1F1C19] dark:text-stone-200"
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            {!busy && step === 'severity' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {SEVERITY_LEVELS.map((sev) => (
                  <button
                    key={sev}
                    type="button"
                    onClick={() => handleSeverityPick(sev)}
                    className="rounded-full border border-[#D8D3C9] bg-white px-3 py-1 text-xs font-medium text-stone-800 hover:border-[#1B5E4A] hover:text-[#1B5E4A] dark:border-[#3A342E] dark:bg-[#1F1C19] dark:text-stone-200"
                  >
                    {sev}
                  </button>
                ))}
              </div>
            )}

            {!busy && step === 'location' && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => captureGps(draft)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#1B5E4A] bg-white px-3 py-1.5 text-xs font-semibold text-[#1B5E4A] hover:bg-[#EFF6F3]"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Share My GPS
                </button>
              </div>
            )}

            <div ref={endRef} />
          </div>

          {/* Input Composer */}
          <form
            onSubmit={handleSend}
            className="flex items-center gap-2 border-t border-[#E4E0D8] bg-white p-2.5 dark:border-[#2E2A25] dark:bg-[#1F1C19]"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/jpg,image/png,image/webp"
              className="hidden"
              onChange={(e) => {
                handlePhotoUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Attach road photo to report"
              aria-label="Attach road photo"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#D8D3C9] text-stone-600 hover:bg-stone-50 dark:border-[#3A342E] dark:text-stone-300"
            >
              <Camera className="h-4 w-4" />
            </button>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                step === 'location'
                  ? 'Type area name or lat, lng...'
                  : step === 'confirm'
                  ? 'Type "yes" to submit or "cancel"...'
                  : 'Ask a question or type "report pothole"...'
              }
              className="flex-1 rounded-lg border border-[#D8D3C9] bg-[#F6F5F1] px-3 py-2 text-xs text-[#1C1917] placeholder:text-stone-400 focus:border-[#1B5E4A] focus:outline-none dark:border-[#3A342E] dark:bg-[#161412] dark:text-[#F5F3EF]"
            />
            <button
              type="submit"
              disabled={!input.trim() || busy}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1B5E4A] text-white hover:bg-[#154B3B] disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}
    </>
  );
}
