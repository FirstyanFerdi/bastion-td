// ============================================================
// Test Suite: Bastion TD 41.0 - The Continuum Warden & Sandbox (Opsi B)
// Tests:
// 1. Axiom 1A & 1B: Cloud Catalysis (Bio-Gas chain detonation, Ionized Steam +0.25Hz, Magma-Cryo Steam Vent -18 Heat) & Zero-G Suspension (cloud 1.5x radius/life, shell 0.35x speed & open parryWindow, 1.30x ballistics)
// 2. Axiom 2A & 2B: Portal Vector Sling (ptA->ptB 1.45x + stress + abyssal tear) & Reclaimed Conduit Sync (drone_hive 2.0x rate, shield_emitter +8 battery + conduitRushT)
// 3. Axiom 3A: Counter-Battery Parry Echo (deflected shell detonates Bio-Gas, plucks Lattice, schedules 1.0s Temporal Echo Replay cracking gravity_leech)
// 4. Axiom 3B & 4: Hexadeca-Era 16-Era Masterwork (+1600G, +24 Cores, Zero-G + Clouds + Minion Squad + 5s Overdrive) & Continuum Warden AI (gas_scrubber, fold_anchor, gravity_leech)
// 5. Opsi B Landing Sandbox Warden 41.0 Tab + Combo Lab + Zero Topbar Bloat (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 41.0: The Zero-G Fluid Alchemy, Portal Vector Sling & Parry Echo Engine...\n');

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
G.gold = 9000;
G.gridFreq = 49.0;

console.log('--- 1. Testing Cloud Catalysis & Zero-G Suspension (Axiom 1A & 1B) ---');
assert(nb.CONTINUUM_WARDEN_CONFIG, 'CONTINUUM_WARDEN_CONFIG must exist');
assert(G.warden, 'G.warden must initialize on newGame()');

// Bio-Gas chain detonation
const gas1 = { id: 1, x: 200, y: 200, r: 70, life: 8, maxLife: 8 };
const gas2 = { id: 2, x: 310, y: 200, r: 70, life: 8, maxLife: 8 };
G.bioGasClouds = [gas1, gas2];
const gFoe = { id: 101, type: 'fold_anchor', isFoldAnchor: true, anchorCracked: false, hp: 1000, maxHp: 1000, armor: 0, shred: 0, x: 300, y: 200, dead: false, r: 14 };
G.enemies = [gFoe];
G.paradox.charge = 0;
const bioProcs = nb.processCloudCatalysis(205, 200, 'plasma', null, {});
assert.strictEqual(bioProcs, 2, 'Bio-Gas chain detonation must ignite both adjacent Bio-Gas clouds');
assert(G.bioGasClouds.length === 0 && gFoe.anchorCracked === true && G.paradox.charge >= 10,
  'Bio-Gas chain must clear clouds, crack fold_anchor & grant +10 Paradox charge');

// Ionized Steam Cloud
G.steamClouds = [{ id: 3, x: 260, y: 200, r: 65, life: 6, maxLife: 6, _ionCd: 0 }];
const scrubFoe = { id: 102, type: 'gas_scrubber', isGasScrubber: true, scrubberCracked: false, hp: 600, maxHp: 600, shield: 80, armor: 0, shred: 0, x: 265, y: 200, dead: false, r: 15 };
G.enemies = [scrubFoe];
G.gridFreq = 49.0;
const steamProcs = nb.processCloudCatalysis(260, 200, 'tesla', null, {});
assert(steamProcs === 1 && scrubFoe.scrubberCracked === true && G.gridFreq >= 49.24 && scrubFoe.shield <= 50,
  'Ionized Steam must strip shield, add +0.25 Hz Grid & crack gas_scrubber');

// Magma-Cryo Steam Vent
G.geomorphicFissures = [{ x1: 380, y1: 180, x2: 440, y2: 180, life: 10, maxLife: 10, dps: 140, _cryoVentCd: 0 }];
const fTw = { id: 1, type: 'plasma', x: 400, y: 200, heat: 60 };
G.towers = [fTw];
G.steamClouds = [];
nb.processCloudCatalysis(405, 185, 'cryo', null, {});
assert(G.steamClouds.length === 1 && fTw.heat <= 42.01, 'Cryo on magma fissure must spawn steamCloud and cool -18 Heat');

