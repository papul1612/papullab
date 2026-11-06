import json
import logging
from typing import List, Optional
from fastapi import FastAPI, HTTPException, status
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
import httpx
from pydantic import BaseModel, Field
from langchain_core.messages import HumanMessage, AIMessage, BaseMessage

from app.config import settings, get_llm
from app.graph.jarvis import jarvis_graph, build_system_prompt
from app.prompts.routing import resolve_prompt_route

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("jarvis-backend")

app = FastAPI(
    title="JARVIS AI Core — Papul Lab",
    description="LangGraph & LangChain backend powering the Papul Lab FDE Operating System.",
    version="1.0.0",
)

# Enable CORS for React frontend (supports localhost, any *.vercel.app, and custom domains)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS if "*" in settings.ALLOWED_ORIGINS else settings.ALLOWED_ORIGINS + ["https://mylabos.vercel.app"],
    allow_origin_regex=r"https://.*\.vercel\.app",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Schemas ───────────────────────────────────────────────────────────────────

class MessageDTO(BaseModel):
    role: str = Field(..., description="Role: 'user' or 'assistant'")
    content: str = Field(..., description="Message text content")
    images: Optional[List[str]] = Field(default=None, description="Optional base64 image data URLs")

class ChatRequest(BaseModel):
    message: str = Field(..., description="The user's query or prompt")
    history: List[MessageDTO] = Field(default=[], description="Previous conversation turn history")
    images: Optional[List[str]] = Field(default=None, description="Optional base64 image data URLs for current turn")
    user_name: Optional[str] = Field(default="Priyaranjan", description="User's display name")
    lab_context: Optional[str] = Field(default=None, description="Formatted summary of projects/captures/OKRs")
    mode: Optional[str] = Field(default=None, description="Agent behavior mode (Priority 2) or 'auto' for JEV routing")
    templates: Optional[List[str]] = Field(default=None, description="Explicit list of prompt templates (Priority 1)")
    provider: Optional[str] = Field(default=None, description="Dynamic LLM provider override")
    model: Optional[str] = Field(default=None, description="Dynamic model name override")

def build_human_message(text: str, images: Optional[List[str]] = None) -> HumanMessage:
    """
    Constructs a LangChain HumanMessage supporting both text and multimodal image blocks.
    FDE Multimodal Standard:
    [
        {"type": "text", "text": "..."},
        {"type": "image_url", "image_url": {"url": "data:image/jpeg;base64,..."}}
    ]
    """
    if not images:
        return HumanMessage(content=text)

    content_blocks: List[dict] = [{"type": "text", "text": text}]
    for img in images:
        if img and isinstance(img, str) and img.strip():
            clean_img = img.strip()
            # Normalize raw base64 strings to standard data URLs if needed
            if not clean_img.startswith("data:") and not clean_img.startswith("http"):
                clean_img = f"data:image/jpeg;base64,{clean_img}"
            content_blocks.append({
                "type": "image_url",
                "image_url": {"url": clean_img}
            })
    return HumanMessage(content=content_blocks)

class ChatResponse(BaseModel):
    reply: str
    provider: str
    model: str
    routing_source: Optional[str] = Field(default=None, description="Routing source: 'explicit_templates', 'explicit_mode', or 'jev'")
    active_templates: Optional[List[str]] = Field(default=None, description="Active prompt templates for generation")
    jev_invoked: Optional[bool] = Field(default=None, description="Whether JEV automatic routing was invoked")
    status: str = "success"

class CaptureDecisionRequest(BaseModel):
    text: str = Field(..., description="The thought content to evaluate")

class CaptureDecisionResponse(BaseModel):
    category: str = Field(..., description="Classified category: idea, problem, observation, insight, thought")
    confidence: float = Field(default=0.0, description="Calibrated confidence score (0.0 to 1.0)")
    is_actionable: bool = Field(default=False, description="Whether thought can be executed as a task/project/experiment")
    actionable_probability: float = Field(default=0.0, description="Noul probability (0.0 to 1.0)")
    source: str = Field(default="jev", description="'jev' or 'heuristic_fallback'")
    status: str = "success"

# ── Endpoints ─────────────────────────────────────────────────────────────────

@app.get("/")
def read_root():
    return {
        "system": "JARVIS AI Core",
        "lab": "Papul Lab",
        "status": "online",
        "version": "1.0.0",
    }

