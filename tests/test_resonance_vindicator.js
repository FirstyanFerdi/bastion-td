// ============================================================
// Test Suite: Bastion TD 37.0 - Resonance Vindicator Engine
// Tests:
// 1. Axiom 1A: Mid-Air Sky-Shear Interception (1.45x splash, 1.35x dmg, -75 shield, thermal_ash) & beam_interceptor (+90 shield deflection, +34G flank crack)
// 2. Axiom 1B: Universal Rear-Arc Flank (50% armor bypass, 1.25x dmg, exposedFlank, surplusShred) & rear_turtle (-30% flank dmg, +36G crack)
// 3. Axiom 2A: Grid Frequency Resonance (>=49.5Hz energy boost+crit, <49.2Hz +28% kinetic rate, cryo/relay stabilize, freq_drainer -0.5Hz/s & +1.5Hz/+42G reset)
// 4. Axiom 2B: Seismic Crag Rubble Echo (explosion <=82px of standing/collapsed crag -> 45 phys dmg + 0.7s stun within 78px)
// 5. Axiom 3A & 3B: Surgical Precision Kill (overkill <=12% MaxHP -> +12G, -10 Heat), Duodeca-Era 12-Era Masterwork (+600G, +10 Cores, 50Hz, Barricades), Vindicator AI
// 6. Zero Topbar Bloat Check (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 37.0: The Ballistic Interception, Rear-Arc Flank & Harmonic Frequency Engine...\n');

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
G.gridFreq = 49.3;

console.log('--- 1. Testing Mid-Air Sky-Shear Interception & beam_interceptor (Axiom 1A) ---');
assert(nb.RESONANCE_VINDICATOR_CONFIG, 'RESONANCE_VINDICATOR_CONFIG must exist');
assert(G.vindicator, 'G.vindicator must initialize on newGame()');

const plasmaTw = { id: 1, type: 'plasma', x: 180, y: 200 };
const railTw = { id: 2, type: 'rail', x: 240, y: 120 };
const targetShear = { id: 101, type: 'brute', hp: 1000, maxHp: 1000, shield: 200, maxShield: 200, armor: 0, shred: 0, x: 300, y: 200, dead: false, r: 16 };
const farRingTarget = { id: 102, type: 'scout', hp: 500, maxHp: 500, shield: 0, armor: 0, shred: 0, x: 375, y: 200, dead: false, r: 10 };
G.enemies = [targetShear, farRingTarget];
G.proj = [{
  x: 300, y: 200, tx: 300, ty: 200, dmg: 100, splash: 60, shred: 0, src: plasmaTw,
  chain: ['plasma'], speedMult: 1.0
}];
const shearHits = nb.interceptPlasmaOrbWithRay(240, 200, 360, 200, railTw);
assert.strictEqual(shearHits, 1, 'Ray intersecting within 28px must intercept 1 plasma orb');
assert.strictEqual(G.proj.length, 0, 'Intercepted orb must be removed from G.proj');
assert.strictEqual(G.vindicator.skyShearCount, 1, 'skyShearCount must increment');
// 200 shield - 75 strip = 125 shield, then 135 plasma dmg strips the rest & deals ~10 HP dmg
assert(targetShear.shield === 0 && targetShear.hp < 1000, 'Sky-Shear must strip 75 shield & deal 1.35x Plasma damage');
// Original splash 60 wouldn't reach x=375 (dist 75 vs 60+10=70); 1.45x splash = 87 easily hits x=375!
assert(farRingTarget.hp < 500, 'Sky-Shear 1.45x splash radius (87px) must hit targets out to 75px');

