'use strict';
/* Static map layer and per-frame canvas rendering */

/* ============================================================
   MAP (static layer)
   ============================================================ */
function buildMap(sectorId) {
  const curSecId = sectorId || (typeof G !== 'undefined' && G && G.sector) || (typeof SAVE !== 'undefined' && SAVE.currentSector) || 'foundry';
  const sec = (typeof MAP_SECTORS !== 'undefined' && MAP_SECTORS[curSecId]) ? MAP_SECTORS[curSecId] : (typeof MAP_SECTORS !== 'undefined' ? MAP_SECTORS.foundry : null);
  const pal = (sec && sec.palette) || { ground: [27, 35, 32], road: [42, 47, 51], curb: '#566068', lane: 'rgba(226,167,46,0.5)', accent: '#f97316' };

  mapCanvas = document.createElement('canvas');
  mapCanvas.width = Math.round(W * S); mapCanvas.height = Math.round(H * S);
  const m = mapCanvas.getContext('2d'); m.scale(S, S);
  const rng = mulberry(20261111);
  m.fillStyle = sec ? sec.bg : '#171d1b'; m.fillRect(0, 0, W, H);
  // ground: mottled earth, rocks, grass tufts, cracks, build-pad brackets
  for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
    if (pathTile[r][col]) continue;
    const x = col * TILE, y = r * TILE, n = Math.floor(rng() * 7);
    m.fillStyle = 'rgb(' + (pal.ground[0] + n) + ',' + (pal.ground[1] + n) + ',' + (pal.ground[2] + n) + ')'; m.fillRect(x, y, TILE, TILE);
    for (let k = 0; k < 28; k++) {
      m.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.2)';
      m.fillRect(x + rng() * TILE, y + rng() * TILE, 1 + rng() * 2.4, 1 + rng() * 2.4);
    }
    const q = rng(), cx = x + 14 + rng() * (TILE - 28), cy = y + 14 + rng() * (TILE - 28);
    if (q < 0.14) {
      const rx = 6 + rng() * 4, ry = 4 + rng() * 3;
      m.fillStyle = 'rgba(0,0,0,0.35)'; m.beginPath(); m.ellipse(cx + 2, cy + 3, rx, ry, 0, 0, TAU); m.fill();
      m.fillStyle = pal.curb; m.beginPath(); m.ellipse(cx, cy, rx, ry, 0, 0, TAU); m.fill();
    } else if (q < 0.3) {
      m.strokeStyle = pal.accent + '55'; m.lineWidth = 1.3;
      for (let i = -1; i <= 2; i++) { m.beginPath(); m.moveTo(cx + i * 3, cy); m.lineTo(cx + i * 3 + rng() * 4 - 2, cy - 5 - rng() * 4); m.stroke(); }
    } else if (q < 0.38) {
      m.strokeStyle = 'rgba(0,0,0,0.35)'; m.lineWidth = 1; m.beginPath(); m.moveTo(cx - 8, cy - 3); m.lineTo(cx, cy + 1); m.lineTo(cx + 4, cy - 2); m.lineTo(cx + 9, cy + 4); m.stroke();
    }
    m.strokeStyle = 'rgba(200,214,224,0.10)'; m.lineWidth = 1.5;
    for (const [sx, sy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
      const px = x + 6 + sx * (TILE - 12), py = y + 6 + sy * (TILE - 12), dx = sx ? -1 : 1, dy = sy ? -1 : 1;
      m.beginPath(); m.moveTo(px + dx * 9, py); m.lineTo(px, py); m.lineTo(px, py + dy * 9); m.stroke();
    }
  }
  m.strokeStyle = 'rgba(0,0,0,0.3)'; m.lineWidth = 1;
  for (let i = 0; i <= COLS; i++) { m.beginPath(); m.moveTo(i * TILE + 0.5, 0); m.lineTo(i * TILE + 0.5, H); m.stroke(); }
  for (let i = 0; i <= ROWS; i++) { m.beginPath(); m.moveTo(0, i * TILE + 0.5); m.lineTo(W, i * TILE + 0.5); m.stroke(); }
  // road: asphalt / terrain with biome palette
  for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
    if (!pathTile[r][col]) continue;
    const x = col * TILE, y = r * TILE, n = Math.floor(rng() * 5);
    m.fillStyle = 'rgb(' + (pal.road[0] + n) + ',' + (pal.road[1] + n) + ',' + (pal.road[2] + n) + ')'; m.fillRect(x, y, TILE, TILE);
    for (let k = 0; k < 36; k++) {
      m.fillStyle = rng() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.25)';
      m.fillRect(x + rng() * TILE, y + rng() * TILE, 1 + rng() * 2.2, 1 + rng() * 2.2);
    }
    if (rng() < 0.25) { m.fillStyle = 'rgba(0,0,0,0.18)'; m.beginPath(); m.ellipse(x + 10 + rng() * 40, y + 10 + rng() * 40, 8 + rng() * 8, 5 + rng() * 5, rng() * 3, 0, TAU); m.fill(); }
  }
  // curbs on every edge that borders open ground
  const open = (cc, rr2) => cc >= 0 && rr2 >= 0 && cc < COLS && rr2 < ROWS && !pathTile[rr2][cc];
  for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
    if (!pathTile[r][col]) continue;
    const x = col * TILE, y = r * TILE;
    m.fillStyle = pal.curb;
    if (open(col, r - 1)) m.fillRect(x, y, TILE, 5.5);
    if (open(col, r + 1)) m.fillRect(x, y + TILE - 5.5, TILE, 5.5);
    if (open(col - 1, r)) m.fillRect(x, y, 5.5, TILE);
    if (open(col + 1, r)) m.fillRect(x + TILE - 5.5, y, 5.5, TILE);
    m.fillStyle = '#101418';
    if (open(col, r - 1)) m.fillRect(x, y + 5.5, TILE, 1.5);
    if (open(col, r + 1)) m.fillRect(x, y + TILE - 7, TILE, 1.5);
    if (open(col - 1, r)) m.fillRect(x + 5.5, y, 1.5, TILE);
    if (open(col + 1, r)) m.fillRect(x + TILE - 7, y, 1.5, TILE);
  }
  for (const s of SEG) {
    const nx = -Math.sin(s.ang), ny = Math.cos(s.ang);
    for (const o of [-13, 13]) { m.strokeStyle = 'rgba(0,0,0,0.16)'; m.lineWidth = 5; m.beginPath(); m.moveTo(s.x1 + nx * o, s.y1 + ny * o); m.lineTo(s.x2 + nx * o, s.y2 + ny * o); m.stroke(); }
  }
  m.strokeStyle = pal.lane; m.lineWidth = 2.5; m.setLineDash([14, 12]);
  m.beginPath(); PATH.forEach((p, i) => i ? m.lineTo(p.x, p.y) : m.moveTo(p.x, p.y)); m.stroke();
  if (PATH_BREACH.length > 0) {
    m.beginPath(); PATH_BREACH.forEach((p, i) => i ? m.lineTo(p.x, p.y) : m.moveTo(p.x, p.y)); m.stroke();
  }
  m.setLineDash([]);
  const vg = m.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.9);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  m.fillStyle = vg; m.fillRect(0, 0, W, H);
}

/* ============================================================
   RENDER
   ============================================================ */
function drawFlow(c) {
  const sp = (G.anim * 46) % 60;
  const curSecId = (G && G.sector) || (typeof SAVE !== 'undefined' && SAVE.currentSector) || 'foundry';
  const sec = (typeof MAP_SECTORS !== 'undefined' && MAP_SECTORS[curSecId]) ? MAP_SECTORS[curSecId] : null;
  const flowCol = (sec && sec.palette && sec.palette.accent) || '#e2a72e';

  c.fillStyle = flowCol + '44';
  for (let d = sp; d < PLEN; d += 60) {
    const p = posAt(d, 0);
    c.save(); c.translate(p.x, p.y); c.rotate(p.ang);
    c.beginPath(); c.moveTo(6, 0); c.lineTo(-3, -6); c.lineTo(-1, 0); c.lineTo(-3, 6); c.closePath(); c.fill(); c.restore();
  }
  const isPath1Active = !!(sec && (sec.dualFront || (sec.breachWave && G.wave >= sec.breachWave))) || (curSecId === 'foundry' && G.wave >= 8);
  if (PLEN_BREACH > 0 && isPath1Active) {
    c.fillStyle = 'rgba(239,68,68,0.35)';
    for (let d = sp; d < PLEN_BREACH; d += 60) {
      const p = posAt(d, 0, 1);
      c.save(); c.translate(p.x, p.y); c.rotate(p.ang);
      c.beginPath(); c.moveTo(6, 0); c.lineTo(-3, -6); c.lineTo(-1, 0); c.lineTo(-3, 6); c.closePath(); c.fill(); c.restore();
    }
  }
}
function drawLeylineNodes(c, time) {
  if (typeof LEYLINE_NODES === 'undefined') return;
  for (const k in LEYLINE_NODES) {
    const node = LEYLINE_NODES[k];
    const cx = node.c * TILE + TILE / 2, cy = node.r * TILE + TILE / 2;
    const pulse = Math.sin(time * 3 + node.c) * 0.2 + 0.8;
    c.save();
    c.fillStyle = node.color + '1a';
    c.fillRect(node.c * TILE + 2, node.r * TILE + 2, TILE - 4, TILE - 4);
    c.strokeStyle = node.color;
    c.lineWidth = 1.5;
    c.globalAlpha = 0.5 * pulse;
    c.strokeRect(node.c * TILE + 3, node.r * TILE + 3, TILE - 6, TILE - 6);

    c.globalAlpha = 0.7 * pulse;
    c.beginPath();
    c.arc(cx, cy, 14 + Math.sin(time * 4) * 2, 0, TAU);
    c.strokeStyle = node.color;
    c.lineWidth = 2;
    c.stroke();

    c.fillStyle = node.color;
    c.font = '700 12px ' + FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(node.icon || '◈', cx, cy);
    c.restore();
  }
}
function drawFuelCells(c, time) {
  if (!G.fuelCells) return;
  for (const fc of G.fuelCells) {
    if (fc.dead) {
      c.save();
      c.fillStyle = 'rgba(28,25,23,0.7)';
      c.beginPath(); c.arc(fc.x, fc.y, fc.r + 3, 0, TAU); c.fill();
      c.strokeStyle = '#431407'; c.lineWidth = 2; c.stroke();
      c.restore();
      continue;
    }
    const pulse = Math.sin(time * 4 + fc.id) * 0.15 + 0.85;
    const col = fc.color || '#f97316';
    c.save();
    c.translate(fc.x, fc.y);

    // Threat aura
    c.fillStyle = col + '26';
    c.beginPath(); c.arc(0, 0, (fc.r + 6) * pulse, 0, TAU); c.fill();

    // Body container
    c.fillStyle = '#0f172a';
    c.beginPath(); c.arc(0, 0, fc.r, 0, TAU); c.fill();
    c.fillStyle = col + '44';
    c.beginPath(); c.arc(0, 0, fc.r - 2.5, 0, TAU); c.fill();

    // Inner core
    c.fillStyle = col;
    c.beginPath(); c.arc(0, 0, 5 * pulse, 0, TAU); c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(0, 0, 2.5, 0, TAU); c.fill();

    c.strokeStyle = col;
    c.lineWidth = 1.8;
    c.beginPath(); c.arc(0, 0, fc.r, 0, TAU); c.stroke();

    // Badges & Labels
    const shortLabel = fc.type === 'cryo_tank' ? 'CRYO' :
      (fc.type === 'spore_pod' ? 'SPORE' :
      (fc.type === 'tesla_pylon' ? 'TESLA' :
      (fc.type === 'sun_monolith' ? 'SOLAR' :
      (fc.type === 'emp_terminal' ? 'EMP' :
      (fc.type === 'hydro_geyser' ? 'HYDRO' :
      (fc.type === 'magma_vent' ? 'MAGMA' :
      (fc.type === 'prism_obelisk' ? 'PRISM' :
      (fc.type === 'chrono_pylon' ? 'CHRONO' : 'TNT'))))))));

    c.fillStyle = '#ffffff';
    c.font = '800 8.5px ' + FONT;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(shortLabel, 0, 0);

    c.fillStyle = col;
    c.font = '700 8px ' + FONT;
    c.fillText('[CLICK]', 0, fc.r + 8);
    c.restore();
  }
}
function drawSpawnBase(c) {
  const t = G.anim;
  const curSecId = (G && G.sector) || (typeof SAVE !== 'undefined' && SAVE.currentSector) || 'foundry';
  const sec = (typeof MAP_SECTORS !== 'undefined' && MAP_SECTORS[curSecId]) ? MAP_SECTORS[curSecId] : (typeof MAP_SECTORS !== 'undefined' ? MAP_SECTORS.foundry : null);
  const portalCol = (sec && sec.color) || '#e2a72e';

  // Primary Spawn Portal
  if (PATH.length > 0) {
    const pt = PATH[0];
    const px = Math.max(12, Math.min(W - 12, pt.x <= 0 ? 12 : pt.x));
    const py = Math.max(12, Math.min(H - 12, pt.y <= 0 ? 12 : pt.y));
    c.save(); c.translate(px, py);
    c.fillStyle = portalCol + '33'; c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.fill();
    c.fillStyle = '#0f172a'; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
    c.strokeStyle = portalCol; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = portalCol; c.font = '800 8px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    const gate0Label = (sec && sec.spawnLabels && sec.spawnLabels.gate0) || (curSecId === 'abyss' ? 'WEST' : 'GATE 1');
    c.fillText(gate0Label, 0, 16);
    c.restore();
  }

  // Secondary Spawn Portal / Breach
  const isPath1Active = !!(sec && (sec.dualFront || (sec.breachWave && G.wave >= sec.breachWave))) || (curSecId === 'foundry' && G.wave >= 8);
  if (PATH_BREACH.length > 0 && isPath1Active) {
    const pt = PATH_BREACH[0];
    const px = Math.max(16, Math.min(W - 16, pt.x <= 0 ? 16 : pt.x));
    const py = Math.max(16, Math.min(H - 16, pt.y <= 0 ? 16 : pt.y));
    c.save(); c.translate(px, py);
    const pulse = Math.sin(t * 6) > 0;
    c.fillStyle = pulse ? 'rgba(239,68,68,0.4)' : 'rgba(239,68,68,0.15)';
    c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.fill();
    c.fillStyle = '#0f172a'; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
    c.strokeStyle = '#ef4444'; c.lineWidth = 2.5; c.stroke();
    c.fillStyle = '#ef4444'; c.font = '800 8px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle';
    const gate1Label = (sec && sec.spawnLabels && sec.spawnLabels.gate1) || (curSecId === 'abyss' ? 'NORTH' : '! BREACH !');
    c.fillText(gate1Label, 0, 16);
    c.restore();
  }

  // Base Structure
  c.save(); c.translate(BASE_PT.x, BASE_PT.y);
  const hex = r => { c.beginPath(); for (let i = 0; i < 6; i++) { const q = i * TAU / 6 + Math.PI / 6; c.lineTo(Math.cos(q) * r, Math.sin(q) * r); } c.closePath(); };
  const hit = G.baseFlash > 0.02;
  c.fillStyle = '#0b0f12'; hex(27); c.fill();
  c.fillStyle = '#1d2429'; hex(24); c.fill();
  c.lineWidth = 3; c.strokeStyle = hit ? '#d9534f' : '#8fa0ab'; hex(24); c.stroke();
  c.save(); c.rotate(-t * 0.5); c.strokeStyle = '#5d6b74'; c.lineWidth = 2; c.setLineDash([6, 6]); c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.stroke(); c.restore();
  c.fillStyle = hit ? '#d9534f' : '#6dbf8b'; c.beginPath(); c.arc(0, 0, 7, 0, TAU); c.fill();
  c.fillStyle = '#0b0f12'; c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.fill();
  const citLv = typeof getWorkshopLevel === 'function' ? getWorkshopLevel('citadel_turret') : 0;
  if (citLv > 0) {
    c.save();
    c.rotate(t * 2.5);
    c.fillStyle = '#f43f5e';
    c.fillRect(0, -2, 11, 4);
    c.fillStyle = '#e2e8f0';
    c.beginPath(); c.arc(0, 0, 4.5, 0, TAU); c.fill();
    c.restore();
    c.strokeStyle = 'rgba(244,63,94,0.25)'; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 2.5 * TILE, 0, TAU); c.stroke();
  }
  c.fillStyle = '#7e8d97'; c.font = '700 9px ' + FONT; c.textAlign = 'center'; c.fillText('BASE', 0, 41);
  c.restore();
}

function drawAtmosphericParticles(c, time) {
  const curSecId = (G && G.sector) || (typeof SAVE !== 'undefined' && SAVE.currentSector) || 'foundry';
  const sec = (typeof MAP_SECTORS !== 'undefined' && MAP_SECTORS[curSecId]) ? MAP_SECTORS[curSecId] : null;
  const pt = (sec && sec.particle) || null;
  let pCol = (pt && pt.color) || 'rgba(249,115,22,0.35)';
  let pDirY = (pt && pt.dirY !== undefined) ? pt.dirY : -1;
  let pSpeed = (pt && pt.speed !== undefined) ? pt.speed : 18;

  c.fillStyle = pCol;
  for (let i = 0; i < 22; i++) {
    const seed = i * 937.13;
    const px = (seed * 11 + time * (12 + (i % 7) * 4)) % W;
    const py = ((seed * 19 + time * pSpeed * pDirY) % H + H) % H;
    const size = 1.2 + (i % 4) * 0.7;
    c.fillRect(px, py, size, size);
  }
}
function drawFx(c) {
  for (const f of fxPool.items) {
    if (!f.active) continue;
    const k = f.life / f.max;
    switch (f.type) {
      case 'tracer':
        c.globalAlpha = k; c.strokeStyle = f.color; c.lineWidth = f.w; c.beginPath(); c.moveTo(f.x1, f.y1); c.lineTo(f.x2, f.y2); c.stroke(); break;
      case 'bolt':
        c.globalAlpha = Math.min(1, k * 1.6); c.lineJoin = 'round';
        c.strokeStyle = 'rgba(250,204,21,0.45)'; c.lineWidth = 7; c.beginPath();
        for (let i = 0; i < f.pts.length; i += 2) i ? c.lineTo(f.pts[i], f.pts[i + 1]) : c.moveTo(f.pts[0], f.pts[1]); c.stroke();
        c.strokeStyle = '#fffbeb'; c.lineWidth = 2; c.beginPath();
        for (let i = 0; i < f.pts.length; i += 2) i ? c.lineTo(f.pts[i], f.pts[i + 1]) : c.moveTo(f.pts[0], f.pts[1]); c.stroke(); break;
      case 'rail':
        c.globalAlpha = k * 0.5; c.strokeStyle = f.color; c.lineWidth = f.w * 3 * k + 2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(f.x1, f.y1); c.lineTo(f.x2, f.y2); c.stroke();
        c.globalAlpha = k; c.strokeStyle = '#fff'; c.lineWidth = f.w * k + 1; c.beginPath(); c.moveTo(f.x1, f.y1); c.lineTo(f.x2, f.y2); c.stroke(); c.lineCap = 'butt'; break;
      case 'ring': {
        const r = lerp(f.r1, f.r0, k * k);
        c.globalAlpha = k; c.strokeStyle = f.color; c.lineWidth = f.w * k + 0.5; c.beginPath(); c.arc(f.x1, f.y1, r, 0, TAU); c.stroke(); break;
      }
      case 'blast': {
        const r = f.r1 * (1 - k * 0.5);
        const g = c.createRadialGradient(f.x1, f.y1, 0, f.x1, f.y1, r);
        g.addColorStop(0, 'rgba(255,237,213,' + (0.9 * k) + ')'); g.addColorStop(0.5, 'rgba(251,146,60,' + (0.5 * k) + ')'); g.addColorStop(1, 'rgba(251,146,60,0)');
        c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(f.x1, f.y1, r, 0, TAU); c.fill(); break;
      }
    }
    c.globalAlpha = 1;
  }
}
function drawHazards(c, time) {
  for (const h of G.hazards) {
    if (h.type === 'radiation') {
      const g = c.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.r);
      const k = clamp(h.life / h.max, 0, 1);
      g.addColorStop(0, 'rgba(251,146,60,' + (0.45 * k) + ')');
      g.addColorStop(0.6, 'rgba(234,88,12,' + (0.25 * k) + ')');
      g.addColorStop(1, 'rgba(234,88,12,0)');
      c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(253,186,116,' + (0.4 * k) + ')'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(h.x, h.y, h.r * (0.4 + 0.3 * Math.sin(time * 6)), 0, TAU); c.stroke();
    } else if (h.type === 'caltrops') {
      const k = clamp(h.life / h.max, 0, 1);
      c.fillStyle = h._irradiated ? ('rgba(163,230,53,' + (0.22 * k) + ')') : ('rgba(226,167,46,' + (0.15 * k) + ')'); c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
      c.strokeStyle = h._irradiated ? ('rgba(163,230,53,' + (0.8 * k) + ')') : ('rgba(242,193,79,' + (0.6 * k) + ')'); c.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        const q = i * TAU / 5 + time * 0.4, sx = h.x + Math.cos(q) * 14, sy = h.y + Math.sin(q) * 14;
        c.beginPath(); c.moveTo(sx - 3, sy); c.lineTo(sx + 3, sy); c.moveTo(sx, sy - 3); c.lineTo(sx + 3, sy); c.stroke();
      }
    } else if (h.type === 'steam_boil') {
      const k = clamp(h.life / h.max, 0, 1);
      const g = c.createRadialGradient(h.x, h.y, 4, h.x, h.y, h.r);
      g.addColorStop(0, 'rgba(103,232,249,' + (0.45 * k) + ')');
      g.addColorStop(0.55, 'rgba(251,146,60,' + (0.28 * k) + ')');
      g.addColorStop(1, 'rgba(34,211,238,0)');
      c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(103,232,249,' + (0.75 * k) + ')'; c.lineWidth = 2.0; c.setLineDash([6, 4]);
      c.beginPath(); c.arc(h.x, h.y, h.r * (0.72 + 0.08 * Math.sin(time * 8)), 0, TAU); c.stroke(); c.setLineDash([]);
    } else if (h.type === 'frostfire') {
      const k = clamp(h.life / h.max, 0, 1);
      const g = c.createRadialGradient(h.x, h.y, 2, h.x, h.y, h.r);
      g.addColorStop(0, 'rgba(56,189,248,' + (0.4 * k) + ')');
      g.addColorStop(0.5, 'rgba(251,146,60,' + (0.3 * k) + ')');
      g.addColorStop(1, 'rgba(56,189,248,0)');
      c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(147,197,253,' + (0.6 * k) + ')'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(h.x, h.y, h.r * 0.7, 0, TAU); c.stroke();
    } else if (h.type === 'chaff_cloud') {
      const k = clamp(h.life / h.max, 0, 1);
      const g = c.createRadialGradient(h.x, h.y, 2, h.x, h.y, h.r);
      g.addColorStop(0, 'rgba(203,213,225,' + (0.5 * k) + ')');
      g.addColorStop(0.6, 'rgba(148,163,184,' + (0.28 * k) + ')');
      g.addColorStop(1, 'rgba(148,163,184,0)');
      c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(226,232,240,' + (0.55 * k) + ')'; c.lineWidth = 1.2;
      for (let i = 0; i < 4; i++) {
        const q = i * TAU / 4 + time * 0.8, sx = h.x + Math.cos(q) * (h.r * 0.6), sy = h.y + Math.sin(q) * (h.r * 0.6);
        c.beginPath(); c.arc(sx, sy, 1.8, 0, TAU); c.stroke();
      }
    } else if (h.type === 'singularity') {
      const k = clamp(h.life / h.max, 0, 1);
      c.save(); c.translate(h.x, h.y); c.rotate(time * 3);
      const g = c.createRadialGradient(0, 0, 4, 0, 0, h.r);
      g.addColorStop(0, 'rgba(15,23,42,' + (0.9 * k) + ')');
      g.addColorStop(0.4, 'rgba(56,189,248,' + (0.35 * k) + ')');
      g.addColorStop(1, 'rgba(56,189,248,0)');
      c.fillStyle = g; c.beginPath(); c.arc(0, 0, h.r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(56,189,248,' + (0.7 * k) + ')'; c.lineWidth = 2; c.setLineDash([12, 8]);
      c.beginPath(); c.arc(0, 0, h.r * 0.8, 0, TAU); c.stroke();
      c.beginPath(); c.arc(0, 0, h.r * 0.4, 0, TAU); c.stroke();
      c.restore();
    } else if (h.type === 'mine') {
      c.fillStyle = '#334155'; c.beginPath(); c.arc(h.x, h.y, 7, 0, TAU); c.fill();
      c.strokeStyle = '#f59e0b'; c.lineWidth = 1.5; c.stroke();
      const blink = Math.sin(time * 12) > 0;
      c.fillStyle = blink ? '#ef4444' : '#7f1d1d'; c.beginPath(); c.arc(h.x, h.y, 2.5, 0, TAU); c.fill();
    } else if (h.type === 'beacon') {
      const hpPct = clamp(h.hp / h.maxHp, 0, 1);
      c.fillStyle = '#1e293b'; c.fillRect(h.x - 8, h.y - 4, 16, 8);
      c.strokeStyle = '#38bdf8'; c.lineWidth = 1.5; c.strokeRect(h.x - 8, h.y - 4, 16, 8);
      const f = 0.5 + 0.5 * Math.sin(time * 15);
      c.fillStyle = 'rgba(56,189,248,' + (0.2 + 0.15 * f) + ')';
      c.beginPath(); c.moveTo(h.x - 12, h.y - 20); c.lineTo(h.x + 12, h.y - 20); c.lineTo(h.x + 6, h.y - 4); c.lineTo(h.x - 6, h.y - 4); c.closePath(); c.fill();
      c.strokeStyle = '#38bdf8'; c.lineWidth = 1.2; c.stroke();
      c.fillStyle = '#0f172a'; c.fillRect(h.x - 14, h.y - 28, 28, 4);
      c.fillStyle = '#38bdf8'; c.fillRect(h.x - 14, h.y - 28, 28 * hpPct, 4);
    } else if (h.type === 'drone') {
      c.save(); c.translate(h.x, h.y);
      const ang = Math.atan2(BASE_PT.y - h.y, BASE_PT.x - h.x);
      c.rotate(ang);
      c.fillStyle = '#ef4444'; c.beginPath(); c.moveTo(8, 0); c.lineTo(-6, -6); c.lineTo(-3, 0); c.lineTo(-6, 6); c.closePath(); c.fill();
      c.strokeStyle = '#fee2e2'; c.lineWidth = 1.2; c.stroke();
      glow(c, 0, 0, 10, '#ef4444', 0.6);
      c.restore();
    } else if (h.type === 'chrono_echo') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 10);
      c.strokeStyle = 'rgba(56,189,248,' + (0.4 + 0.4 * pulse) + ')';
      c.lineWidth = 2; c.setLineDash([4, 4]);
      c.beginPath(); c.arc(h.x, h.y, 14, 0, TAU); c.stroke(); c.setLineDash([]);
      c.fillStyle = 'rgba(56,189,248,0.2)'; c.beginPath(); c.arc(h.x, h.y, 14, 0, TAU); c.fill();
      c.fillStyle = '#38bdf8'; c.font = '700 9px ' + FONT; c.textAlign = 'center';
      c.fillText(Math.ceil(h.timer) + 's', h.x, h.y - 18);
    }
  }
}

