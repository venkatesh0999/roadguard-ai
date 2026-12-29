# RoadGuard AI
**"Making Every Road Safer with AI"**

A complete, responsive, ₹0-budget, open-source road safety platform that helps citizens identify, report, map, and track potholes and damaged roads—and helps administrators verify hazards, assign repair teams, track restoration, and export analytics.

---

## Key Features Implemented (23+ Complete Pages)

- **Public Pages**: Landing Page (hero visual, workflow, features, live map preview, metrics, interactive before/after slider, clearly labelled demo testimonials, FAQ), About, Contact, Privacy Policy, Terms & Conditions, 404 Page.
- **Authentication**: Register, Login, Logout, Forgot Password, Password Reset, Protected Routes, Session Persistence (Supabase Auth; salted SHA-256 local preview mode when `.env` is not yet configured).
- **Citizen Dashboard Suite**: Dashboard overview with stats & Recharts severity donut chart, Report Pothole form (image preview/replace/remove/compression/upload progress, real browser Geolocation API, interactive Leaflet pin picker, Nominatim reverse geocoding, 100 m Haversine duplicate warning), AI Detection Studio, Interactive Pothole Map, My Reports, Report Details (with progress timeline, before/after photos, and post-repair citizen feedback), Complaint Tracking, Notifications (bell dropdown + unread counter + mark read/all read), Profile, Settings.
- **AI Pothole Detection Module (`src/services/potholeDetection.js`)**:
  - 100% browser-based, lazy-loaded TensorFlow.js engine (zero paid APIs, zero GPU required).
  - Supports real `GraphModel` (YOLO/SSD) and `LayersModel` (Keras) via URL or local `model.json` + `.bin` upload.
  - **Strict honesty guarantee**: Never fabricates predictions. When no trained model is loaded, it displays an honest banner and provides an interactive manual bounding-box drawing fallback connected directly to the report form.
- **Interactive Map (`Leaflet` + `OpenStreetMap`)**: Severity-colored markers, density heatmap overlay toggle, free Nominatim location search, user GPS button, click-to-report pin, status & severity filters, OpenStreetMap attribution.
- **Admin Operations Suite**: Admin Overview, Report Management (verify / reject with reasons / remarks / status updates), Repair Management (assign teams, before/after image upload, automatic status sync), Analytics Dashboard (Recharts monthly trend, severity, status, repaired vs unrepaired, locations, resolution time, filters, CSV export), User Management.
- **Design & Accessibility**: Dark mode & Light mode, responsive mobile sidebars, toast notifications, loading skeletons, empty states, error boundary.

---

## Project Structure

```
roadguard-ai/
├── database/
│   ├── 01_schema.sql                       # Tables, indexes, triggers, safe public RPCs
│   ├── 02_rls_policies.sql                 # Strict Row Level Security policies
│   ├── 03_storage.sql                      # Supabase Storage buckets & policies
│   └── 04_promote_admin_and_realtime.sql   # Realtime & admin promotion guide
├── public/
│   └── favicon.svg
├── src/
│   ├── assets/hero-road-ai.jpg
│   ├── components/
│   │   ├── ai/                             # ImageUploader, DetectionOverlay, DetectionResult
│   │   ├── common/                         # Logo, Badges, Skeletons, EmptyState, Toast, etc.
│   │   └── map/                            # PotholeMap, LocationPickerMap
│   ├── config/                             # constants.js, supabase.js
│   ├── contexts/                           # Theme, Toast, Auth, Notification
│   ├── layouts/                            # PublicLayout, DashboardLayout, AdminLayout
│   ├── pages/
│   │   ├── public/                         # Landing, About, Contact, Privacy, Terms, 404
│   │   ├── auth/                           # Login, Register, Forgot, Reset Password
│   │   ├── citizen/                        # Dashboard, Report, AI, Map, Reports, Details, etc.
│   │   └── admin/                          # Overview, Reports, Repairs, Analytics, Users
│   ├── services/                           # auth, report, admin, notification, potholeDetection, localStore
│   ├── styles/index.css
│   └── utils/                              # geo, image, sanitize, exportCsv, sampleData
├── .env.example
├── vercel.json
└── vite.config.js
```

