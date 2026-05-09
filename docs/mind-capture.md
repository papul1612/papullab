# 🧠 Mind Capture

> **Route:** `/capture` · **Icon:** Brain · **Sidebar label:** Mind Capture

A frictionless thought-capture interface. Write anything — the system auto-categorizes it. Also accessible anywhere in the app via the floating `+` button (hidden on the canvas page).

---

## Features

### Capture Input Panel
- Large **textarea** for entering raw thoughts, ideas, observations, or problems
- Submit via the **Capture Thought** button or `Enter` (Shift+Enter for newline)
- **Live auto-detect preview**: as you type, a badge appears showing the predicted category (e.g. `idea`, `problem`) using keyword matching
- Entries are saved instantly to **IndexedDB**

### Auto-Categorization (`categorizeThought`)
Text is scanned for keywords and assigned one of 5 categories:

| Category | Trigger Keywords |
|----------|-----------------|
| `idea` | "what if", "could we", "idea" |
| `problem` | "problem", "issue", "broken" |
| `observation` | "noticed", "observed", "users" |
| `insight` | "realized", "pattern", "means" |
| `thought` | *(default / fallback)* |

### Category Filter Bar
- **All** button shows total entry count
- One button per category with count badge
- Active filter is highlighted with the category's neon color
- Toggle: clicking the same filter again clears it

### Entry Feed
- Entries are shown newest-first with staggered entrance animations
- Each entry card shows:
  - **Category icon** in the category's neon color
  - **Full content text**
  - **Category label**, **date**, and any **tags**
- **Edit** and **Delete** buttons appear on hover (with confirmation dialog for delete)

### Edit Entry
- Opens an **EditDialog** with fields for `content` (textarea) and `category` (select dropdown)
- Changes saved immediately to IndexedDB

### Delete Entry
- Triggers a **ConfirmDialog** before permanent deletion

---

## Data Persistence
- **Store:** `captures` in IndexedDB
- **Schema:** `id`, `content`, `type` (= category), `tags[]`, `createdAt`, `updatedAt`
- Loaded on mount; all mutations write through to IndexedDB immediately

---

## Global Floating Button (MindCaptureButton)
- A `+` FAB fixed at `bottom-8 right-8` is available on all pages **except** Mind Canvas
- Opens a compact capture panel with the same auto-detect preview
- Captured thought shows a toast-like confirmation card before disappearing