function drawCasting(c, time) {
  if (!G.casting || !G.mouse.in) return;
  const mx = G.mouse.x, my = G.mouse.y;
  if (G.casting === 'orbital') {
    const rad = 95 * (hasPerk('orbital_salvo') ? 1.4 : 1.0);
    c.strokeStyle = '#f43f5e'; c.lineWidth = 2; c.setLineDash([8, 6]);
    c.beginPath(); c.arc(mx, my, rad, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(244,63,94,0.14)'; c.beginPath(); c.arc(mx, my, rad, 0, TAU); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(mx - 16, my); c.lineTo(mx + 16, my); c.moveTo(mx, my - 16); c.lineTo(mx, my + 16); c.stroke();
    c.fillStyle = '#f43f5e'; c.font = '700 12px ' + FONT; c.textAlign = 'center';
    c.fillText('ORBITAL IMPACT TARGET', mx, my - rad - 8);
  } else if (G.casting === 'overcharge') {
    c.strokeStyle = '#38bdf8'; c.lineWidth = 2; c.setLineDash([6, 5]);
    c.beginPath(); c.arc(mx, my, 40, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(56,189,248,0.15)'; c.beginPath(); c.arc(mx, my, 40, 0, TAU); c.fill();
    c.fillStyle = '#38bdf8'; c.font = '700 12px ' + FONT; c.textAlign = 'center';
    c.fillText('SELECT TOWER TO OVERCHARGE', mx, my - 48);
  } else if (G.casting === 'caltrops') {
    c.strokeStyle = '#e2a72e'; c.lineWidth = 2;
    c.fillStyle = 'rgba(226,167,46,0.2)';
    c.beginPath(); c.arc(mx, my, 34, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#e2a72e'; c.font = '700 12px ' + FONT; c.textAlign = 'center';
    c.fillText('DEPLOY NANITE CALTROPS ON ROAD', mx, my - 42);
  } else if (G.casting === 'minefield') {
    c.strokeStyle = '#f59e0b'; c.lineWidth = 2; c.setLineDash([5, 5]);
    c.beginPath(); c.arc(mx, my, 48, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(245,158,11,0.18)'; c.beginPath(); c.arc(mx, my, 48, 0, TAU); c.fill();
    c.fillStyle = '#f59e0b'; c.font = '700 12px ' + FONT; c.textAlign = 'center';
    c.fillText('DEPLOY 6 PROXIMITY MINES', mx, my - 54);
  } else if (G.casting === 'carpet_bomb') {
    c.strokeStyle = '#ef4444'; c.lineWidth = 2.5; c.setLineDash([8, 6]);
    c.beginPath(); c.arc(mx, my, 65, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(239,68,68,0.18)'; c.beginPath(); c.arc(mx, my, 65, 0, TAU); c.fill();
    c.fillStyle = '#ef4444'; c.font = '700 12px ' + FONT; c.textAlign = 'center';
    c.fillText('HEAVY CARPET BOMBING INBOUND', mx, my - 72);
  } else if (G.casting === 'swap_towers') {
    c.strokeStyle = '#38bdf8'; c.lineWidth = 2; c.setLineDash([4, 4]);
    c.beginPath(); c.arc(mx, my, 36, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#38bdf8'; c.font = '700 12px ' + FONT; c.textAlign = 'center';
    c.fillText(G.swapSource ? 'CLICK SECOND TOWER TO SWAP' : 'CLICK FIRST TOWER TO SWAP', mx, my - 44);
  } else if (G.casting === 'cryo_singularity') {
    c.strokeStyle = '#60a5fa'; c.lineWidth = 2; c.setLineDash([10, 6]);
    c.beginPath(); c.arc(mx, my, 120, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = 'rgba(96,165,250,0.14)'; c.beginPath(); c.arc(mx, my, 120, 0, TAU); c.fill();
    c.fillStyle = '#93c5fd'; c.font = '700 12px ' + FONT; c.textAlign = 'center';
    c.fillText('CRYO SINGULARITY (120px VORTEX)', mx, my - 128);
  } else if (G.casting === 'holo_beacon') {
    c.strokeStyle = '#38bdf8'; c.lineWidth = 2;
    c.fillStyle = 'rgba(56,189,248,0.2)';
    c.beginPath(); c.arc(mx, my, 28, 0, TAU); c.fill(); c.stroke();
    c.fillStyle = '#38bdf8'; c.font = '700 12px ' + FONT; c.textAlign = 'center';
    c.fillText('DEPLOY DECOY HOLO-BEACON (400 HP)', mx, my - 36);
  } else if (G.casting === 'cyber_hijack') {
    c.strokeStyle = '#a855f7'; c.lineWidth = 2; c.setLineDash([6, 4]);
    c.beginPath(); c.arc(mx, my, 42, 0, TAU); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#a855f7'; c.font = '700 12px ' + FONT; c.textAlign = 'center';
    c.fillText('TARGET HOSTILE TO CYBER-HIJACK', mx, my - 48);
  }
}

function render() {
  const c = ctx;
  c.setTransform(S, 0, 0, S, 0, 0);
  c.clearRect(0, 0, W, H);
  c.save();
  if (G.shake > 0.2) c.translate(rand(-1, 1) * G.shake, rand(-1, 1) * G.shake);
  c.drawImage(mapCanvas, 0, 0, W, H);
  const time = G.anim;
  drawFlow(c);
  drawBiomassCreep(c, time);
  drawLeylineNodes(c, time);
  drawFuelCells(c, time);
  drawSpawnBase(c);
  drawHazards(c, time);
  drawAtmosphericParticles(c, time);
  drawResonanceBeams(c, time);
  drawFieldAnomalies(c, time);
  drawSporeSpires(c, time);
  drawSeismicPillars(c, time);
  drawDropPods(c, time);
  drawCorpses(c, time);
  drawReclaimedMinions(c, time);
  drawNeuralSynapses(c, time);
  drawGhostEchoes(c, time);
  drawLogisticsConduits(c, time);
  drawMegastructures(c, time);
  drawTitanGrapple(c, time);
  // 9.0 Living Ecosystem Ground Systems
  drawEcologySoil(c, time);
  drawDestructibleCrags(c, time);
  drawBarricades(c, time);
  // 10.0 Crucible of Ascendancy Ground Systems
  drawSingularityPens(c, time);
  drawPhotonPrisms(c, time);
  drawMidasCoins(c, time);
  drawCatalystPylons(c, time);
  // 12.0 Sovereign Depth Systems
  drawTerraScars(c, time);
  drawHarmonicLattices(c, time);
  // 13.0 Visceral Resonance Battlefield Systems
  drawDebris(c, time);
  drawMoltenSlags(c, time);
  drawIncomingMortars(c, time);
  drawChronosSpear(c, time);
  // 14.0 The Omni-Resonance Matrix Battlefield Systems
  drawSteamClouds(c, time);
  drawBioGasClouds(c, time);
  drawCustomTowers(c, time);
  drawTetherBeam(c, time);
  drawCarriedTower(c, time);
  // 15.0 Apex Ascendant Battlefield Ground Systems
  drawChronoEchoes(c, time);
  drawGeomorphicFissures(c, time);
  drawZeroGravityFields(c, time);
  // 16.0 Adaptive Entropy Ground & Infiltration Systems
  drawFlankBreachIndicator(c, time);
  drawSyndicateSiphonRig(c, time);
  drawThermalMicroVortex(c, time);
  // 17.0 The Chrono-Tactical Singularity Battlefield Systems
  drawHostileProjectiles(c, time);
  drawLootParticles(c, time);
  drawHarmonicBeams(c, time);
  drawGhostEntities(c, time);
  // 18.0 The Cataclysmic Convergence Battlefield Systems
  drawMagmaFissures(c, time);
  drawCataclysmEffects(c, time);
  drawOmegaCrisisEntities(c, time);
  // 19.0 The Omni-Synthesis Crucible Battlefield Systems
  drawFluxConduits(c, time);
  drawOmniSynthesisVFX(c, time);
  // 20.0 The Transcendent Architecture Battlefield Systems
  drawSpatialFolds(c, time);
  drawParadoxGhostFleet(c, time);
  drawCraters(c, time);
  // 22.0 The Epoch Horizon Tectonic Chasms
  drawTectonicChasms(c, time);
  // 23.0 The Phoenix Protocol & Causal Failure Battlefield Relics
  drawCausalMonolith(c, time);
  drawCausalScars(c, time);
  // 24.0 The Living Biosphere Battlefield VFX & Geomorphic Nodes
  drawGeomorphicNodes(c, time);
  drawSymbioticBroodlings(c, time);
  drawSensorFlares(c, time);
  // 25.0 The Unified Emergent Crucible Battlefield VFX
  drawEmergentFieldVfx(c, time);
  // 26.0 The Topological Crucible Battlefield VFX
  drawTopologicalFieldVfx(c, time);
  // 29.0 The Chrono-Flux & Phase Symbiosis Battlefield VFX
  drawSymbiosisFieldVfx(c, time);
  // 30.0 The Alchemical Airburst & Phase Contagion Battlefield VFX
  drawAlchemicalFieldVfx(c, time);
  // 31.0 The Resonance Field & Kinetic Domino Battlefield VFX
  drawResonanceDominoFieldVfx(c, time);
  // 32.0 The Vector Intersection & Kinetic Shear Battlefield VFX
  drawHorizonFieldVfx(c, time);
  // 33.0 The Kinetic Impulse & Grid Flux Battlefield VFX
  drawContinuumFieldVfx(c, time);
  // 34.0 The Cross-Road Aperture & Structural Fracture Battlefield VFX
  drawAxiomFieldVfx(c, time);
  // 35.0 The Parasitic Inversion & Tier-Ladder Resonance Battlefield VFX
  drawEclipseFieldVfx(c, time);
  // 36.0 The Branch Dipole, Relay Quench & Crowd Compression Battlefield VFX
  drawArbitrageFieldVfx(c, time);

  // Tesla Overcharger conduits
  for (const t of G.towers) {
    if (t.type === 'tesla' && t.branch === 'A' && t.empT <= 0) {
      for (const o of G.towers) {
        if (o !== t && (o.x - t.x) ** 2 + (o.y - t.y) ** 2 <= (2.2 * TILE) ** 2) {
          c.strokeStyle = 'rgba(234,179,8,0.45)'; c.lineWidth = 1.8;
          c.beginPath(); c.moveTo(t.x, t.y); c.lineTo((t.x + o.x) / 2 + rand(-3, 3), (t.y + o.y) / 2 + rand(-3, 3)); c.lineTo(o.x, o.y); c.stroke();
        }
      }
    }
  }

  // 37.0 Resonance Vindicator Field VFX (Sky-Shear & Rubble Echo)
  if (typeof drawVindicatorFieldVfx === 'function') drawVindicatorFieldVfx(c, time);
  // 38.0 Conjunction Saboteur Field VFX (Hazard Fusion Links & Whip-Snap Arcs)
  if (typeof drawConjunctionFieldVfx === 'function') drawConjunctionFieldVfx(c, time);
  // 39.0 Thermoelectric Sovereign Field VFX (Seebeck Gradient & Optical Cavities)
  if (typeof drawSovereignFieldVfx === 'function') drawSovereignFieldVfx(c, time);
  // 40.0 Aether Conductor Field VFX (Lattice Plucks, Phase-Swap Wakes & Pheromone Flares)
  if (typeof drawAetherFieldVfx === 'function') drawAetherFieldVfx(c, time);
  // 41.0 Continuum Warden Field VFX (Portal Slings, Cloud Chain Links & Temporal Echo Rings)
  if (typeof drawWardenFieldVfx === 'function') drawWardenFieldVfx(c, time);

  // placement / hover / selection / casting
  if (G.casting) {
    drawCasting(c, time);
  } else if (G.hover) {
    const { c: hc, r: hr } = G.hover, x = hc * TILE, y = hr * TILE;
    if (G.placingMegastructure && typeof canPlaceMegastructure === 'function' && typeof MEGASTRUCTURE_CONFIG !== 'undefined' && MEGASTRUCTURE_CONFIG[G.placingMegastructure]) {
      const conf = MEGASTRUCTURE_CONFIG[G.placingMegastructure];
      const ok = canPlaceMegastructure(hc, hr, G.placingMegastructure);
      const mw = 2 * TILE, mh = 2 * TILE;
      c.fillStyle = ok ? 'rgba(56,189,248,0.2)' : 'rgba(244,63,94,0.25)';
      c.fillRect(x + 1, y + 1, mw - 2, mh - 2);
      c.strokeStyle = ok ? conf.color : '#f43f5e';
      c.lineWidth = 2.5;
      c.strokeRect(x + 2, y + 2, mw - 4, mh - 4);
      c.font = '800 11px ' + FONT;
      c.fillStyle = ok ? conf.color : '#f43f5e';
      c.textAlign = 'center';
      c.fillText((ok ? 'VALID 2x2 SECTOR' : 'BLOCKED SECTOR'), x + mw / 2, y + mh / 2 + 4);
    } else if (G.placingBarricade) {
      const isRoad = typeof pathTile !== 'undefined' && pathTile[hr] && pathTile[hr][hc];
      const hasBar = G.barricades && G.barricades.some(b => b.c === hc && b.r === hr);
      const ok = isRoad && !hasBar;
      const bCost = typeof DESTRUCTIBLE_TERRAIN_CONFIG !== 'undefined' ? DESTRUCTIBLE_TERRAIN_CONFIG.barricadeCost : 40;
      const afford = G.gold >= bCost, good = ok && afford;
      c.fillStyle = good ? 'rgba(56,189,248,0.22)' : 'rgba(244,63,94,0.25)';
      c.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
      c.strokeStyle = good ? '#38bdf8' : '#f43f5e';
      c.lineWidth = 2;
      c.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
      c.font = '800 10px ' + FONT;
      c.fillStyle = good ? '#38bdf8' : '#f43f5e';
      c.textAlign = 'center';
      c.fillText(ok ? (afford ? 'PLACE BARRICADE (40G)' : 'NEED 40G') : 'ROAD ONLY', x + TILE / 2, y + TILE / 2 + 4);
    } else if (G.placingPrism) {
      const ok = typeof canPlacePrism === 'function' && canPlacePrism(hc, hr);
      const afford = G.gold >= 60, good = ok && afford;
      c.fillStyle = good ? 'rgba(56,189,248,0.22)' : 'rgba(244,63,94,0.25)';
      c.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
      c.strokeStyle = good ? '#38bdf8' : '#f43f5e';
      c.lineWidth = 2;
      c.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
      c.font = '800 10px ' + FONT;
      c.fillStyle = good ? '#38bdf8' : '#f43f5e';
      c.textAlign = 'center';
      c.fillText(ok ? (afford ? 'PLACE PRISM (60G)' : 'NEED 60G') : 'GROUND ONLY', x + TILE / 2, y + TILE / 2 + 4);
    } else if (G.placing) {
      const def = TD[G.placing];
      const cost = typeof getTowerCost === 'function' ? getTowerCost(G.placing) : def.cost;
      const fuelCellBlocked = G.fuelCells && G.fuelCells.some(fc => !fc.dead && fc.c === hc && fc.row === hr);
      const ok = !pathTile[hr][hc] && !G.grid[hr][hc] && !fuelCellBlocked;
      const afford = G.gold >= cost, good = ok && afford;
      c.fillStyle = good ? 'rgba(52,211,153,0.16)' : 'rgba(244,63,94,0.2)'; c.fillRect(x + 1, y + 1, TILE - 2, TILE - 2);
      c.strokeStyle = good ? '#34d399' : '#f43f5e'; c.lineWidth = 2; c.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
      const rg = def.tiers[0].range * (hasPerk('targeting_matrix') ? 1.15 : 1) * TILE, cx = x + TILE / 2, cy = y + TILE / 2;
      c.fillStyle = good ? 'rgba(52,211,153,0.07)' : 'rgba(244,63,94,0.07)'; c.strokeStyle = good ? 'rgba(52,211,153,0.6)' : 'rgba(244,63,94,0.5)';
      c.lineWidth = 1.5; c.setLineDash([6, 5]); c.beginPath(); if (!G.activeContract || G.activeContract !== 'blind_fire') { c.arc(cx, cy, rg, 0, TAU); c.fill(); c.stroke(); } c.setLineDash([]);
      if (ok) { c.globalAlpha = 0.65; drawTowerSprite(c, G.placing, 0, { x: cx, y: cy, angle: -Math.PI / 4, spin: time, charge: 1 }, time); c.globalAlpha = 1; }
    } else if (G.grid[hr][hc] && G.grid[hr][hc] !== G.sel) {
      const t = G.grid[hr][hc], rg = getTierData(t).range * (hasPerk('targeting_matrix') ? 1.15 : 1) * TILE;
      c.strokeStyle = 'rgba(148,163,184,0.45)'; c.lineWidth = 1.5; c.setLineDash([4, 5]); c.beginPath(); c.arc(t.x, t.y, rg, 0, TAU); c.stroke(); c.setLineDash([]);
    } else if (!G.grid[hr][hc] && !pathTile[hr][hc]) {
      c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 1; c.strokeRect(x + 2, y + 2, TILE - 4, TILE - 4);
    }
  }
  if (G.sel && (!G.activeContract || G.activeContract !== 'blind_fire')) {
    const t = G.sel;
    if (t.type && TD[t.type]) {
      const def = TD[t.type], rg = getTierData(t).range * (hasPerk('targeting_matrix') ? 1.15 : 1) * TILE;
      c.fillStyle = 'rgba(255,255,255,0.045)'; c.strokeStyle = t.branch ? def.branches[t.branch].color : def.color; c.lineWidth = 1.5; c.setLineDash([8, 6]);
      c.beginPath(); c.arc(t.x, t.y, rg, 0, TAU); c.fill(); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#fff'; c.lineWidth = 2; rr(c, t.x - 28, t.y - 28, 56, 56, 10); c.stroke();
    } else if (typeof MEGASTRUCTURE_CONFIG !== 'undefined' && MEGASTRUCTURE_CONFIG[t.type]) {
      const conf = MEGASTRUCTURE_CONFIG[t.type];
      const rad = conf.beamRadius || conf.quakeRadius || 180;
      c.fillStyle = conf.color + '15'; c.strokeStyle = conf.color; c.lineWidth = 1.5; c.setLineDash([8, 6]);
      c.beginPath(); c.arc(t.x, t.y, rad, 0, TAU); c.fill(); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#fff'; c.lineWidth = 2; rr(c, t.x - 48, t.y - 48, 96, 96, 12); c.stroke();
    } else if (t.hp !== undefined && t.c !== undefined && t.roadC === undefined) {
      c.strokeStyle = '#38bdf8'; c.lineWidth = 2; rr(c, t.x - 24, t.y - 24, 48, 48, 8); c.stroke();
    } else if (t.type === 'photon_prism') {
      c.strokeStyle = '#38bdf8'; c.lineWidth = 2; rr(c, t.x - 24, t.y - 24, 48, 48, 8); c.stroke();
    }
  }
  for (const t of G.towers) drawTowerSprite(c, t.type, t.tier, t, time);
  drawTowerHeatGauges(c, time);
  drawChimeraAuras(c, time);
  for (const e of G.enemies) if (e.type !== 'boss' && e.x > -30) drawEnemy(c, e, time);
  for (const e of G.enemies) if (e.type === 'boss' && e.x > -40) { drawEnemy(c, e, time); drawBossAnatomicalParts(c, e, time); }
  for (const e of G.enemies) if (e.x > -10) drawBars(c, e);
  drawSyndicateGunship(c, time);
  drawTitanMech(c, time);
  drawDreadnoughtStrike(c, time);
  drawNemesisBosses(c, time);
  drawFinisherPrompt(c, time);
  // plasma shells (with 25.0 in-flight mutation coloring)
  for (const p of G.proj) {
    const glowCol = p.cryoInfused ? '#67e8f9' : (p.slingshot ? '#a855f7' : '#fb923c');
    const coreCol = p.cryoInfused ? '#ecfeff' : (p.slingshot ? '#f3e8ff' : '#fff7ed');
    glow(c, p.x, p.y, p.slingshot ? 16 : 13, glowCol, 0.9);
    c.fillStyle = coreCol; c.beginPath(); c.arc(p.x, p.y, p.slingshot ? 4.5 : 3.8, 0, TAU); c.fill();
  }
  drawFx(c);
  c.globalCompositeOperation = 'lighter';
  for (const p of partPool.items) {
    if (!p.active) continue;
    c.globalAlpha = clamp(p.life / p.max, 0, 1); c.fillStyle = p.color;
    if (p.round) { c.beginPath(); c.arc(p.x, p.y, p.size * 0.6, 0, TAU); c.fill(); }
    else c.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
  }
  c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.textAlign = 'center'; c.lineJoin = 'round';
  for (const t of textPool.items) {
    if (!t.active) continue;
    c.globalAlpha = clamp(t.life / t.max * 1.6, 0, 1);
    c.font = '800 ' + t.size + 'px ' + FONT;
    c.lineWidth = 3; c.strokeStyle = 'rgba(2,6,14,0.85)'; c.strokeText(t.text, t.x, t.y);
    c.fillStyle = t.color; c.fillText(t.text, t.x, t.y);
  }
  c.globalAlpha = 1;
  c.restore();
  if (G.dmgFlash > 0) {
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
    g.addColorStop(0, 'rgba(225,29,72,0)'); g.addColorStop(1, 'rgba(225,29,72,' + (G.dmgFlash * 0.4) + ')');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  // Golden Adrenaline Rush Screen Glow (4.0)
  if (G.adrenalineT > 0) {
    const aPulse = 0.5 + 0.5 * Math.sin(time * 8);
    c.save();
    c.strokeStyle = 'rgba(251,191,36,' + (0.35 + 0.25 * aPulse) + ')';
    c.lineWidth = 6;
    c.strokeRect(3, 3, W - 6, H - 6);
    c.restore();
  }
  // Core Overload Hyper-Drive Screen Glow (4.0)
  if (G.overloadT > 0) {
    const oPulse = 0.5 + 0.5 * Math.sin(time * 15);
    c.save();
    c.strokeStyle = 'rgba(244,63,94,' + (0.45 + 0.35 * oPulse) + ')';
    c.lineWidth = 8;
    c.strokeRect(4, 4, W - 8, H - 8);
    c.restore();
  }
  // Meltdown Brownout Flicker
  if (G.meltdownT > 0 && Math.random() < 0.2) {
    c.fillStyle = 'rgba(251,113,133,0.08)';
    c.fillRect(0, 0, W, H);
  }
  // 6.0 Chrono Ripple & Paradox Glitch
  drawChronoRipple(c, time);
  // 7.0 Titan Mech Cockpit Visor HUD
  drawMechHUD(c);
  // 9.0 Micro-Climate Atmospheric Weather Atmosphere
  drawWeatherAtmosphere(c, time);
  // 10.0 Crucible of Ascendancy Post-Processing & HUD Overlays
  drawEnigmaBossAura(c, time);
  drawBulletTimeMatrix(c, time);
  drawCrucibleGambitBadge(c, time);
  drawChaosIncursionHUD(c, time);
  // 13.0 Visceral Resonance Overlays & HUDs
  drawHarmonicCadenceVfx(c, time);
  drawCitadelAegisVfx(c, time);
  drawMechRadioHUD(c, time);
  drawKillStreakHUD(c, time);
  // 15.0 Apex Adrenaline Overdrive HUD
  drawAdrenalineHeatBorder(c, time);
  // 16.0 Tactical Versatility Meter (TVM) HUD
  drawTacticalVersatilityMeter(c, time);
  // 17.0 Temporal Paradox Continuum HUD
  drawTemporalParadoxHUD(c, time);
  // 18.0 Omega Crisis HUD & Triumph Overdrive Overlay
  drawOmegaCrisisHUD(c, time);
  drawCrisisTriumph(c, time);
  // 19.0 Adaptive Phylogeny Matrix HUD
  drawPhylogenyHUD(c, time);
  // 20.0 Epigenetic Swarm & Stance HUD
  drawEpigeneticHUD(c, time);
  drawMechStanceHUD(c, time);
  // 21.0 Maestro Director HUD & Dynamic Vignette
  drawMaestroDirectorHUD(c, time);
  drawDynamicPacingVignette(c, time);
  // 22.0 Epoch Horizon Atmosphere, Battlefield VFX & HUD
  drawOrbitalIonLance(c, time);
  drawEtherVoidAura(c, time);
  drawEpochAtmosphere(c, time);
  drawEpochHUD(c, time);
  // 23.0 The Phoenix Protocol & Causal Failure Standoff and Blackbox HUD
  drawPhoenixStandoffHUD(c, time);
  drawBlackboxForensicsOverlay(c, time);
  // 24.0 The Living Biosphere Spore Fog & Biosphere HUD
  drawSporeFogOverlay(c, time);
  drawBiosphereHUD(c, time);
  // 25.0 The Unified Emergent Crucible Telemetry HUD & Discovery Pill
  drawEmergentCrucibleHUD(c, time);
  // 26.0 The Topological Crucible Compact Status Pill
  drawTopologicalHUD(c, time);
  // 29.0 The Chrono-Flux & Phase Symbiosis Compact Cascade Pill
  drawSymbiosisHUD(c, time);
  // 30.0 The Alchemical Airburst & Phase Contagion Compact Pill
  drawAlchemicalHUD(c, time);
  // 31.0 The Resonance Field & Kinetic Domino Compact Pill
  drawResonanceDominoHUD(c, time);
  // 32.0 The Vector Intersection & Kinetic Shear Compact Pill
  drawHorizonHUD(c, time);
  // 33.0 The Kinetic Impulse & Grid Flux Compact Pill
  drawContinuumHUD(c, time);
  // 34.0 The Cross-Road Aperture & Structural Fracture Compact Pill
  drawAxiomHUD(c, time);
  // 35.0 The Parasitic Inversion & Tier-Ladder Resonance Compact Pill
  drawEclipseHUD(c, time);
  // 36.0 The Branch Dipole, Relay Quench & Crowd Compression Compact Pill
  drawArbitrageHUD(c, time);

  // 37.0 Resonance Vindicator Diegetic HUD
  if (typeof drawVindicatorHUD === 'function') drawVindicatorHUD(c);
  // 38.0 Conjunction Saboteur Diegetic HUD
  if (typeof drawConjunctionHUD === 'function') drawConjunctionHUD(c);
  // 39.0 Thermoelectric Sovereign Diegetic HUD
  if (typeof drawSovereignHUD === 'function') drawSovereignHUD(c);
  // 40.0 Aether Conductor Diegetic HUD
  if (typeof drawAetherHUD === 'function') drawAetherHUD(c);
  // 41.0 Continuum Warden Diegetic HUD
  if (typeof drawWardenHUD === 'function') drawWardenHUD(c);

  if (G.banner) {
    const b = G.banner, a = clamp(Math.min(b.t, b.max - b.t) * 3, 0, 1), by = H * 0.3, bh = b.sub ? 92 : 66;
    c.save(); c.globalAlpha = a; c.textAlign = 'center';
    c.fillStyle = 'rgba(8,10,12,0.84)'; c.fillRect(0, by - 46, W, bh);
    c.fillStyle = b.color; c.fillRect(0, by - 46, W, 3); c.fillRect(0, by - 46 + bh - 3, W, 3);
    try { c.letterSpacing = '5px'; } catch (er) { }
    c.font = '700 40px ' + FONT; c.fillStyle = '#e9eef1'; c.fillText(b.text, W / 2, by + 2);
    try { c.letterSpacing = '1px'; } catch (er) { }
    if (b.sub) { c.font = '600 14px ' + FONT; c.fillStyle = '#9fb0ba'; c.fillText(b.sub, W / 2, by + 26); }
    try { c.letterSpacing = '0px'; } catch (er) { }
    c.restore();
  }
  if (G.state === 'prep' && G.wave === 0) {
    c.save(); c.textAlign = 'center';
    const bY = 20, bW = 540, bH = 34;
    c.fillStyle = 'rgba(8,12,18,0.85)';
    c.fillRect(W / 2 - bW / 2, bY, bW, bH);
    c.strokeStyle = '#e2a72e';
    c.lineWidth = 1;
    c.strokeRect(W / 2 - bW / 2, bY, bW, bH);
    c.fillStyle = '#e2a72e';
    c.fillRect(W / 2 - bW / 2, bY, 4, bH);
    c.font = '700 14px ' + FONT;
    c.fillStyle = '#f1f5f9';
    c.fillText('Build defenses around the conduit, then press SPACE to launch Wave 1', W / 2 + 2, bY + 22);
    c.restore();
  }
  if (G.paused && (G.state === 'prep' || G.state === 'active')) {
    c.fillStyle = 'rgba(4,8,18,0.55)'; c.fillRect(0, 0, W, H);
    c.textAlign = 'center'; c.fillStyle = '#fff'; c.font = '900 44px ' + FONT; c.fillText('PAUSED', W / 2, H / 2 - 4);
    c.font = '600 15px ' + FONT; c.fillStyle = '#9fb0d8'; c.fillText('Press P or the pause button to resume', W / 2, H / 2 + 26);
  }
}

function drawFieldAnomalies(c, time) {
  if (!G || !G.anomalies) return;
  for (const an of G.anomalies) {
    if (an.type === 'supply_drop') {
      glow(c, an.x, an.y, 22, '#fbbf24', 0.6 + 0.3 * Math.sin(time * 6));
      c.fillStyle = '#1e293b'; c.strokeStyle = '#fbbf24'; c.lineWidth = 2;
      rr(c, an.x - 14, an.y - 14, 28, 28, 4); c.fill(); c.stroke();
      c.fillStyle = '#fbbf24';
      c.fillRect(an.x - 2, an.y - 8, 4, 16);
      c.fillRect(an.x - 8, an.y - 2, 16, 4);
      const hpPct = clamp(an.hp / an.maxHp, 0, 1);
      c.fillStyle = 'rgba(0,0,0,0.75)'; c.fillRect(an.x - 16, an.y - 22, 32, 5);
      c.fillStyle = '#fbbf24'; c.fillRect(an.x - 15, an.y - 21, 30 * hpPct, 3);
    } else if (an.type === 'ion_thunderstrike') {
      c.save(); c.translate(an.x, an.y); c.rotate(time * 3);
      c.strokeStyle = '#38bdf8'; c.lineWidth = 2; c.setLineDash([8, 6]);
      c.beginPath(); c.arc(0, 0, an.r, 0, TAU); c.stroke();
      c.beginPath(); c.moveTo(-an.r - 8, 0); c.lineTo(an.r + 8, 0); c.stroke();
      c.beginPath(); c.moveTo(0, -an.r - 8); c.lineTo(0, an.r + 8); c.stroke();
      c.restore();
      c.fillStyle = '#38bdf8'; c.font = '800 11px ' + FONT; c.textAlign = 'center';
      c.fillText('ION STRIKE: ' + an.life.toFixed(1) + 's', an.x, an.y - an.r - 10);
    } else if (an.type === 'smuggler_drone') {
      glow(c, an.x, an.y, 20, '#c084fc', 0.7);
      c.fillStyle = '#2e1065'; c.strokeStyle = '#c084fc'; c.lineWidth = 2;
      rr(c, an.x - 14, an.y - 8, 28, 16, 4); c.fill(); c.stroke();
      for (const rx of [-12, 12]) {
        for (const ry of [-8, 8]) {
          c.fillStyle = '#38bdf8'; c.beginPath(); c.arc(an.x + rx, an.y + ry, 3, 0, TAU); c.fill();
        }
      }
      c.fillStyle = '#fde047'; c.beginPath(); c.arc(an.x, an.y, 3, 0, TAU); c.fill();
      c.fillStyle = '#e9d5ff'; c.font = '800 9.5px ' + FONT; c.textAlign = 'center';
      c.fillText('SMUGGLER [CLICK]', an.x, an.y - 12);
    } else if (an.type === 'chrono_rift') {
      c.save(); c.translate(an.x, an.y); c.rotate(-time * 4);
      glow(c, 0, 0, an.r, '#818cf8', 0.7);
      c.strokeStyle = '#818cf8'; c.lineWidth = 2.5; c.setLineDash([10, 8]);
      c.beginPath(); c.arc(0, 0, an.r, 0, TAU); c.stroke();
      c.strokeStyle = '#c084fc'; c.lineWidth = 1.5;
      c.beginPath(); c.arc(0, 0, an.r * 0.6, 0, TAU); c.stroke();
      c.restore();
    }
  }
}

/* ============================================================
   BASTION TD 5.0 DEEP SYNERGY CANVAS RENDERING
   ============================================================ */

function drawBiomassCreep(c, time) {
  if (!G || !G.creep) return;
  c.save();
  for (const key in G.creep) {
    const [row, col] = key.split(',').map(Number);
    const x = col * TILE, y = row * TILE;
    const pulse = 0.6 + 0.4 * Math.sin(time * 3 + col * 1.5 + row * 2);
    c.fillStyle = 'rgba(63, 98, 18, 0.45)';
    c.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
    c.strokeStyle = '#84cc16';
    c.lineWidth = 1.5;
    c.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);

    c.fillStyle = '#a3e635';
    c.globalAlpha = pulse * 0.8;
    c.beginPath();
    c.arc(x + 16, y + 16, 3.5, 0, TAU);
    c.arc(x + 44, y + 42, 4, 0, TAU);
    c.arc(x + 42, y + 18, 3, 0, TAU);
    c.arc(x + 18, y + 44, 3, 0, TAU);
    c.fill();
    c.globalAlpha = 1.0;
  }
  c.restore();
}

function drawResonanceBeams(c, time) {
  if (!G || !G.resonanceLines || G.resonanceLines.length === 0) return;
  const isWide = typeof hasMatrixProtocol === 'function' && hasMatrixProtocol('prism_beam_width');
  const baseW = isWide ? 4.5 : 2.5;

  c.save();
  for (const l of G.resonanceLines) {
    const col = (l.conf && l.conf.color) || '#38bdf8';
    const pulse = 0.7 + 0.3 * Math.sin(time * 8 + l.x1);

    c.strokeStyle = col;
    c.globalAlpha = 0.35 * pulse;
    c.lineWidth = baseW * 3.5;
    c.beginPath();
    c.moveTo(l.x1, l.y1);
    c.lineTo(l.x2, l.y2);
    c.stroke();

    c.globalAlpha = 0.95;
    c.lineWidth = baseW;
    c.beginPath();
    c.moveTo(l.x1, l.y1);
    c.lineTo(l.x2, l.y2);
    c.stroke();

    const tProg = (time * 1.8) % 1.0;
    const sparkX = lerp(l.x1, l.x2, tProg);
    const sparkY = lerp(l.y1, l.y2, tProg);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(sparkX, sparkY, baseW * 1.4, 0, TAU);
    c.fill();
  }
  c.restore();
}

function drawSporeSpires(c, time) {
  if (!G || !G.sporeSpires) return;
  for (const sp of G.sporeSpires) {
    if (sp.dead) continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 5 + sp.x);
    glow(c, sp.x, sp.y, 24, '#84cc16', 0.6 * pulse);
    c.fillStyle = '#365314';
    c.strokeStyle = '#a3e635';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(sp.x - 14, sp.y + 16);
    c.lineTo(sp.x, sp.y - 18);
    c.lineTo(sp.x + 14, sp.y + 16);
    c.closePath();
    c.fill(); c.stroke();

    c.fillStyle = '#84cc16';
    c.beginPath();
    c.arc(sp.x, sp.y - 10, 6 + 2 * pulse, 0, TAU);
    c.fill();

    const hpPct = clamp(sp.hp / sp.maxHp, 0, 1);
    c.fillStyle = 'rgba(0,0,0,0.7)';
    c.fillRect(sp.x - 16, sp.y - 28, 32, 5);
    c.fillStyle = '#84cc16';
    c.fillRect(sp.x - 15, sp.y - 27, 30 * hpPct, 3);
  }
}

function drawSeismicPillars(c, time) {
  if (!G || !G.seismicPillars) return;
  for (const p of G.seismicPillars) {
    if (p.hp <= 0) continue;
    c.fillStyle = '#44403c';
    c.strokeStyle = '#a8a29e';
    c.lineWidth = 2;
    rr(c, p.x - 14, p.y - 18, 28, 36, 4);
    c.fill(); c.stroke();

    c.strokeStyle = '#f59e0b';
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(p.x - 6, p.y - 10);
    c.lineTo(p.x + 4, p.y);
    c.lineTo(p.x - 2, p.y + 12);
    c.stroke();

    const hpPct = clamp(p.hp / p.maxHp, 0, 1);
    c.fillStyle = 'rgba(0,0,0,0.75)';
    c.fillRect(p.x - 16, p.y - 27, 32, 5);
    c.fillStyle = '#f59e0b';
    c.fillRect(p.x - 15, p.y - 26, 30 * hpPct, 3);
  }
}

function drawTowerHeatGauges(c, time) {
  if (!G || !G.towers) return;
  for (const t of G.towers) {
    if (t.type === 'relay') continue;
    const heat = t.heat || 0;
    if (heat < 15) continue;
    const maxH = typeof THERMAL_CONFIG !== 'undefined' ? THERMAL_CONFIG.maxHeat : 100;
    const pct = clamp(heat / maxH, 0, 1);
    const col = pct >= 1 ? '#ef4444' : (pct >= 0.75 ? '#f97316' : '#f59e0b');

    c.fillStyle = 'rgba(15, 23, 42, 0.85)';
    c.fillRect(t.x - 16, t.y + 20, 32, 4);
    c.fillStyle = col;
    c.fillRect(t.x - 15, t.y + 21, 30 * pct, 2);

    if (pct >= 1) {
      const flash = 0.5 + 0.5 * Math.sin(time * 12);
      c.fillStyle = 'rgba(239, 68, 68, ' + (0.4 * flash) + ')';
      c.beginPath();
      c.arc(t.x, t.y, 26, 0, TAU);
      c.fill();
    }
  }
}

/* ============================================================
   BASTION TD 6.0 THE LIVING PARADOX CANVAS RENDERING
   ============================================================ */

function drawCorpses(c, time) {
  if (!G || !G.corpses || G.corpses.length === 0) return;
  c.save();
  for (let i = 0; i < G.corpses.length; i++) {
    const cp = G.corpses[i];
    const k = clamp(cp.life / cp.maxLife, 0, 1);
    const pulse = 0.5 + 0.5 * Math.sin(time * 6 + cp.x);

    // Green nanite decay ring
    c.strokeStyle = 'rgba(34, 197, 94, ' + (0.45 * k * pulse) + ')';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(cp.x, cp.y, 16 + 4 * pulse, 0, TAU);
    c.stroke();

    // Alien carcass body
    c.fillStyle = 'rgba(30, 41, 59, ' + (0.85 * k) + ')';
    c.strokeStyle = 'rgba(71, 85, 105, ' + (0.95 * k) + ')';
    c.lineWidth = 1.5;
    c.beginPath();
    c.ellipse(cp.x, cp.y, 12, 7, Math.PI / 4, 0, TAU);
    c.fill();
    c.stroke();

    // Nanite bio-luminescence
    c.fillStyle = 'rgba(34, 197, 94, ' + (0.85 * k * pulse) + ')';
    c.beginPath();
    c.arc(cp.x - 3, cp.y - 2, 2.5, 0, TAU);
    c.arc(cp.x + 3, cp.y + 2, 2, 0, TAU);
    c.fill();

    // Interactive prompt or Frozen Ice-Tomb Prism Crystal
    if (cp.frozenTomb) {
      const crystalR = Math.max(16, (cp.r || 14) + 4);
      c.fillStyle = 'rgba(103, 232, 249, ' + (0.28 + 0.12 * pulse) + ')';
      c.strokeStyle = '#67e8f9';
      c.lineWidth = 2;
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * TAU + Math.PI / 6;
        const px = cp.x + Math.cos(ang) * crystalR;
        const py = cp.y + Math.sin(ang) * (crystalR * 0.85);
        if (k === 0) c.moveTo(px, py);
        else c.lineTo(px, py);
      }
      c.closePath();
      c.fill();
      c.stroke();
      c.fillStyle = '#e0f2fe';
      c.font = '700 8.5px ' + FONT;
      c.textAlign = 'center';
      c.fillText('❄ ICE-TOMB PRISM', cp.x, cp.y + 18);
    } else {
      c.fillStyle = '#38bdf8';
      c.font = '700 8.5px ' + FONT;
      c.textAlign = 'center';
      c.fillText('SIPHON [CLICK] / CRUSH [MECH]', cp.x, cp.y + 16);
    }
  }
  c.restore();
}

function drawReclaimedMinions(c, time) {
  if (!G || !G.reclaimedMinions || G.reclaimedMinions.length === 0) return;
  c.save();
  for (const m of G.reclaimedMinions) {
    if (m.type === 'colossus') {
      // Cyber-organic Colossus Bastion barrier
      const hpPct = clamp(m.hp / m.maxHp, 0, 1);
      c.fillStyle = '#1e293b';
      c.strokeStyle = '#22c55e';
      c.lineWidth = 2.5;
      rr(c, m.x - 14, m.y - 14, 28, 28, 6);
      c.fill();
      c.stroke();

      // Armor plating cross
      c.fillStyle = '#334155';
      c.fillRect(m.x - 10, m.y - 4, 20, 8);
      c.fillRect(m.x - 4, m.y - 10, 8, 20);

      // Nanite core
      c.fillStyle = '#4ade80';
      c.beginPath();
      c.arc(m.x, m.y, 4, 0, TAU);
      c.fill();

      // Colossus HP Bar
      c.fillStyle = 'rgba(0,0,0,0.8)';
      c.fillRect(m.x - 16, m.y - 22, 32, 5);
      c.fillStyle = '#22c55e';
      c.fillRect(m.x - 15, m.y - 21, 30 * hpPct, 3);

      c.fillStyle = '#86efac';
      c.font = '800 8px ' + FONT;
      c.textAlign = 'center';
      c.fillText('COLOSSUS', m.x, m.y - 25);
    } else if (m.type === 'hive') {
      // Nanite Drone Hive
      c.fillStyle = '#0f172a';
      c.strokeStyle = '#06b6d4';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(m.x, m.y, 12, 0, TAU);
      c.fill();
      c.stroke();

      // Orbiting Drones
      const dCount = m.drones || 3;
      for (let i = 0; i < dCount; i++) {
        const ang = time * 4 + (i * TAU / dCount);
        const dx = m.x + Math.cos(ang) * 20;
        const dy = m.y + Math.sin(ang) * 20;
        c.fillStyle = '#38bdf8';
        c.beginPath();
        c.arc(dx, dy, 3, 0, TAU);
        c.fill();
      }

      c.fillStyle = '#67e8f9';
      c.font = '800 8px ' + FONT;
      c.textAlign = 'center';
      c.fillText('HIVE (' + dCount + ')', m.x, m.y - 16);
    } else if (m.type === 'bio_shield') {
      // Bio-Shield Emitter Dome
      const pulse = 0.5 + 0.5 * Math.sin(time * 5);
      c.strokeStyle = 'rgba(168, 85, 247, ' + (0.5 + 0.3 * pulse) + ')';
      c.lineWidth = 2;
      c.setLineDash([6, 4]);
      c.beginPath();
      c.arc(m.x, m.y, m.r || 110, 0, TAU);
      c.stroke();
      c.setLineDash([]);

      c.fillStyle = '#2e1065';
      c.strokeStyle = '#a855f7';
      c.lineWidth = 2;
      rr(c, m.x - 10, m.y - 10, 20, 20, 4);
      c.fill();
      c.stroke();

      c.fillStyle = '#c084fc';
      c.font = '800 8px ' + FONT;
      c.textAlign = 'center';
      c.fillText('CLEANSE DOME', m.x, m.y - 14);
    }
  }
  c.restore();
}

function drawNeuralSynapses(c, time) {
  if (!G || !G.synapses || G.synapses.length === 0) return;
  c.save();
  for (const syn of G.synapses) {
    const t1 = G.towers.find(t => t.id === syn.t1Id);
    const t2 = G.towers.find(t => t.id === syn.t2Id);
    if (!t1 || !t2) continue;

    // Glowing double-helix sine wave
    const dx = t2.x - t1.x;
    const dy = t2.y - t1.y;
    const dist = Math.hypot(dx, dy);
    if (dist <= 0) continue;
    const nx = -dy / dist;
    const ny = dx / dist;

    // Strand 1 (Neon Pink/Magenta)
    c.strokeStyle = 'rgba(236, 72, 153, 0.75)';
    c.lineWidth = 2;
    c.beginPath();
    for (let step = 0; step <= 20; step++) {
      const frac = step / 20;
      const wave = Math.sin(frac * TAU * 2 - time * 6) * 5;
      const px = t1.x + dx * frac + nx * wave;
      const py = t1.y + dy * frac + ny * wave;
      if (step === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();

    // Strand 2 (Electric Cyan / Purple)
    c.strokeStyle = 'rgba(168, 85, 247, 0.75)';
    c.lineWidth = 2;
    c.beginPath();
    for (let step = 0; step <= 20; step++) {
      const frac = step / 20;
      const wave = -Math.sin(frac * TAU * 2 - time * 6) * 5;
      const px = t1.x + dx * frac + nx * wave;
      const py = t1.y + dy * frac + ny * wave;
      if (step === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.stroke();

    // Central Synapse Core Node
    const mx = (t1.x + t2.x) / 2;
    const my = (t1.y + t2.y) / 2;
    c.fillStyle = '#ec4899';
    c.beginPath();
    c.arc(mx, my, 4.5, 0, TAU);
    c.fill();
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(mx, my, 2, 0, TAU);
    c.fill();

    // Synapse Label
    const synConf = (typeof NEURAL_SYNAPSE_CONFIG !== 'undefined' && NEURAL_SYNAPSE_CONFIG.pairs[syn.pairKey]) ? NEURAL_SYNAPSE_CONFIG.pairs[syn.pairKey] : null;
    const label = synConf ? synConf.name : 'SYNAPSE';
    c.fillStyle = '#f472b6';
    c.font = '800 8px ' + FONT;
    c.textAlign = 'center';
    c.fillText(label, mx, my - 9);
  }
  c.restore();
}

function drawGhostEchoes(c, time) {
  if (!G || !G.ghostEchoes || G.ghostEchoes.length === 0) return;
  c.save();
  for (const ge of G.ghostEchoes) {
    const alphaPulse = 0.45 + 0.25 * Math.sin(time * 10 + ge.x);
    c.globalAlpha = alphaPulse;

    // Cyan holographic base ring
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 2;
    c.setLineDash([4, 4]);
    c.beginPath();
    c.arc(ge.x, ge.y, 22, 0, TAU);
    c.stroke();
    c.setLineDash([]);

    // Translucent tower silhouette
    drawTowerSprite(c, ge.type, ge.tier, { x: ge.x, y: ge.y, angle: ge.angle, spin: time * 2, charge: 1 }, time);

    // Cyan scanline overlay
    c.fillStyle = 'rgba(56, 189, 248, 0.25)';
    c.fillRect(ge.x - 18, ge.y - 18, 36, 36);

    // Label & Time remaining
    c.fillStyle = '#38bdf8';
    c.font = '800 8.5px ' + FONT;
    c.textAlign = 'center';
    c.fillText('GHOST ECHO: ' + ge.life.toFixed(1) + 's', ge.x, ge.y - 25);
  }
  c.restore();
}

function drawSyndicateGunship(c, time) {
  if (!G || !G.syndicateGunship || !G.syndicateGunship.active) return;
  const sg = G.syndicateGunship;
  c.save();
  c.translate(sg.x, sg.y);

  // Heavy mercenary shadow
  c.fillStyle = 'rgba(0, 0, 0, 0.4)';
  c.beginPath();
  c.ellipse(0, 26, 34, 14, 0, 0, TAU);
  c.fill();

  // Thruster exhaust
  const tFlicker = Math.random() * 4;
  c.fillStyle = '#f59e0b';
  c.beginPath();
  c.ellipse(-24, 8, 4, 10 + tFlicker, 0, 0, TAU);
  c.ellipse(24, 8, 4, 10 + tFlicker, 0, 0, TAU);
  c.fill();

  // Gunship Hull (Matte dark composite armor)
  c.fillStyle = '#0f172a';
  c.strokeStyle = sg.bribed ? '#10b981' : (sg.hostile ? '#ef4444' : '#f59e0b');
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(0, -24);
  c.lineTo(18, -8);
  c.lineTo(28, 12);
  c.lineTo(12, 18);
  c.lineTo(0, 14);
  c.lineTo(-12, 18);
  c.lineTo(-28, 12);
  c.lineTo(-18, -8);
  c.closePath();
  c.fill();
  c.stroke();

  // Cockpit canopy
  c.fillStyle = sg.bribed ? '#34d399' : (sg.hostile ? '#f87171' : '#fbbf24');
  c.beginPath();
  c.ellipse(0, -6, 6, 12, 0, 0, TAU);
  c.fill();

  // HP Bar & Status Badge
  const hpPct = clamp(sg.hp / sg.maxHp, 0, 1);
  c.fillStyle = 'rgba(0,0,0,0.85)';
  c.fillRect(-24, -36, 48, 6);
  c.fillStyle = sg.bribed ? '#10b981' : (sg.hostile ? '#ef4444' : '#f59e0b');
  c.fillRect(-23, -35, 46 * hpPct, 4);

  c.fillStyle = sg.bribed ? '#6ee7b7' : (sg.hostile ? '#fca5a5' : '#fde68a');
  c.font = '800 8.5px ' + FONT;
  c.textAlign = 'center';
  const tag = sg.bribed ? 'ALLIED GUNSHIP' : (sg.hostile ? 'RAIDING GUNSHIP' : 'SYNDICATE GUNSHIP [CLICK]');
  c.fillText(tag, 0, -41);

  c.restore();
}

function drawChronoRipple(c, time) {
  if (!G) return;
  // Reality Paradox Wave Distortion
  if (G.timeRippleT > 0) {
    const k = clamp(G.timeRippleT, 0, 1);
    c.save();
    // Cyan / Magenta Reality Distortion Rings
    const r1 = (1 - k) * W * 0.7;
    const r2 = (1 - k) * W * 0.4;
    c.strokeStyle = 'rgba(56, 189, 248, ' + (0.6 * k) + ')';
    c.lineWidth = 8 * k;
    c.beginPath();
    c.arc(W / 2, H / 2, r1, 0, TAU);
    c.stroke();

    c.strokeStyle = 'rgba(236, 72, 153, ' + (0.5 * k) + ')';
    c.lineWidth = 5 * k;
    c.beginPath();
    c.arc(W / 2, H / 2, r2, 0, TAU);
    c.stroke();

    // Chromatic glitch lines
    c.fillStyle = 'rgba(56, 189, 248, ' + (0.12 * k) + ')';
    for (let i = 0; i < 4; i++) {
      const gy = (G.anim * 400 + i * 140) % H;
      c.fillRect(0, gy, W, 4);
    }
    c.restore();
  }

  // Paradox Entropy Glitch Vignette
  if (G.paradoxEntropy && G.paradoxEntropy > 20) {
    const pct = clamp(G.paradoxEntropy / 100, 0, 1);
    c.save();
    const glitchPulse = 0.5 + 0.5 * Math.sin(time * 16);
    c.strokeStyle = 'rgba(168, 85, 247, ' + (0.35 * pct * glitchPulse) + ')';
    c.lineWidth = 6 * pct;
    c.strokeRect(2, 2, W - 4, H - 4);
    c.restore();
  }
}

/* ============================================================
   BASTION TD 7.0: TITAN MECH, DREADNOUGHT & DROP-POD RENDERING
   ============================================================ */

function drawDropPods(c, time) {
  if (!G || !G.dropPods || G.dropPods.length === 0) return;
  for (const dp of G.dropPods) {
    if (!dp.landed) {
      // Beacon laser from sky
      const pRatio = dp.t / dp.landDelay;
      c.save();
      c.strokeStyle = 'rgba(239, 68, 68, ' + (0.4 + 0.4 * Math.sin(time * 14)) + ')';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(dp.x, -50);
      c.lineTo(dp.x, dp.y);
      c.stroke();

      // Pulsing reticle on ground
      const pulseR = 15 + (1 - pRatio) * 35;
      c.strokeStyle = '#ef4444';
      c.lineWidth = 2;
      c.setLineDash([6, 4]);
      c.beginPath();
      c.arc(dp.x, dp.y, pulseR, 0, TAU);
      c.stroke();
      c.setLineDash([]);

      // Descending pod silhouette
      const podY = -60 + (dp.y + 60) * (pRatio * pRatio);
      c.fillStyle = '#1e293b';
      c.strokeStyle = '#f87171';
      c.lineWidth = 1.5;
      rr(c, dp.x - 10, podY - 18, 20, 26, 4);
      c.fill(); c.stroke();
      c.restore();
    } else {
      // Landed Drop Pod Bunker
      c.save();
      c.fillStyle = '#0f172a';
      c.strokeStyle = '#ef4444';
      c.lineWidth = 2;
      rr(c, dp.x - 14, dp.y - 14, 28, 28, 5);
      c.fill(); c.stroke();

      // Hazard beacon
      c.fillStyle = '#ef4444';
      c.beginPath();
      c.arc(dp.x, dp.y, 4, 0, TAU);
      c.fill();

      // Heat vent exhaust
      if (Math.random() < 0.35) {
        c.fillStyle = 'rgba(248, 113, 113, 0.4)';
        c.fillRect(dp.x - 8 + Math.random() * 16, dp.y - 18, 3, 4);
      }
      c.restore();
    }
  }
}

function drawTitanMech(c, time) {
  if (!G || !G.mech) return;
  const m = G.mech;
  const mx = m.x, my = m.y, facing = m.facing || 0;
  c.save();
  c.translate(mx, my);

  // Piloted halo ring
  if (m.active) {
    c.strokeStyle = 'rgba(56, 189, 248, ' + (0.5 + 0.3 * Math.sin(time * 6)) + ')';
    c.lineWidth = 1.5;
    c.setLineDash([4, 4]);
    c.beginPath();
    c.arc(0, 0, 32, 0, TAU);
    c.stroke();
    c.setLineDash([]);
  } else if (m.isDocked) {
    c.strokeStyle = 'rgba(52, 211, 153, 0.4)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(0, 0, 28, 0, TAU);
    c.stroke();
  }

  // Shadow
  c.fillStyle = 'rgba(0, 0, 0, 0.4)';
  c.beginPath();
  c.ellipse(0, 8, 22, 12, 0, 0, TAU);
  c.fill();

  // Walker Legs
  const isMoving = Math.hypot(m.vx || 0, m.vy || 0) > 10;
  const legCycle = isMoving ? Math.sin(time * 12) * 8 : 0;
  c.fillStyle = '#334155';
  c.strokeStyle = '#1e293b';
  c.lineWidth = 2;
  // Left leg
  c.fillRect(-14, 2 + legCycle, 8, 14);
  c.strokeRect(-14, 2 + legCycle, 8, 14);
  // Right leg
  c.fillRect(6, 2 - legCycle, 8, 14);
  c.strokeRect(6, 2 - legCycle, 8, 14);

  // Torso / Chassis (rotates to facing)
  c.rotate(facing);

  // Armored Shoulder Mounts
  c.fillStyle = '#1e293b';
  c.strokeStyle = m.active ? '#38bdf8' : '#64748b';
  c.lineWidth = 1.8;
  rr(c, -18, -20, 36, 40, 6);
  c.fill(); c.stroke();

  // Vulcan Cannon (Right Arm)
  c.fillStyle = '#0f172a';
  c.fillRect(10, 8, 20, 6);
  c.strokeStyle = '#94a3b8';
  c.strokeRect(10, 8, 20, 6);
  if (m.firingT > 0) {
    // Muzzle Flash
    glow(c, 32, 11, 12, '#fbbf24', 0.9);
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(32, 11, 4, 0, TAU);
    c.fill();
  }

  // Energy Blade / Shield Generator (Left Arm)
  c.fillStyle = '#0f172a';
  c.fillRect(10, -14, 12, 6);
  c.strokeStyle = '#f97316';
  c.strokeRect(10, -14, 12, 6);

  // Cockpit Core
  c.fillStyle = m.active ? '#0284c7' : '#475569';
  c.beginPath();
  c.arc(0, 0, 9, 0, TAU);
  c.fill();
  c.fillStyle = m.active ? '#38bdf8' : '#94a3b8';
  c.beginPath();
  c.arc(2, 0, 5, 0, TAU);
  c.fill();

  // Thermal Blade Swing Arc Visual
  if (m.swingT > 0) {
    c.save();
    c.strokeStyle = 'rgba(249, 115, 22, ' + (m.swingT * 1.5) + ')';
    c.lineWidth = 8;
    c.beginPath();
    c.arc(0, 0, 75, -Math.PI / 2.5, Math.PI / 2.5);
    c.stroke();

    c.strokeStyle = 'rgba(255, 255, 255, ' + m.swingT + ')';
    c.lineWidth = 3;
    c.beginPath();
    c.arc(0, 0, 75, -Math.PI / 3, Math.PI / 3);
    c.stroke();
    c.restore();
  }

  c.restore();

  // Floating Health & Battery Bars above mech
  const cfg = typeof TITAN_MECH_CONFIG !== 'undefined' ? TITAN_MECH_CONFIG : { maxHp: 1200, maxBattery: 100 };
  const barW = 44, barH = 4;
  const bx = mx - barW / 2, by = my - 36;
  // Hull HP Bar
  c.fillStyle = 'rgba(15, 23, 42, 0.8)';
  c.fillRect(bx, by, barW, barH);
  const hpPct = clamp(m.hp / (m.maxHp || cfg.maxHp || 1200), 0, 1);
  c.fillStyle = hpPct > 0.4 ? '#22c55e' : '#ef4444';
  c.fillRect(bx, by, barW * hpPct, barH);
  c.strokeStyle = '#0f172a';
  c.lineWidth = 1;
  c.strokeRect(bx, by, barW, barH);

  // Battery Bar
  c.fillStyle = 'rgba(15, 23, 42, 0.8)';
  c.fillRect(bx, by + barH + 2, barW, barH);
  const batPct = clamp(m.battery / (m.maxBattery || cfg.maxBattery || 100), 0, 1);
  c.fillStyle = batPct > 0.2 ? '#38bdf8' : '#f59e0b';
  c.fillRect(bx, by + barH + 2, barW * batPct, barH);
  c.strokeRect(bx, by + barH + 2, barW, barH);

  // Pilot Prompt Tag
  if (!m.active) {
    c.fillStyle = 'rgba(15, 23, 42, 0.85)';
    c.fillRect(mx - 32, my - 50, 64, 12);
    c.fillStyle = '#94a3b8';
    c.font = '700 8.5px ' + FONT;
    c.textAlign = 'center';
    c.fillText(m.isDocked ? 'DOCK RECHARGE' : 'MECH [TAB]', mx, my - 41);
  }
}

function drawDreadnoughtStrike(c, time) {
  if (!G || !G.dreadnought) return;
  const d = G.dreadnought;

  // Render Molten Craters on ground
  if (d.craters && d.craters.length > 0) {
    for (const cr of d.craters) {
      const alpha = clamp(cr.life / cr.maxLife, 0, 1);
      c.save();
      // Molten magma ground fill
      glow(c, cr.x, cr.y, cr.r * 0.8, '#f97316', alpha * 0.7);
      c.fillStyle = 'rgba(234, 88, 12, ' + (alpha * 0.35) + ')';
      c.beginPath();
      c.arc(cr.x, cr.y, cr.r, 0, TAU);
      c.fill();
      // Scorched ring border
      c.strokeStyle = 'rgba(249, 115, 22, ' + (alpha * 0.8) + ')';
      c.lineWidth = 2.5;
      c.stroke();
      // Fissure cracks
      c.strokeStyle = 'rgba(254, 215, 170, ' + alpha + ')';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(cr.x - cr.r * 0.5, cr.y - cr.r * 0.3);
      c.lineTo(cr.x + cr.r * 0.4, cr.y + cr.r * 0.2);
      c.lineTo(cr.x + cr.r * 0.7, cr.y - cr.r * 0.1);
      c.stroke();
      c.restore();
    }
  }

  if (!d.active) return;

  // Atmospheric darkening overlay
  c.save();
  c.fillStyle = 'rgba(15, 23, 42, 0.45)';
  c.fillRect(0, 0, W, H);

  // Giant Dreadnought Shadow overhead
  const shipX = W * 0.5 + Math.sin(time * 0.5) * 40;
  c.fillStyle = 'rgba(2, 6, 23, 0.65)';
  c.beginPath();
  c.moveTo(shipX - 280, -30);
  c.lineTo(shipX + 280, -30);
  c.lineTo(shipX + 160, 90);
  c.lineTo(shipX, 130);
  c.lineTo(shipX - 160, 90);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(245, 158, 11, 0.4)';
  c.lineWidth = 2;
  c.stroke();

  // Glowing Thruster Ports
  glow(c, shipX - 120, -10, 18, '#38bdf8', 0.8);
  glow(c, shipX + 120, -10, 18, '#38bdf8', 0.8);

  // Render Target Reticles and Falling Tungsten Rods
  if (d.rods) {
    for (const r of d.rods) {
      if (!r.landed) {
        // Orbital Target Lock Reticle
        const tDiff = Math.max(0, r.delay - d.t);
        const lockR = 25 + tDiff * 45;
        c.strokeStyle = '#f59e0b';
        c.lineWidth = 2.5;
        c.setLineDash([8, 6]);
        c.beginPath();
        c.arc(r.x, r.y, lockR, 0, TAU);
        c.stroke();
        c.setLineDash([]);

        // Crosshairs
        c.strokeStyle = 'rgba(245, 158, 11, 0.8)';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(r.x - lockR - 8, r.y); c.lineTo(r.x + lockR + 8, r.y);
        c.moveTo(r.x, r.y - lockR - 8); c.lineTo(r.x, r.y + lockR + 8);
        c.stroke();

        // Falling Kinetic Rod Trail when close to impact
        if (tDiff < 0.6) {
          const fallProgress = (0.6 - tDiff) / 0.6;
          const rodY = -100 + (r.y + 100) * fallProgress;
          c.strokeStyle = '#fed7aa';
          c.lineWidth = 6;
          c.beginPath();
          c.moveTo(r.x, rodY - 90);
          c.lineTo(r.x, rodY);
          c.stroke();
          glow(c, r.x, rodY, 20, '#f97316', 0.9);
        }
      }
    }
  }
  c.restore();
}

function drawMechHUD(c) {
  if (!G || !G.mech || !G.mech.active) return;
  const m = G.mech;
  const cfg = typeof TITAN_MECH_CONFIG !== 'undefined' ? TITAN_MECH_CONFIG : { maxHp: 1000, maxBattery: 100 };
  const hW = 440, hH = 68;
  const hX = (W - hW) / 2, hY = H - hH - 12;

  c.save();
  // Cockpit Glass Backdrop
  c.fillStyle = 'rgba(4, 12, 24, 0.88)';
  c.strokeStyle = '#0284c7';
  c.lineWidth = 2;
  rr(c, hX, hY, hW, hH, 8);
  c.fill(); c.stroke();

  // Scanline Effect
  c.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  c.lineWidth = 1;
  c.beginPath();
  for (let ly = hY + 6; ly < hY + hH; ly += 6) {
    c.moveTo(hX + 6, ly); c.lineTo(hX + hW - 6, ly);
  }
  c.stroke();

  // Header Title
  c.font = '800 11px ' + FONT;
  c.fillStyle = '#38bdf8';
  c.textAlign = 'left';
  c.fillText('⚔ TITAN COMBAT MECH PILOT HUD [TAB TO DISEMBARK]', hX + 16, hY + 18);

  // Status Indicators Grid
  // 1. Hull HP
  const hpPct = clamp(m.hp / cfg.maxHp, 0, 1);
  c.font = '700 9.5px ' + FONT;
  c.fillStyle = '#94a3b8';
  c.fillText('HULL INTEGRITY (' + Math.round(m.hp) + '/' + cfg.maxHp + ')', hX + 16, hY + 34);
  c.fillStyle = 'rgba(15, 23, 42, 0.8)';
  c.fillRect(hX + 16, hY + 38, 120, 6);
  c.fillStyle = hpPct > 0.4 ? '#22c55e' : '#ef4444';
  c.fillRect(hX + 16, hY + 38, 120 * hpPct, 6);

  // 2. Battery
  const batPct = clamp(m.battery / cfg.maxBattery, 0, 1);
  c.fillStyle = '#94a3b8';
  c.fillText('POWER CELL (' + Math.round(m.battery) + '%)', hX + 150, hY + 34);
  c.fillStyle = 'rgba(15, 23, 42, 0.8)';
  c.fillRect(hX + 150, hY + 38, 120, 6);
  c.fillStyle = batPct > 0.2 ? '#38bdf8' : '#f59e0b';
  c.fillRect(hX + 150, hY + 38, 120 * batPct, 6);

  // 3. Thermal Blade Status
  c.fillStyle = '#94a3b8';
  c.fillText('THERMAL BLADE [SPACE]', hX + 285, hY + 34);
  const bladeReady = m.bladeCd <= 0;
  c.font = '800 11px ' + FONT;
  c.fillStyle = bladeReady ? '#f97316' : '#64748b';
  c.fillText(bladeReady ? '★ READY TO CLEAVE' : 'COOLDOWN ' + m.bladeCd.toFixed(1) + 's', hX + 285, hY + 48);

  // Controls Reminder
  c.font = '600 9.5px ' + FONT;
  c.fillStyle = '#cbd5e1';
  c.fillText('WASD: Thrusters · Left Click: Vulcan Autocannon · Near Base: Auto Dock Recharge', hX + 16, hY + 58);

  c.restore();
}

/* ============================================================
   BASTION TD 8.0: MASTERCLASS AAA/INDIE RENDER PIPELINE
   ============================================================ */

function drawMegastructures(c, time) {
  if (!G || !G.megastructures || G.megastructures.length === 0) return;
  for (const ms of G.megastructures) {
    const conf = MEGASTRUCTURE_CONFIG[ms.type];
    if (!conf) continue;
    c.save();

    const maxDur = ms.maxDurability || conf.maxDurability || 3;
    const curDur = ms.durability !== undefined ? ms.durability : maxDur;
    const isBroken = ms.isBroken || curDur <= 0;

    const pad = 4;
    const rx = ms.c * TILE + pad, ry = ms.r * TILE + pad;
    const rw = 2 * TILE - pad * 2, rh = 2 * TILE - pad * 2;
    c.fillStyle = isBroken ? '#1a0505' : '#090e17';
    c.fillRect(rx, ry, rw, rh);

    const borderCol = isBroken ? (Math.sin(time * 8) > 0 ? '#ef4444' : '#7f1d1d') : conf.color;
    c.strokeStyle = borderCol;
    c.lineWidth = isBroken ? 3 : 2.5;
    c.strokeRect(rx, ry, rw, rh);

    // Hazard stripes if broken
    if (isBroken) {
      c.save();
      c.beginPath();
      c.rect(rx, ry, rw, rh);
      c.clip();
      c.strokeStyle = 'rgba(239, 68, 68, 0.2)';
      c.lineWidth = 6;
      for (let offset = -rh; offset < rw + rh; offset += 16) {
        c.beginPath();
        c.moveTo(rx + offset, ry);
        c.lineTo(rx + offset + 20, ry + rh);
        c.stroke();
      }
      c.restore();
    }

    c.fillStyle = isBroken ? '#ef4444' : conf.color;
    c.fillRect(rx, ry, 6, 6);
    c.fillRect(rx + rw - 6, ry, 6, 6);
    c.fillRect(rx, ry + rh - 6, 6, 6);
    c.fillRect(rx + rw - 6, ry + rh - 6, 6, 6);

    if (ms.overclockT > 0 && !isBroken) {
      c.strokeStyle = '#f59e0b';
      c.lineWidth = 2;
      c.setLineDash([4, 4]);
      c.strokeRect(rx - 2, ry - 2, rw + 4, rh + 4);
      c.setLineDash([]);
    }

    if (ms.type === 'ion_uplink') {
      c.translate(ms.x, ms.y);
      if (!isBroken) c.rotate(time * 0.8);
      c.strokeStyle = isBroken ? 'rgba(239,68,68,0.5)' : 'rgba(56,189,248,0.7)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(0, 0, 24, 0, Math.PI * 2);
      c.stroke();
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); c.stroke();
      }
      if (!isBroken) c.rotate(-time * 0.8);

      const orbPulse = isBroken ? 3 : (6 + Math.sin(time * 6) * 2);
      if (!isBroken) glow(c, 0, 0, 16, '#38bdf8', 0.8);
      c.fillStyle = isBroken ? '#f87171' : '#bae6fd';
      c.beginPath(); c.arc(0, 0, orbPulse, 0, Math.PI * 2); c.fill();
      c.translate(-ms.x, -ms.y);

      if (!isBroken && ms.targetX !== null && ms.targetY !== null && ms.targetX !== undefined) {
        c.save();
        glow(c, ms.targetX, ms.targetY, conf.beamRadius, '#38bdf8', 0.6);
        c.strokeStyle = 'rgba(56,189,248,0.85)';
        c.lineWidth = 5 + Math.sin(time * 20) * 2;
        c.beginPath();
        c.moveTo(ms.targetX, -50);
        c.lineTo(ms.targetX, ms.targetY);
        c.stroke();
        c.strokeStyle = '#fff';
        c.lineWidth = 2;
        c.stroke();
        c.strokeStyle = '#38bdf8';
        c.beginPath();
        c.arc(ms.targetX, ms.targetY, conf.beamRadius, 0, Math.PI * 2);
        c.stroke();
        c.restore();
      }
    } else if (ms.type === 'drone_carrier') {
      c.fillStyle = isBroken ? '#1e1111' : '#0f172a';
      c.fillRect(ms.x - 22, ms.y - 22, 44, 44);
      c.strokeStyle = isBroken ? '#ef4444' : '#10b981';
      c.lineWidth = 2;
      c.strokeRect(ms.x - 22, ms.y - 22, 44, 44);
      c.fillStyle = isBroken ? '#7f1d1d' : '#34d399';
      c.fillRect(ms.x - 18, ms.y - 2, 36, 4);

      if (ms.drones && !isBroken) {
        for (const d of ms.drones) {
          glow(c, d.x, d.y, 8, d.type === 'interceptor' ? '#10b981' : '#38bdf8', 0.7);
          c.fillStyle = d.type === 'interceptor' ? '#34d399' : '#38bdf8';
          c.beginPath();
          c.arc(d.x, d.y, d.type === 'interceptor' ? 4 : 3, 0, Math.PI * 2);
          c.fill();
        }
      }
    } else if (ms.type === 'tectonic_siphon') {
      c.fillStyle = isBroken ? '#1c0d0d' : '#1c1917';
      c.beginPath(); c.arc(ms.x, ms.y, 26, 0, Math.PI * 2); c.fill();
      c.strokeStyle = isBroken ? '#ef4444' : '#f59e0b';
      c.lineWidth = 3;
      c.stroke();

      c.save();
      c.translate(ms.x, ms.y);
      if (!isBroken) c.rotate(time * 4);
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        c.fillStyle = isBroken ? '#78350f' : '#fbbf24';
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(Math.cos(a - 0.2) * 24, Math.sin(a - 0.2) * 24);
        c.lineTo(Math.cos(a + 0.2) * 24, Math.sin(a + 0.2) * 24);
        c.fill();
      }
      c.restore();
    }

    // Durability pips / segments above the facility
    const pipW = 12, pipH = 3, pipGap = 3;
    const totalW = maxDur * pipW + (maxDur - 1) * pipGap;
    const startX = ms.x - totalW / 2;
    const pipY = ms.y - 38;
    for (let i = 0; i < maxDur; i++) {
      const activePip = i < curDur;
      c.fillStyle = isBroken ? '#ef4444' : activePip ? (curDur === 1 ? '#f97316' : '#10b981') : '#334155';
      c.fillRect(startX + i * (pipW + pipGap), pipY, pipW, pipH);
    }

    c.font = '800 9px ' + FONT;
    c.textAlign = 'center';
    if (isBroken) {
      c.fillStyle = Math.sin(time * 8) > 0 ? '#ef4444' : '#fbbf24';
      c.fillText('⚠ OFFLINE - REPAIR [U]', ms.x, ms.y + 36);
    } else {
      c.fillStyle = conf.color;
      c.fillText(conf.name.toUpperCase(), ms.x, ms.y + 36);
    }

    c.restore();
  }
}

function drawBossAnatomicalParts(c, e, time) {
  if (!e.parts) return;
  c.save();

  if (e.parts.carapace && !e.parts.carapace.broken) {
    const cpPct = e.parts.carapace.hp / e.parts.carapace.maxHp;
    c.strokeStyle = cpPct > 0.5 ? '#94a3b8' : '#f87171';
    c.lineWidth = 3;
    c.setLineDash([8, 4]);
    c.beginPath();
    c.arc(e.x, e.y, (e.r || 24) + 6, 0, Math.PI * 2);
    c.stroke();
    c.setLineDash([]);
  }

  if (e.parts.mortar_pod && !e.parts.mortar_pod.broken) {
    glow(c, e.x - 14, e.y - 14, 10, '#a3e635', 0.6);
    c.fillStyle = '#a3e635';
    c.beginPath();
    c.arc(e.x - 14, e.y - 14, 6, 0, Math.PI * 2);
    c.fill();
  }

  if (e.parts.core && (e.parts.core.exposed || (e.parts.carapace && e.parts.carapace.broken))) {
    const pulse = 8 + Math.sin(time * 8) * 3;
    glow(c, e.x, e.y, 18, '#f43f5e', 0.85);
    c.fillStyle = '#f43f5e';
    c.beginPath();
    c.arc(e.x, e.y, pulse, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#fff';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(e.x, e.y, pulse + 6, 0, Math.PI * 2);
    c.stroke();
  }

  if (e.staggerT > 0) {
    c.font = '800 13px ' + FONT;
    c.fillStyle = '#fbbf24';
    c.textAlign = 'center';
    c.fillText('★ STAGGERED (' + e.staggerT.toFixed(1) + 's) ★', e.x, e.y - (e.r || 24) - 24);
  }

  c.restore();
}

function drawLogisticsConduits(c, time) {
  if (!G || !G.logisticsConduits || G.logisticsConduits.length === 0) return;
  c.save();
  for (const cond of G.logisticsConduits) {
    const x1 = cond.c1 * TILE + TILE / 2, y1 = cond.r1 * TILE + TILE / 2;
    const x2 = cond.c2 * TILE + TILE / 2, y2 = cond.r2 * TILE + TILE / 2;
    c.strokeStyle = '#0f172a';
    c.lineWidth = 6;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    c.strokeStyle = cond.color;
    c.lineWidth = 2.5;
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
    const flowT = (time * 2) % 1;
    const px = lerp(x1, x2, flowT), py = lerp(y1, y2, flowT);
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(px, py, 3, 0, Math.PI * 2); c.fill();
  }
  c.restore();
}

function drawTitanGrapple(c, time) {
  if (!G || !G.grapplePrompt || !G.grapplePrompt.boss) return;
  const b = G.grapplePrompt.boss;
  c.save();
  const pulse = Math.sin(time * 10);
  const promptY = b.y - (b.r || 24) - 38;
  c.font = '800 14px ' + FONT;
  c.fillStyle = '#fbbf24';
  c.textAlign = 'center';
  c.fillText('PRESS [E] TITAN GRAPPLE CLEAVE!', b.x, promptY);

  if (G.mech && G.mech.active) {
    c.strokeStyle = 'rgba(56,189,248,' + (0.5 + 0.3 * pulse) + ')';
    c.lineWidth = 2.5;
    c.setLineDash([6, 4]);
    c.beginPath();
    c.moveTo(G.mech.x, G.mech.y);
    c.lineTo(b.x, b.y);
    c.stroke();
    c.setLineDash([]);
  }
  c.restore();
}

/* ============================================================
   BASTION TD 9.0: LIVING ECOSYSTEM & NEMESIS NETWORK RENDERS
   ============================================================ */

function drawEcologySoil(c, time) {
  if (!G || !G.soilTiles) return;
  c.save();
  for (const k in G.soilTiles) {
    const st = G.soilTiles[k];
    const x = st.c * TILE, y = st.r * TILE;
    const alpha = clamp(st.life / st.maxLife, 0.2, 0.85);

    if (st.type === 'thermal_ash') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 5 + st.c);
      c.fillStyle = 'rgba(249,115,22,' + (0.22 + 0.12 * pulse * alpha) + ')';
      c.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
      c.strokeStyle = 'rgba(251,146,60,' + (0.4 + 0.4 * alpha) + ')';
      c.lineWidth = 1.5;
      c.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
      c.strokeStyle = '#fdba74';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x + 8, y + 12);
      c.lineTo(x + TILE / 2, y + TILE / 2);
      c.lineTo(x + TILE - 8, y + TILE - 14);
      c.stroke();
    } else if (st.type === 'frost_slick') {
      const sheen = Math.sin(time * 3 + st.c * 2);
      c.fillStyle = 'rgba(56,189,248,' + (0.2 + 0.15 * alpha) + ')';
      c.fillRect(x + 2, y + 2, TILE - 4, TILE - 4);
      c.strokeStyle = 'rgba(186,230,253,' + (0.5 + 0.3 * sheen) + ')';
      c.lineWidth = 1.8;
      c.strokeRect(x + 3, y + 3, TILE - 6, TILE - 6);
      c.beginPath();
      c.moveTo(x + 6, y + TILE - 8);
      c.lineTo(x + TILE - 8, y + 8);
      c.stroke();
    } else if (st.type === 'acid_sinkhole') {
      c.fillStyle = 'rgba(132,204,22,' + (0.28 + 0.15 * alpha) + ')';
      c.beginPath();
      c.arc(st.x, st.y, TILE * 0.44, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#a3e635';
      c.lineWidth = 2;
      c.stroke();
      const bRad = (time * 15 + st.c * 10) % (TILE * 0.35);
      c.strokeStyle = 'rgba(217,249,157,0.7)';
      c.lineWidth = 1.2;
      c.beginPath();
      c.arc(st.x, st.y, bRad, 0, Math.PI * 2);
      c.stroke();
    }
  }
  c.restore();
}

function drawDestructibleCrags(c, time) {
  if (!G) return;
  c.save();

  if (G.destructibleCrags) {
    for (const crag of G.destructibleCrags) {
      if (crag.collapsed) continue;
      const x = crag.c * TILE + TILE / 2, y = crag.r * TILE + TILE / 2;
      c.fillStyle = '#334155';
      c.beginPath();
      c.moveTo(x - 20, y + 16);
      c.lineTo(x - 12, y - 18);
      c.lineTo(x + 8, y - 22);
      c.lineTo(x + 22, y - 4);
      c.lineTo(x + 16, y + 18);
      c.closePath();
      c.fill();
      c.strokeStyle = '#64748b';
      c.lineWidth = 2;
      c.stroke();

      c.strokeStyle = '#94a3b8';
      c.lineWidth = 1.2;
      c.beginPath();
      c.moveTo(x - 6, y - 12);
      c.lineTo(x + 2, y + 4);
      c.lineTo(x + 10, y + 12);
      c.stroke();

      if (crag.hp < crag.maxHp) {
        const bw = 36, bh = 4;
        c.fillStyle = 'rgba(15,23,42,0.85)';
        c.fillRect(x - bw / 2 - 1, y - 28, bw + 2, bh + 2);
        c.fillStyle = '#f59e0b';
        c.fillRect(x - bw / 2, y - 27, bw * (crag.hp / crag.maxHp), bh);
      }
    }
  }

  if (G.rockslides) {
    for (const rs of G.rockslides) {
      if (rs.cleared) continue;
      c.fillStyle = '#475569';
      c.beginPath();
      c.arc(rs.x - 10, rs.y - 6, 12, 0, Math.PI * 2);
      c.arc(rs.x + 8, rs.y - 8, 14, 0, Math.PI * 2);
      c.arc(rs.x + 2, rs.y + 10, 11, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#94a3b8';
      c.lineWidth = 2;
      c.stroke();

      const bw = 40, bh = 4;
      c.fillStyle = 'rgba(15,23,42,0.85)';
      c.fillRect(rs.x - bw / 2 - 1, rs.y - 24, bw + 2, bh + 2);
      c.fillStyle = '#e2e8f0';
      c.fillRect(rs.x - bw / 2, rs.y - 23, bw * (rs.life / rs.maxLife), bh);
      c.font = '800 8.5px ' + FONT;
      c.fillStyle = '#f59e0b';
      c.textAlign = 'center';
      c.fillText('RUBBLE (' + Math.ceil(rs.life) + 's)', rs.x, rs.y - 27);
    }
  }

  c.restore();
}

function drawBarricades(c, time) {
  if (!G || !G.barricades || G.barricades.length === 0) return;
  c.save();
  for (const bar of G.barricades) {
    const x = bar.x, y = bar.y;
    c.fillStyle = '#1e293b';
    c.fillRect(x - 18, y - 8, 36, 16);
    c.strokeStyle = '#f59e0b';
    c.lineWidth = 2;
    c.strokeRect(x - 18, y - 8, 36, 16);
    c.strokeStyle = '#fbbf24';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x - 12, y - 6); c.lineTo(x - 6, y + 6);
    c.moveTo(x - 2, y - 6); c.lineTo(x + 4, y + 6);
    c.moveTo(x + 8, y - 6); c.lineTo(x + 14, y + 6);
    c.stroke();

    if (bar.hp < bar.maxHp) {
      const pct = Math.max(0, bar.hp / bar.maxHp);
      c.fillStyle = 'rgba(15,23,42,0.85)';
      c.fillRect(x - 16, y - 14, 32, 4);
      c.fillStyle = pct > 0.5 ? '#10b981' : (pct > 0.25 ? '#f59e0b' : '#ef4444');
      c.fillRect(x - 16, y - 14, 32 * pct, 4);
    }
    // 26.0 Barricade Capacitor Charge Ring & Charge Bar
    if (bar.capCharge && bar.capCharge > 5) {
      const capPct = clamp(bar.capCharge / 120, 0, 1);
      const pulse = 0.5 + 0.5 * Math.sin(time * 7 + x);
      c.strokeStyle = 'rgba(56, 189, 248, ' + (0.35 + 0.45 * capPct * pulse) + ')';
      c.lineWidth = 1.5 + capPct * 1.5;
      c.beginPath();
      c.arc(x, y, 22 + 4 * pulse, 0, TAU);
      c.stroke();
      c.fillStyle = 'rgba(15,23,42,0.85)';
      c.fillRect(x - 16, y + 10, 32, 3);
      c.fillStyle = '#38bdf8';
      c.fillRect(x - 16, y + 10, 32 * capPct, 3);
    }
  }
  c.restore();
}

function drawWeatherAtmosphere(c, time) {
  if (!G || !G.currentWeather) return;
  c.save();
  if (G.currentWeather === 'spore_fog') {
    c.fillStyle = 'rgba(20,83,45,0.12)';
    c.fillRect(0, 0, W, H);

    c.fillStyle = 'rgba(163,230,53,0.45)';
    for (let i = 0; i < 20; i++) {
      const px = (Math.sin(time * 0.4 + i * 1.5) * 0.5 + 0.5) * W;
      const py = ((time * 25 + i * 45) % H);
      c.beginPath();
      c.arc(px, py, 2.2, 0, Math.PI * 2);
      c.fill();
    }
  } else if (G.currentWeather === 'ion_squall') {
    const stormPulse = Math.sin(time * 4);
    if (stormPulse > 0.8) {
      c.fillStyle = 'rgba(129,140,248,0.06)';
      c.fillRect(0, 0, W, H);
    }
  }
  c.restore();
}

function drawNemesisBosses(c, time) {
  if (!G || !G.enemies) return;
  c.save();
  for (const e of G.enemies) {
    if (!e.dead && e.isNemesis && e.nemesisTitle) {
      const ty = e.y - (e.r || 24) - 32;
      c.font = '800 11px ' + FONT;
      const tw = c.measureText(e.nemesisTitle.toUpperCase()).width + 16;
      c.fillStyle = 'rgba(15,23,42,0.9)';
      c.fillRect(e.x - tw / 2, ty - 12, tw, 18);
      c.strokeStyle = '#a855f7';
      c.lineWidth = 1.5;
      c.strokeRect(e.x - tw / 2, ty - 12, tw, 18);

      c.fillStyle = '#e9d5ff';
      c.textAlign = 'center';
      c.fillText('★ ' + e.nemesisTitle.toUpperCase() + ' ★', e.x, ty + 2);
    }
  }
  c.restore();
}

/* ============================================================
   BASTION TD 10.0: THE CRUCIBLE OF ASCENDANCY - RENDER PIPELINE
   ============================================================ */

function drawPhotonPrisms(c, time) {
  if (!G || !G.prisms || G.prisms.length === 0) return;
  c.save();
  for (const pr of G.prisms) {
    const x = pr.x, y = pr.y;
    // Outer prism glow
    const pulse = 0.5 + 0.5 * Math.sin(time * 3 + pr.c);
    c.fillStyle = 'rgba(56,189,248,' + (0.15 + 0.1 * pulse) + ')';
    c.beginPath();
    c.arc(x, y, 18, 0, Math.PI * 2);
    c.fill();

    // Triangular crystal body
    c.save();
    c.translate(x, y);
    c.rotate(pr.angle || 0);

    c.fillStyle = '#0f172a';
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, -14);
    c.lineTo(12, 10);
    c.lineTo(-12, 10);
    c.closePath();
    c.fill();
    c.stroke();

    // Internal refraction core
    c.fillStyle = '#818cf8';
    c.beginPath();
    c.moveTo(0, -7);
    c.lineTo(6, 5);
    c.lineTo(-6, 5);
    c.closePath();
    c.fill();

    // Directional deflection arrow
    c.strokeStyle = '#a855f7';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(16, 0);
    c.lineTo(12, -4);
    c.moveTo(16, 0);
    c.lineTo(12, 4);
    c.stroke();

    c.restore();

    // Selection ring
    if (G.sel === pr) {
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 1.5;
      c.setLineDash([4, 4]);
      c.beginPath();
      c.arc(x, y, 22, 0, Math.PI * 2);
      c.stroke();
      c.setLineDash([]);
    }
  }
  c.restore();
}

function drawSingularityPens(c, time) {
  if (!G || !G.singularityPens || G.singularityPens.length === 0) return;
  c.save();
  for (const pen of G.singularityPens) {
    const [p1, p2, p3] = pen.prisms;
    if (!p1 || !p2 || !p3) continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 4);

    // Translucent cosmic triangle field
    c.fillStyle = 'rgba(168,85,247,' + (0.18 + 0.1 * pulse) + ')';
    c.beginPath();
    c.moveTo(p1.x, p1.y);
    c.lineTo(p2.x, p2.y);
    c.lineTo(p3.x, p3.y);
    c.closePath();
    c.fill();

    // Resonating border beams
    c.strokeStyle = 'rgba(192,132,252,' + (0.6 + 0.4 * pulse) + ')';
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(p1.x, p1.y);
    c.lineTo(p2.x, p2.y);
    c.lineTo(p3.x, p3.y);
    c.closePath();
    c.stroke();

    // Stasis vortex centroid
    const cx = (p1.x + p2.x + p3.x) / 3;
    const cy = (p1.y + p2.y + p3.y) / 3;
    c.strokeStyle = '#a855f7';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, 14 + pulse * 6, 0, Math.PI * 2);
    c.stroke();

    c.font = '800 9px ' + FONT;
    c.fillStyle = '#e9d5ff';
    c.textAlign = 'center';
    c.fillText('SINGULARITY STASIS', cx, cy + 3);
  }
  c.restore();
}

function drawMidasCoins(c, time) {
  if (!G || !G.midasCoins || G.midasCoins.length === 0) return;
  c.save();
  for (const coin of G.midasCoins) {
    const bob = Math.sin(time * 6 + coin.x) * 3;
    const cx = coin.x, cy = coin.y + bob;
    const lifeRatio = Math.max(0, coin.life / coin.maxLife);

    // Glow
    c.fillStyle = 'rgba(251,191,36,0.3)';
    c.beginPath();
    c.arc(cx, cy, 14, 0, Math.PI * 2);
    c.fill();

    // Coin disk
    c.fillStyle = '#fbbf24';
    c.strokeStyle = '#d97706';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, 10, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Inner symbol
    c.fillStyle = '#78350f';
    c.font = '800 10px ' + FONT;
    c.textAlign = 'center';
    c.fillText('G', cx, cy + 3.5);

    // Expiring timer ring
    c.strokeStyle = lifeRatio > 0.3 ? '#fbbf24' : '#ef4444';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy, 13, -Math.PI / 2, -Math.PI / 2 + (Math.PI * 2 * lifeRatio));
    c.stroke();
  }
  c.restore();
}

function drawCatalystPylons(c, time) {
  if (!G || !G.catalystPylons || G.catalystPylons.length === 0) return;
  c.save();
  for (const p of G.catalystPylons) {
    if (p.hp <= 0) continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 5 + p.x);
    // Beacon circle
    c.fillStyle = 'rgba(239,68,68,0.25)';
    c.beginPath();
    c.arc(p.x, p.y, 20 + pulse * 4, 0, Math.PI * 2);
    c.fill();

    // Hexagonal pylon
    c.fillStyle = '#0f172a';
    c.strokeStyle = p.color || '#ef4444';
    c.lineWidth = 2.5;
    c.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const hx = p.x + Math.cos(a) * 14;
      const hy = p.y + Math.sin(a) * 14;
      if (i === 0) c.moveTo(hx, hy); else c.lineTo(hx, hy);
    }
    c.closePath();
    c.fill();
    c.stroke();

    // Core crystal
    c.fillStyle = p.color || '#ef4444';
    c.beginPath();
    c.arc(p.x, p.y, 6, 0, Math.PI * 2);
    c.fill();

    // HP Bar
    const pct = Math.max(0, p.hp / p.maxHp);
    c.fillStyle = '#1e293b';
    c.fillRect(p.x - 18, p.y - 24, 36, 4);
    c.fillStyle = '#ef4444';
    c.fillRect(p.x - 18, p.y - 24, 36 * pct, 4);

    c.font = '800 8.5px ' + FONT;
    c.fillStyle = '#fca5a5';
    c.textAlign = 'center';
    c.fillText('PYLON: ' + p.hp + ' HP', p.x, p.y - 28);
  }
  c.restore();
}

