# JARVIS Memory Architecture — Complete FDE Blueprint

> [!IMPORTANT]
> **This is the architecture plan only.** No code changes have been made. Read this fully, understand each layer, then we implement together.

---

## 1. The Problem: Why Jarvis Needs Memory

Your Jarvis today is **stateless per-request**. Here's what that means:

<img src="./assets/diagram1_current_state.svg" alt="Current State Flow" width="100%" />

```text
┌─────────────────┐       ┌────────────────────────┐       ┌───────────────────────┐       ┌──────────────────────┐       ┌─────────────────────────┐
│   USER PROMPT   │       │    REACT FRONTEND      │       │    LANGGRAPH AGENT    │       │     LLM REASONER     │       │   BROWSER LOCALSTORAGE  │
│                 │ ────> │                        │ ────> │                       │ ────> │                      │ ────> │                         │
│ User types      │       │ Appends message +      │       │ Builds runtime state  │       │ Generates tokens     │       │ ⚠ Single-browser only   │
│ question in UI  │       │ full raw history[]     │       │ Routes system prompt  │       │ Returns text stream  │       │ ⚠ Wiped on cache clear  │
└─────────────────┘       └────────────────────────┘       └───────────────────────┘       └──────────────────────┘       └─────────────────────────┘
                                                                                                                      ▲
                                                                                                                      │ ZERO PERSISTENCE
                                                                                                                      └─────────────────────────┘
```

<details>
<summary><b>Click to view Mermaid code</b></summary>

```mermaid
flowchart LR
    A["User sends message"] --> B["Frontend sends message + history[]"]
    B --> C["Backend builds LangGraph state"]
    C --> D["LLM generates response"]
    D --> E["Response returns to browser"]
    E --> F["Chat stored in localStorage"]
    
    style F fill:#991b1b,stroke:#ef4444,color:#fff
```

</details>

**What's broken today:**

| Problem | Where | Impact |
|---|---|---|
| Chat history lives in `localStorage` | Browser only | Clear cache = lose everything |
| No cross-session memory | Each new chat starts from zero | Jarvis forgets who you are |
| Lab context is dumped as raw text | `formatLabContext()` → flat string | No semantic understanding |
| No conversation summarization | Full history sent every time | Token explosion on long chats |
| No persistent user profile | Hardcoded `user_name: 'Priyaranjan'` | Can't learn preferences |
| Backend is fully stateless | LangGraph runs, forgets | No learning loop |

> [!NOTE]
> **FDE Interview Angle**: Memory architecture is what separates a *chatbot* from an *agent*. Palantir's FDE role requires you to build systems that accumulate institutional knowledge — exactly what memory does for an AI agent.

---

## 2. The Three-Layer Memory Model

This is the architecture that top AI agent systems (Mem0, OpenAI Assistants, LangGraph Persistence) converge on. We'll implement a version purpose-built for Jarvis.

<img src="./assets/diagram2_three_layers.svg" alt="The Three-Layer Memory Model" width="100%" />

```text
========================================================================================================================
                                             THE THREE-LAYER MEMORY MODEL
========================================================================================================================

  ┌──────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
  │  LAYER 1: WORKING MEMORY (HOT / IN-FLIGHT)                                      Scope: Single Request (Ephemeral)│
  ├────────────────────────┬────────────────────────┬────────────────────────────────┬───────────────────────────────┤
  │ Live Conversation      │ Active Lab Context     │ In-Flight Tool State           │ Active Routing Flags          │
  │ • Messages in state    │ • Dexie DB snapshot    │ • Tavily web search cache      │ • Prompt templates selected   │
  │ • add_messages reducer │ • Projects, OKRs, mind │ • Grounded retrieved chunks    │ • JEV classification decision │
  └────────────────────────┴────────────────────────┴────────────────────────────────┴───────────────────────────────┘
                                   │                                                  ▲
                                   │ (Async: Extract & Summarize)                     │ (Sync: Inject Recalled Context)
                                   ▼                                                  │
  ┌──────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
  │  LAYER 2: EPISODIC MEMORY (WARM / SESSIONS)                                     Scope: Per-Session (SQLite DB)   │
  ├────────────────────────┬────────────────────────┬────────────────────────────────┬───────────────────────────────┤
  │ Session Summaries      │ Topic Tags & Clusters  │ Decision Audit Log             │ Interaction Metadata          │
  │ • 2-3 sentence overview│ • Categorized tags     │ • Action taken + rationale     │ • Tokens used, models invoked │
  │ • Key outcomes reached │ • Fast index filters   │ • User feedback & corrections  │ • Templates & tools history   │
  └────────────────────────┴────────────────────────┴────────────────────────────────┴───────────────────────────────┘
                                   │                                                  ▲
                                   │ (Distill & Deduplicate)                          │ (Cross-Session Retrieval)
                                   ▼                                                  │
  ┌──────────────────────────────────────────────────────────────────────────────────────────────────────────────────┐
  │  LAYER 3: SEMANTIC MEMORY (COLD / PERMANENT)                                    Scope: Durable Facts (SQLite/PG) │
  ├────────────────────────┬────────────────────────┬────────────────────────────────┬───────────────────────────────┤
  │ User Profile & Goals   │ Extracted Memory Facts │ Project Knowledge Graph        │ Governance & Privacy          │
  │ • Target role (FDE)    │ • Verified atomic facts│ • Architecture decisions       │ • Right to forget (delete)    │
  │ • Tech stack choices   │ • Confidence & decay   │ • Open questions & blockers    │ • Provenance audit trail      │
  └────────────────────────┴────────────────────────┴────────────────────────────────┴───────────────────────────────┘
                                   │                                                  ▲
                                   └──────────────── RECALL PIPELINE ─────────────────┘
```

