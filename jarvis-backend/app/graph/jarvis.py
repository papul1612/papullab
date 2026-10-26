from typing import Optional, Sequence
from langchain_core.messages import SystemMessage
from langgraph.graph import StateGraph, START, END
from app.graph.state import JarvisState
from app.config import get_llm
from app.prompts.composer import compose_system_message
from app.prompts.routing import resolve_prompt_route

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
    """
    active_templates = state.get("active_templates")
    routing_source = state.get("routing_source")
    jev_invoked = state.get("jev_invoked")

    # If routing has not already been resolved upstream:
    if not active_templates:
        last_user_msg = ""
        for msg in reversed(state.get("messages", [])):
            if hasattr(msg, "content"):
                last_user_msg = str(msg.content)
                break
        
        decision = await resolve_prompt_route(
            templates=state.get("templates"),
            mode=state.get("mode"),
            message=last_user_msg,
        )
        active_templates = decision.templates
        routing_source = decision.routing_source
        jev_invoked = decision.jev_invoked

    system_msg = build_system_prompt(state, templates=active_templates)
    
    # Prepend the dynamic system message to the conversation messages
    conversation = [system_msg] + list(state["messages"])
    
    llm = get_llm(provider=state.get("provider"), model=state.get("model"))
    response = await llm.ainvoke(conversation)
    
    return {
        "messages": [response],
        "active_templates": active_templates,
        "routing_source": routing_source,
        "jev_invoked": jev_invoked,
    }

def create_jarvis_graph():
    """
    Builds and compiles the JARVIS LangGraph state machine.
    """
    workflow = StateGraph(JarvisState)
    
    # Add nodes
    workflow.add_node("assistant", assistant_node)
    
    # Define control flow edges
    workflow.add_edge(START, "assistant")
    workflow.add_edge("assistant", END)
    
    return workflow.compile()

# Singleton compiled graph instance
jarvis_graph = create_jarvis_graph()
