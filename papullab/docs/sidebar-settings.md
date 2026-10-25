# ⚙️ Sidebar & Settings

> Always-visible navigation column on the left (hidden in Thinking/Focus mode)

---

## Sidebar Navigation

### Logo / Brand
- Holographic `Sparkles` icon in a cyan/purple gradient square with animated glow ring
- "BUILD" label in tracked uppercase mono font below

### Nav Items (5 pages)
| Page | Icon | Route |
|------|------|-------|
| Control Panel | LayoutDashboard | `/` |
| Mind Capture | Brain | `/capture` |
| Mind Canvas | Lightbulb | `/canvas` |
| Projects | FolderKanban | `/projects` |
| Experiments | FlaskConical | `/experiments` |

- Active item: cyan background tint, cyan icon with glow, animated left accent bar (Framer `layoutId="activeTab"` for smooth transitions)
- Hover: slight scale + x translate, cyan border, tooltip appears on the right
- **Hover tooltips**: glassmorphic pill with `◆` icon and page label; uses CSS opacity transition (not JS state)
- Click on any nav item or button plays a **click sound** (`useAppMode().playClickSound`)

### System Status Indicator (bottom)
- Pulsing green `Radio` icon in a rounded square
- Animated ping ring (CSS `animate-ping`, 2s duration)
- "ONLINE" text in tiny mono font below

---

## Settings (Data Backup)

Accessed via the **Settings** button (⚙ icon, above the status indicator).

### Export (Download Backup)
- Calls `db.exportAll()` which collects:
  - All boards
  - All nodes (Blob images converted to base64 strings)
  - All projects
  - All captures
  - All experiments
- Serializes to pretty-printed JSON
- Downloads as `papullab-backup-YYYY-MM-DD.json`
- Shows a **toast notification** with item counts on success

### Import (Restore Backup)
- File picker accepts `.json` files
- Validates that at least one of the expected keys exists in the file
- Calls `db.importAll(data)` which:
  - Processes nodes: converts base64 image strings back to `Blob` objects
  - Upserts boards, nodes, projects, captures, experiments into IndexedDB
- Shows a **toast notification** with import count and a "Click Refresh to update UI" hint
- Shows an error toast on parse failure or invalid file

### Refresh
- Calls `window.location.reload()` — used after import to reload all in-memory state from the freshly-imported IndexedDB data

### Settings Panel Positioning
- Rendered via a **React Portal** (`createPortal` to `document.body`) to escape the sidebar's stacking context
- Positioned at `fixed left-[84px] top-[75%]` so it floats to the right of the sidebar

---

## App Modes (`useAppMode`)

The `ModeControls` component (top-right of every page) exposes 3 modes:

| Mode | Effect |
|------|--------|
| **Build** (default) | Normal mode — sidebar visible, all features accessible |
| **Focus** | Sidebar hidden; in Projects, non-focused cards are blurred |
| **Thinking** | Sidebar hidden; content dimmed/blurred if not on a thinking route (`/canvas`, `/capture`) |

Additional toggles in ModeControls:
- **Eye** (👁) — likely a visibility/preview toggle
- **Sound** — toggles click sounds on/off
