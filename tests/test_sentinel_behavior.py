import unittest

from sentinel_behavior import SentinelBehaviorAnalyzer


class SentinelBehaviorTests(unittest.TestCase):
    def make_analyzer(self, **kwargs):
        now = [100.0]
        analyzer = SentinelBehaviorAnalyzer(
            port_scan_unique_ports=5,
            burst_packets=50,
            clock=lambda: now[0],
            **kwargs,
        )
        return analyzer, now

    def test_detects_many_unique_destination_ports(self):
        analyzer, now = self.make_analyzer()
        findings = []
        for port in range(1000, 1005):
            findings.extend(analyzer.observe({
                "src": "192.0.2.10", "proto": "TCP", "dport": port
            }))
        self.assertEqual(len(findings), 1)
        self.assertEqual(findings[0]["sid"], "SENTINEL-BEHAVIOR-PORTSCAN")
        self.assertEqual(findings[0]["action"], "ALERT")
        self.assertEqual(findings[0]["sev"], "MEDIUM")

    def test_port_scan_alert_has_cooldown(self):
        analyzer, now = self.make_analyzer()
        for port in range(1000, 1005):
            first = analyzer.observe({"src": "192.0.2.11", "proto": "TCP", "dport": port})
        self.assertEqual(len(first), 1)
        for port in range(2000, 2005):
            second = analyzer.observe({"src": "192.0.2.11", "proto": "TCP", "dport": port})
        self.assertEqual(second, [])

    def test_rejects_invalid_and_non_transport_sources(self):
        analyzer, _ = self.make_analyzer()
        self.assertEqual(analyzer.observe({"src": "not-an-ip", "proto": "TCP", "dport": 22}), [])
        self.assertEqual(analyzer.observe({"src": "192.0.2.1", "proto": "ICMP", "dport": 22}), [])
        self.assertEqual(analyzer.observe({"src": "192.0.2.1", "proto": "TCP", "dport": 0}), [])

    def test_tracks_private_addresses_for_internal_visibility(self):
        analyzer, _ = self.make_analyzer()
        findings = []
        for port in range(1000, 1005):
            findings.extend(analyzer.observe({
                "src": "10.0.0.5", "proto": "UDP", "dport": port
            }))
        self.assertEqual(len(findings), 1)

    def test_source_memory_is_bounded(self):
        analyzer, _ = self.make_analyzer(max_sources=32)
        for i in range(100):
            analyzer.observe({"src": f"192.0.2.{i + 1}", "proto": "TCP", "dport": 443})
        self.assertLessEqual(analyzer.health()["tracked_sources"], 32)


if __name__ == "__main__":
    unittest.main()