<details>
<summary><b>Click to view Mermaid code</b></summary>

```mermaid
flowchart TD
    subgraph L1["Layer 1: Working Memory (Hot)"]
        WM1["Current conversation messages"]
        WM2["Active lab context snapshot"]
        WM3["In-flight tool results"]
        WM4["Routing decisions"]
    end
    
    subgraph L2["Layer 2: Episodic Memory (Warm)"]
        EM1["Conversation summaries"]
        EM2["Session metadata & topics"]
        EM3["Decision log with reasoning"]
        EM4["Interaction patterns"]
    end
    
    subgraph L3["Layer 3: Semantic Memory (Cold)"]
        SM1["User profile & preferences"]
        SM2["Project knowledge graph"]
        SM3["Extracted facts & entities"]
        SM4["Cross-session insights"]
    end
    
    L1 -->|"Summarize & Extract"| L2
    L2 -->|"Distill & Index"| L3
    L3 -->|"Retrieve & Inject"| L1
    
    style L1 fill:#0c4a6e,stroke:#0ea5e9,color:#fff
    style L2 fill:#713f12,stroke:#f59e0b,color:#fff
    style L3 fill:#14532d,stroke:#22c55e,color:#fff
```

</details>

### How Each Layer Works

**Layer 1 — Working Memory** (what Jarvis sees *right now*)
- This is your current `JarvisState` in LangGraph + the `history[]` sent from the frontend
- Scope: Single request/response cycle
- Lifecycle: Created per request, discarded after response

**Layer 2 — Episodic Memory** (what happened in *past sessions*)
- Summaries of past conversations: "On Nov 3, the user debugged a CORS issue with Render deployment"
- The *decisions* Jarvis made and why: "Routed to `debugging` template because user mentioned 'traceback'"
- Scope: Per-session, persisted to database
- Lifecycle: Created when session ends, pruned after N days

**Layer 3 — Semantic Memory** (what Jarvis *knows* about you)
- Durable facts: "User is applying for FDE at Palantir. Primary stack: React + Python + LangGraph"
- Preferences: "Prefers Mermaid diagrams. Likes concise answers. Uses OpenRouter"
- Project knowledge: "Papul Lab has 3 active projects. Jarvis backend deployed on Render"
- Scope: Cross-session, permanent until explicitly forgotten
- Lifecycle: Extracted from episodic memories, versioned, grows over time

---

## 3. Concrete Data Models

### 3.1 Backend Database Schema (SQLite → PostgreSQL on Render)

We use SQLite locally for zero-config development, with an identical schema that maps to PostgreSQL on Render for production. This is a core FDE pattern: **develop with the simplest tool, deploy with the production tool**.