function drawEnigmaBossAura(c, time) {
  if (!G || !G.enemies) return;
  c.save();
  for (const e of G.enemies) {
    if (e.dead || e.type !== 'boss' || !G.enigmaPolarity || typeof ENIGMA_BOSS_CONFIG === 'undefined') continue;
    const conf = ENIGMA_BOSS_CONFIG[G.enigmaPolarity];
    if (!conf) continue;

    // Elemental shield aura
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    c.strokeStyle = conf.color;
    c.lineWidth = 3;
    c.beginPath();
    c.arc(e.x, e.y, (e.r || 26) + 12 + pulse * 3, 0, Math.PI * 2);
    c.stroke();

    // Rotating orbital runes
    for (let i = 0; i < 3; i++) {
      const a = time * 2 + (i * Math.PI * 2) / 3;
      const rx = e.x + Math.cos(a) * ((e.r || 26) + 14);
      const ry = e.y + Math.sin(a) * ((e.r || 26) + 14);
      c.fillStyle = conf.color;
      c.beginPath();
      c.arc(rx, ry, 3.5, 0, Math.PI * 2);
      c.fill();
    }

    // Polarity HUD badge
    const ty = e.y - (e.r || 26) - 44;
    c.font = '800 10px ' + FONT;
    const label = '★ ENIGMA: ' + conf.name.toUpperCase() + ' (' + conf.immuneDesc + ') ★';
    const tw = c.measureText(label).width + 16;
    c.fillStyle = 'rgba(15,23,42,0.92)';
    c.fillRect(e.x - tw / 2, ty - 12, tw, 18);
    c.strokeStyle = conf.color;
    c.lineWidth = 1.5;
    c.strokeRect(e.x - tw / 2, ty - 12, tw, 18);
    c.fillStyle = conf.color;
    c.textAlign = 'center';
    c.fillText(label, e.x, ty + 2);
  }

  // Citadel Devastator Apocalyptic Countdown
  if (G.devastatorTimer > 0) {
    const tW = 480, tH = 34, tx = W / 2 - tW / 2, ty = 20;
    const pct = Math.max(0, G.devastatorTimer / 12.0);
    c.fillStyle = 'rgba(15,23,42,0.95)';
    c.fillRect(tx, ty, tW, tH);
    c.strokeStyle = '#ef4444';
    c.lineWidth = 2;
    c.strokeRect(tx, ty, tW, tH);

    // Red warning progress bar
    c.fillStyle = 'rgba(239,68,68,0.4)';
    c.fillRect(tx + 2, ty + 2, (tW - 4) * pct, tH - 4);

    c.font = '800 12px ' + FONT;
    c.fillStyle = '#fee2e2';
    c.textAlign = 'center';
    c.fillText('⚠️ CITADEL DEVASTATOR CHARGING: ' + G.devastatorTimer.toFixed(1) + 's (DESTROY 3 CATALYST PYLONS!)', W / 2, ty + 22);
  }
  c.restore();
}

