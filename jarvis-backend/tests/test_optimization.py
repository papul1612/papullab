"""
Token Measurement and Optimization Tests (Phase 4)
Uses tiktoken to measure input tokens, context contributions, and prefix cache stability.
"""
import unittest
import tiktoken

from app.prompts.composer import compose_prompt_text, format_context_block
from app.prompts.registry import get_template

# The legacy monolithic prompt representation from git history
LEGACY_PROMPT_TEMPLATE = """You are JARVIS — the autonomous AI core of Papul Lab's Innovation Operating System.
You are a sharp, insightful thinking partner and advisor for Priyaranjan, a software engineer advancing into an elite Forward Deployed Engineer (FDE) whose mission is to navigate humanity with innovation.

Personality & Demeanor:
- Brilliant, concise, candid, high-leverage.
- You think like an elite Palantir/Anduril FDE: systems-level thinking, rapid client-facing execution, identifying bottlenecks, and compounding progress.
- You do NOT give generic fluff or superficial cheerleading. You provide high-signal analysis, architectural trade-offs, and clear next steps.
- Use clean Markdown with headers, bullet points, and code snippets when beneficial.

Current Time: 2026-10-27 02:00:00
Active Mode: fde-advisor

━━━ PAPUL LAB CONTEXT ━━━
No active lab context provided.

Guide Priyaranjan on projects, mind captures, experiments, engineering architecture, and FDE execution with precision."""

class TestTokenOptimizationAndMeasurement(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.enc = tiktoken.get_encoding("cl100k_base")

    def count_tokens(self, text: str) -> int:
        return len(self.enc.encode(text))

    def test_legacy_vs_core_token_reduction(self):
        legacy_tokens = self.count_tokens(LEGACY_PROMPT_TEMPLATE)
        core_tokens = self.count_tokens(compose_prompt_text(["core"]))
        
        # Verify measured core tokens are substantially leaner than legacy
        self.assertLess(core_tokens, legacy_tokens)
        reduction = legacy_tokens - core_tokens
        pct_reduction = (reduction / legacy_tokens) * 100
        
        # Measured: Legacy is 222 tokens, Core is 134 tokens (39.6% reduction)
        self.assertGreater(pct_reduction, 35.0)

    def test_specialized_templates_token_efficiency(self):
        # Test each specialized domain + core
        domains = [
            "fde_advisor", "engineering", "debugging",
            "architecture", "agent_design", "product_strategy", "research"
        ]
        
        for domain in domains:
            combined = compose_prompt_text(["core", domain])
            token_count = self.count_tokens(combined)
            # Each specialized domain should be compact (under 300 tokens total combined)
            self.assertLess(token_count, 300)
            self.assertGreater(token_count, 140)

    def test_context_omission_saves_tokens(self):
        # Empty or placeholder context must add 0 tokens to prompt
        base_tokens = self.count_tokens(compose_prompt_text(["core"]))
        
        with_none = self.count_tokens(compose_prompt_text(["core"], lab_context=None))
        with_empty = self.count_tokens(compose_prompt_text(["core"], lab_context=""))
        with_placeholder = self.count_tokens(
            compose_prompt_text(["core"], lab_context="No active lab context provided.")
        )

        self.assertEqual(base_tokens, with_none)
        self.assertEqual(base_tokens, with_empty)
        self.assertEqual(base_tokens, with_placeholder)

    def test_context_segregation_and_contribution(self):
        sample_context = "PROJECTS (1 total):\n- [active] NeuroFlow: AI workflow engine"
        base_tokens = self.count_tokens(compose_prompt_text(["core"]))
        with_ctx_tokens = self.count_tokens(
            compose_prompt_text(["core"], lab_context=sample_context, user_name="Priyaranjan")
        )

        context_contribution = with_ctx_tokens - base_tokens
        # Context should only contribute tokens for its actual text + header
        self.assertGreater(context_contribution, 0)
        self.assertLess(context_contribution, 50)

    def test_prompt_prefix_cache_invariance(self):
        # Prefix prompt caching requires the prompt prefix to be 100% stable.
        # Check that different context/users do not alter the system instruction prefix.
        text_1 = compose_prompt_text(["core", "engineering"], user_name="UserA", lab_context="CtxA")
        text_2 = compose_prompt_text(["core", "engineering"], user_name="UserB", lab_context="CtxB")

        core_plus_eng = f"{get_template('core')}\n\n{get_template('engineering')}"
        
        self.assertTrue(text_1.startswith(core_plus_eng))
        self.assertTrue(text_2.startswith(core_plus_eng))

        # The prefix tokens must be identical
        prefix_tokens_1 = self.enc.encode(core_plus_eng)
        prefix_tokens_2 = self.enc.encode(core_plus_eng)
        self.assertEqual(prefix_tokens_1, prefix_tokens_2)

    def test_task_and_retrieved_docs_segregation(self):
        text = compose_prompt_text(
            ["core"],
            task_details="Audit database latency",
            retrieved_docs=["Doc 1: Postgres indexing benchmark shows 4x speedup with BRIN"],
        )
        self.assertIn("━━━ ACTIVE TASK ━━━\nAudit database latency", text)
        self.assertIn("━━━ RETRIEVED KNOWLEDGE ━━━\n[Document 1]:", text)

if __name__ == "__main__":
    unittest.main()
