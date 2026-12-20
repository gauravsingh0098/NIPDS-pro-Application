# Sentinel AI upgrade — phase 1

This branch adds a first integration layer to IPDS Pro.

## Included

- Dark/light dashboard theme toggle, persisted in browser local storage.
- Sentinel AI settings drawer with master enable switch and Manual, Assisted,
  and Autonomous operating modes.
- Agent enable/disable preferences.
- Persistent, validated settings in `config/sentinel_settings.json`.
- Settings exchange between the dashboard and the existing PyQt6 WebEngine
  backend using the same polling pattern as the existing block/unblock controls.
- Policy audit events in `logs/sentinel_audit.jsonl`.
- Optional autonomous temporary blocking, gated by all of:
  - AI automation enabled.
  - Autonomous mode selected.
  - Automatic blocking enabled.
  - Response agent enabled.
  - Threat score and estimated severity confidence meet configured thresholds.
  - Source address is a globally routable public IP.
- Autonomous response is capped to temporary blocks. It does not create
  permanent firewall rules or run arbitrary shell commands.

## Important implementation status

This is **not yet a full multi-agent LLM SOC**. The current code uses the
existing signature severity as a conservative confidence estimate for the
temporary-block gate. The triage, log-analysis, threat-intelligence and
correlation agent switches are saved preferences; their agent workers and
LLM provider are not implemented in this phase. Do not describe this phase as
fully autonomous AI investigation.

## Run

Keep `app.py`, `dashboard.html`, `sentinel_controls.js`, and
`sentinel_settings.py` in the same project directory. Start IPDS as usual.

The first launch creates `config/sentinel_settings.json`. Runtime settings and
audit output are ignored by Git.

## Safe testing

1. Start in Manual mode with AI automation disabled.
2. Check the theme toggle and verify that it survives a dashboard reload.
3. Save settings and confirm the settings file is created.
4. Test with a controlled lab alert and keep auto-block disabled initially.
5. Only test autonomous blocking on an isolated lab network with an allowlist
   and a rollback path. Never test against systems you do not own or administer.

## Next phase

Add an actual agent orchestrator and a selected model provider (local Ollama or
an approved hosted API), evidence-backed investigation tools, response
verification, and a policy-enforced action executor. Agent-generated text must
never be treated as proof without corroborating telemetry.
