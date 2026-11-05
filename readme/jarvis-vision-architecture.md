# JARVIS Vision & Multimodal Intelligence Architecture — Complete FDE Blueprint

> [!IMPORTANT]
> **This is the architectural blueprint and execution plan only.** No code changes have been made yet. Read this document thoroughly to understand the mechanics, data flow, and integration layers. Once reviewed and verified, we will begin implementation phase-by-phase.
>
> **Future Memory Compatibility:** This vision architecture is strictly designed to integrate with the upcoming **3-Layer Memory System** (`jarvis-memory-architecture.md`), allowing visual insights, whiteboard diagrams, and architectural entities to be indexed into permanent memory.

---

## 1. The Problem: Current Text-Only Blindspot

Today, JARVIS operates as a purely textual AI. When you run into a complex coding problem or design an architecture, you are forced to translate rich visual context into manual text:

```text
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                   CURRENT TEXT-ONLY BOTTLENECK                                  │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘

  [Terminal Crash / Error]          [Whiteboard / System Diagram]          [UI Wireframe / Mockup]
             │                                    │                                    │
             ▼                                    ▼                                    ▼
    User forced to copy                 User forced to manually              User forced to describe
    hundreds of lines of                describe boxes, arrows,              layouts, colors, buttons
       raw stacktrace                      and service connections              in paragraphs of text
             │                                    │                                    │
             └────────────────────────────────────┼────────────────────────────────────┘
                                                  │
                                                  ▼
                                     ┌─────────────────────────┐
                                     │  JARVIS Text Interface  │
                                     │ (Blind to visual layout)│
                                     └─────────────────────────┘
```

<details>
<summary><b>Click to view Mermaid code</b></summary>

```mermaid
flowchart TD
    subgraph Inputs["Visual Sources"]
        I1["Terminal Stacktrace Screenshot"]
        I2["Whiteboard Architecture Photo"]
        I3["Figma / UI Design Wireframe"]
    end

    subgraph Problem["Manual Friction (Today)"]
        P1["Manual copy-paste or re-typing"]
        P2["Spatial layout & arrows lost"]
        P3["Visual design context omitted"]
    end

    subgraph Jarvis["JARVIS Core (Blind)"]
        J1["FastAPI / LangGraph receives flat text only"]
    end

    Inputs --> Problem
    Problem --> Jarvis

    style Inputs fill:#1e293b,stroke:#64748b,color:#fff
    style Problem fill:#7f1d1d,stroke:#ef4444,color:#fff
    style Jarvis fill:#0c4a6e,stroke:#0ea5e9,color:#fff
```

</details>

### Friction & Impact Matrix

| Visual Source | Current Friction | Impact on FDE Workflow |
|---|---|---|
| **Terminal / Console Crash** | User must select, copy, and clean up messy CLI traces. | Wasted minutes; ANSI escape codes often pollute prompt. |
| **System Architecture Diagram** | Cannot upload PNG/drawings; must explain connections by hand. | Misses spatial relationships, bottlenecks, and multi-service flows. |
| **Napkin Sketch / Whiteboard** | Zero support. Ideas stay stuck in physical notebooks. | Innovation friction; ideas never make it to `Mind Canvas`. |
| **Web / UI Bug Screenshot** | User describes CSS/visual misalignment in words. | Vague descriptions; LLM guesses blindly at styling issues. |

> [!NOTE]
> **FDE Interview Angle:** Palantir Forward Deployed Engineers (FDEs) frequently interface with customer architecture diagrams, network topologies, and operational command screens. A truly agentic AI must ingest multimodal inputs directly to operate as a force multiplier.

---

## 2. Core Mechanics: How Vision Models Understand Images

To implement this correctly, we must understand the boundary between **transport (Base64)**, **sensory encoding (Vision Transformer)**, and **reasoning (Multimodal LLM)**.