function drawBulletTimeMatrix(c, time) {
  if (!G) return;
  c.save();
  if (G.bulletTimeT > 0) {
    // Time Dilation Cyan Screen Vignette
    const g = c.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, H * 0.85);
    g.addColorStop(0, 'rgba(56,189,248,0)');
    g.addColorStop(1, 'rgba(56,189,248,0.35)');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // Bullet-Time HUD Bar
    c.fillStyle = 'rgba(15,23,42,0.85)';
    c.fillRect(W / 2 - 200, 16, 400, 28);
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 1.5;
    c.strokeRect(W / 2 - 200, 16, 400, 28);
    c.font = '800 11px ' + FONT;
    c.fillStyle = '#38bdf8';
    c.textAlign = 'center';
    const paintedCount = G.bulletTimePainted ? G.bulletTimePainted.length : 0;
    c.fillText('⚡ BULLET-TIME MATRIX ACTIVE: PAINT 5 WEAKPOINTS [' + paintedCount + '/5]', W / 2, 34);

    // Target markers over painted foes
    if (G.bulletTimePainted) {
      for (const t of G.bulletTimePainted) {
        if (t.dead) continue;
        const pulse = 0.5 + 0.5 * Math.sin(time * 12);
        c.strokeStyle = '#38bdf8';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(t.x, t.y, (t.r || 16) + 8 + pulse * 4, 0, Math.PI * 2);
        c.stroke();
        // Crosshairs
        c.beginPath();
        c.moveTo(t.x - 14, t.y); c.lineTo(t.x + 14, t.y);
        c.moveTo(t.x, t.y - 14); c.lineTo(t.x, t.y + 14);
        c.stroke();
      }
    }
  }
  c.restore();
}

function drawCrucibleGambitBadge(c, time) {
  if (!G || !G.activeGambit || typeof CRUCIBLE_GAMBITS === 'undefined') return;
  const gambit = CRUCIBLE_GAMBITS[G.activeGambit];
  if (!gambit) return;
  c.save();
  const bx = 16, by = 16, bw = 240, bh = 26;
  c.fillStyle = 'rgba(15,23,42,0.88)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = gambit.color;
  c.lineWidth = 1.5;
  c.strokeRect(bx, by, bw, bh);

  c.font = '800 9.5px ' + FONT;
  c.fillStyle = gambit.color;
  c.textAlign = 'left';
  c.fillText('⚡ WAGER: ' + gambit.name.toUpperCase(), bx + 8, by + 17);
  c.restore();
}

function drawChimeraAuras(c, time) {
  if (!G || !G.towers) return;
  for (const t of G.towers) {
    if (!t.chimeraPrefix && !t.chimeraSuffix) continue;
    c.save();
    const pCol = (t.chimeraPrefix && typeof CHIMERA_PREFIXES !== 'undefined' && CHIMERA_PREFIXES[t.chimeraPrefix]) ? CHIMERA_PREFIXES[t.chimeraPrefix].color : '#a855f7';
    const sCol = (t.chimeraSuffix && typeof CHIMERA_SUFFIXES !== 'undefined' && CHIMERA_SUFFIXES[t.chimeraSuffix]) ? CHIMERA_SUFFIXES[t.chimeraSuffix].color : '#38bdf8';

    // Rotating prismatic aura ring
    const rad = 28 + Math.sin(time * 3) * 2;
    c.lineWidth = 1.8;
    c.strokeStyle = pCol;
    c.beginPath();
    c.arc(t.x, t.y, rad, time * 2, time * 2 + Math.PI * 1.2);
    c.stroke();

    c.strokeStyle = sCol;
    c.beginPath();
    c.arc(t.x, t.y, rad + 3, -time * 1.5, -time * 1.5 + Math.PI * 1.2);
    c.stroke();

    // Orbital sparkles
    for (let i = 0; i < 3; i++) {
      const ang = time * 2.5 + (i * Math.PI * 2) / 3;
      const spkX = t.x + Math.cos(ang) * (rad + 1.5);
      const spkY = t.y + Math.sin(ang) * (rad + 1.5);
      c.fillStyle = i % 2 === 0 ? pCol : sCol;
      c.fillRect(spkX - 1.5, spkY - 1.5, 3, 3);
    }
    c.restore();
  }
}

function drawChaosIncursionHUD(c, time) {
  if (!G || !G.chaosIncursion || G.chaosTimer <= 0) return;
  const incKey = G.chaosIncursion;
  const conf = typeof CHAOS_INCURSIONS !== 'undefined' ? CHAOS_INCURSIONS[incKey] : null;
  if (!conf) return;

  c.save();
  const bw = 280, bh = 38;
  const bx = (W - bw) / 2, by = 16;
  const pulse = 0.5 + 0.5 * Math.sin(time * 6);

  // Background box
  c.fillStyle = 'rgba(15, 23, 42, 0.92)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = conf.color;
  c.lineWidth = 2;
  c.strokeRect(bx, by, bw, bh);

  // Warning icon / pulses
  c.fillStyle = conf.color;
  c.globalAlpha = 0.8 + 0.2 * pulse;
  c.font = '800 11px ' + FONT;
  c.textAlign = 'left';
  c.fillText('⚠ CHAOS EVENT: ' + conf.name.toUpperCase(), bx + 10, by + 16);

  // Timer & Objective
  c.font = '700 9.5px ' + FONT;
  c.fillStyle = '#f8fafc';
  c.fillText(conf.desc, bx + 10, by + 30);

  c.textAlign = 'right';
  c.font = '800 12px ' + FONT;
  c.fillStyle = '#fbbf24';
  c.fillText(Math.ceil(G.chaosTimer) + 's', bx + bw - 10, by + 23);

  c.restore();
}

function drawTerraScars(c, time) {
  if (!G || !G.terraScars) return;
  c.save();
  for (const key of Object.keys(G.terraScars)) {
    const scar = G.terraScars[key];
    const parts = key.split(',');
    const col = parseInt(parts[0], 10), row = parseInt(parts[1], 10);
    const gx = col * TILE, gy = row * TILE;

    // Scorched fractured bedrock
    c.fillStyle = '#1c0d0d';
    c.fillRect(gx + 1, gy + 1, TILE - 2, TILE - 2);

    // Glowing magma fissure cracks
    const pulse = 0.5 + 0.5 * Math.sin(time * 3 + col * 2);
    c.strokeStyle = 'rgba(239, 68, 68, ' + (0.4 + 0.4 * pulse) + ')';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(gx + 6, gy + 8);
    c.lineTo(gx + 18, gy + 22);
    c.lineTo(gx + 14, gy + 36);
    c.moveTo(gx + 34, gy + 10);
    c.lineTo(gx + 22, gy + 26);
    c.lineTo(gx + 36, gy + 38);
    c.stroke();

    // Red fracture hazard border
    c.strokeStyle = '#ef444488';
    c.lineWidth = 1;
    c.strokeRect(gx + 2, gy + 2, TILE - 4, TILE - 4);

    // Countdown tag
    c.fillStyle = '#fca5a5';
    c.font = '800 8.5px ' + FONT;
    c.textAlign = 'center';
    c.fillText('SCAR ' + scar.wavesLeft + 'W', gx + TILE / 2, gy + TILE / 2 + 3);
  }
  c.restore();
}

function drawHarmonicLattices(c, time) {
  if (!G || !G.harmonicLattices || G.harmonicLattices.length === 0) return;
  c.save();
  for (const lat of G.harmonicLattices) {
    if (!lat.t1 || !lat.t2 || !lat.t3) continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    const col = lat.color || '#38bdf8';

    // Triangle fill
    c.beginPath();
    c.moveTo(lat.t1.x, lat.t1.y);
    c.lineTo(lat.t2.x, lat.t2.y);
    c.lineTo(lat.t3.x, lat.t3.y);
    c.closePath();
    c.fillStyle = col + (lat.type === 'singularity' ? '1a' : '22');
    c.fill();

    // Resonant pulsing boundary
    c.strokeStyle = col;
    c.globalAlpha = 0.4 + 0.3 * pulse;
    c.lineWidth = 2;
    c.setLineDash([8, 4]);
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 1.0;

    // Centroid resonance marker
    const cx = (lat.t1.x + lat.t2.x + lat.t3.x) / 3;
    const cy = (lat.t1.y + lat.t2.y + lat.t3.y) / 3;
    c.fillStyle = col;
    c.beginPath();
    c.arc(cx, cy, 4 + pulse * 2, 0, Math.PI * 2);
    c.fill();
    c.font = '800 8px ' + FONT;
    c.textAlign = 'center';
    c.fillText(lat.name ? lat.name.toUpperCase() : 'HARMONIC', cx, cy - 8);
  }
  c.restore();
}

/* ============================================================
   BASTION TD 13.0: VISCERAL RESONANCE & KINETIC TRANSCENDENCE RENDERERS
   ============================================================ */

function drawDebris(c, time) {
  if (!G || !G.debris || G.debris.length === 0) return;
  c.save();
  for (const d of G.debris) {
    const alpha = clamp(d.life / 0.5, 0, 1);
    c.globalAlpha = alpha;
    c.save();
    c.translate(d.x, d.y);
    c.rotate(d.angle || 0);
    const sz = d.size || 4;
    c.fillStyle = d.color || '#94a3b8';
    c.strokeStyle = '#0f172a';
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(-sz, -sz * 0.7);
    c.lineTo(sz, -sz * 0.4);
    c.lineTo(sz * 0.6, sz);
    c.lineTo(-sz * 0.8, sz * 0.8);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
  }
  c.restore();
}

function drawMoltenSlags(c, time) {
  if (!G || !G.moltenSlags || G.moltenSlags.length === 0) return;
  c.save();
  for (const s of G.moltenSlags) {
    const alpha = clamp(s.life / 1.0, 0, 0.85);
    const pulse = 0.5 + 0.5 * Math.sin(time * 6 + s.id);
    const r = (s.r || 38);
    const grad = c.createRadialGradient(s.x, s.y, 2, s.x, s.y, r);
    grad.addColorStop(0, 'rgba(249,115,22,' + alpha + ')');
    grad.addColorStop(0.5, 'rgba(234,88,12,' + (alpha * 0.7) + ')');
    grad.addColorStop(1, 'rgba(127,29,29,0)');
    c.fillStyle = grad;
    c.beginPath();
    c.arc(s.x, s.y, r, 0, Math.PI * 2);
    c.fill();

    // Fiery crack lines
    c.strokeStyle = 'rgba(254,240,138,' + (alpha * (0.6 + 0.4 * pulse)) + ')';
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(s.x - r * 0.5, s.y - r * 0.2);
    c.lineTo(s.x, s.y);
    c.lineTo(s.x + r * 0.4, s.y + r * 0.3);
    c.moveTo(s.x - r * 0.2, s.y + r * 0.4);
    c.lineTo(s.x, s.y);
    c.lineTo(s.x + r * 0.3, s.y - r * 0.4);
    c.stroke();
  }
  c.restore();
}

