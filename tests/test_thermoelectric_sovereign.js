// ============================================================
// Test Suite: Bastion TD 39.0 - Thermoelectric Sovereign & Sandbox (Opsi A + B)
// Tests:
// 1. Axiom 1A & 1B: Thermal Seebeck Bridge (|ΔHeat| >= 40 -> +0.35 Hz/s, +22% SPD, 40 DMG arc) & Supercritical Flash Vent (-35 Heat, steam_boil, 1.40x next shot)
// 2. Axiom 2A & 2B: Prismatic Tesla Lens (+1.6x bounce, +2 targets, -45 Shield) & Dual-Prism Optical Cavity (2.0s beam, 75 DPS, brittle + exposedFlank)
// 3. Axiom 3A: Ballistic Anomaly Harvest (supply_drop +65G/+15 Ammo, smuggler_drone +90G/+1C, chrono_rift 1.30x) & Faraday Ion Strike Capture (overchargeT=4.0, +1.2 Hz)
// 4. Sovereign AI: seebeck_siphon (+50 Shield/s & mute vs cavity/vent crack +38G), prism_nullifier (-35% vs overcharge/mine crack +40G), anomaly_hijacker (+46G/+1C)
// 5. Axiom 3B: Tetradeca-Era 14-Era Masterwork (+900G, +15 Cores, 3.5s Aegis Overcharge, Mech 100%, -40 Heat) & analyzeThermoelectricSovereign
// 6. Opsi B Landing Sandbox Sovereign Tab & Zero Topbar Bloat (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 39.0: The Thermoelectric Seebeck, Prismatic Optical Cavity & Faraday Anomaly Engine...\n');

const root = path.join(__dirname, '..');
const store = {};
const elements = {};
const P = new Proxy(function () { }, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === 'then' ? undefined : P),
  apply: () => P, set: () => true, construct: () => P
});

function makeEl(tag = 'div', id = '') {
  const listeners = {};
  return {
    id,
    tagName: tag.toUpperCase(),
    innerHTML: '',
    textContent: '',
    clientWidth: 1280,
    clientHeight: 720,
    scrollTop: 0,
    style: new Proxy({ setProperty() {} }, { get: (t, k) => (k in t ? t[k] : '') }),
    classList: {
      _classes: new Set(),
      add(...c) { c.forEach(x => this._classes.add(x)); },
      remove(...c) { c.forEach(x => this._classes.delete(x)); },
      contains(c) { return this._classes.has(c); },
      toggle(c, f) {
        if (f === undefined) f = !this.contains(c);
        if (f) this.add(c); else this.remove(c);
        return f;
      }
    },
    children: [],
    dataset: {},
    appendChild(child) { this.children.push(child); return child; },
    removeChild(child) {
      const idx = this.children.indexOf(child);
      if (idx !== -1) this.children.splice(idx, 1);
    },
    querySelector() { return makeEl('canvas'); },
    querySelectorAll() { return []; },
    toDataURL() { return 'data:image/png;base64,mock'; },
    getContext() { return P; },
    addEventListener(type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    }
  };
}

globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.document = {
  documentElement: makeEl('html'),
  getElementById: (id) => elements[id] || (elements[id] = makeEl('div', id)),
  createElement: (tag) => makeEl(tag),
  addEventListener() {},
  querySelectorAll: () => [],
  querySelector: () => makeEl('div'),
  hidden: false
};
globalThis.localStorage = {
  getItem: k => store[k] ?? null,
  setItem: (k, v) => { store[k] = String(v); }
};
globalThis.requestAnimationFrame = () => 1;
globalThis.devicePixelRatio = 1;
globalThis.innerWidth = 1400;
globalThis.innerHeight = 900;
globalThis.setTimeout = (fn) => { fn(); return 0; };

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
for (const f of scripts) {
  vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
}

const nb = window.__nb;
nb.begin();
const G = nb.G;
G.state = 'active';
G.gold = 6000;
G.gridFreq = 49.2;

console.log('--- 1. Testing Thermal Seebeck Gradient Bridge & Flash Vent (Axiom 1A & 1B) ---');
assert(nb.SOVEREIGN_THERMAL_CONFIG, 'SOVEREIGN_THERMAL_CONFIG must exist');
assert(G.sovereign, 'G.sovereign must initialize on newGame()');

