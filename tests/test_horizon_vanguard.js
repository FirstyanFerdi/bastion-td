// ============================================================
// Test Suite: Bastion TD 32.0 - The Vector Intersection & Kinetic Shear Engine
// Tests:
// 1. Axiom 1A: Cross-Ray Phase Knot (Intersecting 2 rays <=0.5s spawns pull Knot, Knot-Siphon counter)
// 2. Axiom 1B: Centrifugal Corner Skid (isTurningCorner + slow/reaction stuns 0.9s & shreds 25% armor)
// 3. Axiom 2A: Targeting Pincer Inversion (First x Last exposes, reveals stealth/burrow & cracks Null Sovereign)
// 4. Axiom 2B: Perimeter Sweet-Spot Rim (80%-110% range boosts dmg 1.3x + crits)
// 5. Axiom 3A: Leyline Conduit Ripple (Every 8th Leyline tower shot buffs neighbors) & Zero-Leak Precision Blessing
// 6. Axiom 3B: Horizon Breaker Vanguard AI (Gyro Stabilizer, Knot Siphon, Null Sovereign) & Hepta-Era 7-Era Masterwork
// 7. Zero Topbar Bloat Check (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 32.0: The Vector Intersection & Kinetic Shear Engine...\n');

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
G.gold = 4000;

console.log('--- 1. Testing Cross-Ray Phase Knot Intersection & Siphon Counter (Axiom 1A) ---');
assert(nb.HORIZON_VANGUARD_CONFIG, 'HORIZON_VANGUARD_CONFIG must exist');
assert(G.horizon, 'G.horizon must initialize on newGame()');

const pulledFoe = { id: 101, type: 'scout', hp: 100, maxHp: 100, x: 265, y: 205, dead: false, r: 10 };
G.enemies = [pulledFoe];
nb.registerRayAndCheckKnot(120, 150, 320, 250, { id: 1, type: 'rail' });
const knot = nb.registerRayAndCheckKnot(120, 250, 320, 150, { id: 2, type: 'rail' });
assert(knot && Math.abs(knot.x - 220) < 2 && Math.abs(knot.y - 200) < 2, 'Two intersecting rays must form Phase Knot at exact crossing X');
assert.strictEqual(G.horizon.phaseKnotCount, 1, 'phaseKnotCount must increment');
assert(pulledFoe.x < 265, 'Phase Knot must pull nearby units toward crossing point');

const siphoner = { id: 102, type: 'knot_siphon', isKnotSiphon: true, hp: 500, maxHp: 500, shield: 0, maxShield: 0, x: 230, y: 205, dead: false, r: 16 };
const srcLaser = { id: 3, type: 'rail', empT: 0 };
G.enemies = [siphoner];
const siphRes = nb.registerRayAndCheckKnot(120, 250, 320, 150, srcLaser);
assert(siphRes && siphRes.siphoned === true && siphoner.shield > 0 && srcLaser.empT > 0, 'Knot Siphon must devour ray intersection & EMP backlash source tower');

console.log('--- 2. Testing Centrifugal Corner Skid (Axiom 1B) ---');
const turnFoe = { id: 201, type: 'brute', hp: 500, maxHp: 500, armor: 0.50, shred: 0, slowT: 2.0, stunT: 0, isTurningCorner: true, skidCd: 0, off: 0, x: 300, y: 180, dead: false, r: 16 };
G.enemies = [turnFoe];
nb.dealDamage(turnFoe, 25, 'cryo', { id: 4, type: 'cryo' }, { chain: ['cryo'] });
assert(turnFoe.stunT >= 0.85, 'Turning enemy hit with Cold must Corner Skid & suffer Wall Impact Stun');
assert(turnFoe.shred >= 0.25, 'Corner Skid must shred 25% armor');
assert.strictEqual(G.horizon.cornerSkidCount, 1, 'cornerSkidCount must increment');

console.log('--- 3. Testing Targeting Pincer Inversion & Null Sovereign Crack (Axiom 2A) ---');
const stealthFoe = { id: 301, type: 'stealth', hp: 500, maxHp: 500, armor: 0, shred: 0, stealth: true, revealT: 0, bleedT: 0, x: 400, y: 220, dead: false, r: 12 };
const sovFoe = { id: 302, type: 'null_sovereign', isNullSovereign: true, hp: 1000, maxHp: 1000, armor: 0.58, shred: 0, sovereignCracked: false, x: 450, y: 220, dead: false, r: 21 };
G.enemies = [stealthFoe, sovFoe];
const tFirst = { id: 11, type: 'gatling', prio: 'first', x: 360, y: 160 };
const tLast = { id: 12, type: 'rail', prio: 'last', x: 380, y: 280 };
nb.dealDamage(stealthFoe, 30, 'phys', tFirst, {});
const pincerDmg = nb.dealDamage(stealthFoe, 50, 'phys', tLast, {});
assert(pincerDmg >= 63, 'First x Last Pincer must apply 1.28x expose damage');
assert(stealthFoe.revealT >= 3.0 && stealthFoe.bleedT > 0, 'Targeting Pincer must reveal stealth & apply bleed');

