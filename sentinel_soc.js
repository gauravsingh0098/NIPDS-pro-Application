/* Sentinel SOC command center — live UI fed by the Python/Qt bridge.
 * No synthetic alerts or timer-generated activity are used here.
 */
(() => {
  "use strict";
  if (window.__sentinelSocInstalled) return;
  window.__sentinelSocInstalled = true;

  const css = `
    :root:not([data-sentinel-theme="light"]){
      --bg:#020607;--surface:#0b171b;--surface2:#10262d;--border:rgba(112,164,169,.18);
      --accent:#19c0ba;--accent2:#ff718b;--accent3:#69aeb7;--accent4:#e6b66d;
      --text:#edf7f6;--muted:#91a7a8;--danger:#ff718b;--warning:#e6b66d;--safe:#54d6b0;--info:#72c9d2;
    }
    body{background:radial-gradient(ellipse at 78% 0%,rgba(25,192,186,.09),transparent 34%),
      radial-gradient(ellipse at 4% 20%,rgba(18,57,70,.35),transparent 36%),#020607;color:var(--text)}
    nav,.nav{background:rgba(2,6,7,.84)!important;border-bottom:1px solid rgba(25,192,186,.18)!important;
      -webkit-backdrop-filter:blur(20px) saturate(145%);backdrop-filter:blur(20px) saturate(145%)}
    .nav-logo{color:#19c0ba}
    .nav-status{background:rgba(25,192,186,.08);border-color:rgba(25,192,186,.22);color:#19c0ba}
    .hero{padding:2.2rem 2rem 1.2rem}
    .hero-tag{border-radius:999px;border-color:rgba(25,192,186,.25);color:#19c0ba}
    .hero h1{font-size:clamp(2rem,4vw,3.3rem);letter-spacing:-1.4px}
    .hero h1 span{-webkit-text-stroke:1px rgba(25,192,186,.72)}
    .section-title{margin-top:1.4rem}
    .main{gap:1rem}
    .card,.metric-box,.stat-chip,.control-bar,.attack-item,.feed-item,.geo-stat-card,.geo-anl-card{
      background:linear-gradient(145deg,rgba(15,34,40,.88),rgba(7,18,22,.88))!important;
      border:1px solid rgba(112,164,169,.16)!important;border-radius:15px;
      box-shadow:0 14px 38px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.035);
      -webkit-backdrop-filter:blur(12px) saturate(130%);backdrop-filter:blur(12px) saturate(130%);
    }
    .card-title{color:#9bb8b8}
    .badge.live{color:#19c0ba;background:rgba(25,192,186,.09);border-color:rgba(25,192,186,.24)}
    .soc-shell{max-width:1400px;margin:1.2rem auto 1.8rem;padding:0 2rem;font-family:'Outfit',sans-serif}
    .soc-head{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:15px}
    .soc-kicker{font:700 10px 'Space Mono',monospace;letter-spacing:2px;color:#19c0ba;text-transform:uppercase}
    .soc-title{font-size:clamp(1.35rem,2.5vw,2rem);font-weight:700;letter-spacing:-.6px;margin-top:6px}
    .soc-subtitle{font-size:12px;color:#91a7a8;margin-top:5px}
    .soc-head-actions{display:flex;gap:8px;flex-wrap:wrap}
    .soc-action{border:1px solid rgba(25,192,186,.24);background:rgba(18,57,70,.38);color:#dff7f5;
      border-radius:9px;padding:9px 12px;font:600 11px 'Outfit',sans-serif;cursor:pointer;transition:.18s}
    .soc-action:hover{border-color:#19c0ba;background:rgba(25,192,186,.12);transform:translateY(-1px)}
    .soc-stats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;margin-bottom:12px}
    .soc-stat{min-width:0;padding:15px 16px;border:1px solid rgba(112,164,169,.16);border-radius:13px;
      background:linear-gradient(145deg,rgba(18,57,70,.58),rgba(8,22,26,.84));box-shadow:inset 0 1px 0 rgba(255,255,255,.04)}
    .soc-stat-label{font:600 9px 'Space Mono',monospace;letter-spacing:1.3px;color:#91a7a8;text-transform:uppercase}
    .soc-stat-value{font:700 clamp(1.25rem,2.5vw,1.8rem) 'Space Mono',monospace;color:#efffff;margin-top:9px}
    .soc-stat-foot{font-size:10px;color:#789494;margin-top:4px}
    .soc-content{display:grid;grid-template-columns:minmax(260px,.78fr) minmax(0,1.5fr);gap:12px}
    .soc-panel{border:1px solid rgba(112,164,169,.17);border-radius:15px;
      background:linear-gradient(145deg,rgba(14,34,40,.88),rgba(6,17,21,.94));
      box-shadow:0 14px 38px rgba(0,0,0,.2),inset 0 1px 0 rgba(255,255,255,.035);min-width:0;overflow:hidden}
    .soc-panel-head{display:flex;justify-content:space-between;align-items:center;padding:14px 16px;border-bottom:1px solid rgba(112,164,169,.13)}
    .soc-panel-title{font-size:11px;font-weight:700;letter-spacing:1.2px;text-transform:uppercase;color:#cde1df}
    .soc-panel-meta{font:9px 'Space Mono',monospace;color:#19c0ba}
    .soc-ai-body{padding:18px 16px 14px;display:flex;align-items:center;gap:15px}
    .soc-orb-wrap{width:94px;height:94px;flex:0 0 94px;display:grid;place-items:center;position:relative}
    .soc-orb{width:68px;height:68px;border-radius:50%;position:relative;
      background:radial-gradient(circle at 34% 28%,#eaffff 0%,#69e5df 10%,#19c0ba 34%,#12616a 62%,#071b22 78%);
      box-shadow:0 0 18px rgba(25,192,186,.45),0 0 42px rgba(25,192,186,.2),inset -8px -10px 18px rgba(0,0,0,.45),inset 4px 4px 12px rgba(255,255,255,.4);
      transition:filter .25s}
    .soc-orb:before,.soc-orb:after{content:"";position:absolute;inset:-9px;border-radius:50%;border:1px solid rgba(25,192,186,.42);animation:soc-orbit 3.8s ease-out infinite}
    .soc-orb:after{inset:-17px;opacity:.48;animation-delay:1.2s}
    .soc-orb[data-state="thinking"],.soc-orb[data-state="analyzing"]{filter:hue-rotate(8deg) brightness(1.22)}
    .soc-orb[data-state="failed"]{filter:hue-rotate(115deg) saturate(.8)}
    .soc-orb[data-state="completed"]{filter:brightness(1.35)}
    @keyframes soc-orbit{0%{transform:scale(.86);opacity:.72}100%{transform:scale(1.34);opacity:0}}
    .soc-ai-copy{min-width:0}
    .soc-ai-state{font-size:14px;font-weight:700;color:#efffff}
    .soc-ai-desc{font-size:11px;line-height:1.5;color:#91a7a8;margin-top:5px}
    .soc-ai-model{font:9px 'Space Mono',monospace;color:#19c0ba;margin-top:9px;overflow-wrap:anywhere}
    .soc-agent-list{padding:0 16px 12px}
    .soc-agent{display:flex;align-items:center;gap:9px;padding:8px 0;border-top:1px solid rgba(112,164,169,.1)}
    .soc-agent-dot{width:7px;height:7px;border-radius:50%;background:#506a6c;flex:0 0 7px}
    .soc-agent[data-status="started"] .soc-agent-dot{background:#e6b66d;box-shadow:0 0 10px rgba(230,182,109,.6)}
    .soc-agent[data-status="completed"] .soc-agent-dot{background:#19c0ba;box-shadow:0 0 9px rgba(25,192,186,.45)}
    .soc-agent[data-status="failed"] .soc-agent-dot{background:#ff718b}
    .soc-agent-name{font-size:10px;color:#b9cecc;flex:1}
    .soc-agent-status{font:8px 'Space Mono',monospace;color:#789494;text-transform:uppercase}
    .soc-activity{display:flex;flex-direction:column;min-height:330px}
    .soc-log{padding:8px 14px 12px;overflow:auto;max-height:340px;flex:1}
    .soc-log-empty{font-size:11px;color:#789494;padding:20px 6px;text-align:center}
    .soc-log-item{display:grid;grid-template-columns:62px 8px minmax(0,1fr);gap:9px;align-items:start;
      padding:9px 2px;border-bottom:1px solid rgba(112,164,169,.09)}
    .soc-log-time{font:9px 'Space Mono',monospace;color:#668081;padding-top:2px}
    .soc-log-dot{width:6px;height:6px;border-radius:50%;margin-top:5px;background:#19c0ba}
    .soc-log-item[data-status="failed"] .soc-log-dot,.soc-log-item[data-status="error"] .soc-log-dot{background:#ff718b}
    .soc-log-item[data-status="queued"] .soc-log-dot,.soc-log-item[data-status="started"] .soc-log-dot{background:#e6b66d}
    .soc-log-title{font-size:10px;font-weight:700;color:#d7e8e6}
    .soc-log-message{font-size:10px;line-height:1.45;color:#91a7a8;margin-top:3px;overflow-wrap:anywhere}
    .soc-log-tag{font:8px 'Space Mono',monospace;color:#19c0ba;margin-left:6px}
    .soc-geo-strip{display:flex;gap:8px;padding:0 16px 15px;flex-wrap:wrap}
    .soc-geo-chip{font:9px 'Space Mono',monospace;color:#9bb8b8;background:rgba(18,57,70,.4);border:1px solid rgba(112,164,169,.14);border-radius:7px;padding:7px 9px}
    .soc-geo-chip b{color:#19c0ba}
    :root[data-sentinel-theme="light"] body{background:linear-gradient(145deg,#f3f8fa,#e8f2f3);color:#172d31}
    :root[data-sentinel-theme="light"] .soc-panel,:root[data-sentinel-theme="light"] .soc-stat{
      background:rgba(255,255,255,.88);border-color:rgba(35,110,112,.18);box-shadow:0 10px 28px rgba(25,60,70,.07)}
    :root[data-sentinel-theme="light"] .soc-panel-title,:root[data-sentinel-theme="light"] .soc-ai-state,
    :root[data-sentinel-theme="light"] .soc-log-title{color:#193a3d}
    :root[data-sentinel-theme="light"] .soc-ai-desc,:root[data-sentinel-theme="light"] .soc-log-message{color:#587477}
    @media(max-width:900px){.soc-content{grid-template-columns:1fr}.soc-activity{min-height:260px}}
    @media(max-width:650px){.soc-shell{padding:0 12px}.soc-stats{grid-template-columns:repeat(2,minmax(0,1fr))}
      .soc-head{align-items:flex-start;flex-direction:column}.hero{padding:1.4rem 1rem 1rem}.main{padding:0 12px 2rem}}
    @media(prefers-reduced-motion:reduce){.soc-orb:before,.soc-orb:after{animation:none}.soc-action{transition:none}}

    /* Liquid-glass interaction layer: visual-only, preserves existing handlers. */
    button,.nav-links a,.geo-map-btn,.soc-action,.ctrl-btn,.nav-btn,.btn-primary,.btn-secondary{
      -webkit-tap-highlight-color:transparent;position:relative;isolation:isolate;
      border-radius:12px;transition:transform .18s cubic-bezier(.2,.8,.2,1),background .22s ease,
      border-color .22s ease,box-shadow .22s ease,filter .22s ease;
      cursor:pointer;
    }
    button:not(:disabled),.nav-links a,.geo-map-btn{touch-action:manipulation}
    button:not(:disabled):hover,.geo-map-btn:hover,.soc-action:hover{
      border-color:rgba(116,235,229,.48)!important;
      box-shadow:0 8px 24px rgba(0,0,0,.22),inset 0 1px 0 rgba(255,255,255,.22),0 0 18px rgba(25,192,186,.09);
      filter:brightness(1.08)
    }
    button:not(:disabled):active,.geo-map-btn:active,.soc-action:active,.nav-links a:active{
      transform:translateY(1px) scale(.975);
      background-image:linear-gradient(145deg,rgba(255,255,255,.16),rgba(25,192,186,.11))!important;
      box-shadow:inset 0 2px 8px rgba(0,0,0,.24),inset 0 1px 0 rgba(255,255,255,.24)!important;
      filter:brightness(1.13)
    }
    button:focus-visible,.geo-map-btn:focus-visible,.nav-links a:focus-visible{
      outline:2px solid rgba(91,225,220,.88);outline-offset:3px
    }
    button:disabled{cursor:not-allowed;opacity:.48}
    .nav-links{align-items:center;justify-content:flex-start;gap:5px;min-width:0}
    .nav-links a{display:inline-flex;align-items:center;justify-content:center;min-height:38px;padding:8px 11px;
      border:1px solid transparent;border-radius:11px;white-space:nowrap}
    .nav-right{display:flex;align-items:center;justify-content:flex-start;gap:8px;flex-wrap:wrap}
    nav{gap:12px;align-items:center;min-height:66px}
    .nav-btn,.ctrl-btn,.btn-primary,.btn-secondary,.geo-map-btn,.soc-action{
      -webkit-backdrop-filter:blur(18px) saturate(165%);backdrop-filter:blur(18px) saturate(165%);
      background-image:linear-gradient(145deg,rgba(255,255,255,.105),rgba(255,255,255,.025));
      border-color:rgba(159,225,225,.22)!important;box-shadow:inset 0 1px 0 rgba(255,255,255,.15),0 5px 18px rgba(0,0,0,.14)
    }
    .geo-visual-layout{grid-template-columns:minmax(0,1fr) minmax(230px,270px);gap:16px}
    #geoMapWrap{height:clamp(420px,48vw,540px);border:1px solid rgba(126,220,232,.2);
      box-shadow:inset 0 0 90px rgba(0,170,220,.13),0 18px 48px rgba(0,0,0,.28),0 0 34px rgba(25,192,186,.06)}
    #geoGlobe{z-index:1}
    #geoGlobe canvas{touch-action:pan-y}
    .geo-globe-side{gap:12px}
    .geo-glass-panel{position:relative;overflow:hidden;border-color:rgba(165,220,245,.2);
      background:linear-gradient(145deg,rgba(255,255,255,.095),rgba(255,255,255,.025) 55%,rgba(25,192,186,.035));
      box-shadow:0 12px 30px rgba(0,0,0,.18),inset 0 1px 0 rgba(255,255,255,.12)}
    .geo-glass-panel:before{content:"";position:absolute;inset:0 0 auto;height:1px;
      background:linear-gradient(90deg,transparent,rgba(220,255,255,.42),transparent);pointer-events:none}
    .geo-map-toolbar{justify-content:flex-start;gap:9px}
    .geo-map-toolbar button{margin:0}
    .geo-map-toolbar .badge{margin-left:auto}
    .geo-analytics-grid{gap:14px}
    .geo-anl-card{min-width:0}
    .main>.card,.soc-panel,.soc-stat{min-width:0}
    @media(max-width:1120px){
      nav{flex-wrap:wrap;padding:12px 16px}
      .nav-links{order:3;width:100%;overflow-x:auto;padding:2px 0 4px}
      .nav-right{margin-left:auto}
      .geo-visual-layout{grid-template-columns:minmax(0,1fr) 230px}
    }
    @media(max-width:820px){
      .geo-visual-layout{grid-template-columns:1fr}
      .geo-globe-side{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
    }
    @media(max-width:560px){
      .geo-globe-side{grid-template-columns:1fr}
      #geoMapWrap{height:360px}
      .nav-right{width:100%}
    }
    @media(prefers-reduced-motion:reduce){
      button,.nav-links a,.geo-map-btn,.soc-action{transition:none!important}
      button:active,.nav-links a:active,.geo-map-btn:active,.soc-action:active{transform:none}
    }
  `;
  const style = document.createElement("style");
  style.id = "sentinel-soc-styles";
  style.textContent = css;
  document.head.appendChild(style);

  const shell = document.createElement("section");
  shell.id = "sentinel-command-center";
  shell.className = "soc-shell";
  shell.innerHTML = `
    <div class="soc-head">
      <div><div class="soc-kicker">Security operations · Live telemetry</div>
        <div class="soc-title">Sentinel Command Center</div>
        <div class="soc-subtitle">Real-time network defence, AI investigations and geographic intelligence.</div>
      </div>
      <div class="soc-head-actions">
        <button class="soc-action" id="soc-open-geo" type="button">◎ Global threat map</button>
        <button class="soc-action" id="soc-open-alerts" type="button">↗ Incident queue</button>
      </div>
    </div>
    <div class="soc-stats">
      <div class="soc-stat"><div class="soc-stat-label">Total detections</div><div class="soc-stat-value" id="soc-total-alerts">0</div><div class="soc-stat-foot">Live IPDS alerts</div></div>
      <div class="soc-stat"><div class="soc-stat-label">High / critical</div><div class="soc-stat-value" id="soc-high-alerts">0</div><div class="soc-stat-foot">Priority incidents</div></div>
      <div class="soc-stat"><div class="soc-stat-label">Contained IPs</div><div class="soc-stat-value" id="soc-blocked-ips">0</div><div class="soc-stat-foot">Existing IPS engine</div></div>
      <div class="soc-stat"><div class="soc-stat-label">System uptime</div><div class="soc-stat-value" id="soc-uptime">00:00:00</div><div class="soc-stat-foot">Capture service runtime</div></div>
    </div>
    <div class="soc-content">
      <section class="soc-panel">
        <div class="soc-panel-head"><div class="soc-panel-title">Sentinel AI Core</div><div class="soc-panel-meta" id="soc-ai-badge">LOCAL · STANDBY</div></div>
        <div class="soc-ai-body">
          <div class="soc-orb-wrap"><div class="soc-orb" id="soc-ai-orb" data-state="idle"></div></div>
          <div class="soc-ai-copy"><div class="soc-ai-state" id="soc-ai-state">AI standing by</div>
            <div class="soc-ai-desc" id="soc-ai-desc">Waiting for a real IPDS alert or investigation event.</div>
            <div class="soc-ai-model" id="soc-ai-model">OLLAMA · qwen2.5:3b</div>
          </div>
        </div>
        <div class="soc-agent-list" id="soc-agent-list">
          <div class="soc-agent" data-agent="Alert Triage Agent" data-status="idle"><span class="soc-agent-dot"></span><span class="soc-agent-name">Alert Triage</span><span class="soc-agent-status">Standby</span></div>
          <div class="soc-agent" data-agent="Log Analysis Agent" data-status="idle"><span class="soc-agent-dot"></span><span class="soc-agent-name">Log Analysis</span><span class="soc-agent-status">Standby</span></div>
          <div class="soc-agent" data-agent="Threat Intelligence Agent" data-status="idle"><span class="soc-agent-dot"></span><span class="soc-agent-name">Threat Intelligence</span><span class="soc-agent-status">Standby</span></div>
          <div class="soc-agent" data-agent="Incident Correlation Agent" data-status="idle"><span class="soc-agent-dot"></span><span class="soc-agent-name">Incident Correlation</span><span class="soc-agent-status">Standby</span></div>
          <div class="soc-agent" data-agent="Response Recommendation Agent" data-status="idle"><span class="soc-agent-dot"></span><span class="soc-agent-name">Response Recommendation</span><span class="soc-agent-status">Standby</span></div>
        </div>
        <div class="soc-geo-strip">
          <div class="soc-geo-chip">Countries <b id="soc-geo-countries">—</b></div>
          <div class="soc-geo-chip">TOR / VPN <b id="soc-geo-tor">—</b></div>
          <div class="soc-geo-chip">GeoIntel <b id="soc-geo-status">OPEN MAP</b></div>
        </div>
      </section>
      <section class="soc-panel soc-activity">
        <div class="soc-panel-head"><div class="soc-panel-title">Live investigation stream</div><div class="soc-panel-meta" id="soc-log-count">WAITING FOR EVENTS</div></div>
        <div class="soc-log" id="soc-live-log"><div class="soc-log-empty">No live events yet. Start packet capture to populate the SOC stream.</div></div>
      </section>
    </div>
  `;
  const overview = document.getElementById("tab-overview");
  const hero = document.getElementById("hero-section");
  if (overview) overview.insertBefore(shell, hero || overview.firstChild);

  const $ = id => document.getElementById(id);
  const eventCount = 0;
  const agents = [
    "Alert Triage Agent","Log Analysis Agent","Threat Intelligence Agent",
    "Incident Correlation Agent","Response Recommendation Agent"
  ];
  const logs = [];
  let aiEnabled = false;
  let modelName = "qwen2.5:3b";
  let currentState = "idle";

  function mirror(sourceId, targetId, fallback) {
    const src = $(sourceId), dst = $(targetId);
    if (dst) dst.textContent = src ? src.textContent.trim() : fallback;
  }
  function refreshMetrics() {
    mirror("s-total-alerts","soc-total-alerts","0");
    mirror("m-high","soc-high-alerts","0");
    mirror("s-blocked-count","soc-blocked-ips","0");
    mirror("s-uptime","soc-uptime","00:00:00");
    mirror("geo-countries","soc-geo-countries","—");
    mirror("geo-tor-count","soc-geo-tor","—");
    const geoValue = $("geo-countries") ? Number($("geo-countries").textContent) : 0;
    if ($("soc-geo-status")) $("soc-geo-status").textContent = geoValue > 0 ? "ACTIVE" : "NO DATA";
  }
  function setAIState(state, title, description) {
    currentState = state;
    const orb = $("soc-ai-orb");
    if (orb) orb.dataset.state = state;
    if ($("soc-ai-state")) $("soc-ai-state").textContent = title;
    if ($("soc-ai-desc")) $("soc-ai-desc").textContent = description;
    if ($("soc-ai-badge")) $("soc-ai-badge").textContent = aiEnabled ? "LOCAL · ENABLED" : "LOCAL · STANDBY";
  }
  function setAgent(name, status) {
    const row = Array.from(document.querySelectorAll(".soc-agent")).find(el => el.dataset.agent === name);
    if (!row) return;
    row.dataset.status = status;
    const label = row.querySelector(".soc-agent-status");
    if (label) label.textContent = status;
  }
  function addLog(title, message, status, timestamp) {
    const host = $("soc-live-log");
    if (!host) return;
    const empty = host.querySelector(".soc-log-empty");
    if (empty) empty.remove();
    const rawTime = String(timestamp || "");
    const date = timestamp ? new Date(timestamp) : new Date();
    const fallbackTime = rawTime.match(/\\d{2}:\\d{2}:\\d{2}/);
    const time = Number.isNaN(date.getTime())
      ? (fallbackTime ? fallbackTime[0] : "--:--:--")
      : date.toLocaleTimeString([], {hour12:false});
    const item = document.createElement("div");
    item.className = "soc-log-item";
    item.dataset.status = status || "info";
    const t = document.createElement("div"); t.className = "soc-log-time"; t.textContent = time;
    const dot = document.createElement("div"); dot.className = "soc-log-dot";
    const body = document.createElement("div");
    const heading = document.createElement("div"); heading.className = "soc-log-title"; heading.textContent = title || "IPDS event";
    const msg = document.createElement("div"); msg.className = "soc-log-message"; msg.textContent = message || "";
    body.append(heading,msg); item.append(t,dot,body); host.prepend(item);
    logs.unshift(item);
    while (host.children.length > 40) host.removeChild(host.lastChild);
    if ($("soc-log-count")) $("soc-log-count").textContent = logs.length + " EVENTS";
  }
  function onProgress(event) {
    if (!event || typeof event !== "object") return;
    const agent = String(event.agent || "Sentinel");
    const status = String(event.status || "info");
    const ip = event.source_ip ? " · " + event.source_ip : "";
    const message = String(event.message || "");
    if (status === "queued") {
      setAIState("thinking","Investigation queued","An alert entered the local Ollama investigation queue.");
    } else if (status === "started") {
      setAIState("analyzing","Analysing telemetry","Sentinel agents are examining supplied IPDS evidence.");
    } else if (status === "completed") {
      if (agent === "Sentinel Orchestrator") setAIState("completed","Investigation complete","Review the findings and advisory recommendation below.");
    } else if (status === "failed") {
      setAIState("failed","Investigation unavailable","The local model did not complete this investigation.");
    }
    if (agents.includes(agent)) setAgent(agent,status);
    if (agent === "Sentinel Orchestrator" && status === "completed") agents.forEach(name => {
      const row = Array.from(document.querySelectorAll(".soc-agent")).find(el => el.dataset.agent === name);
      if (row && row.dataset.status === "started") setAgent(name,"completed");
    });
    addLog(agent + ip, message, status, event.timestamp);
  }
  window.ingestSentinelProgress = onProgress;

  const oldApply = window.sentinelApplySettings;
  window.sentinelApplySettings = function(settings) {
    if (typeof oldApply === "function") oldApply(settings);
    if (settings && typeof settings === "object") {
      aiEnabled = !!settings.ai_enabled;
      modelName = String(settings.ollama_model || modelName);
    }
    if ($("soc-ai-model")) $("soc-ai-model").textContent = "OLLAMA · " + modelName;
    if (currentState === "idle") setAIState("idle",aiEnabled ? "AI ready" : "AI standing by",
      aiEnabled ? "Local analysis is enabled; waiting for a matching IPDS alert." : "Enable Sentinel AI in settings to investigate alerts.");
    else if ($("soc-ai-badge")) $("soc-ai-badge").textContent = aiEnabled ? "LOCAL · ENABLED" : "LOCAL · STANDBY";
  };
  const oldInvestigation = window.ingestSentinelInvestigation;
  window.ingestSentinelInvestigation = function(result) {
    if (typeof oldInvestigation === "function") oldInvestigation(result);
    if (!result) return;
    const failed = result.status !== "completed";
    setAIState(failed ? "failed" : "completed",
      failed ? "Investigation unavailable" : "Investigation complete",
      String(result.agents?.triage?.summary || result.error || "Investigation result received."));
    addLog("Investigation " + (failed ? "failed" : "completed"),
      (result.source_ip || "Unknown source") + " · " + (result.severity || "INFO") +
      " · Recommendation: " + (result.response?.action || "NO_ACTION"),
      failed ? "failed" : "completed", result.timestamp);
  };
  const oldAlert = window.ingestAlert;
  if (typeof oldAlert === "function") {
    window.ingestAlert = function(alert) {
      const result = oldAlert.apply(this, arguments);
      if (alert && typeof alert === "object") {
        addLog("IPDS alert · " + (alert.category || alert.cat || alert.type || "Detection"),
          (alert.src_ip || alert.src || "Unknown source") + " · " +
          (alert.severity || alert.sev || "INFO") + " · " + (alert.message || alert.msg || "Signature matched"),
          "alert", alert.timestamp || alert.time);
      }
      return result;
    };
  }

  $("soc-open-geo")?.addEventListener("click", () => {
    if (typeof window.showTab === "function") window.showTab("geo");
  });
  $("soc-open-alerts")?.addEventListener("click", () => {
    if (typeof window.showTab === "function") window.showTab("alerts");
  });
  refreshMetrics();
  const observer = new MutationObserver(refreshMetrics);
  ["s-total-alerts","m-high","s-blocked-count","s-uptime","geo-countries","geo-tor-count"].forEach(id => {
    const node = $(id);
    if (node) observer.observe(node,{childList:true,characterData:true,subtree:true});
  });
  window.sentinelSoc = {addLog,onProgress,refreshMetrics};
  addLog("Sentinel UI online","Waiting for live Python telemetry; no sample events are generated.","info");
})();