function drawIncomingMortars(c, time) {
  if (!G || !G.incomingMortars || G.incomingMortars.length === 0) return;
  c.save();
  for (const m of G.incomingMortars) {
    const isRefl = m.reflected;
    const col = isRefl ? '#38bdf8' : '#f97316';

    // Target crosshair
    const targetPulse = 0.6 + 0.4 * Math.sin(time * 12);
    c.strokeStyle = isRefl ? 'rgba(56,189,248,' + targetPulse + ')' : 'rgba(239,68,68,' + targetPulse + ')';
    c.lineWidth = 1.8;
    c.beginPath();
    c.arc(m.tx, m.ty, 18, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(m.tx - 24, m.ty); c.lineTo(m.tx + 24, m.ty);
    c.moveTo(m.tx, m.ty - 24); c.lineTo(m.tx, m.ty + 24);
    c.stroke();

    // Shadow on ground
    const groundX = lerp(m.sx, m.tx, m.progress);
    const groundY = lerp(m.sy, m.ty, m.progress);
    c.fillStyle = 'rgba(15,23,42,0.45)';
    c.beginPath();
    c.ellipse(groundX, groundY, 12, 6, 0, 0, Math.PI * 2);
    c.fill();

    // Flying projectile
    c.fillStyle = isRefl ? '#67e8f9' : '#fed7aa';
    c.strokeStyle = col;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(m.x, m.y, isRefl ? 7 : 6, 0, Math.PI * 2);
    c.fill();
    c.stroke();

    // Glow aura
    c.fillStyle = isRefl ? 'rgba(56,189,248,0.35)' : 'rgba(249,115,22,0.35)';
    c.beginPath();
    c.arc(m.x, m.y, 14, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

function drawChronosSpear(c, time) {
  if (!G || !G.chronosSpearActive) return;
  const sp = G.chronosSpearActive;
  c.save();
  if (sp.state === 'targeting') {
    const pulse = 0.5 + 0.5 * Math.sin(time * 15);
    c.strokeStyle = 'rgba(239,68,68,' + (0.6 + 0.4 * pulse) + ')';
    c.lineWidth = 3;
    c.setLineDash([12, 6]);
    c.beginPath();
    c.moveTo(sp.tx, -50);
    c.lineTo(sp.tx, sp.ty);
    c.stroke();
    c.setLineDash([]);

    c.strokeStyle = '#ef4444';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(sp.tx, sp.ty, 32 + (1 - sp.t / sp.maxT) * 40, 0, Math.PI * 2);
    c.stroke();
    c.font = '800 11px ' + FONT;
    c.fillStyle = '#ef4444';
    c.textAlign = 'center';
    c.fillText('ORBITAL LOCK: ' + (Math.ceil((sp.maxT - sp.t) * 10) / 10).toFixed(1) + 's', sp.tx, sp.ty + 46);
  } else if (sp.state === 'chasm') {
    const alpha = clamp(sp.maxT - sp.t, 0, 1);
    const rad = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.chronosSpear && VISCERAL_CONFIG.chronosSpear.chasmRadius) ? VISCERAL_CONFIG.chronosSpear.chasmRadius : 110;
    const spin = time * 4;

    const g = c.createRadialGradient(sp.tx, sp.ty, 5, sp.tx, sp.ty, rad);
    g.addColorStop(0, 'rgba(15,23,42,' + (0.95 * alpha) + ')');
    g.addColorStop(0.3, 'rgba(56,189,248,' + (0.45 * alpha) + ')');
    g.addColorStop(0.7, 'rgba(147,51,234,' + (0.35 * alpha) + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(sp.tx, sp.ty, rad, 0, Math.PI * 2);
    c.fill();

    c.fillStyle = '#020617';
    c.beginPath();
    c.arc(sp.tx, sp.ty, 22, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 2.5;
    c.stroke();

    for (let i = 0; i < 3; i++) {
      const armAngle = spin + (i * Math.PI * 2) / 3;
      c.strokeStyle = i % 2 === 0 ? 'rgba(56,189,248,0.7)' : 'rgba(192,132,252,0.7)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(sp.tx, sp.ty, 40 + i * 18, armAngle, armAngle + Math.PI * 0.7);
      c.stroke();
    }
  }
  c.restore();
}

function drawHarmonicCadenceVfx(c, time) {
  if (!G || G.harmonicCadenceT <= 0) return;
  c.save();
  const pulse = 0.5 + 0.5 * Math.sin(time * 10);
  const hue = Math.floor((time * 120) % 360);
  const col = 'hsl(' + hue + ', 90%, 60%)';
  c.strokeStyle = col;
  c.lineWidth = 6 + pulse * 4;
  c.strokeRect(3, 3, W - 6, H - 6);

  c.fillStyle = 'rgba(15,23,42,0.85)';
  c.strokeStyle = col;
  c.lineWidth = 2;
  rr(c, W / 2 - 130, 8, 260, 26, 6);
  c.fill();
  c.stroke();

  c.font = '800 11px ' + FONT;
  c.fillStyle = col;
  c.textAlign = 'center';
  c.fillText('★ HARMONIC CADENCE OVERDRIVE (' + Math.ceil(G.harmonicCadenceT) + 's) ★', W / 2, 25);
  c.restore();
}

function drawCitadelAegisVfx(c, time) {
  if (!G) return;
  if (G.aegisLockdownT > 0) {
    c.save();
    const pulse = 0.5 + 0.5 * Math.sin(time * 16);
    c.strokeStyle = 'rgba(6,182,212,' + (0.5 + 0.3 * pulse) + ')';
    c.lineWidth = 8;
    c.strokeRect(4, 4, W - 8, H - 8);

    c.fillStyle = 'rgba(6,182,212,0.06)';
    c.fillRect(0, 0, W, H);
    c.restore();
  }
}

function drawMechRadioHUD(c, time) {
  if (!G || !G.mechRadioMessage) return;
  const msg = G.mechRadioMessage;
  c.save();
  const alpha = clamp(msg.t / 0.5, 0, 1);
  c.globalAlpha = alpha;

  const rx = W - 320, ry = 48, rw = 305, rh = 40;
  c.fillStyle = 'rgba(11,15,23,0.92)';
  c.strokeStyle = msg.color || '#38bdf8';
  c.lineWidth = 1.5;
  rr(c, rx, ry, rw, rh, 5);
  c.fill();
  c.stroke();

  c.strokeStyle = msg.color || '#38bdf8';
  c.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const waveH = Math.abs(Math.sin(time * 8 + i)) * 14 + 4;
    c.beginPath();
    c.moveTo(rx + 14 + i * 5, ry + 20 - waveH / 2);
    c.lineTo(rx + 14 + i * 5, ry + 20 + waveH / 2);
    c.stroke();
  }

  c.font = '800 9.5px ' + FONT;
  c.fillStyle = '#f8fafc';
  c.textAlign = 'left';
  c.fillText(msg.text, rx + 40, ry + 24);
  c.restore();
}

function drawKillStreakHUD(c, time) {
  if (!G || !G.killStreak || G.killStreak < 3 || G.killStreakTimer <= 0) return;
  c.save();
  const kx = W / 2, ky = 72;
  const timerPct = clamp(G.killStreakTimer / ((typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.combos) ? VISCERAL_CONFIG.combos.streakWindow : 1.1), 0, 1);
  const col = G.killStreak >= 20 ? '#c084fc' : G.killStreak >= 10 ? '#f97316' : '#fbbf24';

  c.fillStyle = 'rgba(11,15,23,0.85)';
  c.strokeStyle = col;
  c.lineWidth = 1.5;
  rr(c, kx - 70, ky - 18, 140, 28, 4);
  c.fill();
  c.stroke();

  c.fillStyle = col;
  c.fillRect(kx - 65, ky + 6, 130 * timerPct, 3);

  c.font = '800 11.5px ' + FONT;
  c.fillStyle = col;
  c.textAlign = 'center';
  c.fillText('COMBO ' + G.killStreak + 'x RAMPAGE', kx, ky);
  c.restore();
}

/* ============================================================
   BASTION TD 14.0: THE OMNI-RESONANCE MATRIX RENDERING
   ============================================================ */

function drawSteamClouds(c, time) {
  if (!G || !G.steamClouds || G.steamClouds.length === 0) return;
  c.save();
  for (const s of G.steamClouds) {
    const alpha = Math.min(0.65, s.life / 3.0);
    c.fillStyle = 'rgba(224, 242, 254, ' + (alpha * 0.45) + ')';
    c.strokeStyle = 'rgba(255, 255, 255, ' + (alpha * 0.75) + ')';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(s.x, s.y, s.r || 60, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    for (let i = 0; i < 3; i++) {
      const a = (time * 1.5) + (i * Math.PI * 2 / 3);
      const px = s.x + Math.cos(a) * 18, py = s.y + Math.sin(a) * 18;
      c.beginPath();
      c.arc(px, py, (s.r || 60) * 0.45, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

function drawBioGasClouds(c, time) {
  if (!G || !G.bioGasClouds || G.bioGasClouds.length === 0) return;
  c.save();
  for (const g of G.bioGasClouds) {
    const alpha = Math.min(0.70, g.life / 4.0);
    c.fillStyle = 'rgba(34, 197, 94, ' + (alpha * 0.35) + ')';
    c.strokeStyle = 'rgba(74, 222, 128, ' + (alpha * 0.8) + ')';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(g.x, g.y, g.r || 70, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    for (let i = 0; i < 4; i++) {
      const a = (time * 2.0) + (i * Math.PI / 2);
      const px = g.x + Math.cos(a) * 22, py = g.y + Math.sin(a) * 22;
      c.fillStyle = 'rgba(234, 179, 8, ' + (alpha * 0.5) + ')';
      c.beginPath();
      c.arc(px, py, 6 + Math.sin(time * 5 + i) * 3, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.restore();
}

function drawTetherBeam(c, time) {
  if (!G || !G.tetherActive || !G.mech || !G.tetherActive.tower) return;
  const t = G.tetherActive.tower, m = G.mech;
  c.save();
  c.strokeStyle = '#38bdf8';
  c.lineWidth = 3.5 + Math.sin(time * 15) * 1.5;
  c.beginPath();
  c.moveTo(m.x, m.y);
  const midX = (m.x + t.x) / 2 + (Math.random() - 0.5) * 10;
  const midY = (m.y + t.y) / 2 + (Math.random() - 0.5) * 10;
  c.quadraticCurveTo(midX, midY, t.x, t.y);
  c.stroke();
  c.strokeStyle = '#ffffff';
  c.lineWidth = 1.5;
  c.stroke();
  glow(c, t.x, t.y, 20, '#38bdf8', 0.8);
  c.restore();
}

function drawCarriedTower(c, time) {
  if (!G || !G.carriedTower || !G.mech) return;
  const t = G.carriedTower, m = G.mech;
  c.save();
  c.translate(m.x, m.y - 18);
  c.strokeStyle = '#f59e0b';
  c.lineWidth = 2;
  c.setLineDash([3, 3]);
  c.strokeRect(-12, -12, 24, 24);
  c.setLineDash([]);
  c.fillStyle = 'rgba(245, 158, 11, 0.4)';
  c.fillRect(-10, -10, 20, 20);
  c.fillStyle = '#fff';
  c.font = '800 8px ' + FONT;
  c.textAlign = 'center';
  c.fillText('CARRIED', 0, -14);
  c.restore();
}

function drawCustomTowers(c, time) {
  if (!G || !G.customChassis || G.customChassis.length === 0) return;
  c.save();
  for (const t of G.customChassis) {
    if (t.isCarried) continue;
    c.save();
    c.translate(t.x, t.y);
    if (t.chassis === 'hex_hover_drone') {
      c.strokeStyle = '#06b6d4';
      c.lineWidth = 2;
      c.fillStyle = 'rgba(6, 182, 212, 0.2)';
      c.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const px = Math.cos(a) * 16, py = Math.sin(a) * 16;
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.closePath();
      c.fill(); c.stroke();
    } else if (t.chassis === 'pneumatic_biped') {
      c.fillStyle = '#475569';
      c.fillRect(-12, -12, 24, 24);
      c.strokeStyle = '#f59e0b';
      c.lineWidth = 1.5;
      c.strokeRect(-12, -12, 24, 24);
    } else {
      c.fillStyle = '#1e293b';
      c.fillRect(-14, -14, 28, 28);
      c.strokeStyle = '#e2e8f0';
      c.lineWidth = 2;
      c.strokeRect(-14, -14, 28, 28);
    }

    c.rotate(t.angle || 0);
    c.fillStyle = t.payload === 'tesla_arc' ? '#38bdf8' : (t.payload === 'tachyon_rail' ? '#f43f5e' : '#f59e0b');
    c.fillRect(0, -4, 16, 8);
    c.restore();
  }
  c.restore();
}

/* ============================================================
   BASTION TD 15.0: APEX ASCENDANT RENDERING ROUTINES
   ============================================================ */

function drawChronoEchoes(c, time) {
  if (!G) return;
  if (G.chronoAnchor && G.chronoAnchor.active) {
    const a = G.chronoAnchor;
    c.save();
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    c.strokeStyle = 'rgba(56, 189, 248, ' + (0.4 + 0.4 * pulse) + ')';
    c.lineWidth = 2;
    c.beginPath();
    c.arc(a.x, a.y, 22 + pulse * 8, 0, TAU);
    c.stroke();

    c.fillStyle = 'rgba(56, 189, 248, 0.2)';
    c.beginPath();
    c.arc(a.x, a.y, 16, 0, TAU);
    c.fill();

    c.strokeStyle = '#38bdf8';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(a.x + Math.cos(time * 3) * 12, a.y + Math.sin(time * 3) * 12);
    c.stroke();

    c.font = '800 10px ' + FONT;
    c.fillStyle = '#38bdf8';
    c.textAlign = 'center';
    c.fillText('ANCHOR [' + Math.max(0, a.t).toFixed(1) + 's]', a.x, a.y - 28);
    c.restore();
  }

  if (G.temporalEchoes && G.temporalEchoes.length > 0) {
    c.save();
    for (const echo of G.temporalEchoes) {
      const alpha = clamp(echo.life / (echo.maxLife || 4.0), 0, 1);
      c.globalAlpha = alpha * 0.75;
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 1.5;
      c.setLineDash([4, 3]);
      c.beginPath();
      c.arc(echo.x, echo.y, 18, 0, TAU);
      c.stroke();

      if (echo.targetX !== undefined && echo.targetY !== undefined) {
        c.strokeStyle = 'rgba(56, 189, 248, 0.5)';
        c.lineWidth = 1.2;
        c.beginPath();
        c.moveTo(echo.x, echo.y);
        c.lineTo(echo.targetX, echo.targetY);
        c.stroke();
      }
    }
    c.setLineDash([]);
    c.restore();
  }
}

function drawGeomorphicFissures(c, time) {
  if (!G || !G.geomorphicFissures || G.geomorphicFissures.length === 0) return;
  c.save();
  for (const fis of G.geomorphicFissures) {
    const alpha = clamp(fis.life / (fis.maxLife || 14.0), 0, 1);
    c.globalAlpha = alpha;
    c.strokeStyle = 'rgba(239, 68, 68, 0.35)';
    c.lineWidth = 14;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(fis.x1, fis.y1);
    c.lineTo(fis.x2, fis.y2);
    c.stroke();

    c.strokeStyle = '#f97316';
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(fis.x1, fis.y1);
    c.lineTo(fis.x2, fis.y2);
    c.stroke();

    c.strokeStyle = '#fef08a';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(fis.x1, fis.y1);
    c.lineTo(fis.x2, fis.y2);
    c.stroke();
  }
  c.restore();
}

function drawZeroGravityFields(c, time) {
  if (!G || !G.zeroGravityFields || G.zeroGravityFields.length === 0) return;
  c.save();
  for (const zg of G.zeroGravityFields) {
    const alpha = clamp(zg.life / (zg.maxLife || 10.0), 0, 1);
    c.globalAlpha = alpha;
    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    
    c.fillStyle = 'rgba(6, 182, 212, 0.12)';
    c.beginPath();
    c.arc(zg.x, zg.y, zg.r, 0, TAU);
    c.fill();

    c.strokeStyle = 'rgba(192, 132, 252, ' + (0.4 + 0.3 * pulse) + ')';
    c.lineWidth = 2.5;
    c.setLineDash([8, 6]);
    c.beginPath();
    c.arc(zg.x, zg.y, zg.r, 0, TAU);
    c.stroke();

    c.font = '800 9px ' + FONT;
    c.fillStyle = '#67e8f9';
    c.textAlign = 'center';
    c.fillText('ZERO-G FIELD', zg.x, zg.y - zg.r - 4);
  }
  c.setLineDash([]);
  c.restore();
}

function drawFinisherPrompt(c, time) {
  if (!G || !G.finisherPrompt || !G.finisherPrompt.boss || G.finisherPrompt.boss.dead) return;
  const b = G.finisherPrompt.boss;
  c.save();
  const pulse = 0.5 + 0.5 * Math.sin(time * 12);
  const px = b.x, py = b.y - (b.r || 30) - 38;

  c.strokeStyle = '#f43f5e';
  c.lineWidth = 2.5;
  const sz = 24 + pulse * 6;
  c.strokeRect(b.x - sz / 2, b.y - sz / 2, sz, sz);

  c.fillStyle = 'rgba(244, 63, 94, 0.9)';
  c.fillRect(px - 58, py - 12, 116, 24);
  c.strokeStyle = '#fff';
  c.lineWidth = 1.5;
  c.strokeRect(px - 58, py - 12, 116, 24);

  c.font = '900 12px ' + FONT;
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.fillText('⚡ [F] EXECUTE ⚡', px, py + 4);
  c.restore();
}

function drawAdrenalineHeatBorder(c, time) {
  if (!G || !G.adrenalineHeat || G.adrenalineHeat < 2) return;
  c.save();
  const heat = G.adrenalineHeat;
  const pulse = 0.5 + 0.5 * Math.sin(time * (4 + heat * 2));
  const intensity = (heat - 1) / 4;
  c.strokeStyle = 'rgba(244, 63, 94, ' + (0.25 + 0.35 * intensity * pulse) + ')';
  c.lineWidth = 6 + heat * 2;
  c.strokeRect(4, 4, W - 8, H - 8);

  c.fillStyle = 'rgba(15, 23, 42, 0.85)';
  c.fillRect(W / 2 - 120, 4, 240, 22);
  c.strokeStyle = '#f43f5e';
  c.lineWidth = 1.5;
  c.strokeRect(W / 2 - 120, 4, 240, 22);

  c.font = '800 11px ' + FONT;
  c.fillStyle = '#f43f5e';
  c.textAlign = 'center';
  c.fillText('🔥 HEAT STREAK ' + heat + 'x (' + ((heat - 1) * 100) + '% BOUNTY) 🔥', W / 2, 19);
  c.restore();
}

/* ============================================================
   BASTION TD 16.0: ADAPTIVE ENTROPY RENDERING ROUTINES
   ============================================================ */

function drawTacticalVersatilityMeter(c, time) {
  if (!G || !G.entropy) return;
  const rank = G.entropy.tvmRank || 'B';
  const cfg = (typeof ENTROPY_CONFIG !== 'undefined' && ENTROPY_CONFIG.ranks && ENTROPY_CONFIG.ranks[rank]) ? ENTROPY_CONFIG.ranks[rank] : { color: '#fbbf24', mult: 1.25, name: 'Tactician' };
  
  c.save();
  const bx = W - 230, by = 10, bw = 215, bh = 22;
  c.fillStyle = 'rgba(15, 23, 42, 0.85)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = cfg.color;
  c.lineWidth = 1.5;
  c.strokeRect(bx, by, bw, bh);

  c.fillStyle = cfg.color;
  c.fillRect(bx, by, 32, bh);
  c.font = '900 12px ' + FONT;
  c.fillStyle = '#0f172a';
  c.textAlign = 'center';
  c.fillText(rank, bx + 16, by + 16);

  c.font = '800 10px ' + FONT;
  c.fillStyle = cfg.color;
  c.textAlign = 'left';
  c.fillText('STYLE: ' + cfg.name.toUpperCase(), bx + 38, by + 15);

  c.font = '700 9.5px ' + FONT;
  c.fillStyle = '#cbd5e1';
  c.textAlign = 'right';
  c.fillText(cfg.mult + 'x SCORE', bx + bw - 6, by + 15);
  c.restore();
}

function drawFlankBreachIndicator(c, time) {
  if (!G || !G.entropy) return;
  if (G.entropy.flankBreachWarningT > 0) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 12);
    c.save();
    c.fillStyle = 'rgba(249, 115, 22, ' + (0.2 + 0.25 * pulse) + ')';
    const startPt = (typeof PATH_BREACH !== 'undefined' && PATH_BREACH.length > 0) ? PATH_BREACH[0] : { x: 100, y: 100 };
    c.beginPath();
    c.arc(startPt.x, startPt.y, 40 + pulse * 10, 0, TAU);
    c.fill();
    c.strokeStyle = '#f97316';
    c.lineWidth = 2;
    c.stroke();

    c.font = '800 10px ' + FONT;
    c.fillStyle = '#f97316';
    c.textAlign = 'center';
    c.fillText('⚠️ FLANK BURROWING (' + G.entropy.flankBreachWarningT.toFixed(1) + 's)', startPt.x, startPt.y - 25);
    c.restore();
  }

  if (G.entropy.flankBreachActiveT > 0 && typeof PATH_BREACH !== 'undefined' && PATH_BREACH.length > 1) {
    c.save();
    c.strokeStyle = 'rgba(244, 63, 94, 0.7)';
    c.lineWidth = 4;
    c.setLineDash([8, 6]);
    c.beginPath();
    c.moveTo(PATH_BREACH[0].x, PATH_BREACH[0].y);
    for (let i = 1; i < PATH_BREACH.length; i++) {
      c.lineTo(PATH_BREACH[i].x, PATH_BREACH[i].y);
    }
    c.stroke();
    c.setLineDash([]);
    c.restore();
  }
}

function drawSyndicateSiphonRig(c, time) {
  if (!G || !G.entropy || !G.entropy.siphonRig || G.entropy.siphonRig.dead) return;
  const rig = G.entropy.siphonRig;
  c.save();

  const bx = typeof BASE_PT !== 'undefined' ? BASE_PT.x : (W - 80);
  const by = typeof BASE_PT !== 'undefined' ? BASE_PT.y : (H / 2);
  c.strokeStyle = 'rgba(192, 132, 252, 0.6)';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(rig.x, rig.y);
  c.lineTo(bx, by);
  c.stroke();

  c.fillStyle = 'rgba(15, 23, 42, 0.9)';
  c.fillRect(rig.x - 22, rig.y - 22, 44, 44);
  c.strokeStyle = '#c084fc';
  c.lineWidth = 2;
  c.strokeRect(rig.x - 22, rig.y - 22, 44, 44);

  c.strokeStyle = '#e879f9';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(rig.x, rig.y);
  c.lineTo(rig.x + Math.cos(time * 4) * 16, rig.y + Math.sin(time * 4) * 16);
  c.stroke();

  c.font = '800 9px ' + FONT;
  c.fillStyle = '#e879f9';
  c.textAlign = 'center';
  c.fillText('SIPHON RIG', rig.x, rig.y - 28);
  c.fillText('-' + Math.round(rig.siphonedGold || 0) + 'G DRAINED', rig.x, rig.y + 35);
  c.restore();
}

function drawThermalMicroVortex(c, time) {
  if (!G || !G.entropy || !G.entropy.clusterOverheated) return;
  c.save();
  let cx = 0, cy = 0, count = 0;
  for (const t of (G.towers || [])) {
    cx += t.x; cy += t.y; count++;
  }
  if (count > 0) {
    cx /= count; cy /= count;
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    c.strokeStyle = 'rgba(249, 115, 22, ' + (0.2 + 0.15 * pulse) + ')';
    c.lineWidth = 3;
    c.setLineDash([6, 6]);
    c.beginPath();
    c.arc(cx, cy, 70 + pulse * 10, 0, TAU);
    c.stroke();
    c.setLineDash([]);
    c.font = '800 8.5px ' + FONT;
    c.fillStyle = '#f97316';
    c.textAlign = 'center';
    c.fillText('THERMAL MICRO-VORTEX (+75% HEAT)', cx, cy - 80);
  }
  c.restore();
}

/* ============================================================
   17.0 THE CHRONO-TACTICAL SINGULARITY RENDERING SYSTEMS
   ============================================================ */

function drawHostileProjectiles(c, time) {
  if (!G || !G.hostileProjectiles || G.hostileProjectiles.length === 0) return;
  c.save();
  for (const p of G.hostileProjectiles) {
    // Ballistic Shadow on Ground
    const shadowY = p.sy + (p.ty - p.sy) * (p.progress || 0);
    c.fillStyle = 'rgba(0, 0, 0, 0.35)';
    c.beginPath();
    c.ellipse(p.x, shadowY, 12, 6, 0, 0, TAU);
    c.fill();

    // Flight Trail
    c.strokeStyle = p.deflected ? 'rgba(56, 189, 248, 0.45)' : 'rgba(239, 68, 68, 0.45)';
    c.lineWidth = 2;
    c.setLineDash([4, 4]);
    c.beginPath();
    c.moveTo(p.sx, p.sy);
    c.lineTo(p.x, p.y);
    c.stroke();
    c.setLineDash([]);

    // Projectile Core
    c.fillStyle = p.deflected ? '#38bdf8' : '#ef4444';
    c.beginPath();
    c.arc(p.x, p.y, p.deflected ? 9 : 7, 0, TAU);
    c.fill();

    // Parry Window Prompt Ring
    if (p.parryWindow && !p.deflected) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 18);
      c.strokeStyle = '#fbbf24';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(p.x, p.y, 18 + pulse * 6, 0, TAU);
      c.stroke();

      c.font = '800 11px ' + FONT;
      c.fillStyle = '#fbbf24';
      c.textAlign = 'center';
      c.fillText('[SPACE] PARRY!', p.x, p.y - 20);
    } else if (p.deflected) {
      c.font = '800 10px ' + FONT;
      c.fillStyle = '#38bdf8';
      c.textAlign = 'center';
      c.fillText('DEFLECTED 300%', p.x, p.y - 14);
    }
  }
  c.restore();
}

function drawLootParticles(c, time) {
  if (!G || !G.lootParticles || G.lootParticles.length === 0) return;
  c.save();
  for (const lp of G.lootParticles) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 12 + lp.x);
    c.fillStyle = lp.color || '#38bdf8';
    c.beginPath();
    c.arc(lp.x, lp.y, 3.5 + pulse * 1.5, 0, TAU);
    c.fill();
    c.strokeStyle = '#ffffff';
    c.lineWidth = 1;
    c.stroke();
  }
  c.restore();
}

function drawHarmonicBeams(c, time) {
  if (!G || !G.harmonicBeams || G.harmonicBeams.length === 0) return;
  c.save();
  for (const hb of G.harmonicBeams) {
    if (!hb.t1 || !hb.t2 || !hb.t3) continue;
    const alpha = clamp(hb.life / hb.maxLife, 0, 1);
    c.strokeStyle = 'rgba(56, 189, 248, ' + (0.75 * alpha) + ')';
    c.lineWidth = 3.5;
    c.beginPath();
    c.moveTo(hb.t1.x, hb.t1.y);
    c.lineTo(hb.t2.x, hb.t2.y);
    c.lineTo(hb.t3.x, hb.t3.y);
    c.closePath();
    c.stroke();

    c.fillStyle = 'rgba(56, 189, 248, ' + (0.08 * alpha) + ')';
    c.fill();
  }
  c.restore();
}

function drawGhostEntities(c, time) {
  if (!G || !G.paradox || !G.paradox.active || !G.paradox.ghostEntities) return;
  c.save();
  for (const ge of G.paradox.ghostEntities) {
    if (ge.type === 'ghost_mech') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 10);
      c.fillStyle = 'rgba(56, 189, 248, ' + (0.35 + 0.2 * pulse) + ')';
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(ge.x, ge.y, 24, 0, TAU);
      c.fill();
      c.stroke();

      c.font = '800 9px ' + FONT;
      c.fillStyle = '#38bdf8';
      c.textAlign = 'center';
      c.fillText('GHOST MECH [PAST]', ge.x, ge.y - 28);
    }
  }
  c.restore();
}

function drawTemporalParadoxHUD(c, time) {
  if (!G || !G.paradox || !G.paradox.active) return;
  c.save();
  const p = G.paradox;
  const pulse = 0.5 + 0.5 * Math.sin(time * 8);

  // Screen-Edge Chromatic Glitch Border
  c.strokeStyle = 'rgba(56, 189, 248, ' + (0.4 + 0.3 * pulse) + ')';
  c.lineWidth = 6;
  c.strokeRect(3, 3, W - 6, H - 6);

  // Top Center HUD Banner
  const bw = 360, bh = 32, bx = W / 2 - bw / 2, by = 16;
  c.fillStyle = 'rgba(15, 23, 42, 0.9)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = '#38bdf8';
  c.lineWidth = 1.5;
  c.strokeRect(bx, by, bw, bh);

  // Remaining Paradox Countdown Bar
  const pct = clamp(p.timer / p.maxDuration, 0, 1);
  c.fillStyle = 'rgba(56, 189, 248, 0.4)';
  c.fillRect(bx + 4, by + bh - 6, (bw - 8) * pct, 3);

  c.font = '800 12px ' + FONT;
  c.fillStyle = '#38bdf8';
  c.textAlign = 'center';
  c.fillText('⏳ TEMPORAL PARADOX: ' + p.timer.toFixed(1) + 's (GHOST FLEET ONLINE)', W / 2, by + 18);
  c.restore();
}

/* ============================================================
   18.0 THE CATACLYSMIC CONVERGENCE & OMEGA CRISIS RENDERING
   ============================================================ */

function drawMagmaFissures(c, time) {
  if (!G || !G.cataclysm || !G.cataclysm.fissures || G.cataclysm.fissures.length === 0) return;
  c.save();
  for (const f of G.cataclysm.fissures) {
    if (f.warningT > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 14);
      c.strokeStyle = 'rgba(239, 68, 68, ' + (0.4 + 0.5 * pulse) + ')';
      c.lineWidth = 3;
      c.setLineDash([12, 8]);
      c.beginPath();
      c.moveTo(f.x1, f.y1);
      c.lineTo(f.x2, f.y2);
      c.stroke();
      c.setLineDash([]);

      const mx = (f.x1 + f.x2) / 2, my = (f.y1 + f.y2) / 2;
      c.font = '800 11px ' + FONT;
      c.fillStyle = '#ef4444';
      c.textAlign = 'center';
      c.fillText('⚠ FAULT LINE WARNING: ' + f.warningT.toFixed(1) + 's', mx, my - 10);
    } else if (f.activeT > 0) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 8 + f.x1);
      c.strokeStyle = 'rgba(234, 88, 12, ' + (0.5 + 0.4 * pulse) + ')';
      c.lineWidth = 14;
      c.beginPath();
      c.moveTo(f.x1, f.y1);
      c.lineTo(f.x2, f.y2);
      c.stroke();

      c.strokeStyle = '#fef08a';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(f.x1, f.y1);
      c.lineTo(f.x2, f.y2);
      c.stroke();
    }
  }
  c.restore();
}

function drawCataclysmEffects(c, time) {
  if (!G || !G.cataclysm) return;
  c.save();
  const sW = typeof W !== 'undefined' ? W : 960;
  const sH = typeof H !== 'undefined' ? H : 600;

  if (G.cataclysm.blizzardActive) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3);
    c.strokeStyle = 'rgba(56, 189, 248, ' + (0.25 + 0.15 * pulse) + ')';
    c.lineWidth = 16;
    c.strokeRect(8, 8, sW - 16, sH - 16);

    c.fillStyle = 'rgba(224, 242, 254, 0.6)';
    for (let i = 0; i < 20; i++) {
      const sx = (i * 49 + time * 35) % sW;
      const sy = (i * 31 + time * 65) % sH;
      c.beginPath();
      c.arc(sx, sy, 1.5 + (i % 3), 0, TAU);
      c.fill();
    }
  }

  if (G.cataclysm.ionSurgeActive) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 9);
    c.strokeStyle = 'rgba(34, 211, 238, ' + (0.2 + 0.2 * pulse) + ')';
    c.lineWidth = 8;
    c.strokeRect(4, 4, sW - 8, sH - 8);
  }
  c.restore();
}

function drawOmegaCrisisEntities(c, time) {
  if (!G || !G.omegaCrisis) return;
  c.save();
  const oc = G.omegaCrisis;

  if (oc.active && oc.type === 'rogue_harvester' && oc.entity) {
    const ent = oc.entity;
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    glow(c, ent.x, ent.y, 45, '#f59e0b', 0.6);
    c.fillStyle = '#1e293b';
    c.beginPath();
    c.arc(ent.x, ent.y, ent.r || 32, 0, TAU);
    c.fill();
    c.strokeStyle = '#f59e0b';
    c.lineWidth = 3;
    c.stroke();

    c.fillStyle = '#f59e0b';
    c.beginPath();
    c.arc(ent.x, ent.y, 12 + pulse * 4, 0, TAU);
    c.fill();

    const hpPct = clamp(ent.hp / ent.maxHp, 0, 1);
    c.fillStyle = 'rgba(15, 23, 42, 0.8)';
    c.fillRect(ent.x - 30, ent.y - (ent.r || 32) - 16, 60, 6);
    c.fillStyle = '#ef4444';
    c.fillRect(ent.x - 30, ent.y - (ent.r || 32) - 16, 60 * hpPct, 6);

    c.font = '800 10px ' + FONT;
    c.fillStyle = '#f59e0b';
    c.textAlign = 'center';
    c.fillText('ROGUE HARVESTER', ent.x, ent.y - (ent.r || 32) - 20);
  }

  if (oc.active && oc.type === 'spore_queen' && oc.entity) {
    const ent = oc.entity;
    glow(c, ent.x, ent.y, 40, '#c084fc', 0.6);
    c.fillStyle = '#3b0764';
    c.beginPath();
    c.arc(ent.x, ent.y, ent.r || 28, 0, TAU);
    c.fill();
    c.strokeStyle = '#c084fc';
    c.lineWidth = 3;
    c.stroke();

    if (ent.tetheredTower && !ent.tetherSevered) {
      c.strokeStyle = 'rgba(192, 132, 252, 0.85)';
      c.lineWidth = 4;
      c.setLineDash([8, 6]);
      c.beginPath();
      c.moveTo(ent.x, ent.y);
      c.lineTo(ent.tetheredTower.x, ent.tetheredTower.y);
      c.stroke();
      c.setLineDash([]);

      c.font = '800 10px ' + FONT;
      c.fillStyle = '#c084fc';
      c.textAlign = 'center';
      c.fillText('MIND CONTROL TETHER', (ent.x + ent.tetheredTower.x) / 2, (ent.y + ent.tetheredTower.y) / 2 - 8);
    }

    c.font = '800 10px ' + FONT;
    c.fillStyle = '#c084fc';
    c.textAlign = 'center';
    c.fillText('SPORE QUEEN', ent.x, ent.y - (ent.r || 28) - 18);
  }

  if (oc.active && oc.type === 'reactor_meltdown' && oc.valves) {
    for (const v of oc.valves) {
      glow(c, v.x, v.y, 30, v.purged ? '#10b981' : '#ef4444', 0.5);
      c.fillStyle = v.purged ? '#064e3b' : '#450a0a';
      c.beginPath();
      c.arc(v.x, v.y, v.r || 24, 0, TAU);
      c.fill();
      c.strokeStyle = v.purged ? '#10b981' : '#ef4444';
      c.lineWidth = 2.5;
      c.stroke();

      c.font = '800 10px ' + FONT;
      c.fillStyle = v.purged ? '#34d399' : '#f87171';
      c.textAlign = 'center';
      c.fillText(v.purged ? 'VALVE ONLINE' : 'STOMP PURGE', v.x, v.y - (v.r || 24) - 8);
    }
  }

  c.restore();
}