// Test beam_interceptor deflection (+90 shield) & rear-flank crack (+34G)
const interceptor = {
  id: 103, type: 'beam_interceptor', isBeamInterceptor: true, interceptorCracked: false,
  hp: 600, maxHp: 600, shield: 0, maxShield: 90, armor: 0, shred: 0, x: 320, y: 220, ang: 0, dead: false, r: 15
};
const ally = { id: 104, type: 'scout', hp: 300, maxHp: 300, shield: 0, maxShield: 90, x: 340, y: 220, dead: false, r: 10 };
G.enemies = [interceptor, ally];
G.proj = [{ type: 'singularity_orb', x: 300, y: 200, tx: 300, ty: 200, dmg: 200, splash: 80, src: plasmaTw, chain: ['plasma'] }];
const defHits = nb.interceptPlasmaOrbWithRay(250, 200, 360, 200, railTw);
assert.strictEqual(defHits, 1, 'Orb near active beam_interceptor still intercepts in mid-air');
assert(ally.shield >= 90 && interceptor.hp === 600, 'beam_interceptor must deflect Sky-Shear detonation into +90 Shield on nearby ally');
const gPreInt = G.gold;
nb.dealDamage(interceptor, 80, 'phys', railTw, { fromAngle: 0.1 });
assert(interceptor.interceptorCracked === true && G.gold >= gPreInt + 34, 'Rear-Arc Flank must crack beam_interceptor & award +34G');

console.log('--- 2. Testing Universal Rear-Arc Flank & rear_turtle (Axiom 1B) ---');
const frontFoe = { id: 201, type: 'brute', hp: 1000, maxHp: 1000, armor: 0.60, shred: 0, ang: 0, x: 300, y: 200, dead: false, r: 16 };
const rearFoe = { id: 202, type: 'brute', hp: 1000, maxHp: 1000, armor: 0.60, shred: 0, ang: 0, x: 300, y: 200, dead: false, r: 16 };
G.enemies = [frontFoe, rearFoe];
const frontDmg = nb.dealDamage(frontFoe, 100, 'phys', railTw, { fromAngle: Math.PI });
const rearDmg = nb.dealDamage(rearFoe, 100, 'phys', railTw, { fromAngle: 0.2 });
assert(Math.abs(frontDmg - 40) < 0.01, `Front shot against 60% armor should deal 40 dmg (got ${frontDmg})`);
// Rear: bypasses 50% armor (effArmor=0.30 -> 0.70) * 1.25 flank = 87.5
assert(Math.abs(rearDmg - 87.5) < 0.01 && rearFoe.exposedFlank > 0, `Rear shot should deal 87.5 dmg (got ${rearDmg}) & set exposedFlank`);

const unarmoredFoe = { id: 203, type: 'scout', hp: 500, maxHp: 500, armor: 0, shred: 0, surplusShred: 0, ang: 0, x: 320, y: 200, dead: false, r: 10 };
nb.dealDamage(unarmoredFoe, 50, 'phys', railTw, { fromAngle: 0 });
assert(unarmoredFoe.surplusShred >= 0.099, 'Rear-Arc Flank on zero-armor target must overflow +10% into surplusShred (34.0)');

const turtle = {
  id: 204, type: 'rear_turtle', isRearTurtle: true, turtleCracked: false,
  hp: 900, maxHp: 900, armor: 0, shred: 0, ang: 0, x: 340, y: 200, dead: false, r: 18
};
G.enemies = [turtle];
const turtOpts = { fromAngle: 0, crit: true };
const turtDmg = nb.dealDamage(turtle, 100, 'phys', railTw, turtOpts);
assert(turtDmg <= 70.01 && turtOpts.crit === false && !turtle.exposedFlank, 'Plated rear_turtle must damp Rear-Arc Flank by -30% & block crit');
const gPreTurt = G.gold;
nb.dealDamage(turtle, 50, 'plasma', plasmaTw, { isSkyShear: true, chain: ['plasma', 'sky_shear'] });
assert(turtle.turtleCracked === true && G.gold >= gPreTurt + 36, 'Sky-Shear hit must crack rear_turtle carapace & award +36G');

