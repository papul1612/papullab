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

## ✨ Advanced Rich Text Editor (New Session Features)

To enhance brainstorming, the standard plain-text editing has been completely overhauled with a powerful, bespoke **Rich Text Editor**.

### Features:
- **Native Implementation:** Built directly into the canvas using a `contentEditable` div. It requires zero heavy third-party dependencies, keeping the canvas lightweight and fast.
- **Floating Toolbar:** A sleek, context-aware formatting toolbar floats directly above the text being edited, complete with glassmorphism styling and focus-retention logic.
- **Formatting Options:**
  - **Bold** / *Italic* / Underline
  - Bulleted Lists (Unordered)
  - **A+ / A-:** Instantly increase or decrease text size.
- **Custom Font Engine:** 
  - A custom-built, animated dropdown menu allows users to switch between stylized fonts (Arial, Courier, Serif, Impact).
  - The dropdown uses an obsidian-dark background (`bg-background/95`) with heavy drop shadows to guarantee text legibility against any canvas background.
  - **Auto-Close:** Features a global capture-phase event listener that automatically collapses the dropdown when the user clicks anywhere else on the screen.
- **Text Selection & Cursors:** Canvas drag protections (`select-none`) have been explicitly overridden for the editor, allowing users to easily click, place their cursor (I-beam), and highlight multi-line text blocks without accidentally dragging the node.
- **Smart Auto-Save:** The editor monitors focus states (blur events) and intelligently saves text to the database ONLY when the user clicks away from the node—ignoring internal toolbar clicks to prevent premature unmounting.
