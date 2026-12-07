// ============================================================
// Test Suite: Bastion TD 35.0 - The Parasitic Inversion & Tier-Ladder Resonance Engine
// Tests:
// 1. Axiom 1A: Septic Heal Inversion (Heal on Acid/Thermite deals 180% dmg & infects healer; Plague Purifier cleanse & crack)
// 2. Axiom 1B: Shield Feedback Short-Circuit (Carrier shield on Brittle/Knot/Circuit triggers EMP stun & cracks Ladder Jammer)
// 3. Axiom 2A: Spotter-Apex Tier Ladder (T0 Spotter marks -> T2 Apex +22% dmg + forced crit +35%; Ladder Jammer counter)
// 4. Axiom 2B: Citadel Aegis Vengeance & Perimeter Clutches (-45px push, 1.2s stun, +35% Rampage; Bastion Leech absorb)
// 5. Axiom 3A & 3B: Multi-Front Dispersion (+15G/-1.5s CD), Deca-Era 10-Era Masterwork (+400G +6 Cores +2 Lives) & Inquisitorate AI
// 6. Zero Topbar Bloat Check (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 35.0: The Parasitic Inversion & Tier-Ladder Resonance Engine...\n');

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

console.log('--- 1. Testing Septic Heal Inversion & Plague Purifier Counter (Axiom 1A) ---');
assert(nb.ECLIPSE_INVERSION_CONFIG, 'ECLIPSE_INVERSION_CONFIG must exist');
assert(G.eclipse, 'G.eclipse must initialize on newGame()');

const healer = { id: 101, type: 'healer', hp: 300, maxHp: 300, acidT: 0, x: 200, y: 200, dead: false, r: 14 };
const acidFoe = { id: 102, type: 'brute', hp: 400, maxHp: 500, acidT: 2.5, thermiteT: 0, surplusShred: 0, armor: 0, shred: 0, x: 230, y: 200, dead: false, r: 16 };
G.enemies = [healer, acidFoe];
const inverted = nb.invertEnemyHealPulse(healer, acidFoe, 40);
assert.strictEqual(inverted, true, 'Healing an Acid-afflicted target must trigger Septic Inversion');
assert(acidFoe.hp <= 400 - 70 && healer.acidT >= 1.8, 'Septic Reversal must deal 180% heal as damage & infect healer with acid');
assert.strictEqual(G.eclipse.septicCount, 1, 'septicCount must increment');

const purifier = { id: 103, type: 'plague_purifier', isPlaguePurifier: true, purifierCracked: false, hp: 400, maxHp: 400, x: 220, y: 200, dead: false, r: 15 };
const cleanable = { id: 104, type: 'scout', hp: 200, maxHp: 200, acidT: 2.0, thermiteT: 1.5, surplusShred: 0.2, x: 235, y: 200, dead: false, r: 10 };
G.enemies = [healer, purifier, cleanable];
const cleansedCount = nb.purifyEnemiesAround(healer);
assert(cleansedCount >= 1 && cleanable.acidT === 0 && cleanable.thermiteT === 0, 'Plague Purifier must cleanse nearby Acid/Thermite before heals');

console.log('--- 2. Testing Shield Feedback Short-Circuit & Ladder Jammer Crack (Axiom 1B) ---');
const carrier = { id: 201, type: 'carrier', hp: 600, maxHp: 600, stunT: 0, x: 300, y: 200, dead: false, r: 18 };
const lJammer = { id: 202, type: 'ladder_jammer', isLadderJammer: true, ladderJammerCracked: false, hp: 500, maxHp: 500, shield: 100, maxShield: 100, brittleT: 2.0, stunT: 0, armor: 0, shred: 0, x: 330, y: 200, dead: false, r: 15 };
G.enemies = [carrier, lJammer];
const gBeforeJam = G.gold;
const shorted = nb.hijackCarrierShieldPulse(carrier, lJammer, 100);
assert.strictEqual(shorted, true, 'Carrier shielding a Brittle unit must trigger Shield Short-Circuit');
assert(lJammer.stunT >= 0.75 && lJammer.ladderJammerCracked === true && lJammer.shield === 0 && G.gold >= gBeforeJam + 30,
  'Shield Short-Circuit must stun, crack Ladder Jammer & award +30G');
assert.strictEqual(G.eclipse.shortCircuitCount, 1, 'shortCircuitCount must increment');

console.log('--- 3. Testing Spotter-Apex Tier Ladder (T0 -> T2) & Purifier Crack (Axiom 2A) ---');
const tSpot = { id: 10, type: 'gatling', tier: 0, x: 200, y: 200 };
const tApex = { id: 11, type: 'rail', tier: 2, x: 290, y: 200 };
G.towers = [tSpot, tApex];
const links = nb.rebuildTierLadders();
assert.strictEqual(links.length, 1, 'Adjacent T0 & T2 towers must form Telemetry Tier Ladder Link');