console.log('--- 3. Testing Grid Frequency Resonance, Sag Counter-Inertia & freq_drainer (Axiom 2A) ---');
G.gridFreq = 49.8; // >= 49.5 Harmonic Lock
const energyTw = { id: 3, type: 'tesla', tier: 1, x: 160, y: 180 };
const lockFoe = { id: 301, type: 'scout', hp: 1000, maxHp: 1000, armor: 0, shred: 0, x: 200, y: 180, dead: false, r: 10 };
G.enemies = [lockFoe];
const lockDmg = nb.dealDamage(lockFoe, 100, 'energy', energyTw, { forceFreqCrit: true });
assert(Math.abs(lockDmg - 168) < 0.01, `Harmonic Lock (>=49.5Hz) + Crit must deal 100 * 1.12 * 1.5 = 168 dmg (got ${lockDmg})`);
assert(G.vindicator.freqLockHits >= 1, 'freqLockHits must increment');

// Check Sag Counter-Inertia (<49.2Hz -> +28% kinetic rate)
G.gridFreq = 49.0;
const sagFoe = { id: 309, type: 'brute', hp: 5000, maxHp: 5000, armor: 0, shred: 0, d: 10, x: 160, y: 100, dead: false, r: 12 };
G.enemies = [sagFoe];
const gat = { id: 4, type: 'gatling', tier: 1, branch: null, x: 100, y: 100, c: 2, r: 2, angle: 0, cd: 0, heat: 0, ammo: 100, maxAmmo: 100 };
G.towers = [gat];
nb.updateTower(gat, 0.01);
const cdLowFreq = gat.cd;
G.gridFreq = 49.6;
gat.cd = 0;
nb.updateTower(gat, 0.01);
const cdHighFreq = gat.cd;
assert(cdLowFreq > 0 && cdHighFreq > cdLowFreq && Math.abs((cdHighFreq / cdLowFreq) - 1.28) < 0.01,
  `Sag Counter-Inertia (<49.2Hz) must grant +28% kinetic attack speed (ratio ${(cdHighFreq / cdLowFreq).toFixed(3)})`);

// Stabilize with Cryo & Active Relay
G.gridFreq = 48.0;
nb.stabilizeGridFrequency(undefined, { id: 5, type: 'cryo', x: 100, y: 100 });
assert(Math.abs(G.gridFreq - 48.6) < 0.001, 'Cryo stabilization must restore +0.6 Hz toward 50.0 Hz');

const relayActive = { id: 6, type: 'relay', x: 200, y: 200, shutdownT: 0 };
G.towers = [relayActive];
nb.updateVindicatorSystems(2.0);
assert(Math.abs(G.gridFreq - 49.1) < 0.001, 'Active Relay must passively restore +0.25 Hz/s (+0.5 Hz in 2s)');

// freq_drainer drains -0.5 Hz/s and resets +1.5 Hz + +42G on Cryo+Relay
const drainer = { id: 302, type: 'freq_drainer', isFreqDrainer: true, drainerCracked: false, hp: 500, maxHp: 500, d: 20, seg: 0, off: 0, pathId: 0, curSpeed: 50, armor: 0, shred: 0, x: 220, y: 200, ang: 0, dead: false, r: 14 };
G.enemies = [drainer];
G.gridFreq = 49.8;
nb.updateEnemy(drainer, 1.0);
assert(G.gridFreq <= 49.35, `freq_drainer must drain -0.5 Hz/s (got ${G.gridFreq})`);
const gPreDrain = G.gold;
nb.dealDamage(drainer, 20, 'cryo', { id: 7, type: 'cryo', x: 180, y: 200 }, {});
assert(drainer.drainerCracked === true && G.gridFreq >= 50.0 && G.gold >= gPreDrain + 42,
  'Cryo hit with active Relay must crack freq_drainer, restore +1.5 Hz & award +42G');

