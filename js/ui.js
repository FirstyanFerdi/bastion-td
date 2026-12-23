'use strict';
/* HUD, SVG icon set, shop dock, inspector, overlays */

/* ============================================================
   UI
   ============================================================ */

/* hand-drawn vector icon set (no emoji, no external assets) */
const ICONS = {
  shield: ['<path d="M12 3l7.5 3v5.2c0 4.6-3.1 8.2-7.5 9.8-4.4-1.6-7.5-5.2-7.5-9.8V6z"/><path d="M9 12l2.2 2.2L15.5 10"/>', 0],
  coin: ['<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.6"/>', 0],
  wave: ['<path d="M2.5 14.5c2.2 0 2.2-5 4.5-5s2.3 5 4.5 5 2.2-5 4.5-5 2.3 5 4.5 5"/><path d="M3 19h18"/>', 0],
  target: ['<circle cx="12" cy="12" r="7"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/>', 0],
  flag: ['<path d="M6 21V3.5"/><path d="M6 4.5h12l-3 4 3 4H6"/>', 0],
  play: ['<path d="M7 4.5l12.5 7.5L7 19.5z"/>', 1],
  pause: ['<rect x="6" y="4.5" width="4.2" height="15"/><rect x="13.8" y="4.5" width="4.2" height="15"/>', 1],
  ff: ['<path d="M3.5 5l8.5 7-8.5 7zM12 5l8.5 7-8.5 7z"/>', 1],
  speaker: ['<path d="M4 9.5h3.8L13 5v14l-5.2-4.5H4z"/><path d="M16 9c1.5 1.5 1.5 4.5 0 6"/><path d="M18.6 6.4c3 3 3 8.2 0 11.2"/>', 0],
  muted: ['<path d="M4 9.5h3.8L13 5v14l-5.2-4.5H4z"/><path d="M16.5 9.5l5 5M21.5 9.5l-5 5"/>', 0],
  up: ['<path d="M12 20V5M5.5 11.5L12 5l6.5 6.5"/>', 0],
  arrow: ['<path d="M4 12h15M13 6l6 6-6 6"/>', 0],
  redo: ['<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>', 0],
  inf: ['<path d="M12 12c-2-2.6-3.7-4-5.7-4a4 4 0 0 0 0 8c2 0 3.7-1.4 5.7-4s3.7-4 5.7-4a4 4 0 0 1 0 8c-2 0-3.7-1.4-5.7-4z"/>', 0],
  tag: ['<path d="M3.5 12.5L12 4h8v8l-8.5 8.5z"/><circle cx="16" cy="8" r="1.3"/>', 0],
  wrench: ['<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>', 0],
  spark: ['<path d="M12 2.5L14.5 9.5L21.5 12L14.5 14.5L12 21.5L9.5 14.5L2.5 12L9.5 9.5z"/>', 1],
  bolt: ['<path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>', 1]
};
function svg(n, cls) {
  const i = ICONS[n] || ['<circle cx="12" cy="12" r="6"/>', 0];
  return '<svg class="ico' + (i[1] ? ' f' : '') + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true">' + i[0] + '</svg>';
}
const LOGO = '<svg class="logo" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 2.5l11.5 6.5v14L16 29.5 4.5 23V9z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 20.5l6-8.5 6 8.5" fill="none" stroke="#e2a72e" stroke-width="2.6" stroke-linejoin="round"/></svg>';
const hud = {};
function setHTML(id, html) { const k = 'h:' + id; if (hud[k] !== html) { hud[k] = html; $(id).innerHTML = html; } }
function setText(id, v) { if (hud[id] !== v) { hud[id] = v; $(id).textContent = v; return true; } return false; }
function setCls(id, cls, on) { const k = id + '.' + cls; if (hud[k] !== on) { hud[k] = on; $(id).classList.toggle(cls, on); } }

function statRows(type, i, branch) {
  const def = TD[type];
  const s = branch && def.branches[branch] ? def.branches[branch] : (def.tiers[i] || def.tiers[0]);
  const f1 = v => String(Math.round(v * 10) / 10);
  switch (type) {
    case 'gatling': return [['DMG', String(s.dmg)], ['RATE', f1(s.rate) + (s.maxRate ? '-' + f1(s.maxRate) : '') + '/s'], ['RANGE', f1(s.range) + ' t'], ['POWER', '-' + (s.power || 2) + ' MW']];
    case 'plasma': return [['DMG', String(s.dmg)], ['RATE', f1(s.rate) + '/s'], ['RANGE', f1(s.range) + ' t'], ['POWER', '-' + (s.power || 5) + ' MW']];
    case 'cryo': return [['SLOW', Math.round(s.slow * 100) + '%'], ['BRITTLE', '+' + Math.round(s.brittle * 100) + '% dmg'], ['RANGE', f1(s.range) + ' t'], ['POWER', '-' + (s.power || 4) + ' MW']];
    case 'tesla': return [['DMG', String(s.dmg)], ['RATE', f1(s.rate) + '/s'], ['RANGE', f1(s.range) + ' t'], ['POWER', '-' + (s.power || 6) + ' MW']];
    case 'relay': return [['SUPPLY', '+' + (s.powerSupply || 25) + ' MW'], ['RANGE', f1(s.range) + ' t'], ['OVERDRIVE', s.overdriveBoost ? '+100% Rate' : '+75% Rate'], ['ROLE', 'Power Grid']];
    case 'fusion_hellfire': return [['DMG', s.dmg + ' × 2'], ['RATE', f1(s.rate) + '/s'], ['SPLASH', f1(s.splash) + ' t'], ['MAGMA', s.magmaDps + ' DPS (' + s.magmaDur + 's)']];
    case 'fusion_deathray': return [['DMG', String(s.dmg)], ['PIERCE', 'Screen-Wide'], ['CHAIN', s.chainDmg + ' (' + s.chains + 'x)'], ['STUN', s.stun + 's EMP']];
    case 'fusion_zero': return [['SUPPLY', '+' + (s.powerSupply || 50) + ' MW'], ['SLOW', Math.round((s.slow || 0.65) * 100) + '% Blizzard'], ['STASIS', s.pulseFreeze + 's Freeze'], ['INTERVAL', 'Every ' + s.pulseInterval + 's']];
    case 'fusion_antimatter': return [['DMG', String(s.dmg)], ['EXECUTE', '<25% HP'], ['VORTEX', f1(s.pullRadius) + ' t Gravity'], ['RATE', f1(s.rate) + '/s']];
    default: return [['DMG', String(s.dmg)], ['RATE', f1(s.rate) + '/s'], ['RANGE', f1(s.range) + ' t'], ['POWER', '-' + (s.power || 8) + ' MW']];
  }
}
function drawMegastructureDockIcon(ic, mk, md) {
  if (!ic) return;
  ic.clearRect(0, 0, 48, 48);
  const col = (md && md.color) ? md.color : '#f59e0b';
  ic.fillStyle = '#090e17';
  ic.fillRect(4, 4, 40, 40);
  ic.strokeStyle = col;
  ic.lineWidth = 2;
  ic.strokeRect(4, 4, 40, 40);
  ic.fillStyle = col;
  ic.fillRect(5, 5, 5, 5);
  ic.fillRect(38, 5, 5, 5);
  ic.fillRect(5, 38, 5, 5);
  ic.fillRect(38, 38, 5, 5);

  if (mk === 'ion_uplink') {
    ic.strokeStyle = '#38bdf8';
    ic.lineWidth = 1.8;
    ic.beginPath();
    ic.arc(24, 24, 11, 0, Math.PI * 2);
    ic.stroke();
    ic.fillStyle = '#bae6fd';
    ic.beginPath();
    ic.arc(24, 24, 4.5, 0, Math.PI * 2);
    ic.fill();
    ic.strokeStyle = 'rgba(56,189,248,0.7)';
    ic.lineWidth = 1.2;
    ic.beginPath();
    ic.moveTo(24, 8); ic.lineTo(24, 40);
    ic.moveTo(8, 24); ic.lineTo(40, 24);
    ic.stroke();
  } else if (mk === 'drone_carrier') {
    ic.fillStyle = '#064e3b';
    ic.fillRect(12, 14, 24, 20);
    ic.strokeStyle = '#10b981';
    ic.lineWidth = 1.5;
    ic.strokeRect(12, 14, 24, 20);
    ic.strokeStyle = '#34d399';
    ic.lineWidth = 1.5;
    ic.beginPath();
    ic.moveTo(24, 16); ic.lineTo(24, 22);
    ic.moveTo(24, 26); ic.lineTo(24, 32);
    ic.stroke();
    ic.fillStyle = '#a7f3d0';
    ic.beginPath();
    ic.arc(17, 24, 2.5, 0, Math.PI * 2);
    ic.arc(31, 24, 2.5, 0, Math.PI * 2);
    ic.fill();
  } else if (mk === 'tectonic_siphon') {
    ic.strokeStyle = '#f59e0b';
    ic.lineWidth = 1.6;
    ic.beginPath();
    ic.arc(24, 24, 13, 0, Math.PI * 2);
    ic.stroke();
    ic.beginPath();
    ic.arc(24, 24, 7, 0, Math.PI * 2);
    ic.stroke();
    ic.fillStyle = '#fbbf24';
    ic.beginPath();
    ic.moveTo(24, 15); ic.lineTo(29, 31); ic.lineTo(19, 31);
    ic.closePath();
    ic.fill();
  } else {
    ic.strokeStyle = '#fff';
    ic.lineWidth = 1.6;
    ic.beginPath();
    ic.arc(24, 24, 10, 0, Math.PI * 2);
    ic.stroke();
    ic.fillStyle = col;
    ic.beginPath();
    ic.arc(24, 24, 5, 0, Math.PI * 2);
    ic.fill();
  }
}

function drawBarricadeDockIcon(ic) {
  if (!ic) return;
  ic.clearRect(0, 0, 48, 48);
  ic.fillStyle = '#090e17';
  ic.fillRect(4, 4, 40, 40);
  ic.strokeStyle = '#38bdf8';
  ic.lineWidth = 2;
  ic.strokeRect(4, 4, 40, 40);
  ic.fillStyle = '#1e293b';
  ic.fillRect(10, 16, 28, 16);
  ic.strokeStyle = '#f59e0b';
  ic.lineWidth = 1.5;
  ic.strokeRect(10, 16, 28, 16);
  ic.strokeStyle = '#fbbf24';
  ic.lineWidth = 1.8;
  ic.beginPath();
  ic.moveTo(14, 18); ic.lineTo(19, 30);
  ic.moveTo(21, 18); ic.lineTo(26, 30);
  ic.moveTo(28, 18); ic.lineTo(33, 30);
  ic.stroke();
  ic.fillStyle = '#38bdf8';
  ic.fillRect(20, 8, 8, 5);
}

function drawPrismDockIcon(ic) {
  if (!ic) return;
  ic.clearRect(0, 0, 48, 48);
  ic.fillStyle = '#090e17';
  ic.fillRect(4, 4, 40, 40);
  ic.strokeStyle = '#38bdf8';
  ic.lineWidth = 2;
  ic.strokeRect(4, 4, 40, 40);
  // Triangle Prism
  ic.fillStyle = 'rgba(56,189,248,0.2)';
  ic.strokeStyle = '#38bdf8';
  ic.lineWidth = 1.8;
  ic.beginPath();
  ic.moveTo(24, 10);
  ic.lineTo(38, 36);
  ic.lineTo(10, 36);
  ic.closePath();
  ic.fill();
  ic.stroke();
  // Refracted Light Beams
  ic.strokeStyle = '#a855f7';
  ic.lineWidth = 2;
  ic.beginPath();
  ic.moveTo(6, 26);
  ic.lineTo(20, 24);
  ic.stroke();
  ic.strokeStyle = '#38bdf8';
  ic.beginPath();
  ic.moveTo(24, 24);
  ic.lineTo(42, 14);
  ic.stroke();
}

