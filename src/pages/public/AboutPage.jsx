import { ShieldCheck, Cpu, MapPin, HeartHandshake } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FREE_TIER_LIMITS } from '../../config/constants';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-12 px-4 py-14 sm:px-6 lg:px-8">
      <div className="space-y-4 text-center">
        <h1 className="font-display text-4xl font-extrabold text-slate-900 dark:text-white">
          About RoadGuard AI
        </h1>
        <p className="mx-auto max-w-2xl text-base text-slate-600 dark:text-slate-400">
          RoadGuard AI was designed to make road safety reporting accessible, transparent, and
          completely free to deploy for communities, student teams, and civic organizations.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {[
          {
            icon: HeartHandshake,
            title: 'Zero-Budget Mission',
            desc: 'Built entirely on open-source libraries and generous free tiers with no credit card required — removing financial barriers to civic safety tech.',
          },
          {
            icon: Cpu,
            title: 'Honest Browser AI',
            desc: 'Powered by a modular TensorFlow.js integration that runs locally on standard CPUs. We never fabricate detection scores when a model is absent.',
          },
          {
            icon: MapPin,
            title: 'Open Geospatial Data',
            desc: 'Uses Leaflet, React Leaflet, and OpenStreetMap with browser Geolocation so coordinates remain verifiable and free from proprietary lock-in.',
          },
          {
            icon: ShieldCheck,
            title: 'Security by Architecture',
            desc: 'Supabase Row Level Security separates private citizen profiles from public road hazard coordinates and locks official status controls to admins.',
          },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card p-6">
            <Icon className="h-6 w-6 text-electric-600 dark:text-electric-400" />
            <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{desc}</p>
          </div>
        ))}
      </div>

      <div className="card p-6 sm:p-8">
        <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
          Technology Stack & Free-Tier Limits
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 dark:border-navy-800">
                <th className="py-3 font-semibold text-slate-700 dark:text-slate-300">Service</th>
                <th className="py-3 font-semibold text-slate-700 dark:text-slate-300">Free-Tier Allowance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-navy-800">
              {FREE_TIER_LIMITS.map((row) => (
                <tr key={row.service}>
                  <td className="py-3 font-medium text-slate-900 dark:text-white">{row.service}</td>
                  <td className="py-3 text-slate-600 dark:text-slate-400">{row.limit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to="/report" className="btn-primary">Report Road Damage</Link>
          <Link to="/contact" className="btn-secondary">Contact Team</Link>
        </div>
      </div>
    </div>
  );
}
