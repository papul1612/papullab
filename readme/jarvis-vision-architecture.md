# JARVIS Vision & Multimodal Intelligence Architecture — Complete FDE Blueprint

> [!NOTE]
> **Status: Implemented & Verified (Phases 1–4 Complete).**
> All core client ingestion, backend multimodal streaming, native interactive topology modal viewing, and multi-turn test bench suites have been implemented and verified with zero build or test regressions.
>
> **Memory Compatibility:** This vision architecture is designed to integrate with the upcoming **3-Layer Memory System** (`jarvis-memory-architecture.md`), allowing visual insights, whiteboard diagrams, and architectural entities to be indexed into permanent memory.

---

## 1. The Core Motivation: Aligning Vision with Papul Lab

**Papul Lab is not a toy chatbot—it is an Innovation Operating System and FDE (Forward Deployed Engineer) Workbench.**

In real-world engineering workflows, IDEs and vibe coding editors (Cursor, Windsurf, Copilot) already handle mechanical code editing and CSS generation. JARVIS does not need to duplicate those editor tasks. 

Instead, JARVIS's true purpose in Papul Lab is **Systems-Level Thinking, Deep Technical Reasoning, and Strategic Architecture**:

```text
┌──────────────────────────────────────────────────────────────────────────────────────────────────┐
│                                PAPUL LAB VISION AI PHILOSOPHY                                    │
└──────────────────────────────────────────────────────────────────────────────────────────────────┘

   WHAT WE ELIMINATE (Non-Goals)                   WHAT JARVIS ACTUALLY POWERS (Core Mission)
   ─────────────────────────────                   ──────────────────────────────────────────
   ✗ No generic UI-to-CSS generation               ✓ Deep Visual Technical Reasoning & Q&A
     (Vibe coding editors already do this)           (Interrogate charts, schemas, math, topologies)

   ✗ No simple error traceback parsers             ✓ Architecture & System Design → Live Mind Canvas
     (GitHub MCP / IDE linters handle this)          (Convert diagrams into editable Mind Canvas boards)

   ✗ No rigid, artificial "feature gimmicks"       ✓ Multi-Turn Conversational Understanding
     (Don't force unneeded categories)               (Paste once, keep discussing over 10 conversation turns)
```

<details>
<summary><b>Click to view Mermaid code</b></summary>

```mermaid
flowchart TD
    subgraph Inputs["Any Technical Visual Context"]
        A1["Cloud & Microservice Architecture"]
        A2["Benchmark Graphs & Latency Curves"]
        A3["Database ERDs & Schemas"]
        A4["Research Paper Figures & Formulas"]
    end

    subgraph JarvisCore["JARVIS Multimodal Intelligence Core"]
        J1["Visual Grounding: Understands spatial layout, connections, metrics"]
        J2["First-Principles Technical Reasoning: Probes assumptions & bottlenecks"]
    end

    subgraph Outcomes["High-Signal FDE Outcomes"]
        O1["Live Mind Canvas Flowcharts (Editable visual boards)"]
        O2["Deep Multi-Turn Technical Dialogue (Answers any follow-up question)"]
        O3["Cross-Reference with Active Lab Projects & OKRs"]
    end

    Inputs --> JarvisCore
    JarvisCore --> Outcomes

    style Inputs fill:#1e293b,stroke:#64748b,color:#fff
    style JarvisCore fill:#0c4a6e,stroke:#0ea5e9,color:#fff
    style Outcomes fill:#14532d,stroke:#22c55e,color:#fff
```

</details>

---

## 2. The Two Core Capabilities

### Capability A: Conversational Visual Reasoning (Deep Technical Q&A)
Whenever you paste or drop **any** image into JARVIS:
1. **Immediate Visual Grounding:** JARVIS tokenizes the image and holds it in the conversation turn context.
2. **Ready for Any Technical Interrogation:** You can ask whatever you need:
   * *"Look at this latency curve... why does throughput drop when concurrency hits 500?"*
   * *"Analyze this database schema against our active project goals in Papul Lab."*
   * *"What are the single points of failure in this pipeline?"*
   * *"Explain the mathematical intuition behind equation (4) in this screenshot."*
3. **Multi-Turn Persistence:** The image remains in conversation memory. You don't have to re-upload it to ask follow-up questions in turn 2, 3, or 4.

