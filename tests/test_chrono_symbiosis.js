// ============================================================
// Test Suite: Bastion TD 29.0 - The Chrono-Flux & Phase Symbiosis Engine
// Tests:
// 1. Axiom 1A: Flux Slipstream Corridor (+40% Vel, +1 Pierce, Enemy Drag vs Echo-Leech Surge)
// 2. Axiom 1B: Electro-Magnetic Polarity Tether (+Pole x -Pole Snap Pull & Midpoint Collision)
// 3. Axiom 2A: Fission Relay & Titan Mech Elemental Imprinting (Vulcan / Thermal Blade Bonus)
// 4. Axiom 2B: Emergent Hazard Reverberation (Free Pre-Detonation Echo Pulse)
// 5. Axiom 3A: Domino Cascade Frenzy (x1-x5 Overclock & Omega Bounty) & Quad-Era Singularity Masterwork
// 6. Axiom 3B: Early-Wave Collision Jackpot & The Quantum Syndicate AI (Flux Anchor, Echo-Leech, Paradox Catalyst)
// 7. Landing Page Opsi B 4th Sandbox Demo + Zero Topbar Bloat Check (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 29.0: The Chrono-Flux & Phase Symbiosis Engine...\n');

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
G.gold = 3000;

console.log('--- 1. Testing Flux Slipstream Corridor & Projectile Boost (Axiom 1A) ---');
assert(nb.CHRONO_SYMBIOSIS_CONFIG, 'CHRONO_SYMBIOSIS_CONFIG must exist');
assert(G.symbiosis, 'G.symbiosis must initialize on newGame()');

nb.recordFluxSlipstream(120, 200, 360, 200, '#fb7185');
assert.strictEqual(nb.isInFluxSlipstream(240, 202), true, 'Midpoint along slipstream must register active');

const boostActor = nb.checkSlipstreamBoost({ dmg: 100, chain: ['plasma'], speedMult: 1.0 }, 220, 195, 260, 205);
assert.strictEqual(boostActor.slipstreamBoosted, true, 'Projectile crossing slipstream must gain slipstreamBoosted=true');
assert(boostActor.speedMult >= 1.39 && boostActor.pierceBonus >= 1, 'Slipstream must boost velocity and pierce');
assert(boostActor.chain.includes('flux_slipstream'), 'Slipstream must append flux_slipstream chain tag');

console.log('--- 2. Testing Electro-Magnetic Polarity Tether Snap (Axiom 1B) ---');
const posFoe = { id: 201, type: 'brute', hp: 900, maxHp: 900, armor: 0.2, shred: 0, dead: false, x: 200, y: 240, d: 150, pathId: 0, r: 16 };
const negFoe = { id: 202, type: 'brute', hp: 900, maxHp: 900, armor: 0.2, shred: 0, dead: false, x: 280, y: 240, d: 230, pathId: 0, r: 16 };
G.enemies = [posFoe, negFoe];

nb.dealDamage(posFoe, 30, 'plasma', { id: 1, type: 'plasma', x: 180, y: 180 }, { chain: ['plasma'] });
assert.strictEqual(posFoe.pole, 'pos', 'Plasma hit must assign +Pole');

const snapsBefore = G.symbiosis.polaritySnapCount;
nb.dealDamage(negFoe, 20, 'cryo', { id: 2, type: 'cryo', x: 300, y: 180 }, { chain: ['cryo'] });
assert(G.symbiosis.polaritySnapCount > snapsBefore, 'Opposite -Pole hit within snapRadius must trigger Polarity Tether Snap');
assert(posFoe.d > 150 && negFoe.d < 230, 'Polarity Tether must pull both targets toward midpoint along path');

console.log('--- 3. Testing Fission Relay & Titan Mech Elemental Imprinting (Axiom 2A) ---');
const relayTw = { id: 301, type: 'relay', x: 400, y: 300, empT: 0, cd: 0 };
G.towers = [relayTw];
const touched = nb.imprintRelayElement(430, 310, 'cryo', { id: 302, type: 'cryo' });
assert.strictEqual(touched, relayTw, 'Nearby elemental shot must imprint Fission Relay');
assert.strictEqual(relayTw.imprintedElem, 'cryo', 'Relay tower must store imprinted element');

G.mech.active = true;
G.mech.x = 415;
G.mech.y = 305;
G.mech.battery = 80;
nb.updateSymbiosisSystems(0.016);
if (typeof updateMech === 'function') updateMech(0.016);
assert.strictEqual(G.mech.imprintedElem, 'cryo', 'Titan Mech near imprinted Relay must absorb elemental coating');

