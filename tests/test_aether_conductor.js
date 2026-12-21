// ============================================================
// Test Suite: Bastion TD 40.0 - The Aether Conductor & Sandbox (Opsi B)
// Tests:
// 1. Axiom 1A & 1B: Weather Catalysis (Spore Flash-Ignition +4.0s fog clear, Ion Wet Conduit) & Tri-Soil Alchemy (Acid Caustic, Ash Quench, Frost Stun)
// 2. Axiom 2A & 2B: Harmonic Lattice String Plucking (+55 DMG, +0.30 Hz, chordMarkedT, Dreadnought +5) & Phase-Swap Recoil (-24px KB, cd=0, +35% SPD, Lattice Strum)
// 3. Axiom 3A & 3B: Chain Pheromone Flare (75 AoE cascade), Living Barricade Conduit (+0.15 Hz +14 HP), & Orbital Precision (1.35x vs chordMarkedT)
// 4. Axiom 3C & 4: Pentadeca-Era 15-Era Masterwork (+1200G, +18 Cores, Free Orbital Rod, Full Ammo/Barricade, 4s Choir) & Aether Conductor AI (storm_insulator, string_dampener, scent_stalker)
// 5. Opsi B Landing Sandbox Aether 40.0 Tab + Combo Lab + Zero Topbar Bloat (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 40.0: The Atmospheric Catalysis, Lattice Choreographer & Pheromone Conduit Engine...\n');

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
G.gold = 8000;
G.gridFreq = 49.0;

console.log('--- 1. Testing Weather Catalysis & Tri-Soil Alchemy (Axiom 1A & 1B) ---');
assert(nb.AETHER_CONDUCTOR_CONFIG, 'AETHER_CONDUCTOR_CONFIG must exist');
assert(G.aether, 'G.aether must initialize on newGame()');

// 1A-i: Spore Fog Flash-Ignition restores fog range penalty for shooting tower
G.currentWeather = 'spore_fog';
const fogTw = { id: 1, type: 'gatling', tier: 1, c: 2, r: 2, x: 140, y: 140, angle: 0, cd: 0, fogClearedT: 0 };
const dampFoe = { id: 101, type: 'string_dampener', isStringDampener: true, dampenerCracked: false, hp: 520, maxHp: 520, armor: 0, shred: 0, d: 100, x: 260, y: 140, dead: false, r: 14 };
G.towers = [fogTw];
G.enemies = [dampFoe];
const wProcs = nb.processWeatherCatalysis(255, 140, 'plasma', fogTw, {});
assert.strictEqual(wProcs, 1, 'Spore Fog + Plasma impact must trigger Flash-Ignition');
assert(fogTw.fogClearedT >= 3.9 && dampFoe.hp <= 400.1 && dampFoe.thermiteT >= 2.9 && dampFoe.dampenerCracked === true,
  'Spore Flash-Ignition must clear shooter fog debuff (4s), burn 120 AoE + thermite, and crack string_dampener');

// Verify spore_fog range penalty suppression in updateTower when fogClearedT > 0
let acquiredTarget = null;
const farFoe = { id: 102, type: 'brute', hp: 500, maxHp: 500, d: 100, x: fogTw.x + 150, y: fogTw.y, dead: false, r: 12 }; // range*0.65 < 150 < full range
G.enemies = [farFoe];
fogTw.fogClearedT = 0; fogTw.cd = 0;
nb.updateTower(fogTw, 0.01);
const targetWhileFogged = fogTw.target;
fogTw.fogClearedT = 3.5; fogTw.cd = 0;
nb.updateTower(fogTw, 0.01);
assert(!targetWhileFogged && fogTw.target === farFoe, 'Cleared fog tower must bypass 0.65x spore_fog range suppression');

// 1A-ii: Ion Squall Wet Conduction
G.currentWeather = 'ion_squall';
G.soilTiles = { '5_3': { type: 'frost_slick', x: 300, y: 196, life: 10, maxLife: 10 } };
const wetFoe = { id: 103, type: 'scout', hp: 400, maxHp: 400, shield: 50, armor: 0, shred: 0, x: 315, y: 200, dead: false, r: 10 };
G.enemies = [wetFoe];
const ionProcs = nb.processWeatherCatalysis(300, 196, 'energy', null, {});
assert.strictEqual(ionProcs, 1, 'Ion Squall + energy strike near frost_slick must trigger Wet Conduction');
assert(wetFoe.shield === 0 && wetFoe.hp <= 370, 'Ion Wet Conduction must strip -35 Shield and chain +45 Energy DMG');

