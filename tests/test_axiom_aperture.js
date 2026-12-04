// ============================================================
// Test Suite: Bastion TD 34.0 - The Cross-Road Aperture & Structural Fracture Engine
// Tests:
// 1. Axiom 1A: Cross-Road Pinch Aperture (towers flanking road form Pinch Node, boost slow/acid & every 4th hit Snap-Echoes; Corridor Jammer counter)
// 2. Axiom 1B: Aero-Shear Drag (fast units >=95 px/s take +25% dmg, drop Thermal Ash, shred & crack Void Capacitor crystal barrier)
// 3. Axiom 2A: Sub-Armor Hollowing (Over-shred accumulates negative armor up to +40% dmg + crit Fragile Shard splash; Void Capacitor counter)
// 4. Axiom 2B: Treasury Capacitor vs Combat Stimulus Requisition (450G -> +45% CD regen; spending >=200G mid-wave -> +25% ATK SPD 6s)
// 5. Axiom 3A & 3B: Skill Aperture Amp (+30% radius), Nona-Era 9-Era Masterwork (+300G +5 Cores +1 Life) & Apex Breaker AI
// 6. Zero Topbar Bloat Check (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 34.0: The Cross-Road Aperture & Structural Fracture Engine...\n');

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

console.log('--- 1. Testing Cross-Road Pinch Aperture & Jammer Counter (Axiom 1A) ---');
assert(nb.AXIOM_APERTURE_CONFIG, 'AXIOM_APERTURE_CONFIG must exist');
assert(G.axiom, 'G.axiom must initialize on newGame()');

// Find two buildable tiles flanking a road tile within 2 tiles horizontally or vertically
let p1 = null, p2 = null, roadMid = null;
outerPair: for (let r = 1; r < ROWS - 1; r++) {
  for (let c = 1; c < COLS - 1; c++) {
    if (!pathTile[r][c]) continue;
    if (!pathTile[r - 1][c] && !pathTile[r + 1][c]) {
      p1 = { c, r: r - 1 }; p2 = { c, r: r + 1 }; roadMid = { c, r }; break outerPair;
    }
    if (!pathTile[r][c - 1] && !pathTile[r][c + 1]) {
      p1 = { c: c - 1, r }; p2 = { c: c + 1, r }; roadMid = { c, r }; break outerPair;
    }
  }
}
assert(p1 && p2, 'Map must contain road tile flanked by buildable tiles');
const twA = nb.placeTower(p1.c, p1.r, 'gatling');
const twB = nb.placeTower(p2.c, p2.r, 'cryo');
assert(G.axiom.pinchNodes.length >= 1, 'Flanking opposing towers across road must create Pinch Aperture Node');

const pNode = G.axiom.pinchNodes[0];
const pinchFoe = { id: 101, type: 'brute', hp: 800, maxHp: 800, armor: 0, shred: 0, slowT: 1.0, acidT: 0, x: pNode.x, y: pNode.y, dead: false, r: 16 };
G.enemies = [pinchFoe];
for (let h = 0; h < 4; h++) {
  nb.dealDamage(pinchFoe, 20, 'phys', twA, {});
}
assert(G.axiom.pinchSnapCount >= 1 && pinchFoe.hp < 720, '4th hit inside Pinch Node must trigger cross-road Snap-Echo from partner tower');
assert(pinchFoe.slowT > 1.3, 'Pinch Aperture must amplify Slow/Acid duration by +0.35s per hit');

const jammer = { id: 102, type: 'corridor_jammer', isCorridorJammer: true, jammerCracked: false, hp: 500, maxHp: 500, shield: 0, maxShield: 0, x: pNode.x, y: pNode.y, dead: false, r: 15 };
G.enemies = [jammer];
nb.dealDamage(jammer, 20, 'phys', twA, {});
assert(pNode.disabledT >= 3.5 && jammer.shield > 0, 'Corridor Jammer must scramble Pinch Node and grant shields');

console.log('--- 2. Testing Aero-Shear Drag & Void Capacitor Crack (Axiom 1B) ---');
pNode.disabledT = 0;
const fastVoid = { id: 201, type: 'void_capacitor', isVoidCapacitor: true, voidCracked: false, hp: 900, maxHp: 900, armor: 0, shred: 0, shield: 150, maxShield: 160, curSpeed: 110, speed: 110, slowT: 0, x: 300, y: 200, dead: false, r: 18 };
G.enemies = [fastVoid];
const shearDmg = nb.dealDamage(fastVoid, 100, 'energy', twB, {});
assert(shearDmg >= 125, 'High-speed unit hit by energy/plasma must suffer +25% Aero-Shear damage');
assert(fastVoid.voidCracked === true && fastVoid.shield === 0 && fastVoid.stunT >= 1.2, 'Aero-Shear must crack Void Capacitor barrier and stun it');
assert(G.axiom.aeroShearCount >= 1, 'aeroShearCount must increment');