```text
===================================================================================================
                             THE MULTIMODAL INGESTION PIPELINE
===================================================================================================

 [1. USER CLIPBOARD / PICKER]
   User presses Ctrl+V or attaches image
               │
               ▼
 [2. CLIENT-SIDE NORMALIZATION (Canvas)]
   Max 1920px width/height • 85% JPEG compression • Instant HUD thumbnail preview
               │
               ▼ (Base64 Data URL: "data:image/jpeg;base64,/9j/4AAQSkZJR...")
 [3. JSON API TRANSPORT]
   POST to FastAPI /api/chat/stream inside ChatRequest.images[]
               │
               ▼
 [4. LANGCHAIN MULTIMODAL WRAPPER]
   HumanMessage(content=[{"type": "text", ...}, {"type": "image_url", "image_url": {"url": ...}}])
               │
               ▼
 [5. VISION NEURAL ENCODER (ViT / Patch Slicing)]
   Slices 1920x1080 into 16x16 pixel patches ──► Generates 256–1024 high-dimensional Visual Tokens
               │
               ▼
 [6. CROSS-ATTENTION REASONING ENGINE]
   Attention layers mathematically link user words to specific pixel coordinates
   (e.g., word "syntax error" ◄──► coordinates [x:120, y:450] containing red terminal text)
               │
               ▼
 [7. STRUCTURED ACTIONABLE RESPONSE]
   Mermaid code • Patched code diff • React component • Mind Capture thought object
```

<details>
<summary><b>Click to view Mermaid code</b></summary>

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Developer)
    participant UI as Papul Lab UI (JarvisAI.tsx)
    participant API as FastAPI Backend (/api/chat)
    participant Graph as LangGraph Engine
    participant Vision as Multimodal LLM (Gemini/GPT-4o)

    User->>UI: Paste image (Ctrl+V) or drag file
    UI->>UI: Canvas resize (max 1920px) + Base64 encode
    UI->>UI: Render HUD thumbnail chip
    User->>UI: Types prompt: "Convert this to Mermaid" & hits Enter
    UI->>API: POST /api/chat/stream (message, history, images[])
    API->>Graph: Build HumanMessage with text + image_url blocks
    Graph->>Vision: Multimodal tensor payload (text tokens + visual tokens)
    Vision->>Vision: ViT patch projection & Cross-Attention analysis
    Vision-->>Graph: Streamed tokens (markdown + mermaid block)
    Graph-->>API: SSE Stream (data: {"token": "..."})
    API-->>UI: Real-time HUD response rendering
```

</details>

### Base64 vs. ViT: The Important Distinction

* **Base64 is the Envelope:** Base64 is merely an ASCII string encoding binary pixel data so it can travel across JSON HTTP REST/SSE endpoints without byte corruption.
* **The Vision Transformer (ViT) is the Eyes:** The foundation model’s vision encoder decomposes the decoded pixel array into spatial patches, projecting them into the model's unified vector embedding space.
* **The LLM is the Brain:** The attention heads process text tokens and visual tokens simultaneously in the same context window, enabling rich semantic reasoning across modalities.

---

## 3. The Four Specialized JARVIS Vision Directives

Rather than returning generic descriptions (*"This is a flowchart"*), JARVIS will execute one of four **High-Value Engineering Directives** based on image classification:

```text
                                  ┌──────────────────────────────┐
                                  │   Multimodal Input Arrives   │
                                  └──────────────┬───────────────┘
                                                 │
                                                 ▼
                             ┌───────────────────────────────────────┐
                             │  Directive Classification & Routing   │
                             └───────────────────┬───────────────────┘
                                                 │
         ┌─────────────────────────┬─────────────┴───────────┬─────────────────────────┐
         ▼                         ▼                         ▼                         ▼
  [DIRECTIVE 1]             [DIRECTIVE 2]             [DIRECTIVE 3]             [DIRECTIVE 4]
 Architecture &           Error Autopsy &             UI Mockup to              Whiteboard to
  System Design            Traceback Fix            React Components            Mind Capture
         │                         │                         │                         │
         ▼                         ▼                         ▼                         ▼
 Emits live Mermaid       Outputs root cause,      Generates styled JSX      Extracts atomic thoughts,
 code that syncs into     affected module, and     with Tailwind & Lucide    insights & hypotheses for
     Mind Canvas           precise code diff        matching Papul Lab        Dexie DB storage