---

## Quick Start (Local Development)

```bash
cd roadguard-ai
npm install
npm run dev
```

Open `http://localhost:5173`.

Build for production:

```bash
npm run build
npm run preview
```

---

## Free Supabase Setup (₹0, No Credit Card Required)

1. Go to [supabase.com](https://supabase.com) and create a free account + new project.
2. Open **SQL Editor** in Supabase and run these scripts **in order**:
   1. `database/01_schema.sql`
   2. `database/02_rls_policies.sql`
   3. `database/03_storage.sql`
   4. `database/04_promote_admin_and_realtime.sql` (run the `ALTER PUBLICATION` lines)
3. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
4. In Supabase go to **Settings → API**, copy your **Project URL** and **anon public key**, and paste them into `.env`:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_ANON_PUBLIC_KEY
   ```
   > **Security warning**: NEVER put your `service_role` key in `.env` or frontend code.
5. Restart `npm run dev`. The app automatically switches from **Local Preview Mode** to live Supabase PostgreSQL, Auth, Storage, Realtime, and RLS!

### Creating an Administrator Account
1. Register normally through `/register`.
2. In Supabase **SQL Editor**, run:
   ```sql
   UPDATE public.profiles SET role = 'admin' WHERE email = 'your-email@example.com';
   ```
3. Refresh the app — the **Admin Console** link appears automatically. Citizens can never self-assign `admin` because a PostgreSQL trigger (`prevent_role_escalation`) blocks role changes from non-admins.

---

## Integrating a Real Trained Pothole Detection Model (Optional, Free)

1. Obtain or train a lightweight open-source pothole model (e.g., SSD-MobileNet or YOLOv8n trained on RDD2022 / Roboflow free datasets using Google Colab free tier).
2. Convert to TensorFlow.js format:
   ```bash
   pip install tensorflowjs
   tensorflowjs_converter --input_format=tf_saved_model ./saved_model ./public/models/pothole
   ```
3. Place `model.json` and `.bin` weight shards inside `public/models/pothole/`.
4. Set in `.env`:
   ```env
   VITE_TFJS_MODEL_URL=/models/pothole/model.json
   VITE_TFJS_MODEL_LABELS=pothole,crack,waterlogging,road_damage
   VITE_TFJS_MODEL_TYPE=graph
   ```
5. Open `/ai-detection` — you can also upload a local `model.json` + `.bin` shard directly in the browser without hosting it!

---

## Free-Tier Limits Transparency

| Service | Free-Tier Allowance |
| --- | --- |
| Supabase PostgreSQL | 500 MB database storage (no card required) |
| Supabase Storage | 1 GB file storage (images auto-compressed client-side) |
| Supabase Auth | 50,000 monthly active users |
| OpenStreetMap & Nominatim | Free community tiles & geocoding (~1 req/sec fair use) |
| Vercel Hobby Hosting | 100 GB bandwidth/month, automatic HTTPS |
| Browser TensorFlow.js | 100% free local CPU/WebGL inference |

---

## Free Deployment (Vercel Hobby Tier)

1. Push this folder to a free GitHub repository (ensure `.env` is ignored by `.gitignore`).
2. Sign in to [vercel.com](https://vercel.com) with GitHub (no credit card required).
3. Click **Add New → Project**, select your repository.
4. Framework Preset: **Vite**. Build Command: `npm run build`. Output Directory: `dist`.
5. Add Environment Variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, optional `VITE_TFJS_MODEL_URL`).
6. Click **Deploy**. `vercel.json` already handles React Router SPA rewrites.
7. Update Supabase **Authentication → URL Configuration → Site URL** to your live Vercel URL so password reset redirects work properly.
