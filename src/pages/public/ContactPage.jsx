import { useState } from 'react';
import { Mail, MapPin, Clock, Send, CheckCircle2 } from 'lucide-react';
import { useToast } from '../../contexts/ToastContext';

export function ContactPage() {
  const { toast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.trim() || !form.message.trim()) {
      toast.error('Please fill out your name, email, and message.');
      return;
    }
    setSubmitted(true);
    toast.success('Inquiry drafted! Open your email client or connect a free form endpoint to deliver messages.');
  };

  const mailtoHref = `mailto:contact@roadguard-ai.org?subject=${encodeURIComponent(
    form.subject || 'RoadGuard AI Inquiry'
  )}&body=${encodeURIComponent(`From: ${form.name} (${form.email})\n\n${form.message}`)}`;

  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-10 text-center">
        <h1 className="font-display text-4xl font-extrabold text-slate-900 dark:text-white">
          Contact RoadGuard AI
        </h1>
        <p className="mt-2 text-slate-600 dark:text-slate-400">
          Questions about deployment, integrating a custom TF.js model, or municipal adoption? Reach out below.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-5">
        <div className="space-y-4 md:col-span-2">
          {[
            { icon: Mail, label: 'Email', value: 'Configure your contact email in src/pages/public/ContactPage.jsx' },
            { icon: MapPin, label: 'Deployment', value: 'Open-source, self-hostable globally on Vercel Free Tier' },
            { icon: Clock, label: 'Community Support', value: 'Via GitHub Issues & project README documentation' },
          ].map(({ icon: Icon, label, value }) => (
            <div key={label} className="card flex items-start gap-3 p-5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-electric-50 text-electric-600 dark:bg-electric-500/15 dark:text-electric-400">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
                <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-white">{value}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="card p-6 sm:p-8 md:col-span-3">
          {submitted ? (
            <div className="space-y-4 py-8 text-center">
              <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Message Ready</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Because this project uses a ₹0 static frontend without a paid email API, no server
                email was sent automatically. Use the button below to send via your email app.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <a href={mailtoHref} className="btn-primary">
                  Open in Email Client
                </a>
                <button
                  type="button"
                  onClick={() => {
                    setSubmitted(false);
                    setForm({ name: '', email: '', subject: '', message: '' });
                  }}
                  className="btn-secondary"
                >
                  Write Another
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label-text" htmlFor="contact-name">Full Name</label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                    className="input-field"
                  />
                </div>
                <div>
                  <label className="label-text" htmlFor="contact-email">Email</label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label className="label-text" htmlFor="contact-subject">Subject</label>
                <input
                  id="contact-subject"
                  type="text"
                  value={form.subject}
                  onChange={(e) => setForm({ ...form, subject: e.target.value })}
                  placeholder="How can we help?"
                  className="input-field"
                />
              </div>
              <div>
                <label className="label-text" htmlFor="contact-message">Message</label>
                <textarea
                  id="contact-message"
                  rows={5}
                  required
                  value={form.message}
                  onChange={(e) => setForm({ ...form, message: e.target.value })}
                  placeholder="Share details about your question or feedback..."
                  className="input-field"
                />
              </div>
              <button type="submit" className="btn-primary w-full sm:w-auto">
                <Send className="h-4 w-4" />
                Prepare Message
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