```python
# jarvis-backend/app/memory/models.py

from datetime import datetime
from typing import Optional, List
from pydantic import BaseModel, Field

# ── Layer 2: Episodic Memory ────────────────────────────────────

class ConversationSummary(BaseModel):
    """Compressed summary of a completed conversation session."""
    id: str
    session_id: str                    # Links to frontend ChatSession.id
    title: str                         # Auto-generated or user-set
    summary: str                       # LLM-generated 2-3 sentence summary
    topics: List[str]                  # Extracted topic tags
    key_decisions: List[str]           # What was decided/resolved
    templates_used: List[str]          # Which prompt templates were activated
    message_count: int
    created_at: datetime
    updated_at: datetime

class DecisionLogEntry(BaseModel):
    """Records a significant decision Jarvis made, with reasoning."""
    id: str
    session_id: str
    action: str                        # "routed_to_debugging", "used_web_search", etc.
    reasoning: str                     # Why this decision was made
    context_snapshot: Optional[str]    # Relevant state at decision time
    outcome: Optional[str]            # Was it helpful? (user feedback)
    created_at: datetime

# ── Layer 3: Semantic Memory ────────────────────────────────────

class UserProfile(BaseModel):
    """Persistent user identity and preferences."""
    id: str
    name: str
    role: str                          # "FDE Candidate", "Founder", etc.
    goals: List[str]                   # Current objectives
    tech_stack: List[str]              # Known technologies
    preferences: dict                  # {"response_style": "concise", "diagrams": True, ...}
    created_at: datetime
    updated_at: datetime

class MemoryFact(BaseModel):
    """A single durable fact extracted from conversations."""
    id: str
    content: str                       # "User's Jarvis backend is deployed on Render"
    category: str                      # "project", "preference", "decision", "goal"
    source_session_id: str             # Which conversation this came from
    confidence: float                  # 0.0–1.0
    is_active: bool = True             # Can be deprecated/forgotten
    created_at: datetime
    last_accessed: datetime            # For relevance decay
    access_count: int = 0              # How often this fact is retrieved

class ProjectKnowledge(BaseModel):
    """Accumulated knowledge about a specific project."""
    id: str
    project_name: str                  # "Papul Lab Jarvis"
    facts: List[str]                   # Accumulated facts about this project
    tech_decisions: List[str]          # Architecture choices made
    open_questions: List[str]          # Unresolved issues
    status: str                        # "active", "completed", "paused"
    updated_at: datetime
```

### 3.2 Database Tables (SQL)

```sql
-- jarvis-backend/app/memory/schema.sql

-- Layer 2: Episodic
CREATE TABLE conversation_summaries (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL UNIQUE,
    title TEXT NOT NULL,
    summary TEXT NOT NULL,
    topics TEXT NOT NULL DEFAULT '[]',          -- JSON array
    key_decisions TEXT NOT NULL DEFAULT '[]',   -- JSON array
    templates_used TEXT NOT NULL DEFAULT '[]',  -- JSON array
    message_count INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE decision_log (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    action TEXT NOT NULL,
    reasoning TEXT,
    context_snapshot TEXT,
    outcome TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Layer 3: Semantic
CREATE TABLE user_profiles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT DEFAULT '',
    goals TEXT NOT NULL DEFAULT '[]',           -- JSON array
    tech_stack TEXT NOT NULL DEFAULT '[]',      -- JSON array
    preferences TEXT NOT NULL DEFAULT '{}',     -- JSON object
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE memory_facts (
    id TEXT PRIMARY KEY,
    content TEXT NOT NULL,
    category TEXT NOT NULL,                     -- 'project', 'preference', 'decision', 'goal'
    source_session_id TEXT,
    confidence REAL DEFAULT 0.8,
    is_active BOOLEAN DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_accessed TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    access_count INTEGER DEFAULT 0
);

CREATE TABLE project_knowledge (
    id TEXT PRIMARY KEY,
    project_name TEXT NOT NULL UNIQUE,
    facts TEXT NOT NULL DEFAULT '[]',
    tech_decisions TEXT NOT NULL DEFAULT '[]',
    open_questions TEXT NOT NULL DEFAULT '[]',
    status TEXT DEFAULT 'active',
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indices for fast retrieval
CREATE INDEX idx_facts_category ON memory_facts(category);
CREATE INDEX idx_facts_active ON memory_facts(is_active);
CREATE INDEX idx_summaries_session ON conversation_summaries(session_id);
CREATE INDEX idx_decision_log_session ON decision_log(session_id);
```

---

## 4. The Memory Pipeline: How Data Flows

This is the most interview-critical section. It shows how memory integrates with your existing LangGraph architecture.

<img src="./assets/diagram3_memory_pipeline.svg" alt="End-to-End Memory Pipeline" width="100%" />