// 1B: Tri-Soil Alchemy (Acid Caustic, Thermal Quench, Frost Superconducting Slide)
G.currentWeather = 'clear';
G.soilTiles = { '4_4': { type: 'acid_sinkhole', x: 252, y: 252, life: 10, maxLife: 10 } };
const insFoe = { id: 104, type: 'storm_insulator', isStormInsulator: true, insulatorCracked: false, hp: 560, maxHp: 560, shield: 90, armor: 0, shred: 0, brittle: 0, brittleT: 0, x: 255, y: 255, dead: false, r: 15 };
G.enemies = [insFoe];
const acidProc = nb.reactSoilTile(252, 252, 'plasma', null, {});
assert.strictEqual(acidProc, 1, 'Plasma on acid_sinkhole must trigger Caustic Detonation');
assert(insFoe.brittle >= 0.25 && insFoe.insulatorCracked === true && insFoe.shield === 0,
  'Caustic Detonation must apply 25% Brittle and crack storm_insulator');

const hotTw = { id: 2, type: 'plasma', x: 260, y: 260, heat: 65 };
G.towers = [hotTw];
G.hazards = [];
G.soilTiles = { '5_5': { type: 'thermal_ash', x: 300, y: 300, life: 10, maxLife: 10 } };
const quenchProc = nb.reactSoilTile(300, 300, 'cryo', null, {});
assert(quenchProc === 1 && hotTw.heat <= 45.01 && G.hazards.some(h => h.type === 'steam_boil'),
  'Cryo on thermal_ash must trigger Thermal Quench Cloud (steam_boil + -20 Heat)');

G.soilTiles = { '6_6': { type: 'frost_slick', x: 364, y: 364, life: 10, maxLife: 10 } };
const slideFoe = { id: 105, type: 'brute', hp: 500, maxHp: 500, armor: 0, shred: 0, stunT: 0, x: 365, y: 365, dead: false, r: 14 };
G.enemies = [slideFoe];
nb.reactSoilTile(364, 364, 'tesla', null, {});
assert(slideFoe.stunT >= 0.79, 'Tesla on frost_slick must apply +0.8s Superconducting Slide stun');

console.log('--- 2. Testing Harmonic Lattice Plucking & Phase-Swap Momentum (Axiom 2A & 2B) ---');
G.time = 10.0;
G.gridFreq = 49.0;
G.dreadnought = { charge: 0, maxCharge: 100 };
G.harmonicLattices = [{
  id: 'singularity', name: 'Singularity Crucible', color: '#818cf8',
  p1: { x: 200, y: 150 }, p2: { x: 400, y: 150 }, p3: { x: 300, y: 300 },
  _lastPluckT: -9, pluckT: 0, mutedT: 0
}];
const chordFoe = { id: 201, type: 'brute', hp: 600, maxHp: 600, armor: 0, shred: 0, x: 300, y: 200, dead: false, r: 14 };
G.enemies = [chordFoe];
// Cross edge (p1->p2) vertically
const plucks = nb.pluckHarmonicLattice(300, 100, 300, 220, hotTw);
assert.strictEqual(plucks, 1, 'Projectile segment crossing Harmonic Lattice edge must pluck the chord');
assert(chordFoe.chordMarkedT >= 2.9 && chordFoe.hp < 560 && G.gridFreq >= 49.29 && G.dreadnought.charge >= 5,
  'Lattice Pluck must mark chordMarkedT, deal Energy pulse, +0.30 Hz Grid & +5 Dreadnought charge');

