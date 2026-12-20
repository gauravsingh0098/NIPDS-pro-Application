/* Sentinel AI controls — theme and automation policy UI.
 * Backend settings are sent through the existing Qt WebEngine polling bridge.
 */
(() => {
  "use strict";
  const KEY = "sentinel-theme";
  const defaults = {
    ai_enabled: false, mode: "assisted", auto_investigate: true,
    auto_block: false, min_confidence: 90, min_threat_score: 80,
    temporary_block_minutes: 5, ollama_base_url: "http://127.0.0.1:11434",
    ollama_model: "qwen2.5:3b", ollama_timeout_seconds: 45,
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
  `;
  const style = document.createElement("style"); style.textContent = css; document.head.appendChild(style);

  function applyTheme(theme) {
    document.documentElement.dataset.sentinelTheme = theme;
    try { localStorage.setItem(KEY, theme); } catch (_) {}
    const b = document.getElementById("sentinel-theme-btn");
    if (b) b.textContent = theme === "dark" ? "☀ Light" : "☾ Dark";
  }
  function escapeHtml(v) { return String(v).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c])); }

  function renderPanel() {
    if (document.getElementById("sentinel-drawer")) return;
    const navRight = document.querySelector(".nav-right");
    if (navRight) {
      const tools = document.createElement("div"); tools.className = "sentinel-tools";
      tools.innerHTML = '<button class="sentinel-btn" id="sentinel-theme-btn" type="button">☀ Light</button><button class="sentinel-btn" id="sentinel-settings-btn" type="button">⚙ Sentinel AI</button>';
      navRight.prepend(tools);
      document.getElementById("sentinel-theme-btn").onclick = () => applyTheme(document.documentElement.dataset.sentinelTheme === "light" ? "dark" : "light");
      document.getElementById("sentinel-settings-btn").onclick = () => document.getElementById("sentinel-drawer").classList.toggle("open");
    }
    const panel = document.createElement("aside"); panel.id = "sentinel-drawer"; panel.className = "sentinel-drawer";
    panel.innerHTML = `
      <div class="sentinel-head"><h2>◈ SENTINEL AI CONTROL</h2><button class="sentinel-btn" id="sentinel-close">✕</button></div>
      <div class="sentinel-row"><div><b>AI automation</b><small>Master switch for Sentinel workflows</small></div><input class="sentinel-switch" id="s-ai" type="checkbox"></div>
      <div class="sentinel-row"><div><b>Operating mode</b><small>Choose how responses are handled</small></div>
        <select class="sentinel-select" id="s-mode"><option value="manual">Manual</option><option value="assisted">Assisted</option><option value="autonomous">Autonomous</option></select></div>
      <div class="sentinel-section">
        <div class="sentinel-row"><div><b>Automatic investigation</b><small>Run triage and evidence collection</small></div><input class="sentinel-switch" id="s-investigate" type="checkbox"></div>
        <div class="sentinel-row"><div><b>Automatic temporary blocking</b><small>Only high-confidence, high-risk public IPs</small></div><input class="sentinel-switch" id="s-block" type="checkbox"></div>
        <div class="sentinel-row"><label>Minimum confidence</label><input class="sentinel-number" id="s-confidence" type="number" min="50" max="100" step="5"></div>
        <div class="sentinel-row"><label>Minimum threat score</label><input class="sentinel-number" id="s-score" type="number" min="50" max="100" step="5"></div>
        <div class="sentinel-row"><label>Temporary block duration (min)</label><input class="sentinel-number" id="s-duration" type="number" min="1" max="60"></div>
      </div>
      <div class="sentinel-section"><b style="font-size:13px">Local Ollama model</b>
        <div class="sentinel-row"><label>Model name</label><input class="sentinel-number" id="s-model" value="qwen2.5:3b"></div>
        <div class="sentinel-row"><label>Ollama URL</label><input class="sentinel-number" id="s-ollama-url" style="width:190px;max-width:190px" value="http://127.0.0.1:11434"></div>
        <div class="sentinel-row"><label>Request timeout (sec)</label><input class="sentinel-number" id="s-ollama-timeout" type="number" min="5" max="180" value="45"></div>
      </div>
      <div class="sentinel-section"><b style="font-size:13px">Specialised agents</b>
        <div class="sentinel-agent">Alert triage <input class="sentinel-switch" id="a-triage" type="checkbox"></div>
        <div class="sentinel-agent">Log analysis <input class="sentinel-switch" id="a-log_analysis" type="checkbox"></div>
        <div class="sentinel-agent">Threat intelligence <input class="sentinel-switch" id="a-threat_intel" type="checkbox"></div>
        <div class="sentinel-agent">Evidence correlation <input class="sentinel-switch" id="a-correlation" type="checkbox"></div>
        <div class="sentinel-agent">Response agent <input class="sentinel-switch" id="a-response" type="checkbox"></div>
      </div>
      <div class="sentinel-warning">Ollama agents analyse IPDS telemetry only. They have no shell, firewall or arbitrary network tools. AI recommendations are advisory; temporary blocking remains controlled by the separate deterministic policy.</div>
      <div class="sentinel-section"><b style="font-size:13px">Latest AI investigations</b><div id="sentinel-investigations"><p style="font-size:11px;color:var(--muted)">No AI investigations received yet.</p></div></div>
      <button class="sentinel-save" id="sentinel-save">SAVE AUTOMATION POLICY</button>
      <div id="sentinel-status" style="font-size:11px;color:var(--muted);margin-top:8px">Settings are stored by the Python backend.</div>
    `;
    document.body.appendChild(panel);
    document.getElementById("sentinel-close").onclick = () => panel.classList.remove("open");
    document.getElementById("sentinel-save").onclick = saveSettings;
    fillControls();
  }
  function fillControls() {
    const set = (id, value) => { const el=document.getElementById(id); if(el) el.value=value; };
    const check = (id, value) => { const el=document.getElementById(id); if(el) el.checked=!!value; };
    check("s-ai",settings.ai_enabled); set("s-mode",settings.mode);
    check("s-investigate",settings.auto_investigate); check("s-block",settings.auto_block);
    set("s-confidence",settings.min_confidence); set("s-score",settings.min_threat_score);
    set("s-duration",settings.temporary_block_minutes);
    set("s-model",settings.ollama_model); set("s-ollama-url",settings.ollama_base_url);
    set("s-ollama-timeout",settings.ollama_timeout_seconds);
    Object.entries(settings.agents||{}).forEach(([k,v])=>check("a-"+k,v));
  }
  function saveSettings() {
    const val=id=>document.getElementById(id).value;
    const checked=id=>document.getElementById(id).checked;
    const mode=val("s-mode");
    const next={
      ai_enabled:checked("s-ai"),mode,auto_investigate:checked("s-investigate"),
      auto_block:checked("s-block") && mode==="autonomous",
      min_confidence:Number(val("s-confidence")),min_threat_score:Number(val("s-score")),
      temporary_block_minutes:Number(val("s-duration")),
      ollama_model:val("s-model").trim(),ollama_base_url:val("s-ollama-url").trim(),
      ollama_timeout_seconds:Number(val("s-ollama-timeout")),
      agents:{triage:checked("a-triage"),log_analysis:checked("a-log_analysis"),
        threat_intel:checked("a-threat_intel"),correlation:checked("a-correlation"),response:checked("a-response")}
    };
    if (!next.ai_enabled) next.auto_block=false;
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