@app.get("/health")
def health_check():
    """
    FDE Practice: Observable health check exposing infrastructure readiness.
    """
    api_key_configured = False
    active_model = ""

    if settings.LLM_PROVIDER == "gemini":
        api_key_configured = bool(settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_key_here")
        active_model = settings.GEMINI_MODEL
    elif settings.LLM_PROVIDER == "openai":
        api_key_configured = bool(settings.OPENAI_API_KEY and settings.OPENAI_API_KEY != "your_openai_key_here")
        active_model = settings.OPENAI_MODEL
    elif settings.LLM_PROVIDER == "openrouter":
        api_key_configured = bool(settings.OPENROUTER_API_KEY and settings.OPENROUTER_API_KEY != "your_openrouter_key_here")
        active_model = settings.OPENROUTER_MODEL

    return {
        "status": "healthy",
        "provider": settings.LLM_PROVIDER,
        "model": active_model,
        "api_key_configured": api_key_configured,
        "graph_ready": jarvis_graph is not None,
    }

@app.post("/api/decisions/capture", response_model=CaptureDecisionResponse)
async def capture_decision_endpoint(payload: CaptureDecisionRequest):
    """
    Evaluates a captured thought using TypeSafe JEV on OpenRouter.
    Requests only:
      1. Category (choice: idea, problem, observation, insight, thought)
      2. Actionability (noul: is this actionable for product/engineering?)
    Minimizes input token usage and provides sub-300ms discriminative decisions.
    """
    text = payload.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text cannot be empty")

    if settings.OPENROUTER_API_KEY and settings.OPENROUTER_API_KEY != "your_openrouter_key_here":
        try:
            jev_payload = {
                "model": settings.JEV_MODEL,
                "state": {"text": text},
                "questions": {
                    "category": {
                        "type": "choice",
                        "instructions": "Select the most accurate category for this entry in an innovation lab.",
                        "criteria": {
                            "idea": "A creative concept, product feature, or novel solution.",
                            "problem": "A bug, friction point, user struggle, or technical limitation.",
                            "observation": "An empirical finding, user data point, or real-world behavior.",
                            "insight": "A deeper realization, conceptual synthesis, or strategic understanding.",
                            "thought": "A general reflection, musing, or personal note."
                        }
                    },
                    "is_actionable": {
                        "type": "noul",
                        "instructions": "Is this entry actionable for product engineering, design, or experimentation?",
                        "criteria": {
                            "true": "Describes a concrete action, problem to solve, feature to build, or hypothesis to test.",
                            "false": "Passive reflection, idle thought, or observation without immediate actionability."
                        }
                    }
                }
            }

            headers = {
                "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
                "Content-Type": "application/json"
            }

            async with httpx.AsyncClient(timeout=10.0) as client:
                res = await client.post("https://openrouter.ai/api/alpha/decisions", json=jev_payload, headers=headers)
                if res.status_code == 200:
                    data = res.json()
                    answers = data.get("answers", {})

                    cat_answer = answers.get("category", {})
                    chosen_cat = cat_answer.get("choice", "thought")
                    confidence = float(cat_answer.get("confidence", 0.0))

                    act_answer = answers.get("is_actionable", {})
                    noul_prob = float(act_answer.get("noul", 0.0))
                    is_actionable = noul_prob >= 0.5

                    valid_categories = {"idea", "problem", "observation", "insight", "thought"}
                    final_cat = chosen_cat if chosen_cat in valid_categories else "thought"

                    return CaptureDecisionResponse(
                        category=final_cat,
                        confidence=confidence,
                        is_actionable=is_actionable,
                        actionable_probability=noul_prob,
                        source="jev",
                        status="success"
                    )
                else:
                    logger.warning(f"JEV API returned status {res.status_code}: {res.text}")
        except Exception as exc:
            logger.error(f"Error calling JEV Decisions API: {exc}", exc_info=True)

    # Resilient fallback if JEV is unreachable or unconfigured
    lower = text.lower()
    cat = "thought"
    if any(k in lower for k in ["what if", "could we", "idea", "feature", "build", "create"]):
        cat = "idea"
    elif any(k in lower for k in ["problem", "issue", "broken", "bug", "error", "fail", "abandon"]):
        cat = "problem"
    elif any(k in lower for k in ["noticed", "observed", "users", "metric", "test shows"]):
        cat = "observation"
    elif any(k in lower for k in ["realized", "pattern", "means", "insight", "implies"]):
        cat = "insight"

    is_act = cat in ["idea", "problem"]
    return CaptureDecisionResponse(
        category=cat,
        confidence=0.5,
        is_actionable=is_act,
        actionable_probability=0.75 if is_act else 0.15,
        source="heuristic_fallback",
        status="success"
    )

@app.post("/api/chat", response_model=ChatResponse)
async def chat_endpoint(payload: ChatRequest):
    """
    Primary chat endpoint invoked by the React frontend.
    Passes conversation state to LangGraph agent.
    """
    try:
        # Convert incoming conversation history into LangChain message objects
        langchain_messages: List[BaseMessage] = []
        for item in payload.history:
            if item.role == "user":
                langchain_messages.append(build_human_message(item.content, item.images))
            elif item.role == "assistant":
                langchain_messages.append(AIMessage(content=item.content))
        
        # Append the new user prompt (with optional multimodal images)
        langchain_messages.append(build_human_message(payload.message, payload.images))

        # Deterministic 3-tier route resolution
        has_image = bool(payload.images and len(payload.images) > 0)
        routing = await resolve_prompt_route(
            templates=payload.templates,
            mode=payload.mode,
            message=payload.message,
            has_image=has_image,
        )

        # Initial state for LangGraph
        initial_state = {
            "messages": langchain_messages,
            "user_name": payload.user_name or "Priyaranjan",
            "lab_context": payload.lab_context,
            "mode": payload.mode,
            "templates": payload.templates,
            "active_templates": routing.templates,
            "routing_source": routing.routing_source,
            "jev_invoked": routing.jev_invoked,
            "provider": payload.provider,
            "model": payload.model,
        }

        # Execute the LangGraph workflow
        final_state = await jarvis_graph.ainvoke(initial_state)

        # The last message in the graph's state is JARVIS's final response
        last_message = final_state["messages"][-1]
        raw_content = last_message.content if hasattr(last_message, "content") else str(last_message)
        if isinstance(raw_content, list):
            reply_content = "".join(
                part.get("text", "") if isinstance(part, dict) else str(part)
                for part in raw_content
            )
        else:
            reply_content = str(raw_content)

        # Determine current model string
        if payload.model:
            model_name = payload.model
        elif settings.LLM_PROVIDER == "openrouter":
            model_name = settings.OPENROUTER_MODEL
        elif settings.LLM_PROVIDER == "gemini":
            model_name = settings.GEMINI_MODEL
        else:
            model_name = settings.OPENAI_MODEL

        return ChatResponse(
            reply=reply_content,
            provider=payload.provider or settings.LLM_PROVIDER,
            model=model_name,
            routing_source=final_state.get("routing_source") or routing.routing_source,
            active_templates=final_state.get("active_templates") or routing.templates,
            jev_invoked=final_state.get("jev_invoked") if final_state.get("jev_invoked") is not None else routing.jev_invoked,
            status="success",
        )

    except ValueError as val_err:
        logger.warning(f"Configuration or validation error: {val_err}")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(val_err),
        )
    except Exception as exc:
        logger.error(f"Error during agent invocation: {exc}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"JARVIS Agent execution failed: {str(exc)}",
        )

