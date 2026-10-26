"""
JARVIS Modular Prompt Architecture — Papul Lab
"""
from app.prompts.registry import (
    SUPPORTED_TEMPLATES,
    CORE_PROMPT,
    FDE_ADVISOR_PROMPT,
    ENGINEERING_PROMPT,
    DEBUGGING_PROMPT,
    ARCHITECTURE_PROMPT,
    AGENT_DESIGN_PROMPT,
    PRODUCT_STRATEGY_PROMPT,
    RESEARCH_PROMPT,
    get_template,
    register_template,
    list_templates,
    is_valid_template,
)
from app.prompts.composer import (
    compose_prompt_text,
    compose_system_message,
    compose_chat_prompt_template,
    deduplicate_templates,
    validate_templates,
    format_context_block,
    DEFAULT_FALLBACK_TEMPLATES,
)
from app.prompts.routing import (
    MODE_TEMPLATE_MAP,
    DEFAULT_MODE_FALLBACK,
    RoutingDecision,
    resolve_prompt_route,
    query_jev_route,
)

__all__ = [
    "SUPPORTED_TEMPLATES",
    "CORE_PROMPT",
    "FDE_ADVISOR_PROMPT",
    "ENGINEERING_PROMPT",
    "DEBUGGING_PROMPT",
    "ARCHITECTURE_PROMPT",
    "AGENT_DESIGN_PROMPT",
    "PRODUCT_STRATEGY_PROMPT",
    "RESEARCH_PROMPT",
    "get_template",
    "register_template",
    "list_templates",
    "is_valid_template",
    "compose_prompt_text",
    "compose_system_message",
    "compose_chat_prompt_template",
    "deduplicate_templates",
    "validate_templates",
    "format_context_block",
    "DEFAULT_FALLBACK_TEMPLATES",
    "MODE_TEMPLATE_MAP",
    "DEFAULT_MODE_FALLBACK",
    "RoutingDecision",
    "resolve_prompt_route",
    "query_jev_route",
]