```

### Directive 1: Architecture & Flowchart $\to$ Live Mind Canvas
* **Trigger:** Image contains boxes, relational arrows, cloud icons, or pipeline graphs.
* **Autonomous Output:** 
  1. High-level architecture summary (services, databases, protocols).
  2. Synthesizes a valid, clean `mermaid` code block (`flowchart TD` or `sequenceDiagram`).
  3. Provides an interactive HUD button: **"Send to Mind Canvas"** to visualize and manipulate the nodes immediately.

### Directive 2: Terminal / Console Error Autopsy $\to$ Exact Patch
* **Trigger:** Image shows IDE terminals, Python tracebacks, Docker crash logs, or browser red console text.
* **Autonomous Output:**
  1. **OCR Extraction:** Isolates exact file paths, line numbers, and exception classes.
  2. **Root Cause Analysis:** Explains precisely *why* the failure occurred.
  3. **Diff Patch:** Produces the exact replacement code block ready to be applied.

### Directive 3: UI Wireframe / Figma $\to$ Production React Component
* **Trigger:** Image shows user interface designs, napkin wireframes, or dashboard sketches.
* **Autonomous Output:**
  1. Identifies color scheme, hierarchy, cards, grids, and typography.
  2. Emits full React (TypeScript) component code styled with Tailwind CSS, Lucide icons, and Papul Lab's neon holographic styling.

### Directive 4: Research Paper / Whiteboard $\to$ Mind Capture
* **Trigger:** Image contains conceptual diagrams, mathematical models, or handwritten whiteboard notes.
* **Autonomous Output:**
  1. Distills the graphic into structured ideas, problems, and insights.
  2. Formats findings as actionable items compatible with the **Mind Capture** system (`captures` table in Dexie DB).

---

## 4. End-to-End System Architecture

```text
===================================================================================================
                                COMPLETE REPOSITORY TOPOLOGY
===================================================================================================

  papullab/ (React Frontend)
  ├── src/components/
  │   └── JarvisAI.tsx                  ◄── Clipboard onPaste handler, drag-and-drop,
  │                                         attachment paperclip, thumbnail HUD preview,
  │                                         and removal chips
  ├── src/lib/
  │   ├── ai.ts                         ◄── Extended ChatMessage interface (images?: string[]),
  │   │                                     multimodal payload bundling for /api/chat/stream
  │   └── imageCompressor.ts            ◄── New client-side canvas utility (resizing, JPEG quality)
  │
  jarvis-backend/ (Python FastAPI + LangGraph)
  ├── app/
  │   ├── main.py                       ◄── Updated ChatRequest, MessageDTO with images: List[str]
  │   ├── graph/
  │   │   ├── state.py                  ◄── JarvisState supporting multimodal HumanMessage
  │   │   └── jarvis.py                 ◄── Multimodal content block builder ([text, image_url])
  │   └── prompts/
  │       ├── templates/
  │       │   └── vision_directives.py  ◄── Specialized system prompts for Mermaid & error extraction
  │       └── routing.py                ◄── Automatic detection of visual prompts
```

<details>
<summary><b>Click to view Mermaid code</b></summary>

```mermaid
graph TD
    subgraph Frontend["papullab (React 18 + Vite)"]
        UI1["JarvisAI.tsx: onPaste & FilePicker"]
        UI2["imageCompressor.ts: Canvas Resizer"]
        UI3["ai.ts: sendChatMessageStreamToBackend()"]
        UI1 --> UI2
        UI2 --> UI3
    end

    subgraph BackendAPI["jarvis-backend (FastAPI)"]
        API1["POST /api/chat/stream"]
        API2["ChatRequest DTO (message, history, images)"]
        API1 --> API2
    end

    subgraph LangGraph["LangGraph State Machine"]
        LG1["build_multimodal_messages()"]
        LG2["assistant_node with vision prompt directives"]
        LG3["Tavily ToolNode (if grounding needed)"]
        LG1 --> LG2
        LG2 -.-> LG3
    end

    subgraph Models["Multimodal LLM Providers"]
        M1["Google Gemini 2.0 Flash / Pro"]
        M2["OpenAI GPT-4o / GPT-4o-mini"]
        M3["OpenRouter (Claude 3.5 Sonnet / Gemini Vision)"]
    end

    UI3 -->|"HTTP POST SSE"| API1
    API2 --> LG1
    LG2 --> Models