```text
┌──────────────────┐           ┌────────────────────┐           ┌────────────────────┐           ┌──────────────────────┐           ┌─────────────────────┐
│  REACT FRONTEND  │           │   FASTAPI ROUTER   │           │  LANGGRAPH AGENT   │           │   ASYNC EXTRACTION   │           │    DATABASE (SQL)   │
├──────────────────┤           ├────────────────────┤           ├────────────────────┤           ├──────────────────────┤           ├─────────────────────┤
│ User Message     │ ────────> │ 1. RECALL:         │           │                    │           │                      │           │                     │
│ + session_id     │           │    Searches DB for │ ────────────────────────────────────────────────────────────────────────────> │ conversation_      │
│                  │           │    relevant facts  │ <──────────────────────────────────────────────────────────────────────────── │ summaries           │
│                  │           │                    │           │                    │           │                      │           │                     │
│                  │           │ 2. JEV Route:      │           │                    │           │                      │           │ memory_facts        │
│                  │           │    Chooses domain  │           │                    │           │                      │           │ (confidence, decay) │
│                  │           │                    │           │                    │           │                      │           │                     │
│                  │           │ 3. Prompt Compose: │           │                    │           │                      │           │ user_profiles       │
│                  │           │    Stitches system │ ────────> │ memory_recall_node │           │                      │           │                     │
│                  │           │    + memory block  │           │         │          │           │                      │           │ project_knowledge   │
│                  │           │                    │           │         ▼          │           │                      │           │                     │
│                  │           │                    │           │ assistant_node     │           │                      │           │                     │
│                  │           │                    │           │ (Tools / Reasoning)│           │                      │           │                     │
│                  │           │                    │           │         │          │           │                      │           │                     │
│ Token Stream     │ <───────────────────────────────────────── │ (Streams response) │           │                      │           │                     │
│ (SSE Realtime)   │           │                    │           │         ▼          │           │                      │           │                     │
│                  │           │                    │           │ memory_extract_node│ ────────> │ Fact Extractor       │ ────────> │ INSERT INTO DB      │
│                  │           │                    │           │ (Non-blocking)     │           │ (Fast/cheap model)   │           │ (Facts, Decisions)  │
│                  │           │                    │           │                    │           │ Summarizer & Dedupe  │           │                     │
└──────────────────┘           └────────────────────┘           └────────────────────┘           └──────────────────────┘           └─────────────────────┘
```

<details>
<summary><b>Click to view Mermaid code</b></summary>

```mermaid
flowchart TD
    subgraph Frontend["React Frontend"]
        UI["User types message"]
        CS["chatStorage (localStorage)"]
        IDB["IndexedDB (lab data)"]
    end
    
    subgraph API["FastAPI /api/chat"]
        RCV["Receive request"]
        RECALL["RECALL: Query relevant memories"]
        ROUTE["Route via JEV/mode"]
        COMPOSE["Compose system prompt + memory context"]
    end
    
    subgraph Graph["LangGraph Agent"]
        AST["assistant_node"]
        TOOLS["ToolNode (search, etc.)"]
        RESP["Generate response"]
    end
    
    subgraph MemPipeline["Memory Pipeline (async, post-response)"]
        EXTRACT["EXTRACT: Pull facts from conversation"]
        SUMMARIZE["SUMMARIZE: Compress session"]
        STORE["STORE: Write to SQLite/Postgres"]
        CONSOLIDATE["CONSOLIDATE: Merge & deduplicate"]
    end
    
    subgraph MemDB["Memory Database"]
        DB_EP["Episodic: Summaries"]
        DB_SM["Semantic: Facts & Profile"]
        DB_PK["Semantic: Project Knowledge"]
    end
    
    UI --> RCV
    CS -->|"history[]"| RCV
    IDB -->|"lab_context"| RCV
    
    RCV --> RECALL
    RECALL --> DB_EP
    RECALL --> DB_SM
    RECALL --> ROUTE
    ROUTE --> COMPOSE
    COMPOSE --> AST
    AST <-->|"ReAct loop"| TOOLS
    AST --> RESP
    
    RESP -->|"Stream response to user"| UI
    RESP -->|"Async background task"| EXTRACT
    EXTRACT --> SUMMARIZE
    SUMMARIZE --> STORE
    STORE --> DB_EP
    STORE --> DB_SM
    STORE --> DB_PK
    STORE --> CONSOLIDATE
    
    style Frontend fill:#1e1b4b,stroke:#6366f1,color:#fff
    style Graph fill:#0c4a6e,stroke:#0ea5e9,color:#fff
    style MemPipeline fill:#713f12,stroke:#f59e0b,color:#fff
    style MemDB fill:#14532d,stroke:#22c55e,color:#fff
```

</details>

### The Four Memory Operations (RECALL → EXTRACT → STORE → CONSOLIDATE)

#### 4.1 RECALL (pre-response, synchronous)

Happens *before* the LLM generates a response. Retrieves relevant context.