// Phase-Swap Momentum via swapTowers(t1, t2)
const stA = { id: 3, type: 'rail', tier: 1, c: 3, r: 2, x: 196, y: 140, cd: 2.5, angle: 0, leyline: null };
const stB = { id: 4, type: 'gatling', tier: 1, c: 6, r: 2, x: 364, y: 140, cd: 1.8, angle: 0, leyline: null };
const stC = { id: 5, type: 'relay', tier: 1, c: 4, r: 5, x: 252, y: 308, cd: 0, angle: 0, leyline: null };
G.grid = Array.from({ length: 12 }, () => Array(18).fill(null));
G.grid[stA.r][stA.c] = stA; G.grid[stB.r][stB.c] = stB; G.grid[stC.r][stC.c] = stC;
G.towers = [stA, stB, stC];
const stalker = { id: 202, type: 'scent_stalker', isScentStalker: true, stalkerCracked: false, stealth: true, hp: 700, maxHp: 700, armor: 0, shred: 0, d: 120, x: 280, y: 142, dead: false, r: 17 };
G.enemies = [stalker];
G.time = 15.0;
const preSwapGold = G.gold;
nb.swapTowers(stA, stB);
assert(stA.cd === 0 && stB.cd === 0 && stA.swapRushT >= 3.9 && stB.swapRushT >= 3.9,
  'swapTowers must reset cooldowns and grant 4.0s swapRushT');
assert(stalker.d <= 96.1 && stalker.stealth === false && stalker.stalkerCracked === true && G.gold >= preSwapGold + 48,
  'Phase-Swap wake must knock back -24px, reveal stealth & crack scent_stalker (+48G)');
assert(G.aether.latticePlucks >= 2, 'Phase-Swap must auto-strum connected Harmonic Lattices');

console.log('--- 3. Testing Pheromone Flare, Barricade Conduit & Orbital Precision (Axiom 3A & 3B) ---');
G.pheromoneMap = { '5_4': 2.5, '6_4': 1.8, '7_4': 1.6 };
G.dreadnought.charge = 0;
const pFoe1 = { id: 301, type: 'brute', hp: 500, maxHp: 500, armor: 0, shred: 0, x: 5 * 56 + 28, y: 4 * 56 + 28, dead: false, r: 14 };
const pFoe2 = { id: 302, type: 'brute', hp: 500, maxHp: 500, armor: 0, shred: 0, x: 6 * 56 + 28, y: 4 * 56 + 28, dead: false, r: 14 };
G.enemies = [pFoe1, pFoe2];
const flared = nb.triggerPheromoneFlare(pFoe1.x, pFoe1.y, stB, {});
assert(flared >= 2 && pFoe1.hp <= 425 && pFoe2.hp <= 425 && G.dreadnought.charge >= 5,
  `Chain Pheromone Flare must propagate across connected tiles (flared=${flared}) and charge Dreadnought`);

// Barricade Inductive Conduit
const linkRelay = { id: 6, type: 'relay', x: 300, y: 300 };
G.towers = [linkRelay];
const bar = { id: 'b1', x: 340, y: 320, hp: 180, maxHp: 300, _conduitCd: 0 };
G.gridFreq = 49.0;
const pulsed = nb.processBarricadeConduitPulse(bar, 0.05);
assert.strictEqual(pulsed, true, 'Barricade near Relay/Tesla must activate inductive conduit');
assert(G.gridFreq >= 49.14 && bar.hp >= 193.9, 'Barricade Conduit must inject +0.15Hz Grid and heal +14 Shield');

// Orbital Precision 1.35x vs chordMarkedT
const orbFoe = { id: 303, type: 'brute', hp: 1000, maxHp: 1000, armor: 0, shred: 0, chordMarkedT: 2.5, x: 300, y: 300, dead: false, r: 14 };
G.enemies = [orbFoe];
const orbDmg = nb.dealDamage(orbFoe, 100, 'plasma', null, { isOrbital: true, chain: ['orbital'] });
assert(Math.abs(orbDmg - 135) < 0.01 && G.aether.orbitalPrecisionHits >= 1,
  `Orbital strike on chordMarkedT target must apply 1.35x precision dmg (${orbDmg})`);

