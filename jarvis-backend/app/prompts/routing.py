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

@dataclass
class RoutingDecision:
    templates: List[str]
    routing_source: str  # "explicit_templates", "explicit_mode", or "jev"
    jev_invoked: bool
    selected_mode: Optional[str] = None

async def query_jev_route(query: str) -> str:
    """
    Invokes TypeSafe JEV on OpenRouter to classify a query into one of the 7 specialized domains.
    Uses resilient heuristic fallback if unconfigured, unreachable, or on error.
    """
    clean_query = query.strip()
    if not clean_query:
        return "fde_advisor"

    if settings.OPENROUTER_API_KEY and settings.OPENROUTER_API_KEY != "your_openrouter_key_here":
        try:
            jev_payload = {
                "model": settings.JEV_MODEL,
                "state": {"text": clean_query},
                "questions": {
                    "route": {
                        "type": "choice",
                        "instructions": "Select the single best specialized domain for this request to JARVIS.",
                        "criteria": {
                            "fde_advisor": "Operational problem-solving, project bottlenecks, field advisory, client delivery, high-leverage execution.",
                            "engineering": "Software development, code generation, refactoring, implementation, codebase conventions.",
                            "debugging": "Defects, bugs, error messages, stack traces, unexpected behavior, root cause analysis.",
                            "architecture": "System design, component boundaries, data flow, scalability, integration, API design.",
                            "agent_design": "AI agents, LLM tool calling, RAG, prompt orchestration, memory, state graphs.",
                            "product_strategy": "Product discovery, user value, problem definition, feature prioritization, hypotheses.",
                            "research": "Evidence-driven investigation, synthesis of complex technical/scientific questions, literature search."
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

    # Deterministic heuristic fallback
    lower = clean_query.lower()
    if any(k in lower for k in ["debug", "bug", "error", "fail", "broken", "traceback", "exception", "crash"]):
        return "debugging"
    if any(k in lower for k in ["code", "implement", "function", "class", "refactor", "syntax", "endpoint", "lint"]):
        return "engineering"
    if any(k in lower for k in ["architect", "system design", "scale", "database schema", "infra", "microservice"]):
        return "architecture"
    if any(k in lower for k in ["agent", "rag", "langgraph", "tool call", "multi-agent", "orchestrat", "llm prompt"]):
        return "agent_design"
    if any(k in lower for k in ["product", "user need", "feature priorit", "market", "okr", "roadmap", "adoption"]):
        return "product_strategy"
    if any(k in lower for k in ["research", "compare", "investigate", "paper", "literature", "evidence", "study"]):
        return "research"
    
    return "fde_advisor"

async def resolve_prompt_route(
    templates: Optional[Sequence[str]] = None,
    mode: Optional[str] = None,
    message: str = "",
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
    jev_choice = await query_jev_route(message)
    resolved_templates = ["core", jev_choice]
    logger.info(f"Routing Priority 3: JEV selected route '{jev_choice}' -> {resolved_templates}")
    return RoutingDecision(
        templates=resolved_templates,
        routing_source="jev",
        jev_invoked=True,
        selected_mode=jev_choice,
    )
