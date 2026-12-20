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
- The global threat map remains the existing Geo Intelligence view and is
  accessible from the command center; it continues to use the existing GeoIP
  data pipeline. Synthetic fallback GeoIP records are disabled so the map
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

1. Keep `app.py`, `dashboard.html`, `sentinel_controls.js`,
   `sentinel_settings.py`, and `sentinel_agents.py` together.
2. Start IPDS as usual from its existing virtual environment.
3. Open **Sentinel AI** in the dashboard.
4. Set the model to `qwen2.5:3b` and endpoint to
   `http://127.0.0.1:11434`.
5. Enable AI automation and automatic investigation. Start with Assisted mode.
6. Generate a controlled lab alert and review the investigation feed and
   `logs/sentinel_investigations.jsonl`.

Run the local validation suite before using the updated branch:

```bash
python -m py_compile app.py sentinel_agents.py sentinel_settings.py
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
