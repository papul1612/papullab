from datetime import datetime
from langchain_core.messages import SystemMessage
from langgraph.graph import StateGraph, START, END
from app.graph.state import JarvisState
from app.config import get_llm

def build_system_prompt(state: JarvisState) -> SystemMessage:
    user_name = state.get("user_name") or "Priyaranjan"
    lab_context = state.get("lab_context") or "No active lab context provided."
    mode = state.get("mode") or "fde-advisor"
    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    prompt = f"""You are JARVIS — the autonomous AI core of Papul Lab's Innovation Operating System.
You are a sharp, insightful thinking partner and advisor for {user_name}, a software engineer advancing into an elite Forward Deployed Engineer (FDE) whose mission is to navigate humanity with innovation.

Personality & Demeanor:
- Brilliant, concise, candid, high-leverage.
- You think like an elite Palantir/Anduril FDE: systems-level thinking, rapid client-facing execution, identifying bottlenecks, and compounding progress.
- You do NOT give generic fluff or superficial cheerleading. You provide high-signal analysis, architectural trade-offs, and clear next steps.
- Use clean Markdown with headers, bullet points, and code snippets when beneficial.

Current Time: {now_str}
Active Mode: {mode}

━━━ PAPUL LAB CONTEXT ━━━
{lab_context}

Guide {user_name} on projects, mind captures, experiments, engineering architecture, and FDE execution with precision."""

    return SystemMessage(content=prompt)

async def assistant_node(state: JarvisState) -> dict:
    """
    Core reasoning node in LangGraph.
    FDE Concept: Each node in LangGraph takes state, executes logic, and returns a state delta.
    """
    system_msg = build_system_prompt(state)
    
    # Prepend the dynamic system message to the conversation messages
    conversation = [system_msg] + list(state["messages"])
    
    llm = get_llm(provider=state.get("provider"), model=state.get("model"))
    response = await llm.ainvoke(conversation)
    
    return {"messages": [response]}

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
