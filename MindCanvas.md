# Mind Canvas Documentation

**Mind Canvas** is a highly interactive, infinite-canvas whiteboarding tool designed to help users brainstorm, organize, and connect ideas visually. Built with React, Framer Motion, and native browser APIs, it features a stunning cyberpunk-inspired glassmorphism design.

---

## 🎨 Design System
Mind Canvas relies on a bespoke design system (`index.css`) featuring:
- **Glassmorphism Panels:** Translucent backgrounds (`glass-panel`) with blur effects to create depth.
- **Neon Accents:** Bright cyan, electric purple, and amber accents with dynamic hover states.
- **Kinetic Elements:** Buttons and interactive elements that slightly scale and glow on interaction.

---

## 🚀 Core Features

### 1. Board Management
- **Multiple Workspaces:** Create, switch between, and manage multiple discrete boards.
- **Clear Board:** Wipe all nodes from the current board instantly.
- **Persistent Storage:** All boards, nodes, links, and positions are automatically saved to IndexedDB (`db.ts`).

### 2. Infinite Canvas Navigation
- **Panning:** Drag anywhere on the background to pan around the canvas.
- **Smart Zooming:** Zoom in and out smoothly using the mouse wheel or trackpad pinch gestures.
  - *Note:* Mouse scroll and trackpad pinches are individually calibrated for uniform zoom speeds.
- **Input Conflict Resolution:** Zooming and panning are automatically disabled when actively editing text to prevent frustrating layout jumps.
- **Minimap HUD:** A small map in the bottom corner tracks node positions to help users easily navigate massive boards.
- **Reset View:** Snap back to default zoom and origin with a single click.

### 3. Node Management
- **Node Types:** Supports standard "Idea" nodes, large "Sticky Notes", and "Images".
- **Drag & Drop Movement:** Fluidly reposition any node.
- **Custom Resizing:** Click and drag the bottom-right corner of any node to resize it on the fly.
- **Double-Click Edit:** Quickly jump into edit mode by double-clicking a node.

### 4. Dynamic Linking System
- **Node Connections:** Visually connect nodes together by drawing links.
- **Curved Paths:** Links are rendered using elegant SVG bezier curves that intelligently calculate optimal anchor points to avoid overlapping node bodies.
- **Directional Links:** Support for one-way arrows or bidirectional lines.
- **Link Labels:** Double-click on any connection arrow to add a floating label that can be resized or deleted.

---

## ✨ Advanced Features & Rich Text (New Session Additions)

To enhance brainstorming and data portability, several advanced features were integrated into the core Canvas:

### 1. Advanced Rich Text Editor
- **Native Implementation:** Built directly into the canvas using a `contentEditable` div. Requires zero heavy third-party dependencies.
- **Floating Toolbar:** A sleek, context-aware formatting toolbar floats directly above the text being edited, complete with glassmorphism styling.
- **Dynamic Formatting Options:**
  - **Bold** / *Italic* / Underline
  - Bulleted Lists (Unordered)
  - **A+ / A-:** Smart, incremental font scaling that actively reads the current inline font size and steps it up or down.
  - **Inline Color Picker:** A dedicated Palette tool within the Rich Text Editor that allows users to highlight specific text blocks and apply solid neon colors instantly.
- **Custom Font Engine:** An animated dropdown menu to switch between stylized fonts. Features an auto-close capture-phase listener and obsidian-dark background for maximum legibility.
- **Smart Drag Protections:** Canvas drag locks (`select-none`) are disabled exclusively for text blocks during edit mode, enabling normal text highlighting without triggering canvas drag events.

### 2. Pure Text Nodes
- **Borderless Aesthetic:** A completely new `'text'` node type. Unlike standard Idea nodes or Stickies, these nodes feature absolutely no borders, backgrounds, or glows, creating a clean "floating text" appearance.
- **Node-Level Color Palette:** Selecting a Text Node reveals a bespoke floating toolbelt containing a Palette icon. Clicking it opens a dynamic neon color grid allowing the user to restyle the entire text block instantly.

### 3. Data Portability (Import / Export)
- **JSON Serialization:** Board states can now be fully exported. Clicking the download icon packages the active board—including all nodes, floating text, arrows, and labels—into a `.json` file.
- **Image Persistence:** During export, binary Blob images residing in IndexedDB are automatically converted to `base64` data URIs, ensuring user images are preserved in the JSON payload.
- **Board Importation:** The upload icon unpacks JSON files. Images are successfully deserialized back into active Blobs for optimized memory usage, and the board is appended to the workspace as a new instance.
