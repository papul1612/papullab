"""
Unit and Integration Tests for Tavily Search Tool & LangGraph ReAct Integration
FDE Testing Philosophy: Unit test tools in isolation, mock external network I/O,
and verify graph state machine transitions.
"""
import unittest
from unittest.mock import patch, AsyncMock, MagicMock
from langchain_core.messages import HumanMessage, AIMessage, ToolMessage

from app.config import settings
from app.tools.tavily_search import tavily_web_search, TAVILY_API_ENDPOINT
from app.graph.jarvis import jarvis_graph, CORE_TOOLS, assistant_node


class TestTavilySearchTool(unittest.IsolatedAsyncioTestCase):
    async def test_tool_schema_and_metadata(self):
        """Verifies the tool has a proper description and arguments schema for LLM binding."""
        self.assertEqual(tavily_web_search.name, "tavily_web_search")
        self.assertIn("Search the live web", tavily_web_search.description)
        args_schema = tavily_web_search.args_schema.schema()
        self.assertIn("query", args_schema["properties"])
        self.assertIn("max_results", args_schema["properties"])

    async def test_unconfigured_api_key_returns_graceful_notice(self):
        """When TAVILY_API_KEY is empty or placeholder, tool should not crash."""
        with patch.object(settings, "TAVILY_API_KEY", ""):
            result = await tavily_web_search.ainvoke({"query": "AI engineering trends 2026"})
            self.assertIn("Notice: TAVILY_API_KEY is not configured", result)

    async def test_successful_tavily_search_formatting(self):
        """Mocks Tavily API response and validates clean Markdown output with sources."""
        mock_payload = {
            "answer": "LangGraph is a library for building stateful multi-actor applications with LLMs.",
            "results": [
                {
                    "title": "LangGraph Documentation",
                    "url": "https://langchain-ai.github.io/langgraph/",
                    "content": "Build resilient language agents as graphs.",
                },
                {
                    "title": "Tavily Search API",
                    "url": "https://tavily.com",
                    "content": "Search engine built specifically for AI agents.",
                },
            ],
        }

        mock_resp = MagicMock()
        mock_resp.status_code = 200
        mock_resp.json.return_value = mock_payload
        mock_resp.raise_for_status = MagicMock()

        with patch.object(settings, "TAVILY_API_KEY", "tvly-test-mock-key"), \
             patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
            mock_post.return_value = mock_resp

            result = await tavily_web_search.ainvoke({"query": "LangGraph Tavily", "max_results": 2})

            # Check outbound request structure
            mock_post.assert_called_once()
            call_kwargs = mock_post.call_args.kwargs
            self.assertEqual(call_kwargs["json"]["query"], "LangGraph Tavily")
            self.assertEqual(call_kwargs["json"]["max_results"], 2)

            # Check markdown parsing
            self.assertIn("### Web Search Results for: 'LangGraph Tavily'", result)
            self.assertIn("Synthesized Summary:", result)
            self.assertIn("[LangGraph Documentation](https://langchain-ai.github.io/langgraph/)", result)
            self.assertIn("Search engine built specifically for AI agents.", result)

    async def test_401_unauthorized_error_handled_gracefully(self):
        mock_resp = MagicMock()
        mock_resp.status_code = 401
        mock_resp.raise_for_status = MagicMock()

        with patch.object(settings, "TAVILY_API_KEY", "tvly-bad-key"), \
             patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
            mock_post.return_value = mock_resp

            result = await tavily_web_search.ainvoke({"query": "test"})
            self.assertIn("401 Unauthorized", result)

    async def test_429_rate_limit_handled_gracefully(self):
        mock_resp = MagicMock()
        mock_resp.status_code = 429
        mock_resp.raise_for_status = MagicMock()

        with patch.object(settings, "TAVILY_API_KEY", "tvly-quota-exceeded"), \
             patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
            mock_post.return_value = mock_resp

            result = await tavily_web_search.ainvoke({"query": "test"})
            self.assertIn("429 Rate Limit Exceeded", result)


class TestLangGraphToolIntegration(unittest.TestCase):
    def test_core_tools_registered(self):
        tool_names = [t.name for t in CORE_TOOLS]
        self.assertIn("tavily_web_search", tool_names)

    def test_graph_has_tools_node(self):
        nodes = jarvis_graph.nodes
        self.assertIn("assistant", nodes)
        self.assertIn("tools", nodes)


if __name__ == "__main__":
    unittest.main()
