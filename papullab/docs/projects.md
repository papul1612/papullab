# 📁 Projects

> **Route:** `/projects` · **Icon:** FolderKanban · **Sidebar label:** Projects

A Kanban-style project tracker that connects projects to Mind Captures and Experiments. Supports goals, drag-to-move, focus mode, and Jarvis hover tooltips.

---

## Features

### Kanban Board (5 Columns)
Projects are organized across 5 status columns:

| Column | DB Status | DB Phase | Color |
|--------|-----------|----------|-------|
| **Idea** | `active` | `idea` | Neon Cyan |
| **Building** | `active` | `building` | Neon Amber |
| **Testing** | `active` | `testing` | Neon Purple |
| **Blocked** | `active` | `blocked` | Neon Red |
| **Live** | `completed` | *(any)* | Neon Green |

Each column shows a count badge of how many projects are in it.

### Project Cards
- Title, description (2-line clamp)
- Linked **idea count** and **experiment count** badges
- **Goals preview**: shows the first incomplete goal text + count remaining
  - If all goals are completed: shows "✓ All goals completed!" in green
- **Edit** and **Delete** icon buttons (appear on hover)
- **Drag handle** (GripVertical icon, visible on hover)

### Drag-to-Move (Framer Motion)
- Cards use Framer Motion's `drag` prop for smooth physics-based dragging
- On drag end, detects which **column** the card's center overlaps
- If dropped on a different column, calls `handleMoveProject` which:
  - Updates UI state immediately
  - Persists new status/phase to IndexedDB

### Hover Tooltip (Sci-Fi Jarvis Style)
- Hovering a project card shows a **fixed-position tooltip** following the cursor
- Styled: `bg-[#0a0a0a]`, neon cyan corner brackets, animated scan line
- Uses **TextReveal** component for a typing-effect description reveal
- Disappears instantly on mouse leave

### Project Detail Modal
Clicking a card opens a full-screen modal with:
- **Status badge** + **title** (large)
- **Description** (full, pre-wrapped)
- **Move to Stage** buttons — instantly move to any other column without dragging
- **Linked Ideas** section with "Link Ideas" button
- **Linked Experiments** section with "Link Experiments" button
- **Goals** section (see below)
- **Created date** footer
- **Edit** and **Delete** buttons

### Goals System
Inside the project detail modal:
- Lists all goals with a **checkbox** to toggle completion
  - Completed goals get a strikethrough style
- **Delete** button (×) per goal, appears on hover
- **Add new goal** textarea (auto-resizes, submit with Enter or the `+` button)
- Goal count shown as `(N pending)` next to the Goals heading
- Goals stored in `ProjectDB.goals[]` and persisted to IndexedDB immediately on add/toggle/delete

### Link Ideas Modal
- Opened by clicking "Link Ideas" from the detail modal
- Searchable list of all Mind Capture entries
- Click to toggle link (adds/removes idea ID from `project.linkedIdeas[]`)
- Linked ideas shown as tags in the detail modal
- Persisted to IndexedDB immediately

### Link Experiments Modal
- Same pattern as Link Ideas but for Experiments
- Linked experiments shown as tags in the detail modal

### Add New Project
- "+ New Project" button in the top-right header
- Creates a new project in `idea` status with placeholder title/description
- Immediately opens the **Edit dialog** so the user can fill it in
- Project is added to state immediately; only saved to DB when the user hits "Save" in the edit dialog

### Edit Project Dialog
- Fields: **Title** (text), **Description** (textarea), **Status** (select dropdown)
- Saves to IndexedDB on submit

### Delete Project
- **ConfirmDialog** before permanent deletion
- Also accessible from the detail modal

### Focus Mode
- When `mode === 'focus'` and a `focusProjectId` is set:
  - First click on a non-focused card → sets it as the focus project
  - Click on already-focused card → opens its detail modal
  - Non-focused cards get `blur(4px)` filter applied
  - Focused card gets `neon-glow` ring

---

## Data Persistence
- **Store:** `projects` in IndexedDB
- **Schema:** `id`, `title`, `description`, `status`, `phase`, `linkedIdeas[]`, `linkedExperiments[]`, `goals[]`, `createdAt`, `updatedAt`
- All CRUD operations write through to IndexedDB immediately
