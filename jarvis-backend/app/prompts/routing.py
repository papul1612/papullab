"""
JARVIS Deterministic Routing Engine & JEV Integration — Papul Lab

Implements the strict three-tier routing precedence:
  Priority 1: Explicit Template Injection (templates is not None)
  Priority 2: Explicit Mode (templates is None and mode is provided)
  Priority 3: Automatic JEV Routing (neither templates nor explicit mode provided)

Observability records routing source, selected templates, and whether JEV was invoked.
Logs never contain user secrets or prompt content.
"""
import logging
import re
from dataclasses import dataclass
from typing import Dict, List, Optional, Sequence
import httpx

from app.config import settings
from app.prompts.composer import deduplicate_templates, validate_templates

logger = logging.getLogger("jarvis-backend.routing")

# Mode-to-template mapping for Priority 2 (canonical snake_case keys)
MODE_TEMPLATE_MAP: Dict[str, List[str]] = {
    "fde_advisor": ["core", "fde_advisor"],
    "engineering": ["core", "engineering"],
    "debugging": ["core", "debugging"],
    "architecture": ["core", "architecture"],
    "agent_design": ["core", "agent_design"],
    "product_strategy": ["core", "product_strategy"],
    "research": ["core", "research"],
    "core": ["core"],
}

DEFAULT_MODE_FALLBACK = ["core", "fde_advisor"]
VALID_JEV_ROUTES = {
    "fde_advisor",
    "engineering",
    "debugging",
    "architecture",
    "agent_design",
    "product_strategy",
    "research",
}

# Pre-compiled word-boundary regex patterns to avoid substring collisions (e.g. 'log' in 'topology', 'rag' in 'storage')
DEBUGGING_PATTERN = re.compile(
    r"\b(debug|debugger|debugging|bug|bugs|error|errors|fail|failed|failing|failure|failures|broken|traceback|exception|exceptions|crash|crashes|crashed|stack\s*trace|logs?|issue|issues)\b",
    re.IGNORECASE,
)
ENGINEERING_PATTERN = re.compile(
    r"\b(code|coding|implement|implementation|function|functions|class|classes|refactor|refactoring|syntax|endpoint|endpoints|lint|linting|component|components|script|scripts|write|types|interface|interfaces|typescript|javascript|python)\b",
    re.IGNORECASE,
)
AGENT_DESIGN_PATTERN = re.compile(
    r"\b(agent|agents|agentic|rag|langgraph|tool\s*call(ing)?|multi[- ]agent|orchestrat(e|ion|or)?|llm\s*prompt|state\s*graph|prompt\s*chain)\b",
    re.IGNORECASE,
)
PRODUCT_STRATEGY_PATTERN = re.compile(
    r"\b(product|user\s*need|feature\s*priorit(y|ization)|market|okrs?|roadmap|adoption|user\s*journey|wireframes?|persona|personas|ux|mvp|growth)\b",
    re.IGNORECASE,
)
RESEARCH_PATTERN = re.compile(
    r"\b(research|compare|comparison|investigate|investigation|papers?|literature|evidence|study|benchmark|benchmarks|latency|latency\s*curve|plots?|metrics?|evals?)\b",
    re.IGNORECASE,
)
ARCHITECTURE_PATTERN = re.compile(
    r"\b(architect(ure)?|system\s*design|scalab(le|ility)|database\s*schema|infra(structure)?|microservices?|diagrams?|topolog(y|ies)|pipelines?|flowcharts?|mermaid|c4\s*model|sequence\s*diagram)\b",
    re.IGNORECASE,
)
VISUAL_ARCHITECTURE_CUES = re.compile(
    r"\b(flow|flows|structure|system|service|services|topology|boundary|boundaries|overview|nodes?|graph|routing)\b",
    re.IGNORECASE,
)

@dataclass
class RoutingDecision:
    templates: List[str]
    routing_source: str  # "explicit_templates", "explicit_mode", or "jev"
    jev_invoked: bool
    selected_mode: Optional[str] = None

