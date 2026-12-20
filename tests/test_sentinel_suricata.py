import json
import tempfile
import time
import unittest
from pathlib import Path

from sentinel_suricata import SuricataEveTailer, normalise_eve_alert


def eve_alert(**overrides):
    event = {
        "timestamp": "2026-12-20T12:00:00.000000+0000",
        "event_type": "alert",
        "src_ip": "192.0.2.20",
        "src_port": 51515,
        "dest_ip": "198.51.100.10",
        "dest_port": 443,
        "proto": "TCP",
        "flow_id": 123456,
        "alert": {
            "signature_id": 2100001,
            "signature": "ET TEST Possible Scan",
            "category": "Attempted Information Leak",
            "severity": 1,
        },
    }
    event.update(overrides)
    return event


class SuricataEveTests(unittest.TestCase):
    def test_normalises_alert_to_advisory_ipds_event(self):
        packet, alert = normalise_eve_alert(eve_alert())
        self.assertEqual(packet["src"], "192.0.2.20")
        self.assertEqual(packet["dport"], 443)
        self.assertEqual(alert["sev"], "HIGH")
        self.assertEqual(alert["action"], "ALERT")
        self.assertTrue(alert["advisory_only"])
        self.assertEqual(alert["sid"], "SURICATA-2100001")
        self.assertEqual(alert["correlation"]["source"], "suricata_eve")

    def test_ignores_non_alert_and_invalid_source(self):
        self.assertIsNone(normalise_eve_alert({"event_type": "dns"}))
        event = eve_alert(src_ip="not-an-ip")
        self.assertIsNone(normalise_eve_alert(event))

    def test_invalid_ports_are_safely_normalised(self):
        event = eve_alert(src_port="bad", dest_port=99999)
        packet, _ = normalise_eve_alert(event)
        self.assertEqual(packet["sport"], 0)
        self.assertEqual(packet["dport"], 0)

    def test_tailer_reads_new_lines_and_ignores_existing_history(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "eve.json"
            path.write_text(json.dumps(eve_alert()) + "\n", encoding="utf-8")
            received = []
            tailer = SuricataEveTailer(str(path), lambda p, a: received.append((p, a)),
                                       poll_interval=0.1, start_at_end=True)
            tailer.start()
            try:
                time.sleep(0.15)
                with path.open("a", encoding="utf-8") as handle:
                    handle.write(json.dumps(eve_alert(flow_id=123457)) + "\n")
                deadline = time.time() + 2
                while time.time() < deadline and not received:
                    time.sleep(0.05)
                self.assertEqual(len(received), 1)
                self.assertEqual(received[0][1]["correlation"]["flow_id"], "123457")
            finally:
                tailer.stop()
            self.assertFalse(tailer.health()["running"])

    def test_tailer_waits_when_file_missing(self):
        with tempfile.TemporaryDirectory() as directory:
            path = Path(directory) / "missing.json"
            tailer = SuricataEveTailer(str(path), lambda p, a: None, poll_interval=0.1)
            tailer.start()
            try:
                time.sleep(0.15)
                self.assertEqual(tailer.health()["status"], "waiting_for_file")
            finally:
                tailer.stop()


if __name__ == "__main__":
    unittest.main()