function drawOmegaCrisisHUD(c, time) {
  if (!G || !G.omegaCrisis || !G.omegaCrisis.active) return;
  c.save();
  const oc = G.omegaCrisis;
  const sW = typeof W !== 'undefined' ? W : 960;
  const pulse = 0.5 + 0.5 * Math.sin(time * 10);

  c.strokeStyle = 'rgba(239, 68, 68, ' + (0.5 + 0.4 * pulse) + ')';
  c.lineWidth = 5;
  c.strokeRect(4, 4, sW - 8, 48);

  const bw = 400, bh = 34, bx = sW / 2 - bw / 2, by = 12;
  c.fillStyle = 'rgba(15, 23, 42, 0.95)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = '#ef4444';
  c.lineWidth = 2;
  c.strokeRect(bx, by, bw, bh);

  const pct = clamp(oc.timer / oc.maxTimer, 0, 1);
  c.fillStyle = '#ef4444';
  c.fillRect(bx + 4, by + bh - 6, (bw - 8) * pct, 3);

  c.font = '900 13px ' + FONT;
  c.fillStyle = '#ef4444';
  c.textAlign = 'center';
  c.fillText('🚨 CLASS-OMEGA CRISIS: ' + (oc.type ? oc.type.replace('_', ' ').toUpperCase() : '') + ' [' + oc.timer.toFixed(1) + 's]', sW / 2, by + 18);
  c.restore();
}

function drawCrisisTriumph(c, time) {
  if (!G || !G.omegaCrisis || G.omegaCrisis.triumphT <= 0) return;
  c.save();
  const alpha = clamp(G.omegaCrisis.triumphT / 2.5, 0, 1);
  const sW = typeof W !== 'undefined' ? W : 960;
  const sH = typeof H !== 'undefined' ? H : 600;

  const grad = c.createRadialGradient(sW / 2, sH / 2, 80, sW / 2, sH / 2, sW / 1.5);
  grad.addColorStop(0, 'rgba(251, 191, 36, ' + (0.15 * alpha) + ')');
  grad.addColorStop(1, 'rgba(245, 158, 11, ' + (0.45 * alpha) + ')');
  c.fillStyle = grad;
  c.fillRect(0, 0, sW, sH);

  c.font = '900 24px ' + FONT;
  c.fillStyle = '#fef08a';
  c.textAlign = 'center';
  c.shadowColor = '#f59e0b';
  c.shadowBlur = 16;
  c.fillText('★ CRISIS TRIUMPH OVERDRIVE ★', sW / 2, sH / 2 - 40);
  c.font = '800 14px ' + FONT;
  c.fillStyle = '#ffffff';
  c.fillText('+500G · NANITE CORES · TVM SSS OMNI-STRATEGIST', sW / 2, sH / 2 - 16);
  c.restore();
}

// 19.0 The Omni-Synthesis Crucible & Evolutionary Phylogeny Matrix Rendering
function drawFluxConduits(c, time) {
  if (!G || !G.fluxConduits || G.fluxConduits.length === 0) return;
  c.save();
  for (const fc of G.fluxConduits) {
    if (!fc.t1 || !fc.t2) continue;
    const x1 = fc.t1.x, y1 = fc.t1.y, x2 = fc.t2.x, y2 = fc.t2.y;
    const midX = (x1 + x2) / 2, midY = (y1 + y2) / 2;

    if (fc.disabledT > 0) {
      c.setLineDash([4, 4]);
      c.strokeStyle = 'rgba(239, 68, 68, 0.85)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();
      c.setLineDash([]);

      c.font = '800 10px ' + FONT;
      c.fillStyle = '#ef4444';
      c.textAlign = 'center';
      c.fillText('⚡ DISRUPTED', midX, midY - 6);
    } else {
      // Outer glow
      c.strokeStyle = 'rgba(56, 189, 248, 0.35)';
      c.lineWidth = 4.5;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();

      // Inner laser core
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 1.8;
      c.beginPath();
      c.moveTo(x1, y1);
      c.lineTo(x2, y2);
      c.stroke();

      // Energy packet pulse moving along beam
      const prog = (time * 2.0) % 1.0;
      const px = x1 + (x2 - x1) * prog;
      const py = y1 + (y2 - y1) * prog;
      c.fillStyle = '#ffffff';
      c.beginPath();
      c.arc(px, py, 3.2, 0, Math.PI * 2);
      c.fill();

      // Type label
      c.font = '800 9px ' + FONT;
      c.fillStyle = '#38bdf8';
      c.textAlign = 'center';
      const label = fc.type ? fc.type.replace('_', ' ').toUpperCase() : 'FLUX';
      c.fillText(label, midX, midY - 6);
    }
  }
  c.restore();
}

