"""
Unit and Integration Tests for JEV Routing Precedence & JARVIS Integration (Phase 3)
"""
import unittest
from unittest.mock import patch, AsyncMock
from fastapi.testclient import TestClient

from app.config import settings
from app.main import app, ChatRequest, ChatResponse
from app.prompts.routing import (
    resolve_prompt_route,
    query_jev_route,
    MODE_TEMPLATE_MAP,
    DEFAULT_MODE_FALLBACK,
    RoutingDecision,
)
from app.graph.jarvis import build_system_prompt
from app.graph.state import JarvisState

class TestRoutingPrecedence(unittest.IsolatedAsyncioTestCase):
    # ── Priority 1: Explicit Template Injection ───────────────────────────────

    async def test_priority_1_exact_templates_preserved(self):
        with patch("app.prompts.routing.query_jev_route") as mock_jev:
            decision = await resolve_prompt_route(
                templates=["core", "engineering", "debugging"],
                mode="architecture",  # Should be ignored due to Priority 1
                message="Please debug my code",
            )
            self.assertEqual(decision.templates, ["core", "engineering", "debugging"])
            self.assertEqual(decision.routing_source, "explicit_templates")
            self.assertFalse(decision.jev_invoked)
            mock_jev.assert_not_called()

    async def test_priority_1_another_sequence_preserved(self):
        with patch("app.prompts.routing.query_jev_route") as mock_jev:
            decision = await resolve_prompt_route(
                templates=["core", "research", "architecture"],
                mode="fde-advisor",  # Should be ignored
                message="Research system design",
            )
            self.assertEqual(decision.templates, ["core", "research", "architecture"])
            self.assertEqual(decision.routing_source, "explicit_templates")
            self.assertFalse(decision.jev_invoked)
            mock_jev.assert_not_called()

    async def test_priority_1_explicit_empty_list_fallback(self):
        # Critical rule: An explicitly supplied empty list must NOT invoke JEV
        with patch("app.prompts.routing.query_jev_route") as mock_jev:
            decision = await resolve_prompt_route(
                templates=[],
                mode="fde-advisor",
                message="Any text",
            )
            self.assertEqual(decision.templates, ["core"])
            self.assertEqual(decision.routing_source, "explicit_templates")
            self.assertFalse(decision.jev_invoked)
            mock_jev.assert_not_called()

    async def test_priority_1_invalid_template_raises_error(self):
        with self.assertRaises(ValueError):
            await resolve_prompt_route(
                templates=["core", "non_existent_specialized_template"],
                mode=None,
                message="test",
            )

    async def test_priority_1_deduplication_preserves_order(self):
        with patch("app.prompts.routing.query_jev_route") as mock_jev:
            decision = await resolve_prompt_route(
                templates=["core", "debugging", "core", "architecture"],
            )
            self.assertEqual(decision.templates, ["core", "debugging", "architecture"])
            self.assertEqual(decision.routing_source, "explicit_templates")
            self.assertFalse(decision.jev_invoked)
            mock_jev.assert_not_called()

    # ── Priority 2: Explicit Mode ─────────────────────────────────────────────

    async def test_priority_2_valid_mode_fde_advisor(self):
        with patch("app.prompts.routing.query_jev_route") as mock_jev:
            decision = await resolve_prompt_route(
                templates=None,
                mode="fde-advisor",
                message="How do I unblock client delivery?",
            )
            self.assertEqual(decision.templates, ["core", "fde_advisor"])
            self.assertEqual(decision.routing_source, "explicit_mode")
            self.assertFalse(decision.jev_invoked)
            mock_jev.assert_not_called()

    async def test_priority_2_valid_mode_engineering(self):
        with patch("app.prompts.routing.query_jev_route") as mock_jev:
            decision = await resolve_prompt_route(
                templates=None,
                mode="engineering",
                message="Refactor this function",
            )
            self.assertEqual(decision.templates, ["core", "engineering"])
            self.assertEqual(decision.routing_source, "explicit_mode")
            self.assertFalse(decision.jev_invoked)
            mock_jev.assert_not_called()

    async def test_priority_2_unsupported_mode_fallback(self):
        with patch("app.prompts.routing.query_jev_route") as mock_jev:
            decision = await resolve_prompt_route(
                templates=None,
                mode="unsupported_quantum_mode",
                message="Hello",
            )
            self.assertEqual(decision.templates, DEFAULT_MODE_FALLBACK)
            self.assertEqual(decision.routing_source, "explicit_mode")
            self.assertFalse(decision.jev_invoked)
            mock_jev.assert_not_called()

    # ── Priority 3: Automatic JEV Routing ─────────────────────────────────────

    async def test_priority_3_triggered_when_both_none(self):
        with patch("app.prompts.routing.query_jev_route", new_callable=AsyncMock) as mock_jev:
            mock_jev.return_value = "debugging"
            decision = await resolve_prompt_route(
                templates=None,
                mode=None,
                message="Why is line 42 throwing a TypeError crash?",
            )
            self.assertEqual(decision.templates, ["core", "debugging"])
            self.assertEqual(decision.routing_source, "jev")
            self.assertTrue(decision.jev_invoked)
            mock_jev.assert_called_once()

    async def test_priority_3_triggered_when_mode_is_auto(self):
        with patch("app.prompts.routing.query_jev_route", new_callable=AsyncMock) as mock_jev:
            mock_jev.return_value = "architecture"
            decision = await resolve_prompt_route(
                templates=None,
                mode="auto",
                message="How should we scale microservices to 100k requests/s?",
            )
            self.assertEqual(decision.templates, ["core", "architecture"])
            self.assertEqual(decision.routing_source, "jev")
            self.assertTrue(decision.jev_invoked)
            mock_jev.assert_called_once()

    async def test_jev_heuristic_fallback_classifications(self):
        # Explicitly disable OpenRouter API key to test the deterministic offline heuristic
        with patch("app.prompts.routing.settings.OPENROUTER_API_KEY", ""):
            self.assertEqual(await query_jev_route("Fix bug and traceback error"), "debugging")
            self.assertEqual(await query_jev_route("Implement new endpoint class"), "engineering")
            self.assertEqual(await query_jev_route("System design and database scale"), "architecture")
            self.assertEqual(await query_jev_route("Multi-agent LangGraph tool calling"), "agent_design")
            self.assertEqual(await query_jev_route("User needs feature priority roadmap"), "product_strategy")
            self.assertEqual(await query_jev_route("Research and compare vector databases"), "research")
            self.assertEqual(await query_jev_route("General query with no keywords"), "fde_advisor")

    async def test_jev_api_payload_and_choice_parsing(self):
        # Tests parsing of the JEV OpenRouter decisions response
        from unittest.mock import MagicMock
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "answers": {
                "route": {
                    "choice": "agent_design",
                    "confidence": 0.95
                }
            }
        }
        with patch("app.prompts.routing.settings.OPENROUTER_API_KEY", "mock_key"):
            with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
                mock_post.return_value = mock_response
                choice = await query_jev_route("Build an autonomous agent with LangGraph")
                self.assertEqual(choice, "agent_design")
                mock_post.assert_called_once()
                call_kwargs = mock_post.call_args[1]
                self.assertEqual(call_kwargs["json"]["model"], settings.JEV_MODEL)
                self.assertIn("route", call_kwargs["json"]["questions"])


