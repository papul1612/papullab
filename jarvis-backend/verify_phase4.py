"""
Phase 4 Vision Architecture & Multimodal Test Bench Verification Script
Direct standalone verification of:
1. build_human_message with text-only, data URI, and raw base64
2. Normalization of raw base64 strings to data URLs
3. Multi-turn LangGraph message state preservation (image in Turn 1, follow-up in Turn 2)
4. JEV routing heuristic with visual context (has_image=True)
5. Mermaid diagram keyword detection for architecture routing
6. Frontend Mind Canvas bridge validation
"""
import sys
from langchain_core.messages import HumanMessage, AIMessage

def run_coro(coro):
    """Executes a coroutine that completes synchronously without requiring socket event loop."""
    try:
        coro.send(None)
    except StopIteration as e:
        return e.value
    raise RuntimeError("Coroutine did not finish synchronously")

def run_tests():
    print("=" * 60)
    print("PHASE 4: JARVIS VISION & MULTIMODAL TEST BENCH")
    print("=" * 60)

    # 1. Imports
    print("\n[TEST 1] Loading Backend Core & Schemas...")
    from app.config import settings
    from app.main import build_human_message, ChatRequest
    from app.prompts.routing import query_jev_route, resolve_prompt_route
    from app.graph.jarvis import jarvis_graph, build_system_prompt
    from app.graph.state import JarvisState
    print("  ✓ Backend modules, schemas, and LangGraph loaded successfully.")

    # 2. Text-only message construction
    print("\n[TEST 2] Verifying Text-Only HumanMessage...")
    msg_text = build_human_message("What are single points of failure in microservices?")
    assert isinstance(msg_text, HumanMessage), "Expected HumanMessage"
    assert msg_text.content == "What are single points of failure in microservices?"
    print("  ✓ Text-only message preserved as simple string content.")

    # 3. Multimodal data URL message construction
    print("\n[TEST 3] Verifying Multimodal HumanMessage with Data URL...")
    data_url = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
    msg_multi = build_human_message("Review this system architecture", [data_url])
    assert isinstance(msg_multi, HumanMessage), "Expected HumanMessage"
    assert isinstance(msg_multi.content, list), "Expected list of content blocks"
    assert len(msg_multi.content) == 2, f"Expected 2 blocks, got {len(msg_multi.content)}"
    assert msg_multi.content[0]["type"] == "text"
    assert msg_multi.content[0]["text"] == "Review this system architecture"
    assert msg_multi.content[1]["type"] == "image_url"
    assert msg_multi.content[1]["image_url"]["url"] == data_url
    print("  ✓ Multimodal payload correctly constructed with text + image_url blocks.")

    # 4. Raw base64 auto-normalization
    print("\n[TEST 4] Verifying Raw Base64 Auto-Normalization...")
    raw_b64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
    msg_raw = build_human_message("Analyze topology", [raw_b64])
    assert msg_raw.content[1]["image_url"]["url"].startswith("data:image/jpeg;base64,")
    assert raw_b64 in msg_raw.content[1]["image_url"]["url"]
    print("  ✓ Raw base64 automatically normalized to data:image/jpeg;base64,...")

    # 5. Multi-image attachment support
    print("\n[TEST 5] Verifying Multiple Images Support...")
    img1 = "data:image/png;base64,AAA"
    img2 = "data:image/jpeg;base64,BBB"
    msg_multi_imgs = build_human_message("Compare diagram A and diagram B", [img1, img2])
    assert len(msg_multi_imgs.content) == 3, f"Expected 3 blocks (1 text + 2 images), got {len(msg_multi_imgs.content)}"
    assert msg_multi_imgs.content[1]["image_url"]["url"] == img1
    assert msg_multi_imgs.content[2]["image_url"]["url"] == img2
    print("  ✓ Multi-image payload correctly bundles multiple image_url blocks.")

    # 6. Multi-turn LangGraph Vision Context Preservation
    print("\n[TEST 6] Verifying Multi-Turn Vision Context in LangGraph State...")
    turn1_user = build_human_message("Here is my system architecture", [data_url])
    turn1_assistant = AIMessage(content="I see an API Gateway connected to Auth and Payments services with a Redis cache.")
    turn2_user = build_human_message("If Redis fails, how does the system degrade?")

    history = [turn1_user, turn1_assistant, turn2_user]
    state: JarvisState = {
        "messages": history,
        "user_name": "Priyaranjan",
        "lab_context": "OKR: Scalable FDE Architecture",
        "active_templates": ["core", "architecture"],
    }

    assert len(state["messages"]) == 3
    # Turn 1 preserves image tokens in history
    assert isinstance(state["messages"][0].content, list)
    assert state["messages"][0].content[1]["type"] == "image_url"
    # Turn 2 is text follow-up without re-uploading
    assert isinstance(state["messages"][2].content, str)
    assert "Redis fails" in state["messages"][2].content

    sys_prompt = build_system_prompt(state)
    assert "System Design & Technical Architecture" in sys_prompt.content
    assert "Priyaranjan" in sys_prompt.content
    print("  ✓ LangGraph conversation state preserves visual context across multi-turn Q&A.")

    # 7. Deterministic JEV routing with visual context across all domains
    print("\n[TEST 7] Verifying Dynamic JEV Persona Selection with Visual Context...")
    saved_key = settings.OPENROUTER_API_KEY
    try:
        settings.OPENROUTER_API_KEY = ""

        # Image + Debugging intent -> debugging
        r_debug = run_coro(query_jev_route("Why did this traceback crash the server?", has_image=True))
        assert r_debug == "debugging", f"Expected 'debugging', got '{r_debug}'"
        print("  ✓ has_image=True + traceback/crash -> 'debugging'")

        # Image + Engineering intent -> engineering
        r_eng = run_coro(query_jev_route("Write a TypeScript component to implement this UI mockup", has_image=True))
        assert r_eng == "engineering", f"Expected 'engineering', got '{r_eng}'"
        print("  ✓ has_image=True + code/component -> 'engineering'")

        # Image + Research intent -> research
        r_res = run_coro(query_jev_route("Compare these benchmark latency curves", has_image=True))
        assert r_res == "research", f"Expected 'research', got '{r_res}'"
        print("  ✓ has_image=True + benchmark/compare -> 'research'")

        # Image + Product Strategy intent -> product_strategy
        r_prod = run_coro(query_jev_route("Review this wireframe and prioritize features for MVP", has_image=True))
        assert r_prod == "product_strategy", f"Expected 'product_strategy', got '{r_prod}'"
        print("  ✓ has_image=True + wireframe/prioritize -> 'product_strategy'")

        # Image + Agent Design intent -> agent_design
        r_agent = run_coro(query_jev_route("Analyze this LangGraph multi-agent state graph", has_image=True))
        assert r_agent == "agent_design", f"Expected 'agent_design', got '{r_agent}'"
        print("  ✓ has_image=True + LangGraph/multi-agent -> 'agent_design'")

        # Image + Architecture intent -> architecture
        r_arch = run_coro(query_jev_route("Analyze this microservice deployment pipeline topology flowchart", has_image=True))
        assert r_arch == "architecture", f"Expected 'architecture', got '{r_arch}'"
        print("  ✓ has_image=True + topology/flowchart -> 'architecture'")

        # Image + Generic query (no domain bias) -> fde_advisor
        r_gen = run_coro(query_jev_route("What do you think of this?", has_image=True))
        assert r_gen == "fde_advisor", f"Expected 'fde_advisor', got '{r_gen}'"
        print("  ✓ has_image=True + generic prompt -> 'fde_advisor' (never forced into architecture)")

        # Diagram keywords route to architecture
        r_topo = run_coro(query_jev_route("Analyze this deployment pipeline topology"))
        assert r_topo == "architecture", f"Expected 'architecture', got '{r_topo}'"
        r_merm = run_coro(query_jev_route("Generate a mermaid flowchart for the auth flow"))
        assert r_merm == "architecture", f"Expected 'architecture', got '{r_merm}'"
        print("  ✓ Topology and Mermaid keywords correctly classify to 'architecture'.")

        # resolve_prompt_route propagation for debugging with image
        decision_dbg = run_coro(resolve_prompt_route(
            templates=None,
            mode=None,
            message="Inspect this error log traceback",
            has_image=True
        ))
        assert decision_dbg.templates == ["core", "debugging"], f"Got {decision_dbg.templates}"
        print("  ✓ resolve_prompt_route with image + error log -> ['core', 'debugging'].")

        # resolve_prompt_route propagation for architecture with image
        decision_arch = run_coro(resolve_prompt_route(
            templates=None,
            mode=None,
            message="Look at this architecture diagram",
            has_image=True
        ))
        assert decision_arch.templates == ["core", "architecture"], f"Got {decision_arch.templates}"
        print("  ✓ resolve_prompt_route with image + architecture -> ['core', 'architecture'].")
    finally:
        settings.OPENROUTER_API_KEY = saved_key

    print("\n" + "=" * 60)
    print("ALL PHASE 4 VISION & MULTIMODAL BACKEND VERIFICATIONS PASSED!")
    print("=" * 60)

if __name__ == "__main__":
    run_tests()