// Zero-G Cloud step + Shell suspension + 1.30x ballistics
G.zeroGravityFields = [{ x: 300, y: 300, r: 75, life: 8, maxLife: 8 }];
const zgCloud = { x: 300, y: 300, r: 60, life: 6, maxLife: 6 };
const effDt = nb.applyZeroGravityCloudStep(zgCloud, 1.5);
assert(Math.abs(effDt - 1.0) < 0.01 && zgCloud.r === 90, 'Zero-G must slow cloud decay (dt/1.5) & expand radius 1.5x');

G.enemies = [];
G.hostileProjectiles = [{ sx: 300, sy: 260, x: 300, y: 300, tx: 300, ty: 360, progress: 0.2, speed: 1.0, damage: 100, deflected: false, parryWindow: false }];
nb.updateSingularityNexusSystems(0.1);
assert(G.hostileProjectiles[0]._zeroGSuspended === true && G.hostileProjectiles[0].parryWindow === true && G.hostileProjectiles[0].progress < 0.25,
  'Hostile shell in Zero-G must slow to 0.35x and open parryWindow');

const zgShooter = { id: 2, type: 'rail', x: 180, y: 300 };
const zgTarget = { id: 103, type: 'brute', hp: 1000, maxHp: 1000, armor: 0.3, shred: 0, x: 420, y: 300, dead: false, r: 14 };
G.enemies = [zgTarget];
const hvDmg = nb.dealDamage(zgTarget, 100, 'phys', zgShooter, {});
assert(Math.abs(hvDmg - 91) < 0.5 && zgTarget.shred >= 0.149 && zgTarget.emergentTags.includes('zero_g_ballistics'),
  `Shot passing through Zero-G field must gain 1.30x ballistics & +0.15 armor shred (dmg=${hvDmg}, shred=${zgTarget.shred})`);

console.log('--- 2. Testing Portal Vector Sling & Reclaimed Conduit Sync (Axiom 2A & 2B) ---');
G.zeroGravityFields = [];
G.spatialFolds = [{ id: 'f1', ptA: { x: 200, y: 200 }, ptB: { x: 450, y: 200 }, stress: 92, maxStress: 100, life: 12, maxLife: 12, active: true }];
const pSlingFoe = { id: 201, type: 'gravity_leech', isGravityLeech: true, leechCracked: false, hp: 1000, maxHp: 1000, armor: 0, shred: 0, x: 460, y: 200, dead: false, r: 18 };
G.enemies = [pSlingFoe];
const pCount = nb.slingShotThroughFolds(100, 200, 260, 200, 100, 'plasma', zgShooter, {});
assert.strictEqual(pCount, 1, 'Shot crossing fold.ptA must trigger Portal Cross-Shot');
assert(pSlingFoe.hp <= 700 && pSlingFoe.leechCracked === true && G.warden.portalSlings >= 1,
  'Portal Cross-Shot + Abyssal Tear at stress=100 must damage ptB cluster & crack gravity_leech');

// Reclaimed Minion Conduit Sync
const cTw1 = { id: 10, type: 'relay', c: 4, r: 4, x: 4 * 56 + 28, y: 4 * 56 + 28, heat: 40, conduitRushT: 0 };
const cTw2 = { id: 11, type: 'plasma', c: 5, r: 4, x: 5 * 56 + 28, y: 4 * 56 + 28, heat: 40, conduitRushT: 0 };
G.grid = Array.from({ length: 12 }, () => Array(18).fill(null));
G.grid[4][4] = cTw1; G.grid[4][5] = cTw2;
G.towers = [cTw1, cTw2];
G.logisticsConduits = [{ c1: 4, r1: 4, c2: 5, r2: 4, type: 'plasma_pipe' }];
const syncedCnt = nb.pulseConduitsAt(cTw1.x + 20, cTw1.y, null);
assert(syncedCnt >= 1 && cTw1.conduitRushT > 3.0 && cTw2.heat <= 25.01,
  'pulseConduitsAt must grant conduitRushT (+25% SPD) and -15 Heat to both endpoint towers');

