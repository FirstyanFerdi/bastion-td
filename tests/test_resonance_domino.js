// ============================================================
// Test Suite: Bastion TD 31.0 - The Resonance Field & Kinetic Domino Engine
// Tests:
// 1. Axiom 1A: Tri-Tower Resonance Lattice (3 distinct classes <= 3 tiles, Temporal Kill Snap)
// 2. Axiom 1B: Barricade Wall Resonance Pulse (-35px push, +15 capacitor charge)
// 3. Axiom 2A: Shield Overload Supernova (EMP static shrapnel, tower CD cut, Martyr Aegis barrier)
// 4. Axiom 2B: Death-Body Overkill Ragdoll Bowling (Launch corpse backward, stun & trail damage)
// 5. Axiom 3A: Dynamic Chrono HVT Bounty (+35G, +1 Core, Cascade advance) & Hexa-Era Masterwork
// 6. Axiom 3B: Thermal Burnout Solar Flare Gamble (Heat >=95 near Rift/Slipstream -> 2.5x Volley) & Parasite Brood AI
// 7. Zero Topbar Bloat Check (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 31.0: The Resonance Field & Kinetic Domino Engine...\n');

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
G.gold = 3500;

console.log('--- 1. Testing Tri-Tower Resonance Lattice & Kill Temporal Snap (Axiom 1A) ---');
assert(nb.RESONANCE_DOMINO_CONFIG, 'RESONANCE_DOMINO_CONFIG must exist');
assert(G.resonanceDomino, 'G.resonanceDomino must initialize in newGame()');

G.towers = [
  { id: 1, type: 'gatling', x: 200, y: 180, cd: 0 },
  { id: 2, type: 'plasma', x: 300, y: 180, cd: 0 },
  { id: 3, type: 'cryo', x: 250, y: 270, cd: 0 }
];
const lats = nb.rebuildTriLattices();
assert.strictEqual(lats.length, 1, '3 distinct towers within <=3 tiles must form 1 Tri-Lattice Field');
assert(nb.isPointInTriLattice(250, 210), 'Centroid point inside triangle must resolve inside Tri-Lattice');

const snapAlly = { id: 10, type: 'brute', hp: 500, maxHp: 500, slowT: 0, slowAmt: 0, dead: false, x: 250, y: 215, r: 15 };
G.enemies = [snapAlly];
const snapped = nb.triggerLatticeKillSnap(245, 210, G.towers[0], ['gatling']);
assert.strictEqual(snapped, 1, 'Kill inside Tri-Lattice must snap slow onto neighbor inside triangle');
assert(snapAlly.slowT >= 0.45, 'Temporal Snap must slow enemy inside lattice');

console.log('--- 2. Testing Barricade Wall Resonance Pulse (Axiom 1B) ---');
const bar = { id: 20, x: 400, y: 240, hp: 300, maxHp: 350, capCharge: 0, maxCap: 120 };
const barFoe = { id: 21, type: 'brute', hp: 500, maxHp: 500, d: 220, x: 415, y: 240, dead: false, r: 16 };
G.barricades = [bar];
G.enemies = [barFoe];
const wpRes = nb.triggerWallResonancePulse(410, 240, ['plasma']);
assert.strictEqual(wpRes, bar, 'Explosion near barricade must trigger Wall Resonance Pulse');
assert.strictEqual(bar.capCharge, 15, 'Wall Resonance must charge Barricade capacitor +15');
assert.strictEqual(barFoe.d, 185, 'Wall Resonance must push attached hostiles back -35px');

console.log('--- 3. Testing Shield Overload Supernova & Martyr Counter (Axiom 2A) ---');
G.towers = [{ id: 30, type: 'rail', x: 520, y: 260, cd: 2.0 }];
const sTarget = { id: 31, type: 'carrier', hp: 600, maxHp: 600, shield: 40, maxShield: 200, armor: 0, shred: 0, dead: false, x: 500, y: 220, r: 18 };
const sNeighbor = { id: 32, type: 'brute', hp: 400, maxHp: 400, shield: 100, maxShield: 100, armor: 0, shred: 0, dead: false, x: 530, y: 220, r: 16 };
G.enemies = [sTarget, sNeighbor];
nb.dealDamage(sTarget, 60, 'energy', G.towers[0], { chain: ['tesla'] });
assert.strictEqual(sTarget.shield, 0, 'Breaking shield must zero out target shield');
assert(G.resonanceDomino.supernovaCount >= 1, 'Breaking shield must increment supernovaCount');
assert(sNeighbor.shield < 100, 'Shield Overload Supernova must blast nearby enemy shields');
assert(G.towers[0].cd < 2.0, 'Shield Supernova must cut nearby tower cooldown');