async def query_jev_route(query: str, has_image: bool = False) -> str:
    """
    Invokes TypeSafe JEV on OpenRouter to classify a query into one of the 7 specialized domains.
    Uses resilient heuristic fallback if unconfigured, unreachable, or on error.
    """
    clean_query = query.strip()
    if not clean_query and not has_image:
        return "fde_advisor"

    # Contextual query passed to JEV: inform the classifier if visual context is attached
    jev_text = f"{clean_query} [Attached visual input / image provided]".strip() if has_image else clean_query

    if settings.OPENROUTER_API_KEY and settings.OPENROUTER_API_KEY != "your_openrouter_key_here":
        try:
            jev_payload = {
                "model": settings.JEV_MODEL,
                "state": {"text": jev_text},
                "questions": {
                    "route": {
                        "type": "choice",
                        "instructions": "Select the single best specialized domain for this request to JARVIS. Consider both the user request and any attached visual input.",
                        "criteria": {
                            "debugging": "Defects, bugs, error messages, stack traces, terminal screenshots, exception logs, crash reports, root cause analysis.",
                            "engineering": "Software development, code generation, refactoring, implementation, syntax, UI component code, API endpoints, translating mockups to code.",
                            "architecture": "System design, microservices topology, architecture diagrams, component boundaries, data flow pipelines, infrastructure flowcharts, scalability, distributed systems.",
                            "agent_design": "AI agents, LangGraph workflows, multi-agent coordination, LLM tool calling, prompt chains, agent state graphs, memory architectures.",
                            "product_strategy": "Product discovery, user journeys, wireframes, feature prioritization, roadmap, metrics, market analysis, UX flow.",
                            "research": "Evidence-driven investigation, benchmark charts, latency curves, scientific/technical papers, comparative analysis, literature.",
                            "fde_advisor": "Operational problem-solving, field engineering advisory, project bottlenecks, client delivery, general high-leverage execution, or general visual inspection when not fitting other specialized domains."
                        }
                    }
                }
            }
            headers = {
                "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
                "Content-Type": "application/json"
            }
            async with httpx.AsyncClient(timeout=4.0) as client:
                res = await client.post("https://openrouter.ai/api/alpha/decisions", json=jev_payload, headers=headers)
                if res.status_code == 200:
                    data = res.json()
                    answers = data.get("answers", {})
                    choice = answers.get("route", {}).get("choice")
                    if choice in VALID_JEV_ROUTES:
                        return choice
        except Exception as exc:
            logger.warning(f"JEV routing API call failed, falling back to heuristic: {exc}")

    # Deterministic heuristic fallback using word-boundary pattern matching
    if DEBUGGING_PATTERN.search(clean_query):
        return "debugging"
    if ENGINEERING_PATTERN.search(clean_query):
        return "engineering"
    if AGENT_DESIGN_PATTERN.search(clean_query):
        return "agent_design"
    if PRODUCT_STRATEGY_PATTERN.search(clean_query):
        return "product_strategy"
    if RESEARCH_PATTERN.search(clean_query):
        return "research"
    if ARCHITECTURE_PATTERN.search(clean_query):
        return "architecture"
    
    # Visual cues for fallback if has_image is True and structural cues are present
    if has_image and VISUAL_ARCHITECTURE_CUES.search(clean_query):
        return "architecture"
    
    return "fde_advisor"

async def resolve_prompt_route(
    templates: Optional[Sequence[str]] = None,
    mode: Optional[str] = None,
    message: str = "",
    has_image: bool = False,
) -> RoutingDecision:
    """
    Resolves prompt templates and routing provenance using strict deterministic precedence:
      Priority 1: Explicit Template Injection (templates is not None)
      Priority 2: Explicit Mode (templates is None and mode is provided)
      Priority 3: Automatic JEV Routing (neither templates nor explicit mode provided)
    """
    # Priority 1: Explicit Template Injection
    if templates is not None:
        if len(templates) == 0:
            # Documented fallback for explicitly empty template list: use ["core"]
            logger.info("Routing Priority 1: Explicit empty template list, falling back to ['core']")
            return RoutingDecision(
                templates=["core"],
                routing_source="explicit_templates",
                jev_invoked=False,
                selected_mode=None,
            )
        # Validate each template name against registry
        validate_templates(templates)
        # Preserve explicit order while deduplicating
        deduped = deduplicate_templates(templates)
        logger.info(f"Routing Priority 1: Explicit templates applied -> {deduped}")
        return RoutingDecision(
            templates=deduped,
            routing_source="explicit_templates",
            jev_invoked=False,
            selected_mode=None,
        )

    # Priority 2: Explicit Mode
    if mode is not None and mode.strip() != "" and mode.strip().lower() != "auto":
        mode_clean = mode.strip().lower().replace("-", "_")
        if mode_clean in MODE_TEMPLATE_MAP:
            mapped_templates = list(MODE_TEMPLATE_MAP[mode_clean])
        else:
            # Documented fallback for unsupported mode: ["core", "fde_advisor"]
            logger.warning(f"Routing Priority 2: Unsupported mode '{mode}', falling back to {DEFAULT_MODE_FALLBACK}")
            mapped_templates = list(DEFAULT_MODE_FALLBACK)
        logger.info(f"Routing Priority 2: Mode '{mode}' resolved to {mapped_templates}")
        return RoutingDecision(
            templates=mapped_templates,
            routing_source="explicit_mode",
            jev_invoked=False,
            selected_mode=mode,
        )

    # Priority 3: Automatic JEV Routing
    jev_choice = await query_jev_route(message, has_image=has_image)
    resolved_templates = ["core", jev_choice]
    logger.info(f"Routing Priority 3: JEV selected route '{jev_choice}' -> {resolved_templates}")
    return RoutingDecision(
        templates=resolved_templates,
        routing_source="jev",
        jev_invoked=True,
        selected_mode=jev_choice,
    )
