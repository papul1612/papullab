# 🧪 Experiments

> **Route:** `/experiments` · **Icon:** FlaskConical · **Sidebar label:** Experiments

A chronological lab log for tracking hypotheses, builds, results, and decisions. Structured like a scientific experiment journal with a timeline-style layout.

---

## Features

### Timeline Layout
- Experiments are displayed in a **vertical timeline** with a thin connector line on the left
- Each experiment sits to the right of its **status icon circle**
- Status circles animate (spin) for `active` experiments
- Staggered entrance animations (10ms delay per item)

### Experiment Statuses

| Status | Icon | Color | Animation |
|--------|------|-------|-----------|
| `active` | Loader2 (spinner) | Neon Cyan | Spins continuously |
| `success` | CheckCircle2 | Neon Green | None |
| `failed` | XCircle | Neon Red | None |
| `paused` | PauseCircle | Neon Amber | None |

### Experiment Cards
Each card shows:
- **Status badge** (pill) + **creation date**
- **Title** (bold)
- Up to 4 structured fields (only shown if non-empty):
  - **Hypothesis** — the prediction being tested
  - **Build Summary** — what was actually built or done
  - **Result** — what happened
  - **Decision** — styled in the status color (e.g. green for success)
- **Edit** and **Delete** icon buttons (appear on hover, top-right of card)

### Add New Experiment
- "+ New Experiment" button in the top-right header
- Creates a new experiment with `active` status and placeholder text
- Immediately opens the **Edit dialog**
- If the user closes the dialog without saving (title/hypothesis still at placeholder), the new experiment is **auto-removed** from state (no orphaned entries)

### Edit Experiment Dialog
All fields editable via **EditDialog**:
| Field | Input Type |
|-------|-----------|
| Title | text |
| Hypothesis | textarea |
| Build Summary | textarea |
| Result | text |
| Decision | text |
| Status | select (active / success / failed / paused) |

Changes are saved to IndexedDB immediately on submit.

### Delete Experiment
- **ConfirmDialog** before permanent deletion from both state and IndexedDB

---

## Data Persistence
- **Store:** `experiments` in IndexedDB
- **Schema:** `id`, `title`, `hypothesis`, `buildSummary`, `result`, `decision`, `status`, `projectId`, `createdAt`
- Loaded on mount from IndexedDB; shows empty state (not mock data) if nothing is stored
- All mutations write through to IndexedDB immediately