console.log('--- 4. Testing Emergent Hazard Reverberation (Axiom 2B) ---');
G.fuelCells = [{ id: 99, type: 'fuel_cell', color: '#f97316', x: 520, y: 240, dead: false, hp: 60 }];
const hEchoBefore = G.symbiosis.hazardEchoCount;
const hRes = nb.triggerHazardReverberation(530, 240, ['rail', 'prism_bounce']);
assert(hRes && hRes.chain.includes('hazard_echo'), 'Emergent hit near map hazard must emit hazard_echo chain tag');
assert.strictEqual(G.symbiosis.hazardEchoCount, hEchoBefore + 1, 'hazardEchoCount must increment');
assert.strictEqual(G.fuelCells[0].dead, false, 'Reverberation pulse fires prior to full hazard destruction');

console.log('--- 5. Testing Domino Cascade (x1-x5) & Quad-Era Singularity Masterwork (Axiom 3A) ---');
const goldPre = G.gold;
for (let i = 0; i < 8; i++) {
  nb.advanceCascadeFrenzy(['rail', 'flux_slipstream'], 400, 250);
}
assert.strictEqual(G.symbiosis.cascadeTier, 5, '8 rapid chains must reach Omega Cascade Tier 5');
assert(G.gold > goldPre, 'Reaching Omega Cascade x5 must grant bonus gold');

const singBefore = G.symbiosis.singularityMasterworkCount;
nb.evaluateEmergentNovelty(['rail', 'cryo_refract', 'crossfire_pin', 'prism_bounce', 'polarity_tether'], 420, 250);
assert.strictEqual(G.symbiosis.singularityMasterworkCount, singBefore + 1, 'Combining 25.0 + 26.0 + 27.0 + 29.0 must unlock Quad-Era Singularity Masterwork');

console.log('--- 6. Testing Wave Collision & The Quantum Syndicate AI (Axiom 3B) ---');
const anchor = { id: 401, type: 'flux_anchor', isFluxAnchor: true, hp: 600, maxHp: 600, armor: 0.2, shred: 0, dead: false, x: 600, y: 200, d: 300, pathId: 0, r: 16 };
const runner = { id: 402, type: 'scout', hp: 200, maxHp: 200, armor: 0, shred: 0, dead: false, x: 630, y: 200, d: 330, pathId: 0, r: 10 };
G.enemies = [anchor, runner];
const repRes = nb.processPolarityTether(anchor, 'plasma', null, {});
assert(repRes && repRes.inverted === true && runner.d > 330, 'Flux Polarity Inverter must push adjacent foes forward when poled');

relayTw.imprintedElem = 'plasma';
relayTw.imprintT = 4.0;
const leech = { id: 403, type: 'echo_leech', isEchoLeech: true, hp: 360, maxHp: 360, shield: 0, maxShield: 0, dead: false, x: 405, y: 302, r: 14 };
G.enemies = [leech];
nb.updateSymbiosisSystems(0.05);
assert.strictEqual(leech.immuneElem, 'plasma', 'Echo-Leech near imprinted Relay must siphon elemental barrier');

G.skills = { emp: { cd: 12 } };
const coresBefore = SAVE.cores || 0;
const cat = { id: 404, type: 'paradox_catalyst', isParadoxCatalyst: true, hp: 10, maxHp: 1400, armor: 0, shred: 0, dead: false, x: 700, y: 200, r: 22, _lastChain: ['rail', 'polarity_tether'] };
G.enemies = [cat];
nb.dealDamage(cat, 50, 'energy', null, { chain: ['rail', 'polarity_tether'] });
assert.strictEqual(G.skills.emp.cd, 0, 'Killing Paradox Catalyst with emergent chain must reset Commander skill cooldowns');
assert((SAVE.cores || 0) >= coresBefore + 2, 'Killing Paradox Catalyst must drop +2 Nanite Cores');

G.symbiosis.motifFreq = { slipstream: 3, polarity: 3, relay: 2 };
const synSpawn = nb.analyzeQuantumSyndicate(5);
assert(synSpawn.includes('flux_anchor') && synSpawn.includes('echo_leech'), 'Quantum Syndicate must counter heavy Polarity/Slipstream playstyles');

console.log('--- 7. Checking Landing Page Opsi B Demo & Zero UI Bloat ---');
nb.renderLandingPage('demo_symbiosis');
assert(document.getElementById('lpShell').innerHTML.includes('POLARITY TETHER + CASCADE x5 OMEGA'), 'Landing Page must render 4th Live Sandbox demo for 29.0');
const buttonCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(buttonCount, 23, `index.html topbar must retain exact 23 .cbtn buttons without bloat (got ${buttonCount})`);

console.log('\nALL BASTION TD 29.0 CHRONO-FLUX & PHASE SYMBIOSIS TESTS PASSED!');