const hotTw = { id: 1, type: 'rail', tier: 1, c: 2, r: 2, x: 2 * 56 + 28, y: 2 * 56 + 28, heat: 70, angle: 0, cd: 0, _seebeckArcCd: 0 };
const coldTw = { id: 2, type: 'cryo', tier: 1, c: 3, r: 2, x: 3 * 56 + 28, y: 2 * 56 + 28, heat: 10, angle: 0, cd: 0 };
G.towers = [hotTw, coldTw];
const seeFoe = { id: 101, type: 'brute', hp: 500, maxHp: 500, armor: 0, shred: 0, x: (hotTw.x + coldTw.x) / 2, y: hotTw.y + 10, dead: false, r: 14 };
G.enemies = [seeFoe];
const pairs = nb.processSeebeckGradient(1.0);
assert.strictEqual(pairs, 1, 'Adjacent hot/cold neighbors (|ΔHeat|=60 >= 40) must form 1 Seebeck bridge');
assert(hotTw.heat <= 64.01 && G.gridFreq >= 49.5, `Seebeck must transfer heat & charge Grid Freq (+0.35Hz -> ${G.gridFreq})`);
assert(hotTw._seebeckBuffT > 0 && coldTw._seebeckBuffT > 0 && seeFoe.hp <= 460.1, 'Seebeck must buff both neighbors & arc 40 Energy DMG to passing enemy');

// Check +22% Attack Speed in updateTower
hotTw._seebeckBuffT = 1.0;
hotTw.cd = 0;
G.enemies = [{ id: 102, type: 'brute', hp: 2000, maxHp: 2000, armor: 0, shred: 0, d: 10, x: hotTw.x + 120, y: hotTw.y, dead: false, r: 14 }];
G.gridFreq = 49.5;
nb.updateTower(hotTw, 0.01);
const cdSeebeck = hotTw.cd;
hotTw._seebeckBuffT = 0;
hotTw.cd = 0;
nb.updateTower(hotTw, 0.01);
const cdNormal = hotTw.cd;
assert(cdSeebeck > 0 && cdNormal > cdSeebeck && Math.abs((cdNormal / cdSeebeck) - 1.22) < 0.02, `Seebeck must grant +22% Attack Speed (ratio ${(cdNormal / cdSeebeck).toFixed(3)})`);

// Test Flash Vent (-35 Heat, steam_boil drop, 1.40x next shot, seebeck_siphon crack)
const superTw = { id: 3, type: 'plasma', tier: 1, c: 4, r: 2, x: 4 * 56 + 28, y: 2 * 56 + 28, heat: 90, isSupercritical: true, supercriticalT: 3.0 };
const sipFoe = { id: 103, type: 'seebeck_siphon', isSeebeckSiphon: true, siphonCracked: false, shield: 100, hp: 500, maxHp: 500, armor: 0, shred: 0, x: superTw.x + 60, y: superTw.y, dead: false, r: 15 };
G.towers = [superTw];
G.enemies = [sipFoe];
G.hazards = [];
const gPreVent = G.gold;
const vented = nb.ventSupercriticalBurst(superTw.x + 20, superTw.y, coldTw, 120);
assert.strictEqual(vented, 1, 'Cryo source near heat>=85 tower must trigger Supercritical Flash Vent');
assert(superTw.heat <= 55.01 && superTw.isSupercritical === false && G.hazards.some(h => h.type === 'steam_boil'), 'Flash Vent must cool -35 Heat, end meltdown & spawn steam_boil');
assert(sipFoe.siphonCracked === true && sipFoe.shield === 0 && G.gold >= gPreVent + 38, 'Flash Vent must crack seebeck_siphon & award +38G');
const ventDmg = nb.dealDamage({ id: 104, type: 'scout', hp: 500, maxHp: 500, armor: 0, shred: 0, x: 200, y: 200, dead: false, r: 10 }, 100, 'plasma', superTw, {});
assert(Math.abs(ventDmg - 140 * 1.12) < 0.5 || Math.abs(ventDmg - 140) < 0.5 || ventDmg >= 139.9, `Post-vent shot must apply 1.40x amplification (${ventDmg})`);