const coresPre = SAVE.cores || 0;
nb.dealDamage(sovFoe, 20, 'phys', tFirst, {});
nb.dealDamage(sovFoe, 30, 'phys', tLast, {});
assert.strictEqual(sovFoe.sovereignCracked, true, 'Targeting Pincer must crack Null Sovereign Aegis');
assert((SAVE.cores || 0) >= coresPre + 2, 'Cracking Null Sovereign must award +2 Nanite Cores');

console.log('--- 4. Testing Perimeter Sweet-Spot Rim (Axiom 2B) ---');
const rimTower = { id: 15, type: 'plasma', tier: 0, x: 100, y: 200 };
const rimTarget = { id: 401, type: 'brute', hp: 600, maxHp: 600, armor: 0, shred: 0, x: 238, y: 200, dead: false, r: 16 }; // 138px (~91% of 2.7*56=151.2px)
G.enemies = [rimTarget];
const rimOpts = { chain: ['plasma'] };
const rimDmg = nb.checkPerimeterSweetSpot(rimTarget, rimTower, 100, rimOpts);
assert.strictEqual(rimDmg, 130, 'Hit at 80%-110% range edge must amplify damage by 1.30x');
assert.strictEqual(rimOpts.crit, true, 'Sweet-Spot Rim must force crit upgrade');
assert(rimOpts.chain.includes('sweet_spot_rim'), 'Sweet-Spot must append sweet_spot_rim chain tag');

console.log('--- 5. Testing Leyline Conduit Ripple & Zero-Leak Precision Blessing (Axiom 3A) ---');
G.enemies = [];
const leyTw = { id: 20, type: 'gatling', x: 200, y: 200, leyline: { id: 'accelerator', color: '#fbbf24' }, leylineShots: 7 };
const adjTw = { id: 21, type: 'plasma', x: 280, y: 200, leylineRippleBuff: null, leylineRippleT: 0 };
G.towers = [leyTw, adjTw];
const ripOk = nb.pulseLeylineRipple(leyTw);
assert.strictEqual(ripOk, true, '8th shot from Leyline tower must emit Leyline Ripple');
assert.strictEqual(adjTw.leylineRippleBuff, 'accelerator', 'Leyline Ripple must temporarily grant Leyline property to neighbor');
assert(adjTw.leylineRippleT > 0, 'Neighbor tower must receive temporary Leyline Ripple duration');

G.skills = { emp: { cd: 10 } };
const goldPre = G.gold;
G.horizon.triggeredThisWave = true;
const blessOk = nb.triggerPrecisionWaveBlessing();
assert.strictEqual(blessOk, true, 'Zero-leak wave with 32.0 combo trigger must grant Precision Blessing');
assert(G.gold === goldPre + 25 && G.skills.emp.cd < 7, 'Precision Blessing must award +25G and cut skill CD -35%');

console.log('--- 6. Testing Hepta-Era 7-Era Masterwork & Horizon Breaker Vanguard AI (Axiom 3B) ---');
const hepBefore = G.horizon.heptaMasterworkCount;
nb.evaluateEmergentNovelty(['rail', 'cryo_refract', 'crossfire_pin', 'prism_bounce', 'polarity_tether', 'cryo_airburst', 'shield_supernova', 'phase_knot'], 300, 220);
assert.strictEqual(G.horizon.heptaMasterworkCount, hepBefore + 1, 'Combining all 7 eras (25-32) must unlock Hepta-Era Masterwork');

G.horizon.motifFreq = { knot: 3, skid: 3, pincer: 3 };
const vList = nb.analyzeHorizonVanguard(8);
assert(vList.includes('gyro_stabilizer') && vList.includes('knot_siphon') && vList.includes('null_sovereign'), 'Horizon Breaker Vanguard must counter Knot/Skid/Pincer playstyles');

console.log('--- 7. Checking Zero Topbar Bloat ---');
const buttonCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(buttonCount, 23, `index.html topbar must retain exact 23 .cbtn buttons without bloat (got ${buttonCount})`);

console.log('\nALL BASTION TD 32.0 VECTOR INTERSECTION & KINETIC SHEAR TESTS PASSED!');
