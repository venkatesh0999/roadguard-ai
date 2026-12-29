/**
 * CLEARLY LABELLED SAMPLE / DEMONSTRATION DATA
 * Only used for:
 *  1. Landing page demo testimonials & sample statistics when no live DB records exist
 *  2. Optional one-click local UI preview when Supabase is NOT configured
 * NEVER inserted into Supabase and NEVER mixed with real database reports.
 */

export const SAMPLE_TESTIMONIALS = [
  {
    id: 'demo-t1',
    name: 'Ananya Deshmukh',
    role: 'Daily Commuter (Demo)',
    quote:
      'Reporting a deep pothole near my office took under a minute with GPS auto-detect. Tracking every status update kept our neighborhood informed.',
    isDemo: true,
  },
  {
    id: 'demo-t2',
    name: 'Rohan Kulkarni',
    role: 'Civic Volunteer (Demo)',
    quote:
      'The interactive map helped our resident group spot recurring waterlogging zones before monsoon season without duplicating complaints.',
    isDemo: true,
  },
  {
    id: 'demo-t3',
    name: 'Meera Nair',
    role: 'Municipal Planner Concept (Demo)',
    quote:
      'Having severity filters, before-and-after repair logs, and CSV exports in one free dashboard streamlines road maintenance workflows.',
    isDemo: true,
  },
];

export const LANDING_FAQS = [
  {
    q: 'Is RoadGuard AI really free to run and deploy?',
    a: 'Yes. The entire stack is designed for a ₹0 budget using React, Tailwind CSS, Leaflet + OpenStreetMap, Supabase free tier (no credit card required), Recharts, browser-based TensorFlow.js, and Vercel Hobby free static hosting.',
  },
  {
    q: 'How does the AI pothole detection work?',
    a: 'RoadGuard AI uses a modular TensorFlow.js browser inference engine so no paid AI API or GPU is required. When you load a real trained pothole detection model.json (YOLO/SSD GraphModel or Keras LayersModel), bounding boxes and confidence scores run locally in your browser. If no trained model is loaded yet, the app stays honest—it never fabricates AI scores—and gives you an interactive manual annotation fallback.',
  },
  {
    q: 'Do I need a dedicated graphics card (GPU) to use this app?',
    a: 'No. Everything runs smoothly in a standard browser on an Intel Core i5 laptop with 8 GB RAM and integrated graphics. Heavy modules like maps, charts, and TensorFlow.js are lazy-loaded only when you visit those pages.',
  },
  {
    q: 'How is my privacy protected when reporting a pothole?',
    a: 'Supabase Row Level Security ensures citizens can only read their own private report details, remarks, and profile information. The public community map uses a safe database function that exposes only road coordinates, damage category, severity, status, and photo—never your email, phone number, or user ID.',
  },
  {
    q: 'How do administrators verify reports and update repairs?',
    a: 'Authorized admin accounts (assigned directly in the database—never from the signup form) get access to the Admin Dashboard to review evidence, verify or reject complaints with reasons, assign repair teams, upload before-and-after photos, and export CSV analytics.',
  },
  {
    q: 'What are the free-tier limits I should know about?',
    a: 'Supabase Free includes 500 MB database storage, 1 GB file storage, and 50,000 monthly active users. Images are compressed automatically in the browser before upload to preserve storage space. OpenStreetMap/Nominatim geocoding is free under community fair-use rate limits.',
  },
];

export const SAMPLE_LANDING_STATS = [
  { label: 'Potholes Categorized', value: '6', suffix: ' types', note: 'Damage taxonomy' },
  { label: 'Workflow Stages', value: '6', suffix: ' steps', note: 'Submitted → Resolved' },
  { label: 'Running Budget', value: '₹0', suffix: '', note: '100% free-tier stack' },
  { label: 'Privacy Guardrails', value: 'RLS', suffix: ' enforced', note: 'Database-level security' },
];

export const SAMPLE_ANALYTICS_PREVIEW = [
  { month: 'Jul', reports: 12, resolved: 8 },
  { month: 'Aug', reports: 24, resolved: 15 },
  { month: 'Sep', reports: 31, resolved: 22 },
  { month: 'Oct', reports: 19, resolved: 16 },
  { month: 'Nov', reports: 14, resolved: 12 },
  { month: 'Dec', reports: 18, resolved: 11 },
];