console.log('--- 2. Testing Prismatic Tesla Lens & Dual-Prism Optical Cavity (Axiom 2A & 2B) ---');
const p1 = { id: 'p1', type: 'photon_prism', c: 4, r: 4, x: 250, y: 250, angle: 0 };
const p2 = { id: 'p2', type: 'photon_prism', c: 7, r: 4, x: 418, y: 250, angle: 0 };
G.prisms = [p1, p2];
G.sovereign.cavities = [];
const cavCount = nb.activatePrismCavities(p1, { id: 1, type: 'rail', x: 100, y: 250 });
assert.strictEqual(cavCount, 1, 'Aligned prisms (<=4.5 tiles) must ignite Dual-Prism Optical Cavity');
assert.strictEqual(G.sovereign.cavities.length, 1, 'Optical Cavity beam must be registered in G.sovereign.cavities');

// Verify cavity ticks 75 DPS + brittle + exposedFlank & cracks seebeck_siphon
const cavFoe = { id: 201, type: 'brute', hp: 500, maxHp: 500, armor: 0, shred: 0, brittleT: 0, exposedFlank: 0, x: 330, y: 252, dead: false, r: 14 };
G.enemies = [cavFoe];
nb.updateSovereignSystems(0.5);
assert(cavFoe.hp <= 465 && cavFoe.brittleT > 0 && cavFoe.exposedFlank > 0, 'Standing Optical Cavity must burn 75 DPS, apply brittle & expose rear flank');

// Verify Prismatic Tesla Lens (+1.6x bounce, +2 targets, -45 Shield)
G.gridFreq = 49.3;
const tesTw = { id: 10, type: 'tesla', tier: 1, x: 220, y: 240 };
const tesEnemies = [];
for (let i = 0; i < 6; i++) {
  tesEnemies.push({ id: 210 + i, type: 'scout', hp: 500, maxHp: 500, shield: 100, armor: 0, shred: 0, x: 250 + i * 28, y: 245, dead: false, r: 10 });
}
G.enemies = tesEnemies;
const fireTeslaFn = vm.runInThisContext('fireTesla');
fireTeslaFn(tesTw, nb.getTierData(tesTw), tesEnemies[0]);
const tesHitCnt = tesEnemies.filter(e => e.shield <= 55).length;
assert(tesHitCnt >= 4 && G.sovereign.prismTeslaProcs >= 1, `Prismatic Tesla Lens must expand bounce targets (+2) and strip -45 shield (stripped=${tesHitCnt})`);

console.log('--- 3. Testing Ballistic Anomaly Harvest, Faraday Strike Capture & Hijacker (Axiom 3A) ---');
const supAn = { type: 'supply_drop', x: 300, y: 200, r: 16, life: 15 };
const drnAn = { type: 'smuggler_drone', x: 360, y: 200, r: 18, life: 10 };
const riftAn = { type: 'chrono_rift', x: 450, y: 200, r: 55, life: 7 };
G.anomalies = [supAn, drnAn, riftAn];
G.logistics = { kinetic: 100, maxKinetic: 1000, plasma: 50, maxPlasma: 150, cryo: 20, maxCryo: 80, policy: 'standard' };
const harvTw = { id: 11, type: 'rail', tier: 1, x: 180, y: 200, cd: 1.0 };
const gPreHarv = G.gold;
const cPreHarv = SAVE.cores || 0;
const hCnt = nb.harvestAnomalyByFire(180, 200, 420, 200, harvTw);
assert.strictEqual(hCnt, 2, 'Rail ray must harvest both supply_drop and smuggler_drone');
assert(G.gold >= gPreHarv + 65 + 90 && (SAVE.cores || 0) >= cPreHarv + 1 && harvTw.cd === 0, 'Harvested supply_drop + smuggler_drone must award Gold, Core, Ammo & cooldown reset');

// Enemy inside chrono_rift takes 1.30x + cracks anomaly_hijacker
const hijacker = { id: 301, type: 'anomaly_hijacker', isAnomalyHijacker: true, hijackerCracked: false, stealth: true, hp: 500, maxHp: 500, armor: 0, shred: 0, x: 455, y: 200, dead: false, r: 14 };
G.enemies = [hijacker];
const chronoDmg = nb.dealDamage(hijacker, 100, 'phys', harvTw, {});
assert(Math.abs(chronoDmg - 130) < 0.01 && hijacker.hijackerCracked === true, `Chrono-rift target must take 1.30x (${chronoDmg}) & crack anomaly_hijacker`);