function buildDock() {
  const dock = $('dock'); dock.innerHTML = '';
  TKEYS.forEach((k, idx) => {
    const d = TD[k], el = document.createElement('div');
    el.className = 'shop'; el.dataset.type = k; el.style.setProperty('--tc', d.color);
    const s = d.tiers[0];
    const cost = typeof getTowerCost === 'function' ? getTowerCost(k) : d.cost;
    const stats = statRows(k, 0).slice(0, 4).map(r => '<span><em>' + r[0] + '</em> ' + r[1] + '</span>').join('');
    el.innerHTML = '<span class="key">' + (idx + 1) + '</span><canvas width="48" height="48"></canvas><div class="meta"><div class="nm">' + d.name + '</div><div class="cost"><i class="coin"></i>' + cost + '</div><div class="role">' + d.role + '</div></div>' +
      '<div class="tip"><b>' + d.name + '</b>' + d.tip + '<div class="st">' + stats + '</div></div>';
    dock.appendChild(el);
    const ic = el.querySelector('canvas').getContext('2d');
    ic.scale(1.0, 1.0);
    drawTowerSprite(ic, k, 0, { x: 24, y: 24, angle: -Math.PI / 4, spin: 0.6, charge: 1 }, 0.9);
  });

  // 8.0 Megastructure Dock Facilities
  if (typeof MEGASTRUCTURE_CONFIG !== 'undefined') {
    Object.keys(MEGASTRUCTURE_CONFIG).forEach(mk => {
      const md = MEGASTRUCTURE_CONFIG[mk];
      const el = document.createElement('div');
      el.className = 'shop megastructure-shop';
      el.dataset.megaType = mk;
      el.style.setProperty('--tc', md.color);
      el.style.borderTop = '2px solid ' + md.color;
      const dispName = md.shortName || md.name;
      const dispRole = md.dockRole || md.role;
      el.innerHTML = '<span class="key" style="background:' + md.color + ';color:#0f172a">2x2</span><canvas width="48" height="48"></canvas><div class="meta"><div class="nm" style="color:' + md.color + '">' + dispName + '</div><div class="cost"><i class="coin"></i>' + md.cost + '</div><div class="role">' + dispRole + '</div></div>' +
        '<div class="tip"><b style="color:' + md.color + '">★ MEGASTRUCTURE (2x2): ' + md.name + '</b>' + md.desc + '<div class="st"><span><em>POWER</em> -' + md.power + ' MW</span><span><em>LIFESPAN</em> ' + (md.maxDurability || 3) + ' WAVES</span></div></div>';
      dock.appendChild(el);
      const ic = el.querySelector('canvas').getContext('2d');
      drawMegastructureDockIcon(ic, mk, md);
    });
  }

  // 9.0 Deployable Road Barricade Facility
  const barEl = document.createElement('div');
  barEl.className = 'shop deployable-shop';
  barEl.dataset.deployType = 'barricade';
  barEl.style.setProperty('--tc', '#38bdf8');
  barEl.style.borderTop = '2px solid #38bdf8';
  barEl.innerHTML = '<span class="key" style="background:#38bdf8;color:#0f172a">B</span><canvas width="48" height="48"></canvas><div class="meta"><div class="nm" style="color:#38bdf8">Barricade</div><div class="cost"><i class="coin"></i>40</div><div class="role">Road Block</div></div>' +
    '<div class="tip"><b style="color:#38bdf8">★ DEPLOYABLE BARRICADE (400 HP)</b>Deploy a heavy barricade on any road tile for 40 Gold. Stops hostiles and absorbs enemy attacks!</div>';
  dock.appendChild(barEl);
  const barIc = barEl.querySelector('canvas').getContext('2d');
  drawBarricadeDockIcon(barIc);

  // 10.0 Deployable Photon Prism Facility
  const prismEl = document.createElement('div');
  prismEl.className = 'shop deployable-shop';
  prismEl.dataset.deployType = 'prism';
  prismEl.style.setProperty('--tc', '#38bdf8');
  prismEl.style.borderTop = '2px solid #38bdf8';
  prismEl.innerHTML = '<span class="key" style="background:#38bdf8;color:#0f172a">P</span><canvas width="48" height="48"></canvas><div class="meta"><div class="nm" style="color:#38bdf8">Prism</div><div class="cost"><i class="coin"></i>60</div><div class="role">Optical Deflect</div></div>' +
    '<div class="tip"><b style="color:#38bdf8">★ PHOTON REFLECTION PRISM (60G)</b>Deploy an optical prism on ground tiles. Bends lasers & sabots 90°. 3 connected prisms form a Singularity Pen (-60% Speed, -10% Armor/s)!</div>';
  dock.appendChild(prismEl);
  const prismIc = prismEl.querySelector('canvas').getContext('2d');
  drawPrismDockIcon(prismIc);
}
function selectShop(type) {
  if (!G || (G.state !== 'prep' && G.state !== 'active')) return;
  if (G.placing === type) { G.placing = null; Sfx.play('click'); return; }
  G.placing = type; G.placingMegastructure = null; G.sel = null; G.casting = null; G.uiDirty = true; Sfx.play('click');
  const cost = typeof getTowerCost === 'function' ? getTowerCost(type) : TD[type].cost;
  if (G.gold < cost) {
    const el = document.querySelector('.shop[data-type="' + type + '"]');
    if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  }
}
function selectMegaShop(type) {
  if (!G || (G.state !== 'prep' && G.state !== 'active')) return;
  if (G.placingMegastructure === type) { G.placingMegastructure = null; Sfx.play('click'); return; }
  G.placingMegastructure = type; G.placing = null; G.sel = null; G.casting = null; G.uiDirty = true; Sfx.play('click');
}
function renderInspector() {
  const box = $('inspector');
  const t = G.sel;
  if (!t) {
    if (G.placingPrism) {
      box.innerHTML = '<h3>DEPLOYING DEFENSE</h3>' +
        '<div class="insp-name"><canvas id="inspIcon" width="48" height="48"></canvas><div><h4 style="color:#38bdf8">Photon Reflection Prism</h4><small>OPTICAL DEFLECTOR · <i class="coin"></i>60</small></div></div>' +
        '<div class="stats-grid">' +
        '<div class="srow"><span>DEFLECT</span><span class="sv">90° Angle</span></div>' +
        '<div class="srow"><span>STASIS</span><span class="sv">Singularity Pen</span></div>' +
        '<div class="srow"><span>SLOW</span><span class="sv">-60% Speed</span></div>' +
        '<div class="srow"><span>SHRED</span><span class="sv">-10% Armor/s</span></div>' +
        '</div>' +
        '<div class="note" style="border-left:3px solid #38bdf8;background:rgba(56,189,248,0.12);color:#f8fafc;margin:6px 0">Optical crystalline prism. Bends energy lasers and kinetic sabot rounds. Align 3 prisms in a triangle to form a high-gravity stasis zone.</div>' +
        '<div class="note">Click a free grid tile to construct. Press [R] when selected to rotate angle. Esc / Right-Click to cancel.</div>';
      const ic = $('inspIcon');
      if (ic) drawPrismDockIcon(ic.getContext('2d'));
      return;
    }
    if (G.placingBarricade) {
      const bCost = typeof DESTRUCTIBLE_TERRAIN_CONFIG !== 'undefined' ? DESTRUCTIBLE_TERRAIN_CONFIG.barricadeCost : 40;
      box.innerHTML = '<h3>DEPLOYING DEFENSE</h3>' +
        '<div class="insp-name"><canvas id="inspIcon" width="48" height="48"></canvas><div><h4 style="color:#38bdf8">Road Barricade</h4><small>FORTIFICATION · <i class="coin"></i>' + bCost + '</small></div></div>' +
        '<div class="stats-grid">' +
        '<div class="srow"><span>HP</span><span class="sv">400 HP</span></div>' +
        '<div class="srow"><span>ARMOR</span><span class="sv">Heavy Alloy</span></div>' +
        '<div class="srow"><span>BLOCK</span><span class="sv">Full Path</span></div>' +
        '<div class="srow"><span>POWER</span><span class="sv">0 MW</span></div>' +
        '</div>' +
        '<div class="note">Click any road tile to deploy heavy barricade. Blocks enemy movement and absorbs attacks. Esc / Right-Click to cancel.</div>';
      const ic = $('inspIcon');
      if (ic) drawBarricadeDockIcon(ic.getContext('2d'));
      return;
    }
    if (G.placingMegastructure && typeof MEGASTRUCTURE_CONFIG !== 'undefined' && MEGASTRUCTURE_CONFIG[G.placingMegastructure]) {
      const mk = G.placingMegastructure;
      const d = MEGASTRUCTURE_CONFIG[mk];
      let stat1 = ['DMG', '420 DPS'], stat2 = ['RATE', 'Continuous'], stat3 = ['BEAM', '65 px'], stat4 = ['POWER', '-' + d.power + ' MW'];
      if (mk === 'drone_carrier') {
        stat1 = ['INTERCEPT', '4 Drones']; stat2 = ['REPAIR', '2 Drones'];
        stat3 = ['DMG', '28 x 2.2/s']; stat4 = ['POWER', '-' + d.power + ' MW'];
      } else if (mk === 'tectonic_siphon') {
        stat1 = ['DMG', '250 Quake']; stat2 = ['PULSE', 'Every 3.0s'];
        stat3 = ['RADIUS', '180 px']; stat4 = ['POWER', '-' + d.power + ' MW'];
      }
      box.innerHTML = '<h3>DEPLOYING DEFENSE</h3>' +
        '<div class="insp-name"><canvas id="inspIcon" width="48" height="48"></canvas><div><h4 style="color:' + d.color + '">' + d.name + '</h4><small>MEGASTRUCTURE (2x2) · <i class="coin"></i>' + d.cost + ' · -' + d.power + ' MW · ' + (d.maxDurability || 3) + ' WAVES</small></div></div>' +
        '<div class="stats-grid">' +
        '<div class="srow"><span>' + stat1[0] + '</span><span class="sv">' + stat1[1] + '</span></div>' +
        '<div class="srow"><span>' + stat2[0] + '</span><span class="sv">' + stat2[1] + '</span></div>' +
        '<div class="srow"><span>' + stat3[0] + '</span><span class="sv">' + stat3[1] + '</span></div>' +
        '<div class="srow"><span>' + stat4[0] + '</span><span class="sv">' + stat4[1] + '</span></div>' +
        '</div>' +
        '<div class="note" style="border-left:3px solid ' + d.color + ';background:' + d.color + '15;color:#f8fafc;margin:6px 0">' + d.desc + '</div>' +
        '<div class="note">Requires a free 2x2 grid sector. Click valid ground to construct. Esc / Right-Click to cancel.</div>';
      const ic = $('inspIcon');
      if (ic) drawMegastructureDockIcon(ic.getContext('2d'), mk, d);
      return;
    }
    if (G.placing) {
      const d = TD[G.placing];
      const cost = typeof getTowerCost === 'function' ? getTowerCost(G.placing) : d.cost;
      box.innerHTML = '<h3>DEPLOYING DEFENSE</h3><div class="insp-name"><canvas id="inspIcon" width="48" height="48"></canvas><div><h4 style="color:' + d.color + '">' + d.name + '</h4><small>' + d.role.toUpperCase() + ' · <i class="coin"></i>' + cost + '</small></div></div>' +
        '<div class="stats-grid">' + statRows(G.placing, 0).map(r => '<div class="srow"><span>' + r[0] + '</span><span class="sv">' + r[1] + '</span></div>').join('') + '</div>' +
        '<div class="note">Click a free grid tile to construct (hold Shift for repeat placement). Esc / Right-Click to cancel.</div>';
      const ic = $('inspIcon');
      if (ic) {
        const c2 = ic.getContext('2d');
        c2.clearRect(0, 0, 48, 48);
        drawTowerSprite(c2, G.placing, 0, { x: 24, y: 24, angle: -Math.PI / 4, spin: 0.6, charge: 1 }, 0.9);
      }
      return;
    }
    const rxList = Object.values(ELEMENTAL_REACTIONS).map(rx =>
      '<div style="background:#0b1118;border-left:3px solid ' + rx.color + ';padding:3px 6px;border-radius:2px">' +
      '<div style="font-weight:800;color:' + rx.color + ';font-size:10px">' + rx.name.toUpperCase() + ' <span style="color:#64748b;font-weight:400">(' + rx.combo + ')</span></div>' +
      '<div style="font-size:9.5px;color:#94a3b8;line-height:1.2;margin-top:1px">' + rx.desc + '</div>' +
      '</div>'
    ).join('');

    const lnList = (typeof LEYLINE_NODES !== 'undefined' ? Object.values(LEYLINE_NODES) : []).map(ln =>
      '<div style="background:#0b1118;border-left:3px solid ' + ln.color + ';padding:3px 6px;border-radius:2px">' +
      '<div style="font-weight:800;color:' + ln.color + ';font-size:10px">' + ln.name.toUpperCase() + '</div>' +
      '<div style="font-size:9.5px;color:#94a3b8;line-height:1.2;margin-top:1px">' + ln.tip + '</div>' +
      '</div>'
    ).join('');

    const gambitKeys = (typeof CRUCIBLE_GAMBITS !== 'undefined') ? Object.keys(CRUCIBLE_GAMBITS) : [];
    const gambitsHtml = gambitKeys.map(gk => {
      const g = CRUCIBLE_GAMBITS[gk];
      const isActive = G && G.activeGambit === gk;
      return '<div style="background:' + (isActive ? 'rgba(239,68,68,0.18)' : '#0b1118') + ';border-left:3px solid ' + g.color + ';padding:4px 6px;border-radius:2px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<div style="font-weight:800;color:' + g.color + ';font-size:10px">' + g.name.toUpperCase() + '</div>' +
        '<button class="gambit-toggle-btn" data-act="toggle_gambit" data-gambit="' + gk + '" style="font-size:8px;padding:2px 6px;background:' + (isActive ? g.color : '#1e293b') + ';color:' + (isActive ? '#0f172a' : '#fff') + ';border:none;border-radius:2px;font-weight:800;cursor:pointer">' + (isActive ? 'ACTIVE' : 'WAGER') + '</button>' +
        '</div>' +
        '<div style="font-size:9px;color:#f87171;line-height:1.2;margin-top:1px">⚠️ ' + g.desc + '</div>' +
        '<div style="font-size:9px;color:#34d399;line-height:1.2;margin-top:1px">★ ' + g.rewardDesc + '</div>' +
        '</div>';
    }).join('');

    const curTab = (G && G.inspectorTab) || 'directives';
    const tabsHtml = '<div class="insp-tabs">' +
      '<button class="itab ' + (curTab === 'directives' ? 'on' : '') + '" data-act="set_insp_tab" data-tab="directives">DIRECTIVES</button>' +
      '<button class="itab ' + (curTab === 'gambits' ? 'on' : '') + '" data-act="set_insp_tab" data-tab="gambits">GAMBITS</button>' +
      '<button class="itab ' + (curTab === 'reactions' ? 'on' : '') + '" data-act="set_insp_tab" data-tab="reactions">REACTIONS</button>' +
      '<button class="itab ' + (curTab === 'leylines' ? 'on' : '') + '" data-act="set_insp_tab" data-tab="leylines">LEYLINES</button>' +
      '</div>';

    let contentHtml = '';
    if (curTab === 'gambits') {
      contentHtml = '<div style="margin-bottom:6px;font-size:9.5px;font-weight:800;color:#f8fafc;letter-spacing:0.4px">CRUCIBLE GAMBITS (HIGH-STAKES WAGERS)</div>' +
        '<div style="display:flex;flex-direction:column;gap:5px">' + gambitsHtml + '</div>';
    } else if (curTab === 'reactions') {
      contentHtml = '<div style="margin-bottom:6px;font-size:9.5px;font-weight:800;color:#f8fafc;letter-spacing:0.4px">ELEMENTAL REACTIONS (SYNERGIES)</div>' +
        '<div style="display:flex;flex-direction:column;gap:5px">' + rxList + '</div>';
    } else if (curTab === 'leylines') {
      contentHtml = '<div style="margin-bottom:6px;font-size:9.5px;font-weight:800;color:#f8fafc;letter-spacing:0.4px">ANCIENT LEYLINE CONDUITS</div>' +
        '<div style="display:flex;flex-direction:column;gap:5px">' + lnList + '</div>';
    } else {
      contentHtml = '<div class="legend">' +
        '<div style="font-size:11px;color:#cbd5e1;line-height:1.35;margin-bottom:6px">Select any constructed defense on the battlefield to configure upgrades, targeting priorities, modular chips, and cyber-logic.</div>' +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:10px;color:#94a3b8;background:#090d12;padding:6px 8px;border-radius:4px;border:1px solid #1e293b">' +
        '<div><span class="kbd">1</span>-<span class="kbd">6</span> Build Tower</div><div><kbd>Q/W/E/R</kbd> Overrides</div>' +
        '<div><span class="kbd">U</span> Upgrade / <span class="kbd">X</span> Sell</div><div><kbd>Space</kbd> Wave/Pause</div>' +
        '<div><kbd>Shift+Space</kbd> Bullet-Time</div><div><kbd>P</kbd> Prism Dock</div>' +
        '</div>' +
        '<div style="margin-top:8px;padding:6px 8px;background:rgba(56,189,248,0.06);border-left:3px solid #38bdf8;border-radius:2px;font-size:10px;color:#94a3b8;line-height:1.3">' +
        '<strong style="color:#38bdf8">TACTICAL BRIEFING:</strong> Combine physical kinetic, cryogenic stasis, energy chain-lightning, and thermal splash to counter adaptive enemy hive resistances.' +
        '</div>' +
        '</div>';
    }

    box.innerHTML = '<h3>TACTICAL INSPECTOR</h3>' + tabsHtml + contentHtml;
    return;
  }

  // 10.0 Photon Reflection Prism Inspector
  if (t && t.type === 'photon_prism') {
    const prism = t;
    const inPen = G && G.singularityPens && G.singularityPens.some(pen => pen.prisms && pen.prisms.includes(prism));
    const deg = Math.round((prism.angle * 180) / Math.PI) % 360;
    box.innerHTML = '<h3>SELECTED DEFENSE</h3>' +
      '<div class="insp-name"><canvas id="inspIcon" width="48" height="48"></canvas><div><h4 style="color:#38bdf8">Photon Reflection Prism</h4><small>OPTICAL DEFLECTOR · ANGLE ' + deg + '°</small></div></div>' +
      '<div style="margin:5px 0;padding:6px;background:rgba(15,23,42,0.8);border-left:3px solid ' + (inPen ? '#a855f7' : '#38bdf8') + ';border-radius:2px">' +
      '<div style="font-size:10px;color:#f8fafc;font-weight:700">STATUS: ' + (inPen ? '★ SINGULARITY PEN ACTIVE (-60% SPD, -10% ARMOR/S)' : 'REFRACTING (90° DEFLECT)') + '</div>' +
      '<div style="font-size:9.5px;color:#cbd5e1;line-height:1.25;margin-top:2px">Bends laser and sabot beam trajectories. Align 3 prisms in a triangle to form a high-gravity stasis zone.</div>' +
      '</div>' +
      '<div class="tower-actions">' +
      '<button class="primary" data-act="rotate_prism" style="width:100%">' + svg('redo') + 'Rotate 90° [R]</button>' +
      '<button class="sell" tabindex="-1" data-act="dismantle_prism">' + svg('tag') + 'Salvage <i class="coin"></i>42</button>' +
      '</div>' +
      '<div class="stats-grid">' +
      '<div class="srow"><span>ANGLE</span><span class="sv">' + deg + '°</span></div>' +
      '<div class="srow"><span>DEFLECTION</span><span class="sv">+90° Clockwise</span></div>' +
      '<div class="srow"><span>PEN STATUS</span><span class="sv">' + (inPen ? 'Online' : 'Awaiting 3 Prisms') + '</span></div>' +
      '<div class="srow"><span>REFUND</span><span class="sv">42 Gold</span></div>' +
      '</div>';
    const ic = $('inspIcon');
    if (ic) drawPrismDockIcon(ic.getContext('2d'));
    return;
  }

  // 9.0 Deployable Road Barricade Inspector
  if (t && t.maxHp && t.c !== undefined && t.roadC === undefined && (!t.type || (t.id && t.id.startsWith('barricade')))) {
    const bar = t;
    const pct = Math.round((bar.hp / bar.maxHp) * 100);
    const barColor = pct > 60 ? '#38bdf8' : (pct > 25 ? '#f59e0b' : '#ef4444');
    const canRepair = bar.hp < bar.maxHp;
    const repBtn = canRepair ?
      '<button class="primary" data-act="repair_barricade" style="width:100%">' + svg('up') + 'Repair +150 <i class="coin"></i>15</button>' :
      '<button class="primary" disabled style="width:100%;opacity:0.6">MAX INTEGRITY</button>';
    const salvageBtn = '<button class="sell" tabindex="-1" data-act="dismantle_barricade">' + svg('tag') + 'Salvage <i class="coin"></i>25</button>';

    box.innerHTML = '<h3>SELECTED DEFENSE</h3>' +
      '<div class="insp-name"><canvas id="inspIcon" width="48" height="48"></canvas><div><h4 style="color:#38bdf8">Road Barricade</h4><small>FORTIFICATION · ' + bar.hp + ' / ' + bar.maxHp + ' HP</small></div></div>' +
      '<div class="telemetry-card" style="border-color:' + barColor + '50">' +
      '<div class="telemetry-hdr">' +
      '<span>STRUCTURAL INTEGRITY</span>' +
      '<span style="color:' + barColor + '">' + bar.hp + ' / ' + bar.maxHp + ' HP (' + pct + '%)</span>' +
      '</div>' +
      '<div class="telemetry-bar-bg">' +
      '<div class="telemetry-bar-fill" style="width:' + pct + '%;background:' + barColor + ';box-shadow:0 0 6px ' + barColor + '80"></div>' +
      '</div>' +
      '</div>' +
      '<div class="tower-actions">' + repBtn + salvageBtn + '</div>' +
      '<div class="stats-grid">' +
      '<div class="srow"><span>HP</span><span class="sv">' + bar.hp + ' / ' + bar.maxHp + '</span></div>' +
      '<div class="srow"><span>ARMOR</span><span class="sv">Heavy Alloy</span></div>' +
      '<div class="srow"><span>BLOCK</span><span class="sv">Full Path</span></div>' +
      '<div class="srow"><span>TILE</span><span class="sv">(' + bar.c + ',' + bar.r + ')</span></div>' +
      '</div>' +
      '<div class="prio off" id="prioBox"><button class="on">Block</button><button>Halt</button><button>Absorb</button><button>Fortify</button></div>' +
      '<div class="note" style="border-left:3px solid #38bdf8;background:rgba(56,189,248,0.08);color:#f8fafc;margin-top:6px">' +
      'Heavy alloy fortification. Blocks hostile pathing and absorbs enemy attacks to protect defensive lines.' +
      '</div>';

    const ic = $('inspIcon');
    if (ic) drawBarricadeDockIcon(ic.getContext('2d'));
    return;
  }

  // 8.0 Megastructure Inspector
  if (t && typeof MEGASTRUCTURE_CONFIG !== 'undefined' && MEGASTRUCTURE_CONFIG[t.type]) {
    const ms = t;
    const d = MEGASTRUCTURE_CONFIG[ms.type];
    const killCount = ms.kills || 0;
    const refund = Math.floor(d.cost * 0.7);
    const isOverclocked = (ms.overclockT || 0) > 0;
    const maxDur = ms.maxDurability || d.maxDurability || 3;
    const curDur = ms.durability !== undefined ? ms.durability : maxDur;
    const isBroken = ms.isBroken || curDur <= 0;
    const repCost = d.repairCost || Math.floor(d.cost * 0.35);

    let meterLabel = 'FACILITY POWER LOAD';
    let meterVal = '-' + d.power + ' MW (ONLINE)';
    let meterPct = 100;
    let meterColor = d.color;
    let stat1 = ['DMG', '420 DPS'], stat2 = ['RATE', 'Continuous'], stat3 = ['BEAM', '65 px'], stat4 = ['POWER', '-' + d.power + ' MW'];

    if (ms.type === 'drone_carrier') {
      meterLabel = 'CARRIER SQUADRON';
      meterVal = isBroken ? '0 DRONES (DOCKED)' : '6 DRONES ACTIVE';
      stat1 = ['INTERCEPT', '4 Drones']; stat2 = ['REPAIR', '2 Drones'];
      stat3 = ['DMG', '28 x 2.2/s']; stat4 = ['POWER', '-' + d.power + ' MW'];
    } else if (ms.type === 'tectonic_siphon') {
      meterLabel = 'MANTLE RESONANCE';
      meterVal = isBroken ? 'OFFLINE (SEIZED)' : ('-' + d.power + ' MW (ONLINE)');
      stat1 = ['DMG', '250 Quake']; stat2 = ['PULSE', 'Every 3.0s'];
      stat3 = ['RADIUS', '180 px']; stat4 = ['POWER', '-' + d.power + ' MW'];
    }

    if (isBroken) {
      meterLabel = 'FACILITY POWER LOAD';
      meterVal = '0 MW (MALFUNCTION - OFFLINE)';
      meterPct = 0;
      meterColor = '#ef4444';
    } else if (isOverclocked) {
      meterLabel = '★ OVERCLOCK BOOST';
      meterVal = Math.ceil(ms.overclockT) + 's (+50% SPD)';
      meterPct = Math.min(100, (ms.overclockT / 15) * 100);
      meterColor = '#f59e0b';
    }

    // Durability / Operational Lifespan bar
    const durPct = Math.max(0, Math.min(100, (curDur / maxDur) * 100));
    const durColor = isBroken ? '#ef4444' : curDur === 1 ? '#f97316' : curDur === 2 ? '#f59e0b' : '#10b981';
    const durStatus = isBroken ? '0 / ' + maxDur + ' WAVES (BROKEN)' : curDur + ' / ' + maxDur + ' WAVES REMAINING';

    let actionBtns = '';
    let dismantleClass = 'sell';
    if (isBroken) {
      const canAfford = G.gold >= repCost;
      actionBtns = canAfford ?
        '<button class="primary" data-act="repair_mega" style="width:100%;background:#e11d48;color:#fff;font-weight:800;border:1px solid #fda4af">' + svg('wrench') + 'Repair <i class="coin"></i>' + repCost + '</button>' :
        '<button class="primary" disabled style="width:100%;background:#334155;color:#94a3b8;font-weight:800">' + svg('wrench') + 'Needs <i class="coin"></i>' + repCost + '</button>';
    } else {
      const ocPart = isOverclocked ?
        '<button class="primary" disabled style="width:100%;background:#059669;color:#fff;font-weight:800">★ OVERCLOCKED</button>' :
        '<button class="primary" data-act="overclock_mega" style="width:100%">' + svg('up') + 'Overclock <i class="coin"></i>40</button>';
      const hasRep = (curDur < maxDur && G.gold >= repCost);
      const repPart = hasRep ?
        '<button class="primary" data-act="repair_mega" style="width:100%;background:#0284c7;color:#fff">' + svg('wrench') + 'Overhaul <i class="coin"></i>' + repCost + '</button>' : '';
      actionBtns = ocPart + repPart;
      if (hasRep) dismantleClass = 'sell span-2';
    }
    const dismantleBtn = '<button class="' + dismantleClass + '" tabindex="-1" data-act="dismantle_mega">' + svg('tag') + 'Dismantle Facility <i class="coin"></i>' + refund + '</button>';

    const prioHtml = '<div class="prio" id="prioBox">' +
      PRIOS.map(p => '<button tabindex="-1" data-act="prio" data-prio="' + p[0] + '" class="' + ((ms.prio || 'first') === p[0] ? 'on' : '') + '">' + p[1] + '</button>').join('') +
      '</div>';

    const subtitleText = isBroken ?
      '<small style="color:#ef4444;font-weight:700">SELECTED MEGASTRUCTURE (2x2) · OFFLINE (NEEDS REPAIR)</small>' :
      '<small>SELECTED MEGASTRUCTURE (2x2) · ' + curDur + '/' + maxDur + ' WAVES · ' + killCount + ' KILLS</small>';

    box.innerHTML = '<h3>SELECTED DEFENSE</h3>' +
      '<div class="insp-name"><canvas id="inspIcon" width="48" height="48"></canvas><div><h4 style="color:' + d.color + '">' + d.name + '</h4>' + subtitleText + '</div></div>' +
      '<div class="telemetry-card" style="border-color:' + durColor + '50">' +
      '<div class="telemetry-hdr">' +
      '<span>OPERATIONAL LIFESPAN</span>' +
      '<span style="color:' + durColor + '">' + durStatus + '</span>' +
      '</div>' +
      '<div class="telemetry-bar-bg">' +
      '<div class="telemetry-bar-fill" style="width:' + durPct + '%;background:' + durColor + ';box-shadow:0 0 6px ' + durColor + '80"></div>' +
      '</div>' +
      '</div>' +
      '<div class="telemetry-card" style="border-color:' + meterColor + '40">' +
      '<div class="telemetry-hdr">' +
      '<span>' + meterLabel + '</span>' +
      '<span style="color:' + meterColor + '">' + meterVal + '</span>' +
      '</div>' +
      '<div class="telemetry-bar-bg">' +
      '<div class="telemetry-bar-fill" style="width:' + meterPct + '%;background:' + meterColor + ';box-shadow:0 0 6px ' + meterColor + '80"></div>' +
      '</div>' +
      '</div>' +
      '<div class="tower-actions">' + actionBtns + dismantleBtn + '</div>' +
      '<div class="stats-grid">' +
      '<div class="srow"><span>' + stat1[0] + '</span><span class="sv">' + (isBroken ? '0 (OFFLINE)' : stat1[1]) + '</span></div>' +
      '<div class="srow"><span>' + stat2[0] + '</span><span class="sv">' + (isBroken ? 'DISABLED' : stat2[1]) + '</span></div>' +
      '<div class="srow"><span>' + stat3[0] + '</span><span class="sv">' + stat3[1] + '</span></div>' +
      '<div class="srow"><span>' + stat4[0] + '</span><span class="sv">' + (isBroken ? '0 MW' : stat4[1]) + '</span></div>' +
      '</div>' +
      prioHtml +
      '<div class="note" style="border-left:3px solid ' + (isBroken ? '#ef4444' : d.color) + ';background:' + (isBroken ? 'rgba(239,68,68,0.12)' : (d.color + '15')) + ';color:#f8fafc;margin-top:4px">' +
      (isBroken ? '⚠️ <b>FACILITY SEIZED:</b> Core mechanics fractured from operational wear. Pay repair cost to restore operational integrity.' : d.desc) +
      '</div>';

    const ic = $('inspIcon');
    if (ic) drawMegastructureDockIcon(ic.getContext('2d'), ms.type, d);
    return;
  }

  // 8.0 Colossal Multi-Part Titan Boss Inspector
  if (t && t.parts) {
    const b = t;
    const partsHtml = Object.keys(b.parts).map(pk => {
      const p = b.parts[pk];
      const conf = MULTI_PART_TITAN_CONFIG.parts[pk];
      const pct = Math.round((p.hp / p.maxHp) * 100);
      const isSel = b.activeTargetPart === pk;
      return '<div style="margin:4px 0;padding:5px;background:' + (p.broken ? '#1e1b2e' : '#0f172a') + ';border-left:3px solid ' + (p.broken ? '#64748b' : conf.color) + ';border-radius:2px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<span style="font-size:10px;font-weight:800;color:' + (p.broken ? '#64748b' : conf.color) + '">' + conf.name.toUpperCase() + (p.broken ? ' (SEVERED)' : '') + '</span>' +
        (!p.broken ? '<button data-act="target_part" data-part="' + pk + '" style="font-size:8.5px;padding:2px 6px;background:' + (isSel ? conf.color : '#1e293b') + ';color:' + (isSel ? '#0f172a' : '#fff') + ';border:none;border-radius:2px;font-weight:800;cursor:pointer">' + (isSel ? 'TARGETING' : 'TARGET') + '</button>' : '') +
        '</div>' +
        '<div style="font-size:9px;color:#94a3b8;margin:2px 0">' + p.hp + ' / ' + p.maxHp + ' HP (' + pct + '%)</div>' +
        '<div style="width:100%;height:3px;background:#334155;border-radius:2px;overflow:hidden">' +
        '<div style="width:' + pct + '%;height:100%;background:' + (p.broken ? '#64748b' : conf.color) + '"></div>' +
        '</div>' +
        '</div>';
    }).join('');

    box.innerHTML = '<h3>ANATOMICAL TITAN TARGETING</h3>' +
      '<div class="insp-name"><div><h4 style="color:#f43f5e">COLOSSAL TITAN BOSS</h4><small>' + (b.staggerT > 0 ? '★ STAGGERED (PRESS [E] GRAPPLE)' : 'ACTIVE ANATOMY') + '</small></div></div>' +
      partsHtml +
      (b.staggerT > 0 ? '<button class="primary" data-act="titan_grapple" style="width:100%;margin-top:6px;background:#f59e0b;color:#0f172a;font-weight:800">★ EXECUTE TITAN MECH GRAPPLE [E]</button>' : '');
    return;
  }

  // 9.0 Destructible Crag Inspector
  if (t && t.roadC !== undefined) {
    const crag = t;
    box.innerHTML = '<h3>TACTICAL TERRAIN INSPECTOR</h3>' +
      '<div class="insp-name"><div><h4 style="color:#f59e0b">DESTRUCTIBLE CHOKEPOINT CRAG</h4><small>CRAG INTEGRITY · ' + crag.hp + ' / ' + crag.maxHp + ' HP</small></div></div>' +
      '<div style="margin:5px 0;padding:6px;background:rgba(15,23,42,0.8);border-left:3px solid #f59e0b;border-radius:2px">' +
      '<div style="font-size:10px;color:#f8fafc;font-weight:700">STATUS: ' + (crag.collapsed ? 'COLLAPSED (AVALANCHE TRIGGERED)' : 'UNSTABLE GEOLOGICAL CRAG') + '</div>' +
      '<div style="font-size:9.5px;color:#cbd5e1;line-height:1.25;margin-top:2px">Detonating or shooting this cliff triggers a massive Rockslide Avalanche that blocks the main road tile (' + crag.roadC + ',' + crag.roadR + ') for 20 seconds, crushing hostiles and redirecting traffic.</div>' +
      '</div>' +
      (!crag.collapsed ? '<button class="primary" data-act="collapse_crag" data-crag="' + crag.id + '" style="width:100%;margin-top:6px;background:#f59e0b;color:#0f172a;font-weight:800">COLLAPSE CHOKEPOINT CRAG</button>' : '');
    return;
  }

  // 9.0 Nemesis Commander Dossier Inspector
  if (t && t.isNemesis) {
    const nem = t;
    box.innerHTML = '<h3>NEMESIS INTELLIGENCE DOSSIER</h3>' +
      '<div class="insp-name"><div><h4 style="color:#a855f7">' + (nem.nemesisTitle || "Vor'gath, The Rail-Shatterer").toUpperCase() + '</h4><small>BOUNTY RETRIBUTION COMMANDER</small></div></div>' +
      '<div style="margin:5px 0;padding:6px;background:rgba(15,23,42,0.8);border-left:3px solid #a855f7;border-radius:2px">' +
      '<div style="font-size:10px;color:#f8fafc;font-weight:700">HARD-COUNTER ARMOR: -50% ' + (nem.counterType || 'phys').toUpperCase() + ' DAMAGE</div>' +
      '<div style="font-size:9.5px;color:#cbd5e1;line-height:1.25;margin-top:2px">Persistent Nemesis Commander. Defeating this unit yields high retribution rewards: +100 Gold, +35 Nanite Cores, and an Exotic Neural Chip!</div>' +
      '</div>';
    return;
  }

  const def = TD[t.type], tier = t.tier;
  const isFusion = Boolean(def && def.isFusion);
  const cur = statRows(t.type, tier, t.branch);
  const rows = cur.map(r => '<div class="srow"><span>' + r[0] + '</span><span class="sv">' + r[1] + '</span></div>').join('');
  const sell = Math.floor(t.invested * 0.75);
  const isCryo = t.type === 'cryo' || t.type === 'fusion_zero';
  const isRelay = t.type === 'relay';
  const tierTitle = isFusion ? '★ SUPER-WEAPON' : (t.tier === 0 ? 'TIER I' : (t.tier === 1 ? 'TIER II' : 'SPEC: ' + (t.branch ? def.branches[t.branch].name.toUpperCase() : 'TIER III')));

  let leylineHtml = '';
  if (t.leyline) {
    leylineHtml = '<div style="margin:4px 0 6px 0;padding:4px 6px;background:' + t.leyline.color + '1a;border-left:3px solid ' + t.leyline.color + ';border-radius:2px;font-size:10px;color:#f8fafc">' +
      '<span style="color:' + t.leyline.color + ';font-weight:800">LEYLINE: ' + t.leyline.name.toUpperCase() + '</span><br>' +
      '<span style="color:#cbd5e1">' + t.leyline.tip + '</span></div>';
  }

  // Primary Action Area: Upgrade & Sell immediately accessible
  let upgHtml = '';
  if (isFusion) {
    upgHtml = '<button class="primary" id="btnUpg" tabindex="-1" disabled style="width:100%;background:linear-gradient(90deg, ' + def.color + ', #818cf8);border-color:' + def.color + ';color:#0f172a;font-weight:800;letter-spacing:0.04em">★ APEX SUPER-WEAPON</button>';
  } else if (t.tier === 0 && def.tiers[1]) {
    const cost = getUpgradeCost(def.tiers[1].upg);
    upgHtml = '<button class="primary" id="btnUpg" tabindex="-1" data-act="upgrade" data-cost="' + cost + '" style="width:100%">' + svg('up') + 'Upgrade T2 <i class="coin"></i>' + cost + '</button>';
  } else if (t.tier === 1 && def.branches) {
    const bA = def.branches.A, bB = def.branches.B;
    const cA = getUpgradeCost(bA.upg), cB = getUpgradeCost(bB.upg);
    upgHtml = '<div class="branch-grid">' +
      '<button class="branch-btn" tabindex="-1" data-act="upgrade" data-branch="A" data-cost="' + cA + '" style="--bc:' + bA.color + '"><div class="bh">' + bA.name + '</div><div class="br">' + bA.role + '</div><div class="bc"><i class="coin"></i>' + cA + '</div></button>' +
      '<button class="branch-btn" tabindex="-1" data-act="upgrade" data-branch="B" data-cost="' + cB + '" style="--bc:' + bB.color + '"><div class="bh">' + bB.name + '</div><div class="br">' + bB.role + '</div><div class="bc"><i class="coin"></i>' + cB + '</div></button>' +
      '</div>';
  } else {
    upgHtml = '<button class="primary" id="btnUpg" tabindex="-1" disabled style="width:100%;opacity:0.6">MAX SPECIALIZATION</button>';
  }

  const sellBtnHtml = '<button class="sell" tabindex="-1" data-act="sell">' + svg('tag') + 'Sell <i class="coin"></i>' + sell + '</button>';

  const actsHtml = (t.tier === 1 && !isFusion) ?
    upgHtml + '<div style="margin-bottom:6px">' + sellBtnHtml + '</div>' :
    '<div class="tower-actions">' + upgHtml + sellBtnHtml + '</div>';

  const eligible = typeof getEligibleFusion === 'function' ? getEligibleFusion(t) : null;
  let fusionHtml = '';
  if (eligible) {
    const rec = eligible.recipe;
    const partnerName = (TD[eligible.partner.type] ? TD[eligible.partner.type].name : eligible.partner.type);
    fusionHtml = '<div class="fusion-box" style="margin:5px 0;padding:6px;background:rgba(129,140,248,0.12);border-left:3px solid ' + rec.color + ';border-radius:2px">' +
      '<div style="font-size:9.5px;font-weight:800;color:' + rec.color + ';letter-spacing:0.08em">★ SUPER-WEAPON FUSION AVAILABLE:</div>' +
      '<div style="font-size:11.5px;font-weight:800;color:#fff;margin:2px 0">' + rec.name + '</div>' +
      '<div style="font-size:9.5px;color:#94a3b8;line-height:1.2;margin-bottom:5px">' + rec.desc + ' <span style="color:#e2a72e">(Consumes adjacent ' + partnerName + ')</span></div>' +
      '<button class="btn-fuse" data-act="fuse" style="width:100%;padding:4px 8px;background:' + rec.color + ';color:#0f172a;border:none;border-radius:3px;font-weight:800;font-size:11px;cursor:pointer">★ ACTIVATE FUSION (' + rec.cost + 'G)</button>' +
      '</div>';
  }

  let relayHtml = '';
  if (isRelay) {
    const isOd = t.overdriveT > 0, isSd = t.shutdownT > 0;
    const odLabel = isOd ? 'OVERDRIVE ACTIVE (' + Math.ceil(t.overdriveT) + 's)' : (isSd ? 'THERMAL SHUTDOWN (' + Math.ceil(t.shutdownT) + 's)' : '⚡ TRIGGER SECTOR OVERDRIVE');
    relayHtml = '<button class="primary" data-act="overdrive" style="width:100%;margin:4px 0;background:' + (isOd ? '#059669' : (isSd ? '#475569' : '#10b981')) + '"' + (isOd || isSd ? ' disabled' : '') + '>' + odLabel + '</button>';
  }

  let chipsHtml = '';
  if (!isRelay) {
    const maxChips = isFusion ? 2 : (typeof maxChipsForTier === 'function' ? maxChipsForTier(t.tier) : (t.tier === 0 ? 0 : (t.tier === 1 ? 1 : 2)));
    if (!isFusion && t.tier === 0) {
      chipsHtml = '<div class="chips-panel" style="color:#64748b;font-size:9.5px">Upgrade to Tier II to unlock Modular Chip Sockets.</div>';
    } else {
      const inv = (typeof SAVE !== 'undefined' && SAVE.chipsInventory) || {};
      const chipsList = (t.chips || []).map((cId, idx) => {
        const cDef = (typeof MODULAR_CHIPS !== 'undefined' && MODULAR_CHIPS[cId]) || { name: cId, color: '#38bdf8' };
        return '<div class="chip-slot-item" style="border-left:3px solid ' + cDef.color + '">' +
          '<span style="font-size:10px;font-weight:800;color:' + cDef.color + '">' + cDef.name + '</span>' +
          '<button class="chip-unsocket-btn" data-act="unsocket" data-slot="' + idx + '">✕ Remove</button>' +
          '</div>';
      }).join('');

      let emptySlotHtml = '';
      if ((t.chips || []).length < maxChips) {
        const available = typeof MODULAR_CHIPS !== 'undefined' ? Object.keys(MODULAR_CHIPS).filter(cId => {
          const cDef = MODULAR_CHIPS[cId];
          const matchesType = cDef.target === 'any' || cDef.target === t.type || isFusion;
          const hasCount = (inv[cId] || 0) > 0;
          return matchesType && hasCount;
        }) : [];

        if (available.length > 0) {
          emptySlotHtml = '<div style="margin-top:3px">' +
            '<div style="font-size:9px;color:#94a3b8;font-weight:700;margin-bottom:2px">EQUIP COMPATIBLE CHIP:</div>' +
            '<div style="display:flex;flex-wrap:wrap;gap:3px">' +
            available.map(cId => {
              const cDef = MODULAR_CHIPS[cId];
              return '<button style="font-size:9.5px;padding:2px 5px;background:#1e293b;border:1px solid ' + cDef.color + ';border-radius:2px;color:#fff;cursor:pointer" data-act="socket" data-chip="' + cId + '" title="' + cDef.desc + '">' +
                '<span style="color:' + cDef.color + ';font-weight:700">+ ' + cDef.name + '</span> <small style="color:#94a3b8">(' + inv[cId] + ')</small>' +
                '</button>';
            }).join('') + '</div></div>';
        } else {
          emptySlotHtml = '<div style="font-size:9.5px;color:#64748b;margin-top:2px">No compatible chips in inventory.</div>';
        }
      }

      chipsHtml = '<div class="chips-panel">' +
        '<div class="chips-hdr"><span>MODULAR CHIP SOCKETS (' + ((t.chips || []).length) + '/' + maxChips + ')</span></div>' +
        chipsList + emptySlotHtml + '</div>';
    }
  }

  const fusionNote = isFusion ?
    '<div class="note" style="border-left:3px solid ' + def.color + ';background:' + def.color + '15;color:#e2e8f0;font-size:9.5px;line-height:1.25;margin-top:4px">' +
    '<b style="color:' + def.color + '">★ ' + def.name.toUpperCase() + ':</b> ' + def.tip + '</div>' : '';

  let thermalHtml = '';
  if (!isRelay) {
    const heat = Math.round(t.heat || 0);
    const maxH = typeof THERMAL_CONFIG !== 'undefined' ? THERMAL_CONFIG.maxHeat : 100;
    const isOverheated = heat >= maxH;
    const heatColor = isOverheated ? '#ef4444' : (heat >= 75 ? '#f97316' : '#f59e0b');
    thermalHtml = '<div style="margin:5px 0;padding:5px 8px;background:rgba(15,23,42,0.6);border:1px solid ' + (isOverheated ? '#ef4444' : 'rgba(255,255,255,0.1)') + ';border-radius:3px">' +
      '<div style="display:flex;justify-content:space-between;font-size:10px;font-weight:700;margin-bottom:3px">' +
      '<span style="color:#94a3b8">THERMAL HEAT</span>' +
      '<span style="color:' + heatColor + '">' + heat + ' / ' + maxH + (isOverheated ? ' (THROTTLED -40%)' : '') + '</span>' +
      '</div>' +
      '<div style="width:100%;height:4px;background:#1e293b;border-radius:2px;overflow:hidden">' +
      '<div style="width:' + Math.min(100, (heat / maxH) * 100) + '%;height:100%;background:' + heatColor + '"></div>' +
      '</div>' +
      '</div>';
  }

  let conduitHtml = '';
  if (G && G.resonanceLines) {
    const activeConduits = G.resonanceLines.filter(l => l.target === t || l.relay === t);
    if (activeConduits.length > 0) {
      conduitHtml = '<div style="margin:4px 0;display:flex;flex-wrap:wrap;gap:4px">' +
        activeConduits.map(l => '<span class="tag" style="background:rgba(56,189,248,0.15);border:1px solid ' + l.conf.color + ';color:' + l.conf.color + ';font-size:8.5px">⚡ ' + l.conf.name.toUpperCase() + '</span>').join('') +
        '</div>';
    }
  }

  let synapseHtml = '';
  if (typeof getTowerSynapses === 'function') {
    const syns = getTowerSynapses(t);
    if (syns.length > 0) {
      synapseHtml = '<div style="margin:4px 0;display:flex;flex-direction:column;gap:3px">' +
        syns.map(s => {
          const conf = (typeof NEURAL_SYNAPSE_CONFIG !== 'undefined' && NEURAL_SYNAPSE_CONFIG.pairs[s.pairKey]) ? NEURAL_SYNAPSE_CONFIG.pairs[s.pairKey] : null;
          const otherId = s.t1Id === t.id ? s.t2Id : s.t1Id;
          const otherT = G.towers.find(ot => ot.id === otherId);
          const otherName = otherT ? TD[otherT.type].name : 'Tower';
          return '<div style="background:rgba(236,72,153,0.12);border-left:3px solid #ec4899;padding:3px 6px;border-radius:2px">' +
            '<div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:9.5px;font-weight:800;color:#f472b6">SYNAPSE ↔ ' + otherName.toUpperCase() + '</span>' +
            '<button class="synapse-sever-btn" data-act="sever_synapse" data-syn="' + s.id + '" style="font-size:8px;padding:1px 4px;background:#471329;border:1px solid #ec4899;color:#fff;border-radius:2px;cursor:pointer">Sever</button></div>' +
            '<div style="font-size:8.5px;color:#cbd5e1;margin-top:1px">' + (conf ? conf.desc : 'Cross-Breeding Boost Active') + '</div>' +
            '</div>';
        }).join('') + '</div>';
    } else if (!isFusion && G.towers.length > 1) {
      synapseHtml = '<button class="primary" data-act="start_synapse" style="width:100%;margin:4px 0;background:#4a044e;border-color:#ec4899;color:#f472b6;font-size:9.5px;font-weight:800">CONNECT NEURAL SYNAPSE [N]</button>';
    }
  }

  let cyberLogicHtml = '';
  if ((t.tier >= 1 || isFusion) && typeof CYBER_LOGIC_PRESETS !== 'undefined') {
    const curLogic = t.cyberLogic || 'none';
    const curConf = CYBER_LOGIC_PRESETS[curLogic] || CYBER_LOGIC_PRESETS.none;
    const opts = Object.keys(CYBER_LOGIC_PRESETS).map(k => {
      const p = CYBER_LOGIC_PRESETS[k];
      return '<option value="' + k + '"' + (curLogic === k ? ' selected' : '') + '>' + p.name + '</option>';
    }).join('');

    cyberLogicHtml = '<div style="margin:5px 0;padding:5px 7px;background:rgba(56,189,248,0.08);border:1px solid rgba(56,189,248,0.3);border-radius:3px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px">' +
      '<span style="font-size:9.5px;font-weight:800;color:#38bdf8">⚡ CYBER-LOGIC MATRIX</span>' +
      '</div>' +
      '<select class="cyber-logic-select" data-act="set_cyber_logic" style="width:100%;font-size:10px;background:#0f172a;color:#f8fafc;border:1px solid #334155;padding:3px;border-radius:2px;cursor:pointer">' +
      opts +
      '</select>' +
      '<div style="font-size:8.5px;color:#94a3b8;line-height:1.2;margin-top:3px">' + curConf.desc + '</div>' +
      '</div>';
  }

  let rhythmHtml = '';
  if (!isRelay && !isFusion) {
    const isSynced = t.rhythmSync;
    const isOc = (t.overclockT || 0) > 0;
    rhythmHtml = '<button class="primary" data-act="trigger_rhythm_oc" data-quality="perfect" style="width:100%;margin:4px 0;background:linear-gradient(90deg, #f59e0b, #ef4444);color:#0f172a;font-weight:800">' +
      (isSynced ? '★ RHYTHM HARMONIC (0 HEAT / +100% SPD)' : (isOc ? '★ OVERCLOCKED (' + Math.ceil(t.overclockT) + 's)' : '⚡ RHYTHM OVERDRIVE CALIBRATION')) +
      '</button>';
  }

  let chimeraHtml = '';
  if (t.chimeraPrefix || t.chimeraSuffix) {
    const pref = typeof CHIMERA_PREFIXES !== 'undefined' ? CHIMERA_PREFIXES[t.chimeraPrefix] : null;
    const suff = typeof CHIMERA_SUFFIXES !== 'undefined' ? CHIMERA_SUFFIXES[t.chimeraSuffix] : null;
    chimeraHtml = '<div style="margin:4px 0;padding:5px 7px;background:rgba(168,85,247,0.15);border-left:3px solid #c084fc;border-radius:2px">' +
      '<div style="font-size:10px;font-weight:800;color:#c084fc">★ CHIMERA INFUSED DEFENSE</div>' +
      (pref ? '<div style="font-size:9.5px;color:' + pref.color + '">Prefix: <b>' + pref.name + '</b> - ' + pref.desc + '</div>' : '') +
      (suff ? '<div style="font-size:9.5px;color:' + suff.color + '">Suffix: <b>' + suff.name + '</b> - ' + suff.desc + '</div>' : '') +
      '</div>';
  }

  let chimeraDraftBtn = '';
  if (G && G.chimeraDraft && G.chimeraDraft.length > 0) {
    chimeraDraftBtn = '<button class="primary" data-act="open_chimera_draft" style="width:100%;margin:4px 0;background:linear-gradient(90deg,#a855f7,#ec4899);color:#fff;font-weight:800;border:none">' +
      '⚡ CHIMERA DRAFT READY (INFUSE TOWER)' +
      '</button>';
  }

  const towerDisplayName = t.chimeraName || (t.branch ? def.branches[t.branch].name : def.name);

  box.innerHTML = '<h3>SELECTED DEFENSE</h3>' +
    '<div class="insp-name"><canvas id="inspIcon" width="48" height="48"></canvas><div><h4 style="color:' + (t.branch ? def.branches[t.branch].color : def.color) + '">' + towerDisplayName + '</h4><small>' + tierTitle + ' · ' + t.kills + ' KILLS</small></div></div>' +
    conduitHtml +
    synapseHtml +
    thermalHtml +
    leylineHtml +
    chimeraHtml +
    actsHtml +
    chimeraDraftBtn +
    rhythmHtml +
    fusionHtml +
    '<div class="stats-grid">' + rows + '</div>' +
    relayHtml +
    '<div class="prio' + (isCryo || isRelay ? ' off' : '') + '" id="prioBox">' + PRIOS.map(p => '<button tabindex="-1" data-act="prio" data-prio="' + p[0] + '" class="' + (t.prio === p[0] ? 'on' : '') + '">' + p[1] + '</button>').join('') + '</div>' +
    cyberLogicHtml +
    chipsHtml +
    fusionNote +
    (isCryo && !isFusion ? '<div class="note">Cryo pulses affect all enemies in radius.</div>' : '') +
    (isRelay ? '<div class="note">Relay supplies MW power to sustain defense grid.</div>' : '');

  const ic = $('inspIcon');
  if (ic) {
    const c2 = ic.getContext('2d');
    c2.clearRect(0, 0, 48, 48);
    drawTowerSprite(c2, t.type, t.tier, { x: 24, y: 24, angle: t.angle, spin: t.spin, charge: t.charge }, 0.9, t.branch);
  }
}
let wcWave = -1, wcDone = false;
function renderWaveCard() {
  const n = G.wave + 1;
  setText('wcNum', String(n));
  if (wcWave !== n) {
    wcWave = n;
    const ev = buildSpawns(n);
    const cnt = {};
    ev.forEach(s => cnt[s.type] = (cnt[s.type] || 0) + (s.count || 1));
    const badges = Object.keys(cnt).map(k => {
      const isB = k === 'boss';
      const name = (typeof ED !== 'undefined' && ED[k]) ? ED[k].name : k;
      const iconImg = enemyIcons[k] ? '<img src="' + enemyIcons[k] + '" alt="' + name + '">' : '';
      return '<div class="badge' + (isB ? ' boss' : '') + '" title="' + name + '">' + iconImg + '<span>×' + cnt[k] + '</span></div>';
    }).join('');
    $('wcBadges').innerHTML = badges;

    const tags = [];
    if (cnt.stealth) tags.push('<span class="tag cy">STEALTH</span>');
    if (cnt.carrier) tags.push('<span class="tag purple">SHIELD CARRIER</span>');
    if (cnt.breacher) tags.push('<span class="tag orange">EMP BREACHER</span>');
    if (cnt.healer) tags.push('<span class="tag gr">HEALERS</span>');
    if (cnt.swarm) tags.push('<span class="tag red">SWARM RUSH</span>');
    if (cnt.brute) tags.push('<span class="tag">ARMORED</span>');
    if (ev.some(x => x.affix)) tags.push('<span class="tag purple">ELITE CHAMPIONS</span>');
    if (n === 10) tags.push('<span class="tag orange">TITAN: GOLIATH</span>');
    if (n === 15) tags.push('<span class="tag cy">TITAN: CHRONO-WEAVER</span>');
    if (n === 20) tags.push('<span class="tag purple">TITAN: APEX MOTHER</span>');
    if (G.hiveMutation && typeof HIVE_MUTATIONS !== 'undefined' && HIVE_MUTATIONS[G.hiveMutation]) {
      const hm = HIVE_MUTATIONS[G.hiveMutation];
      tags.push('<span class="tag" style="background:#4c0519;border-color:' + hm.color + ';color:' + hm.color + '">HIVE: ' + hm.badge + '</span>');
    }
    if (G.hiveCounterTrait && typeof HIVE_COUNTER_TRAITS !== 'undefined' && HIVE_COUNTER_TRAITS[G.hiveCounterTrait]) {
      const hct = HIVE_COUNTER_TRAITS[G.hiveCounterTrait];
      tags.push('<span class="tag" style="background:#450a0a;border-color:' + hct.color + ';color:' + hct.color + '">ADAPT: ' + hct.name.toUpperCase() + '</span>');
    }
    const threat = getThreatDirectorAnalysis();
    if (n >= 5 && threat) tags.push('<span class="tag orange">THREAT: ' + threat.name.toUpperCase() + '</span>');
    const waveMutator = (n >= 7 && (n % 2 === 1 || n % 5 === 0) && typeof WAVE_MUTATORS !== 'undefined') ? WAVE_MUTATORS[Object.keys(WAVE_MUTATORS)[(n * 3) % Object.keys(WAVE_MUTATORS).length]] : null;
    if (waveMutator) tags.push('<span class="tag ' + waveMutator.cls + '">MUTATOR: ' + waveMutator.name.toUpperCase() + '</span>');
    $('wcTags').innerHTML = tags.join('');

    let contractHtml = '';
    if (G.activeContract && typeof DEFENSE_CONTRACTS !== 'undefined') {
      const c = DEFENSE_CONTRACTS[G.activeContract];
      contractHtml = '<div class="contract-box signed">' +
        '<div class="contract-hdr">' +
        '<span style="font-size:9.5px;font-weight:800;color:#818cf8;letter-spacing:0.08em">SIGNED CONTRACT:</span>' +
        '<span class="tag purple" style="font-size:8.5px">ENFORCED</span>' +
        '</div>' +
        '<div style="font-size:11.5px;font-weight:800;color:#e0e7ff;margin-top:1px">' + c.name + '</div>' +
        '<div style="font-size:10px;color:#94a3b8;line-height:1.25">' + c.desc + '</div>' +
        '<div style="font-size:10px;font-weight:800;color:#34d399;margin-top:2px">Reward: ' + c.rewardText + '</div>' +
        '</div>';
    } else if (!G.activeContract && typeof DEFENSE_CONTRACTS !== 'undefined' && G.state === 'prep' && G.wave > 0) {
      const cKeys = Object.keys(DEFENSE_CONTRACTS);
      const c = DEFENSE_CONTRACTS[cKeys[(G.wave * 2) % cKeys.length]];
      contractHtml = '<div class="contract-box">' +
        '<div class="contract-hdr">' +
        '<span style="font-size:9.5px;font-weight:800;color:#818cf8;letter-spacing:0.08em">OPTIONAL CONTRACT:</span>' +
        '<button class="contract-sign-btn" data-act="sign_contract" data-contract="' + c.id + '">Sign</button>' +
        '</div>' +
        '<div style="font-size:11.5px;font-weight:800;color:#e0e7ff;margin-top:1px">' + c.name + '</div>' +
        '<div style="font-size:10px;color:#94a3b8;line-height:1.25">' + c.desc + '</div>' +
        '<div style="font-size:10px;font-weight:800;color:#34d399;margin-top:2px">Reward: ' + c.rewardText + '</div>' +
        '</div>';
    }

    const cBox = $('wcContract');
    if (cBox) cBox.innerHTML = contractHtml;
  }
  const btn = $('btnCall');
  let label, dis = !canCall();
  if (G.wave >= WIN_WAVE && !G.endless) label = 'Final wave in progress';
  else if (G.state === 'prep') {
    const b = earlyBonus();
    label = G.wave === 0 ? svg('play') + 'Start wave 1' : svg('play') + 'Call wave ' + n + ' (+' + b + ' gold) / ' + Math.ceil(G.prepT) + 's';
  } else if (G.state === 'active') {
    const streak = G.callStreak && G.callStreak > 1 ? ' [' + G.callStreak + 'x STREAK]' : '';
    label = svg('ff') + 'Call wave ' + n + ' early (+' + (earlyBonus() * (G.callStreak || 1)) + ' gold)' + streak;
  } else label = 'Standby';
  if (hud.call !== label) { hud.call = label; btn.innerHTML = label; }
  if (btn.disabled !== dis) btn.disabled = dis;
}
function renderSkillsAndPerks() {
  const skBox = $('cmdSkills'), pkBox = $('perkTray');
  if (!skBox || !pkBox || !G) return;
  const doc = (typeof COMMANDER_DOCTRINES !== 'undefined' && COMMANDER_DOCTRINES[G.doctrine]) || (typeof COMMANDER_DOCTRINES !== 'undefined' && COMMANDER_DOCTRINES.vanguard);
  const docSkills = doc ? doc.skills : ['orbital', 'minefield', 'sabot_rounds', 'carpet_bomb'];
  const keyLabels = ['Q', 'W', 'E', 'R'];

  const shortNames = {
    orbital: 'Orbital',
    minefield: 'Minefield',
    sabot_rounds: 'Sabot AP',
    carpet_bomb: 'Carpet Bomb',
    swap_towers: 'Spatial Shift',
    overcharge: 'Overcharge',
    cryo_singularity: 'Singularity',
    emp_nuke: 'EMP Nuke',
    holo_beacon: 'Holo-Decoy',
    cyber_hijack: 'Cyber-Hijack',
    caltrops: 'Caltrops',
    liquidation: 'Liquidation'
  };

  let docBadge = '';
  if (doc) {
    docBadge = '<div class="cmd-doc-badge" style="border-color:' + doc.color + '" title="' + doc.name + ' | Passive: ' + doc.passiveName + ' - ' + doc.passiveDesc + '">' +
      '<span style="color:' + doc.color + ';font-weight:800">' + doc.name.toUpperCase() + '</span>' +
      '</div>';
  }

  const skillsHtml = docBadge + docSkills.map((k, idx) => {
    const sk = (typeof COMMANDER_SKILLS !== 'undefined' && COMMANDER_SKILLS[k]) || { name: k, cd: 30, icon: 'target', desc: '' };
    const state = (G.skills && G.skills[k]) || { cd: 0 };
    const onCd = state.cd > 0, isActive = G.casting === k;
    const cdRatio = onCd ? clamp(state.cd / sk.cd, 0, 1) : 0;
    const keyStr = keyLabels[idx] || sk.key || '';
    const label = shortNames[k] || sk.name;
    return '<button class="cmd-btn' + (isActive ? ' active' : '') + '" data-skill="' + k + '" tabindex="-1" title="' + sk.name + ': ' + sk.desc + '" ' + (onCd ? 'disabled' : '') + '>' +
      '<span class="cmd-key">' + keyStr + '</span>' +
      svg(sk.icon) + '<span>' + label + '</span>' +
      (onCd ? '<div class="cmd-cooldown"><div class="cmd-cd-fill" style="width:' + Math.round(cdRatio * 100) + '%"></div><span>' + Math.ceil(state.cd) + 's</span></div>' : '') +
      '</button>';
  }).join('');
  if (hud.skills !== skillsHtml) { hud.skills = skillsHtml; skBox.innerHTML = skillsHtml; }

  const perksHtml = (G.perks && G.perks.length > 0) ?
    '<span style="font-size:9.5px;font-weight:800;color:var(--mute);margin-right:2px">PERKS:</span>' +
    G.perks.map(id => {
      const p = PERKS[id];
      return '<span class="perk-pill" title="' + p.desc + '"><b>' + p.tag + '</b> ' + p.name + '</span>';
    }).join('') : '';
  if (hud.perks !== perksHtml) { hud.perks = perksHtml; pkBox.innerHTML = perksHtml; }
}
function refreshUI() {
  if (setText('vLives', String(G.lives))) { }
  setCls('chipLives', 'warn', G.lives <= 6);
  if (setText('vGold', String(Math.floor(G.gold)))) { const ch = $('chipGold'); ch.classList.add('bump'); setTimeout(() => ch.classList.remove('bump'), 160); }
  setText('vWave', G.wave + (G.endless ? ' / ENDLESS' : ' / ' + WIN_WAVE));
  setText('vScore', String(G.score));
  setText('vBestScore', 'best ' + Math.max(SAVE.bestScore, G.score));
  setText('vBestWave', String(Math.max(SAVE.bestWave, G.wave)));
  const vHeat = $('vHeatVal');
  if (vHeat) vHeat.textContent = String(G.currentHeat || 0);
  setHTML('btnPause', G.paused ? svg('play') : svg('pause'));
  $('btnPause').classList.toggle('on', G.paused);
  setHTML('btnMute', Sfx.muted ? svg('muted') : svg('speaker')); $('btnMute').classList.toggle('on', Sfx.muted);
  document.querySelectorAll('#speedSeg button').forEach(b => b.classList.toggle('on', Number(b.dataset.speed) === G.speed));
  document.querySelectorAll('.shop').forEach(el => {
    if (el.dataset.deployType === 'barricade') {
      const bCost = typeof DESTRUCTIBLE_TERRAIN_CONFIG !== 'undefined' ? DESTRUCTIBLE_TERRAIN_CONFIG.barricadeCost : 40;
      el.classList.toggle('poor', G.gold < bCost);
      el.classList.toggle('sel', !!G.placingBarricade);
      return;
    }
    if (el.dataset.megaType) {
      const md = typeof MEGASTRUCTURE_CONFIG !== 'undefined' ? MEGASTRUCTURE_CONFIG[el.dataset.megaType] : null;
      if (md) {
        el.classList.toggle('poor', G.gold < md.cost);
        el.classList.toggle('sel', G.placingMegastructure === el.dataset.megaType);
      }
      return;
    }
    const k = el.dataset.type;
    if (!k) return;
    const cost = typeof getTowerCost === 'function' ? getTowerCost(k) : TD[k].cost;
    el.classList.toggle('poor', G.gold < cost);
    el.classList.toggle('sel', G.placing === k);
  });
  if (G.uiDirty) { G.uiDirty = false; renderInspector(); }
  else if (G.sel) {
    const u = $('btnUpg');
    if (u && G.sel.tier === 0 && TD[G.sel.type] && !TD[G.sel.type].isFusion && TD[G.sel.type].tiers[1]) {
      u.disabled = G.gold < getUpgradeCost(TD[G.sel.type].tiers[1].upg);
    }
    if (G.sel.tier === 1) {
      document.querySelectorAll('.branch-btn').forEach(b => {
        b.disabled = G.gold < Number(b.dataset.cost);
      });
    }
  }
  if ($('vCores')) $('vCores').textContent = String((SAVE && SAVE.cores) || 0);
  const gp = typeof getGridPowerStatus === 'function' ? getGridPowerStatus() : { used: 0, capacity: 60, isBrownout: false };
  const hzStr = (G && G.gridFreq !== undefined) ? ' · ' + G.gridFreq.toFixed(1) + 'Hz' : '';
  const boStr = (G && G.blackoutT > 0) ? ' [BLACKOUT]' : '';
  setText('vPower', gp.used + ' / ' + gp.capacity + ' MW' + hzStr + boStr);
  const chipP = $('chipPower');
  if (chipP) {
    const isCrisis = gp.isBrownout || (G && G.blackoutT > 0) || (G && G.gridFreq < 48.5);
    chipP.classList.toggle('warn', isCrisis);
    const bEl = chipP.querySelector('b');
    if (bEl) bEl.style.color = isCrisis ? '#f43f5e' : (gp.pct > 0.85 ? '#facc15' : '#10b981');
  }
  if ($('vLogisticsBadge') && G && G.logistics) {
    $('vLogisticsBadge').textContent = (G.logistics.policy || 'STD').toUpperCase().slice(0, 3);
  }
  if ($('vBondsBadge') && G && G.syndicateDebt) {
    $('vBondsBadge').textContent = G.syndicateDebt.balance > 0 ? (G.syndicateDebt.balance + 'G') : '0G';
  }
  if ($('vExosuitBadge') && G) {
    $('vExosuitBadge').textContent = (G.exosuitType || 'vanguard').toUpperCase();
  }
  if ($('vEngramsBadge') && G) {
    $('vEngramsBadge').textContent = String((G.cyberEngramsInventory || []).length);
  }
  if ($('vDirectiveBadge') && G && G.entropy) {
    const d = G.entropy.directive;
    $('vDirectiveBadge').textContent = d ? (d.progress + '/' + d.targetCount) : 'RDY';
  }
  if ($('vForensicsBadge') && G && G.nemesis) {
    $('vForensicsBadge').textContent = G.nemesis.scannedThisWave ? 'LOCK' : 'SCAN';
  }
  if ($('vParadoxCharge') && G && G.paradox) {
    const p = G.paradox;
    $('vParadoxCharge').textContent = p.active ? (Math.ceil(p.timer) + 's') : (Math.floor(p.charge) + '%');
    if ($('btnParadox')) {
      $('btnParadox').style.borderColor = p.active ? '#22d3ee' : (p.charge >= 100 ? '#38bdf8' : 'rgba(6, 182, 212, 0.5)');
    }
  }
  const curSecId = (G && G.sector) || (typeof SAVE !== 'undefined' && SAVE.currentSector) || 'foundry';
  const curSecObj = (typeof MAP_SECTORS !== 'undefined' && MAP_SECTORS[curSecId]) ? MAP_SECTORS[curSecId] : null;
  if ($('vSector') && curSecObj) {
    $('vSector').textContent = curSecObj.num + ' ' + curSecObj.shortName;
    $('vSector').style.color = curSecObj.color;
    if ($('chipSector')) $('chipSector').style.borderColor = curSecObj.color + '66';
  }
  // 9.0 Atmospheric Weather Chip Update
  if ($('vWeather') && G && G.currentWeather && typeof ECOSYSTEM_CONFIG !== 'undefined' && ECOSYSTEM_CONFIG.weather) {
    const w = ECOSYSTEM_CONFIG.weather[G.currentWeather] || { name: 'Clear', color: '#38bdf8' };
    $('vWeather').textContent = G.currentWeather.toUpperCase().replace('_', ' ');
    $('vWeather').style.color = w.color;
    if ($('chipWeather')) $('chipWeather').style.borderColor = w.color + '66';
  }
  const btnOv = $('btnOverload');
  if (btnOv && G) {
    if (G.overloadT > 0) {
      btnOv.textContent = 'OVERLOAD ' + Math.ceil(G.overloadT) + 's';
      btnOv.style.color = '#f43f5e';
      btnOv.style.borderColor = '#f43f5e';
    } else if (G.meltdownT > 0) {
      btnOv.textContent = 'BROWNOUT ' + Math.ceil(G.meltdownT) + 's';
      btnOv.style.color = '#f59e0b';
      btnOv.style.borderColor = '#f59e0b';
    } else if (G.overloadCd > 0) {
      btnOv.textContent = 'CD ' + Math.ceil(G.overloadCd) + 's';
      btnOv.style.color = '#94a3b8';
      btnOv.style.borderColor = '#475569';
    } else {
      btnOv.textContent = 'OVERLOAD (V)';
      btnOv.style.color = '#f43f5e';
      btnOv.style.borderColor = 'rgba(244,63,94,0.4)';
    }
  }
  if ($('vTpp')) $('vTpp').textContent = String((G && G.tpp) || 0);
  const btnTp = $('btnThermalPurge');
  if (btnTp && G) {
    if (G.thermalPurgeCd > 0) {
      btnTp.textContent = 'PURGE ' + Math.ceil(G.thermalPurgeCd) + 's';
      btnTp.style.opacity = '0.5';
      btnTp.disabled = true;
    } else {
      btnTp.textContent = 'PURGE [H]';
      btnTp.style.opacity = '1';
      btnTp.disabled = false;
    }
  }
  const btnChr = $('btnChrono');
  if (btnChr && G) {
    if (G.chronoCd > 0) {
      btnChr.textContent = 'CHRONO ' + Math.ceil(G.chronoCd) + 's';
      btnChr.style.opacity = '0.5';
      btnChr.disabled = true;
    } else {
      const entropy = Math.round(G.paradoxEntropy || 0);
      btnChr.textContent = entropy > 0 ? 'CHRONO [Z] ' + entropy + '%' : 'CHRONO [Z]';
      btnChr.style.opacity = '1';
      btnChr.disabled = false;
      btnChr.style.color = entropy > 60 ? '#f43f5e' : (entropy > 25 ? '#c084fc' : '#06b6d4');
      btnChr.style.borderColor = entropy > 60 ? '#f43f5e' : (entropy > 25 ? '#c084fc' : 'rgba(6,182,212,0.4)');
    }
  }
  const btnMech = $('btnMechPilot');
  if (btnMech && G && G.mech) {
    const m = G.mech;
    if (m.active) {
      btnMech.textContent = 'MECH ACTIVE (' + Math.round(m.battery) + '%)';
      btnMech.style.color = '#38bdf8';
      btnMech.style.borderColor = '#38bdf8';
      btnMech.style.background = 'rgba(56,189,248,0.2)';
    } else {
      btnMech.textContent = 'MECH [TAB] (' + Math.round(m.battery) + '%)';
      btnMech.style.color = m.battery > 15 ? '#38bdf8' : '#94a3b8';
      btnMech.style.borderColor = 'rgba(56,189,248,0.4)';
      btnMech.style.background = 'transparent';
    }
  }
  const btnDread = $('btnDreadnought');
  if (btnDread && G && G.dreadnought) {
    const d = G.dreadnought;
    const maxC = typeof DREADNOUGHT_CONFIG !== 'undefined' ? DREADNOUGHT_CONFIG.maxCharge : 100;
    const ready = d.charge >= maxC;
    if (d.active) {
      btnDread.innerHTML = 'ORBITAL STRIKE...';
      btnDread.style.color = '#f59e0b';
      btnDread.style.borderColor = '#f59e0b';
      btnDread.disabled = true;
    } else if (ready) {
      btnDread.innerHTML = '★ DREADNOUGHT READY';
      btnDread.style.color = '#fbbf24';
      btnDread.style.borderColor = '#f59e0b';
      btnDread.style.background = 'rgba(245,158,11,0.25)';
      btnDread.disabled = false;
    } else {
      const pct = Math.floor((d.charge / maxC) * 100);
      btnDread.innerHTML = 'DREADNOUGHT <span id="vDreadCharge" class="cbtn-badge dread">' + pct + '%</span>';
      btnDread.style.color = '#94a3b8';
      btnDread.style.borderColor = 'rgba(245,158,11,0.3)';
      btnDread.style.background = 'transparent';
      btnDread.disabled = true;
    }
  }

  // 13.0 Visceral Resonance: Chronos Spear & Companion AI Badges
  const btnSpear = $('btnChronosSpear');
  if (btnSpear && G) {
    const isRdy = G.chronosSpearAvailable !== false;
    btnSpear.innerHTML = 'SPEAR [X] <span id="vSpearBadge" class="cbtn-badge ' + (isRdy ? 'ready' : '') + '">' + (isRdy ? 'RDY' : 'USED') + '</span>';
    btnSpear.style.borderColor = isRdy ? '#38bdf8' : 'rgba(148,163,184,0.3)';
    btnSpear.style.color = isRdy ? '#38bdf8' : '#94a3b8';
  }
  const btnComp = $('btnCompanionMode');
  if (btnComp && G) {
    const mMode = (G.mechCompanionMode || 'bulwark').toUpperCase();
    btnComp.innerHTML = 'DOCTRINE: <span id="vCompanionBadge">' + mMode + '</span>';
    btnComp.style.borderColor = mMode === 'HUNTER' ? '#f43f5e' : (mMode === 'SENTRY' ? '#f59e0b' : '#38bdf8');
  }

  renderWaveCard();
  renderSkillsAndPerks();
}