class TestJARVISGraphIntegration(unittest.TestCase):
    def test_build_system_prompt_with_active_templates(self):
        state: JarvisState = {
            "messages": [],
            "user_name": "Priyaranjan",
            "lab_context": "OKR 1 active.",
            "active_templates": ["core", "debugging"],
        }
        sys_msg = build_system_prompt(state)
        self.assertIn("You are JARVIS", sys_msg.content)
        self.assertIn("Defect Investigation & Root-Cause Analysis", sys_msg.content)
        self.assertIn("Operating Partner: Priyaranjan", sys_msg.content)


class TestFastAPISchemasAndEndpoints(unittest.TestCase):
    def test_chat_request_schema_supports_templates(self):
        req = ChatRequest(
            message="Hello",
            templates=["core", "engineering"],
        )
        self.assertEqual(req.templates, ["core", "engineering"])
        self.assertIsNone(req.mode)

    def test_chat_response_schema_contains_routing_metadata(self):
        res = ChatResponse(
            reply="Analysis complete.",
            provider="openrouter",
            model="openrouter/auto",
            routing_source="explicit_templates",
            active_templates=["core", "engineering"],
            jev_invoked=False,
        )
        self.assertEqual(res.routing_source, "explicit_templates")
        self.assertEqual(res.active_templates, ["core", "engineering"])
        self.assertFalse(res.jev_invoked)

if __name__ == "__main__":
    unittest.main()
