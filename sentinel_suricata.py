"""Read-only Suricata EVE JSONL alert tailer for IPDS Pro."""
from __future__ import annotations

import ipaddress
import json
import logging
import os
import threading
import time
from collections import OrderedDict
from typing import Callable, Optional

log = logging.getLogger("sentinel.suricata")


def normalise_eve_alert(event: dict) -> Optional[tuple]:
    """Convert a Suricata EVE alert event into the existing IPDS alert shape."""
    if not isinstance(event, dict) or event.get("event_type") != "alert":
        return None
    alert_data = event.get("alert")
    if not isinstance(alert_data, dict):
        return None
    try:
        source = str(ipaddress.ip_address(event.get("src_ip", "")))
    except ValueError:
        return None
    destination = str(event.get("dest_ip", ""))
    try:
        destination = str(ipaddress.ip_address(destination)) if destination else ""
    except ValueError:
        destination = ""

    try:
        raw_severity = int(alert_data.get("severity", 3))
    except (TypeError, ValueError, OverflowError):
        raw_severity = 3
    severity = "HIGH" if raw_severity <= 1 else "MEDIUM" if raw_severity == 2 else "LOW"
    score = 85 if severity == "HIGH" else 60 if severity == "MEDIUM" else 30

    def port(name):
        try:
            value = int(event.get(name, 0) or 0)
            return value if 0 <= value <= 65535 else 0
        except (TypeError, ValueError, OverflowError):
            return 0

    packet = {
        "time": str(event.get("timestamp", ""))[:64],
        "src": source,
        "dst": destination,
        "proto": str(event.get("proto", "unknown"))[:16].upper(),
        "sport": port("src_port"),
        "dport": port("dest_port"),
        "payload": "",
        "sev": severity,
    }
    alert = {
        "sid": "SURICATA-" + str(alert_data.get("signature_id", "UNKNOWN"))[:64],
        "msg": str(alert_data.get("signature", "Suricata alert"))[:300],
        "sev": severity,
        "cat": str(alert_data.get("category", "Suricata"))[:80],
        "threat_score": score,
        "action": "ALERT",
        "advisory_only": True,
        "correlation": {
            "source": "suricata_eve",
            "flow_id": str(event.get("flow_id", ""))[:64],
            "signature_id": str(alert_data.get("signature_id", ""))[:64],
            "suricata_severity": raw_severity,
        },
    }
    return packet, alert


class SuricataEveTailer:
    """Tail EVE JSONL safely, handling file rotation and bounded deduplication."""

    def __init__(self, path: str, callback: Callable[[dict, dict], None],
                 poll_interval: float = 0.5, start_at_end: bool = True):
        self.path = os.path.abspath(os.path.expanduser(str(path)))
        self.callback = callback
        self.poll_interval = max(0.1, min(5.0, float(poll_interval)))
        self.start_at_end = bool(start_at_end)
        self._stop = threading.Event()
        self._thread = threading.Thread(target=self._run, name="SuricataEVETailer", daemon=True)
        self._lock = threading.Lock()
        self._status = "stopped"
        self._last_error = ""
        self._events_read = 0
        self._alerts_emitted = 0
        self._malformed_lines = 0
        self._seen = OrderedDict()
        self._started = False

    def disable_callback(self):
        """Detach GUI callbacks before application shutdown."""
        self.callback = None

    def start(self):
        if self._thread.is_alive():
            return
        self._stop.clear()
        self._thread = threading.Thread(target=self._run, name="SuricataEVETailer", daemon=True)
        self._thread.start()

    def health(self):
        with self._lock:
            return {
                "enabled": True,
                "running": self._thread.is_alive() and not self._stop.is_set(),
                "status": self._status,
                "path": self.path,
                "events_read": self._events_read,
                "alerts_emitted": self._alerts_emitted,
                "malformed_lines": self._malformed_lines,
                "last_error": self._last_error,
            }

    def _set_status(self, status, error=""):
        with self._lock:
            self._status = status
            self._last_error = str(error)[:240]

    def _event_key(self, packet, alert):
        evidence = alert.get("correlation", {})
        return (
            packet.get("time"), packet.get("src"), packet.get("dst"),
            packet.get("sport"), packet.get("dport"), alert.get("sid"),
            evidence.get("flow_id"),
        )

    def _run(self):
        handle = None
        identity = None
        position = 0
        try:
            while not self._stop.is_set():
                try:
                    stat = os.stat(self.path)
                    current_identity = (stat.st_dev, stat.st_ino)
                    if handle is None or current_identity != identity or stat.st_size < position:
                        if handle:
                            handle.close()
                        handle = open(self.path, "r", encoding="utf-8", errors="replace")
                        identity = current_identity
                        if not self._started and self.start_at_end:
                            handle.seek(0, os.SEEK_END)
                        else:
                            handle.seek(0)
                        self._started = True
                        position = handle.tell()
                    line = handle.readline()
                    if not line:
                        position = handle.tell()
                        self._set_status("watching")
                        self._stop.wait(self.poll_interval)
                        continue
                    position = handle.tell()
                    try:
                        event = json.loads(line)
                    except (ValueError, TypeError):
                        with self._lock:
                            self._malformed_lines += 1
                        continue
                    with self._lock:
                        self._events_read += 1
                    converted = normalise_eve_alert(event)
                    if not converted:
                        continue
                    packet, alert = converted
                    key = self._event_key(packet, alert)
                    if key in self._seen:
                        continue
                    self._seen[key] = time.monotonic()
                    while len(self._seen) > 4096:
                        self._seen.popitem(last=False)
                    try:
                        callback = self.callback
                        if callback is None:
                            continue
                        callback(packet, alert)
                        with self._lock:
                            self._alerts_emitted += 1
                    except Exception:
                        log.exception("[Suricata EVE] Alert callback failed.")
                except FileNotFoundError:
                    self._set_status("waiting_for_file", "EVE file not found")
                    self._stop.wait(self.poll_interval)
                except OSError as exc:
                    self._set_status("error", exc)
                    self._stop.wait(self.poll_interval)
        finally:
            if handle:
                try:
                    handle.close()
                except OSError:
                    pass
            self._set_status("stopped")

    def stop(self, timeout: float = 2.0):
        self._stop.set()
        if self._thread.is_alive():
            self._thread.join(max(0.1, timeout))