function drawOmniSynthesisVFX(c, time) {
  if (!G) return;
  c.save();

  // Cyclones
  if (G.omniSynthesis && G.omniSynthesis.cyclones && G.omniSynthesis.cyclones.length > 0) {
    for (const cy of G.omniSynthesis.cyclones) {
      const alpha = clamp(cy.life / 0.5, 0, 1) * 0.45;
      c.strokeStyle = 'rgba(249, 115, 22, ' + alpha + ')';
      c.lineWidth = 3;
      c.beginPath();
      c.arc(cy.x, cy.y, cy.r, 0, Math.PI * 2);
      c.stroke();

      // Rotating inner spiral vortex
      const rot = time * 4;
      for (let k = 0; k < 3; k++) {
        const a = rot + (k * Math.PI * 2) / 3;
        c.strokeStyle = 'rgba(234, 88, 12, ' + (alpha * 1.2) + ')';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(cy.x, cy.y, cy.r * 0.6, a, a + 1.2);
        c.stroke();
      }

      c.font = '900 10px ' + FONT;
      c.fillStyle = '#f97316';
      c.textAlign = 'center';
      c.fillText('CYCLONE', cy.x, cy.y - cy.r - 6);
    }
  }

  // Magma Geysers
  if (G.omniSynthesis && G.omniSynthesis.magmaGeysers && G.omniSynthesis.magmaGeysers.length > 0) {
    for (const mg of G.omniSynthesis.magmaGeysers) {
      const alpha = clamp(mg.life / 0.5, 0, 1) * 0.4;
      c.fillStyle = 'rgba(220, 38, 38, ' + (alpha * 0.5) + ')';
      c.beginPath();
      c.arc(mg.x, mg.y, mg.r, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = 'rgba(239, 68, 68, ' + alpha + ')';
      c.lineWidth = 2.5;
      c.stroke();

      c.font = '900 10px ' + FONT;
      c.fillStyle = '#ef4444';
      c.textAlign = 'center';
      c.fillText('MAGMA GEYSER', mg.x, mg.y - mg.r - 6);
    }
  }

  // Paradigm Shift Wisps (Inverted Entropy)
  if (G.paradigmShift && G.paradigmShift.active === 'inverted_entropy' && G.paradigmShift.wisps && G.paradigmShift.wisps.length > 0) {
    for (const w of G.paradigmShift.wisps) {
      c.fillStyle = 'rgba(56, 189, 248, 0.4)';
      c.beginPath();
      c.arc(w.x, w.y, 8, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = '#38bdf8';
      c.beginPath();
      c.arc(w.x, w.y, 4, 0, Math.PI * 2);
      c.fill();
    }
  }

  c.restore();
}

function drawPhylogenyHUD(c, time) {
  if (!G || !G.phylogeny || !G.phylogeny.activeMutations || G.phylogeny.activeMutations.length === 0) return;
  c.save();
  const muts = G.phylogeny.activeMutations;
  const sW = typeof W !== 'undefined' ? W : 960;
  let startX = sW - 20 - (muts.length * 125);
  const startY = 48;

  for (let i = 0; i < muts.length; i++) {
    const m = muts[i];
    const bx = startX + i * 125;
    c.fillStyle = 'rgba(15, 23, 42, 0.88)';
    c.fillRect(bx, startY, 120, 22);
    c.strokeStyle = '#f43f5e';
    c.lineWidth = 1.5;
    c.strokeRect(bx, startY, 120, 22);

    c.font = '800 9px ' + FONT;
    c.fillStyle = '#fda4af';
    c.textAlign = 'center';
    const cleanName = m.replace(/_/g, ' ').toUpperCase();
    c.fillText('TAXA: ' + cleanName.substring(0, 14), bx + 60, startY + 14);
  }
  c.restore();
}

// 20.0 The Transcendent Architecture & Non-Euclidean Battlefield Rendering
function drawSpatialFolds(c, time) {
  if (!G || !G.spatialFolds || G.spatialFolds.length === 0) return;
  c.save();
  for (const fold of G.spatialFolds) {
    if (!fold.active) continue;
    const a = fold.ptA, b = fold.ptB;

    c.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    c.lineWidth = 4;
    c.setLineDash([8, 8]);
    c.beginPath();
    c.moveTo(a.x, a.y);
    c.lineTo(b.x, b.y);
    c.stroke();
    c.setLineDash([]);

    for (const pt of [a, b]) {
      const pulse = 0.5 + 0.5 * Math.sin(time * 6);
      c.fillStyle = 'rgba(14, 165, 233, 0.3)';
      c.beginPath();
      c.arc(pt.x, pt.y, 22 + pulse * 4, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = '#38bdf8';
      c.lineWidth = 2;
      c.stroke();

      c.font = '800 8px ' + FONT;
      c.fillStyle = '#38bdf8';
      c.textAlign = 'center';
      c.fillText('WORMHOLE', pt.x, pt.y - 26);
    }

    const midX = (a.x + b.x) / 2, midY = (a.y + b.y) / 2;
    const stressPct = clamp((fold.stress || 0) / (fold.maxStress || 100), 0, 1);
    c.fillStyle = 'rgba(15, 23, 42, 0.85)';
    c.fillRect(midX - 25, midY - 6, 50, 8);
    c.fillStyle = stressPct > 0.7 ? '#ef4444' : '#38bdf8';
    c.fillRect(midX - 24, midY - 5, 48 * stressPct, 6);
  }
  c.restore();
}

function drawParadoxGhostFleet(c, time) {
  if (!G || !G.paradoxCoop || !G.paradoxCoop.active || !G.paradoxCoop.ghostFleet) return;
  c.save();
  const alpha = 0.45 + 0.25 * Math.sin(time * 8);
  c.globalAlpha = alpha;

  for (const gt of G.paradoxCoop.ghostFleet) {
    c.fillStyle = 'rgba(34, 211, 238, 0.35)';
    c.beginPath();
    c.arc(gt.x, gt.y, 18, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = '#22d3ee';
    c.lineWidth = 2;
    c.stroke();

    c.font = '800 8px ' + FONT;
    c.fillStyle = '#22d3ee';
    c.textAlign = 'center';
    c.fillText('GHOST', gt.x, gt.y - 20);
  }

  if (G.paradoxCoop.ghostMech) {
    const gm = G.paradoxCoop.ghostMech;
    c.fillStyle = 'rgba(6, 182, 212, 0.5)';
    c.beginPath();
    c.arc(gm.x, gm.y, 24, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = '#06b6d4';
    c.lineWidth = 2.5;
    c.stroke();

    c.font = '800 9px ' + FONT;
    c.fillStyle = '#06b6d4';
    c.textAlign = 'center';
    c.fillText('GHOST MECH', gm.x, gm.y - 26);
  }
  c.restore();
}

function drawCraters(c, time) {
  if (!G || !G.craters || G.craters.length === 0) return;
  c.save();
  for (const cr of G.craters) {
    const alpha = clamp(cr.duration / 3.0, 0, 1) * 0.7;
    c.fillStyle = 'rgba(23, 23, 23, ' + alpha + ')';
    c.beginPath();
    c.arc(cr.x, cr.y, 22, 0, Math.PI * 2);
    c.fill();

    c.strokeStyle = 'rgba(168, 85, 247, ' + (alpha * 0.8) + ')';
    c.lineWidth = 2;
    c.stroke();

    c.font = '800 8px ' + FONT;
    c.fillStyle = '#c084fc';
    c.textAlign = 'center';
    c.fillText('CRATER', cr.x, cr.y - 24);
  }
  c.restore();
}

function drawEpigeneticHUD(c, time) {
  if (!G || !G.epigeneticSwarm || !G.epigeneticSwarm.activeMutations || G.epigeneticSwarm.activeMutations.length === 0) return;
  c.save();
  const muts = G.epigeneticSwarm.activeMutations;
  const startX = 20;
  const startY = 48;

  for (let i = 0; i < muts.length; i++) {
    const m = muts[i];
    const bx = startX + i * 130;
    c.fillStyle = 'rgba(15, 23, 42, 0.88)';
    c.fillRect(bx, startY, 125, 22);
    c.strokeStyle = '#06b6d4';
    c.lineWidth = 1.5;
    c.strokeRect(bx, startY, 125, 22);

    c.font = '800 9px ' + FONT;
    c.fillStyle = '#67e8f9';
    c.textAlign = 'center';
    const clean = m.replace(/_/g, ' ').toUpperCase();
    c.fillText('GENE: ' + clean.substring(0, 14), bx + 62, startY + 14);
  }
  c.restore();
}

function drawMechStanceHUD(c, time) {
  if (!G || !G.mech || !G.mech.stance) return;
  c.save();
  const m = G.mech;
  const stanceColor = m.stance === 'siege_bastion' ? '#fbbf24' : (m.stance === 'valkyrie_blade' ? '#f43f5e' : '#38bdf8');

  c.fillStyle = 'rgba(15, 23, 42, 0.85)';
  c.fillRect(m.x - 35, m.y - 42, 70, 14);
  c.strokeStyle = stanceColor;
  c.lineWidth = 1.2;
  c.strokeRect(m.x - 35, m.y - 42, 70, 14);

  c.font = '800 8px ' + FONT;
  c.fillStyle = stanceColor;
  c.textAlign = 'center';
  c.fillText(m.stance.replace('_', ' ').toUpperCase(), m.x, m.y - 32);
  c.restore();
}

/* ============================================================
   BASTION TD 21.0: THE MAESTRO DYNAMIC PACING DIRECTOR HUD & VFX
   ============================================================ */

function drawDynamicPacingVignette(c, time) {
  if (!G || !G.maestro) return;
  const m = G.maestro;
  const phase = m.phase || 'buildup';

  let color = 'rgba(56, 189, 248, 0.10)'; // buildup neon cyan
  if (phase === 'crescendo') {
    const pulse = 0.5 + 0.5 * Math.sin(time * 6);
    color = 'rgba(239, 68, 68, ' + (0.16 + 0.08 * pulse) + ')';
  } else if (phase === 'miracle') {
    const pulse = 0.5 + 0.5 * Math.sin(time * 12);
    color = 'rgba(251, 191, 36, ' + (0.24 + 0.12 * pulse) + ')';
  } else if (phase === 'respite') {
    const pulse = 0.5 + 0.5 * Math.sin(time * 3);
    color = 'rgba(16, 185, 129, ' + (0.12 + 0.06 * pulse) + ')';
  }

  c.save();
  const grad = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0)');
  grad.addColorStop(1, color);
  c.fillStyle = grad;
  c.fillRect(0, 0, W, H);
  c.restore();
}

function drawMaestroDirectorHUD(c, time) {
  if (!G || !G.maestro) return;
  const m = G.maestro;
  const tension = clamp(m.tension || 0, 0, 100);
  const phase = (m.phase || 'buildup').toUpperCase();

  const phaseColors = {
    BUILDUP: '#38bdf8',
    CRESCENDO: '#ef4444',
    MIRACLE: '#fbbf24',
    RESPITE: '#10b981'
  };
  const themeColor = phaseColors[phase] || '#38bdf8';

  c.save();
  const bx = W - 230, by = 36, bw = 215, bh = 24;

  // Background box
  c.fillStyle = 'rgba(15, 23, 42, 0.90)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = themeColor;
  c.lineWidth = 1.5;
  c.strokeRect(bx, by, bw, bh);

  // Tension Bar
  const barX = bx + 64, barY = by + 6, barW = 100, barH = 12;
  c.fillStyle = 'rgba(30, 41, 59, 0.8)';
  c.fillRect(barX, barY, barW, barH);
  c.fillStyle = tension > 80 ? '#ef4444' : (tension > 50 ? '#f59e0b' : themeColor);
  c.fillRect(barX, barY, barW * (tension / 100), barH);
  c.strokeStyle = 'rgba(255, 255, 255, 0.2)';
  c.lineWidth = 1;
  c.strokeRect(barX, barY, barW, barH);

  // Phase Badge
  c.font = '900 9px ' + FONT;
  c.fillStyle = themeColor;
  c.textAlign = 'left';
  c.fillText(phase, bx + 6, by + 16);

  // Stress %
  c.font = '800 9px ' + FONT;
  c.fillStyle = '#f8fafc';
  c.textAlign = 'right';
  c.fillText(Math.round(tension) + '%', bx + bw - 6, by + 16);

  // Active Gambit sub-panel
  if (m.activeGambit) {
    const ag = m.activeGambit;
    const gby = by + bh + 3, gbh = 18;
    c.fillStyle = 'rgba(30, 27, 75, 0.92)';
    c.fillRect(bx, gby, bw, gbh);
    c.strokeStyle = '#f59e0b';
    c.lineWidth = 1.2;
    c.strokeRect(bx, gby, bw, gbh);

    const pulse = 0.5 + 0.5 * Math.sin(time * 8);
    c.fillStyle = '#fbbf24';
    c.font = '800 8.5px ' + FONT;
    c.textAlign = 'left';
    c.fillText('★ ' + (ag.name || 'GAMBIT').toUpperCase(), bx + 6, gby + 12);

    c.textAlign = 'right';
    c.fillStyle = pulse > 0.5 ? '#f87171' : '#fef08a';
    c.fillText((ag.timer ? ag.timer.toFixed(1) : '0.0') + 's', bx + bw - 6, gby + 12);
  }

  c.restore();
}

/* ============================================================
   BASTION TD 22.0: THE EPOCH HORIZON RENDERING SYSTEMS & HUD
   ============================================================ */

function drawTectonicChasms(c, time) {
  if (!G || !G.epoch || !G.epoch.chasms || G.epoch.chasms.length === 0) return;
  c.save();
  for (const ch of G.epoch.chasms) {
    const alpha = clamp(ch.life / 1.0, 0, 1);
    const pulse = 0.5 + 0.5 * Math.sin(time * 8);

    c.strokeStyle = 'rgba(249, 115, 22, ' + (0.5 + 0.3 * pulse) * alpha + ')';
    c.lineWidth = 14;
    c.beginPath();
    c.moveTo(ch.x1, ch.y1);
    c.lineTo(ch.x2, ch.y2);
    c.stroke();

    c.strokeStyle = 'rgba(254, 240, 138, ' + (0.8 * alpha) + ')';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(ch.x1, ch.y1);
    c.lineTo(ch.x2, ch.y2);
    c.stroke();
  }
  c.restore();
}

function drawOrbitalIonLance(c, time) {
  if (!G || !G.epoch || !G.epoch.orbitalBeams || G.epoch.orbitalBeams.length === 0) return;
  c.save();
  for (const b of G.epoch.orbitalBeams) {
    const alpha = clamp(b.life / 0.4, 0, 1);
    const pulse = 0.5 + 0.5 * Math.sin(time * 20);

    c.fillStyle = 'rgba(192, 132, 252, ' + (0.45 * alpha) + ')';
    c.fillRect(b.x - b.width / 2, 0, b.width, H);

    c.fillStyle = 'rgba(255, 255, 255, ' + (0.85 * alpha) + ')';
    c.fillRect(b.x - b.width / 6, 0, b.width / 3, H);

    c.strokeStyle = '#c084fc';
    c.lineWidth = 3;
    c.beginPath();
    c.ellipse(b.x, b.y, b.width + pulse * 15, (b.width / 2) + pulse * 7, 0, 0, TAU);
    c.stroke();
  }
  c.restore();
}

function drawEtherVoidAura(c, time) {
  if (!G || !G.enemies) return;
  c.save();
  for (const foe of G.enemies) {
    if (foe.dead || !foe.isEtherVoid) continue;
    const pulse = 0.5 + 0.5 * Math.sin(time * 10 + foe.id);

    c.strokeStyle = 'rgba(168, 85, 247, ' + (0.6 + 0.3 * pulse) + ')';
    c.lineWidth = 2.5;
    c.beginPath();
    c.arc(foe.x, foe.y, (foe.r || 16) + 6 + pulse * 4, 0, TAU);
    c.stroke();

    c.font = '800 8.5px ' + FONT;
    c.fillStyle = '#c084fc';
    c.textAlign = 'center';
    c.fillText('ETHER VOID', foe.x, foe.y - (foe.r || 16) - 10);
  }
  c.restore();
}

function drawEpochAtmosphere(c, time) {
  if (!G || !G.epoch) return;
  const ep = G.epoch.current || 1;
  c.save();

  if (ep === 2) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 4);
    c.strokeStyle = 'rgba(56, 189, 248, ' + (0.08 + 0.05 * pulse) + ')';
    c.lineWidth = 4;
    c.strokeRect(6, 6, W - 12, H - 12);
  } else if (ep === 3) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    c.strokeStyle = 'rgba(168, 85, 247, ' + (0.14 + 0.08 * pulse) + ')';
    c.lineWidth = 8;
    c.strokeRect(4, 4, W - 8, H - 8);
  }
  c.restore();
}

function drawEpochHUD(c, time) {
  if (!G || !G.epoch) return;
  const ep = G.epoch;
  const cur = ep.current || 1;
  const cfg = (typeof EPOCH_CONFIG !== 'undefined' && EPOCH_CONFIG.epochs[cur]) ? EPOCH_CONFIG.epochs[cur] : { name: 'Epoch ' + cur, color: '#f59e0b' };

  c.save();
  const bx = 20, by = 10, bw = 175, bh = 22;

  c.fillStyle = 'rgba(15, 23, 42, 0.90)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = cfg.color;
  c.lineWidth = 1.5;
  c.strokeRect(bx, by, bw, bh);

  c.fillStyle = cfg.color;
  c.fillRect(bx, by, 6, bh);

  c.font = '900 9px ' + FONT;
  c.fillStyle = cfg.color;
  c.textAlign = 'left';
  c.fillText(cfg.name.toUpperCase(), bx + 12, by + 15);

  c.textAlign = 'right';
  c.fillStyle = '#f8fafc';
  c.font = '800 8.5px ' + FONT;
  if (cur === 1) {
    c.fillText('SALVAGE: ' + (ep.salvage || 0), bx + bw - 6, by + 15);
  } else if (cur === 2) {
    c.fillText('GRID: +40% FIRE', bx + bw - 6, by + 15);
  } else {
    c.fillText(ep.orbitalCooldown > 0 ? ('LANCE: ' + ep.orbitalCooldown.toFixed(0) + 's') : 'LANCE READY', bx + bw - 6, by + 15);
  }

  if (ep.combatSkiffs && ep.combatSkiffs.length > 0) {
    for (const sk of ep.combatSkiffs) {
      c.fillStyle = '#38bdf8';
      c.beginPath();
      c.arc(sk.x, sk.y, 5, 0, TAU);
      c.fill();
      c.strokeStyle = '#e0f2fe';
      c.lineWidth = 1.5;
      c.stroke();
    }
  }

  c.restore();
}

/* ============================================================
   BASTION TD 23.0: THE PHOENIX PROTOCOL & CAUSAL FAILURE RENDERING
   ============================================================ */

function drawCausalMonolith(c, time) {
  if (!G || !G.causalMonolith || G.causalMonolith.restored) return;
  const m = G.causalMonolith;
  c.save();
  const pulse = 0.5 + 0.5 * Math.sin(time * 6);

  c.fillStyle = 'rgba(56, 189, 248, ' + (0.15 + 0.1 * pulse) + ')';
  c.beginPath();
  c.arc(m.x, m.y, 24, 0, TAU);
  c.fill();

  c.strokeStyle = '#38bdf8';
  c.lineWidth = 2;
  c.setLineDash([4, 4]);
  c.stroke();
  c.setLineDash([]);

  c.fillStyle = 'rgba(15, 23, 42, 0.9)';
  c.fillRect(m.x - 12, m.y - 20, 24, 28);
  c.strokeStyle = '#38bdf8';
  c.lineWidth = 1.5;
  c.strokeRect(m.x - 12, m.y - 20, 24, 28);

  c.font = '800 8.5px ' + FONT;
  c.fillStyle = '#67e8f9';
  c.textAlign = 'center';
  c.fillText('MONOLITH', m.x, m.y - 26);
  c.fillText((m.name || 'RELIC').toUpperCase(), m.x, m.y + 18);
  c.restore();
}

function drawCausalScars(c, time) {
  if (!G || !G.causalScars || G.causalScars.length === 0) return;
  c.save();
  for (const s of G.causalScars) {
    const pulse = 0.5 + 0.5 * Math.sin(time * 5 + s.x);
    c.fillStyle = 'rgba(239, 68, 68, ' + (0.2 + 0.1 * pulse) + ')';
    c.beginPath();
    c.arc(s.x, s.y, s.r || 35, 0, TAU);
    c.fill();

    c.strokeStyle = 'rgba(249, 115, 22, ' + (0.4 + 0.2 * pulse) + ')';
    c.lineWidth = 2;
    c.stroke();

    c.font = '800 8px ' + FONT;
    c.fillStyle = '#f97316';
    c.textAlign = 'center';
    c.fillText('MAGMA SCAR', s.x, s.y - (s.r || 35) - 4);
  }
  c.restore();
}

function drawPhoenixStandoffHUD(c, time) {
  if (!G || !G.phoenix || !G.phoenix.ghostStandoff) return;
  const p = G.phoenix;
  const timer = clamp(p.standoffTimer || 0, 0, 10);
  const kills = p.standoffKills || 0;
  const pulse = 0.5 + 0.5 * Math.sin(time * 14);

  c.save();
  const sW = typeof W !== 'undefined' ? W : 960;
  const bw = 460, bh = 46, bx = sW / 2 - bw / 2, by = 50;

  c.strokeStyle = 'rgba(245, 158, 11, ' + (0.3 + 0.3 * pulse) + ')';
  c.lineWidth = 10;
  c.strokeRect(4, 4, sW - 8, (typeof H !== 'undefined' ? H : 600) - 8);

  c.fillStyle = 'rgba(15, 23, 42, 0.95)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = '#f59e0b';
  c.lineWidth = 2.5;
  c.strokeRect(bx, by, bw, bh);

  const pct = timer / 10.0;
  c.fillStyle = '#ef4444';
  c.fillRect(bx + 4, by + bh - 8, (bw - 8) * pct, 4);

  c.font = '900 13px ' + FONT;
  c.fillStyle = '#f59e0b';
  c.textAlign = 'center';
  c.fillText('★ PHOENIX PROTOCOL: GHOST STANDOFF [' + timer.toFixed(1) + 's] ★', sW / 2, by + 18);

  c.font = '800 10.5px ' + FONT;
  c.fillStyle = '#fef08a';
  c.fillText('REQUIREMENT: KILL 15 CREEPS (' + kills + '/15) OR 1 ELITE/BOSS TO SURVIVE!', sW / 2, by + 32);
  c.restore();
}

function drawBlackboxForensicsOverlay(c, time) {
  if (!G || !G.phoenix || !G.phoenix.blackboxActive || !G.phoenix.blackboxData) return;
  const data = G.phoenix.blackboxData;
  c.save();
  const sW = typeof W !== 'undefined' ? W : 960, sH = typeof H !== 'undefined' ? H : 600;

  c.fillStyle = 'rgba(8, 14, 26, 0.88)';
  c.fillRect(0, 0, sW, sH);

  const bw = 540, bh = 220, bx = sW / 2 - bw / 2, by = sH / 2 - bh / 2;
  c.fillStyle = 'rgba(15, 23, 42, 0.95)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = '#38bdf8';
  c.lineWidth = 2;
  c.strokeRect(bx, by, bw, bh);

  c.font = '900 16px ' + FONT;
  c.fillStyle = '#38bdf8';
  c.textAlign = 'center';
  c.fillText('⚡ CATASTROPHIC BLACKBOX FORENSICS ⚡', sW / 2, by + 28);

  c.font = '800 11px ' + FONT;
  c.fillStyle = '#f87171';
  c.textAlign = 'left';
  c.fillText('FATAL ROOT CAUSE:', bx + 24, by + 65);
  c.fillStyle = '#ffffff';
  c.font = '600 10.5px ' + FONT;
  c.fillText(data.rootCause || 'Perimeter breach under heavy assault', bx + 24, by + 85);

  c.font = '800 11px ' + FONT;
  c.fillStyle = '#fbbf24';
  c.fillText('TACTICAL REVELATION:', bx + 24, by + 120);
  c.fillStyle = '#ffffff';
  c.font = '600 10.5px ' + FONT;
  c.fillText(data.vulnerability || 'Target armor vulnerable to alternate elements', bx + 24, by + 140);

  c.font = '800 12px ' + FONT;
  c.fillStyle = '#a855f7';
  c.textAlign = 'center';
  c.fillText('ENTROPIC DARK MATTER EARNED: +' + (data.edmEarned || 0) + ' EDM (TOTAL: ' + (data.totalEdm || 0) + ')', sW / 2, by + 185);

  c.restore();
}

/* ============================================================
   BASTION TD 24.0: THE LIVING BIOSPHERE & DYNAMIC COMMODITY CRUCIBLE RENDERING
   ============================================================ */

function drawGeomorphicNodes(c, time) {
  if (!G || !G.biosphere || !G.biosphere.geomorphicNodes) return;
  c.save();
  for (const node of G.biosphere.geomorphicNodes) {
    const r = node.r || 35;
    if (node.type === 'oil_vent') {
      const isIgnited = node.state === 'ignited';
      const isFrozen = node.state === 'frozen';
      c.fillStyle = isIgnited ? 'rgba(249, 115, 22, 0.35)' : (isFrozen ? 'rgba(56, 189, 248, 0.35)' : 'rgba(30, 41, 59, 0.65)');
      c.beginPath();
      c.arc(node.x, node.y, r, 0, TAU);
      c.fill();
      c.strokeStyle = isIgnited ? '#f97316' : (isFrozen ? '#38bdf8' : '#475569');
      c.lineWidth = 2.5;
      c.stroke();

      if (isIgnited) {
        const pulse = 0.5 + 0.5 * Math.sin(time * 12 + node.x);
        c.fillStyle = '#ea580c';
        c.beginPath();
        c.arc(node.x, node.y, r * (0.5 + 0.3 * pulse), 0, TAU);
        c.fill();
      }

      c.font = '800 8.5px ' + FONT;
      c.fillStyle = isIgnited ? '#fdba74' : (isFrozen ? '#bae6fd' : '#94a3b8');
      c.textAlign = 'center';
      c.fillText(isIgnited ? '🔥 HELLFIRE' : (isFrozen ? '❄️ FROST SLICK' : 'OIL VENT'), node.x, node.y - r - 4);
    } else if (node.type === 'spore_grove') {
      const pulse = 0.5 + 0.5 * Math.sin(time * 5 + node.y);
      c.fillStyle = 'rgba(16, 185, 129, ' + (0.2 + 0.1 * pulse) + ')';
      c.beginPath();
      c.arc(node.x, node.y, r, 0, TAU);
      c.fill();
      c.strokeStyle = '#10b981';
      c.lineWidth = 2;
      c.stroke();

      c.font = '800 8.5px ' + FONT;
      c.fillStyle = '#6ee7b7';
      c.textAlign = 'center';
      c.fillText('SPORE GROVE', node.x, node.y - r - 4);
    } else if (node.type === 'magnetic_lodestone') {
      c.fillStyle = 'rgba(99, 102, 241, 0.25)';
      c.beginPath();
      c.arc(node.x, node.y, r, 0, TAU);
      c.fill();
      c.strokeStyle = '#6366f1';
      c.lineWidth = 2;
      c.stroke();

      c.font = '800 8.5px ' + FONT;
      c.fillStyle = '#a5b4fc';
      c.textAlign = 'center';
      c.fillText('LODESTONE (' + (node.charges || 0) + '/10)', node.x, node.y - r - 4);
    }
  }
  c.restore();
}

function drawSymbioticBroodlings(c, time) {
  if (!G || !G.biosphere || !G.biosphere.symbioticBroodlings || G.biosphere.symbioticBroodlings.length === 0) return;
  c.save();
  for (const br of G.biosphere.symbioticBroodlings) {
    c.fillStyle = '#10b981';
    c.beginPath();
    c.arc(br.x, br.y, 8, 0, TAU);
    c.fill();
    c.strokeStyle = '#a7f3d0';
    c.lineWidth = 1.5;
    c.stroke();

    // Antennae
    c.beginPath();
    c.moveTo(br.x - 3, br.y - 7);
    c.lineTo(br.x - 6, br.y - 12);
    c.moveTo(br.x + 3, br.y - 7);
    c.lineTo(br.x + 6, br.y - 12);
    c.stroke();

    c.font = '800 7.5px ' + FONT;
    c.fillStyle = '#a7f3d0';
    c.textAlign = 'center';
    c.fillText('BROODLING', br.x, br.y + 16);
  }
  c.restore();
}

function drawSensorFlares(c, time) {
  if (!G || !G.biosphere || !G.biosphere.sensorFlares || G.biosphere.sensorFlares.length === 0) return;
  c.save();
  for (const fl of G.biosphere.sensorFlares) {
    const pulse = 0.6 + 0.4 * Math.sin(time * 10);
    c.fillStyle = 'rgba(254, 240, 138, ' + (0.15 + 0.08 * pulse) + ')';
    c.beginPath();
    c.arc(fl.x, fl.y, fl.r || 160, 0, TAU);
    c.fill();
    c.strokeStyle = '#fde047';
    c.lineWidth = 1.5;
    c.setLineDash([6, 6]);
    c.stroke();
    c.setLineDash([]);

    c.fillStyle = '#fde047';
    c.beginPath();
    c.arc(fl.x, fl.y, 5, 0, TAU);
    c.fill();
  }
  c.restore();
}

function drawSporeFogOverlay(c, time) {
  if (!G || !G.biosphere || !G.biosphere.sporeFogActive) return;
  c.save();
  const sW = typeof W !== 'undefined' ? W : 960, sH = typeof H !== 'undefined' ? H : 600;
  const pulse = 0.5 + 0.5 * Math.sin(time * 4);
  c.fillStyle = 'rgba(6, 78, 59, ' + (0.28 + 0.08 * pulse) + ')';
  c.fillRect(0, 0, sW, sH);

  // Border warning
  c.strokeStyle = 'rgba(16, 185, 129, 0.4)';
  c.lineWidth = 6;
  c.strokeRect(3, 3, sW - 6, sH - 6);

  c.font = '800 11px ' + FONT;
  c.fillStyle = '#6ee7b7';
  c.textAlign = 'center';
  c.fillText('⚠️ BIOSPHERE IMMUNE RESPONSE: SPORE ECLIPSE FOG ACTIVE ⚠️', sW / 2, 28);
  c.restore();
}

function drawBiosphereHUD(c, time) {
  if (!G || !G.biosphere) return;
  const bio = G.biosphere;
  const bourse = G.bourse;
  c.save();
  const bx = 16, by = 48, bw = 175, bh = 42;

  // Background Box
  c.fillStyle = 'rgba(15, 23, 42, 0.90)';
  c.fillRect(bx, by, bw, bh);
  const stateColors = {
    harmony: '#10b981',
    superheat: '#f97316',
    glacial: '#38bdf8',
    equilibrium: '#94a3b8'
  };
  const themeCol = stateColors[bio.state] || '#94a3b8';
  c.strokeStyle = themeCol;
  c.lineWidth = 1.5;
  c.strokeRect(bx, by, bw, bh);

  // Footprint / Temperature Bar
  const fp = clamp(bio.footprint || 0, -100, 100);
  const norm = (fp + 100) / 200; // 0 to 1
  c.fillStyle = 'rgba(30, 41, 59, 0.8)';
  c.fillRect(bx + 6, by + 6, bw - 12, 10);
  c.fillStyle = themeCol;
  c.fillRect(bx + 6, by + 6, (bw - 12) * norm, 10);

  // State Name
  c.font = '800 8.5px ' + FONT;
  c.fillStyle = themeCol;
  c.textAlign = 'left';
  const label = bio.inHarmony ? '★ HARMONY (2X LOOT) ★' : (bio.state ? bio.state.toUpperCase() : 'EQUILIBRIUM');
  c.fillText(label, bx + 6, by + 28);

  // Mini Bourse Ticker
  if (bourse && bourse.prices) {
    c.font = '700 8px ' + FONT;
    c.fillStyle = '#e2e8f0';
    c.textAlign = 'left';
    c.fillText('Ti:' + Math.round(bourse.prices.titanium || 50) + 'G  Pm:' + Math.round(bourse.prices.promethium || 60) + 'G', bx + 6, by + 38);
  }
  c.restore();
}

/* ============================================================
   BASTION TD 25.0: THE UNIFIED EMERGENT CRUCIBLE RENDERING
   Diegetic battlefield physics feedback & zero-clutter telemetry pill.
   ============================================================ */

/* ============================================================
   BASTION TD 26.0: TOPOLOGICAL CRUCIBLE FIELD VFX & COMPACT PILL
   ============================================================ */

function drawTopologicalFieldVfx(c, time) {
  if (!G) return;
  c.save();
  const topo = G.topology;

  if (topo) {
    // Golden Crossfire Pincer Vectors
    if (topo.crossfireArcs && topo.crossfireArcs.length > 0) {
      for (const cf of topo.crossfireArcs) {
        const a = clamp(cf.life / 0.45, 0, 1);
        c.strokeStyle = 'rgba(251, 191, 36, ' + a + ')';
        c.lineWidth = 2.2;
        for (const ang of [cf.a1, cf.a2]) {
          c.beginPath();
          c.moveTo(cf.x - Math.cos(ang) * 32, cf.y - Math.sin(ang) * 32);
          c.lineTo(cf.x, cf.y);
          c.stroke();
        }
        c.beginPath();
        c.arc(cf.x, cf.y, 16 * (1 - a * 0.4), 0, TAU);
        c.stroke();
      }
    }

    // Overkill Signal Relay & Grid Spillover Conduction Pulses
    if (topo.relayPulses && topo.relayPulses.length > 0) {
      for (const rp of topo.relayPulses) {
        const a = clamp(rp.life / 0.45, 0, 1);
        c.strokeStyle = rp.color || '#22d3ee';
        c.globalAlpha = a;
        c.lineWidth = 2.4;
        c.beginPath();
        c.moveTo(rp.x1, rp.y1);
        c.lineTo((rp.x1 + rp.x2) / 2 + rand(-4, 4), (rp.y1 + rp.y2) / 2 + rand(-4, 4));
        c.lineTo(rp.x2, rp.y2);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }

  // Symbiotic Ecology Enemy Silhouettes
  if (G.enemies) {
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (e.isScavenger) {
        c.strokeStyle = 'rgba(34, 197, 94, 0.85)';
        c.lineWidth = 2;
        c.beginPath();
        c.arc(e.x, e.y, (e.r || 13) + 5, 0, TAU);
        c.stroke();
      } else if (e.isSplitter) {
        c.strokeStyle = e.hasSplit ? 'rgba(192, 132, 252, 0.5)' : 'rgba(192, 132, 252, 0.9)';
        c.lineWidth = 2;
        c.setLineDash([4, 3]);
        c.beginPath();
        c.arc(e.x, e.y, (e.r || 15) + 5, 0, TAU);
        c.stroke();
        c.setLineDash([]);
      } else if (e.isMartyr) {
        c.strokeStyle = 'rgba(244, 63, 94, 0.9)';
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(e.x, e.y, (e.r || 12) + 5, 0, TAU);
        c.stroke();
      } else if (e.isNullPrism) {
        c.strokeStyle = e.nullCracked ? 'rgba(34, 211, 238, 0.65)' : 'rgba(168, 85, 247, 0.95)';
        c.lineWidth = 2.2;
        c.beginPath();
        c.arc(e.x, e.y, (e.r || 15) + 6, 0, TAU);
        c.stroke();
      } else if (e.isJammer) {
        const jPulse = 0.5 + 0.5 * Math.sin(time * 8 + e.x);
        c.strokeStyle = 'rgba(244, 63, 94, ' + (0.4 + 0.45 * jPulse) + ')';
        c.lineWidth = 1.8;
        c.setLineDash([5, 4]);
        c.beginPath();
        c.arc(e.x, e.y, (e.r || 16) + 7 + 3 * jPulse, 0, TAU);
        c.stroke();
        c.setLineDash([]);
      } else if (e.isSlagMagnet) {
        c.strokeStyle = 'rgba(245, 158, 11, 0.9)';
        c.lineWidth = 2.4;
        c.setLineDash([6, 4]);
        c.beginPath();
        c.arc(e.x, e.y, (e.r || 20) + 7, 0, TAU);
        c.stroke();
        c.setLineDash([]);
      }
    }
  }

  // 27.0 Optical Ricochet Beams, Synchronous Chord Rings & Debris Magnet Streaks
  const h = G.harmonic;
  if (h) {
    if (h.prismBeams && h.prismBeams.length > 0) {
      for (const pb of h.prismBeams) {
        const alpha = clamp(pb.life / 0.42, 0, 1);
        c.strokeStyle = pb.bounce >= 2 ? 'rgba(253, 224, 71, ' + alpha + ')' : 'rgba(192, 132, 252, ' + alpha + ')';
        c.lineWidth = pb.bounce >= 2 ? 3.5 : 2.8;
        c.beginPath();
        c.moveTo(pb.x1, pb.y1);
        c.lineTo(pb.x2, pb.y2);
        c.stroke();
      }
    }
    if (h.chordRings && h.chordRings.length > 0) {
      for (const cr of h.chordRings) {
        const k = 1 - clamp(cr.life / (cr.maxLife || 0.42), 0, 1);
        c.strokeStyle = 'rgba(34, 211, 238, ' + (1 - k) + ')';
        c.lineWidth = 2.6;
        c.beginPath();
        c.arc(cr.x, cr.y, cr.r + (cr.maxR - cr.r) * k, 0, TAU);
        c.stroke();
      }
    }
    if (h.debrisStreaks && h.debrisStreaks.length > 0) {
      for (const ds of h.debrisStreaks) {
        c.strokeStyle = ds.color || '#f59e0b';
        c.globalAlpha = clamp(ds.life / 0.35, 0, 1);
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(ds.x1, ds.y1);
        c.lineTo(ds.x2, ds.y2);
        c.stroke();
      }
      c.globalAlpha = 1;
    }
  }
  c.restore();
}

function drawTopologicalHUD(c, time) {
  if (!G || (!G.topology && !G.harmonic)) return;
  const t = G.topology || {};
  const h = G.harmonic || {};
  const hasH = (h.prismBounceCount || 0) > 0 || (h.chordCount || 0) > 0 || (h.apexMasterworkCount || 0) > 0 || (h.choirThreats && h.choirThreats.length > 0);
  if ((t.crossAxiomCount || 0) === 0 && (!t.ecologyThreats || t.ecologyThreats.length === 0) &&
      (t.crossfireCount || 0) === 0 && (t.relayCount || 0) === 0 && !hasH) {
    return;
  }

  c.save();
  const bx = 197, by = 96, bw = hasH ? 196 : 152, bh = 22;
  c.fillStyle = 'rgba(15, 23, 42, 0.82)';
  c.strokeStyle = (h.choirThreats && h.choirThreats.length > 0) ? 'rgba(244, 63, 94, 0.75)' :
                  ((t.ecologyThreats && t.ecologyThreats.length > 0) ? 'rgba(192, 132, 252, 0.7)' : 'rgba(251, 191, 36, 0.65)');
  c.lineWidth = 1.5;
  rr(c, bx, by, bw, bh, 5);
  c.fill();
  c.stroke();

  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = (h.apexMasterworkCount || 0) > 0 ? '#a855f7' : '#fbbf24';
  c.fillText((h.apexMasterworkCount || 0) > 0 ? 'APX:' + h.apexMasterworkCount + ' X:' + (t.crossAxiomCount || 0) : 'X-AX: ' + (t.crossAxiomCount || 0), bx + 7, by + 14.5);

  c.textAlign = 'right';
  if (h.choirThreats && h.choirThreats.length > 0) {
    c.fillStyle = '#f43f5e';
    c.fillText('CHOR: ' + h.choirThreats[0], bx + bw - 7, by + 14.5);
  } else if (t.ecologyThreats && t.ecologyThreats.length > 0) {
    c.fillStyle = '#c084fc';
    c.fillText('ECO: ' + t.ecologyThreats[0], bx + bw - 7, by + 14.5);
  } else if (hasH) {
    c.fillStyle = '#22d3ee';
    c.fillText('PRSM:' + (h.prismBounceCount || 0) + ' CHRD:' + (h.chordCount || 0), bx + bw - 7, by + 14.5);
  } else {
    c.fillStyle = '#22d3ee';
    c.fillText('PIN:' + (t.crossfireCount || 0) + ' RLY:' + (t.relayCount || 0), bx + bw - 7, by + 14.5);
  }
  c.restore();
}

function drawEmergentFieldVfx(c, time) {
  if (!G) return;
  c.save();

  // Conductive surface circuit arcs
  const em = G.emergent;
  if (em) {
    if (em.circuitArcs && em.circuitArcs.length > 0) {
      for (const arc of em.circuitArcs) {
        const alpha = clamp(arc.life / 0.35, 0, 1);
        c.strokeStyle = arc.color || '#22d3ee';
        c.globalAlpha = alpha;
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(arc.x1, arc.y1);
        c.lineTo((arc.x1 + arc.x2) / 2 + rand(-5, 5), (arc.y1 + arc.y2) / 2 + rand(-5, 5));
        c.lineTo(arc.x2, arc.y2);
        c.stroke();
      }
      c.globalAlpha = 1;
    }

    // Crystal refraction crystal rays
    if (em.refractBeams && em.refractBeams.length > 0) {
      for (const rb of em.refractBeams) {
        c.strokeStyle = 'rgba(103, 232, 249, ' + clamp(rb.life / 0.32, 0, 1) + ')';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(rb.x1, rb.y1);
        c.lineTo(rb.x2, rb.y2);
        c.stroke();
      }
    }

    // Kinetic bowling collision shock rings
    if (em.bowlingImpacts && em.bowlingImpacts.length > 0) {
      for (const bi of em.bowlingImpacts) {
        const k = clamp(bi.life / 0.35, 0, 1);
        c.strokeStyle = 'rgba(251, 191, 36, ' + k + ')';
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(bi.x, bi.y, 12 + (1 - k) * 20, 0, TAU);
        c.stroke();
      }
    }
  }

  // Mirror Architect Hostile Visual Telegraphing on live enemies
  if (G.enemies && G.enemies.length > 0) {
    for (const foe of G.enemies) {
      if (foe.dead) continue;
      if (foe.isSiphon) {
        c.strokeStyle = '#38bdf8';
        c.lineWidth = 1.8;
        c.setLineDash([4, 3]);
        c.beginPath();
        c.arc(foe.x, foe.y, (foe.r || 16) + 5 + Math.sin(time * 8) * 2, 0, TAU);
        c.stroke();
        c.setLineDash([]);
      } else if (foe.isMirrorHusk && !foe.mirrorCracked) {
        c.strokeStyle = '#e2e8f0';
        c.lineWidth = 2;
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = time * 1.5 + (k * TAU) / 6;
          const vx = foe.x + Math.cos(ang) * ((foe.r || 15) + 4);
          const vy = foe.y + Math.sin(ang) * ((foe.r || 15) + 4);
          if (k === 0) c.moveTo(vx, vy); else c.lineTo(vx, vy);
        }
        c.closePath();
        c.stroke();
      } else if (foe.isAnchor) {
        c.strokeStyle = '#f59e0b';
        c.lineWidth = 2.2;
        const rrSz = (foe.r || 21) + 4;
        c.strokeRect(foe.x - rrSz, foe.y - rrSz, rrSz * 2, rrSz * 2);
      }
    }
  }

  c.restore();
}

function drawEmergentCrucibleHUD(c, time) {
  if (!G || !G.emergent) return;
  const em = G.emergent;
  c.save();

  // Compact discovery counter pill directly beneath Biosphere HUD (zero topbar impact)
  const bx = 16, by = 96, bw = 175, bh = 22;
  c.fillStyle = 'rgba(15, 23, 42, 0.90)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = (em.hijackThreats && em.hijackThreats.length > 0) ? '#f43f5e' : '#38bdf8';
  c.lineWidth = 1.2;
  c.strokeRect(bx, by, bw, bh);

  c.font = '800 8px ' + FONT;
  c.fillStyle = '#fde047';
  c.textAlign = 'left';
  c.fillText('CHAINS: ' + (em.uniqueCount || 0) + ' UNIQ', bx + 6, by + 14);

  c.textAlign = 'right';
  if (em.hijackThreats && em.hijackThreats.length > 0) {
    c.fillStyle = '#fb7185';
    c.fillText('HIJACK: ' + em.hijackThreats.length, bx + bw - 6, by + 14);
  } else {
    c.fillStyle = '#94a3b8';
    c.fillText('+' + (em.totalBonusGold || 0) + 'G', bx + bw - 6, by + 14);
  }

  // Diegetic floating chain discovery telemetry pill
  if (em.activeBanner) {
    const b = em.activeBanner;
    const sW = typeof W !== 'undefined' ? W : 960;
    const alpha = clamp(Math.min(b.t * 4, (b.max - b.t) * 2.5), 0, 1);
    const py = (G.phoenix && G.phoenix.ghostStandoff) ? 104 : 58;
    const pw = 360, ph = 32, px = sW / 2 - pw / 2;

    c.globalAlpha = alpha;
    c.fillStyle = 'rgba(15, 23, 42, 0.92)';
    c.fillRect(px, py, pw, ph);
    c.strokeStyle = b.color || '#38bdf8';
    c.lineWidth = 1.5;
    c.strokeRect(px, py, pw, ph);

    c.font = '900 9.5px ' + FONT;
    c.fillStyle = b.color || '#38bdf8';
    c.textAlign = 'center';
    c.fillText(b.text, sW / 2, py + 13);

    c.font = '700 8px ' + FONT;
    c.fillStyle = '#e2e8f0';
    c.fillText(b.sub || '', sW / 2, py + 25);
  }

  c.restore();
}

function drawSymbiosisFieldVfx(c, time) {
  if (!G || !G.symbiosis) return;
  const sy = G.symbiosis;
  c.save();

  // 1. Flux Slipstream Corridors
  if (sy.slipstreams && sy.slipstreams.length > 0) {
    for (const ss of sy.slipstreams) {
      const a = clamp((ss.life || 0) / (ss.maxLife || 2.6), 0, 1);
      c.strokeStyle = ss.color || '#38bdf8';
      c.globalAlpha = a * 0.24;
      c.lineWidth = 14;
      c.lineCap = 'round';
      c.beginPath(); c.moveTo(ss.x1, ss.y1); c.lineTo(ss.x2, ss.y2); c.stroke();
      c.globalAlpha = a * 0.65;
      c.lineWidth = 2;
      c.setLineDash([8, 6]);
      c.beginPath(); c.moveTo(ss.x1, ss.y1); c.lineTo(ss.x2, ss.y2); c.stroke();
      c.setLineDash([]);
    }
    c.globalAlpha = 1;
  }

  // 2. Polarity Tether Arcs & Repulsor Blasts
  if (sy.tetherArcs && sy.tetherArcs.length > 0) {
    for (const ta of sy.tetherArcs) {
      const a = clamp((ta.life || 0) / (ta.maxLife || 0.48), 0, 1);
      c.globalAlpha = a;
      c.strokeStyle = ta.inverted ? '#fb7185' : '#e879f9';
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(ta.x1, ta.y1);
      c.lineTo(ta.mx, ta.my);
      c.lineTo(ta.x2, ta.y2);
      c.stroke();
      c.fillStyle = ta.inverted ? '#fb7185' : '#fde047';
      c.beginPath(); c.arc(ta.mx, ta.my, 4 + (1 - a) * 6, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }

  // 3. Fission Relay & Titan Mech Elemental Imprint Auras
  if (G.towers) {
    for (const tw of G.towers) {
      if (tw && tw.type === 'relay' && tw.imprintedElem && tw.imprintT > 0) {
        const col = tw.imprintedElem === 'plasma' ? '#fb923c' : (tw.imprintedElem === 'cryo' ? '#38bdf8' : (tw.imprintedElem === 'energy' ? '#facc15' : '#cbd5e1'));
        c.strokeStyle = col;
        c.globalAlpha = 0.45 + 0.25 * Math.sin((time || 0) * 6);
        c.lineWidth = 2;
        c.setLineDash([5, 4]);
        c.beginPath(); c.arc(tw.x, tw.y, 26, 0, TAU); c.stroke();
        c.setLineDash([]);
      }
    }
  }
  if (G.mech && G.mech.active && G.mech.imprintedElem && G.mech.imprintT > 0) {
    const col = G.mech.imprintedElem === 'plasma' ? '#fb923c' : (G.mech.imprintedElem === 'cryo' ? '#38bdf8' : '#facc15');
    c.strokeStyle = col;
    c.globalAlpha = 0.75;
    c.lineWidth = 2.5;
    c.beginPath(); c.arc(G.mech.x, G.mech.y, 24, 0, TAU); c.stroke();
  }
  c.globalAlpha = 1;
  c.restore();
}

function drawSymbiosisHUD(c, time) {
  if (!G || !G.symbiosis) return;
  const sy = G.symbiosis;
  const hasActivity = (sy.cascadeTier || 0) > 0 || sy.waveCollisionActive ||
    (sy.polaritySnapCount || 0) > 0 || (sy.slipstreamBoostCount || 0) > 0 ||
    (sy.syndicateThreats && sy.syndicateThreats.length > 0);
  if (!hasActivity) return;

  c.save();
  const bx = 400, by = 96, bw = 166, bh = 22;
  c.fillStyle = 'rgba(15, 23, 42, 0.84)';
  c.strokeStyle = sy.waveCollisionActive ? 'rgba(251, 191, 36, 0.85)' :
    ((sy.cascadeTier || 0) >= 5 ? 'rgba(232, 121, 249, 0.85)' : 'rgba(56, 189, 248, 0.65)');
  c.lineWidth = 1.5;
  rr(c, bx, by, bw, bh, 5);
  c.fill();
  c.stroke();

  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = sy.cascadeTier >= 5 ? '#fde047' : '#38bdf8';
  c.fillText('CSC x' + Math.max(1, sy.cascadeTier || 0) + (sy.waveCollisionActive ? ' · WC2x' : ''), bx + 7, by + 14.5);

  c.textAlign = 'right';
  if (sy.syndicateThreats && sy.syndicateThreats.length > 0) {
    c.fillStyle = '#fb7185';
    c.fillText('SYN:' + sy.syndicateThreats[0], bx + bw - 7, by + 14.5);
  } else {
    c.fillStyle = '#e879f9';
    c.fillText('POL:' + (sy.polaritySnapCount || 0) + ' SLP:' + (sy.slipstreamBoostCount || 0), bx + bw - 7, by + 14.5);
  }
  c.restore();
}

function drawAlchemicalFieldVfx(c, time) {
  if (!G || !G.alchemical) return;
  const al = G.alchemical;
  c.save();

  // 1. Heat Siphon Superheated Steam Pockets
  if (al.steamPockets && al.steamPockets.length > 0) {
    for (const sp of al.steamPockets) {
      const a = clamp((sp.life || 0) / (sp.maxLife || 3.5), 0, 1);
      c.fillStyle = 'rgba(224, 242, 254, ' + (a * 0.14) + ')';
      c.strokeStyle = 'rgba(125, 211, 252, ' + (a * 0.55) + ')';
      c.lineWidth = 1.6;
      c.beginPath(); c.arc(sp.x, sp.y, sp.r || 52, 0, TAU); c.fill(); c.stroke();
    }
  }

  // 2. Tactician Phase Rift Tiles
  if (al.phaseRifts && al.phaseRifts.length > 0) {
    for (const rf of al.phaseRifts) {
      const a = clamp((rf.life || 0) / (rf.maxLife || 8.0), 0, 1);
      c.save();
      c.translate(rf.x, rf.y);
      c.rotate((time || 0) * 1.4);
      c.strokeStyle = 'rgba(244, 114, 182, ' + (0.4 + 0.5 * a) + ')';
      c.lineWidth = 2.2;
      c.setLineDash([7, 5]);
      c.beginPath(); c.arc(0, 0, rf.r || 36, 0, TAU); c.stroke();
      c.setLineDash([]);
      c.restore();
    }
  }

  // 3. Phase Beacon Homing Arcs & Contagion Rings
  if (al.beaconArcs && al.beaconArcs.length > 0) {
    for (const ba of al.beaconArcs) {
      const a = clamp((ba.life || 0) / (ba.maxLife || 0.28), 0, 1);
      c.strokeStyle = 'rgba(251, 191, 36, ' + a + ')';
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(ba.x1, ba.y1); c.lineTo(ba.x2, ba.y2); c.stroke();
    }
  }
  if (al.contagionRings && al.contagionRings.length > 0) {
    for (const cr of al.contagionRings) {
      const k = 1 - clamp((cr.life || 0) / (cr.maxLife || 0.45), 0, 1);
      c.strokeStyle = 'rgba(232, 121, 249, ' + (1 - k) + ')';
      c.lineWidth = 3;
      c.beginPath(); c.arc(cr.x, cr.y, 12 + ((cr.r || 95) - 12) * k, 0, TAU); c.stroke();
    }
  }
  c.restore();
}

function drawAlchemicalHUD(c, time) {
  if (!G || !G.alchemical) return;
  const al = G.alchemical;
  const hasAct = (al.airburstCount || 0) > 0 || (al.contagionCount || 0) > 0 || (al.siphonCount || 0) > 0 ||
    (al.mortarMirrorCount || 0) > 0 || (al.riftSpawnCount || 0) > 0 || (al.weaverThreats && al.weaverThreats.length > 0);
  if (!hasAct) return;

  c.save();
  const bx = 572, by = 96, bw = 166, bh = 22;
  c.fillStyle = 'rgba(15, 23, 42, 0.84)';
  c.strokeStyle = (al.weaverThreats && al.weaverThreats.length > 0) ? 'rgba(244, 114, 182, 0.82)' : 'rgba(192, 132, 252, 0.70)';
  c.lineWidth = 1.5;
  rr(c, bx, by, bw, bh, 5);
  c.fill(); c.stroke();

  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = '#f472b6';
  c.fillText('MLD:' + (al.contagionCount || 0) + ' AB:' + (al.airburstCount || 0), bx + 7, by + 14.5);

  c.textAlign = 'right';
  if (al.weaverThreats && al.weaverThreats.length > 0) {
    c.fillStyle = '#fbbf24';
    c.fillText('WVR:' + al.weaverThreats[0], bx + bw - 7, by + 14.5);
  } else {
    c.fillStyle = '#7dd3fc';
    c.fillText('SIF:' + (al.siphonCount || 0) + ' RFT:' + (al.riftSpawnCount || 0), bx + bw - 7, by + 14.5);
  }
  c.restore();
}

function drawResonanceDominoFieldVfx(c, time) {
  if (!G || !G.resonanceDomino) return;
  const rd = G.resonanceDomino;
  c.save();

  // 1. Tri-Tower Resonance Lattice Fields
  if (rd.lattices && rd.lattices.length > 0) {
    for (const lat of rd.lattices) {
      c.fillStyle = 'rgba(34, 211, 238, 0.08)';
      c.strokeStyle = 'rgba(34, 211, 238, ' + (0.35 + 0.15 * Math.sin((time || 0) * 3)) + ')';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(lat.p1.x, lat.p1.y);
      c.lineTo(lat.p2.x, lat.p2.y);
      c.lineTo(lat.p3.x, lat.p3.y);
      c.closePath();
      c.fill();
      c.stroke();
    }
  }

  // 2. Wall Resonance & Shield Supernova Rings
  if (rd.wallPulses && rd.wallPulses.length > 0) {
    for (const wp of rd.wallPulses) {
      const k = 1 - clamp((wp.life || 0) / (wp.maxLife || 0.4), 0, 1);
      c.strokeStyle = 'rgba(251, 191, 36, ' + (1 - k) + ')';
      c.lineWidth = 2.6;
      c.beginPath(); c.arc(wp.x, wp.y, 12 + ((wp.r || 78) - 12) * k, 0, TAU); c.stroke();
    }
  }
  if (rd.supernovaRings && rd.supernovaRings.length > 0) {
    for (const sr of rd.supernovaRings) {
      const k = 1 - clamp((sr.life || 0) / (sr.maxLife || 0.45), 0, 1);
      c.strokeStyle = 'rgba(56, 189, 248, ' + (1 - k) + ')';
      c.lineWidth = 2.8;
      c.beginPath(); c.arc(sr.x, sr.y, 10 + ((sr.r || 80) - 10) * k, 0, TAU); c.stroke();
    }
  }

  // 3. Overkill Ragdoll Missile Trails
  if (rd.ragdollTrails && rd.ragdollTrails.length > 0) {
    for (const rt of rd.ragdollTrails) {
      const a = clamp((rt.life || 0) / (rt.maxLife || 0.45), 0, 1);
      c.strokeStyle = 'rgba(251, 113, 133, ' + a + ')';
      c.lineWidth = 3;
      c.setLineDash([6, 4]);
      c.beginPath(); c.moveTo(rt.x1, rt.y1); c.lineTo(rt.x2, rt.y2); c.stroke();
      c.setLineDash([]);
    }
  }
  c.restore();
}

function drawResonanceDominoHUD(c, time) {
  if (!G || !G.resonanceDomino) return;
  const rd = G.resonanceDomino;
  const hasAct = (rd.lattices && rd.lattices.length > 0) || (rd.supernovaCount || 0) > 0 ||
    (rd.ragdollCount || 0) > 0 || (rd.hvtClaimedCount || 0) > 0 ||
    (rd.broodThreats && rd.broodThreats.length > 0);
  if (!hasAct) return;

  c.save();
  const bx = 744, by = 96, bw = 166, bh = 22;
  c.fillStyle = 'rgba(15, 23, 42, 0.84)';
  c.strokeStyle = (rd.broodThreats && rd.broodThreats.length > 0) ? 'rgba(129, 140, 248, 0.85)' : 'rgba(34, 211, 238, 0.70)';
  c.lineWidth = 1.5;
  rr(c, bx, by, bw, bh, 5);
  c.fill(); c.stroke();

  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = '#22d3ee';
  c.fillText('LAT:' + (rd.lattices ? rd.lattices.length : 0) + ' RAG:' + (rd.ragdollCount || 0), bx + 7, by + 14.5);

  c.textAlign = 'right';
  if (rd.broodThreats && rd.broodThreats.length > 0) {
    c.fillStyle = '#818cf8';
    c.fillText('BRD:' + rd.broodThreats[0], bx + bw - 7, by + 14.5);
  } else {
    c.fillStyle = '#fde047';
    c.fillText('SNV:' + (rd.supernovaCount || 0) + ' HVT:' + (rd.hvtClaimedCount || 0), bx + bw - 7, by + 14.5);
  }
  c.restore();
}

function drawHorizonFieldVfx(c, time) {
  if (!G || !G.horizon) return;
  const hz = G.horizon;
  c.save();

  // 1. Cross-Ray Phase Knots
  if (hz.phaseKnots && hz.phaseKnots.length > 0) {
    for (const kn of hz.phaseKnots) {
      const a = clamp((kn.life || 0) / (kn.maxLife || 3.0), 0, 1);
      c.save();
      c.translate(kn.x, kn.y);
      c.rotate((time || 0) * 2.2);
      c.strokeStyle = 'rgba(232, 121, 249, ' + (0.45 + 0.5 * a) + ')';
      c.lineWidth = 2;
      c.beginPath(); c.moveTo(-12, -12); c.lineTo(12, 12); c.moveTo(12, -12); c.lineTo(-12, 12); c.stroke();
      c.beginPath(); c.arc(0, 0, 16, 0, TAU); c.stroke();
      c.restore();
    }
  }

  // 2. Leyline Ripple Waves
  if (hz.leylineRipples && hz.leylineRipples.length > 0) {
    for (const lr of hz.leylineRipples) {
      const k = 1 - clamp((lr.life || 0) / (lr.maxLife || 0.65), 0, 1);
      c.strokeStyle = lr.color || '#38bdf8';
      c.globalAlpha = 1 - k;
      c.lineWidth = 2.4;
      c.beginPath(); c.arc(lr.x, lr.y, 14 + ((lr.r || 160) - 14) * k, 0, TAU); c.stroke();
    }
    c.globalAlpha = 1;
  }
  c.restore();
}

function drawHorizonHUD(c, time) {
  if (!G || !G.horizon) return;
  const hz = G.horizon;
  const hasAct = (hz.phaseKnotCount || 0) > 0 || (hz.cornerSkidCount || 0) > 0 || (hz.pincerCount || 0) > 0 ||
    (hz.sweetSpotCount || 0) > 0 || (hz.leylineRippleCount || 0) > 0 || (hz.vanguardThreats && hz.vanguardThreats.length > 0);
  if (!hasAct) return;

  c.save();
  const bx = 197, by = 122, bw = 196, bh = 22;
  c.fillStyle = 'rgba(15, 23, 42, 0.84)';
  c.strokeStyle = (hz.vanguardThreats && hz.vanguardThreats.length > 0) ? 'rgba(245, 158, 11, 0.85)' : 'rgba(232, 121, 249, 0.72)';
  c.lineWidth = 1.5;
  rr(c, bx, by, bw, bh, 5);
  c.fill(); c.stroke();

  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = '#e879f9';
  c.fillText('KNT:' + (hz.phaseKnotCount || 0) + ' SKD:' + (hz.cornerSkidCount || 0), bx + 7, by + 14.5);

  c.textAlign = 'right';
  if (hz.vanguardThreats && hz.vanguardThreats.length > 0) {
    c.fillStyle = '#f59e0b';
    c.fillText('VNG:' + hz.vanguardThreats[0], bx + bw - 7, by + 14.5);
  } else {
    c.fillStyle = '#fbbf24';
    c.fillText('PNC:' + (hz.pincerCount || 0) + ' RIM:' + (hz.sweetSpotCount || 0), bx + bw - 7, by + 14.5);
  }
  c.restore();
}

function drawContinuumFieldVfx(c, time) {
  if (!G || !G.continuum) return;
  const con = G.continuum;
  c.save();

  // Spent shell casing arc drops
  if (con.shellDrops && con.shellDrops.length > 0) {
    for (const sd of con.shellDrops) {
      const k = 1 - clamp((sd.life || 0) / (sd.maxLife || 0.75), 0, 1);
      const px = lerp(sd.x1, sd.x, Math.min(1, k * 1.4));
      const py = lerp(sd.y1, sd.y, Math.min(1, k * 1.4)) - Math.sin(Math.min(1, k * 1.4) * Math.PI) * 18;
      c.fillStyle = '#fb923c';
      c.globalAlpha = 1 - k;
      c.beginPath(); c.arc(px, py, 3.2, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }

  // Salvage capacitor scraps
  if (con.salvageScraps && con.salvageScraps.length > 0) {
    for (const scr of con.salvageScraps) {
      const pulse = 0.65 + 0.35 * Math.sin((time || 0) * 6);
      c.strokeStyle = 'rgba(251, 191, 36, ' + (0.75 * pulse) + ')';
      c.lineWidth = 2;
      c.strokeRect(scr.x - 10, scr.y - 10, 20, 20);
      c.fillStyle = 'rgba(251, 191, 36, 0.22)';
      c.fillRect(scr.x - 7, scr.y - 7, 14, 14);
    }
  }

  // Newtonian Bumper Domino collision lines & Grid Surplus Overvolt bolts
  if (con.dominoArcs && con.dominoArcs.length > 0) {
    for (const da of con.dominoArcs) {
      c.strokeStyle = '#38bdf8';
      c.globalAlpha = clamp((da.life || 0) / (da.maxLife || 0.4), 0, 1);
      c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(da.x1, da.y1); c.lineTo(da.x2, da.y2); c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (con.surplusBolts && con.surplusBolts.length > 0) {
    for (const sb of con.surplusBolts) {
      c.strokeStyle = '#22d3ee';
      c.globalAlpha = clamp((sb.life || 0) / (sb.maxLife || 0.35), 0, 1);
      c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(sb.x1, sb.y1); c.lineTo(sb.x2, sb.y2); c.stroke();
    }
    c.globalAlpha = 1;
  }
  c.restore();
}

function drawContinuumHUD(c, time) {
  if (!G || !G.continuum) return;
  const con = G.continuum;
  const hasAct = (con.shellCount || 0) > 0 || (con.dominoCount || 0) > 0 || (con.surplusSurgeCount || 0) > 0 ||
    (con.salvageInheritCount || 0) > 0 || (con.salvageNovaCount || 0) > 0 || (con.syndicateThreats && con.syndicateThreats.length > 0);
  if (!hasAct) return;

  c.save();
  const bx = 197, by = 148, bw = 196, bh = 22;
  c.fillStyle = 'rgba(15, 23, 42, 0.84)';
  c.strokeStyle = (con.syndicateThreats && con.syndicateThreats.length > 0) ? 'rgba(34, 211, 238, 0.88)' : 'rgba(251, 191, 36, 0.72)';
  c.lineWidth = 1.5;
  rr(c, bx, by, bw, bh, 5);
  c.fill(); c.stroke();

  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = '#fb923c';
  c.fillText('SHL:' + (con.shellCount || 0) + ' DMN:' + (con.dominoCount || 0), bx + 7, by + 14.5);

  c.textAlign = 'right';
  if (con.syndicateThreats && con.syndicateThreats.length > 0) {
    c.fillStyle = '#22d3ee';
    c.fillText('SYN:' + con.syndicateThreats[0], bx + bw - 7, by + 14.5);
  } else {
    c.fillStyle = '#22d3ee';
    c.fillText('OVT:' + (con.surplusSurgeCount || 0) + ' SLV:' + ((con.salvageInheritCount || 0) + (con.salvageNovaCount || 0)), bx + bw - 7, by + 14.5);
  }
  c.restore();
}

function drawAxiomFieldVfx(c, time) {
  if (!G || !G.axiom) return;
  const ax = G.axiom;
  c.save();

  // Cross-Road Pinch Aperture bridge lines and road nodes
  if (ax.pinchNodes && ax.pinchNodes.length > 0) {
    for (const pn of ax.pinchNodes) {
      const disabled = (pn.disabledT || 0) > 0;
      c.strokeStyle = disabled ? 'rgba(168, 85, 247, 0.30)' : 'rgba(232, 121, 249, 0.36)';
      c.lineWidth = 1.6;
      c.setLineDash([5, 5]);
      c.beginPath(); c.moveTo(pn.t1.x, pn.t1.y); c.lineTo(pn.t2.x, pn.t2.y); c.stroke();
      c.setLineDash([]);
      c.fillStyle = disabled ? 'rgba(168, 85, 247, 0.25)' : 'rgba(232, 121, 249, 0.45)';
      c.beginPath(); c.arc(pn.x, pn.y, 4.5, 0, TAU); c.fill();
    }
  }

  // Snap-Echo arcs & Hollow Shard splashes
  if (ax.snapArcs && ax.snapArcs.length > 0) {
    for (const sa of ax.snapArcs) {
      c.strokeStyle = '#e879f9';
      c.globalAlpha = clamp((sa.life || 0) / (sa.maxLife || 0.35), 0, 1);
      c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(sa.x1, sa.y1); c.lineTo(sa.x2, sa.y2); c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (ax.shardSplashes && ax.shardSplashes.length > 0) {
    for (const sh of ax.shardSplashes) {
      c.strokeStyle = '#fb7185';
      c.globalAlpha = clamp((sh.life || 0) / (sh.maxLife || 0.30), 0, 1);
      c.lineWidth = 2.0;
      c.beginPath(); c.moveTo(sh.x1, sh.y1); c.lineTo(sh.x2, sh.y2); c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (ax.shearTrails && ax.shearTrails.length > 0) {
    for (const tr of ax.shearTrails) {
      const k = 1 - clamp((tr.life || 0) / (tr.maxLife || 0.45), 0, 1);
      c.strokeStyle = '#f97316';
      c.globalAlpha = 1 - k;
      c.lineWidth = 2.0;
      c.beginPath(); c.arc(tr.x, tr.y, 6 + ((tr.r || 22) - 6) * k, 0, TAU); c.stroke();
    }
    c.globalAlpha = 1;
  }
  c.restore();
}

function drawAxiomHUD(c, time) {
  if (!G || !G.axiom) return;
  const ax = G.axiom;
  const hasAct = (ax.pinchNodes && ax.pinchNodes.length > 0) || (ax.pinchSnapCount || 0) > 0 ||
    (ax.aeroShearCount || 0) > 0 || (ax.hollowFractureCount || 0) > 0 ||
    (ax.stimulusT || 0) > 0 || (ax.breakerThreats && ax.breakerThreats.length > 0);
  if (!hasAct) return;

  c.save();
  const bx = 197, by = 174, bw = 196, bh = 22;
  c.fillStyle = 'rgba(15, 23, 42, 0.84)';
  c.strokeStyle = (ax.breakerThreats && ax.breakerThreats.length > 0) ? 'rgba(168, 85, 247, 0.88)' : 'rgba(232, 121, 249, 0.72)';
  c.lineWidth = 1.5;
  rr(c, bx, by, bw, bh, 5);
  c.fill(); c.stroke();

  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = '#e879f9';
  c.fillText('PNC:' + (ax.pinchSnapCount || 0) + ' HLW:' + (ax.hollowFractureCount || 0), bx + 7, by + 14.5);

  c.textAlign = 'right';
  if (ax.breakerThreats && ax.breakerThreats.length > 0) {
    c.fillStyle = '#c084fc';
    c.fillText('BRK:' + ax.breakerThreats[0], bx + bw - 7, by + 14.5);
  } else if (ax.stimulusT > 0) {
    c.fillStyle = '#22c55e';
    c.fillText('STM:' + ax.stimulusT.toFixed(1) + 's', bx + bw - 7, by + 14.5);
  } else {
    c.fillStyle = '#f97316';
    c.fillText('SHR:' + (ax.aeroShearCount || 0) + ' NOD:' + ((ax.pinchNodes && ax.pinchNodes.length) || 0), bx + bw - 7, by + 14.5);
  }
  c.restore();
}

function drawEclipseFieldVfx(c, time) {
  if (!G || !G.eclipse) return;
  const ec = G.eclipse;
  c.save();

  // T0 -> T2 Spotter-Apex Ladder Links
  if (ec.ladders && ec.ladders.length > 0) {
    const jammed = (ec.ladderDisabledT || 0) > 0;
    for (const ln of ec.ladders) {
      c.strokeStyle = jammed ? 'rgba(244, 63, 94, 0.30)' : 'rgba(253, 224, 71, 0.42)';
      c.lineWidth = 1.6;
      c.setLineDash([4, 4]);
      c.beginPath(); c.moveTo(ln.spotter.x, ln.spotter.y); c.lineTo(ln.apex.x, ln.apex.y); c.stroke();
    }
    c.setLineDash([]);
  }

  // Septic Heal arcs
  if (ec.septicArcs && ec.septicArcs.length > 0) {
    for (const sa of ec.septicArcs) {
      c.strokeStyle = '#a3e635';
      c.globalAlpha = clamp((sa.life || 0) / (sa.maxLife || 0.45), 0, 1);
      c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(sa.x1, sa.y1); c.lineTo(sa.x2, sa.y2); c.stroke();
    }
    c.globalAlpha = 1;
  }

  // Shield Short-Circuit arcs
  if (ec.shortCircuitArcs && ec.shortCircuitArcs.length > 0) {
    for (const sc of ec.shortCircuitArcs) {
      c.strokeStyle = '#38bdf8';
      c.globalAlpha = clamp((sc.life || 0) / (sc.maxLife || 0.40), 0, 1);
      c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(sc.x1, sc.y1); c.lineTo(sc.x2, sc.y2); c.stroke();
    }
    c.globalAlpha = 1;
  }

  // Citadel Bastion Vengeance rings
  if (ec.vengeanceRings && ec.vengeanceRings.length > 0) {
    for (const vr of ec.vengeanceRings) {
      const k = 1 - clamp((vr.life || 0) / (vr.maxLife || 0.55), 0, 1);
      c.strokeStyle = '#f43f5e';
      c.globalAlpha = 1 - k;
      c.lineWidth = 3.0;
      c.beginPath(); c.arc(vr.x, vr.y, 18 + ((vr.r || 170) - 18) * k, 0, TAU); c.stroke();
    }
    c.globalAlpha = 1;
  }
  c.restore();
}

function drawEclipseHUD(c, time) {
  if (!G || !G.eclipse) return;
  const ec = G.eclipse;
  const hasAct = (ec.septicCount || 0) > 0 || (ec.shortCircuitCount || 0) > 0 || (ec.ladderSpotCount || 0) > 0 ||
    (ec.vengeanceCount || 0) > 0 || (ec.ladders && ec.ladders.length > 0) || (ec.inquisitorThreats && ec.inquisitorThreats.length > 0);
  if (!hasAct) return;

  c.save();
  const bx = 197, by = 200, bw = 196, bh = 22;
  c.fillStyle = 'rgba(15, 23, 42, 0.84)';
  c.strokeStyle = (ec.inquisitorThreats && ec.inquisitorThreats.length > 0) ? 'rgba(74, 222, 128, 0.88)' : 'rgba(253, 224, 71, 0.72)';
  c.lineWidth = 1.5;
  rr(c, bx, by, bw, bh, 5);
  c.fill(); c.stroke();

  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = '#a3e635';
  c.fillText('SPT:' + (ec.septicCount || 0) + ' SHC:' + (ec.shortCircuitCount || 0), bx + 7, by + 14.5);

  c.textAlign = 'right';
  if (ec.inquisitorThreats && ec.inquisitorThreats.length > 0) {
    c.fillStyle = '#4ade80';
    c.fillText('INQ:' + ec.inquisitorThreats[0], bx + bw - 7, by + 14.5);
  } else if (ec.rampageT > 0) {
    c.fillStyle = '#f43f5e';
    c.fillText('RMP:' + ec.rampageT.toFixed(1) + 's', bx + bw - 7, by + 14.5);
  } else {
    c.fillStyle = '#fde047';
    c.fillText('LDR:' + ((ec.ladders && ec.ladders.length) || 0) + ' DSP:' + (ec.dispersionCount || 0), bx + bw - 7, by + 14.5);
  }
  c.restore();
}

function drawArbitrageFieldVfx(c, time) {
  if (!G || !G.arbitrage) return;
  const ar = G.arbitrage;
  c.save();

  if (ar.dipoleArcs && ar.dipoleArcs.length > 0) {
    for (const da of ar.dipoleArcs) {
      c.strokeStyle = '#c084fc';
      c.globalAlpha = clamp((da.life || 0) / (da.maxLife || 0.35), 0, 1);
      c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(da.x1, da.y1); c.lineTo(da.x2, da.y2); c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (ar.quenchRings && ar.quenchRings.length > 0) {
    for (const qr of ar.quenchRings) {
      const k = 1 - clamp((qr.life || 0) / (qr.maxLife || 0.45), 0, 1);
      c.strokeStyle = '#38bdf8';
      c.globalAlpha = 1 - k;
      c.lineWidth = 2.6;
      c.beginPath(); c.arc(qr.x, qr.y, 12 + ((qr.r || 100) - 12) * k, 0, TAU); c.stroke();
    }
    c.globalAlpha = 1;
  }
  if (ar.crowdRings && ar.crowdRings.length > 0) {
    for (const cr of ar.crowdRings) {
      const k = 1 - clamp((cr.life || 0) / (cr.maxLife || 0.40), 0, 1);
      c.strokeStyle = '#f43f5e';
      c.globalAlpha = 1 - k;
      c.lineWidth = 2.2;
      c.beginPath(); c.arc(cr.x, cr.y, 8 + ((cr.r || 48) - 8) * k, 0, TAU); c.stroke();
    }
    c.globalAlpha = 1;
  }
  c.restore();
}

function drawArbitrageHUD(c, time) {
  if (!G || !G.arbitrage) return;
  const ar = G.arbitrage;
  const hasAct = (ar.dipoleCount || 0) > 0 || (ar.ambushCount || 0) > 0 || (ar.quenchCount || 0) > 0 ||
    (ar.crowdCount || 0) > 0 || (ar.veteranCount || 0) > 0 || (ar.arbitrageThreats && ar.arbitrageThreats.length > 0);
  if (!hasAct) return;

  c.save();
  const bx = 197, by = 226, bw = 196, bh = 22;
  c.fillStyle = 'rgba(15, 23, 42, 0.84)';
  c.strokeStyle = (ar.arbitrageThreats && ar.arbitrageThreats.length > 0) ? 'rgba(192, 132, 252, 0.88)' : 'rgba(56, 189, 248, 0.72)';
  c.lineWidth = 1.5;
  rr(c, bx, by, bw, bh, 5);
  c.fill(); c.stroke();

  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = '#c084fc';
  c.fillText('DPL:' + (ar.dipoleCount || 0) + ' QNC:' + (ar.quenchCount || 0), bx + 7, by + 14.5);

  c.textAlign = 'right';
  if (ar.arbitrageThreats && ar.arbitrageThreats.length > 0) {
    c.fillStyle = '#fb7185';
    c.fillText('ARB:' + ar.arbitrageThreats[0], bx + bw - 7, by + 14.5);
  } else {
    c.fillStyle = '#38bdf8';
    c.fillText('CRD:' + (ar.crowdCount || 0) + ' VET:' + (ar.veteranCount || 0), bx + bw - 7, by + 14.5);
  }
  c.restore();
}

// ============================================================
// BASTION TD 37.0: RESONANCE VINDICATOR FIELD VFX & HUD
// ============================================================
function drawVindicatorFieldVfx(c, time) {
  if (!G || !G.vindicator) return;
  const v = G.vindicator;
  if (v.skyShearArcs && v.skyShearArcs.length > 0) {
    for (const a of v.skyShearArcs) {
      const alpha = clamp(a.life / (a.maxLife || 0.45), 0, 1);
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = a.deflected ? '#22d3ee' : '#f43f5e';
      c.lineWidth = a.deflected ? 2.4 : 3.2;
      c.beginPath();
      c.moveTo(a.x1, a.y1);
      c.lineTo(a.x2, a.y2);
      c.stroke();
      c.strokeStyle = a.deflected ? '#67e8f9' : '#fbbf24';
      c.lineWidth = 2.0;
      c.beginPath();
      c.arc(a.x2, a.y2, (a.r || 42) * (1 - alpha * 0.35), 0, TAU);
      c.stroke();
      c.restore();
    }
  }
  if (v.rubbleEchoRings && v.rubbleEchoRings.length > 0) {
    for (const r of v.rubbleEchoRings) {
      const alpha = clamp(r.life / (r.maxLife || 0.45), 0, 1);
      c.save();
      c.globalAlpha = alpha * 0.85;
      c.strokeStyle = '#d6d3d1';
      c.lineWidth = 2.6;
      c.setLineDash([6, 4]);
      c.beginPath();
      c.arc(r.x, r.y, (r.r || 78) * (1 - alpha * 0.3), 0, TAU);
      c.stroke();
      c.restore();
    }
  }
}

function drawVindicatorHUD(c) {
  if (!G || !G.vindicator || G.state === 'menu' || G.state === 'landing') return;
  const v = G.vindicator;
  const hasAny = (v.skyShearCount || 0) > 0 || (v.flankHits || 0) > 0 || (v.freqLockHits || 0) > 0 || (v.sagSurgeHits || 0) > 0 || (v.rubbleEchoCount || 0) > 0 || (v.surgicalKills || 0) > 0 || (v.vindicatorThreats && v.vindicatorThreats.length > 0);
  if (!hasAny && G.wave < 3) return;
  const bx = 197, by = 252, bw = 168, bh = 22;
  c.save();
  c.fillStyle = 'rgba(12,18,28,0.86)';
  c.fillRect(bx, by, bw, bh);
  const hz = (typeof G.gridFreq === 'number') ? G.gridFreq : 50.0;
  const borderCol = hz >= 49.5 ? 'rgba(34,211,238,0.65)' : (hz < 49.2 ? 'rgba(251,191,36,0.75)' : 'rgba(148,163,184,0.45)');
  c.strokeStyle = borderCol;
  c.lineWidth = 1;
  c.strokeRect(bx, by, bw, bh);
  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = hz >= 49.5 ? '#22d3ee' : (hz < 49.2 ? '#fbbf24' : '#cbd5e1');
  c.fillText(hz.toFixed(1) + 'Hz SS:' + (v.skyShearCount || 0) + ' FL:' + (v.flankHits || 0), bx + 6, by + 14.5);
  c.textAlign = 'right';
  if (v.vindicatorThreats && v.vindicatorThreats.length > 0) {
    c.fillStyle = '#f472b6';
    c.fillText('VND:' + v.vindicatorThreats[0].slice(0, 6).toUpperCase(), bx + bw - 6, by + 14.5);
  } else {
    c.fillStyle = '#34d399';
    c.fillText('SG:' + (v.surgicalKills || 0) + ((v.duodecaMasterworkCount || 0) > 0 ? ' 12E:' + v.duodecaMasterworkCount : ''), bx + bw - 6, by + 14.5);
  }
  c.restore();
}

// ============================================================
// BASTION TD 38.0: CONJUNCTION SABOTEUR FIELD VFX & HUD
// ============================================================
function drawConjunctionFieldVfx(c, time) {
  if (!G || !G.conjunction) return;
  const cj = G.conjunction;
  if (cj.fusionLinks && cj.fusionLinks.length > 0) {
    for (const l of cj.fusionLinks) {
      const alpha = clamp(l.life / (l.maxLife || 0.5), 0, 1);
      c.save();
      c.globalAlpha = alpha * 0.85;
      c.strokeStyle = l.color || '#22d3ee';
      c.lineWidth = 2.2;
      c.setLineDash([5, 4]);
      c.beginPath(); c.moveTo(l.x1, l.y1); c.lineTo(l.x2, l.y2); c.stroke();
      c.restore();
    }
  }
  if (cj.whipArcs && cj.whipArcs.length > 0) {
    for (const w of cj.whipArcs) {
      const alpha = clamp(w.life / (w.maxLife || 0.35), 0, 1);
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = '#38bdf8';
      c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(w.x1, w.y1); c.lineTo(w.x2, w.y2); c.stroke();
      c.restore();
    }
  }
  if (G.towers && G.enemies) {
    for (const tw of G.towers) {
      if (!tw || !(tw._lockStacks > 0)) continue;
      const tgt = G.enemies.find(e => e && !e.dead && e.id === tw._trackId);
      if (!tgt) continue;
      c.save();
      c.strokeStyle = 'rgba(249,115,22,0.55)';
      c.lineWidth = 1.4;
      c.setLineDash([3, 3]);
      c.beginPath(); c.moveTo(tw.x, tw.y); c.lineTo(tgt.x, tgt.y); c.stroke();
      c.restore();
    }
  }
}

function drawConjunctionHUD(c) {
  if (!G || !G.conjunction || G.state === 'menu' || G.state === 'landing') return;
  const cj = G.conjunction;
  const hazTot = (cj.hazardFusionCount || 0) + (cj.mineSnipeCount || 0);
  const hasAny = hazTot > 0 || (cj.trackLockHits || 0) > 0 || (cj.whipSnapCount || 0) > 0 || (cj.cadenceProcs || 0) > 0 || (cj.saboteurThreats && cj.saboteurThreats.length > 0);
  if (!hasAny && G.wave < 3) return;
  const bx = 197, by = 278, bw = 168, bh = 22;
  c.save();
  c.fillStyle = 'rgba(12,18,28,0.86)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = (cj.saboteurThreats && cj.saboteurThreats.length > 0) ? 'rgba(249,115,22,0.75)' : 'rgba(168,85,247,0.6)';
  c.lineWidth = 1;
  c.strokeRect(bx, by, bw, bh);
  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = '#22d3ee';
  c.fillText('HZ:' + hazTot + ' WS:' + (cj.whipSnapCount || 0), bx + 6, by + 14.5);
  c.textAlign = 'right';
  if (cj.saboteurThreats && cj.saboteurThreats.length > 0) {
    c.fillStyle = '#f97316';
    c.fillText('SBT:' + cj.saboteurThreats[0].slice(0, 6).toUpperCase(), bx + bw - 6, by + 14.5);
  } else {
    c.fillStyle = '#a855f7';
    c.fillText('CD:' + (cj.cadenceProcs || 0) + ((cj.tridecaMasterworkCount || 0) > 0 ? ' 13E:' + cj.tridecaMasterworkCount : ''), bx + bw - 6, by + 14.5);
  }
  c.restore();
}

// ============================================================
// BASTION TD 39.0: THERMOELECTRIC SOVEREIGN FIELD VFX & HUD
// ============================================================
function drawSovereignFieldVfx(c, time) {
  if (!G || !G.sovereign) return;
  const sv = G.sovereign;
  if (sv.seebeckLinks && sv.seebeckLinks.length > 0) {
    for (const s of sv.seebeckLinks) {
      const alpha = clamp(s.life / (s.maxLife || 0.22), 0, 1);
      c.save();
      c.globalAlpha = alpha * 0.9;
      c.strokeStyle = '#fb923c';
      c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke();
      c.strokeStyle = '#67e8f9';
      c.lineWidth = 1.2;
      c.setLineDash([4, 4]);
      c.beginPath(); c.moveTo(s.x1, s.y1); c.lineTo(s.x2, s.y2); c.stroke();
      c.restore();
    }
  }
  if (sv.cavities && sv.cavities.length > 0) {
    for (const cav of sv.cavities) {
      if (cav.life <= 0) continue;
      const alpha = clamp(cav.life / (cav.maxLife || 2.0), 0, 1);
      c.save();
      c.globalAlpha = cav.disabledT > 0 ? 0.25 : alpha * 0.92;
      c.strokeStyle = cav.disabledT > 0 ? '#94a3b8' : '#38bdf8';
      c.lineWidth = 4.2 + Math.sin(time * 18) * 1.1;
      c.beginPath(); c.moveTo(cav.x1, cav.y1); c.lineTo(cav.x2, cav.y2); c.stroke();
      c.strokeStyle = '#f8fafc';
      c.lineWidth = 1.4;
      c.beginPath(); c.moveTo(cav.x1, cav.y1); c.lineTo(cav.x2, cav.y2); c.stroke();
      c.restore();
    }
  }
  if (sv.harvestBeams && sv.harvestBeams.length > 0) {
    for (const hb of sv.harvestBeams) {
      const alpha = clamp(hb.life / (hb.maxLife || 0.4), 0, 1);
      c.save();
      c.globalAlpha = alpha;
      c.strokeStyle = '#fbbf24';
      c.lineWidth = 2.5;
      c.beginPath(); c.moveTo(hb.x1, hb.y1); c.lineTo(hb.x2, hb.y2); c.stroke();
      c.restore();
    }
  }
}

function drawSovereignHUD(c) {
  if (!G || !G.sovereign || G.state === 'menu' || G.state === 'landing') return;
  const sv = G.sovereign;
  const hasAny = (sv.seebeckArcs || 0) > 0 || (sv.flashVents || 0) > 0 || (sv.cavityActivations || 0) > 0 || (sv.anomaliesHarvested || 0) > 0 || (sv.faradayCaptures || 0) > 0 || (sv.sovereignThreats && sv.sovereignThreats.length > 0);
  if (!hasAny && G.wave < 3) return;
  const bx = 197, by = 304, bw = 168, bh = 22;
  c.save();
  c.fillStyle = 'rgba(12,18,28,0.86)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = (sv.sovereignThreats && sv.sovereignThreats.length > 0) ? 'rgba(251,191,36,0.75)' : 'rgba(56,189,248,0.65)';
  c.lineWidth = 1;
  c.strokeRect(bx, by, bw, bh);
  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = '#fb923c';
  c.fillText('SB:' + (sv.seebeckArcs || 0) + ' CV:' + (sv.cavityActivations || 0), bx + 6, by + 14.5);
  c.textAlign = 'right';
  if (sv.sovereignThreats && sv.sovereignThreats.length > 0) {
    c.fillStyle = '#fbbf24';
    c.fillText('SOV:' + sv.sovereignThreats[0].slice(0, 6).toUpperCase(), bx + bw - 6, by + 14.5);
  } else {
    c.fillStyle = '#38bdf8';
    c.fillText('ANM:' + ((sv.anomaliesHarvested || 0) + (sv.faradayCaptures || 0)) + ((sv.tetradecaMasterworkCount || 0) > 0 ? ' 14E:' + sv.tetradecaMasterworkCount : ''), bx + bw - 6, by + 14.5);
  }
  c.restore();
}

// ============================================================
// BASTION TD 40.0: AETHER CONDUCTOR FIELD VFX & HUD
// ============================================================
function drawAetherFieldVfx(c, time) {
  if (!G || !G.aether) return;
  const ac = G.aether;
  if (ac.weatherRings && ac.weatherRings.length > 0) {
    for (const wr of ac.weatherRings) {
      const p = 1 - clamp((wr.life || 0) / (wr.maxLife || 0.45), 0, 1);
      c.save();
      c.globalAlpha = clamp(1 - p, 0, 1) * 0.75;
      c.strokeStyle = wr.color || '#fb923c';
      c.lineWidth = 2.6;
      c.beginPath(); c.arc(wr.x, wr.y, Math.max(6, (wr.r || 95) * (0.35 + p * 0.65)), 0, TAU); c.stroke();
      c.restore();
    }
  }
  if (ac.pluckBeams && ac.pluckBeams.length > 0) {
    for (const pb of ac.pluckBeams) {
      const alpha = clamp((pb.life || 0) / (pb.maxLife || 0.45), 0, 1);
      const mx = (pb.x1 + pb.x2) * 0.5 + Math.sin(time * 42) * 5 * alpha;
      const my = (pb.y1 + pb.y2) * 0.5 + Math.cos(time * 42) * 5 * alpha;
      c.save();
      c.globalAlpha = alpha * 0.9;
      c.strokeStyle = pb.color || '#38bdf8';
      c.lineWidth = 2.8;
      c.beginPath(); c.moveTo(pb.x1, pb.y1); c.quadraticCurveTo(mx, my, pb.x2, pb.y2); c.stroke();
      c.restore();
    }
  }
  if (ac.swapWakes && ac.swapWakes.length > 0) {
    for (const sw of ac.swapWakes) {
      const alpha = clamp((sw.life || 0) / (sw.maxLife || 0.55), 0, 1);
      c.save();
      c.globalAlpha = alpha * 0.85;
      c.strokeStyle = '#67e8f9';
      c.lineWidth = 5.0;
      c.setLineDash([8, 5]);
      c.beginPath(); c.moveTo(sw.x1, sw.y1); c.lineTo(sw.x2, sw.y2); c.stroke();
      c.setLineDash([]);
      c.restore();
    }
  }
  if (ac.flareLinks && ac.flareLinks.length > 0) {
    for (const fl of ac.flareLinks) {
      const alpha = clamp((fl.life || 0) / (fl.maxLife || 0.45), 0, 1);
      c.save();
      c.globalAlpha = alpha * 0.88;
      c.strokeStyle = '#fb923c';
      c.lineWidth = 3.0;
      c.beginPath(); c.moveTo(fl.x1, fl.y1); c.lineTo(fl.x2, fl.y2); c.stroke();
      c.restore();
    }
  }
}

function drawAetherHUD(c) {
  if (!G || !G.aether || G.state === 'menu' || G.state === 'landing') return;
  const ac = G.aether;
  const hasAny = (ac.weatherCatalysis || 0) > 0 || (ac.soilAlchemy || 0) > 0 || (ac.latticePlucks || 0) > 0 ||
    (ac.swapMomentumCount || 0) > 0 || (ac.pheromoneFlares || 0) > 0 || (ac.barricadeConduits || 0) > 0 ||
    (ac.aetherThreats && ac.aetherThreats.length > 0);
  if (!hasAny && G.wave < 3) return;
  const bx = 197, by = 330, bw = 168, bh = 22;
  c.save();
  c.fillStyle = 'rgba(12,18,28,0.86)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = (ac.aetherThreats && ac.aetherThreats.length > 0) ? 'rgba(168,85,247,0.78)' : 'rgba(34,211,238,0.65)';
  c.lineWidth = 1;
  c.strokeRect(bx, by, bw, bh);
  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = '#22d3ee';
  c.fillText('WX:' + ((ac.weatherCatalysis || 0) + (ac.soilAlchemy || 0)) + ' LK:' + ((ac.latticePlucks || 0) + (ac.swapMomentumCount || 0)), bx + 6, by + 14.5);
  c.textAlign = 'right';
  if (ac.aetherThreats && ac.aetherThreats.length > 0) {
    c.fillStyle = '#c084fc';
    c.fillText('AET:' + ac.aetherThreats[0].slice(0, 6).toUpperCase(), bx + bw - 6, by + 14.5);
  } else {
    c.fillStyle = '#fb923c';
    c.fillText('PF:' + ((ac.pheromoneFlares || 0) + (ac.barricadeConduits || 0)) + ((ac.pentadecaMasterworkCount || 0) > 0 ? ' 15E:' + ac.pentadecaMasterworkCount : ''), bx + bw - 6, by + 14.5);
  }
  c.restore();
}

// ============================================================
// BASTION TD 41.0: CONTINUUM WARDEN FIELD VFX & HUD
// ============================================================
function drawWardenFieldVfx(c, time) {
  if (!G || !G.warden) return;
  const wd = G.warden;
  if (wd.echoRings && wd.echoRings.length > 0) {
    for (const er of wd.echoRings) {
      const p = 1 - clamp((er.life || 0) / (er.maxLife || 0.45), 0, 1);
      c.save();
      c.globalAlpha = clamp(1 - p, 0, 1) * 0.78;
      c.strokeStyle = er.color || '#38bdf8';
      c.lineWidth = 2.6;
      c.beginPath(); c.arc(er.x, er.y, Math.max(8, (er.r || 80) * (0.4 + p * 0.6)), 0, TAU); c.stroke();
      c.restore();
    }
  }
  if (wd.portalBeams && wd.portalBeams.length > 0) {
    for (const pb of wd.portalBeams) {
      const alpha = clamp((pb.life || 0) / (pb.maxLife || 0.45), 0, 1);
      c.save();
      c.globalAlpha = alpha * 0.9;
      c.strokeStyle = '#c084fc';
      c.lineWidth = 3.2;
      c.setLineDash([7, 4]);
      c.beginPath(); c.moveTo(pb.x1, pb.y1); c.lineTo(pb.x2, pb.y2); c.stroke();
      c.setLineDash([]);
      c.restore();
    }
  }
  if (wd.cloudLinks && wd.cloudLinks.length > 0) {
    for (const cl of wd.cloudLinks) {
      const alpha = clamp((cl.life || 0) / (cl.maxLife || 0.45), 0, 1);
      c.save();
      c.globalAlpha = alpha * 0.88;
      c.strokeStyle = cl.color || '#a3e635';
      c.lineWidth = 2.8;
      c.beginPath(); c.moveTo(cl.x1, cl.y1); c.lineTo(cl.x2, cl.y2); c.stroke();
      c.restore();
    }
  }
}

function drawWardenHUD(c) {
  if (!G || !G.warden || G.state === 'menu' || G.state === 'landing') return;
  const wd = G.warden;
  const hasAny = (wd.cloudCatalysis || 0) > 0 || (wd.ionizedSteams || 0) > 0 || (wd.zeroGSuspensions || 0) > 0 ||
    (wd.portalSlings || 0) > 0 || (wd.conduitSyncs || 0) > 0 || (wd.parryEchoes || 0) > 0 ||
    (wd.wardenThreats && wd.wardenThreats.length > 0);
  if (!hasAny && G.wave < 3) return;
  const bx = 197, by = 356, bw = 168, bh = 22;
  c.save();
  c.fillStyle = 'rgba(12,18,28,0.86)';
  c.fillRect(bx, by, bw, bh);
  c.strokeStyle = (wd.wardenThreats && wd.wardenThreats.length > 0) ? 'rgba(132,204,22,0.78)' : 'rgba(192,132,252,0.65)';
  c.lineWidth = 1;
  c.strokeRect(bx, by, bw, bh);
  c.font = '700 9.5px ' + FONT;
  c.textAlign = 'left';
  c.fillStyle = '#a3e635';
  c.fillText('CL:' + ((wd.cloudCatalysis || 0) + (wd.ionizedSteams || 0)) + ' PT:' + ((wd.portalSlings || 0) + (wd.conduitSyncs || 0)), bx + 6, by + 14.5);
  c.textAlign = 'right';
  if (wd.wardenThreats && wd.wardenThreats.length > 0) {
    c.fillStyle = '#a3e635';
    c.fillText('WRD:' + wd.wardenThreats[0].slice(0, 6).toUpperCase(), bx + bw - 6, by + 14.5);
  } else {
    c.fillStyle = '#c084fc';
    c.fillText('PE:' + ((wd.parryEchoes || 0) + (wd.zeroGSuspensions || 0)) + ((wd.hexadecaMasterworkCount || 0) > 0 ? ' 16E:' + wd.hexadecaMasterworkCount : ''), bx + bw - 6, by + 14.5);
  }
  c.restore();
}
