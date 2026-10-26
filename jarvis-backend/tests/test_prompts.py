"""
Unit tests for JARVIS Modular Prompt Infrastructure (Phase 1)
"""
import unittest
from langchain_core.messages import SystemMessage, HumanMessage
from langchain_core.prompts import ChatPromptTemplate

from app.prompts.registry import (
    SUPPORTED_TEMPLATES,
    CORE_PROMPT,
    get_template,
    register_template,
    list_templates,
    is_valid_template,
)
from app.prompts.composer import (
    compose_prompt_text,
    compose_system_message,
    compose_chat_prompt_template,
    deduplicate_templates,
    validate_templates,
    format_context_block,
    DEFAULT_FALLBACK_TEMPLATES,
)

class TestPromptRegistry(unittest.TestCase):
    def test_all_canonical_templates_supported(self):
        expected_templates = {
            "core",
            "fde_advisor",
            "engineering",
            "debugging",
            "architecture",
            "agent_design",
            "product_strategy",
            "research",
        }
        self.assertEqual(SUPPORTED_TEMPLATES, expected_templates)
        self.assertEqual(list_templates(), sorted(expected_templates))

    def test_get_core_template(self):
        content = get_template("core")
        self.assertIn("You are JARVIS", content)
        self.assertIn("PapulLab's Innovation Operating System", content)
        self.assertIn("Foundational Principles", content)
        self.assertIn("Distinguish verified facts, assumptions", content.replace("Explicitly distinguish", "Distinguish"))

    def test_case_insensitive_lookup(self):
        self.assertEqual(get_template("CORE"), get_template("core"))
        self.assertEqual(get_template("  Engineering  "), get_template("engineering"))

    def test_invalid_template_name_raises_value_error(self):
        with self.assertRaises(ValueError) as ctx:
            get_template("non_existent_template")
        self.assertIn("Unknown prompt template", str(ctx.exception))

    def test_register_template_disallows_unsupported_key(self):
        with self.assertRaises(ValueError) as ctx:
            register_template("unauthorized_key", "Some prompt text")
        self.assertIn("Only the 8 canonical templates are permitted", str(ctx.exception))

    def test_register_template_disallows_empty_content(self):
        with self.assertRaises(ValueError):
            register_template("core", "   ")

    def test_is_valid_template(self):
        self.assertTrue(is_valid_template("core"))
        self.assertTrue(is_valid_template("engineering"))
        self.assertFalse(is_valid_template("random_name"))
        self.assertFalse(is_valid_template(123))  # type: ignore


