/* Sentinel SOC command center — live UI fed by the Python/Qt bridge.
 * No synthetic alerts or timer-generated activity are used here.
 */
(() => {
  "use strict";

  // Declared before refreshMetrics() can call drawGlobe().
  let globeAngle = 0;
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
    .soc-worker-health{margin:0 16px 14px;padding:9px 10px;border:1px solid rgba(112,164,169,.14);
      border-radius:9px;background:rgba(18,57,70,.22);font:9px 'Space Mono',monospace;color:#91a7a8;
      display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap}
    .soc-worker-health b{color:#19c0ba;font-weight:700}
    .soc-worker-health[data-state="offline"] b{color:#ff718b}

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


    .soc-globe-tools{position:absolute;right:16px;top:14px;z-index:5;display:flex;align-items:center;gap:9px}
    .soc-globe-tools .soc-action{font-size:10px;min-height:34px;padding:7px 11px}
    #soc-threat-mode{font:9px 'Space Mono',monospace;color:#70c9c5;letter-spacing:.7px}
    .soc-threat-tooltip{position:absolute;z-index:8;display:none;pointer-events:none;min-width:210px;max-width:270px;
      padding:12px 14px;border:1px solid rgba(0,240,255,.3);border-radius:12px;
      background:linear-gradient(145deg,rgba(7,19,25,.94),rgba(5,12,17,.88));
      box-shadow:0 12px 34px rgba(0,0,0,.38),0 0 22px rgba(0,240,255,.09);
      -webkit-backdrop-filter:blur(18px) saturate(150%);backdrop-filter:blur(18px) saturate(150%);
      color:#dffafa;font:10px 'Space Mono',monospace;line-height:1.65}
    .soc-threat-tooltip.show{display:block}
    .soc-threat-tooltip .threat-severity{font-weight:800;letter-spacing:1px}
    @media(max-width:650px){.soc-globe-tools{right:8px;top:8px;gap:5px}.soc-globe-tools #soc-threat-mode{display:none}}

    /* Sentinel Overview v2 — compact glass SOC workspace */
    #sentinel-command-center{max-width:none;margin:0;padding:18px 22px 26px 22px} body{padding-left:76px}
    #hero-section,#tab-overview>.section-title,#tab-overview>.main{display:none!important}
    nav{position:fixed!important;z-index:500;left:0;top:0;bottom:0;width:76px;height:100vh;min-height:0;
      padding:14px 8px!important;display:flex!important;flex-direction:column;justify-content:flex-start!important;
      gap:18px!important;border-right:1px solid rgba(25,192,186,.2)!important;border-bottom:0!important}
    .nav-logo{font-size:0!important;justify-content:center;width:100%;height:36px}
    .nav-logo:after{content:"";width:27px;height:27px;border-radius:8px;background:
      linear-gradient(90deg,#19c0ba 0 30%,transparent 30% 36%,#19c0ba 36% 66%,transparent 66% 72%,#19c0ba 72%),
      linear-gradient(#19c0ba 0 30%,transparent 30% 36%,#19c0ba 36% 66%,transparent 66% 72%,#19c0ba 72%);
      filter:drop-shadow(0 0 10px rgba(25,192,186,.35))}
    .nav-links{width:100%;display:flex!important;flex-direction:column;gap:8px!important;overflow:visible!important}
    .nav-links a{width:54px;height:48px;min-height:48px;padding:4px!important;font-size:0!important;flex-direction:column;
      border-radius:13px!important;border:1px solid transparent!important}
    .nav-links a:before{font-size:18px;line-height:1}
    .nav-links a:nth-child(1):before{content:"▦"}.nav-links a:nth-child(2):before{content:"⚑"}
    .nav-links a:nth-child(3):before{content:"⛨"}.nav-links a:nth-child(4):before{content:"⌘"}
    .nav-links a:nth-child(5):before{content:"◉"}.nav-links a:nth-child(6):before{content:"⌁"}
    .nav-links a:nth-child(7):before{content:"◎"}
    .nav-links a.active{background:rgba(25,192,186,.13)!important;border-color:rgba(25,192,186,.35)!important;color:#62e8df!important}
    .nav-right{margin-top:auto;display:flex!important;flex-direction:column;align-items:center!important;width:100%;gap:8px!important}
    .nav-right .nav-status{font-size:0;padding:7px;border-radius:50%;width:30px;height:30px;justify-content:center}
    .nav-right .nav-status #status-dot{width:8px!important;height:8px!important}
    .nav-right .nav-btn{width:54px;padding:7px 2px;font-size:9px!important;white-space:normal}
    .nav-right .sentinel-tools{display:flex;flex-direction:column;width:100%;align-items:center}
    .nav-right .sentinel-btn{width:54px;padding:7px 2px;font-size:9px}
    .soc-head{align-items:center;margin:0 0 14px}
    .soc-title{font-size:30px;letter-spacing:-.8px}
    .soc-head-actions{align-items:center}
    .soc-filterbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
    .soc-filter{border:1px solid rgba(112,164,169,.18);background:rgba(12,29,34,.76);color:#a8c2c1;
      padding:8px 10px;border-radius:10px;font:10px 'Space Mono',monospace}
    .soc-overview-grid{display:grid;grid-template-columns:minmax(0,1fr) 292px;gap:12px}
    .soc-hero-panel,.soc-side-panel,.soc-bottom-panel{border:1px solid rgba(112,164,169,.17);border-radius:16px;
      background:linear-gradient(145deg,rgba(14,34,40,.88),rgba(5,15,19,.94));
      box-shadow:0 14px 38px rgba(0,0,0,.2),inset 0 1px 0 rgba(255,255,255,.04);min-width:0;overflow:hidden}
    .soc-hero-panel{min-height:400px;position:relative}
    .soc-hero-top{display:flex;justify-content:space-between;align-items:center;padding:14px 16px 0;position:relative;z-index:2}
    .soc-panel-caption{font:700 10px 'Space Mono',monospace;letter-spacing:1.3px;color:#9bb8b8;text-transform:uppercase}
    .soc-live-label{font:9px 'Space Mono',monospace;color:#19c0ba}
    .soc-globe-stage{height:clamp(470px,58vh,650px);position:relative;display:grid;place-items:center;overflow:hidden}
    #soc-globe-webgl{position:absolute;inset:0;opacity:0;transition:opacity .45s ease;pointer-events:auto;touch-action:none}
    #soc-globe-webgl.ready{opacity:1}
    #soc-globe-webgl canvas{width:100%;height:100%;display:block;cursor:grab;touch-action:none}
    #soc-globe-webgl canvas:active{cursor:grabbing}
    .soc-globe-stage.webgl-active #soc-globe-canvas{opacity:0}
    .soc-globe-overlay{left:22px;top:22px;max-width:225px;padding:15px}
    .soc-globe-overlay b{font-size:12px}.soc-globe-overlay span{font-size:12px}
    .soc-globe-hint{font-size:10px}
    .soc-hero-panel{min-height:590px}
    .soc-hero-top{padding:18px 22px 0}
    .soc-ai-bar{margin:0 22px 20px;padding:15px 17px;gap:14px}
    .soc-ai-bar .soc-orb{width:34px;height:34px;flex-basis:34px}
    .soc-ai-bar-copy b{font-size:14px}.soc-ai-bar-copy span{font-size:12px}
    .soc-ai-open{padding:12px 17px;font-size:12px;min-height:42px}
    .soc-panel-caption,.soc-side-title{font-size:12px}
    .soc-live-label{font-size:11px}
    .soc-side-panel{padding:19px}
    .soc-side-value{font-size:32px}
    .soc-side-sub{font-size:12px}
    .soc-risk-grid{gap:10px;margin-top:15px}
    .soc-risk-cell{padding:12px}
    .soc-risk-cell b{font-size:21px}.soc-risk-cell span{font-size:11px}
    .soc-kpi{padding:18px 20px;min-height:130px}
    .soc-kpi-label{font-size:11px}.soc-kpi-value{font-size:31px;margin-top:16px}
    .soc-kpi-foot{font-size:11px}
    .soc-chart-area{height:130px}
    .soc-log-compact{max-height:210px;min-height:150px}
    .soc-filter{padding:11px 14px;font-size:11px}
    .soc-action,.nav-right .nav-btn,.nav-right .sentinel-btn{min-height:44px;padding:10px 14px;font-size:12px}
    .nav-links a{width:60px;height:54px;min-height:54px;font-size:0!important}
    .nav-links a:before{font-size:24px;line-height:1}
    .nav-right .nav-btn,.nav-right .sentinel-btn{width:60px}
    #sentinel-command-center{padding-top:22px;padding-bottom:30px}
    @media(max-width:1100px){.soc-globe-stage{height:clamp(420px,54vh,560px)}.soc-hero-panel{min-height:0}}
    @media(max-width:650px){.soc-globe-stage{height:380px}.soc-globe-overlay{left:10px;top:10px;padding:10px;max-width:155px}
      .soc-globe-overlay b,.soc-globe-overlay span{font-size:9px}.soc-globe-hint{font-size:8px}
      .nav-links a{width:54px;height:50px;min-height:50px}.nav-right .nav-btn,.nav-right .sentinel-btn{width:54px}}

    #soc-globe-canvas{width:min(100%,680px);height:100%;display:block;transition:opacity .3s}
    #soc-globe-webgl{position:absolute;inset:0;opacity:0;transition:opacity .35s ease;pointer-events:auto}
    #soc-globe-webgl.ready{opacity:1}
    .soc-globe-stage.webgl-active #soc-globe-canvas{opacity:0}
    .soc-globe-overlay{position:absolute;left:18px;top:20px;max-width:190px;padding:12px;border:1px solid rgba(112,164,169,.16);
      border-radius:12px;background:rgba(5,18,22,.72);backdrop-filter:blur(14px)}
    .soc-globe-overlay b{display:block;font:700 10px 'Space Mono',monospace;color:#c9e5e3;margin-bottom:7px}
    .soc-globe-overlay span{font:10px 'Space Mono',monospace;color:#19c0ba}
    .soc-globe-hint{position:absolute;right:16px;bottom:14px;color:#668081;font:9px 'Space Mono',monospace}
    .soc-ai-bar{display:flex;gap:10px;align-items:center;margin:0 16px 15px;padding:10px 12px;border-radius:12px;
      border:1px solid rgba(25,192,186,.22);background:rgba(25,192,186,.055)}
    .soc-ai-bar .soc-orb{width:26px;height:26px;flex:0 0 26px}
    .soc-ai-bar .soc-orb:before,.soc-ai-bar .soc-orb:after{display:none}
    .soc-ai-bar-copy{min-width:0;flex:1}.soc-ai-bar-copy b{display:block;font-size:11px;color:#dff7f5}
    .soc-ai-bar-copy span{font-size:9px;color:#91a7a8}
    .soc-ai-open{border:1px solid rgba(25,192,186,.3);background:rgba(25,192,186,.12);color:#7cece5;
      border-radius:9px;padding:8px 11px;font:600 10px 'Outfit',sans-serif;cursor:pointer}
    .soc-side-stack{display:grid;grid-template-rows:1fr 1fr;gap:12px}
    .soc-side-panel{padding:14px}
    .soc-side-head{display:flex;justify-content:space-between;align-items:center;margin-bottom:12px}
    .soc-side-title{font:700 10px 'Space Mono',monospace;letter-spacing:1px;color:#b8d0ce;text-transform:uppercase}
    .soc-side-value{font:700 25px 'Space Mono',monospace;color:#efffff;margin:6px 0}
    .soc-side-sub{font-size:10px;color:#789494}
    .soc-risk-grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px}
    .soc-risk-cell{padding:9px;border-radius:10px;background:rgba(255,255,255,.025);border:1px solid rgba(112,164,169,.12)}
    .soc-risk-cell b{display:block;font:700 17px 'Space Mono',monospace;color:#edf7f6}
    .soc-risk-cell span{font-size:9px;color:#91a7a8}
    .soc-bottom-grid{display:grid;grid-template-columns:1.15fr 1fr 1fr 1fr;gap:12px;margin-top:12px}
    .soc-kpi{padding:14px 15px;min-height:104px}
    .soc-kpi-label{font:600 9px 'Space Mono',monospace;letter-spacing:1px;color:#91a7a8;text-transform:uppercase}
    .soc-kpi-value{font:700 25px 'Space Mono',monospace;color:#f0ffff;margin-top:12px}
    .soc-kpi-foot{font-size:9px;color:#789494;margin-top:4px}
    .soc-lower-grid{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:12px;margin-top:12px}
    .soc-chart-area{height:100px;display:flex;align-items:flex-end;gap:5px;padding:10px 2px 0}
    .soc-chart-bar{flex:1;min-width:3px;border-radius:4px 4px 0 0;background:linear-gradient(180deg,#19c0ba,rgba(25,192,186,.16));min-height:2px}
    .soc-chart-empty{width:100%;align-self:center;text-align:center;color:#789494;font-size:10px}
    .soc-log-compact{max-height:165px;min-height:120px}
    .soc-hidden-legacy{display:none!important}
    @media(max-width:1100px){#sentinel-command-center{padding-right:14px}.soc-overview-grid{grid-template-columns:1fr}
      .soc-side-stack{grid-template-columns:1fr 1fr;grid-template-rows:auto}.soc-bottom-grid{grid-template-columns:repeat(2,1fr)}}
    @media(max-width:650px){body{padding-left:68px}#sentinel-command-center{padding:12px 10px 20px 10px}.soc-head{align-items:flex-start;flex-direction:column}
      .soc-side-stack,.soc-lower-grid{grid-template-columns:1fr}.soc-bottom-grid{grid-template-columns:repeat(2,minmax(0,1fr))}
      .soc-globe-stage{height:250px}.soc-globe-overlay{left:8px;top:8px;max-width:145px}.soc-globe-overlay span{font-size:8px}
      nav{width:68px;padding:10px 6px!important}.nav-links a{width:52px}.nav-right .nav-btn,.nav-right .sentinel-btn{width:50px}}
    @media(prefers-reduced-motion:reduce){#soc-globe-canvas{animation:none}}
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
      <div><div class="soc-kicker">GLOBAL SOC · REAL-TIME TELEMETRY</div>
        <div class="soc-title">Security Operations Center</div>
        <div class="soc-subtitle">Threat intelligence and incident monitoring · live IPDS data</div>
      </div>
      <div class="soc-filterbar">
        <span class="soc-filter">TEAM · GLOBAL SOC</span><span class="soc-filter">REGION · ALL OBSERVED</span>
        <span class="soc-filter">SOURCE · LIVE CAPTURE</span>
        <button class="soc-action" id="soc-open-alerts" type="button">Incident queue ↗</button>
      </div>
    </div>
    <div class="soc-overview-grid">
      <section class="soc-hero-panel">
        <div class="soc-hero-top"><div class="soc-panel-caption">Global threat surface</div><div class="soc-live-label">● LIVE · GEO DATA WHEN AVAILABLE</div></div>
        <div class="soc-globe-stage">
          <canvas id="soc-globe-canvas" aria-label="Animated wireframe globe fallback"></canvas><div id="soc-globe-webgl" aria-label="Interactive 3D Earth threat globe"></div>
          <div class="soc-globe-overlay"><b>THREAT ACTIVITY</b><span id="soc-map-count">0 GEO EVENTS</span><div class="soc-side-sub" id="soc-map-state">Waiting for GeoIP observations</div></div>
          <div class="soc-globe-hint">DRAG TO ROTATE · SCROLL TO ZOOM · HOVER NODES / ARCS</div>
          <div class="soc-globe-tools"><button class="soc-action" id="soc-demo-toggle" type="button" aria-pressed="false">Demo simulation: OFF</button><span id="soc-threat-mode">LIVE DATA MODE</span></div>
          <div id="soc-threat-tooltip" class="soc-threat-tooltip" role="status" aria-live="polite"></div>
        </div>
        <div class="soc-ai-bar">
          <div class="soc-orb" id="soc-ai-orb" data-state="idle"></div>
          <div class="soc-ai-bar-copy"><b id="soc-ai-state">AI standing by</b><span id="soc-ai-desc">Waiting for a real IPDS alert or investigation event.</span>
            <div class="soc-ai-model" id="soc-ai-model">OLLAMA · qwen2.5:3b</div></div>
          <button class="soc-ai-open" id="soc-ai-open-settings" type="button">AI CONTROL</button>
        </div>
      </section>
      <div class="soc-side-stack">
        <section class="soc-side-panel">
          <div class="soc-side-head"><div class="soc-side-title">Global threat radar</div><span class="soc-live-label">OBSERVED</span></div>
          <div class="soc-side-value" id="soc-radar-count">—</div><div class="soc-side-sub">Unique source IPs with available geo records</div>
          <div class="soc-risk-grid">
            <div class="soc-risk-cell"><b id="soc-risk-high">0</b><span>High / Critical</span></div>
            <div class="soc-risk-cell"><b id="soc-risk-medium">0</b><span>Medium</span></div>
            <div class="soc-risk-cell"><b id="soc-risk-low">0</b><span>Low / Info</span></div>
            <div class="soc-risk-cell"><b id="soc-risk-blocked">0</b><span>Blocked IPs</span></div>
          </div>
        </section>
        <section class="soc-side-panel">
          <div class="soc-side-head"><div class="soc-side-title">AI threat detection</div><span class="soc-live-label" id="soc-ai-badge">LOCAL · STANDBY</span></div>
          <div class="soc-side-sub">Local model confidence is shown only after an investigation returns a value.</div>
          <div class="soc-risk-grid">
            <div class="soc-risk-cell"><b id="soc-confidence">—</b><span>Latest confidence</span></div>
            <div class="soc-risk-cell"><b id="soc-investigations">0</b><span>UI investigations</span></div>
          </div>
          <div class="soc-agent-list" id="soc-agent-list">
            <div class="soc-agent" data-agent="Alert Triage Agent" data-status="idle"><span class="soc-agent-dot"></span><span class="soc-agent-name">Alert Triage</span><span class="soc-agent-status">Standby</span></div>
            <div class="soc-agent" data-agent="Log Analysis Agent" data-status="idle"><span class="soc-agent-dot"></span><span class="soc-agent-name">Log Analysis</span><span class="soc-agent-status">Standby</span></div>
            <div class="soc-agent" data-agent="Threat Intelligence Agent" data-status="idle"><span class="soc-agent-dot"></span><span class="soc-agent-name">Threat Intel</span><span class="soc-agent-status">Standby</span></div>
            <div class="soc-agent" data-agent="Incident Correlation Agent" data-status="idle"><span class="soc-agent-dot"></span><span class="soc-agent-name">Correlation</span><span class="soc-agent-status">Standby</span></div>
            <div class="soc-agent" data-agent="Response Recommendation Agent" data-status="idle"><span class="soc-agent-dot"></span><span class="soc-agent-name">Response Advice</span><span class="soc-agent-status">Standby</span></div>
          </div>
          <div class="soc-worker-health" id="soc-worker-health" data-state="unknown">
            <span>AI WORKER · <b id="soc-worker-state">WAITING FOR TELEMETRY</b></span>
            <span>OLLAMA · <b id="soc-model-state">UNKNOWN</b></span>
            <span>SURICATA · <b id="soc-suricata-state">DISABLED</b></span>
            <span>QUEUE · <b id="soc-worker-queue">—</b></span>
            <span>DROPPED · <b id="soc-worker-dropped">—</b></span>
            <span>DB PENDING · <b id="soc-db-pending">—</b></span>
            <span>DB DROPPED · <b id="soc-db-dropped">—</b></span>
          </div>
        </section>
      </div>
    </div>
    <div class="soc-bottom-grid">
      <div class="soc-bottom-panel soc-kpi"><div class="soc-kpi-label">Total detections</div><div class="soc-kpi-value" id="soc-total-alerts">0</div><div class="soc-kpi-foot">Live IPDS alerts</div></div>
      <div class="soc-bottom-panel soc-kpi"><div class="soc-kpi-label">High / critical</div><div class="soc-kpi-value" id="soc-high-alerts">0</div><div class="soc-kpi-foot">Priority alerts observed</div></div>
      <div class="soc-bottom-panel soc-kpi"><div class="soc-kpi-label">Contained IPs</div><div class="soc-kpi-value" id="soc-blocked-ips">0</div><div class="soc-kpi-foot">Firewall state from backend</div></div>
      <div class="soc-bottom-panel soc-kpi"><div class="soc-kpi-label">Capture uptime</div><div class="soc-kpi-value" id="soc-uptime">00:00:00</div><div class="soc-kpi-foot">Monitoring service runtime</div></div>
    </div>
    <div class="soc-lower-grid">
      <section class="soc-bottom-panel soc-kpi">
        <div class="soc-side-head"><div class="soc-side-title">Live alert activity</div><span class="soc-live-label" id="soc-log-count">WAITING FOR EVENTS</span></div>
        <div class="soc-chart-area" id="soc-activity-chart"><div class="soc-chart-empty">No alert history received yet</div></div>
        <div class="soc-side-sub">Bars represent alert and investigation events received by this interface; no sample activity is generated.</div>
      </section>
      <section class="soc-bottom-panel soc-kpi">
        <div class="soc-side-head"><div class="soc-side-title">Live investigation stream</div><button class="soc-action" id="soc-open-geo" type="button">Geo Intel ↗</button></div>
        <div class="soc-log soc-log-compact" id="soc-live-log"><div class="soc-log-empty">No live events yet. Start packet capture to populate the SOC stream.</div></div>
      </section>
    </div>
  `;
  const overview = document.getElementById("tab-overview");
  const hero = document.getElementById("hero-section");
  if (overview) {
    overview.insertBefore(shell, hero || overview.firstChild);
    if (hero) hero.classList.add("soc-hidden-legacy");
    const legacyTitle = overview.querySelector(":scope > .section-title");
    const legacyMain = overview.querySelector(":scope > .main");
    if (legacyTitle) legacyTitle.classList.add("soc-hidden-legacy");
    if (legacyMain) legacyMain.classList.add("soc-hidden-legacy");
  }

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
    mirror("m-medium","soc-risk-medium","0");
    mirror("m-low","soc-risk-low","0");
    mirror("m-blocked","soc-risk-blocked","0");
    mirror("s-blocked-count","soc-blocked-ips","0");
    mirror("s-uptime","soc-uptime","00:00:00");
    mirror("geo-countries","soc-geo-countries","—");
    mirror("geo-tor-count","soc-geo-tor","—");
    const geoValue = $("geo-countries") ? Number($("geo-countries").textContent) : 0;
    if ($("soc-geo-status")) $("soc-geo-status").textContent = geoValue > 0 ? "ACTIVE" : "NO DATA";
    const geoRows = (Array.isArray(window._geoAllRows) ? window._geoAllRows : []).filter(row => row && Number.isFinite(Number(row.latitude ?? row.lat)) && Number.isFinite(Number(row.longitude ?? row.lon)));
    const geoSources = new Set(geoRows.map(row => row && (row.src_ip || row.ip || row.source_ip)).filter(Boolean));
    if ($("soc-radar-count")) $("soc-radar-count").textContent = geoSources.size ? String(geoSources.size) : "—";
    if ($("soc-map-count")) $("soc-map-count").textContent = geoRows.length + " GEO EVENTS";
    if ($("soc-map-state")) $("soc-map-state").textContent = geoRows.length ? "GeoIP observations received" : "Waiting for GeoIP observations";
    if ($("soc-investigations")) $("soc-investigations").textContent = String(logs.filter(item => item.classList.contains("soc-log-item")).length ? logs.filter(item => item.textContent.includes("Investigation")).length : 0);
    drawGlobe();
    syncSocGlobe();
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
    renderActivityChart();
    refreshMetrics();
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

  window.ingestSentinelHealth = function(health) {
    if (!health || typeof health !== "object") return;
    const running = health.running === true;
    const panel = $("soc-worker-health");
    if (panel) panel.dataset.state = running ? "online" : "offline";
    if ($("soc-worker-state")) $("soc-worker-state").textContent = running ? "ONLINE" : "OFFLINE";
    const modelStatus = String(health.model_status || "unknown").toLowerCase();
    if ($("soc-model-state")) $("soc-model-state").textContent =
      modelStatus === "available" ? "ONLINE" : modelStatus === "unavailable" ? "OFFLINE" : "UNKNOWN";
    const suricata = health.suricata && typeof health.suricata === "object"
      ? health.suricata : {};
    if ($("soc-suricata-state")) $("soc-suricata-state").textContent =
      !suricata.enabled ? "DISABLED" :
      suricata.running && suricata.status === "watching" ? "WATCHING" :
      suricata.running ? String(suricata.status || "STARTING").toUpperCase() : "STOPPED";
    if ($("soc-worker-queue")) $("soc-worker-queue").textContent =
      String(Number(health.queue_depth) || 0) + "/" + String(Number(health.queue_capacity) || 0);
    if ($("soc-worker-dropped")) $("soc-worker-dropped").textContent =
      String(Number(health.dropped) || 0);
    const db = health.packet_buffer && typeof health.packet_buffer === "object"
      ? health.packet_buffer : {};
    if ($("soc-db-pending")) $("soc-db-pending").textContent = String(Number(db.queued) || 0);
    if ($("soc-db-dropped")) $("soc-db-dropped").textContent = String(Number(db.dropped) || 0);
  };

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
  let latestConfidence = null;
  const oldInvestigation = window.ingestSentinelInvestigation;
  window.ingestSentinelInvestigation = function(result) {
    if (typeof oldInvestigation === "function") oldInvestigation(result);
    if (!result) return;
    const failed = result.status !== "completed";
    if (!failed && Number.isFinite(Number(result.confidence))) {
      latestConfidence = Math.max(0,Math.min(100,Number(result.confidence)));
      if ($("soc-confidence")) $("soc-confidence").textContent = latestConfidence + "%";
    }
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

  $("soc-ai-open-settings")?.addEventListener("click", () => {
    const button = $("sentinel-settings-btn");
    if (button) button.click();
    else toast("Sentinel AI settings are not available yet","warn");
  });
  $("soc-open-geo")?.addEventListener("click", () => {
    if (typeof window.showTab === "function") window.showTab("geo");
  });
  $("soc-open-alerts")?.addEventListener("click", () => {
    if (typeof window.showTab === "function") window.showTab("alerts");
  });
  refreshMetrics();
  const observer = new MutationObserver(refreshMetrics);
  ["s-total-alerts","m-high","m-medium","m-low","m-blocked","s-blocked-count","s-uptime","geo-countries","geo-tor-count"].forEach(id => {
    const node = $(id);
    if (node) observer.observe(node,{childList:true,characterData:true,subtree:true});
  });
  function renderActivityChart() {
    const host = $("soc-activity-chart");
    if (!host) return;
    const now = Date.now(), buckets = new Array(12).fill(0);
    const telemetryLogs = logs.filter(item => !item.querySelector(".soc-log-title")?.textContent.includes("Sentinel UI online"));
    telemetryLogs.forEach(item => {
      const raw = item.querySelector(".soc-log-time")?.textContent || "";
      const parsed = new Date();
      const parts = raw.split(":").map(Number);
      if (parts.length === 3 && parts.every(Number.isFinite)) parsed.setHours(parts[0],parts[1],parts[2],0);
      else return;
      const age = Math.max(0,Math.floor((now-parsed.getTime())/60000));
      if (age < 12) buckets[11-age] += 1;
    });
    const max = Math.max(1,...buckets);
    if (!telemetryLogs.length) { host.innerHTML = '<div class="soc-chart-empty">No alert history received yet</div>'; return; }
    host.innerHTML = buckets.map((value,index) =>
      '<div class="soc-chart-bar" title="'+value+' events" style="height:'+Math.max(3,(value/max)*88)+'%"></div>'
    ).join("");
  }
  function drawGlobe() {
    const canvas = $("soc-globe-canvas");
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(window.devicePixelRatio || 1,2);
    const width = Math.round(rect.width*dpr), height = Math.round(rect.height*dpr);
    if (canvas.width !== width || canvas.height !== height) { canvas.width=width; canvas.height=height; }
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,rect.width,rect.height);
    const cx=rect.width/2, cy=rect.height/2, radius=Math.min(rect.height*.43,rect.width*.31);
    const grad=ctx.createRadialGradient(cx-radius*.25,cy-radius*.35,radius*.08,cx,cy,radius*1.18);
    grad.addColorStop(0,"rgba(25,192,186,.18)");grad.addColorStop(.72,"rgba(8,48,58,.12)");grad.addColorStop(1,"rgba(2,8,12,0)");
    ctx.fillStyle=grad;ctx.beginPath();ctx.arc(cx,cy,radius*1.25,0,Math.PI*2);ctx.fill();
    ctx.strokeStyle="rgba(55,220,211,.55)";ctx.lineWidth=1.2;ctx.beginPath();ctx.arc(cx,cy,radius,0,Math.PI*2);ctx.stroke();
    for(let lat=-60;lat<=60;lat+=20){
      const y=cy-Math.sin(lat*Math.PI/180)*radius, rx=Math.cos(lat*Math.PI/180)*radius;
      ctx.beginPath();ctx.ellipse(cx,y,rx,Math.max(2,radius*.12),0,0,Math.PI*2);
      ctx.strokeStyle="rgba(71,206,203,.22)";ctx.lineWidth=.7;ctx.stroke();
    }
    for(let lon=0;lon<180;lon+=20){
      ctx.beginPath();ctx.ellipse(cx,cy,Math.abs(Math.sin((lon+globeAngle)*Math.PI/180))*radius,radius,0,0,Math.PI*2);
      ctx.strokeStyle="rgba(71,206,203,.18)";ctx.lineWidth=.7;ctx.stroke();
    }
    const rows=(Array.isArray(window._geoAllRows)?window._geoAllRows:[]).filter(row => row && Number.isFinite(Number(row.latitude ?? row.lat)) && Number.isFinite(Number(row.longitude ?? row.lon)));
    rows.slice(-80).forEach(row=>{
      const lat=Number(row.latitude ?? row.lat), lon=Number(row.longitude ?? row.lon);
      if(!Number.isFinite(lat)||!Number.isFinite(lon))return;
      const l=(lon+globeAngle)*Math.PI/180, p=lat*Math.PI/180;
      const x=cx+radius*Math.cos(p)*Math.sin(l), y=cy-radius*Math.sin(p);
      const front=Math.cos(l)>=-.08;
      if(!front)return;
      ctx.beginPath();ctx.arc(x,y,2.4,0,Math.PI*2);ctx.fillStyle="#ff718b";ctx.shadowColor="#ff718b";ctx.shadowBlur=10;ctx.fill();ctx.shadowBlur=0;
    });
    globeAngle=(globeAngle+.12)%360;
  }
  let socThree = null, socScene = null, socCamera = null, socRenderer = null;
  let socEarthGroup = null, socPointCloud = null, socNetworkGroup = null, socNodeMeshes = [];
  let socOrbitalGroup = null, socAnimationFrame = 0, socGlobeReady = false;
  let socDrag = false, socPointer = null, socLastPointer = null, socVelocityX = 0, socVelocityY = 0;
  let socGlobeScale = 1, socResizeObserver = null;
  const SOC_EARTH_RADIUS = 2.0;
  const SOC_HUBS = [
    {name:"New York",lat:40.7128,lon:-74.006},{name:"London",lat:51.5072,lon:-.1276},
    {name:"Frankfurt",lat:50.1109,lon:8.6821},{name:"Dubai",lat:25.2048,lon:55.2708},
    {name:"Mumbai",lat:19.076,lon:72.8777},{name:"Singapore",lat:1.3521,lon:103.8198},
    {name:"Tokyo",lat:35.6762,lon:139.6503},{name:"Sydney",lat:-33.8688,lon:151.2093},
    {name:"Sao Paulo",lat:-23.5505,lon:-46.6333},{name:"San Francisco",lat:37.7749,lon:-122.4194}
  ];
  function socLatLon(lat,lon,radius) {
    const phi=(90-lat)*Math.PI/180, theta=(lon+180)*Math.PI/180;
    return new socThree.Vector3(-radius*Math.sin(phi)*Math.cos(theta),radius*Math.cos(phi),radius*Math.sin(phi)*Math.sin(theta));
  }
  function socLoadScript(url,globalName) {
    return new Promise((resolve,reject)=>{
      if(window[globalName]){resolve(window[globalName]);return;}
      const found=[...document.scripts].find(item=>item.src===url);
      if(found){found.addEventListener("load",()=>resolve(window[globalName]),{once:true});found.addEventListener("error",reject,{once:true});return;}
      const script=document.createElement("script");script.src=url;script.async=true;
      script.onload=()=>window[globalName]?resolve(window[globalName]):reject(new Error(globalName+" did not initialize"));
      script.onerror=()=>reject(new Error("Could not load "+globalName));document.head.appendChild(script);
    });
  }
  function socAddArc(group,start,end,index) {
    const mid=start.clone().add(end).multiplyScalar(.5).normalize().multiplyScalar(SOC_EARTH_RADIUS*(1.13+(index%3)*.045));
    const curve=new socThree.QuadraticBezierCurve3(start,mid,end);
    const geometry=new socThree.TubeGeometry(curve,42,.006,5,false);
    const material=new socThree.MeshBasicMaterial({color:index%2?0x14b8a6:0x00f0ff,transparent:true,opacity:.48});
    group.add(new socThree.Mesh(geometry,material));
  }
  function socCreateNetwork() {
    socNetworkGroup=new socThree.Group();socEarthGroup.add(socNetworkGroup);
    const hubVectors=SOC_HUBS.map(hub=>socLatLon(hub.lat,hub.lon,SOC_EARTH_RADIUS*1.012));
    const material=new socThree.MeshBasicMaterial({color:0x00f0ff,transparent:true,opacity:.9});
    SOC_HUBS.forEach((hub,index)=>{
      const node=new socThree.Mesh(new socThree.SphereGeometry(.025,12,12),material.clone());
      node.position.copy(hubVectors[index]);socNetworkGroup.add(node);socNodeMeshes.push(node);
      const halo=new socThree.Mesh(new socThree.SphereGeometry(.052,12,12),
        new socThree.MeshBasicMaterial({color:0x14b8a6,transparent:true,opacity:.18,wireframe:true}));
      halo.position.copy(hubVectors[index]);socNetworkGroup.add(halo);socNodeMeshes.push(halo);
      socAddArc(socNetworkGroup,hubVectors[index],hubVectors[(index+1)%hubVectors.length],index);
      if(index%2===0)socAddArc(socNetworkGroup,hubVectors[index],hubVectors[(index+3)%hubVectors.length],index+1);
    });
    const wireMaterial=new socThree.LineBasicMaterial({color:0x14b8a6,transparent:true,opacity:.19});
    for(let lat=-60;lat<=60;lat+=30){
      const pts=[];for(let lon=0;lon<=360;lon+=3)pts.push(socLatLon(lat,lon,SOC_EARTH_RADIUS*1.004));
      socNetworkGroup.add(new socThree.Line(new socThree.BufferGeometry().setFromPoints(pts),wireMaterial));
    }
    for(let lon=0;lon<180;lon+=30){
      const pts=[];for(let lat=-90;lat<=90;lat+=3)pts.push(socLatLon(lat,lon,SOC_EARTH_RADIUS*1.004));
      socNetworkGroup.add(new socThree.Line(new socThree.BufferGeometry().setFromPoints(pts),wireMaterial));
    }
  }
  async function socCreateLandParticles() {
    const [d3,topology]=await Promise.all([
      socLoadScript("https://cdn.jsdelivr.net/npm/d3-geo@3/dist/d3-geo.min.js","d3"),
      fetch("https://cdn.jsdelivr.net/npm/world-atlas@2/land-110m.json").then(response=>{if(!response.ok)throw new Error("Land geometry download failed");return response.json();})
    ]);
    const topo=await socLoadScript("https://cdn.jsdelivr.net/npm/topojson-client@3/dist/topojson-client.min.js","topojson");
    const land=topo.feature(topology,topology.objects.land);
    const positions=[],colors=[],sizes=[];
    for(let lat=-82;lat<=82;lat+=2.15){
      for(let lon=-180;lon<180;lon+=2.15){
        if(!d3.geoContains(land,[lon,lat]))continue;
        const p=socLatLon(lat,lon,SOC_EARTH_RADIUS*1.008);
        positions.push(p.x,p.y,p.z);
        const shade=(Math.sin((lat+90)*.11+lon*.04)+1)*.5;
        const color=new socThree.Color().setHSL(.49+shade*.035,.95,.48+shade*.15);
        colors.push(color.r,color.g,color.b);sizes.push(.014+(shade*.006));
      }
    }
    const geometry=new socThree.BufferGeometry();
    geometry.setAttribute("position",new socThree.Float32BufferAttribute(positions,3));
    geometry.setAttribute("color",new socThree.Float32BufferAttribute(colors,3));
    const material=new socThree.PointsMaterial({size:.022,vertexColors:true,transparent:true,opacity:.96,
      blending:socThree.AdditiveBlending,depthWrite:false,sizeAttenuation:true});
    socPointCloud=new socThree.Points(geometry,material);socEarthGroup.add(socPointCloud);
    const dotCount=positions.length/3;
    const haloGeometry=new socThree.SphereGeometry(SOC_EARTH_RADIUS*.997,64,64);
    const haloMaterial=new socThree.ShaderMaterial({transparent:true,side:socThree.BackSide,depthWrite:false,
      blending:socThree.AdditiveBlending,vertexShader:"varying vec3 vNormal; varying vec3 vView; void main(){vec4 mv=modelViewMatrix*vec4(position,1.0);vNormal=normalize(normalMatrix*normal);vView=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}",
      fragmentShader:"varying vec3 vNormal; varying vec3 vView; void main(){float rim=pow(1.0-max(dot(normalize(vNormal),normalize(vView)),0.0),2.8);gl_FragColor=vec4(0.0,0.85,1.0,rim*.62);}"});
    socEarthGroup.add(new socThree.Mesh(haloGeometry,haloMaterial));
    console.info("[Sentinel SOC] Holographic land particle globe ready:",dotCount,"land points");
  }
  function socCreateOrbitalRings() {
    socOrbitalGroup=new socThree.Group();socEarthGroup.add(socOrbitalGroup);
    [2.42,2.58,2.72].forEach((radius,index)=>{
      const ring=new socThree.Mesh(new socThree.TorusGeometry(radius,.0025,4,220),
        new socThree.MeshBasicMaterial({color:index===1?0x00f0ff:0x14b8a6,transparent:true,opacity:index===1?.2:.12}));
      ring.rotation.x=.35+index*.28;ring.rotation.y=.18+index*.43;socOrbitalGroup.add(ring);
    });
  }
  function socCreateThreatPoints() {
    const group=new socThree.Group();socEarthGroup.add(group);
    socGeoPoints().forEach((row,index)=>{
      const lat=Number(row.latitude??row.lat),lon=Number(row.longitude??row.lon);
      const pos=socLatLon(lat,lon,SOC_EARTH_RADIUS*1.035);
      const node=new socThree.Mesh(new socThree.SphereGeometry(.027,10,10),
        new socThree.MeshBasicMaterial({color:0xff6688,transparent:true}));
      node.position.copy(pos);node.userData.phase=index*.7;group.add(node);socNodeMeshes.push(node);
    });
    group.name="live-threat-points";socEarthGroup.add(group);
  }

  // Live threat layer: arcs, moving beams, endpoint stars and radar ripples.
  const socLiveThreats = [];
  const SOC_THREAT_TTL = 9000;
  const SOC_SEVERITY = {critical:0xff3b5c,high:0xff3b5c,medium:0xf59e0b,suspicious:0xf59e0b,blocked:0x00f0ff,normal:0x00f0ff,low:0x00f0ff};
  let socDemoTimer = null, socDemoEnabled = false, socThreatSocket = null, socThreatApiTimer = null, socRaycaster = null, socPointerNdc = null, socInteractionUntil = 0;
  const socThreatTooltip = () => $("soc-threat-tooltip");
  function socThreatColor(severity){return SOC_SEVERITY[String(severity||"medium").toLowerCase()] ?? SOC_SEVERITY.medium;}
  function socThreatLabel(severity){return String(severity||"MEDIUM").toUpperCase();}
  function socThreatDispose(item){
    [item.arc,item.beam,...item.nodes,...item.ripples].forEach(object=>{
      if(!object)return;socEarthGroup?.remove(object);
      object.geometry?.dispose?.();if(Array.isArray(object.material))object.material.forEach(m=>m.dispose());else object.material?.dispose?.();
    });
  }
  function addLiveThreat(input){
    if(!socThree||!socEarthGroup||!input||typeof input!=="object")return false;
    const startLat=Number(input.startLat),startLng=Number(input.startLng);
    if(!Number.isFinite(startLat)||!Number.isFinite(startLng)||Math.abs(startLat)>90||Math.abs(startLng)>180)return false;
    const endLat=Number(input.endLat),endLng=Number(input.endLng);
    const hasEnd=Number.isFinite(endLat)&&Number.isFinite(endLng)&&Math.abs(endLat)<=90&&Math.abs(endLng)<=180;
    const severity=String(input.severity||"medium").toLowerCase(),color=socThreatColor(severity);
    const start=socLatLon(startLat,startLng,SOC_EARTH_RADIUS*1.018);
    const end=hasEnd?socLatLon(endLat,endLng,SOC_EARTH_RADIUS*1.018):null;
    let curve=null,arc=null,beam=null;
    if(hasEnd){
      const mid=start.clone().add(end).multiplyScalar(.5).normalize().multiplyScalar(SOC_EARTH_RADIUS*(1.18+Math.min(start.distanceTo(end)*.06,.32)));
      curve=new socThree.QuadraticBezierCurve3(start,mid,end);
      arc=new socThree.Mesh(new socThree.TubeGeometry(curve,64,.008,5,false),
        new socThree.MeshBasicMaterial({color,transparent:true,opacity:.48,depthWrite:false}));
      arc.userData.threat=true;
      beam=new socThree.Mesh(new socThree.SphereGeometry(.035,12,12),
        new socThree.MeshBasicMaterial({color,transparent:true,opacity:1}));
    }
    const nodes=[],ripples=[];
    (hasEnd?[start,end]:[start]).forEach((point,index)=>{
      const star=new socThree.Group();star.position.copy(point);
      const core=new socThree.Mesh(new socThree.SphereGeometry(.035,12,12),new socThree.MeshBasicMaterial({color}));
      const halo=new socThree.Mesh(new socThree.SphereGeometry(.07,12,12),new socThree.MeshBasicMaterial({color,transparent:true,opacity:.2,wireframe:true}));
      star.add(core,halo);star.userData.threat=true;star.userData.threatInfo={...input,severity};socEarthGroup.add(star);nodes.push(star);
      const ripple=new socThree.Mesh(new socThree.TorusGeometry(.065,.003,5,36),
        new socThree.MeshBasicMaterial({color,transparent:true,opacity:.75,depthWrite:false}));
      ripple.position.copy(point.clone().multiplyScalar(1.002));ripple.quaternion.setFromUnitVectors(new socThree.Vector3(0,0,1),point.clone().normalize());
      ripple.userData.phase=index*.5;socEarthGroup.add(ripple);ripples.push(ripple);
    });
    if(arc&&beam){
      arc.userData.threatInfo=beam.userData.threatInfo={...input,severity};
      socEarthGroup.add(arc,beam);
    }
    const item={arc,beam,nodes,ripples,curve,created:performance.now(),info:{...input,severity},color};
    socLiveThreats.push(item);
    while(socLiveThreats.length>48){const old=socLiveThreats.shift();socThreatDispose(old);}
    return true;
  }
  window.addLiveThreat=addLiveThreat;
  function socUpdateThreats(now){
    for(let i=socLiveThreats.length-1;i>=0;i--){
      const item=socLiveThreats[i],age=now-item.created;
      if(age>SOC_THREAT_TTL){socThreatDispose(item);socLiveThreats.splice(i,1);continue;}
      const progress=(age%2600)/2600;
      if(item.beam&&item.curve)item.beam.position.copy(item.curve.getPoint(progress));
      const fade=Math.min(1,(SOC_THREAT_TTL-age)/1800);
      if(item.arc)item.arc.material.opacity=.48*fade;
      if(item.beam)item.beam.material.opacity=fade;
      item.nodes.forEach((node,index)=>node.scale.setScalar(1+.18*Math.sin(now*.006+index)));
      item.ripples.forEach((ring,index)=>{
        const phase=((age/1450+index*.5)%1),scale=.8+phase*3.1;
        ring.scale.setScalar(scale);ring.material.opacity=(1-phase)*.58*fade;
      });
    }
  }
  function socThreatDetails(info){
    const esc=value=>String(value??"—").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
    return '<div><span class="threat-severity" style="color:#'+socThreatColor(info.severity).toString(16).padStart(6,"0")+'">'+esc(socThreatLabel(info.severity))+'</span> · '+esc(info.type||"Suspicious activity")+'</div>'+
      '<div>'+esc(info.sourceIp||"Unknown source")+' · '+esc(info.sourceCountry||"Country unavailable")+'</div>'+
      '<div>→ '+esc(info.targetLocation||(Number.isFinite(Number(info.endLat))&&Number.isFinite(Number(info.endLng))?Number(info.endLat).toFixed(2)+', '+Number(info.endLng).toFixed(2):"Destination coordinates unavailable"))+'</div>'+
      '<div>TIME · '+esc(info.timestamp||new Date().toLocaleTimeString())+'</div>';
  }
  function socBindThreatHover(canvas){
    if(!socRaycaster){socRaycaster=new socThree.Raycaster();socRaycaster.params.Line.threshold=.06;socPointerNdc=new socThree.Vector2();}
    canvas.addEventListener("pointermove",event=>{
      if(socDrag)return;
      const rect=canvas.getBoundingClientRect();socPointerNdc.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1);
      socRaycaster.setFromCamera(socPointerNdc,socCamera);
      const targets=[];socLiveThreats.forEach(item=>targets.push(...(item.arc?[item.arc]:[]),...item.nodes));
      const hit=socRaycaster.intersectObjects(targets,true)[0],tip=socThreatTooltip();
      if(hit){
        socInteractionUntil=performance.now()+3000;
        const info=hit.object.userData.threatInfo||hit.object.parent?.userData.threatInfo||socLiveThreats.find(item=>item.arc===hit.object||item.nodes.includes(hit.object.parent))?.info;
        if(info&&tip){tip.innerHTML=socThreatDetails(info);tip.style.left=Math.min(event.clientX-rect.left+14,Math.max(8,rect.width-285))+"px";tip.style.top=Math.max(8,event.clientY-rect.top-20)+"px";tip.classList.add("show");}
      }else if(tip)tip.classList.remove("show");
    });
    canvas.addEventListener("pointerleave",()=>{socThreatTooltip()?.classList.remove("show");socInteractionUntil=performance.now()+3000;});
  }
  function socDemoThreat(){
    const starts=[{lat:37.77,lng:-122.42,ip:"198.51.100.24",country:"United States"},{lat:51.5,lng:-.12,ip:"203.0.113.41",country:"United Kingdom"},{lat:35.68,lng:139.69,ip:"192.0.2.87",country:"Japan"},{lat:55.75,lng:37.62,ip:"198.51.100.62",country:"Demo region"},{lat:-23.55,lng:-46.63,ip:"203.0.113.19",country:"Brazil"}];
    const targets=[{lat:19.076,lng:72.878,name:"Mumbai, India"},{lat:28.614,lng:77.209,name:"New Delhi, India"},{lat: FrankfurtLat(),lng:8.68,name:"Frankfurt, Germany"},{lat:1.352,lng:103.82,name:"Singapore"}];
    const a=starts[Math.floor(Math.random()*starts.length)],b=targets[Math.floor(Math.random()*targets.length)];
    const severity=["critical","medium","suspicious","blocked"][Math.floor(Math.random()*4)];
    addLiveThreat({startLat:a.lat,startLng:a.lng,endLat:b.lat,endLng:b.lng,type:["DDoS","SQL Injection","Brute Force","Port Scan"][Math.floor(Math.random()*4)],severity,sourceIp:a.ip,sourceCountry:a.country,targetLocation:b.name,timestamp:new Date().toLocaleTimeString(),demo:true});
  }
  function FrankfurtLat(){return 50.11;}
  function setThreatDemoMode(enabled){
    socDemoEnabled=!!enabled;
    if(socDemoTimer){clearInterval(socDemoTimer);socDemoTimer=null;}
    if(socDemoEnabled){socDemoThreat();socDemoTimer=setInterval(socDemoThreat,1500);}
    const button=$("soc-demo-toggle"),mode=$("soc-threat-mode");
    if(button){button.textContent="Demo simulation: "+(socDemoEnabled?"ON":"OFF");button.setAttribute("aria-pressed",String(socDemoEnabled));}
    if(mode)mode.textContent=socDemoEnabled?"DEMO SIMULATION · SYNTHETIC":"LIVE DATA MODE";
  }
  window.setThreatDemoMode=setThreatDemoMode;
  window.connectThreatApi=function(endpoint,intervalMs=3000){
    let parsed;
    try{parsed=new URL(endpoint,window.location.href);}catch(_){throw new Error("A valid Flask/API URL is required");}
    if(!["http:","https:"].includes(parsed.protocol))throw new Error("A Flask/API http(s) endpoint is required");
    if(socThreatApiTimer){clearInterval(socThreatApiTimer);socThreatApiTimer=null;}
    if(socThreatSocket){socThreatSocket.close();socThreatSocket=null;}
    setThreatDemoMode(false);
    const poll=async()=>{
      try{
        const response=await fetch(parsed.href,{headers:{Accept:"application/json"},cache:"no-store"});
        if(!response.ok)throw new Error("Threat API returned HTTP "+response.status);
        const payload=await response.json(),items=Array.isArray(payload)?payload:(Array.isArray(payload.threats)?payload.threats:[payload]);
        items.forEach(addLiveThreat);
      }catch(error){console.warn("[Sentinel SOC] Threat API polling failed:",error);}
    };
    poll();socThreatApiTimer=setInterval(poll,Math.max(1500,Number(intervalMs)||3000));
    const mode=$("soc-threat-mode");if(mode)mode.textContent="FLASK API · LIVE";
    return ()=>{if(socThreatApiTimer)clearInterval(socThreatApiTimer);socThreatApiTimer=null;};
  };
  window.connectThreatWebSocket=function(url){
    if(socThreatApiTimer){clearInterval(socThreatApiTimer);socThreatApiTimer=null;}
    if(socThreatSocket){socThreatSocket.close();socThreatSocket=null;}
    if(typeof url!=="string"||!/^wss?:\/\//i.test(url))throw new Error("A ws:// or wss:// URL is required");
    setThreatDemoMode(false);socThreatSocket=new WebSocket(url);
    socThreatSocket.addEventListener("message",event=>{try{addLiveThreat(JSON.parse(event.data));}catch(error){console.warn("[Sentinel SOC] Invalid threat WebSocket message",error);}});
    return socThreatSocket;
  };
  function socInitThree() {
    const host=$("soc-globe-webgl");if(!host||socRenderer)return;
    const THREE=window.THREE;if(!THREE)return;
    socThree=THREE;socScene=new THREE.Scene();socScene.background=null;
    socCamera=new THREE.PerspectiveCamera(38,Math.max(host.clientWidth,1)/Math.max(host.clientHeight,1),.1,100);
    socCamera.position.set(0,0,8.7);
    socRenderer=new THREE.WebGLRenderer({antialias:true,alpha:true,powerPreference:"high-performance"});
    socRenderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
    socRenderer.setSize(host.clientWidth||640,host.clientHeight||470);
    socRenderer.setClearColor(0x05080b,0);host.replaceChildren(socRenderer.domElement);
    socEarthGroup=new THREE.Group();socScene.add(socEarthGroup);
    const ocean=new THREE.Mesh(new THREE.SphereGeometry(SOC_EARTH_RADIUS,64,64),
      new THREE.MeshPhongMaterial({color:0x06151d,emissive:0x031018,shininess:24,transparent:true,opacity:.94}));
    socEarthGroup.add(ocean);
    socScene.add(new THREE.AmbientLight(0x3a7d89,.7));
    const key=new THREE.PointLight(0x00eaff,2.2,18);key.position.set(4,3,5);socScene.add(key);
    const fill=new THREE.PointLight(0x14b8a6,1.2,16);fill.position.set(-4,-1,-4);socScene.add(fill);
    socCreateNetwork();socCreateOrbitalRings();socCreateThreatPoints();
    const resize=()=>{
      if(!socRenderer||!host.clientWidth||!host.clientHeight)return;
      socCamera.aspect=host.clientWidth/host.clientHeight;socCamera.updateProjectionMatrix();
      socRenderer.setSize(host.clientWidth,host.clientHeight);
    };
    if(window.ResizeObserver){socResizeObserver=new ResizeObserver(resize);socResizeObserver.observe(host);}
    window.addEventListener("resize",resize);
    const canvas=socRenderer.domElement;
    socBindThreatHover(canvas);
    canvas.addEventListener("pointerdown",event=>{socDrag=true;socInteractionUntil=performance.now()+3000;socPointer=event.pointerId;socLastPointer={x:event.clientX,y:event.clientY};canvas.setPointerCapture(event.pointerId);});
    canvas.addEventListener("pointermove",event=>{
      if(!socDrag||event.pointerId!==socPointer)return;
      const dx=event.clientX-socLastPointer.x,dy=event.clientY-socLastPointer.y;
      socInteractionUntil=performance.now()+3000;socEarthGroup.rotation.y+=dx*.006;socEarthGroup.rotation.x=Math.max(-.65,Math.min(.65,socEarthGroup.rotation.x+dy*.004));
      socVelocityX=dx*.0004;socVelocityY=dy*.0003;socLastPointer={x:event.clientX,y:event.clientY};
    });
    const stopDrag=event=>{if(event.pointerId===socPointer){socDrag=false;socPointer=null;setTimeout(()=>{if(!socDrag)socVelocityX=0;},3000);}};
    canvas.addEventListener("pointerup",stopDrag);canvas.addEventListener("pointercancel",stopDrag);
    canvas.addEventListener("wheel",event=>{event.preventDefault();socGlobeScale=Math.max(.78,Math.min(1.35,socGlobeScale+(event.deltaY>0?-.06:.06)));socCamera.position.z=8.7/socGlobeScale;},{passive:false});
    $("soc-demo-toggle")?.addEventListener("click",()=>setThreatDemoMode(!socDemoEnabled));
    socGlobeReady=true;host.classList.add("ready");host.closest(".soc-globe-stage")?.classList.add("webgl-active");
    socCreateLandParticles().catch(error=>console.warn("[Sentinel SOC] Land particle layer unavailable; dark globe and network overlay retained.",error));
    syncSocGlobeThree();
    animateThreeGlobe();
  }
  function syncSocGlobeThree() {
    if(!socEarthGroup)return;
    const group=socEarthGroup.getObjectByName("live-threat-points");if(!group)return;
    group.clear();
    socGeoPoints().forEach((row,index)=>{
      const pos=socLatLon(Number(row.latitude??row.lat),Number(row.longitude??row.lon),SOC_EARTH_RADIUS*1.035);
      const node=new socThree.Mesh(new socThree.SphereGeometry(.027,10,10),
        new socThree.MeshBasicMaterial({color:0xff6688,transparent:true}));
      node.position.copy(pos);node.userData.phase=index*.7;group.add(node);
    });
  }
  function animateThreeGlobe() {
    if(!socRenderer)return;
    socAnimationFrame=requestAnimationFrame(animateThreeGlobe);
    const t=performance.now()*.001;
    socUpdateThreats(performance.now());
    if(!socDrag && performance.now()>socInteractionUntil){
      socEarthGroup.rotation.y+=.00055+socVelocityX;socEarthGroup.rotation.x+=(0-socEarthGroup.rotation.x)*.002;
      socVelocityX*=.94;socVelocityY*=.94;
    }
    socNodeMeshes.forEach((node,index)=>{const pulse=1+Math.sin(t*2.1+(node.userData.phase||index))*.24;node.scale.setScalar(pulse);});
    const live=socEarthGroup.getObjectByName("live-threat-points");
    if(live)live.children.forEach(node=>{const pulse=1+Math.sin(t*3+(node.userData.phase||0))*.65;node.scale.setScalar(pulse);});
    if(socOrbitalGroup)socOrbitalGroup.rotation.z=Math.sin(t*.12)*.035;
    socRenderer.render(socScene,socCamera);
  }
  function socGeoPoints() {
    return (Array.isArray(window._geoAllRows)?window._geoAllRows:[]).filter(row =>
      row && Number.isFinite(Number(row.latitude??row.lat)) && Number.isFinite(Number(row.longitude??row.lon))).slice(-250);
  }
  function syncSocGlobe() { syncSocGlobeThree(); }
  function loadSocGlobe3D() {
    Promise.all([
      socLoadScript("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js","THREE")
    ]).then(socInitThree).catch(error=>console.warn("[Sentinel SOC] Three.js unavailable; using 2D fallback.",error));
  }
  let globeFrame=0;
  function animateGlobe(){drawGlobe();globeFrame=requestAnimationFrame(animateGlobe);}
  loadSocGlobe3D();
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) animateGlobe(); else drawGlobe();
  window.addEventListener("resize",drawGlobe);
  window.sentinelSoc = {addLog,onProgress,refreshMetrics,drawGlobe,renderActivityChart};
  addLog("Sentinel UI online","Waiting for live Python telemetry; no sample events are generated.","info");
})();