// ============================================================
// Test Suite: Bastion TD 36.0 - The Branch Dipole, Relay Quench & Crowd Compression Engine
// Tests:
// 1. Axiom 1A: Complementary Branch Dipole (Branch A x Branch B -> 1.28x + Shred + Hybrid Stun/Splash; Dipole Breaker counter)
// 2. Axiom 1B: Exposed Stealth Ambush (Revealed stealth/burrow -> +40% Crit + +8G Bounty + Dipole Breaker crack)
// 3. Axiom 2A: Relay Shutdown Quench Recovery (Cryo near shutdown Relay -> -1.5s shutdownT, -25 Heat, Vapor Nova)
// 4. Axiom 2B: Crowd Density Harmonic Shock (>=3 enemies <48px -> True AoE + Shield Drain + Quench Leech crack)
// 5. Axiom 3A & 3B: Tower Veteran Ranks (10 kills -> +6% SPD + CD reset), Undeca-Era 11-Era Masterwork & Paradox Arbitrage AI
// 6. Zero Topbar Bloat Check (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 36.0: The Branch Dipole, Relay Quench & Crowd Compression Engine...\n');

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

console.log('--- 1. Testing Complementary Branch Dipole (A x B) & Dipole Breaker (Axiom 1A) ---');
assert(nb.PARADOX_ARBITRAGE_CONFIG, 'PARADOX_ARBITRAGE_CONFIG must exist');
assert(G.arbitrage, 'G.arbitrage must initialize on newGame()');

const twA = { id: 1, type: 'cryo', tier: 2, branch: 'A', x: 200, y: 200 };
const twB = { id: 2, type: 'rail', tier: 2, branch: 'B', x: 260, y: 200 };
const foeDip = { id: 101, type: 'brute', hp: 900, maxHp: 900, armor: 0.30, shred: 0, stunT: 0, x: 240, y: 240, dead: false, r: 16 };
G.enemies = [foeDip];
nb.dealDamage(foeDip, 20, 'cryo', twA, {});
const dipDmg = nb.dealDamage(foeDip, 100, 'phys', twB, {});
assert(dipDmg >= 89, 'Branch A -> Branch B Dipole must amplify dmg (100 * 0.70 armor * 1.28 = 89.6)');
assert(foeDip.stunT >= 0.9 && foeDip.shred >= 0.18, 'Cryo-involved Branch Dipole must apply 1.0s stun & 18% armor shred');
assert.strictEqual(G.arbitrage.dipoleCount, 1, 'dipoleCount must increment');

console.log('--- 2. Testing Exposed Stealth Ambush & Dipole Breaker Crack (Axiom 1B) ---');
const breaker = {
  id: 201, type: 'dipole_breaker', isDipoleBreaker: true, dipoleCracked: false,
  stealth: true, revealT: 3.0, ambushExposedT: 0, ambushConsumed: false,
  shield: 90, maxShield: 90, armor: 0, shred: 0, hp: 600, maxHp: 600,
  x: 300, y: 220, dead: false, r: 15
};
G.enemies = [breaker];
const gPreAmb = G.gold;
const ambOpts = {};
const ambDmg = nb.dealDamage(breaker, 100, 'energy', twB, ambOpts);
assert(ambDmg >= 140 && ambOpts.crit === true && breaker.ambushExposedT >= 2.5,
  'Revealed Stealth target must suffer +40% Ambush Crit');
assert(breaker.dipoleCracked === true && breaker.shield === 0 && G.gold >= gPreAmb + 32,
  'Ambush Crit must crack Dipole Breaker & award +32G');