class TestPromptComposer(unittest.TestCase):
    def test_deduplicate_templates_preserves_order(self):
        raw = ["core", "engineering", "core", "debugging", "engineering"]
        deduped = deduplicate_templates(raw)
        self.assertEqual(deduped, ["core", "engineering", "debugging"])

    def test_validate_templates_success(self):
        validated = validate_templates(["core", "fde_advisor"])
        self.assertEqual(validated, ["core", "fde_advisor"])

    def test_validate_templates_failure(self):
        with self.assertRaises(ValueError) as ctx:
            validate_templates(["core", "bogus_template"])
        self.assertIn("Unknown prompt template 'bogus_template'", str(ctx.exception))

    def test_composer_empty_list_fallback(self):
        # Explicit empty list must fall back to DEFAULT_FALLBACK_TEMPLATES (["core"])
        prompt_text = compose_prompt_text([])
        self.assertEqual(prompt_text, CORE_PROMPT)

    def test_composer_preserves_explicit_order(self):
        order_1 = ["core", "engineering", "debugging"]
        text_1 = compose_prompt_text(order_1)
        
        pos_core = text_1.find("You are JARVIS")
        pos_eng = text_1.find("[Domain: Software Development & Engineering]")
        pos_debug = text_1.find("[Domain: Defect Investigation & Root-Cause Analysis]")
        
        self.assertTrue(pos_core < pos_eng < pos_debug)

        order_2 = ["core", "debugging", "engineering"]
        text_2 = compose_prompt_text(order_2)
        pos_core_2 = text_2.find("You are JARVIS")
        pos_debug_2 = text_2.find("[Domain: Defect Investigation & Root-Cause Analysis]")
        pos_eng_2 = text_2.find("[Domain: Software Development & Engineering]")
        self.assertTrue(pos_core_2 < pos_debug_2 < pos_eng_2)

    def test_all_eight_templates_have_specialized_content(self):
        # 1. core
        core = get_template("core")
        self.assertIn("Foundational Principles", core)
        self.assertIn("distinguish verified facts", core.lower())
        self.assertIn("never fabricate", core.lower())

        # 2. fde_advisor
        fde = get_template("fde_advisor")
        self.assertIn("Forward Deployed Engineering", fde)
        self.assertIn("Operational Problem-Solving", fde)
        self.assertIn("Bottleneck Identification", fde)
        self.assertIn("Pragmatic Execution", fde)

        # 3. engineering
        eng = get_template("engineering")
        self.assertIn("Software Development & Engineering", eng)
        self.assertIn("Implementation Rigor", eng)
        self.assertIn("Avoid unnecessary refactoring", eng)

        # 4. debugging
        debug = get_template("debugging")
        self.assertIn("Defect Investigation & Root-Cause Analysis", debug)
        self.assertIn("Never present an unverified hypothesis as a confirmed root cause", debug)
        self.assertIn("Minimal Remediation", debug)

        # 5. architecture
        arch = get_template("architecture")
        self.assertIn("System Design & Technical Architecture", arch)
        self.assertIn("Component Boundaries", arch)
        self.assertIn("Prefer the simplest architecture", arch)

        # 6. agent_design
        agent = get_template("agent_design")
        self.assertIn("AI Agents & Agentic Systems", agent)
        self.assertIn("Do not recommend multi-agent systems when a deterministic function", agent)
        self.assertIn("Boundaries & Governance", agent)

        # 7. product_strategy
        prod = get_template("product_strategy")
        self.assertIn("Product Strategy & Discovery", prod)
        self.assertIn("Distinguish interesting features from validated customer needs", prod)
        self.assertIn("Evidence-Based Prioritization", prod)

        # 8. research
        res = get_template("research")
        self.assertIn("Evidence-Driven Research & Knowledge Synthesis", res)
        self.assertIn("Question Decomposition", res)
        self.assertIn("Never fabricate sources, citations", res)
        self.assertIn("never claim external research was performed when it was not", res.lower())

    def test_multi_template_composition(self):
        composed = compose_prompt_text(["core", "fde_advisor", "architecture"])
        self.assertIn("You are JARVIS", composed)
        self.assertIn("Forward Deployed Engineering", composed)
        self.assertIn("System Design & Technical Architecture", composed)
        self.assertNotIn("AI Agents & Agentic Systems", composed)

    def test_context_segregation_and_formatting(self):
        # 1. Without context
        text_no_ctx = compose_prompt_text(["core"])
        self.assertNotIn("Operating Partner", text_no_ctx)
        self.assertNotIn("PAPUL LAB CONTEXT", text_no_ctx)

        # 2. With user_name and valid lab_context
        text_with_ctx = compose_prompt_text(
            ["core"],
            user_name="Priyaranjan",
            lab_context="Project 1: NeuroFlow is active."
        )
        self.assertIn("Operating Partner: Priyaranjan", text_with_ctx)
        self.assertIn("━━━ PAPUL LAB CONTEXT ━━━\nProject 1: NeuroFlow is active.", text_with_ctx)

        # Context must come AFTER the core static prompt (for prompt caching optimization)
        core_pos = text_with_ctx.find("You are JARVIS")
        ctx_pos = text_with_ctx.find("Operating Partner: Priyaranjan")
        self.assertTrue(core_pos < ctx_pos)

    def test_context_ignores_placeholder_text(self):
        text = compose_prompt_text(["core"], lab_context="No active lab context provided.")
        self.assertNotIn("PAPUL LAB CONTEXT", text)

    def test_compose_system_message(self):
        msg = compose_system_message(["core"], user_name="Priyaranjan")
        self.assertIsInstance(msg, SystemMessage)
        self.assertIn("You are JARVIS", msg.content)
        self.assertIn("Operating Partner: Priyaranjan", msg.content)

    def test_compose_chat_prompt_template(self):
        prompt_tmpl = compose_chat_prompt_template(["core"], user_name="Priyaranjan")
        self.assertIsInstance(prompt_tmpl, ChatPromptTemplate)
        
        # Format with conversation messages
        messages = [HumanMessage(content="Hello JARVIS")]
        formatted = prompt_tmpl.format_messages(messages=messages)
        
        self.assertEqual(len(formatted), 2)
        self.assertIsInstance(formatted[0], SystemMessage)
        self.assertIsInstance(formatted[1], HumanMessage)
        self.assertEqual(formatted[1].content, "Hello JARVIS")

if __name__ == "__main__":
    unittest.main()