const martyr = { id: 33, type: 'shield_martyr', isShieldMartyr: true, hp: 400, maxHp: 400, dead: false, x: 545, y: 220, aegisBarrierT: 0, r: 14 };
const sTarget2 = { id: 34, type: 'carrier', hp: 600, maxHp: 600, shield: 30, maxShield: 200, armor: 0, shred: 0, dead: false, x: 505, y: 220, r: 18 };
G.enemies = [martyr, sTarget2];
nb.dealDamage(sTarget2, 50, 'energy', G.towers[0], { chain: ['tesla'] });
assert(martyr.aegisBarrierT > 0, 'Shield Martyr Drone within 100px must absorb Supernova into Aegis Barrier');

console.log('--- 4. Testing Death-Body Overkill Ragdoll Missile (Axiom 2B) ---');
const ragVictim = { id: 41, type: 'scout', hp: 100, maxHp: 100, armor: 0, shred: 0, dead: false, x: 640, y: 200, d: 300, seg: 0, pathId: 0, r: 10 };
const trailingFoe = { id: 42, type: 'brute', hp: 500, maxHp: 500, armor: 0, shred: 0, dead: false, x: 610, y: 200, d: 270, seg: 0, pathId: 0, r: 16, stunT: 0 };
G.enemies = [ragVictim, trailingFoe];
G.corpses = [];
nb.dealDamage(ragVictim, 220, 'phys', G.towers[0], { chain: ['rail'] });
assert(G.resonanceDomino.ragdollCount >= 1, 'Heavy overkill kill must launch Death-Body Ragdoll Missile');
assert(trailingFoe.stunT > 0 && trailingFoe.hp < 500, 'Launched Ragdoll body must collide and stun trailing foes');
assert(G.corpses.length >= 1 && G.corpses[0].x < 640, 'Launched corpse must land displaced along backward path');

console.log('--- 5. Testing Chrono HVT Bounty & Hexa-Era Masterwork (Axiom 3A) ---');
const hvtFoe = { id: 51, type: 'brute', hp: 20, maxHp: 500, armor: 0, shred: 0, dead: false, x: 300, y: 200, r: 16, hvtTimer: 5.0 };
G.enemies = [hvtFoe];
const goldPre = G.gold;
const coresPre = SAVE.cores || 0;
nb.dealDamage(hvtFoe, 50, 'energy', null, { chain: ['rail', 'plasma'] });
assert(G.resonanceDomino.hvtClaimedCount >= 1, 'Killing marked HVT with combo must claim HVT bounty');
assert(G.gold >= goldPre + 35 && (SAVE.cores || 0) >= coresPre + 1, 'Claiming HVT must award +35G and +1 Nanite Core');

const hexaBefore = G.resonanceDomino.hexaMasterworkCount;
nb.evaluateEmergentNovelty(['rail', 'cryo_refract', 'crossfire_pin', 'prism_bounce', 'polarity_tether', 'cryo_airburst', 'shield_supernova'], 400, 220);
assert.strictEqual(G.resonanceDomino.hexaMasterworkCount, hexaBefore + 1, 'Combining all 6 eras (25+26+27+29+30+31) must unlock Hexa-Era Masterwork');

console.log('--- 6. Testing Solar Flare Burnout Gamble & Resonance Parasite Brood AI (Axiom 3B) ---');
G.alchemical.phaseRifts = [{ x: 320, y: 200, r: 40, life: 5.0 }];
const hotRail = { id: 60, type: 'rail', x: 310, y: 210, heat: 98 };
const solarVictim = { id: 61, type: 'brute', hp: 700, maxHp: 700, armor: 0, shred: 0, dead: false, x: 420, y: 210, r: 16 };
G.enemies = [solarVictim];
const flareOk = nb.checkSolarFlareBurnout(hotRail, solarVictim, 100);
assert.strictEqual(flareOk, true, 'Overheated tower near Phase Rift must trigger Solar Flare Burnout Volley');
assert.strictEqual(hotRail.heat, 40, 'Solar Flare Gamble must cool critical heat down to 40');
assert(solarVictim.hp <= 450, 'Solar Flare Volley must deal 2.5x plasma damage');

G.resonanceDomino.motifFreq = { lattice: 3, supernova: 3, ragdoll: 3 };
const broodSpawn = nb.analyzeResonanceBrood(8);
assert(broodSpawn.includes('resonance_leech') && broodSpawn.includes('shield_martyr') && broodSpawn.includes('gravity_juggernaut'), 'Resonance Parasite Brood must deploy all 3 counter-units at high motif usage');

console.log('--- 7. Checking Zero Topbar Bloat ---');
const buttonCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(buttonCount, 23, `index.html topbar must retain exact 23 .cbtn buttons without bloat (got ${buttonCount})`);

console.log('\nALL BASTION TD 31.0 RESONANCE FIELD & KINETIC DOMINO TESTS PASSED!');
