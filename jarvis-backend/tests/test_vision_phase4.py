"""
Phase 4 Vision Architecture & Multimodal Test Bench
Validates:
1. Multimodal message payload construction (build_human_message)
2. Normalization of raw base64 & data URLs
3. Multi-turn vision state preservation in LangGraph
4. JEV routing with visual context (has_image=True)
5. Offline heuristic fallback for architectural diagrams
"""
import unittest
from unittest.mock import patch, AsyncMock
from langchain_core.messages import HumanMessage, AIMessage

from app.config import settings
from app.main import build_human_message, ChatRequest
from app.prompts.routing import query_jev_route, resolve_prompt_route
from app.graph.jarvis import build_system_prompt
from app.graph.state import JarvisState


def run_coro(coro):
    """Executes a coroutine that completes synchronously without requiring loopback socket event loop."""
    try:
        coro.send(None)
    except StopIteration as e:
        return e.value
    raise RuntimeError("Coroutine did not finish synchronously")


class TestPhase4VisionMultimodal(unittest.TestCase):

    def test_text_only_message_construction(self):
        """Single text prompt should produce simple string HumanMessage."""
        msg = build_human_message("What is an FDE?")
        self.assertIsInstance(msg, HumanMessage)
        self.assertEqual(msg.content, "What is an FDE?")

    def test_multimodal_message_with_data_url(self):
        """Image with proper data: URI scheme creates standard LangChain content blocks."""
        data_url = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
        msg = build_human_message("Analyze this architecture topology", [data_url])
        
        self.assertIsInstance(msg, HumanMessage)
        self.assertIsInstance(msg.content, list)
        self.assertEqual(len(msg.content), 2)
        
        # Verify text block
        self.assertEqual(msg.content[0]["type"], "text")
        self.assertEqual(msg.content[0]["text"], "Analyze this architecture topology")
        
        # Verify image block
        self.assertEqual(msg.content[1]["type"], "image_url")
        self.assertEqual(msg.content[1]["image_url"]["url"], data_url)

    def test_raw_base64_auto_normalization(self):
        """Raw base64 without prefix is automatically normalized with data:image/jpeg;base64,"""
        raw_b64 = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII="
        msg = build_human_message("Inspect diagram", [raw_b64])
        
        self.assertIsInstance(msg.content, list)
        img_url = msg.content[1]["image_url"]["url"]
        self.assertTrue(img_url.startswith("data:image/jpeg;base64,"))
        self.assertIn(raw_b64, img_url)

    def test_multi_image_support(self):
        """Multiple images attached to a single prompt are all included as content blocks."""
        img1 = "data:image/jpeg;base64,AAAA"
        img2 = "data:image/png;base64,BBBB"
        msg = build_human_message("Compare these two topologies", [img1, img2])
        
        self.assertIsInstance(msg.content, list)
        self.assertEqual(len(msg.content), 3) # 1 text + 2 images
        self.assertEqual(msg.content[1]["image_url"]["url"], img1)
        self.assertEqual(msg.content[2]["image_url"]["url"], img2)

    def test_jev_routing_with_visual_context_flag(self):
        """When has_image=True, JEV selects domain based on user intent and visual context across all 7 personas."""
        with patch.object(settings, "OPENROUTER_API_KEY", ""):
            # Debugging
            self.assertEqual(
                run_coro(query_jev_route("Why did this exception crash?", has_image=True)),
                "debugging"
            )
            # Engineering
            self.assertEqual(
                run_coro(query_jev_route("Implement this component from the screenshot", has_image=True)),
                "engineering"
            )
            # Research
            self.assertEqual(
                run_coro(query_jev_route("Compare these benchmark latency numbers", has_image=True)),
                "research"
            )
            # Product Strategy
            self.assertEqual(
                run_coro(query_jev_route("Review wireframe and prioritize features", has_image=True)),
                "product_strategy"
            )
            # Agent Design
            self.assertEqual(
                run_coro(query_jev_route("Analyze this LangGraph multi-agent flow", has_image=True)),
                "agent_design"
            )
            # Architecture
            self.assertEqual(
                run_coro(query_jev_route("Check this topology and bottlenecks", has_image=True)),
                "architecture"
            )
            # General / Unclassified
            self.assertEqual(
                run_coro(query_jev_route("What is this?", has_image=True)),
                "fde_advisor"
            )

    def test_jev_diagram_keywords_heuristic(self):
        """Keywords such as diagram, flowchart, topology, pipeline trigger architecture route."""
        with patch.object(settings, "OPENROUTER_API_KEY", ""):
            self.assertEqual(run_coro(query_jev_route("Review this microservices flowchart")), "architecture")
            self.assertEqual(run_coro(query_jev_route("Here is our deployment pipeline")), "architecture")
            self.assertEqual(run_coro(query_jev_route("Show me the database mermaid diagram")), "architecture")

    def test_resolve_prompt_route_propagates_has_image(self):
        """resolve_prompt_route forwards has_image into query_jev_route."""
        with patch.object(settings, "OPENROUTER_API_KEY", ""):
            decision = run_coro(resolve_prompt_route(
                templates=None,
                mode=None,
                message="Look at this diagram",
                has_image=True
            ))
            self.assertEqual(decision.templates, ["core", "architecture"])
            self.assertTrue(decision.jev_invoked)

    def test_multi_turn_history_preserves_vision_context(self):
        """
        Multi-turn state test:
        Turn 1: HumanMessage with image + text
        Turn 1 Response: AIMessage with analysis
        Turn 2: HumanMessage with text only ('What about latency between A and B?')
        Verifies that state.messages holds both Turn 1 image and Turn 2 follow-up.
        """
        turn1_human = build_human_message("Evaluate this architecture diagram", ["data:image/png;base64,mockimg"])
        turn1_ai = AIMessage(content="Here is the architecture breakdown with API Gateway and Auth Service.")
        turn2_human = build_human_message("What is the single point of failure?")

        history = [turn1_human, turn1_ai, turn2_human]
        state: JarvisState = {
            "messages": history,
            "user_name": "Priyaranjan",
            "lab_context": "OKR 1",
            "active_templates": ["core", "architecture"],
        }

        # Check that Turn 1 contains the multimodal blocks
        self.assertIsInstance(state["messages"][0].content, list)
        self.assertEqual(state["messages"][0].content[1]["type"], "image_url")
        
        # Check that Turn 2 is pure text follow-up
        self.assertIsInstance(state["messages"][2].content, str)
        self.assertEqual(state["messages"][2].content, "What is the single point of failure?")

        # Check system prompt generation
        sys_msg = build_system_prompt(state)
        self.assertIn("System Design & Technical Architecture", sys_msg.content)
        self.assertIn("Priyaranjan", sys_msg.content)


if __name__ == "__main__":
    unittest.main()