```python
# jarvis-backend/app/memory/recall.py

async def recall_relevant_memories(
    message: str,
    session_id: str,
    limit: int = 5,
) -> str:
    """
    Retrieves memories relevant to the current query.
    
    Strategy (no vector DB needed — keyword + recency):
    1. Recent conversation summaries (last 5 sessions)
    2. Active memory facts matching keywords
    3. User profile
    4. Project knowledge for mentioned projects
    
    Returns formatted context string for injection into system prompt.
    """
    parts = []
    
    # 1. User profile (always included)
    profile = await get_user_profile()
    if profile:
        parts.append(f"User: {profile.name} | Role: {profile.role}")
        if profile.goals:
            parts.append(f"Current Goals: {', '.join(profile.goals)}")
    
    # 2. Recent session summaries
    summaries = await get_recent_summaries(limit=3)
    if summaries:
        summary_text = "\n".join(
            f"- [{s.created_at.strftime('%b %d')}] {s.title}: {s.summary}"
            for s in summaries
        )
        parts.append(f"Recent Conversations:\n{summary_text}")
    
    # 3. Relevant facts (keyword match on message)
    facts = await search_facts(message, limit=limit)
    if facts:
        facts_text = "\n".join(f"- {f.content}" for f in facts)
        parts.append(f"Remembered Facts:\n{facts_text}")
    
    if not parts:
        return ""
    
    return "━━━ JARVIS MEMORY ━━━\n" + "\n\n".join(parts)
```

#### 4.2 EXTRACT (post-response, asynchronous)

Happens *after* the response is sent back. Pulls facts from the conversation.

```python
# jarvis-backend/app/memory/extract.py

EXTRACTION_PROMPT = """Analyze this conversation and extract durable facts.

Rules:
- Extract ONLY facts that would be useful in FUTURE conversations
- Categorize each as: project, preference, decision, goal, or technical
- Skip ephemeral information (debugging a specific error, asking a one-off question)
- Keep each fact as a single clear sentence

Conversation:
{conversation}

Return JSON array of objects:
[{"content": "...", "category": "..."}]
Return empty array [] if no durable facts found."""

async def extract_facts_from_conversation(
    messages: list[dict],
    session_id: str,
) -> list[MemoryFact]:
    """
    Uses a small/fast model (e.g., gemini-2.0-flash-lite) to extract
    durable facts from a conversation. Runs asynchronously after response.
    """
    # Use cheap model for extraction — not the main chat model
    extraction_llm = get_llm(provider="gemini", model="gemini-2.0-flash-lite")
    
    conversation_text = format_messages_for_extraction(messages)
    result = await extraction_llm.ainvoke(
        EXTRACTION_PROMPT.format(conversation=conversation_text)
    )
    
    facts = parse_extracted_facts(result.content, session_id)
    return facts
```

#### 4.3 STORE (write to database)

```python
# jarvis-backend/app/memory/store.py

async def store_conversation_summary(
    session_id: str,
    title: str,
    messages: list[dict],
    templates_used: list[str],
) -> ConversationSummary:
    """
    Generates and stores a summary of a completed conversation.
    """
    summary_text = await generate_summary(messages)
    topics = await extract_topics(messages)
    
    summary = ConversationSummary(
        id=generate_id("sum-"),
        session_id=session_id,
        title=title,
        summary=summary_text,
        topics=topics,
        key_decisions=await extract_decisions(messages),
        templates_used=templates_used,
        message_count=len(messages),
    )
    
    await db.insert_summary(summary)
    return summary

async def store_facts(facts: list[MemoryFact]) -> int:
    """
    Stores extracted facts, deduplicating against existing facts.
    """
    stored = 0
    for fact in facts:
        if not await is_duplicate_fact(fact.content):
            await db.insert_fact(fact)
            stored += 1
    return stored
```

#### 4.4 CONSOLIDATE (periodic maintenance)

```python
# jarvis-backend/app/memory/consolidate.py

async def consolidate_memories():
    """
    Periodic maintenance job (runs daily or on-demand):
    1. Merge duplicate/similar facts
    2. Decay stale facts (reduce confidence over time)
    3. Archive old summaries
    4. Update project knowledge from recent facts
    """
    # Decay facts not accessed in 30+ days
    await decay_stale_facts(days_threshold=30, decay_factor=0.9)
    
    # Merge near-duplicate facts
    await merge_similar_facts(similarity_threshold=0.85)
    
    # Archive summaries older than 90 days
    await archive_old_summaries(days_threshold=90)
    
    # Rebuild project knowledge from recent facts
    await rebuild_project_knowledge()
```

---

## 5. Integration with Existing LangGraph

