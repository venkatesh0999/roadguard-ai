import { lazy, Suspense, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Activity,
  ChevronDown,
  Map as MapIcon,
  SlidersHorizontal,
} from 'lucide-react';
import heroImage from '../../assets/hero-road-ai.jpg';
import { getPublicRepairShowcase, getPublicReports } from '../../services/reportService';
import {
  LANDING_FAQS,
  SAMPLE_LANDING_STATS,
  SAMPLE_TESTIMONIALS,
} from '../../utils/sampleData';
import { isSupabaseConfigured } from '../../config/supabase';

const LazyPotholeMap = lazy(() =>
  import('../../components/map/PotholeMap').then((m) => ({ default: m.PotholeMap }))
);

function BeforeAfterComparison() {
  const [slider, setSlider] = useState(50);

  return (
    <div className="space-y-2.5">
      <div className="relative h-72 w-full overflow-hidden rounded-lg border border-[#E4E0D8] bg-[#1C1917] select-none dark:border-[#2E2A25] sm:h-80">
        {/* AFTER */}
        <svg viewBox="0 0 800 400" className="absolute inset-0 h-full w-full" preserveAspectRatio="xMidYMid slice">
          <rect width="800" height="400" fill="#18181b" />
          <rect x="0" y="0" width="800" height="18" fill="#27272a" />
          <rect x="0" y="382" width="800" height="18" fill="#27272a" />
          <line x1="0" y1="200" x2="800" y2="200" stroke="#e4e4e7" strokeWidth="8" strokeDasharray="48 36" />
        </svg>

        {/* BEFORE */}
        <div
          className="absolute inset-0 overflow-hidden"
          style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}
        >
          <svg viewBox="0 0 800 400" className="h-full w-full" preserveAspectRatio="xMidYMid slice">
            <rect width="800" height="400" fill="#27272a" />
            <rect x="0" y="0" width="800" height="18" fill="#3f3f46" />
            <rect x="0" y="382" width="800" height="18" fill="#3f3f46" />
            <line x1="0" y1="200" x2="800" y2="200" stroke="#a1a1aa" strokeWidth="8" strokeDasharray="48 36" opacity="0.55" />
            <path d="M220 210 L170 165 M220 210 L260 270 M380 185 L430 140 M355 245 L310 310" stroke="#09090b" strokeWidth="3.5" strokeLinecap="round" />
            <path
              d="M235 190 C260 140, 360 135, 395 180 C435 225, 390 275, 325 270 C255 268, 210 235, 235 190 Z"
              fill="#09090b"
              stroke="#52525b"
              strokeWidth="5"
            />
            <rect x="206" y="128" width="222" height="162" fill="none" stroke="#d97706" strokeWidth="2" strokeDasharray="8 5" />
          </svg>
        </div>

        <span className="absolute left-3 top-3 rounded bg-[#1B5E4A]/90 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-400">
          Before
        </span>
        <span className="absolute right-3 top-3 rounded bg-[#1B5E4A]/90 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-400">
          After
        </span>

        <div
          className="pointer-events-none absolute bottom-0 top-0 w-px bg-white"
          style={{ left: `${slider}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-8 w-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-md border border-zinc-300 bg-white text-zinc-900">
            <SlidersHorizontal className="h-3.5 w-3.5" />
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
      <p className="font-mono text-[11px] text-zinc-500">
        Illustrative comparison slider. Verified before/after repair images load automatically from Supabase when resolved.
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
          label: isSupabaseConfigured ? 'Public Reports' : 'Reported (Local)',
          value: String(reports.length),
          suffix: '',
          note: isSupabaseConfigured ? 'Supabase PostgreSQL' : 'Browser preview',
        },
        {
          label: 'Verified Active',
          value: String(reports.filter((r) => ['Verified', 'Repair in Progress'].includes(r.report_status)).length),
          suffix: '',
          note: 'In repair workflow',
        },
        {
          label: 'Resolved',
          value: String(reports.filter((r) => r.report_status === 'Resolved').length),
          suffix: '',
          note: 'Repairs completed',
        },
        {
          label: 'Critical',
          value: String(reports.filter((r) => r.severity === 'Critical' && r.report_status !== 'Resolved').length),
          suffix: '',
          note: 'High priority open',
        },
      ]
    : SAMPLE_LANDING_STATS;

  return (
    <div>
      {/* 1. EDITORIAL HERO SECTION */}
      <section className="border-b border-[#E4E0D8] bg-white dark:border-[#2E2A25] dark:bg-[#161412]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="space-y-6 lg:col-span-6">
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-amber-600 dark:text-amber-500">
              Municipal Road Surface Intelligence
            </p>

            <h1 className="text-4xl font-bold leading-[1.08] tracking-tight text-[#1C1917] dark:text-white sm:text-5xl">
              Identify potholes, dispatch repairs, verify every road.
            </h1>

            <p className="max-w-lg text-[15px] leading-relaxed text-zinc-600 dark:text-zinc-400">
              RoadGuard connects citizens, two-wheeler riders, and municipal maintenance teams with
              automated sensor pothole detection, GPS-verified reporting, and live repair tracking.
            </p>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <Link to="/bike-mode" className="btn-primary">
                <Activity className="h-4 w-4 text-amber-400 dark:text-amber-600" />
                Launch Ride Monitor
              </Link>
              <Link to="/report" className="btn-secondary">
                Report a Pothole
              </Link>
              <Link
                to="/map"
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-zinc-700 hover:text-[#1C1917] dark:text-zinc-300 dark:hover:text-white"
              >
                <MapIcon className="h-4 w-4" />
                View map
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-[#E4E0D8] pt-6 dark:border-[#2E2A25]">
              <div>
                <p className="font-mono text-lg font-semibold text-[#1C1917] dark:text-white">50 Hz</p>
                <p className="text-xs text-zinc-500">Motion sampling</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-[#1C1917] dark:text-white">4 Classes</p>
                <p className="text-xs text-zinc-500">Surface detection</p>
              </div>
              <div>
                <p className="font-mono text-lg font-semibold text-[#1C1917] dark:text-white">100 m</p>
                <p className="text-xs text-zinc-500">Duplicate check</p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#E4E0D8] bg-[#1B5E4A] dark:border-[#2E2A25]">
              <img
                src={heroImage}
                alt="Road surface inspection monitoring frame"
                className="aspect-[16/10] w-full object-cover"
              />
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#2E2A25] bg-[#1B5E4A] px-4 py-2.5 font-mono text-[11px] text-zinc-400">
                <span>BIKE SENSOR: 4-CLASS MLP (50 Hz)</span>
                <span className="text-emerald-400">STATUS: ACTIVE</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. METRICS STRIP */}
      <section className="border-b border-[#E4E0D8] bg-zinc-50 dark:border-[#2E2A25] dark:bg-[#1B1815]">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mb-4 flex items-center justify-between">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Operational Snapshot
            </span>
            <span className="font-mono text-[11px] text-zinc-500">
              {hasReports
                ? isSupabaseConfigured
                  ? 'Live Supabase Records'
                  : 'Local Preview Records'
                : 'Platform Baseline'}
            </span>
          </div>
          <div className="grid grid-cols-2 divide-x divide-y divide-zinc-200 overflow-hidden rounded-lg border border-[#E4E0D8] bg-white dark:divide-zinc-800 dark:border-[#2E2A25] dark:bg-[#1F1C19] lg:grid-cols-4 lg:divide-y-0">
            {stats.map((s) => (
              <div key={s.label} className="p-5">
                <p className="font-mono text-2xl font-semibold text-[#1C1917] tabular-nums dark:text-white">
                  {s.value}
                  <span className="text-sm font-normal text-zinc-500">{s.suffix}</span>
                </p>
                <p className="mt-1 text-xs font-medium text-zinc-700 dark:text-zinc-300">{s.label}</p>
                <p className="text-[11px] text-zinc-400">{s.note}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. CORE WORKFLOW */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-10 max-w-xl">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
            Workflow
          </p>
          <h2 className="mt-1.5 text-2xl font-bold text-[#1C1917] dark:text-white sm:text-3xl">
            How defects move from street to repair
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-[#E4E0D8] bg-zinc-200 dark:border-[#2E2A25] dark:bg-zinc-800 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              title: 'Detect on the move',
              desc: 'Mount your phone on a bike or scooter. Ride Monitor reads 3-axis acceleration and classifies sharp pothole impacts locally.',
            },
            {
              step: '02',
              title: 'Document with GPS',
              desc: 'Capture road photos (auto-compressed before upload) and record verified GPS coordinates with 100 m duplicate checks.',
            },
            {
              step: '03',
              title: 'Triage & verify',
              desc: 'Administrators inspect evidence, prioritize critical hazards, verify locations, or reject invalid complaints with remarks.',
            },
            {
              step: '04',
              title: 'Restore & close',
              desc: 'Assign field crews, upload before/after repair photographs, notify the reporting citizen, and export CSV analytics.',
            },
          ].map(({ step, title, desc }) => (
            <div key={step} className="bg-white p-6 dark:bg-[#1F1C19]">
              <span className="font-mono text-xs font-semibold text-amber-600 dark:text-amber-500">
                {step}
              </span>
              <h3 className="mt-3 text-base font-semibold text-[#1C1917] dark:text-white">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. BIKE RIDE DETECTOR CALLOUT */}
      <section className="border-y border-[#E4E0D8] bg-white py-16 dark:border-[#2E2A25] dark:bg-[#1B1815]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
          <div className="space-y-4 lg:col-span-6">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-500">
              On-Device Sensor Model • v1.0
            </p>
            <h2 className="text-2xl font-bold text-[#1C1917] dark:text-white sm:text-3xl">
              Automatic pothole detection when riding over road damage
            </h2>
            <p className="text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
              RoadGuard ships a trained TensorFlow.js neural network (~10 KB weights) that runs
              directly on your phone or laptop CPU. Every 1-second accelerometer window is evaluated
              using 9 physics features (peak drop, rebound, vertical jerk, crest factor, horizontal
              ratio, and drop duration) to separate potholes from speed breakers and normal braking.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/bike-mode" className="btn-primary">
                Open Ride Monitor
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/ai-detection" className="btn-secondary">
                Photo Vision Studio
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#E4E0D8] bg-zinc-50 dark:border-[#2E2A25] dark:bg-[#1F1C19]">
              <div className="border-b border-[#E4E0D8] px-4 py-2.5 font-mono text-[11px] font-semibold uppercase text-zinc-500 dark:border-[#2E2A25]">
                Trained Classes & Confusion Matrix (n = 720 val)
              </div>
              <table className="w-full text-left font-mono text-xs">
                <thead className="border-b border-[#E4E0D8] text-zinc-500 dark:border-[#2E2A25]">
                  <tr>
                    <th className="px-4 py-2.5">Surface Class</th>
                    <th className="px-4 py-2.5 text-right">Correct</th>
                    <th className="px-4 py-2.5 text-right">Recall</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
                  {[
                    { name: 'smooth_road', ok: '180 / 180', pct: '100.0%' },
                    { name: 'rough_road', ok: '180 / 183', pct: '98.4%' },
                    { name: 'speed_breaker', ok: '173 / 173', pct: '100.0%' },
                    { name: 'pothole', ok: '182 / 184', pct: '98.9%' },
                  ].map((r) => (
                    <tr key={r.name} className="bg-white dark:bg-[#161412]">
                      <td className="px-4 py-2.5 font-medium text-zinc-900 dark:text-zinc-100">{r.name}</td>
                      <td className="px-4 py-2.5 text-right text-zinc-600 dark:text-zinc-400">{r.ok}</td>
                      <td className="px-4 py-2.5 text-right font-semibold text-emerald-700 dark:text-emerald-400">{r.pct}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* 5. MAP PREVIEW */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Geospatial View
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#1C1917] dark:text-white">
              Community damage map
            </h2>
          </div>
          <Link to="/map" className="btn-secondary text-xs">
            Open full map
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <Suspense
          fallback={
            <div className="card flex h-[380px] items-center justify-center text-xs text-zinc-500">
              Loading OpenStreetMap...
            </div>
          }
        >
          <LazyPotholeMap reports={reports} height="380px" interactive={false} />
        </Suspense>
      </section>

      {/* 6. BEFORE & AFTER */}
      <section className="border-t border-[#E4E0D8] bg-white py-16 dark:border-[#2E2A25] dark:bg-[#1B1815]">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Verification
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#1C1917] dark:text-white">
              Before and after repair comparison
            </h2>
          </div>
          {showcase.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {showcase.map((item) => (
                <div key={item.report_id} className="card overflow-hidden">
                  <div className="grid grid-cols-2 gap-px bg-zinc-200 dark:bg-zinc-800">
                    <img src={item.before_image_url} alt="Before repair" className="h-44 w-full object-cover" />
                    <img src={item.after_image_url} alt="After repair" className="h-44 w-full object-cover" />
                  </div>
                  <div className="p-4">
                    <p className="font-mono text-[11px] text-zinc-500">{item.report_code}</p>
                    <h3 className="text-sm font-semibold text-[#1C1917] dark:text-white">{item.title}</h3>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <BeforeAfterComparison />
          )}
        </div>
      </section>

      {/* 7. DEMO TESTIMONIALS */}
      <section className="border-t border-[#E4E0D8] py-16 dark:border-[#2E2A25]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mb-8 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-2xl font-bold text-[#1C1917] dark:text-white">Example use cases</h2>
            <span className="rounded border border-amber-300 bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-amber-800 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-300">
              Demo content
            </span>
          </div>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {SAMPLE_TESTIMONIALS.map((t) => (
              <blockquote key={t.id} className="card flex flex-col justify-between p-5">
                <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <footer className="mt-4 border-t border-zinc-100 pt-3 dark:border-[#2E2A25]">
                  <p className="text-xs font-semibold text-zinc-900 dark:text-white">{t.name}</p>
                  <p className="text-[11px] text-zinc-500">{t.role}</p>
                </footer>
              </blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-bold text-[#1C1917] dark:text-white">FAQ</h2>
        <div className="mt-6 divide-y divide-zinc-200 rounded-lg border border-[#E4E0D8] bg-white dark:divide-zinc-800 dark:border-[#2E2A25] dark:bg-[#1F1C19]">
          {LANDING_FAQS.map((faq, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={faq.q}>
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-medium text-zinc-900 dark:text-white"
                >
                  <span>{faq.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-zinc-400 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* 10. FINAL CTA */}
      <section className="border-t border-[#E4E0D8] bg-[#1B5E4A] py-14 text-white dark:border-[#2E2A25]">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
          <div>
            <h2 className="text-2xl font-bold">Start logging road hazards today</h2>
            <p className="mt-1 text-sm text-zinc-400">
              GPS-verified reporting, automatic two-wheeler pothole detection, and live repair history.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link to="/register" className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-[#1C1917] hover:bg-zinc-200">
              Create account
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link to="/bike-mode" className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-5 py-2.5 text-sm font-medium text-zinc-100 hover:bg-[#1C1917]">
              Try Ride Monitor
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
