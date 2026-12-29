/**
 * Clearly labelled sample / demonstration content for landing page preview.
 */

export const SAMPLE_TESTIMONIALS = [
  {
    id: 'demo-t1',
    name: 'Ananya Deshmukh',
    role: 'Daily Commuter (Sample)',
    quote:
      'Reporting a deep pothole near my office took under a minute with GPS auto-detect. Tracking every status update kept our neighborhood informed.',
    isDemo: true,
  },
  {
    id: 'demo-t2',
    name: 'Rohan Kulkarni',
    role: 'Two-Wheeler Rider (Sample)',
    quote:
      'Ride Monitor caught two sharp potholes on my morning route automatically and saved exact locations without me touching the screen.',
    isDemo: true,
  },
  {
    id: 'demo-t3',
    name: 'Meera Nair',
    role: 'Operations Coordinator (Sample)',
    quote:
      'Severity filters, duplicate proximity checks, before-and-after repair logs, and CSV exports keep maintenance triage organized.',
    isDemo: true,
  },
];

export const LANDING_FAQS = [
  {
    q: 'How does automatic pothole detection work while riding a bike?',
    a: 'Open Ride Monitor on a phone securely mounted to your bike or scooter. RoadGuard samples the device accelerometer at ~50 Hz, removes gravity, and runs an on-device neural network every second to separate sharp pothole impacts from speed breakers, rough patches, and normal braking.',
  },
  {
    q: 'Does Ride Monitor work safely without looking at the screen?',
    a: 'Yes. Start a ride before setting off, mount the phone securely, and optionally enable the audio alert chime. Detected impacts are logged automatically with GPS coordinates and cooldown debouncing so you can review and submit reports after parking.',
  },
  {
    q: 'Can I also analyze road photographs?',
    a: 'Yes. Photo Analysis supports browser-based TensorFlow.js object detection models (YOLO/SSD or Keras) and provides manual region marking when confirming damage before submitting a report.',
  },
  {
    q: 'How is my privacy protected when reporting a pothole?',
    a: 'Database row-level security restricts personal details and private reports strictly to the account owner and authorized administrators. The public community map displays only road coordinates, damage category, severity, status, and evidence photos.',
  },
  {
    q: 'How do administrators verify reports and manage repairs?',
    a: 'Authorized administrators review incoming reports, verify hazards or reject invalid/duplicate entries with remarks, assign repair teams, upload before-and-after photos, and export CSV analytics.',
  },
];

export const SAMPLE_LANDING_STATS = [
  { label: 'Damage Categories', value: '6', suffix: '', note: 'Standard taxonomy' },
  { label: 'Workflow Stages', value: '6', suffix: '', note: 'Submitted to resolved' },
  { label: 'Sensor Classes', value: '4', suffix: '', note: 'Two-wheeler ML model' },
  { label: 'Duplicate Radius', value: '100', suffix: 'm', note: 'Automatic proximity check' },
];

export const SAMPLE_ANALYTICS_PREVIEW = [
  { month: 'Jul', reports: 12, resolved: 8 },
  { month: 'Aug', reports: 24, resolved: 15 },
  { month: 'Sep', reports: 31, resolved: 22 },
  { month: 'Oct', reports: 19, resolved: 16 },
  { month: 'Nov', reports: 14, resolved: 12 },
  { month: 'Dec', reports: 18, resolved: 11 },
];