console.log('--- 3. Testing Sub-Armor Over-Shred Hollowing & Fragile Shard Splash (Axiom 2A) ---');
const hTarget = { id: 301, type: 'scout', hp: 500, maxHp: 500, armor: 0.15, shred: 0, surplusShred: 0, acidT: 2.0, x: 400, y: 220, dead: false, r: 12 };
const hNeighbor = { id: 302, type: 'scout', hp: 300, maxHp: 300, armor: 0, shred: 0, x: 440, y: 220, dead: false, r: 12 };
G.enemies = [hTarget, hNeighbor];
nb.addArmorShredWithOverflow(hTarget, 0.45); // 0.15 covers armor, 0.30 overflows into surplusShred!
assert(Math.abs(hTarget.surplusShred - 0.30) < 0.01, 'Excess armor shred beyond enemy armor must accumulate in surplusShred');
const hollowDmg = nb.dealDamage(hTarget, 100, 'phys', twA, { crit: true });
assert(hollowDmg >= 129, 'Sub-Armor Hollowing must amplify damage beyond 0% armor');
assert(hNeighbor.hp < 300, 'Crit on hollowed enemy must splash Fragile Shard damage to neighbor');

console.log('--- 4. Testing Treasury Capacitor & Combat Stimulus Requisition (Axiom 2B) ---');
G.skills = { orbital: { cd: 20 } };
G.gold = 450;
G.state = 'active';
nb.updateAxiomSystems(1.0); // Bonus +45% CD tick = 0.45s
assert(G.skills.orbital.cd <= 19.6 && G.axiom.treasurySurgeTicks >= 1, '450G Treasury reserve must accelerate skill cooldowns (+45%)');

G.axiom.midwaveSpend = 0;
G.axiom.stimulusT = 0;
const stimFired = nb.recordMidwaveSpend(220);
assert(stimFired === true && G.axiom.stimulusT >= 5.5 && G.axiom.stimulusSurgeCount === 1, 'Spending >=200G mid-wave must trigger 6s Combat Stimulus surge');

console.log('--- 5. Testing Skill Aperture Amp, Nona-Era Masterwork & Apex Breaker AI (Axiom 3A & 3B) ---');
const ampRes = nb.amplifySkillAtPos(pNode.x, pNode.y, 60, 'orbital');
assert(ampRes.amplified === true && Math.abs(ampRes.mult - 1.30) < 0.01, 'Skill cast at Pinch Node must amplify by 1.30x');

G.lives = 18;
const gBefore = G.gold;
const cBefore = SAVE.cores || 0;
nb.evaluateEmergentNovelty([
  'surface_circuit', 'crossfire_pin', 'prism_bounce', 'flux_slipstream',
  'cryo_airburst', 'tri_lattice', 'phase_knot', 'bumper_domino', 'pinch_aperture'
], 300, 220);
assert.strictEqual(G.axiom.nonaMasterworkCount, 1, 'Combining all 9 eras (25-34) must unlock Nona-Era Singularity Masterwork');
assert(G.gold >= gBefore + 300 && (SAVE.cores || 0) >= cBefore + 5 && G.lives === 19, 'Nona-Era Masterwork must grant +300G, +5 Cores & +1 Citadel Life');

G.axiom.motifFreq = { aperture: 3, shear: 2, hollow: 3, treasury: 3 };
const brkList = nb.analyzeApexBreakerAI(8);
assert(brkList.includes('corridor_jammer') && brkList.includes('void_capacitor') && brkList.includes('stimulus_raider'),
  'Apex Breaker Syndicate AI must schedule counters for Pinch, Over-Shred & Treasury motifs');

console.log('--- 6. Checking Zero Topbar Bloat ---');
const cbtnCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(cbtnCount, 23, `Zero topbar bloat: index.html topbar must keep strictly 23 .cbtn buttons (got ${cbtnCount})`);

console.log('\nALL BASTION TD 34.0 CROSS-ROAD APERTURE & STRUCTURAL FRACTURE TESTS PASSED!');