```

</details>

---

## 5. Memory Architecture Integration (Future Phase Bridge)

When we build the **3-Layer Memory System** (`jarvis-memory-architecture.md`), vision intelligence will directly feed all three memory tiers:

```text
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                      HOW VISION ENRICHES THE THREE-LAYER MEMORY MODEL                           │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘

  [Uploaded Whiteboard / Architecture Diagram]
                        │
                        ▼
  ┌─────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Layer 1: Working Memory (In-Flight Context)                                                 │
  │ • Image tokens active in current LangGraph state                                            │
  │ • Immediate Mermaid rendering & code generation                                             │
  └──────────────────────────────┬──────────────────────────────────────────────────────────────┘
                                 │
                                 ▼ (Post-interaction extraction)
  ┌─────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Layer 2: Episodic Memory (Session Logs)                                                     │
  │ • Hash of uploaded image + 1-sentence visual summary stored in SQLite session history       │
  │ • Example: "User shared architecture diagram of microservices auth flow on Nov 6"           │
  └──────────────────────────────┬──────────────────────────────────────────────────────────────┘
                                 │
                                 ▼ (Entity distillation)
  ┌─────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Layer 3: Semantic Memory (Knowledge Graph)                                                  │
  │ • Nodes extracted from diagram added to Project Knowledge Graph                             │
  │ • Technologies, databases, and dependencies stored permanently across all sessions          │
  └─────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Detailed Implementation Roadmap

### Phase 1: Client-Side Image Ingestion & HUD UI
* **Files:**
  * `papullab/src/lib/imageCompressor.ts` (New client compression utility)
  * `papullab/src/components/JarvisAI.tsx` (Paste listener, drag-and-drop zone, file picker, thumbnail chip)
  * `papullab/src/lib/ai.ts` (Multimodal payload typing)
* **Deliverables:**
  * User can press `Ctrl + V` anywhere in the chat textarea to attach a screenshot.
  * Image displays as a glowing HUD thumbnail card with a `✕` remove button.
  * Large 4K images are compressed in-browser to $< 500\text{ KB}$ before transmission.

### Phase 2: Backend API & LangGraph Multimodal Engine
* **Files:**
  * `jarvis-backend/app/main.py` (Update `ChatRequest`, `MessageDTO`)
  * `jarvis-backend/app/graph/jarvis.py` (Convert incoming images into LangChain `image_url` blocks)
* **Deliverables:**
  * Seamless SSE streaming when images are present.
  * Zero provider friction: works across Gemini, OpenAI, and OpenRouter multimodal endpoints.

### Phase 3: Specialized Vision Directives & Mind Canvas Bridge
* **Files:**
  * `jarvis-backend/app/prompts/templates/vision_directives.py` (Directives for Mermaid, error triage, UI generation)
  * `papullab/src/components/JarvisAI.tsx` (Add "Send to Mind Canvas" action button on generated Mermaid blocks)
* **Deliverables:**
  * Diagram uploads automatically output clean Mermaid diagrams.
  * One-click transfer of generated diagrams into Papul Lab's `Mind Canvas`.

### Phase 4: Verification & Test Bench
* **Tests:**
  1. *Screenshot Test:* Paste a terminal crash traceback $\to$ Verify automated error autopsy and code fix.
  2. *Architecture Diagram Test:* Upload a complex system drawing $\to$ Verify valid Mermaid code and visual rendering.
  3. *UI Sketch Test:* Upload a napkin wireframe $\to$ Verify styled React + Tailwind code generation.
  4. *Large File Test:* Attach an uncompressed 8MB photo $\to$ Verify client-side compression prevents timeouts.

---

> [!TIP]
> **Readiness:** This plan is completely modular, maintains full backwards compatibility with existing text chats, and is fully primed for future memory integration.

