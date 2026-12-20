/* Sentinel AI controls — theme and automation policy UI.
 * Backend settings are sent through the existing Qt WebEngine polling bridge.
 */
(() => {
  "use strict";
  const KEY = "sentinel-theme";
  const defaults = {
    ai_enabled: false, mode: "assisted", auto_investigate: true,
    ollama_base_url: "http://127.0.0.1:11434",
    ollama_model: "qwen2.5:3b", ollama_timeout_seconds: 45,
    suricata_enabled: false, suricata_eve_path: "/var/log/suricata/eve.json",
    agents: {triage:true, log_analysis:true, threat_intel:true, correlation:true, response:false}
  };
  let settings = JSON.parse(JSON.stringify(defaults));

  const css = `
    :root[data-sentinel-theme="light"] {
      --bg:#f4f7fb; --surface:#ffffff; --surface2:#edf2f7;
      --border:#d8e0ea; --text:#172033; --muted:#64748b;
      --accent:#087f5b; --accent2:#d6335c; --accent3:#2563eb;
      --accent4:#b7791f; --danger:#c92a2a; --warning:#b7791f;
      --safe:#087f5b; --info:#2563eb;
    }
    :root[data-sentinel-theme="light"] body {background:var(--bg);color:var(--text)}
    :root[data-sentinel-theme="light"] nav {background:#fff}
    :root[data-sentinel-theme="light"] .terminal {background:#101827;color:#6ee7b7}
    /* Restrained Liquid Glass visual layer — keeps the existing dashboard layout intact. */
    :root:not([data-sentinel-theme="light"]) {
      --bg:#070b16; --surface:rgba(17,25,43,.76); --surface2:rgba(25,36,59,.72);
      --border:rgba(164,190,235,.16); --text:#edf4ff; --muted:#9aaac4;
      --accent:#78e3ff; --accent2:#ff7fa7; --accent3:#8eaaff;
      --accent4:#ffc879; --danger:#ff718d; --warning:#ffc879;
      --safe:#75e6c1; --info:#8eaaff;
    }
    body {
      background:
        radial-gradient(ellipse at 12% 0%,rgba(48,102,190,.16),transparent 38%),
        radial-gradient(ellipse at 88% 12%,rgba(104,77,190,.12),transparent 34%),
        linear-gradient(145deg,#070b16 0%,#0a1222 52%,#080d19 100%);
      color:var(--text);
    }
    nav,.nav {
      background:rgba(8,14,27,.72)!important;
      border-bottom:1px solid rgba(173,198,239,.13)!important;
      box-shadow:0 8px 32px rgba(0,0,0,.16);
      -webkit-backdrop-filter:blur(18px) saturate(145%);
      backdrop-filter:blur(18px) saturate(145%);
    }
    .card,.metric-box,.stat-chip,.control-bar,.attack-item,.feed-item {
      background:linear-gradient(145deg,rgba(24,36,59,.78),rgba(13,22,39,.72))!important;
      border:1px solid rgba(173,198,239,.14)!important;
      box-shadow:0 12px 32px rgba(0,0,0,.16),inset 0 1px 0 rgba(255,255,255,.045);
      -webkit-backdrop-filter:blur(12px) saturate(130%);
      backdrop-filter:blur(12px) saturate(130%);
    }
    .card {border-radius:16px}
    .metric-box,.stat-chip {border-radius:13px}
    .card h2,.card h3 {color:#eaf3ff}
    button,.sentinel-btn,.sentinel-save {
      transition:transform .18s ease,border-color .18s ease,background-color .18s ease,box-shadow .18s ease;
    }
    button:hover,.sentinel-btn:hover {
      transform:translateY(-1px);
      box-shadow:0 6px 18px rgba(76,151,255,.12);
    }
    .sentinel-btn {
      border-color:rgba(173,198,239,.2);
      background:linear-gradient(145deg,rgba(42,59,88,.78),rgba(23,34,55,.82));
      border-radius:10px;padding:8px 12px;
    }
    .sentinel-pill {border-radius:999px}
    .terminal {
      border:1px solid rgba(173,198,239,.14);
      border-radius:12px;
      box-shadow:inset 0 1px 0 rgba(255,255,255,.035);
    }
    input,select,textarea {
      accent-color:var(--accent);
    }
    ::-webkit-scrollbar {width:9px;height:9px}
    ::-webkit-scrollbar-thumb {background:rgba(151,177,218,.28);border-radius:99px;border:2px solid transparent;background-clip:padding-box}
    ::-webkit-scrollbar-thumb:hover {background-color:rgba(151,177,218,.45)}
    :root[data-sentinel-theme="light"] body {
      background:radial-gradient(ellipse at 10% 0%,rgba(91,155,240,.10),transparent 40%),linear-gradient(145deg,#f5f8fd,#eaf0f8);
    }
    :root[data-sentinel-theme="light"] nav,:root[data-sentinel-theme="light"] .nav {
      background:rgba(255,255,255,.78)!important;border-bottom:1px solid rgba(65,91,130,.12)!important;
      -webkit-backdrop-filter:blur(18px) saturate(145%);backdrop-filter:blur(18px) saturate(145%);
    }
    :root[data-sentinel-theme="light"] .card,
    :root[data-sentinel-theme="light"] .metric-box,
    :root[data-sentinel-theme="light"] .stat-chip,
    :root[data-sentinel-theme="light"] .control-bar,
    :root[data-sentinel-theme="light"] .attack-item,
    :root[data-sentinel-theme="light"] .feed-item {
      background:rgba(255,255,255,.78)!important;
      border:1px solid rgba(91,117,157,.16)!important;
      box-shadow:0 10px 28px rgba(43,65,99,.07),inset 0 1px 0 rgba(255,255,255,.8);
      -webkit-backdrop-filter:blur(12px) saturate(130%);backdrop-filter:blur(12px) saturate(130%);
    }
    @media(prefers-reduced-motion:reduce) {
      *,*::before,*::after {scroll-behavior:auto!important;transition:none!important;animation:none!important}
    }
    .sentinel-tools{display:flex;gap:8px;align-items:center}
    .sentinel-btn{border:1px solid var(--border);background:var(--surface2);color:var(--text);
      border-radius:7px;padding:7px 11px;font:600 12px 'Outfit',sans-serif;cursor:pointer}
    .sentinel-btn:hover{border-color:var(--accent);color:var(--accent)}
    .sentinel-pill{font:700 10px 'Space Mono',monospace;padding:5px 8px;border-radius:5px;
      color:var(--warning);background:rgba(255,170,0,.1);border:1px solid rgba(255,170,0,.25)}
    .sentinel-drawer{position:fixed;z-index:9999;right:18px;top:76px;width:min(440px,calc(100vw - 36px));
      max-height:calc(100vh - 96px);overflow:auto;background:var(--surface);color:var(--text);
      border:1px solid var(--border);border-radius:14px;padding:18px;box-shadow:0 20px 60px rgba(0,0,0,.35);
      display:none;font-family:'Outfit',sans-serif}
    .sentinel-drawer.open{display:block}
    .sentinel-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:14px}
    .sentinel-head h2{font-size:17px;color:var(--text)}
    .sentinel-section{border-top:1px solid var(--border);padding-top:13px;margin-top:13px}
    .sentinel-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:10px 0;font-size:13px}
    .sentinel-row small{display:block;color:var(--muted);font-size:11px;margin-top:3px}
    .sentinel-switch{width:42px;height:23px;accent-color:var(--accent);cursor:pointer}
    .sentinel-select,.sentinel-number{background:var(--surface2);color:var(--text);border:1px solid var(--border);
      border-radius:6px;padding:7px;max-width:145px}
    .sentinel-warning{font-size:11px;line-height:1.5;color:var(--warning);background:rgba(245,158,11,.09);
      padding:10px;border-radius:8px;margin-top:10px}
    .sentinel-investigation{border:1px solid var(--border);border-radius:8px;padding:10px;margin:8px 0;background:var(--surface2)}
    .sentinel-investigation p{font-size:11px;line-height:1.5;color:var(--muted);margin:5px 0}
    .sentinel-save{width:100%;margin-top:14px;background:var(--accent);color:#06150f;border:0;
      border-radius:7px;padding:10px;font-weight:800;cursor:pointer}
    .sentinel-agent{display:grid;grid-template-columns:1fr auto;align-items:center;padding:7px 0;
      border-bottom:1px solid var(--border);font-size:12px}
    @media(max-width:760px){.sentinel-drawer{right:8px;top:68px;width:calc(100vw - 16px)}}
    /* Drawer visibility is independent from the AI master switch. */
    .sentinel-drawer{display:block;opacity:0;visibility:hidden;pointer-events:none;
      transform:translate3d(0,-10px,0) scale(.985);
      transition:opacity .2s ease,transform .2s ease,visibility .2s;
      background:rgba(9,20,29,.88);border:1px solid rgba(25,192,186,.24);
      border-radius:18px;box-shadow:0 24px 70px rgba(0,0,0,.48),inset 0 1px 0 rgba(255,255,255,.06);
      -webkit-backdrop-filter:blur(24px) saturate(145%);backdrop-filter:blur(24px) saturate(145%);
    }
    .sentinel-drawer.open{opacity:1;visibility:visible;pointer-events:auto;transform:translate3d(0,0,0) scale(1)}
    .sentinel-drawer .sentinel-section{border-color:rgba(25,192,186,.14)}
    .sentinel-drawer .sentinel-investigation{background:rgba(18,57,70,.48);border-color:rgba(25,192,186,.16)}
    .sentinel-drawer button:focus-visible,.sentinel-drawer input:focus-visible,.sentinel-drawer select:focus-visible{
      outline:2px solid #19c0ba;outline-offset:2px
    }
    :root[data-sentinel-theme="light"] .sentinel-drawer{background:rgba(248,251,255,.94);border-color:rgba(25,140,145,.24)}
  `;
  const style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);

  function applyTheme(theme) {
    document.documentElement.dataset.sentinelTheme = theme;
    try { localStorage.setItem(KEY, theme); } catch (_) {}
    const b = document.getElementById("sentinel-theme-btn");
    if (b) b.textContent = theme === "dark" ? "☀ Light" : "☾ Dark";
  }
  function escapeHtml(v) { return String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  function setDrawerOpen(open) {
    const panel = document.getElementById("sentinel-drawer");
    const trigger = document.getElementById("sentinel-settings-btn");
    if (!panel) return;
    panel.classList.toggle("open", !!open);
    panel.setAttribute("aria-hidden", open ? "false" : "true");
    if (trigger) trigger.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function renderPanel() {
    if (document.getElementById("sentinel-drawer")) return;
    const navRight = document.querySelector(".nav-right");
    if (navRight) {
      const tools = document.createElement("div"); tools.className = "sentinel-tools";
      tools.innerHTML = '<button class="sentinel-btn" id="sentinel-theme-btn" type="button">☀ Light</button><button class="sentinel-btn" id="sentinel-settings-btn" type="button">⚙ Sentinel AI</button>';
      navRight.prepend(tools);
      document.getElementById("sentinel-theme-btn").onclick = () => applyTheme(document.documentElement.dataset.sentinelTheme === "light" ? "dark" : "light");
      const settingsButton = document.getElementById("sentinel-settings-btn");
      settingsButton.setAttribute("aria-controls", "sentinel-drawer");
      settingsButton.setAttribute("aria-expanded", "false");
      settingsButton.onclick = () => {
        const panel = document.getElementById("sentinel-drawer");
        setDrawerOpen(!panel.classList.contains("open"));
      };
    }
    const panel = document.createElement("aside"); panel.id = "sentinel-drawer"; panel.className = "sentinel-drawer";
    panel.innerHTML = `
      <div class="sentinel-head"><h2>◈ SENTINEL AI CONTROL</h2><button class="sentinel-btn" id="sentinel-close">✕</button></div>
      <div class="sentinel-row"><div><b>AI automation</b><small>Master switch for Sentinel workflows</small></div><input class="sentinel-switch" id="s-ai" type="checkbox"></div>
      <div class="sentinel-row"><div><b>Operating mode</b><small>Choose how responses are handled</small></div>
        <select class="sentinel-select" id="s-mode"><option value="manual">Manual</option><option value="assisted">Assisted</option><option value="autonomous">Autonomous</option></select></div>
      <div class="sentinel-section">
        <div class="sentinel-row"><div><b>Automatic investigation</b><small>Run triage and evidence collection</small></div><input class="sentinel-switch" id="s-investigate" type="checkbox"></div>
      </div>
      <div class="sentinel-section"><b style="font-size:13px">Local Ollama model</b>
        <div class="sentinel-row"><label>Model name</label><input class="sentinel-number" id="s-model" value="qwen2.5:3b"></div>
        <div class="sentinel-row"><label>Ollama URL</label><input class="sentinel-number" id="s-ollama-url" style="width:190px;max-width:190px" value="http://127.0.0.1:11434"></div>
        <div class="sentinel-row"><label>Request timeout (sec)</label><input class="sentinel-number" id="s-ollama-timeout" type="number" min="5" max="180" value="45"></div>
      </div>
      <div class="sentinel-section">
        <div class="sentinel-row"><div><b>Suricata EVE ingestion</b><small>Read alert events from a local EVE JSONL file</small></div><input class="sentinel-switch" id="s-suricata-enabled" type="checkbox"></div>
        <div class="sentinel-row"><label>EVE JSON path</label><input class="sentinel-number" id="s-suricata-path" style="width:210px;max-width:210px" value="/var/log/suricata/eve.json"></div>
      </div>
      <div class="sentinel-section"><b style="font-size:13px">Specialised agents</b>
        <div class="sentinel-agent">Alert triage <input class="sentinel-switch" id="a-triage" type="checkbox"></div>
        <div class="sentinel-agent">Log analysis <input class="sentinel-switch" id="a-log_analysis" type="checkbox"></div>
        <div class="sentinel-agent">Threat intelligence <input class="sentinel-switch" id="a-threat_intel" type="checkbox"></div>
        <div class="sentinel-agent">Evidence correlation <input class="sentinel-switch" id="a-correlation" type="checkbox"></div>
        <div class="sentinel-agent">Response agent <input class="sentinel-switch" id="a-response" type="checkbox"></div>
      </div>
      <div class="sentinel-warning">Ollama agents analyse IPDS telemetry only. They have no shell, firewall or arbitrary network tools. AI recommendations are advisory; firewall responses remain controlled by the existing IPDS IPS engine.</div>
      <div class="sentinel-section"><b style="font-size:13px">Latest AI investigations</b><div id="sentinel-investigations"><p style="font-size:11px;color:var(--muted)">No AI investigations received yet.</p></div></div>
      <button class="sentinel-save" id="sentinel-save">SAVE AUTOMATION POLICY</button>
      <div id="sentinel-status" style="font-size:11px;color:var(--muted);margin-top:8px">Settings are stored by the Python backend.</div>
    `;
    document.body.appendChild(panel);
    panel.setAttribute("aria-hidden", "true");
    document.getElementById("sentinel-close").type = "button";
    document.getElementById("sentinel-close").setAttribute("aria-label", "Close Sentinel AI settings");
    document.getElementById("sentinel-close").onclick = () => setDrawerOpen(false);
    panel.addEventListener("click", event => event.stopPropagation());
    document.addEventListener("pointerdown", event => {
      if (panel.classList.contains("open") &&
          !panel.contains(event.target) &&
          !document.getElementById("sentinel-settings-btn")?.contains(event.target)) {
        setDrawerOpen(false);
      }
    });
    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && panel.classList.contains("open")) setDrawerOpen(false);
    });
    document.getElementById("sentinel-save").onclick = saveSettings;
    fillControls();
  }
  function fillControls() {
    const set = (id, value) => { const el=document.getElementById(id); if(el) el.value=value; };
    const check = (id, value) => { const el=document.getElementById(id); if(el) el.checked=!!value; };
    check("s-ai",settings.ai_enabled); set("s-mode",settings.mode);
    check("s-investigate",settings.auto_investigate);
    set("s-model",settings.ollama_model); set("s-ollama-url",settings.ollama_base_url);
    set("s-ollama-timeout",settings.ollama_timeout_seconds);
    check("s-suricata-enabled",settings.suricata_enabled);
    set("s-suricata-path",settings.suricata_eve_path);
    Object.entries(settings.agents||{}).forEach(([k,v])=>check("a-"+k,v));
  }
  function saveSettings() {
    const val=id=>document.getElementById(id).value;
    const checked=id=>document.getElementById(id).checked;
    const mode=val("s-mode");
    const next={
      ai_enabled:checked("s-ai"),mode,auto_investigate:checked("s-investigate"),
      ollama_model:val("s-model").trim(),ollama_base_url:val("s-ollama-url").trim(),
      ollama_timeout_seconds:Number(val("s-ollama-timeout")),
      suricata_enabled:checked("s-suricata-enabled"),
      suricata_eve_path:val("s-suricata-path").trim(),
      agents:{triage:checked("a-triage"),log_analysis:checked("a-log_analysis"),
        threat_intel:checked("a-threat_intel"),correlation:checked("a-correlation"),response:checked("a-response")}
    };
    settings=next;
    window._sentinel_pending_settings=JSON.stringify(next);
    document.getElementById("sentinel-status").textContent="Policy sent to Python backend…";
    document.getElementById("sentinel-status").style.color="var(--warning)";
  }
  window.sentinelApplySettings = incoming => {
    if (incoming && typeof incoming==="object") settings={...defaults,...incoming,agents:{...defaults.agents,...(incoming.agents||{})}};
    fillControls();
    const status=document.getElementById("sentinel-status");
    if(status){status.textContent="Backend policy loaded";status.style.color="var(--accent)"}
  };

  window.ingestSentinelInvestigation = result => {
    const host=document.getElementById("sentinel-investigations");
    if(!host) return;
    const esc=value=>escapeHtml(value==null?"":value);
    const card=document.createElement("div"); card.className="sentinel-investigation";
    const state=result.status==="completed"?"COMPLETED":"MODEL UNAVAILABLE";
    const summary=result.agents?.triage?.summary || result.error || result.response?.reason || "No summary returned.";
    const steps=(result.timeline||[]).map(item=>esc(item.agent)+": "+esc(item.summary)).join(" · ");
    card.innerHTML='<b style="font-size:12px">'+esc(result.source_ip)+' — '+esc(result.severity)+' / '+esc(state)+'</b>'+
      '<p>'+esc(summary)+'</p>'+
      '<p>Model: '+esc(result.model)+' | Confidence: '+esc(result.confidence)+'% | Duration: '+esc(result.duration_seconds)+'s</p>'+
      '<p>'+steps+'</p>'+
      '<p>Recommendation: '+esc(result.response?.action||"NO_ACTION")+' — human approval required</p>';
    host.prepend(card);
    while(host.children.length>8) host.removeChild(host.lastChild);
  };
  function init() {
    let theme="dark"; try { theme=localStorage.getItem(KEY)||"dark"; } catch (_) {}
    applyTheme(theme); renderPanel();
    window.sentinelApplySettings(settings);
  }
  if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",init,{once:true}); else init();
})();