### Capability B: Architecture & System Design $\to$ High-Fidelity Interactive Viewer
When you share an architecture drawing, whiteboard sketch, or workflow diagram:
1. **Decompose the Topology:** JARVIS extracts components, protocols, sync/async boundaries, and databases.
2. **Synthesize Valid Mermaid Syntax:** Generates a structured `flowchart TD` or `sequenceDiagram` using Papul Lab's strict Mermaid formatting principles.
3. **Native Interactive Topology Modal:** Click **`EXPAND FULL VIEW`** to open the diagram in a full-screen, high-resolution modal with drag-to-pan, mouse wheel zooming, SVG/PNG export, and raw code copying.
   > [!NOTE]
   > *Design Decision:* Flowcharts and sequence diagrams are compiled DAGs with strict mathematical constraints (orthogonal routing, decision diamonds, lifelines). Preserving them in their native compiled SVG viewer maintains 100% visual fidelity, avoiding the spaghetti layout breakdown that occurs when decomposing compiled graphs into loose freeform cards.

---

## 3. Core Mechanics: How Vision AI Works

To implement this reliably, we separate **transport (Base64)**, **sensory encoding (Vision Transformer)**, and **reasoning (Multimodal LLM)**.

```text
===================================================================================================
                             THE MULTIMODAL INGESTION PIPELINE
===================================================================================================

 [1. USER CLIPBOARD / PICKER]
   User presses Ctrl+V or attaches image in JARVIS chat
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
   Slices image into 16x16 pixel patches ──► Generates 256–1024 high-dimensional Visual Tokens
               │
               ▼
 [6. CROSS-ATTENTION REASONING ENGINE]
   Attention layers mathematically link user words to specific pixel coordinates
   (e.g., user asks "where is the bottleneck?" ◄──► attention focuses on the queue/redis node in diagram)
               │
               ▼
 [7. HIGH-SIGNAL TECHNICAL RESPONSE]
   In-depth technical analysis + Optional Live Mermaid block for Mind Canvas
```

<details>
<summary><b>Click to view Mermaid code</b></summary>

```mermaid
sequenceDiagram
    autonumber
    actor User as User (Engineer)
    participant UI as Papul Lab UI (JarvisAI.tsx)
    participant API as FastAPI Backend (/api/chat)
    participant Graph as LangGraph Engine
    participant Vision as Multimodal LLM (Gemini/GPT-4o)

    User->>UI: Pastes image (Ctrl+V) or drops file
    UI->>UI: Canvas resize (max 1920px) + Base64 encode
    UI->>UI: Displays HUD thumbnail preview chip
    User->>UI: Types question: "What are the bottlenecks here?"
    UI->>API: POST /api/chat/stream (message, history, images[])
    API->>Graph: Builds HumanMessage with text + image_url blocks
    Graph->>Vision: Multimodal tensor payload (text tokens + visual tokens)
    Vision->>Vision: ViT patch projection & Cross-Attention analysis
    Vision-->>Graph: Streamed tokens (technical reasoning + optional Mermaid)
    Graph-->>API: SSE Stream (data: {"token": "..."})
    API-->>UI: Real-time HUD response rendering
    Note over UI: Native high-res interactive viewer with pan, zoom, and export ("EXPAND FULL VIEW")
```

</details>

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
  │                                         and "Send to Mind Canvas" button
  ├── src/lib/
  │   ├── ai.ts                         ◄── Extended ChatMessage interface (images?: string[]),
  │   │                                     multimodal payload bundling for /api/chat/stream
  │   └── imageCompressor.ts            ◄── Client-side canvas utility (resizing, JPEG quality)
  │
  jarvis-backend/ (Python FastAPI + LangGraph)
  ├── app/
  │   ├── main.py                       ◄── Updated ChatRequest, MessageDTO with images: List[str]
  │   ├── graph/
  │   │   ├── state.py                  ◄── JarvisState supporting multimodal HumanMessage
  │   │   └── jarvis.py                 ◄── Multimodal content block builder ([text, image_url])
  │   └── prompts/
  │       └── registry.py               ◄── Vision grounding prompt aligned with Papul Lab CORE_PROMPT
```

<details>
<summary><b>Click to view Mermaid code</b></summary>

```mermaid
graph TD
    subgraph Frontend["papullab (React 18 + Vite)"]
        UI1["JarvisAI.tsx: onPaste & FilePicker"]
        UI2["imageCompressor.ts: Canvas Resizer"]
        UI3["ai.ts: sendChatMessageStreamToBackend()"]
        UI4["Mind Canvas Bridge: Send Diagram to /canvas"]
        UI1 --> UI2
        UI2 --> UI3
        UI3 -.-> UI4
    end

    subgraph BackendAPI["jarvis-backend (FastAPI)"]
        API1["POST /api/chat/stream"]
        API2["ChatRequest DTO (message, history, images)"]
        API1 --> API2
    end

    subgraph LangGraph["LangGraph State Machine"]
        LG1["build_multimodal_messages()"]
        LG2["assistant_node with Papul Lab CORE_PROMPT"]
        LG3["Tavily ToolNode (grounded web search if needed)"]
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

When we implement the **3-Layer Memory System** (`jarvis-memory-architecture.md`), vision intelligence will directly feed all three tiers:

