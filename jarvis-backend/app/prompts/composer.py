"""
JARVIS Deterministic Prompt Composer — Papul Lab

Stitches together modular prompt templates into LangChain message structures deterministically.
Separates static persona instructions from dynamic runtime context to enable prefix prompt caching.
"""
from typing import List, Optional, Sequence
from langchain_core.messages import SystemMessage
from langchain_core.prompts import ChatPromptTemplate, MessagesPlaceholder

from app.prompts.registry import get_template, is_valid_template, SUPPORTED_TEMPLATES

DEFAULT_FALLBACK_TEMPLATES = ["core"]

def deduplicate_templates(template_names: Sequence[str]) -> List[str]:
    """
    Deduplicates template names while strictly preserving their original order of first appearance.
    """
    seen = set()
    result = []
    for item in template_names:
        if not isinstance(item, str):
            continue
        normalized = item.strip().lower()
        if normalized not in seen:
            seen.add(normalized)
            result.append(normalized)
    return result

def validate_templates(template_names: Sequence[str]) -> List[str]:
    """
    Validates a sequence of template names against the canonical registry.
    Raises ValueError if any template name is invalid.
    """
    if not isinstance(template_names, (list, tuple)):
        raise ValueError(f"Expected a sequence of template names, got {type(template_names).__name__}")

    validated = []
    for name in template_names:
        if not isinstance(name, str) or not is_valid_template(name):
            raise ValueError(
                f"Unknown prompt template '{name}'. Supported templates: {sorted(SUPPORTED_TEMPLATES)}"
            )
        validated.append(name.strip().lower())
    return validated

def format_context_block(
    user_name: Optional[str] = None,
    lab_context: Optional[str] = None,
    task_details: Optional[str] = None,
    retrieved_docs: Optional[Sequence[str]] = None,
) -> Optional[str]:
    """
    Formats dynamic runtime context into cleanly segregated, labelled blocks.
    Strictly separates user identity, lab context, task details, and retrieved documents
    from immutable prompt instructions to preserve prompt cache prefixes.
    Returns None if no dynamic context is provided.
    """
    parts = []
    if user_name and user_name.strip():
        parts.append(f"Operating Partner: {user_name.strip()}")

    if task_details and task_details.strip():
        parts.append(f"━━━ ACTIVE TASK ━━━\n{task_details.strip()}")

    if lab_context and lab_context.strip():
        clean_context = lab_context.strip()
        # Avoid injecting empty placeholder text or fabricated context
        if clean_context not in {
            "No active lab context provided.",
            "No active lab context.",
            "No active lab context provided",
            "No active lab context",
        }:
            parts.append(f"━━━ PAPUL LAB CONTEXT ━━━\n{clean_context}")

    if retrieved_docs:
        valid_docs = [doc.strip() for doc in retrieved_docs if isinstance(doc, str) and doc.strip()]
        if valid_docs:
            docs_formatted = "\n\n".join(f"[Document {i+1}]:\n{doc}" for i, doc in enumerate(valid_docs))
            parts.append(f"━━━ RETRIEVED KNOWLEDGE ━━━\n{docs_formatted}")

    if not parts:
        return None

    return "\n\n".join(parts)

def compose_prompt_text(
    template_names: Sequence[str],
    user_name: Optional[str] = None,
    lab_context: Optional[str] = None,
    task_details: Optional[str] = None,
    retrieved_docs: Optional[Sequence[str]] = None,
) -> str:
    """
    Composes validated, deduplicated prompt templates in deterministic order,
    followed by the segregated dynamic context block.
    
    If template_names is empty, falls back to DEFAULT_FALLBACK_TEMPLATES (['core']).
    """
    # Fallback if empty sequence provided
    if len(template_names) == 0:
        names_to_use = list(DEFAULT_FALLBACK_TEMPLATES)
    else:
        # Validate and deduplicate while preserving order
        validate_templates(template_names)
        names_to_use = deduplicate_templates(template_names)

    # 1. Static Prefix: System instructions from approved templates (cache-friendly)
    template_texts = [get_template(name) for name in names_to_use]
    composed_instructions = "\n\n".join(template_texts)

    # 2. Dynamic Suffix: Segregated context block (enables prefix prompt caching)
    context_block = format_context_block(
        user_name=user_name,
        lab_context=lab_context,
        task_details=task_details,
        retrieved_docs=retrieved_docs,
    )
    if context_block:
        return f"{composed_instructions}\n\n{context_block}"
    
    return composed_instructions

def compose_system_message(
    template_names: Sequence[str],
    user_name: Optional[str] = None,
    lab_context: Optional[str] = None,
    task_details: Optional[str] = None,
    retrieved_docs: Optional[Sequence[str]] = None,
) -> SystemMessage:
    """
    Composes prompt templates into a LangChain SystemMessage.
    """
    content = compose_prompt_text(
        template_names=template_names,
        user_name=user_name,
        lab_context=lab_context,
        task_details=task_details,
        retrieved_docs=retrieved_docs,
    )
    return SystemMessage(content=content)

def compose_chat_prompt_template(
    template_names: Sequence[str],
    user_name: Optional[str] = None,
    lab_context: Optional[str] = None,
    task_details: Optional[str] = None,
    retrieved_docs: Optional[Sequence[str]] = None,
    messages_key: str = "messages",
) -> ChatPromptTemplate:
    """
    Builds a LangChain ChatPromptTemplate with the composed SystemMessage
    and a MessagesPlaceholder for conversation history.
    """
    system_msg = compose_system_message(
        template_names=template_names,
        user_name=user_name,
        lab_context=lab_context,
        task_details=task_details,
        retrieved_docs=retrieved_docs,
    )
    return ChatPromptTemplate.from_messages([
        system_msg,
        MessagesPlaceholder(variable_name=messages_key),
    ])
