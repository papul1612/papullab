# 💡 Mind Canvas

> **Route:** `/canvas` · **Icon:** Lightbulb · **Sidebar label:** Mind Canvas

An infinite, multi-board canvas for visual thinking. Nodes, stickies, images, and arrows — with a Jarvis-style UI and full persistence in IndexedDB.

---

## Features

### Multi-Board System
- **Multiple boards** managed in a horizontal scrollable tab bar
- **New board** button creates a board instantly
- Board tabs display title and node count badge
- **Double-click** a board tab to rename it inline
- **Drag-and-drop** tab reordering (HTML drag events)
- **All Boards modal** (grid view) — click "All Boards" to open a card grid of all boards, with drag-to-reorder and hover sci-fi tooltip (TextReveal animation)
- **Delete board** (with confirm dialog) — if last board is deleted, a new empty board is auto-created
- **Clear board** (with confirm dialog) — removes all nodes but keeps the board
- Each board independently stores its own `zoom`, `pan`, `nodes`, and `link labels`

### Canvas Viewport
- **Infinite pan**: drag the background to pan in any direction
- **Smooth zoom**: scroll wheel or trackpad pinch-to-zoom, centered on cursor
  - Zoom range: 5% → 500%
  - Normalized delta clamping for consistent feel across mouse vs trackpad
- **Dotted grid** background that scales and shifts with pan/zoom
- **Pointer capture** for drag operations to prevent cursor escape

### Node Types

| Type | Description |
|------|-------------|
| `idea` | Standard rounded card, cyan glow |
| `problem` | Red-tinted card |
| `insight` | Purple-tinted card |
| `thought` | Neutral grey card |
| `sticky` | Tall sticky note with pin icon, resizable, rich-text |
| `text` | Transparent/borderless free text, color-customizable |
| `image` | Uploaded or pasted image, resizable |

### Toolbar (7 Tools)
| Tool | Function |
|------|----------|
| **Move** | Default select/pan/drag mode |
| **Node** | Click canvas to place an idea node |
| **Sticky** | Click canvas to place a sticky note |
| **Text** | Click canvas to place a free text block |
| **Image** | Opens file picker to upload an image node |
| **Arrow** | Click source node then target to draw a connection |
| **Unlink** | Click an arrow to remove the connection |

### Node Interactions
- **Single click** → select (shows action buttons above)
- **Double click** → inline edit (rich text editor appears)
- **Drag** → move node freely
- **Double-click on empty canvas** → create a new idea node instantly
- **Resize handle** (bottom-right triangle) → drag to resize sticky/image nodes and regular nodes

### Rich Text Editor (Stickies & Text Nodes)
- Floating toolbar appears on hover/focus with:
  - **Bold**, **Italic**, **Underline**
  - **Bullet list** (unordered)
  - **Font size** (A- / A+, uses browser fontSize 1–7)
  - **Text color** picker (7 swatches)
  - **Font family** dropdown (Arial, Courier, Serif, Impact)
- Content is stored as raw HTML (`innerHTML`)

### Selected Node Actions (floating button row)
| Button | Available On |
|--------|-------------|
| 🎨 Color picker | Sticky notes, Text nodes |
| 👁 View full-screen | Sticky notes (editable modal), Image nodes |
| ✏️ Edit dialog | Idea / Problem / Insight / Thought nodes |
| 🗑 Delete (confirm) | All nodes |

### Sticky Note Color Picker
- 5×5 grid of color swatches (warm → neutral palette)
- Applies a gradient background to the sticky

### Arrow Connections (SVG)
- Curved Bézier paths between node edges (edge-point clipped)
- **Animated "marching ants"** dash pattern (`data-flow-line` CSS animation)
- Traveling pulse overlay effect
- **Arrowhead** marker at target end
- On hover (select tool): wide invisible hit area highlights the path
- **Double-click an arrow** → adds a draggable/rotatable **link label**

### Link Labels
- Appear mid-path, draggable anywhere
- **Rotate** by dragging the rotate handle (or `←` / `→` arrow keys in 15° steps)
- **Font size** controls (A- / A+)
- **Delete** button
- Click to select; editing opens an inline input on double-click
- Stored in `board.links[]` and persisted to IndexedDB

### Image Nodes
- Upload via **Image tool** or **Ctrl+V paste** from clipboard
- Images are **compressed** (max 1200×1200, JPEG/PNG) before storage as `Blob` in IndexedDB
- Displayed using object URLs (`URL.createObjectURL`)
- Resizable via corner handle
- View full-screen via eye icon
- **Export**: Blob → base64 on export; base64 → Blob on import

### Interactive Minimap
- Fixed **148×100 px** panel in the bottom-right of the canvas
- Shows all nodes as colored rectangles scaled to fit all content + viewport
- **Viewport rectangle** (cyan border) shows current view position
- **Click** anywhere on minimap → instantly jumps canvas to that world position
- **Drag** on minimap → continuously pans the canvas in real time
- Node dots are highlighted (glow) when the corresponding node is selected
- "MINIMAP" label in top-left corner

### Export / Import (Board-level)
- **Export**: downloads a `.json` file with the board's nodes (images as base64) and link labels
- **Import**: uploads a `.json`, creates a new board with `(Imported)` suffix, switches to it automatically

### Persistence
- All state auto-saves to **IndexedDB** via a `useEffect` whenever boards, nodes, zoom, pan, or link labels change
- On load: reads from IndexedDB; falls back to mock seed data on first run
- On board delete: cleans up blob URLs to prevent memory leaks

### Keyboard Shortcuts
| Key | Action |
|-----|--------|
| `Escape` | Stop inline editing |
| `Enter` | Submit inline text edit |
| `←` / `→` | Rotate selected link label by ±15° |
| `Ctrl+V` | Paste image from clipboard |

### UI Details
- **Thinking mode**: sidebar is hidden, full-screen canvas
- **Help hint** text at top-left changes with the active tool
- Connecting arrow preview line follows the cursor while in Arrow mode
- "Click target node…" indicator in toolbar during arrow connection
