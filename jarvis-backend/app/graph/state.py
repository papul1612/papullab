from typing import Annotated, Sequence, Optional, List
from typing_extensions import TypedDict
from langchain_core.messages import BaseMessage
from langgraph.graph.message import add_messages

class JarvisState(TypedDict, total=False):
    """
    The state schema for the JARVIS LangGraph agent.
    
    FDE Concept - State Machines in Agents:
    Unlike simple linear LLM pipelines, LangGraph maintains a state dictionary.
    The `add_messages` reducer automatically appends new messages to conversation history
    instead of overwriting the previous list.
    """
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
