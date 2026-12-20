/* Sentinel Liquid Glass UI polish — presentation only; preserves existing handlers. */
(function () {
  'use strict';
  if (window.__sentinelGlassUIInstalled) return;
  window.__sentinelGlassUIInstalled = true;

  const css = `
    :root {
      --glass-edge: rgba(190,245,255,.17);
      --glass-fill: rgba(16,35,48,.58);
      --glass-cyan: #19c0ba;
    }
    /* Give the dashboard more useful horizontal room without changing card spans. */
    .hero, .section-title, .main,
    #tab-geo > .section-title,
    #tab-geo > div[style*="max-width"] {
      max-width: 1560px !important;
    }
    .main { padding-left: clamp(16px,2.2vw,34px); padding-right: clamp(16px,2.2vw,34px); gap: clamp(12px,1.25vw,20px); }
    .card, .geo-anl-card, .geo-stat-card, .geo-glass-panel {
      border-color: var(--glass-edge);
      box-shadow: inset 0 1px 0 rgba(255,255,255,.045), 0 12px 34px rgba(0,0,0,.18);
    }
    .geo-visual-layout {
      display:grid !important;
      grid-template-columns:minmax(0,1fr) minmax(230px,285px) !important;
      align-items:stretch;
      gap:16px !important;
    }
    #geoMapWrap {
      min-width:0;
      width:100%;
      height:clamp(390px,54vh,590px) !important;
      border:1px solid rgba(75,205,220,.22);
      border-radius:18px;
      overflow:hidden;
      background:radial-gradient(ellipse at 50% 46%,rgba(16,77,94,.26),rgba(2,8,15,.98) 72%);
      box-shadow:inset 0 0 50px rgba(25,192,186,.07),0 18px 45px rgba(0,0,0,.28);
    }
    #geoGlobe { position:absolute; inset:0; z-index:2; }
    #geoGlobe canvas { display:block; max-width:100%; }
    #geoMapWrap.globe-ready #geoMapCanvas { opacity:0 !important; pointer-events:none !important; }
    .geo-globe-side { min-width:0; display:flex; flex-direction:column; gap:12px; }
    .geo-glass-panel {
      background:linear-gradient(145deg,rgba(24,55,69,.66),rgba(7,17,27,.72)) !important;
      border:1px solid rgba(155,232,240,.17) !important;
      border-radius:16px !important;
      padding:18px !important;
      backdrop-filter:blur(22px) saturate(155%);
      -webkit-backdrop-filter:blur(22px) saturate(155%);
    }
    .geo-side-value { text-shadow:0 0 22px rgba(25,192,186,.24); }
    .geo-map-toolbar { display:flex; align-items:center; justify-content:flex-start !important; gap:10px; flex-wrap:wrap; }
    /* Consistent Liquid Glass controls. No overlay intercepts clicks. */
    button, .ctrl-btn, .nav-btn, .btn-primary, .btn-secondary,
    .geo-block-btn, .geo-unblock-btn, .unblock-btn, .feed-action {
      position:relative;
      isolation:isolate;
      overflow:hidden;
      cursor:pointer !important;
      pointer-events:auto !important;
      user-select:none;
      -webkit-tap-highlight-color:transparent;
      transition:transform .18s cubic-bezier(.2,.8,.2,1),
                 background .22s ease,border-color .22s ease,
                 box-shadow .22s ease,filter .22s ease !important;
    }
    button::before, .ctrl-btn::before, .nav-btn::before,
    .btn-primary::before, .btn-secondary::before {
      content:"";
      position:absolute;
      inset:0;
      border-radius:inherit;
      pointer-events:none;
      background:linear-gradient(125deg,rgba(255,255,255,.16),transparent 42%,rgba(25,192,186,.08));
      opacity:.52;
      z-index:-1;
    }
    button:hover, .ctrl-btn:hover, .nav-btn:hover,
    .btn-primary:hover, .btn-secondary:hover {
      transform:translateY(-1px);
      border-color:rgba(105,225,230,.58) !important;
      box-shadow:0 8px 24px rgba(0,190,190,.12),inset 0 1px 0 rgba(255,255,255,.12);
      filter:brightness(1.08);
    }
    button:active, .ctrl-btn:active, .nav-btn:active,
    .btn-primary:active, .btn-secondary:active,
    button.glass-pressed {
      transform:translateY(1px) scale(.975) !important;
      background-color:rgba(36,132,143,.34) !important;
      box-shadow:inset 0 2px 12px rgba(0,0,0,.28),0 0 0 1px rgba(120,235,240,.2) !important;
      filter:brightness(1.16);
    }
    button:focus-visible, a:focus-visible, [role="button"]:focus-visible {
      outline:2px solid rgba(92,225,230,.9) !important;
      outline-offset:3px;
    }
    .geo-map-toolbar .ctrl-btn, .control-bar .ctrl-btn {
      min-height:34px;
      padding:7px 13px;
      border-radius:11px;
      background:linear-gradient(145deg,rgba(34,72,86,.66),rgba(9,22,33,.78)) !important;
      border:1px solid rgba(180,235,240,.2) !important;
      backdrop-filter:blur(16px) saturate(150%);
      -webkit-backdrop-filter:blur(16px) saturate(150%);
      color:#d8f5f5 !important;
    }
    .geo-analytics-grid { gap:16px !important; }
    @media (max-width:900px) {
      .geo-visual-layout { grid-template-columns:minmax(0,1fr) !important; }
      .geo-globe-side { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); }
      #geoMapWrap { height:420px !important; }
    }
    @media (max-width:560px) {
      .geo-globe-side { grid-template-columns:1fr; }
      #geoMapWrap { height:340px !important; }
    }
    @media (prefers-reduced-motion:reduce) {
      button, .ctrl-btn, .nav-btn, .btn-primary, .btn-secondary { transition:none !important; }
    }
  `;
  const style = document.createElement('style');
  style.id = 'sentinel-liquid-glass-overrides';
  style.textContent = css;
  document.head.appendChild(style);

  // Delegated press feedback; original onclick handlers remain untouched.
  document.addEventListener('pointerdown', function (event) {
    const control = event.target.closest('button, .ctrl-btn, .nav-btn, .btn-primary, .btn-secondary');
    if (!control || control.disabled) return;
    control.classList.add('glass-pressed');
  }, true);
  ['pointerup','pointercancel','pointerleave'].forEach(function (name) {
    document.addEventListener(name, function (event) {
      const control = event.target.closest && event.target.closest('.glass-pressed');
      if (control) control.classList.remove('glass-pressed');
    }, true);
  });
  document.addEventListener('click', function (event) {
    const control = event.target.closest('button, .ctrl-btn, .nav-btn, .btn-primary, .btn-secondary');
    if (control && !control.disabled) {
      control.setAttribute('data-last-activated', String(Date.now()));
    }
  }, true);
})();