const ladderPur = { id: 301, type: 'plague_purifier', isPlaguePurifier: true, purifierCracked: false, hp: 600, maxHp: 600, shield: 80, maxShield: 80, armor: 0, shred: 0, apexSpotT: 0, x: 250, y: 240, dead: false, r: 15 };
G.enemies = [ladderPur];
nb.dealDamage(ladderPur, 20, 'phys', tSpot, {});
assert(ladderPur.apexSpotT >= 2.5, 'Tier 0 Spotter hit must apply Apex Lock');
const apexOpts = {};
const apexDmg = nb.dealDamage(ladderPur, 100, 'energy', tApex, apexOpts);
assert(apexDmg >= 160 && apexOpts.crit === true && ladderPur.purifierCracked === true && ladderPur.shield === 0,
  'Tier 2 Apex hit on Spotter-locked target must amplify dmg, force crit & crack Plague Purifier');

console.log('--- 4. Testing Bastion Perimeter Vengeance & Bastion Leech Counter (Axiom 2B) ---');
const pushFoe = { id: 401, type: 'brute', hp: 500, maxHp: 500, stunT: 0, d: 300, x: BASE_PT.x - 40, y: BASE_PT.y, dead: false, r: 16 };
G.enemies = [pushFoe];
G.lives = 17;
const vOk = nb.checkPerimeterVengeanceOnKill(BASE_PT.x - 30, BASE_PT.y);
assert.strictEqual(vOk, true, 'Perimeter kill when lives < 20 must trigger Bastion Vengeance');
assert(pushFoe.stunT >= 1.0 && pushFoe.d < 300 && G.eclipse.rampageT >= 4.5,
  'Bastion Vengeance must stun, push -45px & trigger 5s Aegis Rampage');

const leech = { id: 402, type: 'bastion_leech', isBastionLeech: true, hp: 900, maxHp: 900, shield: 0, maxShield: 0, x: BASE_PT.x - 50, y: BASE_PT.y, dead: false, r: 20 };
G.enemies = [leech];
const vBlocked = nb.triggerBastionVengeance(BASE_PT.x, BASE_PT.y, true);
assert(vBlocked === false && leech.shield >= 200, 'Bastion Leech near perimeter must absorb Vengeance pulse into +200 Shield');

console.log('--- 5. Testing Multi-Front Dispersion, Deca-Era 10-Era Masterwork & Inquisitorate AI (Axiom 3A & 3B) ---');
G.skills = { orbital: { cd: 10 } };
const gDisp = G.gold;
nb.evaluateSpreadKillBonus(100, 100, ['kill']);
nb.evaluateSpreadKillBonus(400, 100, ['kill']);
nb.evaluateSpreadKillBonus(100, 350, ['kill']);
nb.evaluateSpreadKillBonus(450, 350, ['kill']);
const dispTrig = nb.evaluateSpreadKillBonus(150, 150, ['kill']);
assert(dispTrig === true && G.gold >= gDisp + 15 && G.skills.orbital.cd <= 8.6,
  '4 dispersed kills (>=180px) must trigger Multi-Front Convergence (+15G & -1.5s CD)');

G.lives = 17;
const gDeca = G.gold;
const cDeca = SAVE.cores || 0;
nb.evaluateEmergentNovelty([
  'surface_circuit', 'crossfire_pin', 'prism_bounce', 'flux_slipstream',
  'cryo_airburst', 'tri_lattice', 'phase_knot', 'bumper_domino', 'pinch_aperture', 'septic_heal'
], 350, 220);
assert.strictEqual(G.eclipse.decaMasterworkCount, 1, '10-Era chain (25-35) must unlock Deca-Era Grand Convergence Masterwork');
assert(G.gold >= gDeca + 400 && (SAVE.cores || 0) >= cDeca + 6 && G.lives === 20,
  'Deca-Era Masterwork must award +400G, +6 Cores & restore Citadel Lives (+1 Nona +2 Deca)');

G.eclipse.motifFreq = { septic: 3, short: 2, ladder: 3, vengeance: 3 };
const inq = nb.analyzeEclipseInquisitorate(8);
assert(inq.includes('plague_purifier') && inq.includes('ladder_jammer') && inq.includes('bastion_leech'),
  'Eclipse Inquisitorate AI must spawn counter-units matching dominant 35.0 motifs');

console.log('--- 6. Checking Zero Topbar Bloat ---');
const cbtnCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(cbtnCount, 23, `Zero topbar bloat: index.html topbar must retain strictly 23 .cbtn buttons (got ${cbtnCount})`);

console.log('\nALL BASTION TD 35.0 PARASITIC INVERSION & TIER-LADDER TESTS PASSED!');