function renderSectorMiniPreview(canvasEl, secObj) {
  if (!canvasEl || !secObj) return;
  const c = canvasEl.getContext('2d');
  const cw = canvasEl.width, ch = canvasEl.height;
  c.clearRect(0, 0, cw, ch);
  c.fillStyle = secObj.bg || '#0f172a';
  c.fillRect(0, 0, cw, ch);

  const sx = cw / W, sy = ch / H;

  // Path 0
  if (secObj.wp0 && secObj.wp0.length > 0) {
    c.strokeStyle = (secObj.palette && secObj.palette.accent) || secObj.color || '#38bdf8';
    c.lineWidth = 3;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    const st0 = secObj.start0;
    c.moveTo(clamp(st0.x * sx, 2, cw - 2), clamp(st0.y * sy, 2, ch - 2));
    for (const [col, row] of secObj.wp0) {
      c.lineTo((col * TILE + TILE / 2) * sx, (row * TILE + TILE / 2) * sy);
    }
    c.stroke();
  }

  // Path 1
  if (secObj.wp1 && secObj.wp1.length > 0) {
    c.strokeStyle = '#f43f5e';
    c.lineWidth = 2.2;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.setLineDash([4, 3]);
    c.beginPath();
    const st1 = secObj.start1;
    c.moveTo(clamp(st1.x * sx, 2, cw - 2), clamp(st1.y * sy, 2, ch - 2));
    for (const [col, row] of secObj.wp1) {
      c.lineTo((col * TILE + TILE / 2) * sx, (row * TILE + TILE / 2) * sy);
    }
    c.stroke();
    c.setLineDash([]);
  }

  // Base marker
  if (secObj.base) {
    c.fillStyle = '#10b981';
    c.beginPath();
    c.arc(secObj.base.x * sx, secObj.base.y * sy, 4.5, 0, TAU);
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1.2;
    c.stroke();
  }

  // Hazards
  if (secObj.hazards) {
    for (const hz of secObj.hazards) {
      const hx = (hz.c * TILE + TILE / 2) * sx, hy = (hz.row * TILE + TILE / 2) * sy;
      c.fillStyle = hz.color || '#f97316';
      c.beginPath();
      c.arc(hx, hy, 3, 0, TAU);
      c.fill();
    }
  }

  // Leylines
  if (secObj.leylines) {
    for (const k in secObj.leylines) {
      const ln = secObj.leylines[k];
      const lx = (ln.c * TILE + TILE / 2) * sx, ly = (ln.r * TILE + TILE / 2) * sy;
      c.fillStyle = ln.color || '#fbbf24';
      c.fillRect(lx - 2, ly - 2, 4, 4);
    }
  }
}