This is how memory plugs into your existing `jarvis.py` graph — with **minimal changes** to the working system:

### 5.1 Updated State Schema

```python
# jarvis-backend/app/graph/state.py (MODIFIED)

class JarvisState(TypedDict, total=False):
    # ── Existing fields (unchanged) ──
    messages: Annotated[Sequence[BaseMessage], add_messages]
    user_name: str
    lab_context: Optional[str]
    mode: Optional[str]
    templates: Optional[List[str]]
    active_templates: Optional[List[str]]
    routing_source: Optional[str]
    jev_invoked: Optional[bool]
    provider: Optional[str]
    model: Optional[str]
    
    # ── NEW: Memory fields ──
    session_id: Optional[str]          # Frontend session ID for memory linking
    memory_context: Optional[str]      # Retrieved memories (injected into prompt)
    should_extract: Optional[bool]     # Whether to run extraction after response
```

### 5.2 Updated Graph Topology

<img src="./assets/diagram4_graph_topology.svg" alt="LangGraph State Machine Topology" width="100%" />

```text
                                         ┌─────────────────────┐
                                         │       START         │
                                         └──────────┬──────────┘
                                                    │
                                                    ▼
                                    ┌───────────────────────────────┐
                                    │✦ memory_recall_node [NEW]     │
                                    │  Queries DB facts & injects   │
                                    │  into state before reasoning  │
                                    └───────────────┬───────────────┘
                                                    │
                                                    ▼
                                    ┌───────────────────────────────┐
                                    │     assistant_node (LLM)      │ ◄──────────┐
                                    │  bind_tools(CORE_TOOLS)       │            │
                                    │  Generates reply or tool_call │            │
                                    └───────────────┬───────────────┘            │
                                                    │                            │
                                   tools_condition? │                            │
                                ┌───────────────────┴───────────────────┐        │
              [has tool_calls]  │                                       │ [done] │
                                ▼                                       │        │
                   ┌──────────────────────────┐                         │        │
                   │         ToolNode         │                         │        │
                   │  Tavily live web search  │ ────────────────────────┘        │
                   └──────────────────────────┘                                  │
                                                                                 ▼
                                                                ┌─────────────────────────────────┐
                                                                │✦ memory_extract_node [NEW]      │
                                                                │  Fires async background task:   │
                                                                │  extracts durable facts & saves │
                                                                └────────────────┬────────────────┘
                                                                                 │
                                                                                 ▼
                                                                        ┌─────────────────┐
                                                                        │       END       │
                                                                        └─────────────────┘
```

<details>
<summary><b>Click to view Mermaid code</b></summary>

```mermaid
flowchart TD
    START(["START"]) --> RECALL["memory_recall_node"]
    RECALL --> ASSISTANT["assistant_node"]
    ASSISTANT --> COND{"tools_condition"}
    COND -->|"tool_calls"| TOOLS["ToolNode"]
    TOOLS --> ASSISTANT
    COND -->|"end"| EXTRACT["memory_extract_node"]
    EXTRACT --> END_NODE(["END"])
    
    style RECALL fill:#14532d,stroke:#22c55e,color:#fff
    style EXTRACT fill:#713f12,stroke:#f59e0b,color:#fff
    style ASSISTANT fill:#0c4a6e,stroke:#0ea5e9,color:#fff
```

</details>

```python
# jarvis-backend/app/graph/jarvis.py (MODIFIED)

from app.memory.recall import recall_relevant_memories
from app.memory.extract import extract_facts_from_conversation

async def memory_recall_node(state: JarvisState) -> dict:
    """
    NEW NODE: Runs BEFORE the assistant.
    Retrieves relevant memories and injects into state.
    """
    last_msg = ""
    for msg in reversed(state.get("messages", [])):
        if hasattr(msg, "content"):
            last_msg = str(msg.content)
            break
    
    memory_context = await recall_relevant_memories(
        message=last_msg,
        session_id=state.get("session_id", ""),
    )
    
    return {"memory_context": memory_context}

async def memory_extract_node(state: JarvisState) -> dict:
    """
    NEW NODE: Runs AFTER the assistant (asynchronously).
    Extracts durable facts from the conversation.
    """
    if not state.get("should_extract", True):
        return {}
    
    # Run extraction as background task (non-blocking)
    messages = [
        {"role": "user" if hasattr(m, "content") and type(m).__name__ == "HumanMessage" else "assistant",
         "content": str(m.content)}
        for m in state.get("messages", [])
    ]
    
    # Fire-and-forget: don't block the response
    asyncio.create_task(
        extract_and_store(messages, state.get("session_id", ""))
    )
    
    return {}

def create_jarvis_graph():
    workflow = StateGraph(JarvisState)
    
    # Nodes (memory_recall is NEW, memory_extract is NEW)
    workflow.add_node("memory_recall", memory_recall_node)
    workflow.add_node("assistant", assistant_node)
    workflow.add_node("tools", ToolNode(CORE_TOOLS))
    workflow.add_node("memory_extract", memory_extract_node)
    
    # Flow: START → recall → assistant → (tools loop) → extract → END
    workflow.add_edge(START, "memory_recall")
    workflow.add_edge("memory_recall", "assistant")
    workflow.add_conditional_edges(
        "assistant",
        tools_condition,
        {"tools": "tools", END: "memory_extract"}
    )
    workflow.add_edge("tools", "assistant")
    workflow.add_edge("memory_extract", END)
    
    return workflow.compile()
```

