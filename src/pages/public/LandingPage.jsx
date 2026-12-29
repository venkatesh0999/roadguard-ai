import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Camera,
  MapPin,
  ShieldCheck,
  ScanSearch,
  BarChart3,
  BellRing,
  CheckCircle2,
  ChevronDown,
  Map as MapIcon,
  Wrench,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import heroImage from '../../assets/hero-road-ai.jpg';
import { getPublicRepairShowcase, getPublicReports } from '../../services/reportService';
import {
  LANDING_FAQS,
  SAMPLE_LANDING_STATS,
  SAMPLE_TESTIMONIALS,
} from '../../utils/sampleData';
import { FREE_TIER_LIMITS } from '../../config/constants';
import { isSupabaseConfigured } from '../../config/supabase';

const LazyPotholeMap = lazy(() =>
  import('../../components/map/PotholeMap').then((m) => ({ default: m.PotholeMap }))
);

function BeforeAfterIllustration() {
  const [slider, setSlider] = useState(50);

  return (
    <div className="space-y-3">
      <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 select-none dark:border-navy-700 sm:h-80">
        {/* AFTER (Repaved smooth road) */}
        <svg viewBox="0 0 800 400" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="afterAsphalt" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1f2937" />
              <stop offset="100%" stopColor="#111827" />
            </linearGradient>
          </defs>
          <rect width="800" height="400" fill="url(#afterAsphalt)" />
          <rect x="0" y="0" width="800" height="22" fill="#334155" />
          <rect x="0" y="378" width="800" height="22" fill="#334155" />
          <line x1="0" y1="200" x2="800" y2="200" stroke="#f8fafc" strokeWidth="10" strokeDasharray="52 38" />
          <circle cx="670" cy="70" r="26" fill="#10b981" fillOpacity="0.18" stroke="#10b981" strokeWidth="2" />
          <path d="M658 70l8 8 16-16" stroke="#34d399" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </svg>

        {/* BEFORE (Damaged pothole road, clipped by slider) */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}
        >
          <svg viewBox="0 0 800 400" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
            <defs>
              <linearGradient id="beforeAsphalt" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#374151" />
                <stop offset="100%" stopColor="#1f2937" />
              </linearGradient>
            </defs>
            <rect width="800" height="400" fill="url(#beforeAsphalt)" />
            <rect x="0" y="0" width="800" height="22" fill="#475569" />
            <rect x="0" y="378" width="800" height="22" fill="#475569" />
            <line x1="0" y1="200" x2="800" y2="200" stroke="#cbd5e1" strokeWidth="10" strokeDasharray="52 38" opacity="0.6" />
            {/* Cracks */}
            <path d="M220 210 L170 165 M220 210 L260 270 M380 185 L430 140 M355 245 L310 310" stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
            {/* Pothole cavity */}
            <path
              d="M235 190 C260 140, 360 135, 395 180 C435 225, 390 275, 325 270 C255 268, 210 235, 235 190 Z"
              fill="#0b1120"
              stroke="#64748b"
              strokeWidth="6"
            />
            <path
              d="M265 200 C285 170, 345 168, 370 198 C392 225, 360 250, 320 248 C278 246, 250 225, 265 200 Z"
              fill="#1e293b"
            />
            {/* Subtle detection frame */}
            <rect x="208" y="128" width="218" height="162" rx="10" fill="none" stroke="#f97316" strokeWidth="3" strokeDasharray="10 6" />
          </svg>
        </div>

        {/* Labels */}
        <span className="absolute left-3 top-3 rounded-lg bg-red-600/90 px-2.5 py-1 text-xs font-bold text-white shadow">
          BEFORE (Damaged)
        </span>
        <span className="absolute right-3 top-3 rounded-lg bg-emerald-600/90 px-2.5 py-1 text-xs font-bold text-white shadow">
          AFTER (Repaired)
        </span>

        {/* Divider line */}
        <div
          className="pointer-events-none absolute bottom-0 top-0 w-0.5 bg-white shadow-lg"
          style={{ left: `${slider}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-navy-900 shadow-lg">
            <SlidersHorizontal className="h-4 w-4" />
          </div>
        </div>

        <input
          type="range"
          min="10"
          max="90"
          value={slider}
          onChange={(e) => setSlider(Number(e.target.value))}
          aria-label="Compare before and after road repair"
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        Illustrative Demonstration Slider — drag left or right. Real verified before/after photos from
        Supabase appear here automatically once repairs are resolved.
      </p>
    </div>
  );
}

export function LandingPage() {
  const [reports, setReports] = useState([]);
  const [showcase, setShowcase] = useState([]);
  const [openFaq, setOpenFaq] = useState(0);

  useEffect(() => {
    getPublicReports()
      .then((data) => setReports(data || []))
      .catch(() => setReports([]));
    getPublicRepairShowcase()
      .then((data) => setShowcase(data || []))
      .catch(() => setShowcase([]));
  }, []);

  const hasReports = reports.length > 0;
  const stats = hasReports
    ? [
        {
          label: isSupabaseConfigured ? 'Total Public Reports' : 'Reported Locations (Local)',
          value: String(reports.length),
          suffix: '',
          note: isSupabaseConfigured ? 'Live database' : 'Browser preview storage',
        },
        {
          label: 'Verified & Active',
          value: String(reports.filter((r) => ['Verified', 'Repair in Progress'].includes(r.report_status)).length),
          suffix: '',
          note: 'In maintenance pipeline',
        },
        {
          label: 'Resolved Roads',
          value: String(reports.filter((r) => r.report_status === 'Resolved').length),
          suffix: '',
          note: 'Verified fixed',
        },
        {
          label: 'Critical Hazards',
          value: String(reports.filter((r) => r.severity === 'Critical' && r.report_status !== 'Resolved').length),
          suffix: '',
          note: 'Priority attention',
        },
      ]
    : SAMPLE_LANDING_STATS;

  return (
    <div className="overflow-x-hidden">
      {/* 1. HERO SECTION */}
      <section className="relative overflow-hidden bg-navy-950 text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(43,130,255,0.22),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(15,76,225,0.18),transparent_50%)]" />
        <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-24">
          <div className="space-y-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-electric-500/40 bg-electric-500/15 px-3.5 py-1.5 text-xs font-semibold text-electric-200">
              <Sparkles className="h-3.5 w-3.5 text-electric-400" />
              100% Free & Open-Source Civic Road Safety Platform
            </div>

            <h1 className="font-display text-4xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl lg:text-6xl">
              Making Every Road <span className="text-electric-400">Safer with AI</span>
            </h1>

            <p className="max-w-xl text-base leading-relaxed text-slate-300 sm:text-lg">
              Detect potholes, report damaged roads and help communities build safer roads with
              intelligent technology. Zero paid APIs, privacy-first database security, and live
              repair tracking.
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                to="/report"
                className="inline-flex items-center gap-2 rounded-xl bg-electric-600 px-6 py-3 text-sm font-semibold text-white shadow-glow transition hover:bg-electric-500"
              >
                Report a Pothole
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
              >
                <MapIcon className="h-4 w-4" />
                Explore Road Map
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold text-electric-300 hover:text-white"
              >
                Get Started →
              </Link>
            </div>

            <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Browser-based TensorFlow.js
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                OpenStreetMap GPS
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Supabase RLS Security
              </span>
            </div>
          </div>

          <div className="relative">
            <div className="overflow-hidden rounded-3xl border border-white/10 bg-navy-900 shadow-2xl">
              <img
                src={heroImage}
                alt="RoadGuard AI twilight urban road inspection visualization"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="absolute -bottom-5 left-4 right-4 flex items-center justify-between gap-3 rounded-2xl border border-white/15 bg-navy-900/95 px-4 py-3 shadow-xl backdrop-blur-md sm:left-6 sm:right-6">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-electric-300">
                  Visual Illustration
                </p>
                <p className="text-xs font-medium text-slate-200">
                  Modular computer vision ready for custom TF.js pothole models
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-emerald-500/20 px-2.5 py-1 text-[11px] font-bold text-emerald-300">
                ₹0 Budget
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. HOW IT WORKS */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-electric-600 dark:text-electric-400">
            Simple Civic Workflow
          </p>
          <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
            How RoadGuard AI Works
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">
            From snapping a road hazard photograph to verified asphalt restoration in four transparent steps.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              icon: Camera,
              title: 'Capture Road Photo',
              desc: 'Upload a JPG, PNG, or WEBP photograph from your phone or desktop. Images are auto-compressed to save storage.',
            },
            {
              step: '02',
              icon: ScanSearch,
              title: 'AI Detection / Mark',
              desc: 'Analyze with a real browser-based TensorFlow.js model or manually mark damage boxes with full honesty.',
            },
            {
              step: '03',
              icon: MapPin,
              title: 'Pin Exact GPS',
              desc: 'Use device Geolocation or click the OpenStreetMap picker with duplicate report checks within 100 meters.',
            },
            {
              step: '04',
              icon: Wrench,
              title: 'Verify & Repair',
              desc: 'Administrators verify hazards, dispatch repair teams, upload after-repair photos, and update live timelines.',
            },
          ].map(({ step, icon: Icon, title, desc }) => (
            <div key={step} className="card relative p-6 transition-transform hover:-translate-y-1">
              <span className="absolute right-5 top-5 font-display text-2xl font-extrabold text-slate-100 dark:text-navy-800">
                {step}
              </span>
              <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-electric-50 text-electric-600 dark:bg-electric-500/15 dark:text-electric-400">
                <Icon className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. PLATFORM FEATURES */}
      <section className="border-y border-slate-200 bg-white py-20 dark:border-navy-800 dark:bg-navy-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
              Built Like a Modern Civic Tech Startup
            </h2>
            <p className="mt-3 text-slate-600 dark:text-slate-400">
              Engineered for 8 GB RAM, Core i5 laptops with no dedicated GPU — fast, secure, and free to operate.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[
              {
                icon: ScanSearch,
                title: 'Modular TF.js Computer Vision',
                desc: 'Supports YOLO/SSD GraphModels and Keras LayersModels in the browser with lazy loading and an honest manual fallback.',
              },
              {
                icon: MapIcon,
                title: 'OpenStreetMap & Heatmap',
                desc: 'Severity-colored markers, density overlay, free Nominatim search, and direct click-to-report pin selection.',
              },
              {
                icon: ShieldCheck,
                title: 'Strict Row Level Security',
                desc: 'Citizens only see their own private data. Admin status changes and roles are protected inside PostgreSQL.',
              },
              {
                icon: BellRing,
                title: 'Realtime Status Notifications',
                desc: 'Instant database-backed alerts on submission, verification, rejection remarks, repair dispatch, and resolution.',
              },
              {
                icon: BarChart3,
                title: 'Recharts Analytics & CSV',
                desc: 'Monthly trends, severity breakdowns, resolution speed metrics, and formula-safe CSV exports for admins.',
              },
              {
                icon: CheckCircle2,
                title: 'Duplicate Detection & Feedback',
                desc: 'Haversine GPS check warns citizens about nearby open reports, plus post-repair satisfaction ratings.',
              },
            ].map(({ icon: Icon, title, desc }) => (
              <div key={title} className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-6 dark:border-navy-800 dark:bg-navy-950/60">
                <Icon className="h-6 w-6 text-electric-600 dark:text-electric-400" />
                <h3 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. ROAD DAMAGE MAP PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-electric-600 dark:text-electric-400">
              Live Community Map
            </p>
            <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
              Explore Reported Road Damage
            </h2>
          </div>
          <Link to="/map" className="btn-secondary text-xs">
            Open Fullscreen Map
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="card flex h-[400px] items-center justify-center text-sm text-slate-500">
              Loading interactive OpenStreetMap...
            </div>
          }
        >
          <LazyPotholeMap reports={reports} height="400px" interactive={false} />
        </Suspense>
        <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
          {reports.length > 0
            ? `Showing ${reports.length} reported location${reports.length > 1 ? 's' : ''} with no personal information exposed.`
            : 'No public reports submitted yet. Be the first citizen to report a road hazard using real GPS coordinates!'}
        </p>
      </section>

      {/* 5. ROAD SAFETY STATISTICS */}
      <section className="bg-navy-900 py-16 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-2xl font-bold sm:text-3xl">
              Platform Metrics at a Glance
            </h2>
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium text-slate-200">
              {hasReports
                ? isSupabaseConfigured
                  ? 'Live Supabase Records'
                  : 'Local Preview Records'
                : 'Platform Overview (No Live Reports Yet)'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map((s) => (
              <div key={s.label} className="rounded-2xl border border-white/10 bg-white/5 p-6">
                <p className="font-display text-3xl font-extrabold text-electric-400 sm:text-4xl">
                  {s.value}
                  <span className="text-lg font-semibold text-white">{s.suffix}</span>
                </p>
                <p className="mt-2 text-sm font-semibold text-white">{s.label}</p>
                <p className="mt-0.5 text-xs text-slate-400">{s.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. BEFORE & AFTER REPAIR SHOWCASE */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto mb-10 max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400">
            Accountable Maintenance
          </p>
          <h2 className="mt-1 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
            Before & After Repair Showcase
          </h2>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Every resolved complaint can include verified before-and-after photography for full civic transparency.
          </p>
        </div>

        {showcase.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {showcase.map((item) => (
              <div key={item.report_id} className="card overflow-hidden">
                <div className="grid grid-cols-2 gap-px bg-slate-200 dark:bg-navy-800">
                  <div className="relative bg-slate-900">
                    <img src={item.before_image_url} alt="Before repair" className="h-48 w-full object-cover" />
                    <span className="absolute left-2 top-2 rounded bg-red-600 px-2 py-0.5 text-[10px] font-bold text-white">BEFORE</span>
                  </div>
                  <div className="relative bg-slate-900">
                    <img src={item.after_image_url} alt="After repair" className="h-48 w-full object-cover" />
                    <span className="absolute left-2 top-2 rounded bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">AFTER</span>
                  </div>
                </div>
                <div className="p-4">
                  <p className="text-xs font-mono text-electric-600">{item.report_code}</p>
                  <h3 className="font-bold text-slate-900 dark:text-white">{item.title}</h3>
                  <p className="text-xs text-slate-500">{item.city || item.category}</p>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl">
            <BeforeAfterIllustration />
          </div>
        )}
      </section>

      {/* 7. CITIZEN TESTIMONIALS (CLEARLY LABELLED DEMO CONTENT) */}
      <section className="border-y border-slate-200 bg-white py-20 dark:border-navy-800 dark:bg-navy-900/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto mb-10 max-w-2xl text-center">
            <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-amber-800 dark:bg-amber-500/20 dark:text-amber-300">
              Clearly Labelled Demo Content
            </span>
            <h2 className="mt-3 font-display text-3xl font-extrabold text-slate-900 dark:text-white">
              Community Experience Preview
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <div key={t.id} className="card p-6">
                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-navy-800">
                  <div>
                    <p className="text-sm font-bold text-slate-900 dark:text-white">{t.name}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{t.role}</p>
                  </div>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-navy-800 dark:text-slate-400">
                    SAMPLE
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FREE-TIER TRANSPARENCY */}
      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="card p-6 sm:p-8">
          <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            ₹0 Budget & Free-Tier Limits Transparency
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            No credit card required. Here are the real limits of each free-tier service used by RoadGuard AI.
          </p>
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {FREE_TIER_LIMITS.map((item) => (
              <div
                key={item.service}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-navy-800 dark:bg-navy-950/60"
              >
                <p className="text-sm font-bold text-slate-900 dark:text-white">{item.service}</p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">{item.limit}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <h2 className="text-center font-display text-3xl font-extrabold text-slate-900 dark:text-white">
          Frequently Asked Questions
        </h2>
        <div className="mt-8 space-y-3">
          {LANDING_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q} className="card overflow-hidden">
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold text-slate-900 dark:text-white"
                >
                  <span className="text-sm sm:text-base">{faq.q}</span>
                  <ChevronDown
                    className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="border-t border-slate-100 px-5 pb-4 pt-3 text-sm leading-relaxed text-slate-600 dark:border-navy-800 dark:text-slate-400">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 9. FINAL CTA */}
      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-electric-900 to-electric-700 px-6 py-14 text-center text-white shadow-xl sm:px-12">
          <h2 className="font-display text-3xl font-extrabold sm:text-4xl">
            Ready to Make Your Neighborhood Roads Safer?
          </h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm text-electric-100 sm:text-base">
            Create your free citizen account, report road damage with real GPS coordinates, and track
            every repair update transparently.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-bold text-navy-900 hover:bg-slate-100">
              Create Free Account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/map" className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10">
              Explore Road Map
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