/* overlay */
function showOverlay(kind) {
  const ov = $('overlay');
  if (!kind) { ov.classList.remove('show'); ov.innerHTML = ''; return; }
  let h = '';
  let curSecObj = null;
  if (kind === 'menu') {
    const curAsc = (typeof SAVE !== 'undefined' && SAVE.ascension) || 0;
    const maxUnlocked = Math.min(5, Math.max(1, (typeof SAVE !== 'undefined' && SAVE.maxAscension) || 1));
    const asc = typeof getAscensionData === 'function' ? getAscensionData(curAsc) : { name: 'Standard', desc: '', badge: 'NORMAL', color: '#94a3b8', pacts: [] };
    const pactsHtml = asc.pacts && asc.pacts.length > 0 ?
      '<div class="asc-pacts">' + asc.pacts.map(p => '<div>• ' + p + '</div>').join('') + '</div>' :
      '<div class="asc-pacts" style="color:#64748b;text-align:center">No active penalty pacts (Standard difficulty).</div>';

    const bonusText = curAsc > 0 ?
      '<span style="color:#38bdf8">+' + (curAsc * 25) + '% Cores</span> · <span style="color:#fbbf24">+' + (curAsc * 20) + '% Score</span>' :
      '<span style="color:#94a3b8">Base Rewards (1.0x)</span>';

    const ascSelectorHtml =
      '<div class="asc-box">' +
      '<div class="asc-bar">' +
      '<button class="asc-nav" data-ov="asc_prev"' + (curAsc <= 0 ? ' disabled' : '') + '>◀</button>' +
      '<div class="asc-title" style="color:' + asc.color + '">Pact of Punishment: ' + asc.badge + '</div>' +
      '<button class="asc-nav" data-ov="asc_next"' + (curAsc >= maxUnlocked ? ' disabled' : '') + '>▶</button>' +
      '</div>' +
      '<div class="asc-desc"><b>' + asc.name + ':</b> ' + asc.desc + '</div>' +
      pactsHtml +
      '<div style="margin-top:4px;font-size:10.5px;font-weight:700">' + bonusText + '</div>' +
      '</div>';

    const curDoc = (typeof SAVE !== 'undefined' && SAVE.doctrine) || 'vanguard';
    const docObj = (typeof COMMANDER_DOCTRINES !== 'undefined' && COMMANDER_DOCTRINES[curDoc]) || { name: 'Siege Vanguard', desc: '', color: '#f97316', passiveName: 'Shrapnel Cascade', passiveDesc: '' };
    const docSelectorHtml = (typeof COMMANDER_DOCTRINES !== 'undefined') ?
      '<div class="asc-box" style="border-color:#334155">' +
      '<div style="font-size:10px;font-weight:800;color:#94a3b8;margin-bottom:5px;letter-spacing:0.08em;text-align:left">COMMANDER TACTICAL DOCTRINE:</div>' +
      '<div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:4px">' +
      Object.values(COMMANDER_DOCTRINES).map(d => {
        const isSel = d.id === curDoc;
        return '<button class="doc-pill' + (isSel ? ' on' : '') + '" data-ov="set_doctrine" data-doc="' + d.id + '" style="padding:5px 3px;background:' + (isSel ? 'rgba(56,189,248,0.15)' : '#0f172a') + ';border:1px solid ' + (isSel ? d.color : '#334155') + ';border-radius:3px;cursor:pointer;color:' + (isSel ? '#fff' : '#94a3b8') + ';font-size:10.5px;font-weight:700">' +
          '<div style="color:' + d.color + '">' + d.name + '</div>' +
          '<div style="font-size:8.5px;font-weight:400;margin-top:1px;color:#cbd5e1">' + d.passiveName + '</div>' +
          '</button>';
      }).join('') +
      '</div>' +
      '<div style="font-size:9.5px;color:#94a3b8;margin-top:5px;text-align:left;line-height:1.25">' +
      '<b>' + docObj.name + ':</b> ' + docObj.desc + ' <span style="color:' + docObj.color + '">[' + docObj.passiveName + ']: ' + docObj.passiveDesc + '</span>' +
      '</div>' +
      '</div>' : '';

    const curSecId = (typeof SAVE !== 'undefined' && SAVE.currentSector) || 'foundry';
    curSecObj = (typeof MAP_SECTORS !== 'undefined' && MAP_SECTORS[curSecId]) ? MAP_SECTORS[curSecId] : (typeof MAP_SECTORS !== 'undefined' ? MAP_SECTORS.foundry : null);
    const secMastery = typeof getSectorMastery === 'function' ? getSectorMastery(curSecId) : { stars: [false, false, false], cleared: false };

    // 17-sector responsive matrix grid
    const sectorTabsHtml = (typeof MAP_SECTORS !== 'undefined') ?
      '<div class="sec-tabs-bar">' +
      Object.values(MAP_SECTORS).map(s => {
        const isSel = s.id === curSecId;
        const m = typeof getSectorMastery === 'function' ? getSectorMastery(s.id) : { stars: [] };
        const unlocked = typeof isSectorUnlocked === 'function' ? isSectorUnlocked(s.id) : true;
        const starStr = (m.stars && m.stars[0] ? '★' : '☆') + (m.stars && m.stars[1] ? '★' : '☆') + (m.stars && m.stars[2] ? '★' : '☆');
        return '<button class="sec-tab-btn' + (isSel ? ' on' : '') + (!unlocked ? ' locked' : '') + '" data-ov="set_sector" data-sec="' + s.id + '" style="--sec-col:' + s.color + '"' + (!unlocked ? ' disabled' : '') + '>' +
          '<div class="sec-tab-num">' + (unlocked ? 'SEC ' + s.num : 'LOCK ' + s.num) + '</div>' +
          '<div class="sec-tab-name">' + s.shortName + '</div>' +
          '<div class="sec-tab-stars">' + (unlocked ? starStr : '🔒') + '</div>' +
          '</button>';
      }).join('') +
      '</div>' : '';

    const starsDetailed = [
      { num: 1, title: 'Beat Wave 20', reward: '+25 Cores', done: !!(secMastery.stars && secMastery.stars[0]) },
      { num: 2, title: 'Perfect (25 Lives)', reward: '+35 Cores', done: !!(secMastery.stars && secMastery.stars[1]) },
      { num: 3, title: 'Ascension 2+ Clear', reward: '+50 Cores', done: !!(secMastery.stars && secMastery.stars[2]) }
    ];

    const sigMonster = (curSecObj && curSecObj.uniqueMonster && typeof ED !== 'undefined' && ED[curSecObj.uniqueMonster]) ? ED[curSecObj.uniqueMonster] : null;
    const dossierHtml = curSecObj ?
      '<div class="sec-dossier" style="border-left-color:' + curSecObj.color + '">' +
      '<div class="sec-dossier-top">' +
      '<div style="display:flex;align-items:center;gap:6px">' +
      '<span class="sec-badge" style="background:' + curSecObj.color + '22;color:' + curSecObj.color + ';border:1px solid ' + curSecObj.color + '">SECTOR ' + curSecObj.num + '</span>' +
      '<b style="color:#f8fafc;font-size:11.5px">' + curSecObj.name + '</b>' +
      '<span style="color:#94a3b8;font-size:9.5px">(' + curSecObj.subtitle + ')</span>' +
      '</div>' +
      '<div style="color:' + curSecObj.color + ';font-size:10px;font-weight:700">' + curSecObj.topology + '</div>' +
      '</div>' +
      '<div class="sec-dossier-grid">' +
      '<canvas id="secMiniCanvas" width="160" height="96" style="background:' + curSecObj.bg + ';border:1px solid #1e293b;border-radius:3px"></canvas>' +
      '<div class="sec-intel">' +
      '<div><span class="sec-k">BIOME:</span> <span class="sec-v">' + curSecObj.biome + '</span></div>' +
      '<div><span class="sec-k">HAZARD:</span> <span class="sec-v">' + curSecObj.hazardDesc + '</span></div>' +
      '<div><span class="sec-k">CLIMATE:</span> <span class="sec-v" style="color:#fde047">' + curSecObj.climateDesc + '</span></div>' +
      (sigMonster ? '<div><span class="sec-k">UNIQUE FOE:</span> <span class="sec-v" style="color:' + (sigMonster.color || curSecObj.color) + '"><b>' + sigMonster.name + '</b> — ' + (sigMonster.traitDesc || '') + '</span></div>' : '') +
      '<div class="sec-star-wrap">' +
      starsDetailed.map(st =>
        '<div class="sec-star-item' + (st.done ? ' done' : '') + '">' +
        '<span>' + (st.done ? '★' : '☆') + ' ' + st.title + '</span>' +
        '<b style="color:' + (st.done ? '#34d399' : '#38bdf8') + '">' + (st.done ? 'DONE' : st.reward) + '</b>' +
        '</div>'
      ).join('') +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>' : '';

    const controlsHtml =
      '<div class="how">' +
      '<div><kbd>1</kbd>-<kbd>6</kbd> select tower</div><div><kbd>Q/W/E/R</kbd> powers</div>' +
      '<div><kbd>B</kbd> workshop HQ</div><div><kbd>Space</kbd> wave / pause</div>' +
      '<div><kbd>Click</kbd> build / inspect</div><div><kbd>Esc</kbd> cancel / deselect</div>' +
      '<div><kbd>U</kbd> upgrade / <kbd>X</kbd> sell</div><div><kbd>P</kbd> pause / <kbd>F</kbd> speed</div>' +
      '</div>';

    const statsHtml =
      '<div class="ov-stats">' +
      '<div><label>BEST WAVE</label><b>' + SAVE.bestWave + '</b></div>' +
      '<div><label>HIGH SCORE</label><b>' + SAVE.bestScore + '</b></div>' +
      '<div><label>NANITE CORES</label><b style="color:#38bdf8">' + (SAVE.cores || 0) + '</b></div>' +
      '</div>';

    h = '<div class="ov-box"><h1>' + LOGO + 'BASTION</h1><div class="sub">Hold the grid. Survive 20 waves, then push into Endless Mode.</div>' +
      '<div class="sec-box">' +
      '<div style="font-size:10px;font-weight:800;color:#94a3b8;margin-bottom:5px;letter-spacing:0.08em;text-align:left">EXPEDITION SECTOR DOSSIER:</div>' +
      sectorTabsHtml +
      dossierHtml +
      '</div>' +
      '<div class="ov-grid">' +
      '<div class="ov-col">' + docSelectorHtml + ascSelectorHtml + '</div>' +
      '<div class="ov-col">' + statsHtml + controlsHtml + '</div>' +
      '</div>' +
      '<div class="ov-btns"><button class="primary big" data-ov="start" tabindex="-1" style="background:' + (curSecObj ? curSecObj.color : '#e2a72e') + ';border-color:' + (curSecObj ? curSecObj.color : '#e2a72e') + '">' + svg('play') + 'Deploy: ' + (curSecObj ? curSecObj.name : 'Bastion') + '</button><button class="ghost" data-ov="open_workshop" tabindex="-1">Workshop HQ</button><button class="ghost" data-ov="to_landing" tabindex="-1">◀ Intro</button></div></div>';
  } else if (kind === 'workshop') {
    const cards = Object.values(WORKSHOP_UPGRADES).map(u => {
      const lv = getWorkshopLevel(u.id);
      const isMax = lv >= u.maxLv;
      const cost = isMax ? 0 : u.costs[lv];
      const canAfford = !isMax && (SAVE.cores || 0) >= cost;
      let stars = '';
      for (let s = 1; s <= u.maxLv; s++) stars += s <= lv ? '★' : '☆';
      const btn = isMax ?
        '<button class="draft-btn" disabled>MAX RESEARCHED</button>' :
        '<button class="draft-btn' + (canAfford ? ' primary' : '') + '" data-ov="hq_upg" data-upg="' + u.id + '"' + (!canAfford ? ' disabled' : '') + '>Research (' + cost + ' Cores)</button>';
      return '<div class="draft-card" style="border-top-color:#38bdf8">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
        '<span class="draft-tag" style="background:#0c4a6e;color:#38bdf8">' + stars + ' LV ' + lv + '/' + u.maxLv + '</span>' +
        '<span style="font-size:10.5px;color:#94a3b8">' + u.effectText(lv) + '</span>' +
        '</div>' +
        '<div class="draft-name">' + u.name + '</div>' +
        '<div class="draft-desc">' + u.desc + '</div>' +
        btn +
        '</div>';
    }).join('');

    h = '<div class="draft-box" style="border-top-color:#38bdf8;max-width:780px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '<h2 style="margin:0;color:#38bdf8;letter-spacing:.15em">' + svg('spark') + ' BASTION WORKSHOP HQ</h2>' +
      '<div class="chip" style="background:#0b192c;border:1px solid #0284c7;padding:4px 10px;display:flex;align-items:center;gap:6px"><span class="ic" data-ico="spark"></span><div><label style="color:#94a3b8;font-size:9px">NANITE CORES</label><b style="color:#38bdf8;font-size:15px">' + (SAVE.cores || 0) + '</b></div></div>' +
      '</div>' +
      '<div class="sub">Permanent Meta-Progression. Nanite Cores persist across all runs.</div>' +
      '<div class="draft-grid" style="grid-template-columns:1fr 1fr;margin-bottom:14px">' + cards + '</div>' +
      '<div style="display:flex;justify-content:center;gap:10px">' +
      '<button class="primary big" data-ov="close_workshop" tabindex="-1">Resume Operation</button>' +
      '</div></div>';
  } else if (kind === 'draft' && G.drafting) {
    const cards = G.drafting.cards.map(id => {
      const p = PERKS[id];
      return '<div class="draft-card" data-ov="perk" data-perk="' + id + '">' +
        '<span class="draft-tag">' + p.tag + '</span>' +
        '<div class="draft-name">' + p.name + '</div>' +
        '<div class="draft-desc">' + p.desc + '</div>' +
        '<button class="draft-btn" tabindex="-1">Requisition Module</button>' +
        '</div>';
    }).join('');
    h = '<div class="draft-box"><h2>' + svg('tag') + ' TACTICAL TECH REQUISITION</h2><div class="sub">Boss eliminated. Choose 1 experimental technology to reinforce your perimeter defenses.</div>' +
      '<div class="draft-grid">' + cards + '</div></div>';
  } else if (kind === 'smuggler') {
    const cards = Object.values(CURSED_PROTOCOLS).map(cp => {
      const isSigned = G && G.cursedProtocols && G.cursedProtocols.includes(cp.id);
      const btn = isSigned ?
        '<button class="draft-btn" disabled style="background:#334155;color:#94a3b8">PROTOCOL ACTIVE</button>' :
        '<button class="draft-btn" data-ov="accept_protocol" data-protocol="' + cp.id + '" style="background:' + cp.color + ';color:#0f172a;font-weight:800">ACCEPT PACT</button>';
      return '<div class="draft-card" style="border-top-color:' + cp.color + '">' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
        '<span class="draft-tag" style="background:#31151e;color:' + cp.color + ';border:1px solid ' + cp.color + '">CURSED TECH</span>' +
        '</div>' +
        '<div class="draft-name" style="color:#f8fafc">' + cp.name + '</div>' +
        '<div style="font-size:10px;font-weight:700;color:#34d399;margin-bottom:3px">BUFF: ' + cp.buff + '</div>' +
        '<div style="font-size:10px;font-weight:700;color:#f43f5e;margin-bottom:6px">PENALTY: ' + cp.penalty + '</div>' +
        '<div class="draft-desc" style="font-size:9.5px;color:#94a3b8;margin-bottom:8px">' + cp.desc + '</div>' +
        btn +
        '</div>';
    }).join('');

    h = '<div class="draft-box" style="border-top-color:#c084fc;max-width:760px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
      '<h2 style="margin:0;color:#c084fc;letter-spacing:.12em">' + svg('tag') + ' BLACK MARKET SMUGGLER TERMINAL</h2>' +
      '<button class="ghost" data-ov="close_smuggler" style="padding:2px 8px;font-size:11px">✕ PASS</button>' +
      '</div>' +
      '<div class="sub">High-Stakes Cursed Protocols. Tremendous tactical power balanced by perilous operational penalties.</div>' +
      '<div class="draft-grid" style="grid-template-columns:1fr 1fr;margin-bottom:12px">' + cards + '</div>' +
      '<div style="display:flex;justify-content:center">' +
      '<button class="ghost" data-ov="close_smuggler">Decline All Protocols (Proceed)</button>' +
      '</div></div>';
  } else if (kind === 'codex') {
    const progress = typeof getCodexProgress === 'function' ? getCodexProgress() : { discovered: 0, total: 19, pct: 0 };
    const fusionsHtml = (typeof FUSION_RECIPES !== 'undefined' ? FUSION_RECIPES : []).map(f => {
      const disc = typeof isCodexDiscovered === 'function' && isCodexDiscovered(f.id);
      return '<div class="codex-item' + (disc ? ' discovered' : ' locked') + '">' +
        '<div class="codex-icon" style="color:' + (disc ? f.color : '#64748b') + '">' + (disc ? '★' : '?') + '</div>' +
        '<div class="codex-meta">' +
        '<b style="color:' + (disc ? f.color : '#94a3b8') + '">' + (disc ? f.name : '??? CLASSIFIED FUSION') + '</b>' +
        '<small>' + (disc ? f.desc : 'Merge Tier 3 ' + f.towerA.toUpperCase() + ' with adjacent Tier 3 ' + f.towerB.toUpperCase()) + '</small>' +
        '</div>' +
        '<span class="codex-bounty">' + (disc ? 'DISCOVERED' : '+15 CORES') + '</span>' +
        '</div>';
    }).join('');

    const cursedHtml = (typeof CURSED_PROTOCOLS !== 'undefined' ? Object.values(CURSED_PROTOCOLS) : []).map(c => {
      const disc = typeof isCodexDiscovered === 'function' && isCodexDiscovered(c.id);
      return '<div class="codex-item' + (disc ? ' discovered' : ' locked') + '">' +
        '<div class="codex-icon" style="color:' + (disc ? c.color : '#64748b') + '">' + (disc ? '☣' : '?') + '</div>' +
        '<div class="codex-meta">' +
        '<b style="color:' + (disc ? c.color : '#94a3b8') + '">' + (disc ? c.name : '??? CURSED PROTOCOL') + '</b>' +
        '<small>' + (disc ? c.buff + ' ' + c.penalty : 'Sign pact at Black Market terminal after wave 5/10/15') + '</small>' +
        '</div>' +
        '<span class="codex-bounty">' + (disc ? 'DISCOVERED' : '+15 CORES') + '</span>' +
        '</div>';
    }).join('');

    const anomaliesHtml = (typeof FIELD_ANOMALIES !== 'undefined' ? Object.values(FIELD_ANOMALIES) : []).map(a => {
      const disc = typeof isCodexDiscovered === 'function' && isCodexDiscovered(a.id);
      return '<div class="codex-item' + (disc ? ' discovered' : ' locked') + '">' +
        '<div class="codex-icon" style="color:' + (disc ? a.color : '#64748b') + '">' + (disc ? '⚡' : '?') + '</div>' +
        '<div class="codex-meta">' +
        '<b style="color:' + (disc ? a.color : '#94a3b8') + '">' + (disc ? a.name : '??? TACTICAL ANOMALY') + '</b>' +
        '<small>' + (disc ? a.desc : 'Encounter and interact with tactical anomaly in combat') + '</small>' +
        '</div>' +
        '<span class="codex-bounty">' + (disc ? 'DISCOVERED' : '+15 CORES') + '</span>' +
        '</div>';
    }).join('');

    h = '<div class="draft-box" style="border-top-color:#c084fc;max-width:820px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '<h2 style="margin:0;color:#c084fc;letter-spacing:.15em">' + svg('target') + ' CLASSIFIED TECH CODEX</h2>' +
      '<div class="chip" style="background:#1e1b4b;border:1px solid #a855f7;padding:4px 10px;display:flex;align-items:center;gap:6px">' +
      '<span style="font-size:10px;color:#c084fc;font-weight:800">ARCHIVE PROGRESS: ' + progress.discovered + ' / ' + progress.total + ' (' + progress.pct + '%)</span>' +
      '</div>' +
      '</div>' +
      '<div class="sub">Decrypted database of advanced weaponry, forbidden black market protocols, and tactical anomalies. First discovery of each entry awards +15 Nanite Cores.</div>' +
      '<div style="font-size:10px;font-weight:800;color:#818cf8;margin:8px 0 4px;letter-spacing:0.08em">SUPER-WEAPON FUSIONS:</div>' +
      '<div class="codex-grid">' + fusionsHtml + '</div>' +
      '<div style="font-size:10px;font-weight:800;color:#f43f5e;margin:10px 0 4px;letter-spacing:0.08em">CURSED BLACK MARKET PROTOCOLS:</div>' +
      '<div class="codex-grid">' + cursedHtml + '</div>' +
      '<div style="font-size:10px;font-weight:800;color:#38bdf8;margin:10px 0 4px;letter-spacing:0.08em">TACTICAL FIELD ANOMALIES:</div>' +
      '<div class="codex-grid">' + anomaliesHtml + '</div>' +
      '<div style="display:flex;justify-content:center;margin-top:12px">' +
      '<button class="primary big" data-ov="close_codex">Close Archive</button>' +
      '</div></div>';
  } else if (kind === 'matrix') {
    const tpp = (G && G.tpp) || 0;
    const branches = [
      { id: 'warfare', name: 'WARFARE OVERCLOCK', color: '#f43f5e', tag: 'OFFENSE' },
      { id: 'grid', name: 'GRID ARCHITECTURE', color: '#38bdf8', tag: 'ENERGY' },
      { id: 'logistics', name: 'LOGISTICS & RECON', color: '#34d399', tag: 'SURVIVAL' }
    ];

    const branchHtml = branches.map(br => {
      const protos = Object.values(TACTICAL_MATRIX_PROTOCOLS).filter(p => p.branch === br.id);
      protos.sort((a, b) => a.tier - b.tier);

      const items = protos.map(p => {
        const unlocked = hasMatrixProtocol(p.id);
        const reqMet = !p.req || hasMatrixProtocol(p.req);
        const canAfford = tpp >= p.cost;
        let btnHtml = '';
        if (unlocked) {
          btnHtml = '<button class="draft-btn" disabled style="background:#15803d;color:#f0fdf4;font-weight:800;border:none">✔ PROTOCOL ENGAGED</button>';
        } else if (!reqMet) {
          const reqP = TACTICAL_MATRIX_PROTOCOLS[p.req];
          btnHtml = '<button class="draft-btn" disabled style="background:#334155;color:#94a3b8;border:none">REQ: ' + (reqP ? reqP.name : 'TIER ' + (p.tier - 1)) + '</button>';
        } else if (!canAfford) {
          btnHtml = '<button class="draft-btn" disabled style="background:#475569;color:#cbd5e1;border:none">NEED ' + p.cost + ' TPP</button>';
        } else {
          btnHtml = '<button class="draft-btn primary" data-ov="unlock_matrix" data-proto="' + p.id + '" style="background:' + br.color + ';border-color:' + br.color + ';color:#0f172a;font-weight:800">ENGAGE PROTOCOL (' + p.cost + ' TPP)</button>';
        }

        return '<div class="matrix-card' + (unlocked ? ' active' : (!reqMet ? ' locked' : '')) + '" style="background:#0f172a;border:1px solid ' + (unlocked ? '#22c55e' : (reqMet ? br.color : '#334155')) + ';border-radius:4px;padding:8px;border-top:3px solid ' + br.color + '">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px">' +
          '<span class="draft-tag" style="background:#1e293b;color:' + br.color + ';border:1px solid ' + br.color + '44">TIER ' + p.tier + ' · ' + p.cost + ' TPP</span>' +
          (unlocked ? '<span style="font-size:10px;font-weight:800;color:#34d399">ONLINE</span>' : '') +
          '</div>' +
          '<div class="draft-name" style="color:#f8fafc;font-size:12.5px;margin:2px 0 4px">' + p.name + '</div>' +
          '<div class="draft-desc" style="font-size:10px;color:#94a3b8;margin-bottom:8px;line-height:1.3">' + p.desc + '</div>' +
          btnHtml +
          '</div>';
      }).join('');

      return '<div class="matrix-branch-col" style="display:flex;flex-direction:column;gap:8px">' +
        '<div class="matrix-branch-hdr" style="border-left:3px solid ' + br.color + ';padding-left:8px;margin-bottom:4px">' +
        '<b style="color:' + br.color + ';font-size:11.5px;letter-spacing:0.08em">' + br.name + '</b>' +
        '</div>' +
        items +
        '</div>';
    }).join('');

    h = '<div class="draft-box" style="border-top-color:#818cf8;max-width:880px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '<h2 style="margin:0;color:#818cf8;letter-spacing:.15em">⚡ TACTICAL PROTOCOL MATRIX</h2>' +
      '<div class="chip" style="background:#1e1b4b;border:1px solid #818cf8;padding:4px 10px;display:flex;align-items:center;gap:6px">' +
      '<span style="font-size:9.5px;color:#94a3b8;font-weight:700">TACTICAL PROTOCOL POINTS:</span>' +
      '<b style="color:#818cf8;font-size:16px">' + tpp + ' TPP</b>' +
      '</div>' +
      '</div>' +
      '<div class="sub">In-Run Synergistic Combat Protocols. Earn TPP from Flawless Wave Clears, Elite Hostiles, and Titans. Resets per run.</div>' +
      '<div class="matrix-grid" style="display:grid;grid-template-columns:repeat(3, 1fr);gap:12px;margin:12px 0 14px">' + branchHtml + '</div>' +
      '<div style="display:flex;justify-content:center">' +
      '<button class="primary big" data-ov="close_matrix">Resume Perimeter Defense</button>' +
      '</div></div>';
  } else if (kind === 'syndicate') {
    const sg = G && G.syndicateGunship;
    const canBribe = (G && G.gold >= 120);
    h = '<div class="draft-box" style="border-top-color:#f59e0b;max-width:580px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '<h2 style="margin:0;color:#f59e0b;letter-spacing:.12em">' + svg('target') + ' THE INFILTRATOR SYNDICATE</h2>' +
      '<button class="ghost" data-ov="close_syndicate" style="padding:2px 8px;font-size:11px">✕ LEAVE</button>' +
      '</div>' +
      '<div class="sub">A neutral high-tech mercenary gunship has entered local airspace. Choose how to handle their intervention.</div>' +
      '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:12px 0">' +
      '<div class="draft-card" style="border-top-color:#10b981">' +
      '<div style="font-size:10px;font-weight:800;color:#10b981;margin-bottom:4px">OPTION 1: MERCENARY CONTRACT</div>' +
      '<div class="draft-name">Bribe Gunship (120 Gold)</div>' +
      '<div class="draft-desc">Hire the gunship as an allied airborne weapons platform. Unleashes homing rocket salvos on the highest threat hostiles until wave ends.</div>' +
      '<button class="draft-btn' + (canBribe ? ' primary' : '') + '" data-ov="bribe_syndicate"' + (!canBribe ? ' disabled' : '') + '>Authorize Bribe (120G)</button>' +
      '</div>' +
      '<div class="draft-card" style="border-top-color:#ef4444">' +
      '<div style="font-size:10px;font-weight:800;color:#ef4444;margin-bottom:4px">OPTION 2: TACTICAL INTERCEPTION</div>' +
      '<div class="draft-name">Raid Syndicate Gunship</div>' +
      '<div class="draft-desc">Mark the gunship as hostile. Towers and skills can destroy it for massive bounties: <b style="color:#fbbf24">+220G</b>, <b style="color:#38bdf8">+30 Cores</b>, and the forbidden <b style="color:#c084fc">Singularity Collapse Chip</b>!</div>' +
      '<button class="draft-btn" data-ov="raid_syndicate" style="background:#ef4444;color:#fff;font-weight:800">Initiate Raid</button>' +
      '</div>' +
      '</div>' +
      '<div style="font-size:9.5px;color:#94a3b8;text-align:center">Ignoring the gunship causes syndicate raiders to extract 20% of alien bounty from this sector.</div>' +
      '</div>';
  } else if (kind === 'anomaly_vault') {
    const vList = typeof ANOMALY_VAULTS !== 'undefined' ? Object.values(ANOMALY_VAULTS) : [];
    const waveNum = (G && G.wave) || 4;
    h = '<div class="draft-box" style="border-top-color:#a855f7;max-width:680px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '<h2 style="margin:0;color:#c084fc;letter-spacing:.12em">🌌 ANOMALY VAULT EXPEDITION (WAVE ' + waveNum + ')</h2>' +
      '</div>' +
      '<div class="sub">A dimensional rift has breached the perimeter. Choose one expedition gate to explore before the next assault.</div>' +
      '<div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:10px;margin:12px 0">' +
      vList.map(v => {
        return '<div class="draft-card" style="border-top-color:' + v.color + ';display:flex;flex-direction:column;justify-content:space-between">' +
          '<div>' +
          '<div style="font-size:10px;font-weight:800;color:' + v.color + ';margin-bottom:4px">★ ' + (v.id || 'VAULT').toUpperCase() + '</div>' +
          '<div class="draft-name" style="font-size:13px;color:#fff;margin-bottom:6px">' + v.name + '</div>' +
          '<div class="draft-desc" style="font-size:10px;line-height:1.35;color:#cbd5e1">' + v.desc + '</div>' +
          '</div>' +
          '<button class="draft-btn" data-ov="select_vault" data-vault="' + v.id + '" style="margin-top:10px;background:' + v.color + ';color:#0f172a;font-weight:800">Enter Vault</button>' +
          '</div>';
      }).join('') +
      '</div>' +
      '<div style="font-size:9.5px;color:#94a3b8;text-align:center">Exotic relics from Anomaly Vaults alter fundamental physics rules for the remainder of this defense run.</div>' +
      '</div>';
  } else if (kind === 'gene_lab') {
    const cores = (typeof SAVE !== 'undefined' && SAVE.cores) || 0;
    const splicesHtml = (typeof GENE_SPLICING_CONFIG !== 'undefined') ? Object.keys(GENE_SPLICING_CONFIG).map(sk => {
      const sp = GENE_SPLICING_CONFIG[sk];
      const hasSplice = G && G.geneSplices && G.geneSplices[sk];
      const canAfford = cores >= sp.cost;
      return '<div style="margin:6px 0;padding:8px;background:rgba(15,23,42,0.85);border-left:3px solid ' + sp.color + ';border-radius:3px;display:flex;justify-content:space-between;align-items:center">' +
        '<div>' +
        '<div style="font-size:11px;font-weight:800;color:' + sp.color + '">' + sp.name.toUpperCase() + '</div>' +
        '<div style="font-size:9.5px;color:#cbd5e1;margin-top:2px">' + sp.desc + '</div>' +
        '</div>' +
        '<div>' +
        (hasSplice ? '<span style="font-size:10px;font-weight:800;color:#34d399">ACTIVE</span>' :
          '<button class="primary" data-ov="buy_splice" data-splice="' + sk + '"' + (!canAfford ? ' disabled' : '') + ' style="font-size:9.5px;padding:3px 8px;background:' + sp.color + ';color:#0f172a;font-weight:800">' + sp.cost + ' Cores</button>') +
        '</div>' +
        '</div>';
    }).join('') : '';

    const curiosHtml = (typeof DARK_TECH_CURIOS !== 'undefined') ? Object.keys(DARK_TECH_CURIOS).map(ck => {
      const cur = DARK_TECH_CURIOS[ck];
      const hasCurio = G && G.darkCurios && G.darkCurios.includes(ck);
      return '<div style="margin:6px 0;padding:8px;background:rgba(225,29,72,0.1);border-left:3px solid ' + cur.color + ';border-radius:3px;display:flex;justify-content:space-between;align-items:center">' +
        '<div>' +
        '<div style="font-size:11px;font-weight:800;color:' + cur.color + '">★ ' + cur.name.toUpperCase() + '</div>' +
        '<div style="font-size:9.5px;color:#fca5a5;margin-top:2px">' + cur.desc + '</div>' +
        '</div>' +
        '<div>' +
        (hasCurio ? '<span style="font-size:10px;font-weight:800;color:#e11d48">BOUND</span>' :
          '<button class="sell" data-ov="bind_curio" data-curio="' + ck + '" style="font-size:9.5px;padding:3px 8px;background:#e11d48;color:#fff;font-weight:800">SACRIFICE & BIND</button>') +
        '</div>' +
        '</div>';
    }).join('') : '';

    h = '<div class="draft-box" style="border-top-color:#34d399;max-width:620px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '<h2 style="margin:0;color:#34d399;letter-spacing:.12em">🧬 BIOCHEMICAL GENE-SPLICING & VOID ALCHEMY</h2>' +
      '<button class="ghost" data-ov="close_gene_lab" style="padding:2px 8px;font-size:11px">✕ CLOSE</button>' +
      '</div>' +
      '<div class="sub">Splice harvested mutant genomes into defensive bio-structures using Nanite Cores (' + cores + ' Cores available).</div>' +
      '<div style="font-size:10px;font-weight:800;color:#38bdf8;margin:8px 0 4px;letter-spacing:0.08em">GENOMIC SPLICING PROTOCOLS:</div>' +
      splicesHtml +
      '<div style="font-size:10px;font-weight:800;color:#f43f5e;margin:12px 0 4px;letter-spacing:0.08em">FORBIDDEN DARK TECH CURIOS (HIGH RISK / HIGH REWARD):</div>' +
      curiosHtml +
      '</div>';
  } else if (kind === 'expedition') {
    if ((!G || !G.expedition) && typeof generateExpeditionTree === 'function') {
      if (G) G.expedition = { nodes: generateExpeditionTree(), currentNodeId: 'node_0_0', history: [], active: true };
    }
    const exp = G && G.expedition;
    const allNodes = (exp && exp.nodes) || [];
    const maxTier = allNodes.reduce((max, n) => Math.max(max, n.tier || 0), 0);
    const currentNodeId = exp ? exp.currentNodeId : null;

    let tiersHtml = '';
    for (let t = 0; t <= maxTier; t++) {
      const tierNodes = allNodes.filter(n => n.tier === t);
      if (tierNodes.length === 0) continue;
      const nodesHtml = tierNodes.map(n => {
        const isCurrent = n.id === currentNodeId;
        const isCompleted = n.cleared;
        const isAccessible = n.active && !n.cleared && !isCurrent;
        const bg = isCurrent ? 'rgba(56,189,248,0.2)' : isCompleted ? 'rgba(34,197,94,0.1)' : 'rgba(15,23,42,0.85)';
        const borderCol = isCurrent ? '#38bdf8' : isCompleted ? '#22c55e' : (n.color || '#64748b');

        let actBtn = '';
        if (isCurrent) {
          actBtn = '<span style="font-size:9.5px;font-weight:800;color:#38bdf8">CURRENT SECTOR</span>';
        } else if (isCompleted) {
          actBtn = '<span style="font-size:9.5px;font-weight:800;color:#22c55e">CLEARED ✓</span>';
        } else if (isAccessible) {
          actBtn = '<button class="primary" data-ov="start_expedition_node" data-node="' + n.id + '" style="font-size:9px;padding:3px 7px;background:' + n.color + ';color:#0f172a;font-weight:800">ENGAGE SECTOR</button>';
        } else {
          actBtn = '<span style="font-size:9.5px;color:#64748b">LOCKED</span>';
        }

        return '<div style="flex:1;min-width:130px;max-width:160px;background:' + bg + ';border:1px solid ' + borderCol + ';border-radius:4px;padding:6px;display:flex;flex-direction:column;justify-content:space-between;text-align:center">' +
          '<div>' +
          '<div style="font-size:18px;margin-bottom:2px">★</div>' +
          '<div style="font-size:10.5px;font-weight:800;color:' + n.color + '">' + n.name.toUpperCase() + '</div>' +
          '<div style="font-size:9px;color:#94a3b8;margin-top:1px">' + (n.sectorId || '').toUpperCase() + '</div>' +
          '</div>' +
          '<div style="margin-top:6px">' + actBtn + '</div>' +
          '</div>';
      }).join('');

      tiersHtml += '<div style="margin-bottom:10px">' +
        '<div style="font-size:10px;font-weight:800;color:#94a3b8;margin-bottom:4px;letter-spacing:0.05em">TIER ' + (t + 1) + '</div>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' + nodesHtml + '</div>' +
        '</div>';
    }

    h = '<div class="draft-box" style="border-top-color:#38bdf8;max-width:740px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '<h2 style="margin:0;color:#38bdf8;letter-spacing:.12em">🗺️ PROCEDURAL EXPEDITION MATRIX</h2>' +
      '<button class="ghost" data-ov="close_expedition" style="padding:2px 8px;font-size:11px">✕ CLOSE</button>' +
      '</div>' +
      '<div class="sub">Chart your campaign across branching sectors. Each node presents distinct hazards, modifiers, and legendary bounties.</div>' +
      '<div style="margin:12px 0;max-height:360px;overflow-y:auto;padding-right:4px">' + tiersHtml + '</div>' +
      '<div style="display:flex;justify-content:center">' +
      '<button class="ghost" data-ov="close_expedition">Close Matrix</button>' +
      '</div></div>';
  } else if (kind === 'chimera_draft') {
    if (G && (!G.chimeraDraft || G.chimeraDraft.length === 0) && typeof generateChimeraDraft === 'function') {
      G.chimeraDraft = generateChimeraDraft();
    }
    const draftChoices = (G && G.chimeraDraft) || [];
    const targetTower = (G && G.sel) || (G && G.towers && G.towers[0]) || null;
    const targetName = targetTower ? (targetTower.name || 'Target Defense') : 'Active Defense';

    const cards = draftChoices.map((choice, idx) => {
      const p = choice.prefix;
      const s = choice.suffix;
      return '<div class="draft-card" style="border-top:3px solid ' + p.color + ';display:flex;flex-direction:column;justify-content:space-between">' +
        '<div>' +
        '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
        '<span class="draft-tag" style="background:rgba(168,85,247,0.2);color:#c084fc;border:1px solid #c084fc">CHIMERA FUSION</span>' +
        '</div>' +
        '<div class="draft-name" style="font-size:13px;color:#fff;margin-bottom:4px"><span style="color:' + p.color + '">' + p.name + '</span> <span style="color:#94a3b8">...</span> <span style="color:' + s.color + '">' + s.name + '</span></div>' +
        '<div style="font-size:10px;font-weight:700;color:' + p.color + ';margin-bottom:2px">PREFIX: ' + p.desc + '</div>' +
        '<div style="font-size:10px;font-weight:700;color:' + s.color + ';margin-bottom:6px">SUFFIX: ' + s.desc + '</div>' +
        '</div>' +
        '<button class="draft-btn primary" data-ov="pick_chimera_draft" data-choice="' + idx + '" style="margin-top:10px;background:linear-gradient(90deg,' + p.color + ',' + s.color + ');color:#0f172a;font-weight:800">Infuse ' + targetName + '</button>' +
        '</div>';
    }).join('');

    h = '<div class="draft-box" style="border-top-color:#c084fc;max-width:760px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">' +
      '<h2 style="margin:0;color:#c084fc;letter-spacing:.12em">⚡ PRISMATIC CHIMERA TOWER INFUSION</h2>' +
      '<button class="ghost" data-ov="close_chimera_draft" style="padding:2px 8px;font-size:11px">✕ LATER</button>' +
      '</div>' +
      '<div class="sub">Select 1 procedural affix combo to permanently evolve <b>' + targetName + '</b> with game-breaking synergies!</div>' +
      '<div class="draft-grid" style="grid-template-columns:repeat(3, 1fr);gap:10px;margin:12px 0">' + cards + '</div>' +
      '<div style="display:flex;justify-content:center">' +
      '<button class="ghost" data-ov="close_chimera_draft">Postpone Infusion</button>' +
      '</div></div>';
  } else if (kind === 'quantum_heat') {
    const curHeat = (G && G.currentHeat) || 0;
    const activeMods = (G && G.activeHeatModifiers) || [];
    const bonusPct = curHeat * 15;

    const modsHtml = (typeof QUANTUM_HEAT_MODIFIERS !== 'undefined' ? Object.keys(QUANTUM_HEAT_MODIFIERS) : []).map(mk => {
      const mod = QUANTUM_HEAT_MODIFIERS[mk];
      const isActive = activeMods.includes(mk);
      return '<div style="margin:6px 0;padding:8px;background:' + (isActive ? 'rgba(239,68,68,0.15)' : 'rgba(15,23,42,0.85)') + ';border-left:3px solid ' + (isActive ? '#ef4444' : '#64748b') + ';border-radius:3px;display:flex;justify-content:space-between;align-items:center">' +
        '<div>' +
        '<div style="display:flex;align-items:center;gap:6px">' +
        '<span style="font-size:11px;font-weight:800;color:' + (isActive ? '#f87171' : '#f8fafc') + '">' + mod.name.toUpperCase() + '</span>' +
        '<span style="font-size:9px;font-weight:800;padding:1px 4px;border-radius:2px;background:#ef4444;color:#fff">+' + mod.heat + ' HEAT</span>' +
        '</div>' +
        '<div style="font-size:9.5px;color:#cbd5e1;margin-top:2px">' + mod.desc + '</div>' +
        '</div>' +
        '<div>' +
        '<button class="' + (isActive ? 'danger' : 'primary') + '" data-ov="toggle_heat_mod" data-mod="' + mk + '" style="font-size:9.5px;padding:3px 10px;font-weight:800">' + (isActive ? 'ACTIVE' : 'ENGAGE') + '</button>' +
        '</div>' +
        '</div>';
    }).join('');

    h = '<div class="draft-box" style="border-top-color:#ef4444;max-width:680px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px">' +
      '<h2 style="margin:0;color:#ef4444;letter-spacing:.12em">🔥 QUANTUM ASCENSION PACTS (TOTAL HEAT: ' + curHeat + ')</h2>' +
      '<button class="ghost" data-ov="close_heat" style="padding:2px 8px;font-size:11px">✕ CLOSE</button>' +
      '</div>' +
      '<div class="sub">Enable modular difficulty heat pacts. Each pact escalates enemy lethality and awards <span style="color:#fbbf24">+' + bonusPct + '% Nanite Cores & Score Multiplier</span>.</div>' +
      '<div style="margin:10px 0;max-height:360px;overflow-y:auto;padding-right:4px">' + modsHtml + '</div>' +
      '<div style="display:flex;justify-content:center">' +
      '<button class="ghost" data-ov="close_heat">Close Heat Pacts</button>' +
      '</div></div>';
  } else if (kind === 'logistics') {
    const l = (G && G.logistics) || { kinetic: 1000, maxKinetic: 1000, plasma: 150, maxPlasma: 150, cryo: 80, maxCryo: 80, policy: 'standard' };
    const conf = typeof MUNITIONS_LOGISTICS_CONFIG !== 'undefined' ? MUNITIONS_LOGISTICS_CONFIG : { types: {}, policies: {} };
    const curPol = l.policy || 'standard';

    const kPct = Math.round((l.kinetic / l.maxKinetic) * 100);
    const pPct = Math.round((l.plasma / l.maxPlasma) * 100);
    const cPct = Math.round((l.cryo / l.maxCryo) * 100);

    const polButtons = Object.keys(conf.policies || {}).map(pk => {
      const p = conf.policies[pk];
      const isCur = curPol === pk;
      return '<div class="policy-card' + (isCur ? ' active' : '') + '" style="border-left:3px solid ' + p.color + ';padding:6px 8px;background:' + (isCur ? 'rgba(5,150,105,0.12)' : '#0b1118') + ';border-radius:3px;margin:3px 0">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<b style="color:' + p.color + ';font-size:11px">' + p.name.toUpperCase() + '</b>' +
        '<button class="primary" data-ov="set_policy" data-policy="' + pk + '" style="padding:3px 8px;font-size:9.5px;' + (isCur ? 'background:#059669;color:#fff;' : '') + '">' + (isCur ? 'ACTIVE POLICY' : 'ENACT') + '</button>' +
        '</div>' +
        '<div style="font-size:9.5px;color:#94a3b8;margin-top:2px">' + p.desc + '</div>' +
        '</div>';
    }).join('');

    const debt = (G && G.syndicateDebt) || { balance: 0, wavesLeft: 4 };
    const debtHtml = debt.balance > 0 ?
      '<div style="padding:8px;background:rgba(239,68,68,0.12);border:1px solid #ef4444;border-radius:4px;margin-top:8px">' +
      '<div style="color:#ef4444;font-weight:800;font-size:11px">⚠️ SYNDICATE WAR BOND ACTIVE</div>' +
      '<div style="font-size:10px;color:#cbd5e1;margin:2px 0">Outstanding Debt: <b style="color:#fbbf24">' + debt.balance + ' Gold</b> · Repayment Deadline: <b style="color:#f87171">' + debt.wavesLeft + ' Waves</b></div>' +
      '<div style="font-size:9px;color:#94a3b8">25% deducted from all enemy bounties until settled. Defaulting summons Syndicate Enforcer dropships!</div>' +
      '</div>' :
      '<div style="padding:8px;background:rgba(15,23,42,0.8);border:1px solid #334155;border-radius:4px;margin-top:8px">' +
      '<div style="display:flex;justify-content:space-between;align-items:center">' +
      '<div><b style="color:#fbbf24;font-size:11px">SYNDICATE WAR BOND (+600G LOAN)</b><div style="font-size:9px;color:#94a3b8">Borrow 600 Gold immediately. Repay 850G via 25% bounty deduction over 4 waves.</div></div>' +
      '<button class="primary" data-ov="syndicate_loan" style="padding:4px 10px;font-size:10px;background:#f59e0b;color:#0f172a;font-weight:800">TAKE BOND</button>' +
      '</div>' +
      '</div>';

    h = '<div class="ov-box" style="max-width:540px"><div class="ov-head"><h3>MUNITIONS LOGISTICS & SUPPLY LINES</h3>' +
      '<button class="close-btn" data-ov="close" tabindex="-1">✕</button></div>' +
      '<div style="font-size:11px;color:#cbd5e1;margin-bottom:8px">Manage ammunition stockpiles, tactical fire policies, and wartime credit bonds. When ammo depletes, weapons drop into Emergency Degraded Mode (-75% Fire Rate).</div>' +
      '<div style="display:flex;flex-direction:column;gap:6px;margin-bottom:10px">' +
      '<div class="telemetry-card" style="border-color:#f59e0b50"><div class="telemetry-hdr"><span style="color:#f59e0b">SOLID KINETIC SHELLS (Gatling & Rail)</span><span>' + Math.floor(l.kinetic) + ' / ' + l.maxKinetic + ' (' + kPct + '%)</span></div>' +
      '<div class="telemetry-bar-bg"><div class="telemetry-bar-fill" style="width:' + kPct + '%;background:#f59e0b"></div></div></div>' +
      '<div class="telemetry-card" style="border-color:#38bdf850"><div class="telemetry-hdr"><span style="color:#38bdf8">COMPRESSED PLASMA CELLS (Plasma, Ion Uplink, Apex)</span><span>' + Math.floor(l.plasma) + ' / ' + l.maxPlasma + ' (' + pPct + '%)</span></div>' +
      '<div class="telemetry-bar-bg"><div class="telemetry-bar-fill" style="width:' + pPct + '%;background:#38bdf8"></div></div></div>' +
      '<div class="telemetry-card" style="border-color:#06b6d450"><div class="telemetry-hdr"><span style="color:#06b6d4">LIQUID CRYO COOLANT (Cryo & Zero-Core)</span><span>' + Math.floor(l.cryo) + ' / ' + l.maxCryo + ' (' + cPct + '%)</span></div>' +
      '<div class="telemetry-bar-bg"><div class="telemetry-bar-fill" style="width:' + cPct + '%;background:#06b6d4"></div></div></div>' +
      '</div>' +
      '<div style="font-size:10px;font-weight:800;color:#f8fafc;letter-spacing:0.5px;margin-bottom:4px">TACTICAL MUNITIONS POLICY:</div>' +
      '<div style="display:flex;flex-direction:column;gap:5px">' + polButtons + '</div>' +
      debtHtml +
      '<div class="ov-btns" style="margin-top:10px"><button class="ghost" data-ov="close">Return to Battle</button></div></div>';
  } else if (kind === 'edicts') {
    const avail = (G && G.edictModal && G.edictModal.available) || [];
    const cards = avail.map(id => {
      const e = typeof SOVEREIGN_EDICTS !== 'undefined' ? SOVEREIGN_EDICTS[id] : null;
      if (!e) return '';
      return '<div class="draft-card" data-ov="sign_edict" data-edict="' + id + '" style="border-color:' + e.color + ';cursor:pointer;padding:10px;background:#0d131c;border-radius:4px">' +
        '<div style="font-size:9px;font-weight:800;color:' + e.color + ';letter-spacing:1px">SOVEREIGN EDICT (IRREVERSIBLE)</div>' +
        '<div class="dh" style="color:' + e.color + ';font-size:13px;font-weight:800;margin:4px 0 6px">' + e.name + '</div>' +
        '<div style="font-size:10px;color:#34d399;margin-bottom:3px">★ ' + e.buff + '</div>' +
        '<div style="font-size:10px;color:#f87171;margin-bottom:6px">⚠️ ' + e.penalty + '</div>' +
        '<div style="font-size:9px;color:#94a3b8;font-style:italic">' + e.lore + '</div>' +
        '<button class="primary" data-ov="sign_edict" data-edict="' + id + '" style="width:100%;margin-top:8px;background:' + e.color + ';color:#0f172a;font-weight:800">RATIFY DECREE</button>' +
        '</div>';
    }).join('');

    h = '<div class="ov-box" style="max-width:720px"><div class="ov-head"><h3>SOVEREIGN EDICTS RATIFICATION CHAMBER</h3></div>' +
      '<div style="font-size:11px;color:#cbd5e1;margin-bottom:10px">The High Command demands a binding military doctrine. Ratifying an edict permanently modifies your defense grid for the remainder of the campaign. Choose wisely.</div>' +
      '<div class="draft-grid">' + cards + '</div></div>';
  } else if (kind === 'bourse') {
    const comms = (G && G.bourseCommodities) || { kinetic: 1.0, plasma: 2.5, cryo: 4.0 };
    const holds = (G && G.bourseHoldings) || { kinetic: 0, plasma: 0, cryo: 0 };
    const commKeys = ['kinetic', 'plasma', 'cryo'];
    const commRows = commKeys.map(k => {
      const price = comms[k] || 1.0;
      const hold = holds[k] || 0;
      const col = k === 'kinetic' ? '#f59e0b' : (k === 'plasma' ? '#38bdf8' : '#06b6d4');
      const buyCost = Math.round(price * 10);
      const sellRev = Math.round(price * 10 * 0.90);
      return '<div class="srow" style="padding:6px 4px;border-bottom:1px solid rgba(255,255,255,0.05);align-items:center">' +
        '<div><b style="color:' + col + ';text-transform:uppercase">' + k + '</b><div style="font-size:9px;color:#94a3b8">PRICE: ' + price.toFixed(2) + 'G | HELD: ' + hold + '</div></div>' +
        '<div style="display:flex;gap:4px">' +
        '<button class="primary" data-ov="bourse_trade" data-comm="' + k + '" data-trade="buy" style="padding:3px 7px;font-size:9px">BUY 10 (' + buyCost + 'G)</button>' +
        '<button class="sell" data-ov="bourse_trade" data-comm="' + k + '" data-trade="sell" ' + (hold < 10 ? 'disabled style="opacity:0.4"' : '') + ' style="padding:3px 7px;font-size:9px">SELL 10 (+' + sellRev + 'G)</button>' +
        '</div></div>';
    }).join('');

    const bargains = (typeof QUANTUM_BOURSE_CONFIG !== 'undefined' ? QUANTUM_BOURSE_CONFIG.voidBargains : null) || {};
    const bargainCards = Object.keys(bargains).map(bid => {
      const b = bargains[bid];
      const isSigned = G && G.voidBargainsActive && G.voidBargainsActive.includes(bid);
      return '<div style="margin:4px 0;padding:6px;background:rgba(15,23,42,0.8);border-left:3px solid ' + (isSigned ? '#c084fc' : '#475569') + ';border-radius:3px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<b style="color:' + (isSigned ? '#c084fc' : '#e2e8f0') + ';font-size:11px">' + b.name.toUpperCase() + '</b>' +
        (isSigned ? '<span style="font-size:9px;color:#c084fc;font-weight:800">★ ACTIVE PACT</span>' :
          '<button class="primary" data-ov="void_bargain" data-bargain="' + bid + '" style="font-size:9px;padding:3px 8px;background:#c084fc;color:#0f172a;font-weight:800">SEAL PACT</button>') +
        '</div>' +
        '<div style="font-size:9.5px;color:#cbd5e1;margin-top:2px">' + b.desc + '</div>' +
        '</div>';
    }).join('');

    h = '<div class="ov-box" style="max-width:680px;border-top-color:#c084fc"><div class="ov-head"><h3 style="color:#c084fc">QUANTUM SYNDICATE BOURSE & VOID FUTURES</h3></div>' +
      '<div style="font-size:10.5px;color:#cbd5e1;margin-bottom:8px">Speculate on dynamic munitions commodity price fluctuations or seal forbidden Void Bargains for immense immediate leverage.</div>' +
      '<div style="background:rgba(15,23,42,0.7);border:1px solid var(--line2);border-radius:4px;padding:6px 10px;margin-bottom:10px">' + commRows + '</div>' +
      '<div style="font-size:10px;font-weight:800;color:#c084fc;letter-spacing:1px;margin-bottom:4px">FORBIDDEN VOID BARGAINS:</div>' +
      bargainCards +
      '<div class="ov-btns" style="margin-top:10px"><button class="ghost" data-ov="close">Return to Battle</button></div></div>';
  } else if (kind === 'engrams') {
    const engrams = (G && G.cyberEngramsInventory) || [];
    let cardsHtml = '';
    if (engrams.length === 0) {
      cardsHtml = '<div style="color:#94a3b8;font-size:12px;padding:20px;text-align:center">No Ancient Cyber-Engrams currently in storage.<br><span style="font-size:10px;color:#64748b">Defeat Bosses or Nemesis hostiles to claim Mythic Awakened Engrams.</span></div>';
    } else {
      cardsHtml = '<div style="display:grid;grid-template-columns:repeat(auto-fill, minmax(280px, 1fr));gap:8px;max-height:360px;overflow-y:auto;padding-right:4px">' +
        engrams.map(eg => {
          const pref = eg.prefixDef || {};
          const suff = eg.suffixDef || {};
          return '<div style="background:rgba(15,23,42,0.85);border:1px solid #c084fc;border-radius:5px;padding:8px;position:relative">' +
            '<div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(192,132,252,0.3);padding-bottom:4px">' +
            '<b style="color:#e879f9;font-size:11px">' + eg.name + '</b>' +
            '<span style="font-size:9px;color:#fbbf24;font-weight:800;border:1px solid #fbbf24;padding:1px 4px;border-radius:3px">MYTHIC</span>' +
            '</div>' +
            '<div style="font-size:9.5px;color:#38bdf8;margin-top:4px"><b>PREFIX:</b> ' + (pref.name || '') + ' - ' + (pref.desc || '') + '</div>' +
            '<div style="font-size:9.5px;color:#f43f5e;margin-top:2px"><b>SUFFIX:</b> ' + (suff.name || '') + ' - ' + (suff.desc || '') + '</div>' +
            '<div style="margin-top:8px;display:flex;gap:6px">' +
            (G.sel ? '<button class="primary" data-ov="socket_engram" data-engram-id="' + eg.id + '" style="font-size:9.5px;padding:3px 8px;background:#c084fc;color:#0f172a;font-weight:800">SOCKET IN SELECTED TOWER</button>' : '<span style="font-size:9px;color:#94a3b8">Select a tower on grid to socket</span>') +
            '</div>' +
            '</div>';
        }).join('') +
        '</div>';
    }

    h = '<div class="ov-box" style="max-width:700px;border-top-color:#e879f9">' +
      '<div class="ov-head"><h3 style="color:#e879f9">ANCIENT CYBER-ENGRAM FORGE</h3></div>' +
      '<div style="font-size:10.5px;color:#cbd5e1;margin-bottom:8px">Mythic cybernetic matrices forged from conquered Bosses. Socket these dual-affix engrams into defenses for apocalyptic power amplification.</div>' +
      cardsHtml +
      '<div class="ov-btns" style="margin-top:10px"><button class="ghost" data-ov="close">Return to Battle</button></div></div>';
  } else if (kind === 'directive') {
    const dir = (G && G.entropy && G.entropy.directive) || null;
    let contentHtml = '';
    if (!dir) {
      contentHtml = '<div style="color:#94a3b8;font-size:12px;padding:20px;text-align:center">No active High Command Directive at this time.<br><span style="font-size:10px;color:#64748b">New directives are issued every 4 waves based on your tactical playstyle.</span></div>';
    } else {
      contentHtml = '<div style="background:rgba(15,23,42,0.85);border:1px solid #38bdf8;border-radius:6px;padding:12px">' +
        '<div style="display:flex;justify-content:space-between;align-items:center">' +
        '<b style="color:#38bdf8;font-size:13px">' + dir.title + '</b>' +
        '<span style="font-size:10px;color:#fbbf24;font-weight:800;border:1px solid #fbbf24;padding:2px 6px;border-radius:3px">PROGRESS: ' + (dir.progress || 0) + ' / ' + dir.targetCount + '</span>' +
        '</div>' +
        '<div style="font-size:11px;color:#e2e8f0;margin-top:8px;line-height:1.4">' + dir.desc + '</div>' +
        '<div style="margin-top:12px;padding:8px;background:rgba(56,189,248,0.1);border-radius:4px;display:flex;justify-content:space-between;align-items:center">' +
        '<div style="font-size:10px;color:#38bdf8;font-weight:700">COMPLETION BOUNTY:</div>' +
        '<div style="font-size:11px;font-weight:800;color:#fbbf24">+' + dir.rewardGold + 'G · +' + dir.rewardCores + ' NANITE CORES</div>' +
        '</div>' +
        '</div>';
    }
    h = '<div class="ov-box" style="max-width:620px;border-top-color:#38bdf8">' +
      '<div class="ov-head"><h3 style="color:#38bdf8">HIGH COMMAND TACTICAL DIRECTIVE</h3></div>' +
      '<div style="font-size:10.5px;color:#cbd5e1;margin-bottom:10px">Adaptive battlefield wagers dispatched to disrupt repetitive combat routines and reward versatile tactical mastery.</div>' +
      contentHtml +
      '<div class="ov-btns" style="margin-top:12px"><button class="ghost" data-ov="close">Return to Battle</button></div></div>';
  } else if (kind === 'forensics') {
    const nem = (G && G.nemesis) || { aggressionIndex: 0.5, overkillReliance: 0, spatialVuln: 0, dominantElement: 'phys', predictedTactic: 'Frontal Swarm', counterMeasureHint: 'Prepare versatile defenses.' };
    const aggPct = Math.round((nem.aggressionIndex || 0.5) * 100);
    const okPct = Math.round((nem.overkillReliance || 0) * 100);
    const vulnPct = Math.round((nem.spatialVuln || 0) * 100);
    h = '<div class="ov-box" style="max-width:640px;border-top-color:#a855f7">' +
      '<div class="ov-head"><h3 style="color:#a855f7">SWARM TELEMETRY FORENSICS & NEMESIS PROFILER</h3></div>' +
      '<div style="font-size:10.5px;color:#cbd5e1;margin-bottom:10px">Cognitive adversary neural scans: Markov behavior predictions tracking your tactical habits and deploying counter-strategies.</div>' +
      '<div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:8px;margin-bottom:12px">' +
      '<div style="background:#0f172a;border:1px solid #334155;padding:8px;border-radius:4px;text-align:center">' +
      '<div style="font-size:9.5px;color:#94a3b8">AGRESSION INDEX (α)</div>' +
      '<b style="color:#f97316;font-size:15px">' + aggPct + '% Frontline</b>' +
      '</div>' +
      '<div style="background:#0f172a;border:1px solid #334155;padding:8px;border-radius:4px;text-align:center">' +
      '<div style="font-size:9.5px;color:#94a3b8">OVERKILL RELIANCE (β)</div>' +
      '<b style="color:#c084fc;font-size:15px">' + okPct + '% Superweapons</b>' +
      '</div>' +
      '<div style="background:#0f172a;border:1px solid #334155;padding:8px;border-radius:4px;text-align:center">' +
      '<div style="font-size:9.5px;color:#94a3b8">REAR VULNERABILITY</div>' +
      '<b style="color:#38bdf8;font-size:15px">' + vulnPct + '% Backline</b>' +
      '</div>' +
      '</div>' +
      '<div style="background:rgba(168,85,247,0.1);border:1px solid #a855f7;border-radius:6px;padding:10px;margin-bottom:12px">' +
      '<div style="font-size:11px;font-weight:800;color:#e9d5ff">PREDICTED ADVERSARY COUNTER-TACTIC:</div>' +
      '<div style="font-size:12px;color:#f3e8ff;margin-top:4px;font-weight:700">⚠ ' + nem.predictedTactic + '</div>' +
      '<div style="font-size:10.5px;color:#cbd5e1;margin-top:6px"><b>High Command Intel:</b> ' + nem.counterMeasureHint + '</div>' +
      '</div>' +
      '<div class="ov-btns" style="margin-top:12px">' +
      '<button class="primary" data-ov="scan_forensics" style="background:#7e22ce;border-color:#a855f7">Decode Swarm Frequencies</button>' +
      '<button class="ghost" data-ov="close">Return to Battle</button>' +
      '</div></div>';
  } else if (kind === 'over') {
    const sec = (typeof MAP_SECTORS !== 'undefined' && G && G.sector && MAP_SECTORS[G.sector]) ? MAP_SECTORS[G.sector] : null;
    const secLabel = sec ? ('SECTOR ' + sec.num + ': ' + sec.name) : 'BASTION';
    h = '<div class="ov-box" style="border-top-color:#fb7185"><h2 style="color:#fb7185">BASE OVERRUN</h2><div class="sub">' + secLabel + ' breached at Wave ' + (G ? G.wave : 0) + '. Regroup and adapt defense layout.</div>' +
      '<div class="ov-stats" style="grid-template-columns:repeat(4, 1fr);margin-bottom:12px"><div><label>WAVE</label><b>' + (G ? G.wave : 0) + '</b></div><div><label>SCORE</label><b>' + (G ? G.score : 0) + '</b></div><div><label>CORES</label><b style="color:#38bdf8">' + (SAVE.cores || 0) + '</b></div><div><label>KILLS</label><b>' + (G ? G.kills : 0) + '</b></div></div>' +
      '<div class="ov-btns"><button class="primary big" data-ov="again" tabindex="-1">' + svg('redo') + 'Play again</button><button class="ghost" data-ov="to_menu" tabindex="-1">Sector Dossier</button><button class="ghost" data-ov="open_workshop" tabindex="-1">Workshop HQ</button></div></div>';
  } else if (kind === 'win') {
    const curAsc = (G && G.ascension) || 0;
    const asc = typeof getAscensionData === 'function' ? getAscensionData(curAsc) : { badge: 'NORMAL', color: '#34d399' };
    const sec = (typeof MAP_SECTORS !== 'undefined' && G && G.sector && MAP_SECTORS[G.sector]) ? MAP_SECTORS[G.sector] : null;
    const secName = sec ? ('SECTOR ' + sec.num + ': ' + sec.name.toUpperCase()) : 'BASTION';
    const bountyText = (G && G.sectorVictoryResult && G.sectorVictoryResult.coresEarned > 0) ?
      '<div style="margin:8px 0;padding:6px;background:rgba(56,189,248,0.15);border:1px solid #38bdf8;border-radius:3px;color:#38bdf8;font-size:11px;font-weight:700">★ SECTOR MASTERY BOUNTY: +' + G.sectorVictoryResult.coresEarned + ' NANITE CORES! ★</div>' : '';

    const winTitle = curAsc > 0 ? 'ASCENSION ' + asc.badge + ' CONQUERED!' : secName + ' SECURED!';
    const winSub = curAsc > 0 ?
      'The Pact of Punishment was shattered! Next Ascension Protocol unlocked.' :
      'All 20 waves destroyed. Sector operational grid stabilized.';
    h = '<div class="ov-box" style="border-top-color:' + (curAsc > 0 ? asc.color : '#34d399') + '"><h2 style="color:' + (curAsc > 0 ? asc.color : '#34d399') + '">' + winTitle + '</h2><div class="sub">' + winSub + '</div>' +
      bountyText +
      '<div class="ov-stats" style="grid-template-columns:repeat(4, 1fr);margin-bottom:12px"><div><label>SCORE</label><b>' + (G ? G.score : 0) + '</b></div><div><label>BEST</label><b>' + SAVE.bestScore + '</b></div><div><label>CORES</label><b style="color:#38bdf8">' + (SAVE.cores || 0) + '</b></div><div><label>KILLS</label><b>' + (G ? G.kills : 0) + '</b></div></div>' +
      '<div class="ov-btns"><button class="primary big" data-ov="endless" tabindex="-1">' + svg('inf') + 'Endless mode</button><button class="ghost" data-ov="to_menu" tabindex="-1">Sector Dossier</button><button class="ghost" data-ov="open_workshop" tabindex="-1">Workshop HQ</button><button class="ghost" data-ov="again" tabindex="-1">New Game</button></div></div>';
  }
  ov.innerHTML = h; ov.classList.add('show');
  if (kind === 'menu' && curSecObj) {
    const mini = $('secMiniCanvas');
    if (mini) renderSectorMiniPreview(mini, curSecObj);
  }
}