### 5.3 Memory Injection into System Prompt

The `memory_context` is injected via the existing `composer.py` — we just add it as another context block:

```python
# In composer.py's format_context_block():

def format_context_block(
    user_name=None,
    lab_context=None,
    task_details=None,
    retrieved_docs=None,
    memory_context=None,      # ← NEW PARAMETER
):
    parts = []
    # ... existing code ...
    
    # NEW: Memory context block
    if memory_context and memory_context.strip():
        parts.append(memory_context)  # Already formatted by recall.py
    
    return "\n\n".join(parts) if parts else None
```

---

## 6. Frontend Changes

### 6.1 Session ID Propagation

The frontend already has `session_id` in `ChatSession.id`. We just need to send it with every request:

```typescript
// In ai.ts sendChatMessageStreamToBackend() — add session_id to payload:
body: JSON.stringify({
    message,
    history: ...,
    session_id: currentSessionId,   // ← NEW
    // ... rest unchanged
}),
```

### 6.2 Memory Sync on Session Close

When a user closes a chat session or starts a new one, trigger a summary:

```typescript
// In JarvisAI.tsx or chatStorage.ts:
async function onSessionEnd(session: ChatSession) {
    if (session.messages.length < 4) return;  // Skip trivial chats
    
    await fetch(`${BACKEND_URL}/api/memory/summarize`, {
        method: 'POST',
        body: JSON.stringify({
            session_id: session.id,
            title: session.title,
            messages: session.messages.map(m => ({
                role: m.role,
                content: m.content,
            })),
        }),
    });
}
```

### 6.3 Memory Panel (Optional UI)

A small panel showing what Jarvis remembers — builds user trust:

```typescript
// New component: MemoryPanel.tsx
// Fetches from GET /api/memory/facts
// Shows: "Jarvis remembers 12 facts about you"
// Allows: viewing, editing, deleting individual memories
```

---

## 7. New Backend Endpoints

```python
# Added to main.py

@app.post("/api/memory/summarize")
async def summarize_session(payload: SummarizeRequest):
    """Called by frontend when a session ends. Generates and stores summary."""

@app.get("/api/memory/facts")
async def get_memory_facts(category: Optional[str] = None):
    """Returns stored facts, optionally filtered by category."""

@app.delete("/api/memory/facts/{fact_id}")
async def forget_fact(fact_id: str):
    """Allows user to delete a specific memory (right to forget)."""

@app.get("/api/memory/profile")
async def get_user_profile():
    """Returns the accumulated user profile."""

@app.put("/api/memory/profile")
async def update_user_profile(payload: UserProfileUpdate):
    """Allows user to manually update their profile."""

@app.post("/api/memory/consolidate")
async def trigger_consolidation():
    """Manually triggers memory consolidation/maintenance."""
```

---

## 8. File Structure (New Files)

```
jarvis-backend/
├── app/
│   ├── memory/                    # ← NEW MODULE
│   │   ├── __init__.py
│   │   ├── models.py              # Pydantic models (Section 3.1)
│   │   ├── schema.sql             # Database schema (Section 3.2)
│   │   ├── database.py            # SQLite/Postgres connection + CRUD
│   │   ├── recall.py              # RECALL operation (Section 4.1)
│   │   ├── extract.py             # EXTRACT operation (Section 4.2)
│   │   ├── store.py               # STORE operation (Section 4.3)
│   │   ├── consolidate.py         # CONSOLIDATE operation (Section 4.4)
│   │   └── endpoints.py           # FastAPI routes (Section 7)
│   ├── graph/
│   │   ├── jarvis.py              # MODIFIED: +2 nodes
│   │   └── state.py               # MODIFIED: +3 fields
│   └── prompts/
│       └── composer.py            # MODIFIED: +memory_context param
```

