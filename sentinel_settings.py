"""Persistent Sentinel automation policy settings for IPDS Pro.

This module stores operator-selected controls. It does not execute arbitrary
commands or grant an LLM direct system access.
"""
from __future__ import annotations

import json
import os
from copy import deepcopy
from threading import RLock
from urllib.parse import urlsplit

DEFAULTS = {
    "ai_enabled": False,
    "mode": "assisted",
    "auto_investigate": True,
    "ollama_base_url": "http://127.0.0.1:11434",
    "ollama_model": "qwen2.5:3b",
    "ollama_timeout_seconds": 45,
    "suricata_enabled": False,
    "suricata_eve_path": "/var/log/suricata/eve.json",
    "agents": {
        "triage": True,
        "log_analysis": True,
        "threat_intel": True,
        "correlation": True,
        "response": False,
    },
}

class SentinelSettings:
    """Thread-safe, validated JSON settings store."""

    def __init__(self, path: str = "config/sentinel_settings.json"):
        self.path = path
        self._lock = RLock()
        self._settings = deepcopy(DEFAULTS)
        self._load()

    def _load(self):
        with self._lock:
            try:
                with open(self.path, "r", encoding="utf-8") as fh:
                    saved = json.load(fh)
                self._merge(saved)
            except FileNotFoundError:
                self._save()
            except (OSError, ValueError, TypeError) as exc:
                # Fail closed: keep safe defaults if the settings file is invalid.
                print(f"[Sentinel] Settings load failed; safe defaults active: {exc}")

    def _merge(self, incoming):
        if not isinstance(incoming, dict):
            return
        for key in ("ai_enabled", "auto_investigate", "suricata_enabled"):
            if isinstance(incoming.get(key), bool):
                self._settings[key] = incoming[key]
        if incoming.get("mode") in ("manual", "assisted", "autonomous"):
            self._settings["mode"] = incoming["mode"]
        value = incoming.get("ollama_base_url")
        if isinstance(value, str) and value.strip():
            candidate = value.strip()[:256].rstrip("/")
            try:
                parsed = urlsplit(candidate)
                if (parsed.scheme == "http"
                        and parsed.hostname in ("127.0.0.1", "localhost", "::1")
                        and not parsed.username and not parsed.password):
                    self._settings["ollama_base_url"] = candidate
            except ValueError:
                pass  # Invalid endpoint: retain the last known-safe setting.
        value = incoming.get("ollama_model")
        if isinstance(value, str) and value.strip():
            self._settings["ollama_model"] = value.strip()[:128]
        eve_path = incoming.get("suricata_eve_path")
        if isinstance(eve_path, str) and eve_path.strip():
            self._settings["suricata_eve_path"] = eve_path.strip()[:512]
        timeout = incoming.get("ollama_timeout_seconds")
        if isinstance(timeout, int) and not isinstance(timeout, bool):
            self._settings["ollama_timeout_seconds"] = max(5, min(180, timeout))
        agents = incoming.get("agents")
        if isinstance(agents, dict):
            for name in DEFAULTS["agents"]:
                if isinstance(agents.get(name), bool):
                    self._settings["agents"][name] = agents[name]

    def get(self):
        with self._lock:
            return deepcopy(self._settings)

    def update(self, incoming):
        with self._lock:
            self._merge(incoming)
            self._save()
            return self.get()

    def _save(self):
        os.makedirs(os.path.dirname(self.path) or ".", exist_ok=True)
        temp = self.path + ".tmp"
        with open(temp, "w", encoding="utf-8") as fh:
            json.dump(self._settings, fh, indent=2)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(temp, self.path)
