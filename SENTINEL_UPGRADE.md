# Sentinel AI upgrade — Ollama multi-agent phase

Sentinel AI extends IPDS Pro while retaining the existing Python/PyQt6
application and packet detection engine.

## Phase 1 — dashboard and policy

- Dark/light theme toggle.
- Sentinel settings drawer with AI master switch and Manual, Assisted,
  and Autonomous operating modes.
- Persistent settings in `config/sentinel_settings.json`.
- Policy changes are written to `logs/sentinel_audit.jsonl`.

## SOC command center and live investigation stream

- The overview includes a responsive SOC command center with live IPDS alert,
  high-severity, blocked-IP, and uptime counters mirrored from existing
  dashboard telemetry.
- The AI orb and investigation stream update only from real Python-to-Qt
  progress signals, real IPDS alerts, and completed investigation results.
  No sample alerts or timer-generated AI messages are displayed.
- Agent lifecycle events include queued, started, completed, and failed states
  for triage, log analysis, threat intelligence, correlation, and advisory
  response recommendation.
- The complete GeoIP Intelligence interface is integrated into the main Overview
  page. It retains the existing GeoIP data pipeline and uses the interactive 3D
  Earth globe; the former separate Geo Intel tab and legacy 2D canvas fallback have
  been removed. Synthetic fallback GeoIP records are disabled so the map
  displays only telemetry supplied by Python.
- Sentinel settings can be opened and closed independently of the AI master
  switch, including outside-click and Escape-key dismissal.
- Linux interface discovery uses Scapy's portable interface APIs; Windows
  continues to use Npcap adapter enumeration.

## Phase 2 — local Ollama investigation pipeline

- Uses Ollama's local HTTP API through Python's standard library; no Python
  Ollama SDK or cloud API key is required.
- Default endpoint: `http://127.0.0.1:11434`.
- Default model: `qwen2.5:3b`.
- A bounded background queue keeps model inference off the packet-capture and
  Qt GUI threads.
- Specialist agents run sequentially: Alert Triage, Log Analysis, Threat
  Intelligence (supplied context only), Incident Correlation (recent per-IP
  history), and Response Recommendation.
- Results include model name, timestamps, confidence estimates, findings,
  limitations, and a timeline; results are appended to
  `logs/sentinel_investigations.jsonl` and sent to the dashboard.
- Agent prompts treat packet/log content as untrusted input.
- Ollama is restricted to localhost. Agents have no shell, firewall, file
  system, scanning, or arbitrary tool access.
- Model output is advisory. The response agent may recommend only
  `NO_ACTION`, `MONITOR`, or `HUMAN_REVIEW`.

## Install Ollama on Kali Linux

Install Ollama using the official installer, then start the service:

```bash
curl -fsSL https://ollama.com/install.sh | sh
sudo systemctl enable --now ollama
ollama pull qwen2.5:3b
ollama list
curl http://127.0.0.1:11434/api/tags
```

If the service is already running, do not start a second Ollama server.
The Python application talks to the local API on port 11434.

## Configure and run

1. Keep `app.py`, `dashboard.html`, `geo_intelligence.py`,
   `signatures_improved.py`, `sentinel_agents.py`, `sentinel_behavior.py`,
   `sentinel_suricata.py`, `sentinel_controls.js`, `sentinel_soc.js`, and
   `sentinel_settings.py` together.
2. Start IPDS as usual from its existing virtual environment.
3. Open **Sentinel AI** in the dashboard.
4. Set the model to `qwen2.5:3b` and endpoint to
   `http://127.0.0.1:11434`.
5. Enable AI automation and automatic investigation. Start with Assisted mode.
6. Generate a controlled lab alert and review the investigation feed and
   `logs/sentinel_investigations.jsonl`.

Run the local validation suite before using the updated branch:

```bash
python -m compileall -q app.py geo_intelligence.py signatures_improved.py sentinel_*.py
.venv/bin/python -m unittest discover -s tests -p 'test_*.py' -v
```

The first settings save creates the config directory/file. Runtime settings and
investigation logs are ignored by Git.

## Safety and implementation boundaries

- The Ollama agents do not execute commands or change firewall rules.
- The existing IPDS IPS engine retains its original signature-driven response
  behaviour. It is separate from the new Ollama investigation pipeline.
- Autonomous AI response execution is intentionally not enabled in this phase.
  A later phase must add independent evidence validation, deterministic
  response policy, allowlists, rate limits, TTL, rollback, and response
  verification before AI-driven blocking is considered.
- Do not expose Ollama's port to untrusted networks. Use only in an authorised
  lab or on systems you administer.
- AI confidence is a model estimate, not a calibrated probability or proof.

## Troubleshooting

- If investigations show `MODEL UNAVAILABLE`, check
  `sudo systemctl status ollama`, `ollama list`, the configured model name,
  and `curl http://127.0.0.1:11434/api/tags`.