/* ============================================================
   PRE-GAME LANDING PAGE (OPSI 2: SCROLLABLE SHOWCASE WEBPAGE)
   ============================================================ */
let lpActiveAct = 'all';
let lpDemoMode = 'optics';
let lpAnim = 0;
let lpVisible = true;

function isLandingVisible() {
  const lp = $('landingPage');
  if (!lp) return false;
  if (lp.classList && typeof lp.classList.contains === 'function') {
    return !lp.classList.contains('hidden');
  }
  return lpVisible;
}

function showLandingPage(actFilter) {
  const lp = $('landingPage');
  if (!lp) return;
  lpVisible = true;
  if (lp.classList && typeof lp.classList.remove === 'function') lp.classList.remove('hidden');
  renderLandingPage(actFilter || lpActiveAct);
}

function hideLandingPage() {
  const lp = $('landingPage');
  lpVisible = false;
  if (lp && lp.classList && typeof lp.classList.add === 'function') lp.classList.add('hidden');
}

function renderLandingPage(actFilter) {
  if (actFilter === 'all' || actFilter === 'frontier' || actFilter === 'crucible' || actFilter === 'omega') {
    lpActiveAct = actFilter;
  }
  if (actFilter === 'demo_optics' || actFilter === 'demo_comet' || actFilter === 'demo_circuit' || actFilter === 'demo_symbiosis' || actFilter === 'demo_alchemical' || actFilter === 'demo_conjunction' || actFilter === 'demo_sovereign' || actFilter === 'demo_aether' || actFilter === 'demo_warden') {
    lpDemoMode = actFilter.replace('demo_', '');
  }
  const shell = $('lpShell');
  if (!shell) return;

  const hasSave = typeof SAVE !== 'undefined' && SAVE;
  const sectorsList = (typeof MAP_SECTORS !== 'undefined') ? Object.values(MAP_SECTORS) : [];
  const sectorsTotal = sectorsList.length || 17;
  const sectorsSecured = (hasSave && SAVE.sectorMastery)
    ? Object.values(SAVE.sectorMastery).filter(m => m && m.cleared).length
    : 0;
  const bestWave = hasSave ? (SAVE.bestWave || 0) : 0;
  const bestScore = hasSave ? (SAVE.bestScore || 0) : 0;
  const cores = hasSave ? (SAVE.cores || 0) : 0;
  const maxAsc = hasSave ? (SAVE.maxAscension || 0) : 0;
  const discoveries = (hasSave && SAVE.emergentDiscoveries) ? Object.keys(SAVE.emergentDiscoveries).length : 0;
  const skipIntro = !!(hasSave && SAVE.skipLanding);
  const curSecId = (hasSave && SAVE.currentSector) ? SAVE.currentSector : 'foundry';
  const curSec = (typeof MAP_SECTORS !== 'undefined' && (MAP_SECTORS[curSecId] || MAP_SECTORS.foundry)) || { id: 'foundry', num: '01', shortName: 'FOUNDRY', name: 'The Iron Foundry', color: '#f97316' };
  const isMuted = typeof Sfx !== 'undefined' && !!Sfx.muted;

  const demoCaptions = {
    optics: { title: 'OPTICAL RICOCHET x3 + CROSSFIRE PIN', sub: 'Railgun membias lewat target beku & memantul di Photon Prism menghantam titik lemah belakang.' },
    comet: { title: 'CRYO-PLASMA COMET CATALYSIS', sub: 'Bola Plasma melintasi kabut Cryo menjadi komet super-cepat dengan ledakan armor shred luas.' },
    circuit: { title: 'SURFACE CIRCUIT + HARMONIC CHORD', sub: 'Listrik Tesla merambat di genangan Acid/Wet lantai sekaligus menyelaraskan chord 2 menara.' },
    symbiosis: { title: 'POLARITY TETHER + CASCADE x5 OMEGA', sub: 'Target Plasma (+Pole) & Cryo (-Pole) saling menarik dan bertabrakan di jalur Flux Slipstream!' },
    alchemical: { title: 'CRYO AIRBURST + 4-STATUS MELTDOWN', sub: 'Cryo memecah Plasma di udara jadi 3 pecahan & 4 debuff memicu Domino Status Meltdown!' },
    conjunction: { title: 'HAZARD CONJUNCTION + WHIP-SNAP 38.0', sub: 'Tumpukan Radiation + Water meletus jadi Steam Boil sementara rotasi cepat >=50 deg melepas 1.35x Whip-Snap & memicu Mine!' },
    sovereign: { title: 'SEEBECK BRIDGE + OPTICAL CAVITY 39.0', sub: 'Menara panas & dingin menyalurkan arus Seebeck, 2 Prism menyalakan Standing Laser Cavity, dan Ion Strike ditangkap Overcharge!' },
    aether: { title: 'SPORE IGNITION + LATTICE PLUCK 40.0', sub: 'Tembakan Plasma membakar kabut Spora & memicu Suar Feromon sementara tembakan lintas segitiga Lattice memetik senar harmoni + memandu Orbital Rod!' },
    warden: { title: 'ZERO-G PARRY + PORTAL SLING 41.0', sub: 'Medan Zero-G menahan peluru musuh & memperluas awan Bio-Gas, Portal ptA->ptB melompatkan tembakan 1.45x, dan Parry memicu Temporal Echo!' }
  };
  const dCap = demoCaptions[lpDemoMode] || demoCaptions.optics;

  const navHtml =
    '<nav class="lp-nav">' +
      '<div class="lp-nav-brand">' +
        '<div class="lp-nav-logo">' + (typeof LOGO !== 'undefined' ? LOGO : '') + '</div>' +
        '<div><span class="lp-nav-name">BASTION</span><span class="lp-td-tag">TD v27.0</span></div>' +
      '</div>' +
      '<div class="lp-nav-links">' +
        '<button class="lp-nav-link" data-lp-scroll="hero" tabindex="-1">Overview</button>' +
        '<button class="lp-nav-link" data-lp-scroll="physics" tabindex="-1">Physics Engine</button>' +
        '<button class="lp-nav-link" data-lp-scroll="arsenal" tabindex="-1">Arsenal &amp; Mech</button>' +
        '<button class="lp-nav-link" data-lp-scroll="sectors" tabindex="-1">' + sectorsTotal + ' Sectors</button>' +
        '<button class="lp-nav-link" data-lp-scroll="combos" tabindex="-1">Combo Lab</button>' +
      '</div>' +
      '<div class="lp-nav-actions">' +
        '<button class="lp-btn lp-btn-sm lp-btn-mute' + (isMuted ? ' is-muted' : '') + '" data-lp="toggle_mute" tabindex="-1">' + (isMuted ? '&#128263; OFF' : '&#128266; ON') + '</button>' +
        '<button class="lp-btn lp-btn-sm lp-btn-quick" data-lp="quick_deploy" tabindex="-1" style="--sec-color:' + curSec.color + '">&#9889; ' + curSec.shortName + '</button>' +
        '<button class="lp-btn lp-btn-sm lp-btn-primary" data-lp="enter_deck" tabindex="-1">&#9654; PLAY NOW</button>' +
      '</div>' +
      '<div class="lp-scroll-progress" data-lp-progress></div>' +
    '</nav>';

  const floatDockHtml =
    '<div class="lp-float-dock">' +
      '<button class="lp-btn lp-float-top" data-lp-scroll="top" tabindex="-1">&#9650; TOP</button>' +
      '<button class="lp-btn lp-btn-primary lp-float-play" data-lp="enter_deck" tabindex="-1">&#9654; PLAY NOW</button>' +
    '</div>';

  const heroSecHtml =
    '<section class="lp-section lp-hero-sec" data-lp-sec="hero">' +
      '<div class="lp-hero-grid">' +
        '<div class="lp-hero-left">' +
          '<div class="lp-hero-badge"><span class="lp-status-dot"></span> ENGINE ONLINE // v27.0 HARMONIC &middot; ' + sectorsTotal + ' SECTORS</div>' +
          '<h1 class="lp-hero-headline">HOLD THE GRID.<br><span>FORGE CHAIN REACTIONS.</span></h1>' +
          '<p class="lp-hero-lead">Aturan dasar yang rapi berpadu menjadi simulasi reaksi berantai yang tak terduga: sinar Railgun memantul 3x lewat Prisma, Plasma menembus es menjadi Komet, bangkai musuh menjadi senjata, dan AI berevolusi membalas strategimu.</p>' +
          '<div class="lp-hero-cta-row">' +
            '<button class="lp-btn lp-btn-lg lp-btn-primary" data-lp="enter_deck" tabindex="-1">&#9654; ENTER COMMAND DECK</button>' +
            '<button class="lp-btn lp-btn-lg lp-btn-quick" data-lp="quick_deploy" tabindex="-1" style="--sec-color:' + curSec.color + '">&#9889; QUICK DEPLOY: ' + curSec.num + ' ' + curSec.shortName + '</button>' +
            '<button class="lp-btn lp-btn-lg" data-lp="open_workshop" tabindex="-1">&#127963; WORKSHOP HQ</button>' +
          '</div>' +
        '</div>' +
        '<div class="lp-diorama-box">' +
          '<div class="lp-diorama-head">' +
            '<span class="lp-diorama-tag"><span class="lp-status-dot"></span> LIVE COMBAT SANDBOX</span>' +
            '<div class="lp-demo-tabs">' +
              '<button class="lp-demo-tab' + (lpDemoMode === 'optics' ? ' active' : '') + '" data-lp-demo="optics" tabindex="-1">&#9670; Prism 3x</button>' +
              '<button class="lp-demo-tab' + (lpDemoMode === 'comet' ? ' active' : '') + '" data-lp-demo="comet" tabindex="-1">&#10052; Cryo-Comet</button>' +
              '<button class="lp-demo-tab' + (lpDemoMode === 'circuit' ? ' active' : '') + '" data-lp-demo="circuit" tabindex="-1">&#9889; Circuit</button>' +
              '<button class="lp-demo-tab' + (lpDemoMode === 'symbiosis' ? ' active' : '') + '" data-lp-demo="symbiosis" tabindex="-1">&#9879; Polarity 29.0</button>' +
              '<button class="lp-demo-tab' + (lpDemoMode === 'alchemical' ? ' active' : '') + '" data-lp-demo="alchemical" tabindex="-1">&#128293; Airburst 30.0</button>' +
              '<button class="lp-demo-tab' + (lpDemoMode === 'conjunction' ? ' active' : '') + '" data-lp-demo="conjunction" tabindex="-1">&#9889; Conjunction 38.0</button>' +
              '<button class="lp-demo-tab' + (lpDemoMode === 'sovereign' ? ' active' : '') + '" data-lp-demo="sovereign" tabindex="-1">&#128293; Sovereign 39.0</button>' +
              '<button class="lp-demo-tab' + (lpDemoMode === 'aether' ? ' active' : '') + '" data-lp-demo="aether" tabindex="-1">&#9889; Aether 40.0</button>' +
              '<button class="lp-demo-tab' + (lpDemoMode === 'warden' ? ' active' : '') + '" data-lp-demo="warden" tabindex="-1">&#127744; Warden 41.0</button>' +
            '</div>' +
          '</div>' +
          '<canvas class="lp-diorama-canvas" width="520" height="300" data-lp-diorama></canvas>' +
          '<div class="lp-diorama-cap"><b>' + dCap.title + '</b><span>' + dCap.sub + '</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="lp-telemetry">' +
        (bestWave === 0
          ? '<div class="lp-fresh-banner"><span>&#9673; FRESH DEPLOYMENT // SECTOR ' + curSec.num + ' ' + curSec.shortName + ' READY FOR INITIAL COMMAND</span><span>AUTO-SAVE ACTIVE</span></div>'
          : '') +
        '<div class="lp-tele-card"><span class="lp-tele-k">SECTORS SECURED</span><span class="lp-tele-v accent-cyan">' + sectorsSecured + ' / ' + sectorsTotal + '</span></div>' +
        '<div class="lp-tele-card"><span class="lp-tele-k">BEST WAVE</span><span class="lp-tele-v">' + bestWave + '</span></div>' +
        '<div class="lp-tele-card"><span class="lp-tele-k">HIGH SCORE</span><span class="lp-tele-v accent-amber">' + bestScore.toLocaleString() + '</span></div>' +
        '<div class="lp-tele-card"><span class="lp-tele-k">NANITE CORES</span><span class="lp-tele-v accent-green">' + cores + '</span></div>' +
        '<div class="lp-tele-card"><span class="lp-tele-k">ASCENSION TIER</span><span class="lp-tele-v accent-purple">Tier ' + maxAsc + '</span></div>' +
        '<div class="lp-tele-card"><span class="lp-tele-k">EMERGENT CHAINS</span><span class="lp-tele-v accent-cyan">' + discoveries + '</span></div>' +
      '</div>' +
      '<button class="lp-scroll-cue" data-lp-scroll="physics" tabindex="-1">&#8595; SCROLL TO EXPLORE PHYSICS ENGINE, ARSENAL &amp; ALL ' + sectorsTotal + ' SECTORS</button>' +
    '</section>';

  const physicsSecHtml =
    '<section class="lp-section" data-lp-sec="physics">' +
      '<div class="lp-sec-header"><div>' +
        '<div class="lp-sec-kicker">01 // EMERGENT PHYSICS &amp; ADAPTIVE AI</div>' +
        '<h2 class="lp-sec-title">Aturan Rapi, Efek Berantai Tak Terduga</h2>' +
        '<div class="lp-sec-sub">Setiap tembakan, permukaan lintasan, sudut posisi, dan bangkai musuh saling terhubung dalam satu simulasi tempur hidup.</div>' +
      '</div></div>' +
      '<div class="lp-pillars-grid">' +
        '<div class="lp-pillar-card" style="--p-accent:#38bdf8">' +
          '<div class="lp-pillar-title">&#9889; Hukum Fisika Emergen (25.0)</div>' +
          '<div class="lp-pillar-desc">Proyektil berinteraksi langsung dengan elemen lantai dan status target. Tembakan plasma lewat kabut beku berubah menjadi proyektil Cryo-Plasma berkecepatan tinggi, sementara listrik Tesla merambat panjang di genangan oli, asam, maupun es.</div>' +
          '<div class="lp-formula-row"><span class="lp-formula-chip">Cryo + Plasma &rarr; Comet</span><span class="lp-formula-chip">Tesla + Surface &rarr; Circuit</span><span class="lp-formula-chip">Freeze + Rail &rarr; Refract</span></div>' +
        '</div>' +
        '<div class="lp-pillar-card" style="--p-accent:#f59e0b">' +
          '<div class="lp-pillar-title">&#127919; Geometri &amp; Alkimia Materi (26.0)</div>' +
          '<div class="lp-pillar-desc">Posisi menara di peta menentukan kemenangan. Menyerang dari sudut berlawanan (&ge;120&deg;) memicu Crossfire Pin, overkill besar menyalurkan reset cooldown ke menara terdekat, dan bangkai musuh dapat didaur ulang menjadi shrapnel tulang atau baterai Mech.</div>' +
          '<div class="lp-formula-row"><span class="lp-formula-chip">&ge;120&deg; Angle &rarr; Crossfire Pin</span><span class="lp-formula-chip">Overkill &rarr; Relay Reset</span><span class="lp-formula-chip">Corpse &rarr; Ice-Tomb / Shrapnel</span></div>' +
        '</div>' +
        '<div class="lp-pillar-card" style="--p-accent:#a855f7">' +
          '<div class="lp-pillar-title">&#9670; Prisma Pantul &amp; Harmoni Irama (27.0)</div>' +
          '<div class="lp-pillar-desc">Putar Photon Prism 90&deg; untuk membengkokkan sinar Railgun atau bola Plasma hingga 3 pantulan menuju titik lemah belakang musuh. Dua menara berbeda kelas yang menembak berdekatan (&le;0.18s) juga memicu Harmonic Chord penghancur perisai.</div>' +
          '<div class="lp-formula-row"><span class="lp-formula-chip">Prism [R] &rarr; 3x Bounce</span><span class="lp-formula-chip">&le;0.18s &rarr; Harmonic Chord</span><span class="lp-formula-chip">Shockwave &rarr; Magnet Slag</span></div>' +
        '</div>' +
        '<div class="lp-pillar-card" style="--p-accent:#10b981">' +
          '<div class="lp-pillar-title">&#128506; 17 Bioma Ekstrem &amp; Monster Eksklusif</div>' +
          '<div class="lp-pillar-desc">Menjelajahi 3 Teater (Frontier, Crucible, Omega)—mulai dari parit lava, ruang hampa orbital, cermin surya, hingga Nexus 4 arah. Setiap peta memiliki hazard klik aktif, iklim unik, dan 1 Monster Signature eksklusif.</div>' +
          '<div class="lp-formula-row"><span class="lp-formula-chip">17 Maps &middot; 3 Acts</span><span class="lp-formula-chip">10 Active Hazards</span><span class="lp-formula-chip">17 Signature Foes</span></div>' +
        '</div>' +
      '</div>' +
      '<div class="lp-factions-row">' +
        '<div class="lp-faction-card"><div class="lp-faction-name">AI COUNTER: Mirror Architect</div><div class="lp-faction-desc">Galvanic Siphon, Mirror-Husk &amp; Anchor-Behemoth membalas penumpukan status atau dominasi AoE mentah.</div></div>' +
        '<div class="lp-faction-card"><div class="lp-faction-name">AI COUNTER: Symbiotic Ecology</div><div class="lp-faction-desc">Necro-Scavenger, Phase-Splitter &amp; Martyr Buffer memakan bangkai &amp; menyerap overkill berlebih.</div></div>' +
        '<div class="lp-faction-card"><div class="lp-faction-name">AI COUNTER: Dissonance Choir</div><div class="lp-faction-desc">Null-Prism Walker, Resonance Jammer &amp; Slag-Magnet memaksa rotasi taktik &amp; sudut pantul.</div></div>' +
      '</div>' +
    '</section>';

  const keys = (typeof TKEYS !== 'undefined' && Array.isArray(TKEYS)) ? TKEYS : ['gatling', 'plasma', 'cryo', 'tesla', 'rail', 'relay'];
  let turretCards = '';
  for (const k of keys) {
    const d = (typeof TD !== 'undefined' && TD[k]) ? TD[k] : null;
    if (!d) continue;
    const bA = d.branches && d.branches.A ? d.branches.A.name : '';
    const bB = d.branches && d.branches.B ? d.branches.B.name : '';
    const t0 = d.tiers && d.tiers[0] ? d.tiers[0] : {};
    const dmgPct = Math.min(100, Math.round(((t0.dmg || t0.powerSupply || 10) / 110) * 100));
    const spdPct = Math.min(100, Math.round(((t0.rate || (t0.powerSupply ? 2 : 0)) / 5) * 100));
    const rngPct = Math.min(100, Math.round(((t0.range || 2) / 5.5) * 100));
    const bACol = d.branches && d.branches.A && d.branches.A.color ? d.branches.A.color : '#38bdf8';
    const bBCol = d.branches && d.branches.B && d.branches.B.color ? d.branches.B.color : '#f59e0b';
    turretCards +=
      '<div class="lp-turret-card">' +
        '<div class="lp-turret-top">' +
          '<canvas width="48" height="48" data-lp-tower="' + k + '"></canvas>' +
          '<div>' +
            '<div class="lp-turret-name">' + d.name + ' <span class="lp-unit-cost">' + d.cost + 'g [' + d.key + ']</span></div>' +
            '<div class="lp-turret-role">' + d.role + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lp-stat-bars">' +
          '<div class="lp-stat-item"><div class="lp-stat-lbl"><span>' + (t0.powerSupply ? 'MW' : 'DMG') + '</span><span>' + (t0.powerSupply ? ('+' + t0.powerSupply) : (t0.dmg || 0)) + '</span></div><div class="lp-stat-track"><div class="lp-stat-fill" style="width:' + dmgPct + '%;--sb-col:' + d.color + '"></div></div></div>' +
          '<div class="lp-stat-item"><div class="lp-stat-lbl"><span>SPD</span><span>' + (t0.rate ? (t0.rate + '/s') : 'GRID') + '</span></div><div class="lp-stat-track"><div class="lp-stat-fill" style="width:' + spdPct + '%;--sb-col:#38bdf8"></div></div></div>' +
          '<div class="lp-stat-item"><div class="lp-stat-lbl"><span>RNG</span><span>' + (t0.range || 0) + '</span></div><div class="lp-stat-track"><div class="lp-stat-fill" style="width:' + rngPct + '%;--sb-col:#10b981"></div></div></div>' +
        '</div>' +
        '<div class="lp-turret-tip">' + (d.tip || '') + '</div>' +
        '<div class="lp-branches-row">' +
          (bA ? '<span class="lp-branch-pill" style="border-color:' + bACol + ';color:' + bACol + '">Tier III-A: ' + bA + '</span>' : '') +
          (bB ? '<span class="lp-branch-pill" style="border-color:' + bBCol + ';color:' + bBCol + '">Tier III-B: ' + bB + '</span>' : '') +
        '</div>' +
      '</div>';
  }
  const prismCost = (typeof PHOTON_PRISM_CONFIG !== 'undefined') ? PHOTON_PRISM_CONFIG.cost : 60;
  const mechHp = (typeof TITAN_MECH_CONFIG !== 'undefined') ? TITAN_MECH_CONFIG.maxHp : 1200;
  const mechRate = (typeof TITAN_MECH_CONFIG !== 'undefined') ? TITAN_MECH_CONFIG.vulcanRate : 8.5;
  const mechDmg = (typeof TITAN_MECH_CONFIG !== 'undefined') ? TITAN_MECH_CONFIG.bladeDmg : 360;

  const arsenalSecHtml =
    '<section class="lp-section" data-lp-sec="arsenal">' +
      '<div class="lp-sec-header"><div>' +
        '<div class="lp-sec-kicker">02 // DEFENSE ARSENAL &amp; SPECIAL HARDWARE</div>' +
        '<h2 class="lp-sec-title">6 Menara Inti, 12 Evolusi Cabang &amp; Titan Mech</h2>' +
        '<div class="lp-sec-sub">Semua sprite di bawah ini dirender langsung dari mesin kanvas Bastion TD.</div>' +
      '</div></div>' +
      '<div class="lp-arsenal-cards">' + turretCards + '</div>' +
      '<div class="lp-hardware-row">' +
        '<div class="lp-hardware-card">' +
          '<canvas width="48" height="48" data-lp-tower="photon_prism"></canvas>' +
          '<div>' +
            '<div class="lp-turret-name">Photon Prism <span class="lp-unit-cost">' + prismCost + 'g [Rotate R]</span></div>' +
            '<div class="lp-turret-tip">Prisma taktis yang dapat diputar 90&deg; kapan saja untuk membelokkan laser Railgun atau bola Plasma hingga 3 kali pantulan, memicu Crossfire sudut tajam otomatis.</div>' +
          '</div>' +
        '</div>' +
        '<div class="lp-hardware-card">' +
          '<div class="lp-unit-badge">TAB</div>' +
          '<div>' +
            '<div class="lp-turret-name">Titan Mech Pilot Mode <span class="lp-unit-cost">' + mechHp + ' HP &middot; ' + mechDmg + ' Blade DMG</span></div>' +
            '<div class="lp-turret-tip">Ambil kendali langsung Mech tempur di lapangan (`[TAB]`): menembak Vulcan ' + mechRate + '/dtk, menebas dengan Thermal Blade, memblokir kebocoran &amp; menyerap energi bangkai musuh.</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</section>';

  const filteredSectors = lpActiveAct === 'all'
    ? sectorsList
    : sectorsList.filter(s => s && s.act === lpActiveAct);
  let atlasCards = '';
  for (const sec of filteredSectors) {
    const unlocked = (typeof isSectorUnlocked === 'function') ? isSectorUnlocked(sec.id) : (sec.id === 'foundry');
    const uMon = (typeof ED !== 'undefined' && sec.uniqueMonster && ED[sec.uniqueMonster]) ? ED[sec.uniqueMonster] : null;
    const monIconUrl = (typeof enemyIcon === 'function' && sec.uniqueMonster) ? enemyIcon(sec.uniqueMonster) : '';
    atlasCards +=
      '<button class="lp-atlas-card' + (unlocked ? '' : ' locked') + '" data-lp="deploy_sector" data-sec="' + sec.id + '" style="--sc:' + sec.color + '" tabindex="-1">' +
        '<div class="lp-atlas-top">' +
          '<canvas class="lp-sec-mini" width="96" height="60" data-lp-sector="' + sec.id + '"></canvas>' +
          '<div class="lp-sec-info">' +
            '<div class="lp-sec-head"><span>' + sec.num + ' ' + sec.shortName + '</span><span class="lp-sec-act">' + sec.act.toUpperCase() + (sec.dualFront ? ' · DUAL' : '') + '</span></div>' +
            '<div class="lp-sec-biome">' + (sec.biome || sec.name) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lp-sec-mon">' +
          (monIconUrl ? '<img src="' + monIconUrl + '" alt="">' : '') +
          '<div>' +
            '<div class="lp-sec-mon-name">' + (uMon ? uMon.name : 'Sector Signature Foe') + '</div>' +
            '<div class="lp-sec-mon-trait">' + (uMon && uMon.traitDesc ? uMon.traitDesc : (sec.hazardDesc || '')) + '</div>' +
          '</div>' +
        '</div>' +
        '<div class="lp-sec-cta">' + (unlocked ? '&#9654; CLICK TO DEPLOY SECTOR ' + sec.num : '&#128274; COMPLETE CAMPAIGN TO UNLOCK') + '</div>' +
      '</button>';
  }

  const sectorsSecHtml =
    '<section class="lp-section" data-lp-sec="sectors">' +
      '<div class="lp-sec-header">' +
        '<div>' +
          '<div class="lp-sec-kicker">03 // HOSTILE CAMPAIGN ATLAS (' + sectorsTotal + ' SECTORS)</div>' +
          '<h2 class="lp-sec-title">Jelajahi Semua ' + sectorsTotal + ' Sektor &amp; Monster Uniknya</h2>' +
          '<div class="lp-sec-sub">Filter berdasarkan Act kampanye, tinjau minimap jalur &amp; kemampuan monster khas tiap peta, lalu klik untuk langsung terjun.</div>' +
        '</div>' +
        '<div class="lp-act-filters">' +
          '<button class="lp-act-btn' + (lpActiveAct === 'all' ? ' active' : '') + '" data-lp-act="all" tabindex="-1">ALL ' + sectorsTotal + '</button>' +
          '<button class="lp-act-btn' + (lpActiveAct === 'frontier' ? ' active' : '') + '" data-lp-act="frontier" tabindex="-1">ACT I: FRONTIER</button>' +
          '<button class="lp-act-btn' + (lpActiveAct === 'crucible' ? ' active' : '') + '" data-lp-act="crucible" tabindex="-1">ACT II: CRUCIBLE</button>' +
          '<button class="lp-act-btn' + (lpActiveAct === 'omega' ? ' active' : '') + '" data-lp-act="omega" tabindex="-1">ACT III: OMEGA</button>' +
        '</div>' +
      '</div>' +
      '<div class="lp-atlas-grid">' + atlasCards + '</div>' +
    '</section>';

  const combosSecHtml =
    '<section class="lp-section" data-lp-sec="combos">' +
      '<div class="lp-sec-header"><div>' +
        '<div class="lp-sec-kicker">04 // COMBO LAB &amp; HOTKEY MATRIX</div>' +
        '<h2 class="lp-sec-title">Resep Kombo Cepat &amp; Kendali Taktis</h2>' +
        '<div class="lp-sec-sub">Uji kombinasi dasar berikut di wave awal untuk merasakan sinergi berantai Bastion TD.</div>' +
      '</div></div>' +
      '<div class="lp-combos-grid">' +
        '<div class="lp-combo-card"><div class="lp-combo-title">&#10052; Freeze + Railgun = Laser Pembias (Refract Beam)</div><div class="lp-combo-desc">Bekukan musuh dengan Cryo, lalu hantam dengan Railgun untuk membiaskan sinar tambahan ke musuh terdekat sambil memicu ledakan Shatter.</div><button class="lp-watch-btn" data-lp-watch="optics" tabindex="-1">&#9654; Tonton di Live Sandbox</button></div>' +
        '<div class="lp-combo-card"><div class="lp-combo-title">&#9670; Photon Prism + Rail/Plasma = 3x Optical Ricochet</div><div class="lp-combo-desc">Taruh Photon Prism di jalur belokan dan putar dengan [R] agar laser memantul balik menghantam sisi belakang musuh (Crossfire Pin).</div><button class="lp-watch-btn" data-lp-watch="optics" tabindex="-1">&#9654; Tonton Pantulan 3x</button></div>' +
        '<div class="lp-combo-card"><div class="lp-combo-title">&#128293; Cryo + Plasma = Cryo-Plasma Comet</div><div class="lp-combo-desc">Tembakkan bola Plasma menembus kabut beku Cryo untuk mengubah proyektil menjadi komet berkecepatan tinggi penghancur armor.</div><button class="lp-watch-btn" data-lp-watch="comet" tabindex="-1">&#9654; Tonton Cryo-Comet</button></div>' +
        '<div class="lp-combo-card"><div class="lp-combo-title">&#9762; Tesla + Surface Circuit = Lantai Listrik &amp; Harmonic Chord</div><div class="lp-combo-desc">Sambungkan petir Tesla ke target di atas genangan acid, oli, atau es, lalu padukan tembakan 2 kelas menara (&le;0.18s) untuk Harmonic Chord.</div><button class="lp-watch-btn" data-lp-watch="circuit" tabindex="-1">&#9654; Tonton Surface Circuit</button></div>' +
        '<div class="lp-combo-card"><div class="lp-combo-title">&#128165; Hazard Conjunction + Whip-Snap (38.0)</div><div class="lp-combo-desc">Tumpuk genangan Radiation &amp; Water menjadi Steam Boil atau ledakkan Mine dari jauh lewat sinar Rail saat menara berputar &ge;50&deg; (Whip-Snap 1.35x).</div><button class="lp-watch-btn" data-lp-watch="conjunction" tabindex="-1">&#9654; Tonton Conjunction 38.0</button></div>' +
        '<div class="lp-combo-card"><div class="lp-combo-title">&#128293; Seebeck Bridge + Optical Cavity (39.0)</div><div class="lp-combo-desc">Pasangkan menara panas &amp; dingin untuk jembatan listrik Seebeck, sejajarkan 2 Photon Prism untuk laser berdiri 2.0s, dan tangkap Ion Strike menjadi Overcharge!</div><button class="lp-watch-btn" data-lp-watch="sovereign" tabindex="-1">&#9654; Tonton Sovereign 39.0</button></div>' +
        '<div class="lp-combo-card"><div class="lp-combo-title">&#9889; Spore Ignition + Lattice Pluck (40.0)</div><div class="lp-combo-desc">Bakar kabut Spore Fog &amp; jejak feromon dengan tembakan Plasma, petik senar segitiga Lattice lintas tembakan atau lewat Phase-Swap, lalu pandu Orbital Strike x1.35!</div><button class="lp-watch-btn" data-lp-watch="aether" tabindex="-1">&#9654; Tonton Aether 40.0</button></div>' +
        '<div class="lp-combo-card"><div class="lp-combo-title">&#127744; Zero-G Parry + Portal Sling (41.0)</div><div class="lp-combo-desc">Tahan artileri musuh &amp; perluas awan Bio-Gas di medan Zero-G, pantulkan untuk Temporal Echo Replay, dan tembak lewat lipatan portal ptA&rarr;ptB (1.45x)!</div><button class="lp-watch-btn" data-lp-watch="warden" tabindex="-1">&#9654; Tonton Warden 41.0</button></div>' +
      '</div>' +
      '<div class="lp-keybinds"><span><b>[1-6]</b> Build Tower</span><span><b>[SPACE]</b> Launch / Speed Wave</span><span><b>[TAB]</b> Pilot Titan Mech</span><span><b>[B]</b> Barricade</span><span><b>[R]</b> Rotate Prism</span><span><b>[E/Q]</b> Commander Skills</span><span><b>[CLICK]</b> Trigger Map Hazard</span></div>' +
    '</section>';

  const bottomCtaHtml =
    '<section class="lp-cta-banner">' +
      '<div>' +
        '<div class="lp-cta-title">SIAP MEMPERTAHANKAN BASTION?</div>' +
        '<div class="lp-cta-sub">Pilih salah satu dari ' + sectorsTotal + ' sektor tempur, atur Doctrine &amp; Ascension, atau langsung Quick Deploy ke ' + curSec.name + '.</div>' +
      '</div>' +
      '<div class="lp-hero-cta-row">' +
        '<button class="lp-btn lp-btn-lg lp-btn-primary" data-lp="enter_deck" tabindex="-1">&#9654; ENTER COMMAND DECK</button>' +
        '<button class="lp-btn lp-btn-lg lp-btn-quick" data-lp="quick_deploy" tabindex="-1" style="--sec-color:' + curSec.color + '">&#9889; QUICK DEPLOY: ' + curSec.num + ' ' + curSec.shortName + '</button>' +
      '</div>' +
    '</section>';

  const footerHtml =
    '<footer class="lp-footer">' +
      '<span>BASTION TD // ' + sectorsTotal + ' SECTORS &middot; 27.0 HARMONIC &amp; TOPOLOGICAL ENGINE &middot; OFFLINE READY &amp; AUTO-SAVE</span>' +
      '<button class="lp-skip-btn' + (skipIntro ? ' active' : '') + '" data-lp="toggle_skip" tabindex="-1">' + (skipIntro ? '&#9745;' : '&#9744;') + ' Skip Intro Next Time</button>' +
    '</footer>';

  shell.innerHTML = navHtml + heroSecHtml + physicsSecHtml + arsenalSecHtml + sectorsSecHtml + combosSecHtml + bottomCtaHtml + footerHtml + floatDockHtml;

  if (typeof shell.querySelectorAll === 'function') {
    const tCanvases = shell.querySelectorAll('[data-lp-tower]');
    for (const cv of tCanvases) {
      try {
        const tType = cv.dataset ? cv.dataset.lpTower : '';
        const ctx = cv.getContext && cv.getContext('2d');
        if (!ctx) continue;
        if (tType === 'photon_prism') {
          if (typeof drawPrismDockIcon === 'function') drawPrismDockIcon(ctx);
        } else if (typeof drawTowerSprite === 'function') {
          ctx.clearRect(0, 0, cv.width || 48, cv.height || 48);
          drawTowerSprite(ctx, tType, 0, { x: 24, y: 24, angle: -0.45 }, 0);
        }
      } catch (_) { }
    }
    const sCanvases = shell.querySelectorAll('[data-lp-sector]');
    for (const cv of sCanvases) {
      try {
        const sId = cv.dataset ? cv.dataset.lpSector : '';
        if (typeof renderSectorMiniPreview === 'function' && typeof MAP_SECTORS !== 'undefined' && MAP_SECTORS[sId]) {
          renderSectorMiniPreview(cv, MAP_SECTORS[sId]);
        }
      } catch (_) { }
    }
  }
}

