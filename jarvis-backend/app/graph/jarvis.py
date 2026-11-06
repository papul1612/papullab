import logging
from typing import Optional, Sequence
from langchain_core.messages import SystemMessage
from langgraph.graph import StateGraph, START, END
from langgraph.prebuilt import ToolNode, tools_condition

from app.graph.state import JarvisState
from app.config import get_llm
from app.prompts.composer import compose_system_message
from app.prompts.routing import resolve_prompt_route
from app.tools.tavily_search import tavily_web_search

logger = logging.getLogger("jarvis.graph")

# Canonical tools available to JARVIS Core
CORE_TOOLS = [tavily_web_search]

def build_system_prompt(
    state: JarvisState,
    templates: Optional[Sequence[str]] = None,
) -> SystemMessage:
    """
    Builds the composed SystemMessage using the deterministic prompt composer.
    Preserves signature compatibility with existing callers.
    """
    active_templates = (
        templates
        or state.get("active_templates")
        or state.get("templates")
        or ["core", "fde_advisor"]
    )
    return compose_system_message(
        template_names=active_templates,
        user_name=state.get("user_name"),
        lab_context=state.get("lab_context"),
    )

async def assistant_node(state: JarvisState) -> dict:
    """
    Core reasoning node in LangGraph.
    FDE Concept: Each node in LangGraph takes state, executes logic, and returns a state delta.
    Binds canonical tools (Tavily search) to enable autonomous web retrieval when necessary.
    """
    active_templates = state.get("active_templates")
    routing_source = state.get("routing_source")
    jev_invoked = state.get("jev_invoked")

    # If routing has not already been resolved upstream:
    if not active_templates:
        last_user_msg = ""
        for msg in reversed(state.get("messages", [])):
            if hasattr(msg, "content"):
                if isinstance(msg.content, list):
                    text_parts = [
                        part.get("text", "") for part in msg.content
                        if isinstance(part, dict) and part.get("type") == "text"
                    ]
                    last_user_msg = " ".join(text_parts).strip()
                else:
                    last_user_msg = str(msg.content).strip()
                break
        
        has_image = any(
            isinstance(getattr(msg, "content", None), list) and any(
                isinstance(part, dict) and part.get("type") == "image_url"
                for part in msg.content
            )
            for msg in state.get("messages", [])
        )

        decision = await resolve_prompt_route(
            templates=state.get("templates"),
            mode=state.get("mode"),
            message=last_user_msg,
            has_image=has_image,
        )
        active_templates = decision.templates
        routing_source = decision.routing_source
        jev_invoked = decision.jev_invoked

    system_msg = build_system_prompt(state, templates=active_templates)
    
    # Prepend the dynamic system message to the conversation messages
    conversation = [system_msg] + list(state["messages"])
    
    llm = get_llm(provider=state.get("provider"), model=state.get("model"))
    
    # FDE Pattern: Graceful Tool Binding with dynamic fallback
    try:
        invoker = llm.bind_tools(CORE_TOOLS)
    except Exception as exc:
        logger.warning(f"Could not bind tools to LLM ({exc}). Falling back to ungrounded model invocation.")
        invoker = llm

    response = await invoker.ainvoke(conversation)
    
    return {
        "messages": [response],
        "active_templates": active_templates,
        "routing_source": routing_source,
        "jev_invoked": jev_invoked,
    }

def create_jarvis_graph():
    """
    Builds and compiles the JARVIS LangGraph state machine.
    FDE Concept: ReAct Agent Architecture (Reason + Act).
    The assistant can choose to emit tool calls or directly return final answers.
    When tool calls are emitted, the graph routes execution into ToolNode, then loops
    back to the assistant to ground the final answer in verified tool outputs.
    """
    workflow = StateGraph(JarvisState)
    
    # Add nodes
    workflow.add_node("assistant", assistant_node)
    workflow.add_node("tools", ToolNode(CORE_TOOLS))
    
    # Define control flow edges
    workflow.add_edge(START, "assistant")
    workflow.add_conditional_edges(
        "assistant",
        tools_condition,
        {"tools": "tools", END: END}
    )
    workflow.add_edge("tools", "assistant")
    
    return workflow.compile()

# Singleton compiled graph instance
jarvis_graph = create_jarvis_graph()

