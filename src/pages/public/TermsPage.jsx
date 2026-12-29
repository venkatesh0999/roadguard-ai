export function TermsPage() {
  const sections = [
    {
      title: '1. Responsible Reporting',
      body: 'Citizens agree to submit accurate road hazard photographs and genuine GPS locations. Do not upload offensive, unrelated, or fabricated complaints.',
    },
    {
      title: '2. AI Detection Limitations',
      body: 'Computer vision outputs from browser-based models are assistive estimates only and must be reviewed by a human before submission or official action. When no trained model is configured, manual verification applies.',
    },
    {
      title: '3. Safety First',
      body: 'Never photograph roads while driving or standing in moving traffic. Always prioritize your personal safety when capturing evidence.',
    },
    {
      title: '4. Administrative Moderation',
      body: 'Authorized administrators reserve the right to verify, update, or reject duplicate, inaccurate, or out-of-scope reports with recorded remarks.',
    },
    {
      title: '5. Free-Tier Availability',
      body: 'This platform runs on free-tier infrastructure (Supabase, OpenStreetMap, Vercel Hobby). Service availability is subject to each provider’s published fair-use limits and quotas.',
    },
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6 lg:px-8">
      <div>
        <h1 className="font-display text-4xl font-extrabold text-slate-900 dark:text-white">
          Terms & Conditions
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