```text
┌─────────────────────────────────────────────────────────────────────────────────────────────────┐
│                      HOW VISION ENRICHES THE THREE-LAYER MEMORY MODEL                           │
└─────────────────────────────────────────────────────────────────────────────────────────────────┘

  [Uploaded Whiteboard / Architecture Diagram]
                        │
                        ▼
  ┌─────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Layer 1: Working Memory (In-Flight Context)                                                 │
  │ • Image tokens active in current LangGraph state across multi-turn conversation             │
  │ • Immediate Mermaid rendering & technical Q&A                                               │
  └──────────────────────────────┬──────────────────────────────────────────────────────────────┘
                                 │
                                 ▼ (Post-interaction extraction)
  ┌─────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Layer 2: Episodic Memory (Session Logs)                                                     │
  │ • Hash of uploaded image + 1-sentence visual summary stored in SQLite session history       │
  │ • Example: "User discussed microservice auth topology on Nov 6"                             │
  └──────────────────────────────┬──────────────────────────────────────────────────────────────┘
                                 │
                                 ▼ (Entity distillation)
  ┌─────────────────────────────────────────────────────────────────────────────────────────────┐
  │ Layer 3: Semantic Memory (Knowledge Graph)                                                  │
  │ • Extracted architecture components added to Project Knowledge Graph                        │
  │ • Tech stack decisions and architectural constraints stored permanently across all sessions  │
  └─────────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 6. Detailed Implementation Roadmap & Completion Status

### [x] Phase 1: Client-Side Image Ingestion & HUD UI (Completed)
* **Deliverables:**
  * `papullab/src/lib/imageCompressor.ts` (Client canvas compression: max 1920px, $< 500\text{ KB}$, formatBytes utility)
  * `papullab/src/components/JarvisAI.tsx` (Paste listener `onPaste`, drag-and-drop ingestion, file picker button, glowing HUD thumbnail preview tray with `✕` remove button)
  * `papullab/src/lib/ai.ts` (Multimodal payload typing and streaming transport)
* **User Experience:**
  * Press `Ctrl + V`, drag-and-drop, or click the paperclip attachment icon to dock an image cleanly in the input tray.
  * Image thumbnail renders above the text box with a glassmorphic border, resolution/size indicators, and zero intrusive toaster notifications.

### [x] Phase 2: Backend Streaming API & LangGraph Multimodal Engine (Completed)
* **Deliverables:**
  * `jarvis-backend/app/main.py` (`ChatRequest`, `MessageDTO` with optional `images: List[str]`, raw base64 normalization to data URIs)
  * `jarvis-backend/app/graph/jarvis.py` (Constructs LangChain `HumanMessage` with text + `image_url` content blocks)
* **User Experience:**
  * Works seamlessly across all active providers (Gemini, OpenAI, OpenRouter).
  * Real-time Server-Sent Events (SSE) token streaming with zero latency penalty for multimodal blocks.

### [x] Phase 3: High-Fidelity Interactive Topology Viewer (Completed)
* **Deliverables:**
  * `papullab/src/components/JarvisAI.tsx` (`MermaidFullscreenModal`, pan/zoom canvas, raw SVG/PNG export utilities)
* **User Experience:**
  * When JARVIS generates an architecture diagram or flowchart, click **"EXPAND FULL VIEW"** to inspect the diagram at full mathematical fidelity.
  * Drag-to-pan across large architectures, mouse-wheel zoom from 25% to 300%, and export directly to SVG or PNG.

### [x] Phase 4: Multi-Turn Verification & Technical Test Bench (Completed)
* **Deliverables & Test Results:**
  * `jarvis-backend/verify_phase4.py` (Standalone verification script: 7/7 suites passed)
  * `jarvis-backend/tests/test_vision_phase4.py` (Automated unit test suite: 8/8 tests passed)
  * **Dynamic JEV Intent Routing:** Attaching visual input no longer blindly forces `architecture`; JEV dynamically routes to `debugging`, `engineering`, `architecture`, `agent_design`, `product_strategy`, `research`, or `fde_advisor` based on query intent and visual context.
  * **Multi-Turn Context Persistence:** LangGraph state preserves image tokens across follow-up conversation turns.
  * **Production Build:** Vite bundle built in 22.4s with 0 errors.

---

## 7. Next Horizon: 3-Layer Memory Architecture Integration

With Vision and Multimodal Reasoning fully operational, visual artifacts and system topologies are ready to be integrated into permanent memory:
1. **Working Memory (Layer 1):** In-flight visual tokens in LangGraph conversation state (active).
2. **Episodic Memory (Layer 2):** SQLite session history indexing image hashes + 1-sentence visual summaries (`jarvis-memory-architecture.md`).
3. **Semantic Memory (Layer 3):** Knowledge Graph distillation of extracted architecture components and project tech stacks across sessions.