function drawLandingBackdrop(dt) {
  if (!isLandingVisible()) return;
  const cv = $('lpBgCanvas');
  if (!cv || typeof cv.getContext !== 'function') return;
  const c = cv.getContext('2d');
  if (!c) return;
  const w = Math.max(320, cv.clientWidth || 1280);
  const h = Math.max(240, cv.clientHeight || 720);
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
  }
  lpAnim += (dt || 0.016);
  c.clearRect(0, 0, w, h);

  // Subtle tactical grid
  c.strokeStyle = 'rgba(56, 189, 248, 0.06)';
  c.lineWidth = 1;
  const step = 48;
  const ox = (lpAnim * 8) % step;
  for (let x = -ox; x < w; x += step) {
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
  }
  for (let y = 0; y < h; y += step) {
    c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke();
  }

  // Radar rings & rotating sweep centered right-of-center
  const cx = w * 0.5, cy = h * 0.5;
  const maxR = Math.min(w, h) * 0.44;
  c.strokeStyle = 'rgba(56, 189, 248, 0.10)';
  for (let i = 1; i <= 3; i++) {
    c.beginPath();
    c.arc(cx, cy, maxR * (i / 3), 0, Math.PI * 2);
    c.stroke();
  }
  const sweep = lpAnim * 0.55;
  c.save();
  c.translate(cx, cy);
  c.rotate(sweep);
  c.fillStyle = 'rgba(56, 189, 248, 0.07)';
  c.beginPath();
  c.moveTo(0, 0);
  c.arc(0, 0, maxR, -0.35, 0);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(245, 158, 11, 0.25)';
  c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(maxR, 0); c.stroke();
  c.restore();

  // Animated tracer pulses + tactical ambient particles
  for (let i = 0; i < 10; i++) {
    const px = ((i * 193 + lpAnim * (34 + i * 7)) % (w + 120)) - 60;
    const py = ((i * 119 + 64) % Math.max(80, h - 80)) + 40;
    c.fillStyle = i % 3 === 0 ? 'rgba(56, 189, 248, 0.42)' : i % 3 === 1 ? 'rgba(245, 158, 11, 0.36)' : 'rgba(168, 85, 247, 0.34)';
    c.fillRect(px, py, 18, 2);
  }

  drawHeroDiorama(dt);
}

