/**
 * RoadGuard — Conversational Q&A & Intent Helper
 * Answers user questions accurately using real app knowledge and live report lookups.
 * Keeps report submission strictly opt-in so casual questions never trigger a form flow.
 */

export const REPORT_INTENT_REGEX =
  /\b(report|submit|log a|file a|complaint|add a pothole|new pothole|report damage|pothole near|road is broken|found a pothole|there is a pothole|there's a pothole)\b/i;

export const QUESTION_START_REGEX =
  /^(hi|hello|hey|good\s+(morning|afternoon|evening)|thanks|thank you|bye|who|what|why|how|where|when|can you|do you|does|is |are |tell me|explain|help|show|check|list|my )/i;

export const REPORT_CODE_REGEX = /\bRG-\d{4}-[A-Z0-9]{4,8}\b/i;

export function looksLikeReportIntent(text) {
  const t = text.trim();
  if (!t) return false;
  // Don't treat "how do I report?" as starting the form immediately — answer it first!
  if (/\?$/.test(t) || /^(how|what|where|why|can i|is it|does)\b/i.test(t)) return false;
  return REPORT_INTENT_REGEX.test(t);
}

export function looksLikeQuestionOrCancel(text) {
  const t = text.trim().toLowerCase();
  if (['cancel', 'stop', 'exit', 'quit', 'nevermind', 'never mind', 'back to chat'].includes(t)) {
    return 'cancel';
  }
  if (t.endsWith('?') || QUESTION_START_REGEX.test(t)) {
    return 'question';
  }
  return null;
}

export function answerGeneralQuery(text, { isAuthenticated, isAdmin, userReports = [] } = {}) {
  const t = text.trim().toLowerCase();

  // Check if user typed a specific tracking code like RG-2026-174EB7
  const codeMatch = text.match(REPORT_CODE_REGEX);
  if (codeMatch) {
    const code = codeMatch[0].toUpperCase();
    if (!isAuthenticated) {
      return {
        text: `To look up ${code}, please sign in first so I can protect your private report details.`,
        link: { to: '/login', label: 'Sign in' },
      };
    }
    const found = userReports.find((r) => r.report_code?.toUpperCase() === code);
    if (found) {
      return {
        text: `${found.report_code} ("${found.title}") is currently "${found.report_status}" with ${found.severity} severity.`,
        link: { to: `/reports/${found.id}`, label: 'Open Report' },
      };
    }
    return {
      text: `I couldn't find ${code} in your account's reports. You can check all your complaints on the My Reports page.`,
      link: { to: '/my-reports', label: 'My Reports' },
    };
  }

  // Greetings
  if (/^(hi|hello|hey|hlo|yo|namaste|good\s+(morning|afternoon|evening))\b/.test(t)) {
    return {
      text: 'Hello! I am the RoadGuard Assistant. You can ask me how anything works, check your report status, find pages, or say "report a pothole" to submit one right here.',
      chips: ['Report a Pothole', 'My Reports', 'How Ride Monitor works', 'Open Map'],
    };
  }

  // Thanks / Bye
  if (/^(thanks|thank you|thx|ty|cheers)\b/.test(t)) {
    return {
      text: 'You are welcome! Stay safe on the roads. Let me know anytime if you need help.',
    };
  }
  if (/^(bye|goodbye|see ya|cya)\b/.test(t)) {
    return { text: 'Take care and ride safe! I am here whenever you want to report or track a road issue.' };
  }

  // Help / capabilities
  if (/\b(help|what can you do|options|menu|commands)\b/.test(t)) {
    return {
      text: 'I can:\n• Answer questions about RoadGuard features\n• Check your submitted reports & status\n• Help you submit a road report with automatic photo scanning & GPS\n• Link you directly to Ride Monitor, Photo Analysis, Map, or Admin tools',
      chips: ['Report a Pothole', 'My Reports', 'How Photo Analysis works', 'How Ride Monitor works'],
    };
  }

  // My reports / status / count
  if (/\b(my report|my complaint|status|how many report|check report|track my|pending report)\b/.test(t)) {
    if (!isAuthenticated) {
      return {
        text: 'Sign in first and I can show your live report counts and statuses right here in chat.',
        link: { to: '/login', label: 'Sign in' },
      };
    }
    if (!userReports.length) {
      return {
        text: 'You have not submitted any reports yet. Want to report a pothole now?',
        chips: ['Report a Pothole'],
      };
    }
    const pending = userReports.filter((r) => ['Submitted', 'Under Review'].includes(r.report_status)).length;
    const active = userReports.filter((r) => ['Verified', 'Repair in Progress'].includes(r.report_status)).length;
    const resolved = userReports.filter((r) => r.report_status === 'Resolved').length;
    const latest = userReports[0];
    return {
      text: `You have ${userReports.length} report(s): ${pending} awaiting review, ${active} in progress, and ${resolved} resolved.\nLatest: ${latest.report_code} — "${latest.title}" (${latest.report_status}).`,
      link: { to: '/my-reports', label: 'View My Reports' },
    };
  }

  // Admin / directions / navigate
  if (/\b(admin|dashboard|manage report|direction|navigate|google map)\b/.test(t)) {
    if (isAdmin) {
      return {
        text: 'As an admin, you can review reports, update statuses, assign repair teams, and click "Map" / "Directions" on any report to open Google Maps straight to the exact GPS pin.',
        link: { to: '/admin/reports', label: 'Open Admin Reports' },
      };
    }
    return {
      text: 'Every report details page includes "Get Directions" and "Open in Google Maps" buttons to navigate to the exact coordinates. Admin management is restricted to authorized administrator accounts.',
      link: { to: '/map', label: 'Explore Road Map' },
    };
  }

  // How to report question
  if (/\b(how.*report|submit.*report|report.*work|report a pothole)\b/.test(t)) {
    return {
      text: 'You can report a pothole either right here in chat (photo + category + severity + automatic GPS) or via the full Report Damage form. Want me to start a report for you now?',
      chips: ['Report a Pothole'],
      link: { to: '/report', label: 'Open Report Form' },
    };
  }

  // Bike ride mode / accelerometer
  if (/\b(bike|ride|scooter|motorcycle|sensor|accelerometer|vibration|speed breaker|bump)\b/.test(t)) {
    return {
      text: 'Ride Monitor uses your phone’s accelerometer (50 Hz) and a trained 4-class TensorFlow.js model to detect sharp pothole impacts automatically while separating them from speed breakers and smooth roads. On a laptop without sensors, you can also test the sample waveform or upload a ride CSV.',
      link: { to: '/bike-mode', label: 'Open Ride Monitor' },
    };
  }

  // Photo Analysis / AI Vision
  if (/\b(photo|image|picture|camera|vision|yolo|onnx|model|ai|detect|auto.?fill|scan)\b/.test(t)) {
    return {
      text: 'RoadGuard uses a built-in YOLO26n ONNX pothole detector running right inside your browser. When you upload a road photo on /report, /ai-detection, or inside this chat, it detects potholes with bounding boxes and automatically fills in Category, Severity, Title, and Description.',
      link: { to: '/ai-detection', label: 'Open Photo Analysis' },
    };
  }

  // Interactive map / heatmap
  if (/\b(map|heatmap|density|marker|pin|location|gps|coordinate|duplicate|nearby)\b/.test(t)) {
    return {
      text: 'The Community Road Map uses OpenStreetMap with severity-colored pins, a density heatmap toggle, location search, and click-to-report markers. Reports also check for open duplicates within 100 meters using real GPS distance.',
      link: { to: '/map', label: 'Open Road Map' },
    };
  }

  // Tracking / status meanings
  if (/\b(track|timeline|workflow|stage|verified|under review|repair in progress|resolved|rejected)\b/.test(t)) {
    return {
      text: 'Complaints move through 6 clear stages: Submitted → Under Review → Verified → Repair in Progress → Resolved (or Rejected with a recorded reason). You receive notifications whenever an admin updates your report.',
      link: { to: '/tracking', label: 'Track Complaints' },
    };
  }

  // Password / auth / login / signup / verification
  if (/\b(password|forgot|reset|login|sign in|register|sign up|account|verify|email)\b/.test(t)) {
    return {
      text: 'You can create an account, sign in, or reset your password anytime from the Auth pages. Password reset links redirect back to this site so you can choose a new password securely.',
      link: { to: '/forgot-password', label: 'Forgot Password' },
    };
  }

  // Privacy / security / safety
  if (/\b(privacy|private|security|rls|safe|data|personal|phone)\b/.test(t)) {
    return {
      text: 'Personal details (email, phone, private remarks) are protected by database Row Level Security. The public community map only displays road coordinates, damage category, severity, status, and evidence photos — never your personal info.',
      link: { to: '/privacy', label: 'Privacy Policy' },
    };
  }

  // Creator / contact / GitHub / LinkedIn
  if (/\b(who built|who made|creator|author|developer|venkatesh|contact|linkedin|github|repo)\b/.test(t)) {
    return {
      text: 'RoadGuard was built by Venkatesh Pillalamarri. You can find the GitHub repository and LinkedIn profile links right in the website footer, or reach out via the Contact page.',
      link: { to: '/contact', label: 'Contact Page' },
    };
  }

  // Weather / pothole safety general advice
  if (/\b(rain|monsoon|night|accident|safety|dangerous|waterlog)\b/.test(t)) {
    return {
      text: 'For safety, never photograph roads while riding or standing in traffic. Mark waterlogged or night-hazard potholes as High or Critical severity so maintenance crews prioritize them first.',
      chips: ['Report a Pothole'],
    };
  }

  // Honest fallback for unrecognized general queries (never hijacks into report form!)
  return {
    text: 'I can best help with RoadGuard questions (Ride Monitor, Photo Analysis, Map, Tracking, Account, Privacy), checking your submitted reports, or starting a new road damage report. Try asking one of those or tap a quick option below.',
    chips: ['Report a Pothole', 'My Reports', 'How Ride Monitor works', 'Open Map'],
  };
}