- If the model is missing, run `ollama pull qwen2.5:3b`.
- If the queue fills, reduce alert volume or use a smaller model. The queue
  drops new investigation jobs when full instead of blocking packet capture.

## Reliability hardening

- Model responses are normalised before use: summaries and list fields are
  bounded, confidence is clamped to 0–100, malformed fields are discarded,
  and response actions are restricted to the advisory allowlist.
- Per-source correlation history is LRU-bounded to 512 IPs, with 12 events
  retained per source, preventing unbounded memory growth.
- The worker exposes queue and lifecycle counters through `health()`. The SOC command center now displays worker online/offline state, queue depth, and dropped-job count from the Python backend.
- Unexpected worker exceptions are isolated to one investigation and do not
  terminate the background worker.
- Shutdown stops accepting work, cancels queued investigations, and waits
  briefly for the active request so closing the Qt application is not held
  hostage by a long queue.
- Unit tests cover model-output validation and worker health.
- GitHub Actions compiles the Sentinel modules and runs the unit tests on
  pushes and pull requests targeting `sentinel-ai-upgrade`.

Validation note: GitHub Actions must complete successfully, and the full
application still needs runtime verification on the Kali machine with the
installed Qt, Scapy, firewall and Ollama environment.

## Deterministic behavioural detection

- Added a bounded per-source traffic behaviour analyzer alongside the existing
  signature engine and local Ollama investigation pipeline.
- Flags possible port scanning when one source contacts at least 20 distinct
  TCP/UDP destination ports within a 30-second window.
- Flags a high source packet burst at 1,000 packets within 10 seconds.
- Emits medium-severity advisory alerts only; this module never requests a
  firewall block and does not replace signature-based IPS decisions.
- Applies per-source/category cooldowns and an LRU source cap to limit alert
  floods and memory growth.
- Includes tests for port-scan detection, cooldowns, invalid inputs, private
  address visibility, and bounded source tracking.
- Thresholds are conservative starting points and should be tuned using
  representative traffic from the monitored network.

## Packet persistence and database health

- SQLite uses WAL mode, a bounded busy timeout, and NORMAL synchronous mode.
- Captured packet rows are buffered and inserted in batches instead of
  committing every individual packet.
- Pending packet rows flush on the one-second application health tick, at the
  batch threshold, before alert writes, and during orderly shutdown.
- The pending buffer is capped at 10,000 rows; if the database remains
  unavailable and the cap is exceeded, oldest pending rows are discarded and
  counted rather than allowing unbounded memory growth.
- The SOC health panel exposes pending and dropped packet-row counts.

## Orderly shutdown

- Sentinel UI callbacks are detached before the window is destroyed, so an
  in-flight local model request cannot call into a closing Qt view.
- The capture thread gets a bounded shutdown wait. The SQLite connection is
  closed only after capture has stopped; if the thread does not stop, shutdown
  logs the condition and leaves SQLite recovery to the next process start.

## Local model availability telemetry

- The health panel distinguishes the Sentinel worker thread from the Ollama
  model service. Worker online does not imply the model is reachable.
- Model status remains UNKNOWN until a real inference request succeeds or fails.
- Successful inference marks the model ONLINE and records the last-success
  timestamp; a failed request marks it OFFLINE and records a bounded error.
- No network health probe is run on the GUI thread.

## Ollama endpoint policy

- Persisted settings accept only localhost HTTP endpoints (localhost,
  127.0.0.1, or ::1) and reject URL credentials.
- Invalid or remote endpoint updates are ignored; the last known-safe local
  endpoint remains active.

## Optional Suricata EVE ingestion

- Sentinel can optionally read a local Suricata `eve.json` JSONL file.
- Enable **Suricata EVE ingestion** in Sentinel settings and set the EVE file
  path (Kali default: `/var/log/suricata/eve.json`).
- The tailer is read-only, starts at the end of the existing file, handles
  file rotation/truncation, ignores non-alert event types, and bounds duplicate
  tracking.
- Normalized Suricata alerts enter the existing IPDS alert pipeline and can be
  investigated by Sentinel AI when automatic investigation is enabled.
- Imported Suricata alerts are advisory only (`action=ALERT`); they do not
  directly request firewall blocks.
- The SOC health panel shows whether the EVE reader is disabled, waiting for
  the file, watching, or in an error state.
- The integration is disabled by default. The Suricata service and EVE file
  must be configured separately on the host.

## Advisory alert response boundary

- Behavioural heuristic alerts and imported Suricata alerts are explicitly
  tagged `advisory_only`.
- The legacy IPS strike/block response path skips these advisory-only alerts,
  including when IPS mode is enabled. Existing signature-driven IPS decisions
  remain unchanged.
- Unit tests assert the advisory-only marker for both alert sources.

## Sensitive telemetry handling

- Before packet payload excerpts are sent to the local Ollama model, common
  Authorization, Cookie, password, token, API-key, and secret fields are
  redacted.
- The raw packet capture and existing IPDS forensic logging remain governed by
  the existing local capture/database settings; this redaction applies to the
  Sentinel AI context.