function drawHeroDiorama(dt) {
  const shell = $('lpShell');
  if (!shell || typeof shell.querySelector !== 'function') return;
  const cv = shell.querySelector('[data-lp-diorama]');
  if (!cv || typeof cv.getContext !== 'function') return;
  const c = cv.getContext('2d');
  if (!c) return;
  const w = cv.width || 520;
  const h = cv.height || 300;
  c.clearRect(0, 0, w, h);

  // Subtle tactical battlefloor grid
  c.fillStyle = '#070b12';
  c.fillRect(0, 0, w, h);
  c.strokeStyle = 'rgba(56, 189, 248, 0.08)';
  c.lineWidth = 1;
  for (let x = 20; x < w; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
  for (let y = 20; y < h; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); }

  // Serpentine tactical road
  const pts = [[20, 75], [220, 75], [220, 225], [400, 225], [400, 120], [500, 120]];
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = 'rgba(30, 41, 59, 0.95)';
  c.lineWidth = 34;
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.stroke();

  c.strokeStyle = 'rgba(56, 189, 248, 0.30)';
  c.lineWidth = 2;
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  c.stroke();

  // Mode-specific battlefield surfaces & interactive chain visuals
  const t = lpAnim;
  const phase = t % 2.8;
  const drawSpr = typeof drawTowerSprite === 'function' ? drawTowerSprite : null;

  // Enemies marching along path segment
  const enemies = [
    { x: 145 + Math.sin(t * 1.1) * 14, y: 75, col: '#fb7185', r: 10 },
    { x: 220, y: 148 + Math.cos(t * 1.2) * 16, col: lpDemoMode === 'optics' ? '#7dd3fc' : '#f59e0b', r: 13 },
    { x: 315 + Math.sin(t * 1.3) * 18, y: 225, col: lpDemoMode === 'circuit' ? '#a3e635' : '#a855f7', r: 11 }
  ];

  if (lpDemoMode === 'optics') {
    // Cryo freeze aura around middle brute + Photon Prism bounce triangle
    const prism = { x: 315, y: 110 };
    c.fillStyle = 'rgba(96, 165, 250, 0.16)';
    c.beginPath(); c.arc(enemies[1].x, enemies[1].y, 26, 0, Math.PI * 2); c.fill();

    // Draw Photon Prism crystal
    c.save();
    c.translate(prism.x, prism.y);
    c.rotate(Math.sin(t * 0.7) * 0.12);
    c.fillStyle = 'rgba(56, 189, 248, 0.25)';
    c.strokeStyle = '#7dd3fc';
    c.lineWidth = 2;
    c.beginPath(); c.moveTo(0, -15); c.lineTo(14, 12); c.lineTo(-14, 12); c.closePath();
    c.fill(); c.stroke();
    c.restore();

    if (drawSpr) {
      try {
        drawSpr(c, 'rail', 1, { x: 115, y: 155, angle: -0.55 }, t);
        drawSpr(c, 'cryo', 1, { x: 165, y: 148, angle: 0 }, t);
      } catch (_) {}
    }

    // Firing laser burst every cycle
    if (phase < 1.15) {
      const alpha = Math.max(0.25, 1 - phase * 0.7);
      c.strokeStyle = 'rgba(244, 63, 94, ' + alpha + ')';
      c.lineWidth = 3.5;
      c.beginPath();
      c.moveTo(115, 155);
      c.lineTo(enemies[1].x, enemies[1].y);
      c.lineTo(prism.x, prism.y);
      c.lineTo(enemies[2].x, enemies[2].y);
      c.stroke();

      c.strokeStyle = 'rgba(253, 224, 71, ' + alpha + ')';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(115, 155);
      c.lineTo(enemies[1].x, enemies[1].y);
      c.lineTo(prism.x, prism.y);
      c.lineTo(enemies[2].x, enemies[2].y);
      c.stroke();

      c.fillStyle = '#fde047';
      c.font = '700 11px monospace';
      c.fillText('3x OPTICAL RICOCHET!', 265, 52);
      c.fillStyle = '#7dd3fc';
      c.fillText('CRYO REFRACT', 155, 118);
    }
  } else if (lpDemoMode === 'comet') {
    // Cryo fog + Plasma orb accelerating into Comet
    c.fillStyle = 'rgba(96, 165, 250, 0.16)';
    c.beginPath(); c.arc(205, 145, 54, 0, Math.PI * 2); c.fill();
    if (drawSpr) {
      try {
        drawSpr(c, 'plasma', 1, { x: 96, y: 185, angle: -0.25 }, t);
        drawSpr(c, 'cryo', 1, { x: 205, y: 145, angle: 0 }, t);
      } catch (_) {}
    }
    const pProg = (t * 0.72) % 1;
    const cx = 96 + pProg * (enemies[2].x - 96);
    const cy = 185 + pProg * (enemies[2].y - 185);
    const boosted = cx > 180;
    c.fillStyle = boosted ? 'rgba(56, 189, 248, 0.25)' : 'rgba(251, 146, 60, 0.22)';
    c.beginPath(); c.arc(cx, cy, boosted ? 18 : 11, 0, Math.PI * 2); c.fill();
    c.fillStyle = boosted ? '#38bdf8' : '#fb923c';
    c.beginPath(); c.arc(cx, cy, boosted ? 8 : 6, 0, Math.PI * 2); c.fill();
    if (boosted) {
      c.fillStyle = '#38bdf8';
      c.font = '700 11px monospace';
      c.fillText('CRYO-PLASMA COMET!', Math.min(350, cx - 20), cy - 22);
    }
  } else if (lpDemoMode === 'symbiosis') {
    // 29.0 Polarity Tether Snap (+Pole vs -Pole) + Flux Slipstream + Relay Imprint
    c.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    c.lineWidth = 14;
    c.beginPath(); c.moveTo(95, 165); c.lineTo(395, 115); c.stroke();
    if (drawSpr) {
      try {
        drawSpr(c, 'relay', 1, { x: 185, y: 158, angle: 0 }, t);
        drawSpr(c, 'plasma', 1, { x: 96, y: 170, angle: -0.2 }, t);
        drawSpr(c, 'cryo', 1, { x: 350, y: 145, angle: 0 }, t);
      } catch (_) {}
    }
    const mx = (enemies[0].x + enemies[2].x) * 0.5;
    const my = (enemies[0].y + enemies[2].y) * 0.5;
    c.strokeStyle = '#e879f9';
    c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(enemies[0].x, enemies[0].y); c.lineTo(mx, my); c.lineTo(enemies[2].x, enemies[2].y); c.stroke();
    c.fillStyle = '#fde047';
    c.beginPath(); c.arc(mx, my, 6 + Math.sin(t * 8) * 2, 0, Math.PI * 2); c.fill();
    c.font = '700 11px monospace';
    c.fillText('⚡ POLARITY SNAP -> CASCADE x5 OMEGA!', 130, 44);
  } else if (lpDemoMode === 'alchemical') {
    // 30.0 Airburst 3-Way Cryo-Shrapnel Split + Phase Rift Portal + Domino Meltdown
    c.strokeStyle = '#f472b6'; c.lineWidth = 2.2;
    c.beginPath(); c.arc(220, 148, 28, 0, Math.PI * 2); c.stroke();
    if (drawSpr) {
      try {
        drawSpr(c, 'plasma', 1, { x: 96, y: 175, angle: -0.2 }, t);
        drawSpr(c, 'cryo', 1, { x: 185, y: 135, angle: 0 }, t);
      } catch (_) {}
    }
    const burstPhase = (t * 0.9) % 1;
    const bx = 185 + burstPhase * 130, by = 135 + burstPhase * 55;
    for (let k = -1; k <= 1; k++) {
      c.fillStyle = '#67e8f9';
      c.beginPath(); c.arc(bx, by + k * burstPhase * 34, 5, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = 'rgba(232, 121, 249, 0.7)'; c.lineWidth = 2.5;
    c.beginPath(); c.arc(enemies[2].x, enemies[2].y, 18 + (t * 28) % 34, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#e879f9'; c.font = '700 11px monospace';
    c.fillText('☢ AIRBURST 3x + 4-STATUS MELTDOWN!', 145, 44);
  } else if (lpDemoMode === 'conjunction') {
    // 38.0 Hazard Conjunction (Radiation + Water -> Steam Boil) + Whip-Snap >=50° + Sympathetic Mine
    c.fillStyle = 'rgba(249, 115, 22, 0.24)';
    c.beginPath(); c.arc(205, 132, 34, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(56, 189, 248, 0.24)';
    c.beginPath(); c.arc(238, 156, 34, 0, Math.PI * 2); c.fill();
    const boilR = 46 + Math.sin(t * 6) * 4;
    c.strokeStyle = 'rgba(103, 232, 249, 0.85)';
    c.lineWidth = 2.2;
    c.setLineDash([6, 4]);
    c.beginPath(); c.arc(220, 145, boilR, 0, Math.PI * 2); c.stroke();
    c.setLineDash([]);
    if (drawSpr) {
      try {
        const swingAng = Math.sin(t * 2.4) * 1.1;
        drawSpr(c, 'rail', 1, { x: 145, y: 185, angle: swingAng }, t);
        drawSpr(c, 'plasma', 1, { x: 300, y: 155, angle: 0.4 }, t);
      } catch (_) {}
    }
    const mineX = 315, mineY = 225;
    c.fillStyle = 'rgba(251, 191, 36, 0.26)';
    c.beginPath(); c.arc(mineX, mineY, 20 + (t * 24) % 24, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 2.6;
    c.beginPath(); c.moveTo(145, 185); c.lineTo(enemies[2].x, enemies[2].y); c.lineTo(enemies[0].x, enemies[0].y); c.stroke();
    c.fillStyle = '#67e8f9'; c.font = '700 11px monospace';
    c.fillText('♨ STEAM BOIL + WHIP-SNAP 1.35x + MINE SNIPE!', 110, 44);
  } else if (lpDemoMode === 'sovereign') {
    // 39.0 Thermal Seebeck Gradient + Dual-Prism Optical Cavity + Faraday Ion Capture
    c.strokeStyle = '#fb923c'; c.lineWidth = 3.2;
    c.beginPath(); c.moveTo(115, 165); c.lineTo(175, 165); c.stroke();
    c.strokeStyle = '#67e8f9'; c.lineWidth = 1.6; c.setLineDash([4, 4]);
    c.beginPath(); c.moveTo(115, 165); c.lineTo(175, 165); c.stroke(); c.setLineDash([]);
    if (drawSpr) {
      try {
        drawSpr(c, 'rail', 1, { x: 115, y: 165, angle: -0.3 }, t);
        drawSpr(c, 'cryo', 1, { x: 175, y: 165, angle: 0 }, t);
        drawSpr(c, 'tesla', 1, { x: 315, y: 175, angle: 0 }, t);
      } catch (_) {}
    }
    const p1 = { x: 255, y: 115 }, p2 = { x: 385, y: 115 };
    c.strokeStyle = '#38bdf8'; c.lineWidth = 4.5 + Math.sin(t * 14) * 1.2;
    c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.stroke();
    c.strokeStyle = '#f8fafc'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.stroke();
    for (const pr of [p1, p2]) {
      c.save(); c.translate(pr.x, pr.y);
      c.fillStyle = 'rgba(56,189,248,0.28)'; c.strokeStyle = '#7dd3fc'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(0, -13); c.lineTo(12, 10); c.lineTo(-12, 10); c.closePath(); c.fill(); c.stroke();
      c.restore();
    }
    c.strokeStyle = 'rgba(34,211,238,0.75)'; c.lineWidth = 2;
    c.beginPath(); c.arc(315, 175, 24 + (t * 28) % 28, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#fb923c'; c.font = '700 11px monospace';
    c.fillText('🔥 SEEBECK BRIDGE + OPTICAL CAVITY + FARADAY 2x!', 95, 44);
  } else if (lpDemoMode === 'aether') {
    // 40.0 Spore Fog Flash-Ignition + Lattice String Pluck + Pheromone Flare + Orbital Rod
    c.fillStyle = 'rgba(163, 230, 53, 0.14)';
    c.beginPath(); c.arc(275, 165, 86, 0, Math.PI * 2); c.fill();
    const tri = [{ x: 130, y: 120 }, { x: 255, y: 205 }, { x: 350, y: 112 }];
    const vib = Math.sin(t * 28) * 4;
    c.strokeStyle = 'rgba(56, 189, 248, 0.88)'; c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(tri[0].x, tri[0].y); c.quadraticCurveTo(192, 162 + vib, tri[1].x, tri[1].y);
    c.lineTo(tri[2].x, tri[2].y); c.lineTo(tri[0].x, tri[0].y);
    c.stroke();
    if (drawSpr) {
      try {
        drawSpr(c, 'tesla', 1, { x: tri[0].x, y: tri[0].y, angle: 0, spin: t }, t);
        drawSpr(c, 'cryo', 1, { x: tri[1].x, y: tri[1].y, angle: 0, spin: t }, t);
        drawSpr(c, 'plasma', 1, { x: tri[2].x, y: tri[2].y, angle: 2.3, spin: t }, t);
      } catch (_) {}
    }
    c.strokeStyle = 'rgba(251, 146, 60, 0.9)'; c.lineWidth = 2.2;
    c.beginPath(); c.arc(enemies[2].x, enemies[2].y, 20 + (t * 32) % 28, 0, Math.PI * 2); c.stroke();
    c.strokeStyle = '#fbbf24'; c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(enemies[2].x, 22); c.lineTo(enemies[2].x, enemies[2].y); c.stroke();
    c.fillStyle = '#22d3ee'; c.font = '700 11px monospace';
    c.fillText('⚡ LATTICE PLUCK + SPORE IGNITION + ORBITAL x1.35!', 92, 44);
  } else if (lpDemoMode === 'warden') {
    // 41.0 Zero-G Suspended Shell + Portal Cross-Shot ptA->ptB + Bio-Gas Thermobaric Detonation
    const zg = { x: 215, y: 150, r: 58 };
    c.fillStyle = 'rgba(56, 189, 248, 0.14)';
    c.strokeStyle = 'rgba(56, 189, 248, 0.72)'; c.lineWidth = 2; c.setLineDash([6, 4]);
    c.beginPath(); c.arc(zg.x, zg.y, zg.r, 0, Math.PI * 2); c.fill(); c.stroke(); c.setLineDash([]);
    const ptA = { x: 165, y: 160 }, ptB = { x: 365, y: 190 };
    c.strokeStyle = '#c084fc'; c.lineWidth = 2.6; c.setLineDash([7, 4]);
    c.beginPath(); c.moveTo(ptA.x, ptA.y); c.lineTo(ptB.x, ptB.y); c.stroke(); c.setLineDash([]);
    for (const pt of [ptA, ptB]) {
      c.strokeStyle = '#e879f9'; c.lineWidth = 2.2;
      c.beginPath(); c.arc(pt.x, pt.y, 16 + Math.sin(t * 8) * 3, 0, Math.PI * 2); c.stroke();
    }
    c.fillStyle = 'rgba(132, 204, 22, 0.24)';
    c.beginPath(); c.arc(ptB.x, ptB.y, 34 + (t * 26) % 24, 0, Math.PI * 2); c.fill();
    if (drawSpr) {
      try {
        drawSpr(c, 'rail', 1, { x: 96, y: 160, angle: 0, spin: t }, t);
        drawSpr(c, 'tesla', 1, { x: 265, y: 235, angle: -0.7, spin: t }, t);
      } catch (_) {}
    }
    c.fillStyle = '#fbbf24';
    c.beginPath(); c.arc(zg.x + Math.sin(t * 1.4) * 14, zg.y - 12, 6, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#a3e635'; c.font = '700 11px monospace';
    c.fillText('🌀 ZERO-G PARRY + PORTAL SLING 1.45x + BIO-GAS!', 96, 44);
  } else {
    // Acid/Wet surface puddles + Tesla Surface Circuit + Harmonic Chord
    c.fillStyle = 'rgba(163, 230, 53, 0.20)';
    c.beginPath(); c.arc(220, 160, 44, 0, Math.PI * 2); c.fill();
    c.beginPath(); c.arc(315, 225, 42, 0, Math.PI * 2); c.fill();
    if (drawSpr) {
      try {
        drawSpr(c, 'tesla', 1, { x: 145, y: 185, angle: 0 }, t);
        drawSpr(c, 'gatling', 1, { x: 278, y: 162, angle: 0.7 }, t);
      } catch (_) {}
    }
    if (phase < 1.3) {
      c.strokeStyle = '#facc15';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(145, 185);
      c.lineTo(enemies[1].x, enemies[1].y);
      c.lineTo(enemies[2].x, enemies[2].y);
      c.lineTo(enemies[0].x, enemies[0].y);
      c.stroke();
      c.fillStyle = '#fde047';
      c.font = '700 11px monospace';
      c.fillText('SURFACE CIRCUIT + HARMONIC CHORD!', 175, 46);
    }
  }

  // Draw enemies on top
  for (const e of enemies) {
    c.fillStyle = e.col;
    c.beginPath(); c.arc(e.x, e.y, e.r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#f8fafc';
    c.lineWidth = 1.5;
    c.beginPath(); c.arc(e.x, e.y, e.r + 2, 0, Math.PI * 2); c.stroke();
  }
}
