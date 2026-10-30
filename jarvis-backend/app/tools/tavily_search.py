"""
Tavily Web Search Tool — Papul Lab JARVIS
FDE Concept: Production Tool Integration with Graceful Degradation & Zero Extra Dependencies

Uses Tavily's AI-native search endpoint (https://api.tavily.com/search) via async httpx.
Designed for autonomous LLM agents requiring real-time facts, documentation, and external research.
"""
import logging
from typing import Optional
import httpx
from langchain_core.tools import tool

from app.config import settings

logger = logging.getLogger("jarvis.tools.tavily")

TAVILY_API_ENDPOINT = "https://api.tavily.com/search"


@tool
async def tavily_web_search(query: str, max_results: int = 5) -> str:
    """
    Search the live web using Tavily's AI search engine.
    Use this tool whenever you need up-to-date facts, current events, recent documentation,
    external technical benchmarks, real-time news, or external website information.

    Args:
        query: The specific search query string.
        max_results: The maximum number of results to retrieve (default: 5, max: 10).

    Returns:
        A formatted markdown summary of top search results with titles, source URLs, and snippet contents.
    """
    api_key = (settings.TAVILY_API_KEY or "").strip()

    # Guard: Check for missing or placeholder credentials
    if not api_key or api_key in ("your_tavily_key_here", "tvly-placeholder_key_here"):
        logger.warning("Tavily web search called, but TAVILY_API_KEY is not configured.")
        return (
            "[Notice: TAVILY_API_KEY is not configured in backend .env. "
            "Please provide a Tavily API key from https://tavily.com to enable real-time web search.]"
        )

    headers = {
        "Authorization": f"Bearer {api_key}",
        "Content-Type": "application/json",
    }

    # Bounded parameter sanitization
    clamped_results = min(max(1, int(max_results)), 10)
    payload = {
        "query": query.strip(),
        "search_depth": "basic",
        "max_results": clamped_results,
        "include_answer": True,
        "include_raw_content": False,
    }

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(TAVILY_API_ENDPOINT, json=payload, headers=headers)

            if response.status_code == 401:
                return (
                    "[Tavily Search Error: 401 Unauthorized. The provided TAVILY_API_KEY is invalid or expired.]"
                )
            if response.status_code == 429:
                return (
                    "[Tavily Search Error: 429 Rate Limit Exceeded. Quota or throughput limit reached on Tavily API.]"
                )

            response.raise_for_status()
            data = response.json()

            results = data.get("results", [])
            direct_answer = data.get("answer")

            if not results and not direct_answer:
                return f"No relevant web search results found for: '{query}'"

            # Format search output cleanly for LLM ingestion
            lines = [f"### Web Search Results for: '{query}'\n"]
            if direct_answer:
                lines.append(f"**Synthesized Summary:** {direct_answer}\n")

            for idx, res in enumerate(results, start=1):
                title = res.get("title", "Untitled").strip()
                url = res.get("url", "").strip()
                content = res.get("content", "").strip()
                lines.append(f"{idx}. **[{title}]({url})**\n   {content}\n")

            return "\n".join(lines).strip()

    except httpx.TimeoutException:
        logger.warning(f"Tavily search request timed out for query '{query}'")
        return f"[Tavily Search Error: Request timed out after 15 seconds while searching for '{query}']"
    except httpx.HTTPStatusError as http_err:
        logger.error(f"Tavily HTTP error: {http_err}", exc_info=True)
        return f"[Tavily Search Error: HTTP {http_err.response.status_code} - {http_err.response.text}]"
    except Exception as exc:
        logger.error(f"Unexpected error in Tavily web search: {exc}", exc_info=True)
        return f"[Tavily Search Error: Unexpected failure during search execution: {str(exc)}]"