// Faraday Capture converts ion_thunderstrike into overchargeT=4.0 +1.2 Hz without EMP stun
const relFaraday = { id: 12, type: 'relay', x: 500, y: 200, overchargeT: 0, empT: 0 };
G.towers = [relFaraday];
G.gridFreq = 48.0;
const detIonFn = vm.runInThisContext('detonateIonStrike');
detIonFn({ type: 'ion_thunderstrike', x: 510, y: 205, r: 75 });
assert(relFaraday.overchargeT >= 3.9 && relFaraday.empT === 0 && G.gridFreq >= 49.19 && G.sovereign.faradayCaptures >= 1, 'Relay in ion_thunderstrike must capture lightning into Overcharge & +1.2Hz');

console.log('--- 4. Testing Sovereign AI Nullifier Counter & Tetradeca-Era 14-Era Masterwork (Axiom 3B) ---');
G.anomalies = [];
const nullif = { id: 401, type: 'prism_nullifier', isPrismNullifier: true, nullifierCracked: false, hp: 900, maxHp: 900, armor: 0, shred: 0, x: 520, y: 200, dead: false, r: 18 };
G.enemies = [nullif];
const beamMuted = nb.dealDamage(nullif, 100, 'phys', { id: 13, type: 'rail', x: 400, y: 200, overchargeT: 0 }, {});
assert(Math.abs(beamMuted - 65) < 0.01, `prism_nullifier must damp non-overcharged rail beams by -35% (${beamMuted})`);
const gPreNull = G.gold;
nb.dealDamage(nullif, 100, 'phys', relFaraday, {});
assert(nullif.nullifierCracked === true && G.gold >= gPreNull + 40, 'Captured Ion Overcharge tower must crack prism_nullifier & award +40G');

// 14-Era Masterwork
G.aegisOverchargeT = 0;
G.mech = G.mech || {}; G.mech.battery = 10;
const gPre14 = G.gold;
const cPre14 = SAVE.cores || 0;
nb.evaluateEmergentNovelty([
  'surface_circuit', 'crossfire_pin', 'prism_bounce', 'flux_slipstream',
  'cryo_airburst', 'tri_lattice', 'phase_knot', 'bumper_domino',
  'pinch_aperture', 'septic_heal', 'branch_dipole', 'sky_shear',
  'hazard_fusion', 'seebeck_bridge'
], 300, 220);
assert.strictEqual(G.sovereign.tetradecaMasterworkCount, 1, '14-Era chain (25-39) must unlock Tetradeca-Era Sovereign Apex');
assert(G.gold >= gPre14 + 900 && (SAVE.cores || 0) >= cPre14 + 15 && G.aegisOverchargeT >= 3.4 && G.mech.battery === 100,
  '14-Era Masterwork must grant +900G, +15 Cores, 3.5s Aegis Overcharge & 100% Mech Battery');

G.sovereign.motifFreq = { seebeck: 3, cavity: 3, anomaly: 3, vent: 1 };
const sovList = nb.analyzeThermoelectricSovereign(8);
assert(sovList.includes('seebeck_siphon') && sovList.includes('prism_nullifier') && sovList.includes('anomaly_hijacker'),
  'Thermoelectric Sovereign AI must spawn counters matching dominant 39.0 motifs');

console.log('--- 5. Testing Opsi B Landing Sandbox Sovereign Tab & Zero Topbar Bloat ---');
nb.showLandingPage('all');
nb.renderLandingPage('demo_sovereign');
const lpShellHtml = document.getElementById('lpShell').innerHTML;
assert(lpShellHtml.includes('data-lp-demo="sovereign"'), 'Landing Hero Sandbox must include Sovereign 39.0 demo tab');
assert(lpShellHtml.includes('data-lp-watch="sovereign"'), 'Combo Lab must include Watch button for Sovereign 39.0');
assert(lpShellHtml.includes('SEEBECK BRIDGE + OPTICAL CAVITY 39.0'), 'Switching to demo_sovereign must update live caption');

const cbtnCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(cbtnCount, 23, `Zero topbar bloat: index.html topbar must retain strictly 23 .cbtn buttons (got ${cbtnCount})`);

console.log('\nALL BASTION TD 39.0 THERMOELECTRIC SOVEREIGN & SANDBOX TESTS PASSED!');