---

## 9. Implementation Phases

### Phase 1: Foundation (Day 1) — "Remember"
- Create `memory/` module with models and schema
- Set up SQLite database connection
- Implement `store.py` — write conversation summaries
- Add `/api/memory/summarize` endpoint
- Frontend: send `session_id`, call summarize on session end

**Outcome**: Jarvis starts *recording* what happens, but doesn't yet *use* it.

### Phase 2: Recall (Day 2) — "Retrieve"
- Implement `recall.py` — keyword-based memory retrieval
- Add `memory_recall_node` to LangGraph
- Inject `memory_context` into system prompt via `composer.py`
- Update `JarvisState` with memory fields

**Outcome**: Jarvis now *reads* past memories before responding. Cross-session awareness.

### Phase 3: Intelligence (Day 3) — "Learn"
- Implement `extract.py` — LLM-based fact extraction
- Add `memory_extract_node` to LangGraph (async, non-blocking)
- Implement user profile accumulation
- Add memory management endpoints (view, delete facts)

**Outcome**: Jarvis autonomously *learns* from conversations. Gets smarter over time.

### Phase 4: Polish (Day 4) — "Evolve"
- Implement `consolidate.py` — deduplication, decay, maintenance
- Add Memory Panel UI component
- Migration path: SQLite → PostgreSQL on Render
- Add `memory_context` to SSE routing metadata

**Outcome**: Production-ready memory system with observability.

---

## 10. FDE Interview Talking Points

> [!TIP]
> When explaining this system in your interview, frame it around these engineering principles:

### "Why three layers?"
> "We separate memory by access pattern and lifecycle. Working memory is ephemeral and per-request — like CPU registers. Episodic memory is session-scoped and compressed — like L2 cache. Semantic memory is permanent extracted knowledge — like disk. This mirrors how human cognition works, and more practically, it means we can independently scale, prune, and query each layer."

### "Why not just use a vector database?"
> "Vector search adds infrastructure complexity (embedding model, FAISS/Pinecone/Chroma, embedding pipeline). For a single-user agent, keyword search on SQLite with recency weighting gives 90% of the retrieval quality at 0% the infrastructure cost. We can add vector embeddings later as an optimization when the fact base grows beyond ~10K entries."

### "How do you prevent memory poisoning?"
> "Three safeguards: (1) Confidence scoring on extracted facts — low-confidence facts get lower retrieval priority. (2) Source provenance — every fact links back to the session it came from, so we can audit and retract. (3) User control — the memory panel lets the user view, edit, and delete any memory. The right to forget is a first-class feature."

### "How does this scale for multi-tenant?"
> "The schema is already tenant-ready. `user_profiles` has a primary key, all facts reference a `source_session_id`, and sessions are scoped by user. For multi-tenant, add a `user_id` foreign key to every table, add row-level security in PostgreSQL, and the same architecture serves N users with isolated memory stores."

### "What's the token budget strategy?"
> "The recall system has a hard token budget. We format the memory context to stay under ~500 tokens — that's 3 recent summaries (50 tokens each) + 5 relevant facts (30 tokens each) + user profile (50 tokens). This adds minimal overhead to the ~4K token system prompt while giving the LLM crucial cross-session context. If the memory context exceeds the budget, we rank by recency × access_count and truncate."

---

## 11. Why This Architecture is Right for Jarvis Specifically

| Your Current System | Memory Addition | Benefit |
|---|---|---|
| `chatStorage.ts` (localStorage) | Episodic summaries in SQLite | Data survives browser clears |
| `formatLabContext()` flat string | Semantic facts + project knowledge | Structured, queryable context |
| Stateless `JarvisState` per-request | `memory_recall_node` pre-loads context | Cross-session awareness |
| No learning from conversations | `memory_extract_node` pulls facts | Jarvis gets smarter over time |
| `user_name: 'Priyaranjan'` hardcoded | User profile with goals & preferences | Personalized, adaptive responses |
| LangGraph runs and forgets | Decision log with reasoning | Auditability and self-improvement |

> [!CAUTION]
> **Do NOT over-engineer Phase 1.** The most common mistake is building a vector database + embedding pipeline + RAG system before you have 100 memories to search. Start with SQLite + keyword search. Upgrade when the data volume justifies it.

---

## Ready to Build?

Say the word and we'll start with **Phase 1** — setting up the `memory/` module, database schema, and the summarization pipeline. Each phase is designed to be independently deployable and testable.
