# 🖥️ Control Panel

> **Route:** `/` · **Icon:** LayoutDashboard · **Sidebar label:** Control Panel

The mission control hub — a real-time Jarvis-style HUD that gives a bird's-eye view of everything happening across the lab.

---

## Features

### System Status Bar
- Live **system online** indicator with animated green pulse ring
- Real-time **system clock** (24-hour, updates every second)
- Session **uptime counter** (HH:MM:SS, resets on refresh)
- Live counters for **CPU / MEM / NET** (cosmetic readouts styled as a sci-fi HUD)
- Total **captures count** pulled live from IndexedDB

### Stats Grid (4 KPI Cards)
Each card has animated entry, HUD corner markers, and a scanline hover effect.

| Card | Metric | Color |
|------|--------|-------|
| Active Projects | Count of non-archived projects | Neon Cyan |
| Active Experiments | Count of experiments with `status: active` | Neon Purple |
| Success Rate | `(success experiments / total) × 100` % | Neon Green |
| Mind Captures | Total entries in the captures store | Neon Amber |

### Innovation Trajectory Chart
- **Recharts AreaChart** showing the last 6 months of activity
- Two overlapping area series: **Ideas** (cyan) and **Projects** (purple)
- Data derived live from IndexedDB timestamps — not static mock data
- Custom styled tooltip matching the dark glassmorphic theme

### Recent Activity Log
- Unified feed merging **captures + projects + experiments**, sorted newest-first
- Shows the 8 most recent items across all data types
- Color-coded dot indicators: cyan = capture, purple = project, amber = experiment
- Displays content/title and category/status with date

---

## Data Sources
All data is loaded asynchronously from **IndexedDB** on mount via `db.getAll()` for:
- `captures` store
- `projects` store  
- `experiments` store

---

## Interactions
- No direct CRUD — this is a **read-only dashboard**
- All numbers update automatically when data changes in other pages (requires page reload or navigation)
