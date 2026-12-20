import tempfile
import unittest
from pathlib import Path

from sentinel_agents import OllamaClient, _json_object, _normalise_agent_result, _redact_sensitive, _safe_text
from sentinel_settings import SentinelSettings


class SentinelAgentUnitTests(unittest.TestCase):
    def test_ollama_client_accepts_localhost(self):
        client = OllamaClient("http://127.0.0.1:11434", "qwen2.5:3b")
        self.assertEqual(client.model, "qwen2.5:3b")

    def test_ollama_client_rejects_remote_host(self):
        with self.assertRaises(ValueError):
            OllamaClient("http://example.com:11434", "qwen2.5:3b")

    def test_json_parser_returns_object(self):
        self.assertEqual(_json_object('{"summary":"ok"}'), {"summary": "ok"})

    def test_json_parser_handles_invalid_output(self):
        result = _json_object("not-json")
        self.assertIn("parse_warning", result)

    def test_packet_excerpt_redacts_common_credentials(self):
        excerpt = (
            "Authorization: Bearer abc123\\n"
            "Cookie: session=xyz\\n"
            "password=hunter2&token=secret-token "
            '{"api_key":"key-value"}'
        )
        redacted = _redact_sensitive(excerpt)
        for secret in ("abc123", "session=xyz", "hunter2", "secret-token", "key-value"):
            self.assertNotIn(secret, redacted)
        self.assertIn("[REDACTED]", redacted)

    def test_safe_text_is_bounded(self):
        self.assertEqual(_safe_text("abcdef", 3), "abc")

    def test_settings_default_to_ai_disabled(self):
        with tempfile.TemporaryDirectory() as directory:
            settings = SentinelSettings(str(Path(directory) / "settings.json"))
            self.assertFalse(settings.get()["ai_enabled"])
            self.assertEqual(settings.get()["ollama_model"], "qwen2.5:3b")

    def test_settings_reject_remote_ollama_endpoint(self):
        with tempfile.TemporaryDirectory() as directory:
            settings = SentinelSettings(str(Path(directory) / "settings.json"))
            settings.update({"ollama_base_url": "http://example.com:11434"})
            self.assertEqual(settings.get()["ollama_base_url"], "http://127.0.0.1:11434")

    def test_settings_reject_ollama_url_credentials(self):
        with tempfile.TemporaryDirectory() as directory:
            settings = SentinelSettings(str(Path(directory) / "settings.json"))
            settings.update({"ollama_base_url": "http://user:pass@127.0.0.1:11434"})
            self.assertEqual(settings.get()["ollama_base_url"], "http://127.0.0.1:11434")

    def test_settings_persist_local_ollama_url(self):
        with tempfile.TemporaryDirectory() as directory:
            settings = SentinelSettings(str(Path(directory) / "settings.json"))
            settings.update({"ollama_base_url": "http://127.0.0.1:11434"})
            self.assertEqual(settings.get()["ollama_base_url"], "http://127.0.0.1:11434")

    def test_model_output_is_normalised_and_bounded(self):
        result = _normalise_agent_result({
            "summary": "x" * 2000,
            "findings": ["y" * 500, {"untrusted": "object"}],
            "confidence": 900,
            "recommended_next_steps": "not-a-list",
            "evidence_gaps": ["gap"],
        })
        self.assertEqual(len(result["summary"]), 700)
        self.assertEqual(result["findings"], ["y" * 300])
        self.assertEqual(result["confidence"], 100)
        self.assertEqual(result["recommended_next_steps"], [])
        self.assertEqual(result["evidence_gaps"], ["gap"])

    def test_model_response_action_is_allowlisted(self):
        result = _normalise_agent_result({"action": "RUN_SHELL", "confidence": True})
        self.assertEqual(result["action"], "HUMAN_REVIEW")
        self.assertEqual(result["confidence"], 0)

    def test_worker_health_is_available(self):
        orchestrator = __import__("sentinel_agents").SentinelAgentOrchestrator(lambda: {})
        try:
            health = orchestrator.health()
            self.assertIn("running", health)
            self.assertIn("queue_depth", health)
            self.assertEqual(health["queue_capacity"], 100)
        finally:
            orchestrator.stop()

    def test_model_health_starts_unknown_and_tracks_success(self):
        orchestrator = __import__("sentinel_agents").SentinelAgentOrchestrator(lambda: {})
        try:
            self.assertEqual(orchestrator.health()["model_status"], "unknown")
            orchestrator._set_model_state("available")
            health = orchestrator.health()
            self.assertEqual(health["model_status"], "available")
            self.assertIsNotNone(health["model_last_success"])
            orchestrator._set_model_state("unavailable", "connection refused")
            health = orchestrator.health()
            self.assertEqual(health["model_status"], "unavailable")
            self.assertEqual(health["model_last_error"], "connection refused")
        finally:
            orchestrator.stop()

    def test_progress_callback_receives_safe_event(self):
        events = []
        orchestrator = __import__("sentinel_agents").SentinelAgentOrchestrator(
            lambda: {}, progress_callback=events.append
        )
        try:
            orchestrator._emit_progress(
                {"investigation_id": "test-1", "source_ip": "192.0.2.10",
                 "severity": "HIGH", "category": "SQLi"},
                "Alert Triage Agent", "started", "Analysing telemetry"
            )
        finally:
            orchestrator.stop()
        self.assertEqual(len(events), 1)
        self.assertEqual(events[0]["investigation_id"], "test-1")
        self.assertEqual(events[0]["status"], "started")
        self.assertEqual(events[0]["agent"], "Alert Triage Agent")


if __name__ == "__main__":
    unittest.main()
