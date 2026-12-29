export function PrivacyPage() {
  const sections = [
    {
      title: '1. Information We Collect',
      body: 'When you create an account or submit a road report, RoadGuard AI stores your name, email address, optional phone number, uploaded road photographs, damage descriptions, and the GPS coordinates you explicitly share.',
    },
    {
      title: '2. How Your Data Is Used',
      body: 'Reports are used strictly to verify road damage, display non-personal hazard locations on the community map, coordinate repair workflows, and deliver status notifications to the reporting citizen.',
    },
    {
      title: '3. Public Map Privacy',
      body: 'The public interactive map uses a restricted database function (`get_public_reports`) that never exposes your email address, phone number, user ID, or private administrator remarks.',
    },
    {
      title: '4. Local AI Processing',
      body: 'When TensorFlow.js inference is enabled, uploaded photographs are analyzed locally inside your web browser. Images are never sent to paid third-party AI APIs.',
    },
    {
      title: '5. Security & Row Level Security',
      body: 'Authentication is handled securely by Supabase Auth (passwords are never stored in plaintext). Database-level Row Level Security restricts private records strictly to their owners and authorized administrators.',
    },
    {
      title: '6. Geolocation Consent',
      body: 'GPS coordinates are collected only when you press "Detect My Location", click the map, or enter coordinates manually. You can revoke location permissions anytime in your browser settings.',
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-4xl font-extrabold text-slate-900 dark:text-white">
          Privacy Policy
        </h1>
        <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
          Last updated: December 2026
        </p>
      </div>
      <div className="card space-y-6 p-6 sm:p-8">
        {sections.map((s) => (
          <section key={s.title}>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{s.title}</h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{s.body}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
