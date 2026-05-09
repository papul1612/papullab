# Innovation Operating System (Jarvis Protocol)

This project is a React-based application functioning as a personal hub or dashboard for managing ideas, projects, experiments, and visualizations. It is heavily styled with a futuristic, sci-fi HUD aesthetic featuring neon colors, glassmorphism, scanlines, and tech readouts.

## Tech Stack

*   **Framework:** React 18 with Vite
*   **Language:** TypeScript
*   **Styling:** Tailwind CSS with `shadcn/ui` components for pre-built accessible UI elements, and Framer Motion for animations.
*   **Icons:** Lucide React
*   **Data Fetching & State:** React Query (`@tanstack/react-query`)
*   **Data Storage:** IndexedDB (via a custom wrapper in `src/lib/db.ts`) for local persistence. All data is currently stored locally in the user's browser.
*   **Routing:** React Router (`react-router-dom`)
*   **Charts:** Recharts for data visualization

## Core Features & Pages

*   **System Boot (`SystemBoot`):** An initial startup sequence that simulates a terminal/OS boot before revealing the main interface.
*   **Control Panel (`/`):** The main dashboard displaying system status, active projects, experiments, and a timeline chart showing the "Innovation Trajectory" (the rate of ideas vs. projects over time).
*   **Mind Capture (`/capture`):** A tool for quickly logging raw thoughts, ideas, links, or images as inputs into the system.
*   **Mind Canvas (`/canvas`):** An infinite canvas/whiteboard feature for creating visual boards, adding nodes (ideas, problems, sticky notes, images), and linking them together to map out concepts spatially.
*   **Projects (`/projects`):** A tracker for moving concepts through different phases (e.g., idea → building → testing → live/blocked).
*   **Experiments (`/experiments`):** A scientific method-style tracker for testing hypotheses, logging build summaries, and recording results and decisions (success, failed, active, paused).
*   **Settings (Import/Export):** Located in the sidebar, this feature allows you to export all your local data as a `.json` backup file and import it back, ensuring you never lose your data even though it's stored locally.

## Database Schema (IndexedDB)

The custom database wrapper tracks the following key entities:

*   **`captures`**: Quick notes, links, or images.
*   **`projects`**: Larger initiatives with a status and phase.
*   **`experiments`**: Tracked tests with hypotheses and results.
*   **`boards`**, **`nodes`**, & **`links`**: The underlying data structure for the infinite Mind Canvas feature.

## Getting Started

1.  Install dependencies:
    ```bash
    npm install
    # or
    bun install
    ```

2.  Start the development server:
    ```bash
    npm run dev
    # or
    bun run dev
    ```

3.  Build for production:
    ```bash
    npm run build
    # or
    bun run build
    ```