@app.post("/api/chat/stream")
async def chat_stream_endpoint(payload: ChatRequest):
    """
    Streaming chat endpoint using Server-Sent Events (SSE).
    FDE Concept: Token streaming drops TTFT from ~15s to under 1s.
    """
    async def event_generator():
        try:
            langchain_messages: List[BaseMessage] = []
            for item in payload.history:
                if item.role == "user":
                    langchain_messages.append(build_human_message(item.content, item.images))
                elif item.role == "assistant":
                    langchain_messages.append(AIMessage(content=item.content))
            langchain_messages.append(build_human_message(payload.message, payload.images))

            # Deterministic 3-tier route resolution
            has_image = bool(payload.images and len(payload.images) > 0)
            routing = await resolve_prompt_route(
                templates=payload.templates,
                mode=payload.mode,
                message=payload.message,
                has_image=has_image,
            )

            state = {
                "messages": langchain_messages,
                "user_name": payload.user_name or "Priyaranjan",
                "lab_context": payload.lab_context,
                "mode": payload.mode,
                "templates": payload.templates,
                "active_templates": routing.templates,
                "routing_source": routing.routing_source,
                "jev_invoked": routing.jev_invoked,
                "provider": payload.provider,
                "model": payload.model,
            }

            logger.info(
                f"SSE stream route: source={routing.routing_source}, "
                f"templates={routing.templates}, jev_invoked={routing.jev_invoked}"
            )

            # Emit routing metadata event to frontend for minimalistic routing badge
            yield f"data: {json.dumps({'routing': {'source': routing.routing_source, 'templates': routing.templates, 'jev_invoked': routing.jev_invoked}})}\n\n"

            system_msg = build_system_prompt(state, templates=routing.templates)
            conversation = [system_msg] + langchain_messages

            # FDE Concept: Stream agent execution events with clean tool metadata
            tool_emitted = False
            streamed_chars = 0

            try:
                async for event in jarvis_graph.astream_events(state, version="v2"):
                    kind = event.get("event")

                    # Handle Tool Start Event (Emit clean structured tool status, NEVER as a raw token!)
                    if kind == "on_tool_start" and not tool_emitted:
                        tool_name = event.get("name", "web_search")
                        if tool_name in ["tavily_web_search", "web_search"]:
                            tool_emitted = True
                            tool_input = event.get("data", {}).get("input", {})
                            query = ""
                            if isinstance(tool_input, dict):
                                query = tool_input.get("query", "")
                            elif isinstance(tool_input, str):
                                query = tool_input
                            yield f"data: {json.dumps({'tool': {'name': tool_name, 'status': 'searching', 'query': query}})}\n\n"

                    # Handle Tool Completion
                    elif kind == "on_tool_end" and tool_emitted:
                        tool_name = event.get("name", "web_search")
                        if tool_name in ["tavily_web_search", "web_search"]:
                            yield f"data: {json.dumps({'tool': {'name': tool_name, 'status': 'completed'}})}\n\n"

                    # Stream text tokens from LLM
                    elif kind == "on_chat_model_stream":
                        chunk = event.get("data", {}).get("chunk")
                        if chunk and hasattr(chunk, "content"):
                            raw = chunk.content
                            text = (
                                "".join(part.get("text", "") if isinstance(part, dict) else str(part) for part in raw)
                                if isinstance(raw, list)
                                else str(raw)
                            )
                            if text:
                                streamed_chars += len(text)
                                yield f"data: {json.dumps({'token': text})}\n\n"

                    # Backup: If model emitted full content in on_chat_model_end without incremental stream chunks
                    elif kind == "on_chat_model_end":
                        output = event.get("data", {}).get("output")
                        if output and hasattr(output, "content") and streamed_chars == 0:
                            raw = output.content
                            text = (
                                "".join(part.get("text", "") if isinstance(part, dict) else str(part) for part in raw)
                                if isinstance(raw, list)
                                else str(raw)
                            )
                            # Only emit if it's textual content and not tool call schemas
                            if text and not getattr(output, "tool_calls", None):
                                streamed_chars += len(text)
                                yield f"data: {json.dumps({'token': text})}\n\n"

            except Exception as stream_err:
                logger.warning(
                    f"Graph event streaming encountered error ({stream_err}), falling back to direct LLM stream"
                )

            # Safety fallback: If zero characters were streamed through events, invoke graph directly
            if streamed_chars == 0:
                logger.info("astream_events produced 0 characters; invoking graph directly as fallback.")
                final_res = await jarvis_graph.ainvoke(state)
                last_msg = final_res["messages"][-1]
                raw_out = last_msg.content if hasattr(last_msg, "content") else str(last_msg)
                text = (
                    "".join(part.get("text", "") if isinstance(part, dict) else str(part) for part in raw_out)
                    if isinstance(raw_out, list)
                    else str(raw_out)
                )
                if text:
                    yield f"data: {json.dumps({'token': text})}\n\n"

            yield "data: [DONE]\n\n"

        except Exception as exc:
            logger.error(f"Error during streaming: {exc}", exc_info=True)
            yield f"data: {json.dumps({'error': str(exc)})}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("app.main:app", host=settings.HOST, port=settings.PORT, reload=True)
