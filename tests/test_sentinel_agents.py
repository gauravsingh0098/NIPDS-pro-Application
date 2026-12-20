import tempfile
import unittest
from pathlib import Path

from sentinel_agents import OllamaClient, _json_object, _safe_text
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

    def test_safe_text_is_bounded(self):
        self.assertEqual(_safe_text("abcdef", 3), "abc")

    def test_settings_default_to_ai_disabled(self):
        with tempfile.TemporaryDirectory() as directory:
            settings = SentinelSettings(str(Path(directory) / "settings.json"))
            self.assertFalse(settings.get()["ai_enabled"])
            self.assertEqual(settings.get()["ollama_model"], "qwen2.5:3b")

    def test_settings_persist_local_ollama_url(self):
        with tempfile.TemporaryDirectory() as directory:
            settings = SentinelSettings(str(Path(directory) / "settings.json"))
            settings.update({"ollama_base_url": "http://127.0.0.1:11434"})
            self.assertEqual(settings.get()["ollama_base_url"], "http://127.0.0.1:11434")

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