console.log('--- 4. Testing Pentadeca-Era (15-Era) Masterwork & Aether Conductor AI (Axiom 3C & 4) ---');
G.barricades = [{ id: 'b2', x: 400, y: 300, hp: 50, maxHp: 300 }];
G.logistics = { kinetic: 100, maxKinetic: 1000, plasma: 10, maxPlasma: 150, cryo: 5, maxCryo: 80, policy: 'standard' };
G.dreadnought.craters = [];
const rodFoe = { id: 401, type: 'brute', hp: 1200, maxHp: 1200, armor: 0, shred: 0, x: 420, y: 320, dead: false, r: 14 };
G.enemies = [rodFoe];
const gPre15 = G.gold, cPre15 = SAVE.cores || 0;
nb.evaluateEmergentNovelty([
  'surface_circuit', 'crossfire_pin', 'prism_bounce', 'flux_slipstream',
  'cryo_airburst', 'tri_lattice', 'phase_knot', 'bumper_domino',
  'pinch_aperture', 'septic_heal', 'branch_dipole', 'sky_shear',
  'hazard_fusion', 'seebeck_bridge', 'lattice_pluck'
], 420, 320);
assert.strictEqual(G.aether.pentadecaMasterworkCount, 1, '15-Era chain (25-40) must unlock Pentadeca-Era Zenith Choir');
assert(G.gold >= gPre15 + 1200 && (SAVE.cores || 0) >= cPre15 + 18 && G.aether.choirT >= 3.9,
  '15-Era Masterwork must grant +1200G, +18 Cores & 4.0s Global Choir');
assert(G.logistics.kinetic === 1000 && G.logistics.plasma === 150 && G.barricades[0].hp === 300 && rodFoe.hp <= 480 && G.dreadnought.craters.length >= 1,
  '15-Era Masterwork must refill All Ammo, repair Barricades & drop Free Orbital Kinetic Rod');

// AI Director Motif Analysis
G.aether.motifFreq = { weather: 3, pluck: 3, swap: 1, pheromone: 3 };
const aetList = nb.analyzeAetherConductor(6);
assert(aetList.includes('storm_insulator') && aetList.includes('string_dampener') && aetList.includes('scent_stalker'),
  'Aether Conductor AI must counter all dominant 40.0 motifs cleanly');

// storm_insulator shield damping & string_dampener counterplay via whip_snap
const stIns = { id: 402, type: 'storm_insulator', isStormInsulator: true, insulatorCracked: false, hp: 560, maxHp: 560, armor: 0, shred: 0, x: 200, y: 200, dead: false, r: 15 };
G.enemies = [stIns];
const dampedStormDmg = nb.dealDamage(stIns, 100, 'energy', null, {});
assert(Math.abs(dampedStormDmg - 65) < 0.01, `storm_insulator must damp energy/storm by -35% (${dampedStormDmg})`);

const strDamp = { id: 403, type: 'string_dampener', isStringDampener: true, dampenerCracked: false, hp: 520, maxHp: 520, armor: 0, shred: 0, x: 220, y: 220, dead: false, r: 14 };
G.enemies = [strDamp];
const gPreDamp = G.gold;
nb.dealDamage(strDamp, 100, 'phys', null, { isWhipArc: true });
assert(strDamp.dampenerCracked === true && G.gold >= gPreDamp + 42, 'Whip-Snap must crack string_dampener & award +42G');

console.log('--- 5. Testing Opsi B Landing Sandbox Aether 40.0 Tab & Zero Topbar Bloat ---');
nb.showLandingPage('all');
nb.renderLandingPage('demo_aether');
const lpShellHtml = document.getElementById('lpShell').innerHTML;
assert(lpShellHtml.includes('data-lp-demo="aether"'), 'Landing Hero Sandbox must include Aether 40.0 demo tab');
assert(lpShellHtml.includes('data-lp-watch="aether"'), 'Combo Lab must include Watch button for Aether 40.0');
assert(lpShellHtml.includes('SPORE IGNITION + LATTICE PLUCK 40.0'), 'Switching to demo_aether must update live caption');

const cbtnCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(cbtnCount, 23, `Zero topbar bloat: index.html topbar must retain strictly 23 .cbtn buttons (got ${cbtnCount})`);

console.log('\nALL BASTION TD 40.0 AETHER CONDUCTOR & SANDBOX TESTS PASSED!');
