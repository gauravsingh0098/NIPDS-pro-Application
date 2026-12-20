"""Deterministic, bounded network-behaviour heuristics for Sentinel AI.

This module only emits advisory alerts. It never blocks traffic or performs
network actions. Thresholds are deliberately conservative and can be tuned
for the monitored network after baseline testing.
"""
from __future__ import annotations

import ipaddress
import time
from collections import OrderedDict, deque
from typing import Callable


class SentinelBehaviorAnalyzer:
    """Track short-lived per-source traffic patterns with bounded memory."""

    def __init__(
        self,
        *,
        port_scan_unique_ports: int = 20,
        port_scan_window_seconds: float = 30.0,
        burst_packets: int = 1000,
        burst_window_seconds: float = 10.0,
        alert_cooldown_seconds: float = 60.0,
        max_sources: int = 512,
        clock: Callable[[], float] = time.monotonic,
    ):
        self.port_scan_unique_ports = max(5, int(port_scan_unique_ports))
        self.port_scan_window_seconds = max(5.0, float(port_scan_window_seconds))
        self.burst_packets = max(50, int(burst_packets))
        self.burst_window_seconds = max(2.0, float(burst_window_seconds))
        self.alert_cooldown_seconds = max(5.0, float(alert_cooldown_seconds))
        self.max_sources = max(32, int(max_sources))
        self._clock = clock
        self._sources = OrderedDict()

    @staticmethod
    def _valid_source(value):
        try:
            address = ipaddress.ip_address(str(value))
        except ValueError:
            return None
        if address.is_unspecified or address.is_multicast:
            return None
        return str(address)

    def _source_state(self, source):
        state = self._sources.pop(source, None)
        if state is None:
            state = {"events": deque(maxlen=1200), "cooldowns": {}}
        self._sources[source] = state
        while len(self._sources) > self.max_sources:
            self._sources.popitem(last=False)
        return state

    def observe(self, packet: dict) -> list:
        """Return zero or more advisory alert dictionaries for one packet."""
        if not isinstance(packet, dict):
            return []
        source = self._valid_source(packet.get("src"))
        if source is None:
            return []
        protocol = str(packet.get("proto", "")).upper()
        if protocol not in {"TCP", "UDP"}:
            return []

        try:
            port = int(packet.get("dport") or 0)
        except (TypeError, ValueError, OverflowError):
            port = 0
        if not 1 <= port <= 65535:
            return []

        now = self._clock()
        state = self._source_state(source)
        events = state["events"]
        events.append((now, port))

        scan_cutoff = now - self.port_scan_window_seconds
        burst_cutoff = now - self.burst_window_seconds
        while events and events[0][0] < min(scan_cutoff, burst_cutoff):
            events.popleft()

        recent_scan = [item for item in events if item[0] >= scan_cutoff]
        recent_burst = [item for item in events if item[0] >= burst_cutoff]
        unique_ports = len({item[1] for item in recent_scan})
        findings = []

        def emit(category, sid, message, score, evidence):
            if now - state["cooldowns"].get(category, float("-inf")) < self.alert_cooldown_seconds:
                return
            state["cooldowns"][category] = now
            findings.append({
                "sid": sid,
                "msg": message,
                "sev": "MEDIUM",
                "cat": category,
                "threat_score": score,
                "action": "ALERT",
                "advisory_only": True,
                "correlation": evidence,
            })

        if len(recent_scan) >= self.port_scan_unique_ports and unique_ports >= self.port_scan_unique_ports:
            emit(
                "Behavioral Port Scan",
                "SENTINEL-BEHAVIOR-PORTSCAN",
                "Possible port scan: one source contacted many destination ports in a short window.",
                55,
                {"window_seconds": self.port_scan_window_seconds,
                 "unique_destination_ports": unique_ports,
                 "observed_packets": len(recent_scan),
                 "heuristic": "unique_destination_ports"},
            )

        if len(recent_burst) >= self.burst_packets:
            emit(
                "Behavioral Traffic Burst",
                "SENTINEL-BEHAVIOR-BURST",
                "Unusually high packet rate observed from one source; investigate for flooding.",
                60,
                {"window_seconds": self.burst_window_seconds,
                 "observed_packets": len(recent_burst),
                 "packets_per_second": round(len(recent_burst) / self.burst_window_seconds, 2),
                 "heuristic": "source_packet_rate"},
            )

        return findings

    def health(self) -> dict:
        return {
            "tracked_sources": len(self._sources),
            "source_capacity": self.max_sources,
            "events_per_source_capacity": 1200,
            "port_scan_unique_ports": self.port_scan_unique_ports,
            "burst_packets": self.burst_packets,
        }