console.log('--- 3. Testing Relay Shutdown Quench Recovery (Axiom 2A) ---');
const relayTw = { id: 10, type: 'relay', x: 300, y: 300, shutdownT: 6.0 };
const hotTw = { id: 11, type: 'plasma', x: 340, y: 300, heat: 70 };
G.towers = [relayTw, hotTw];
const qFoe = { id: 301, type: 'scout', hp: 300, maxHp: 300, slowT: 0, armor: 0, shred: 0, x: 320, y: 310, dead: false, r: 10 };
G.enemies = [qFoe];
const qCount = nb.quenchOverheatedRelay(320, 290, twA);
assert.strictEqual(qCount, 1, 'Cryo pulse near shutdown Relay must trigger Quench');
assert(relayTw.shutdownT <= 4.55 && hotTw.heat <= 45 && qFoe.slowT >= 1.4,
  'Relay Quench must trim shutdownT by 1.5s, cool adjacent towers by 25 Heat & slow enemies');

console.log('--- 4. Testing Crowd Density Harmonic Shock & Quench Leech Crack (Axiom 2B) ---');
const leeQ = { id: 401, type: 'quench_leech', isQuenchLeech: true, quenchCracked: false, hp: 500, maxHp: 500, shield: 80, maxShield: 80, stunT: 0, x: 400, y: 200, dead: false, r: 15 };
const c2 = { id: 402, type: 'scout', hp: 200, maxHp: 200, shield: 40, maxShield: 40, x: 418, y: 205, dead: false, r: 10 };
const c3 = { id: 403, type: 'scout', hp: 200, maxHp: 200, shield: 40, maxShield: 40, x: 385, y: 210, dead: false, r: 10 };
G.enemies = [leeQ, c2, c3];
const gPreLeech = G.gold;
const crdHits = nb.processCrowdCompression(leeQ, twB, 100, 'phys', {});
assert(crdHits >= 3 && leeQ.shield < 80 && c2.hp < 200, '3+ clustered units (<48px) must suffer Crowd Compression AoE & shield drain');
assert(leeQ.quenchCracked === true && leeQ.stunT >= 1.4 && G.gold >= gPreLeech + 35,
  'Crowd Compression must shatter Quench Leech & award +35G');

console.log('--- 5. Testing Veteran Milestone, Undeca-Era 11-Era Masterwork & Arbitrage AI (Axiom 3A & 3B) ---');
const vetTw = { id: 20, type: 'gatling', x: 200, y: 200, kills: 10, veteranRank: 0, cd: 1.5, heat: 80 };
const vetUp = nb.checkTowerVeteranMilestone(vetTw);
assert(vetUp === true && vetTw.veteranRank === 1 && vetTw.cd === 0, '10 kills must promote tower to Veteran Rank 1 & reset cooldown');

const gUnd = G.gold;
const cUnd = SAVE.cores || 0;
relayTw.shutdownT = 5.0;
G.towers = [relayTw, vetTw];
nb.evaluateEmergentNovelty([
  'surface_circuit', 'crossfire_pin', 'prism_bounce', 'flux_slipstream',
  'cryo_airburst', 'tri_lattice', 'phase_knot', 'bumper_domino',
  'pinch_aperture', 'septic_heal', 'branch_dipole'
], 300, 220);
assert.strictEqual(G.arbitrage.undecaMasterworkCount, 1, '11-Era chain (25-36) must unlock Undeca-Era Masterwork');
assert(G.gold >= gUnd + 500 && (SAVE.cores || 0) >= cUnd + 8 && relayTw.shutdownT === 0 && vetTw.heat === 0,
  'Undeca-Era Masterwork must grant +500G, +8 Cores, reset relay shutdowns & cool towers');

G.arbitrage.motifFreq = { dipole: 3, ambush: 2, quench: 3, crowd: 3 };
const arbList = nb.analyzeParadoxArbitrage(8);
assert(arbList.includes('dipole_breaker') && arbList.includes('quench_leech') && arbList.includes('crowd_splitter'),
  'Paradox Arbitrage Directorate AI must spawn counters matching dominant 36.0 motifs');

console.log('--- 6. Checking Zero Topbar Bloat ---');
const cbtnCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(cbtnCount, 23, `Zero topbar bloat: index.html topbar must retain strictly 23 .cbtn buttons (got ${cbtnCount})`);

console.log('\nALL BASTION TD 36.0 BRANCH DIPOLE, RELAY QUENCH & CROWD COMPRESSION TESTS PASSED!');
