import { ShieldCheck, Activity, MapPin, Wrench } from 'lucide-react';
import { Link } from 'react-router-dom';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
      <div className="space-y-3 border-b border-[#E4E0D8] pb-8 dark:border-[#2E2A25]">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-500">
          About RoadGuard
        </p>
        <h1 className="text-3xl font-bold text-[#1C1917] dark:text-white sm:text-4xl">
          Practical road safety monitoring for cities and commuters.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          RoadGuard helps citizens document damaged roads, enables two-wheeler riders to detect
          potholes automatically while riding, and gives maintenance teams a clean workflow from
          verification through completed repair.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {[
          {
            icon: Activity,
            title: 'Ride-Mode Sensor Detection',
            desc: 'Processes 3-axis accelerometer signals directly on your device to distinguish sharp pothole impacts from speed breakers and smooth asphalt.',
          },
          {
            icon: MapPin,
            title: 'Verified Geospatial Records',
            desc: 'Every report captures explicit GPS coordinates with automatic 100-meter duplicate checks so field crews receive accurate hazard locations.',
          },
          {
            icon: Wrench,
            title: 'End-to-End Repair Tracking',
            desc: 'Citizens track every complaint from initial submission through team dispatch, before-and-after repair photography, and post-repair verification.',
          },
          {
            icon: ShieldCheck,
            title: 'Privacy & Role Isolation',
            desc: 'Personal contact details remain strictly private. The public map displays only hazard locations, categories, severities, and repair statuses.',
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card p-6">
            <Icon className="h-5 w-5 text-amber-600 dark:text-amber-500" />
            <h2 className="mt-3 text-base font-semibold text-[#1C1917] dark:text-white">{title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">{desc}</p>
          </div>
        ))}
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div>
          <h2 className="text-base font-semibold text-[#1C1917] dark:text-white">
            Ready to report or monitor road conditions?
          </h2>
          <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">
            Start with Ride Monitor on a phone mount or submit a photo report with GPS.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/bike-mode" className="btn-primary text-xs">Ride Monitor</Link>
          <Link to="/contact" className="btn-secondary text-xs">Contact</Link>
        </div>
      </div>
    </div>
  );
}