console.log('--- 3. Testing Counter-Battery Parry Echo & Temporal Replay (Axiom 3A) ---');
G.warden.pendingEchoes = [];
G.bioGasClouds = [{ id: 9, x: 500, y: 200, r: 70, life: 8, maxLife: 8 }];
const leechFoe = { id: 301, type: 'gravity_leech', isGravityLeech: true, leechCracked: false, hp: 1000, maxHp: 1000, shield: 100, armor: 0, shred: 0, x: 500, y: 200, dead: false, r: 18 };
G.enemies = [leechFoe];
nb.processDeflectedImpact({ sx: 300, sy: 200, tx: 500, ty: 200 }, 300);
assert(G.bioGasClouds.length === 0 && G.warden.pendingEchoes.length === 1 && G.warden.parryEchoes >= 1,
  'Deflected Parry impact must detonate Bio-Gas & queue Temporal Echo Replay');
nb.updateWardenSystems(1.1);
assert(G.warden.pendingEchoes.length === 0 && leechFoe.leechCracked === true && leechFoe.shield === 0,
  'Temporal Echo Replay after 1.0s must detonate AoE & crack gravity_leech');

console.log('--- 4. Testing Hexadeca-Era (16-Era) Masterwork & Continuum Warden AI (Axiom 3B & 4) ---');
G.zeroGravityFields = [];
G.bioGasClouds = [];
G.steamClouds = [];
G.reclaimedMinions = [];
G.mech = G.mech || {}; G.mech.battery = 15;
G.gridFreq = 49.0;
const gPre16 = G.gold, cPre16 = SAVE.cores || 0;
nb.evaluateEmergentNovelty([
  'surface_circuit', 'crossfire_pin', 'prism_bounce', 'flux_slipstream',
  'cryo_airburst', 'tri_lattice', 'phase_knot', 'bumper_domino',
  'pinch_aperture', 'septic_heal', 'branch_dipole', 'sky_shear',
  'hazard_fusion', 'seebeck_bridge', 'lattice_pluck', 'portal_sling'
], 420, 320);
assert.strictEqual(G.warden.hexadecaMasterworkCount, 1, '16-Era chain (25-41) must unlock Hexadeca-Era Continuum Apex');
assert(G.gold >= gPre16 + 1600 && (SAVE.cores || 0) >= cPre16 + 24 && G.warden.echoOverdriveT >= 4.9 && G.mech.battery === 100 && G.gridFreq >= 49.79,
  '16-Era Masterwork must grant +1600G, +24 Cores, 5s Overdrive, 100% Mech Battery & +0.8Hz Grid');
assert(G.zeroGravityFields.length >= 1 && G.bioGasClouds.length >= 2 && G.steamClouds.length >= 2 && G.reclaimedMinions.length >= 2,
  '16-Era Masterwork must deploy Zero-G Sanctuary, Bio-Gas/Steam Clouds & Reclaimed Squadron');

G.warden.motifFreq = { cloud: 3, zerog: 3, fold: 3, parry: 1 };
const wdList = nb.analyzeContinuumWarden(7);
assert(wdList.includes('gas_scrubber') && wdList.includes('fold_anchor') && wdList.includes('gravity_leech'),
  'Continuum Warden AI must spawn counters matching dominant 41.0 motifs');

const gasScrub = { id: 401, type: 'gas_scrubber', isGasScrubber: true, scrubberCracked: false, hp: 600, maxHp: 600, armor: 0, shred: 0, x: 200, y: 200, dead: false, r: 15 };
G.enemies = [gasScrub];
const dampedPlasma = nb.dealDamage(gasScrub, 100, 'plasma', null, {});
assert(Math.abs(dampedPlasma - 65) < 0.01, `gas_scrubber must damp non-catalysis plasma by -35% (${dampedPlasma})`);

console.log('--- 5. Testing Opsi B Landing Sandbox Warden 41.0 Tab & Zero Topbar Bloat ---');
nb.showLandingPage('all');
nb.renderLandingPage('demo_warden');
const lpShellHtml = document.getElementById('lpShell').innerHTML;
assert(lpShellHtml.includes('data-lp-demo="warden"'), 'Landing Hero Sandbox must include Warden 41.0 demo tab');
assert(lpShellHtml.includes('data-lp-watch="warden"'), 'Combo Lab must include Watch button for Warden 41.0');
assert(lpShellHtml.includes('ZERO-G PARRY + PORTAL SLING 41.0'), 'Switching to demo_warden must update live caption');

const cbtnCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(cbtnCount, 23, `Zero topbar bloat: index.html topbar must retain strictly 23 .cbtn buttons (got ${cbtnCount})`);

console.log('\nALL BASTION TD 41.0 CONTINUUM WARDEN & SANDBOX TESTS PASSED!');
