# 📚 Papul Lab — Feature Documentation

> A Jarvis-style innovation operating system. All data stored locally in IndexedDB. No backend required.

---

## Pages

| Doc | Page | Route |
|-----|------|-------|
| [Control Panel](./control-panel.md) | Mission control dashboard with live KPIs and activity log | `/` |
| [Mind Capture](./mind-capture.md) | Frictionless thought capture with auto-categorization | `/capture` |
| [Mind Canvas](./mind-canvas.md) | Infinite multi-board canvas with nodes, stickies, images, and arrows | `/canvas` |
| [Projects](./projects.md) | Kanban board with goals, linked ideas/experiments, and focus mode | `/projects` |
| [Experiments](./experiments.md) | Timeline-based lab log for hypothesis → result → decision | `/experiments` |
| [Sidebar & Settings](./sidebar-settings.md) | Navigation, backup/restore, app modes | *(global)* |

---

## Tech Stack
- **Framework:** React + Vite + TypeScript
- **Styling:** Tailwind CSS + custom CSS variables (neon color system)
- **Animations:** Framer Motion
- **Charts:** Recharts
- **Storage:** IndexedDB (via custom `db.ts` abstraction)
- **Icons:** Lucide React
- **Toasts:** Sonner

## Data Architecture

```
IndexedDB (papullab-db v2)
├── boards       — Canvas boards (zoom, pan, links[])
├── nodes        — Canvas nodes (per board, images as Blobs)
├── projects     — Projects (status, phase, goals[], linkedIdeas[], linkedExperiments[])
├── captures     — Mind Capture entries (content, type/category, tags[])
└── experiments  — Experiments (hypothesis, result, decision, status)
```

## Global Features
- **Data Export/Import** — full JSON backup via sidebar Settings
- **Click sounds** — toggle in ModeControls
- **App modes** — Build / Focus / Thinking (ModeControls top-right)
- **Floating capture button** — `+` FAB on all pages except Mind Canvas
- **Confirm dialogs** — all destructive actions require confirmation
- **Edit dialogs** — reusable `EditDialog` component used across all pages