console.log('--- 4. Testing Seismic Crag Rubble Echo (Axiom 2B) ---');
G.destructibleCrags = [{ x: 400, y: 250, r: 22, hp: 0, maxHp: 200, collapsed: true, _echoCd: 0 }];
const prevEchoCnt = G.vindicator.rubbleEchoCount || 0;
const echoFoe = { id: 401, type: 'scout', hp: 300, maxHp: 300, stunT: 0, armor: 0, shred: 0, x: 440, y: 255, dead: false, r: 10 };
G.enemies = [echoFoe];
const echoHits = nb.triggerRubbleEcho(350, 250, plasmaTw, ['plasma']);
assert.strictEqual(echoHits, 1, 'Explosion within 82px of crag must hit enemy within 78px');
assert(echoFoe.hp <= 255.1, `Rubble Echo must deal 45 phys dmg (hp=${echoFoe.hp})`);
assert(echoFoe.stunT >= 0.7, `Rubble Echo must stun 0.7s (stunT=${echoFoe.stunT})`);
assert.strictEqual(G.vindicator.rubbleEchoCount, prevEchoCnt + 1, 'Rubble Echo must increment rubbleEchoCount');

console.log('--- 5. Testing Surgical Kill, Duodeca-Era 12-Era Masterwork & Vindicator AI (Axiom 3A & 3B) ---');
const hotSnipe = { id: 8, type: 'rail', x: 100, y: 100, heat: 50, kills: 0 };
const surgFoe = { id: 501, type: 'brute', hp: -15, maxHp: 200, reward: 20, dead: false, armor: 0, shred: 0, x: 300, y: 300, r: 14 };
const sloppyFoe = { id: 502, type: 'brute', hp: -80, maxHp: 200, reward: 20, dead: false, armor: 0, shred: 0, x: 320, y: 300, r: 14 };
G.enemies = [surgFoe, sloppyFoe];
const gPreSurg = G.gold;
nb.killEnemy(sloppyFoe, hotSnipe);
assert.strictEqual(G.vindicator.surgicalKills, 0, 'Overkill >12% MaxHP (-80 / 200 = 40%) must NOT grant Surgical Kill');
nb.killEnemy(surgFoe, hotSnipe);
assert.strictEqual(G.vindicator.surgicalKills, 1, 'Overkill <=12% MaxHP (-15 / 200 = 7.5%) must award Surgical Kill');
assert(hotSnipe.heat <= 40 && G.gold >= gPreSurg + 20 + 20 + 12, 'Surgical Kill must cool attacker by -10 Heat & award +12G');

// 12-Era Masterwork
const bar = { id: 'b1', x: 500, y: 300, hp: 100, maxHp: 200, capCharge: 10, maxCap: 120, shield: 10, maxShield: 150 };
G.barricades = [bar];
G.gridFreq = 46.5;
const gPre12 = G.gold;
const cPre12 = SAVE.cores || 0;
nb.evaluateEmergentNovelty([
  'surface_circuit', 'crossfire_pin', 'prism_bounce', 'flux_slipstream',
  'cryo_airburst', 'tri_lattice', 'phase_knot', 'bumper_domino',
  'pinch_aperture', 'septic_heal', 'branch_dipole', 'sky_shear'
], 300, 220);
assert.strictEqual(G.vindicator.duodecaMasterworkCount, 1, '12-Era chain (25-37) must unlock Duodeca-Era Omega Convergence');
assert(G.gold >= gPre12 + 600 && (SAVE.cores || 0) >= cPre12 + 10 && G.gridFreq === 50.0,
  '12-Era Masterwork must grant +600G, +10 Cores & stabilize Grid Freq to 50.0Hz');
assert(bar.shield === 150 && bar.capCharge === 120, '12-Era Masterwork must fully recharge barricade shields & capacitors');

G.vindicator.motifFreq = { intercept: 3, flank: 2, freq: 3, surgical: 1 };
const vList = nb.analyzeResonanceVindicator(8);
assert(vList.includes('beam_interceptor') && vList.includes('rear_turtle') && vList.includes('freq_drainer'),
  'Resonance Vindicator AI must spawn counters matching dominant 37.0 motifs');

console.log('--- 6. Checking Zero Topbar Bloat ---');
const cbtnCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(cbtnCount, 23, `Zero topbar bloat: index.html topbar must retain strictly 23 .cbtn buttons (got ${cbtnCount})`);

console.log('\nALL BASTION TD 37.0 RESONANCE VINDICATOR ENGINE TESTS PASSED!');
