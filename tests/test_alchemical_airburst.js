// ============================================================
// Test Suite: Bastion TD 30.0 - The Alchemical Airburst & Phase Contagion Engine
// Tests:
// 1. Axiom 1A: Mid-Air Cryo-Shrapnel Airburst (Cryo Pulse splits flying Plasma orb into 3 fragments)
// 2. Axiom 1B: Kinetic Counter-Battery (Blast & Mech Blade reflect enemy mortars 2.0x + Herald Shield Shatter)
// 3. Axiom 2A: Cryo-Thermal Heat Siphon & Superheated Steam Armor Shred
// 4. Axiom 2B: Phase Beacon Homing Lock (Crit on >=2 debuffs marks target & curves adjacent Gatling shots)
// 5. Axiom 3A: 4-Status Critical Contagion Meltdown (Implosion + spread + skill CD cut) & Penta-Era Masterwork
// 6. Axiom 3B: Tactician Phase Rift Tile (3-Era trigger -> Projectile Duplicate) & Entropy Weaver AI
// 7. Landing Page 5th Demo + Zero Topbar Bloat Check (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 30.0: The Alchemical Airburst & Phase Contagion Engine...\n');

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

console.log('--- 1. Testing Mid-Air Cryo-Shrapnel Airburst (Axiom 1A) ---');
assert(nb.ALCHEMICAL_AIRBURST_CONFIG, 'ALCHEMICAL_AIRBURST_CONFIG must exist');
assert(G.alchemical, 'G.alchemical must initialize on newGame()');

G.proj = [{ x: 240, y: 200, tx: 420, ty: 200, dmg: 100, splash: 60, shred: 0.15, src: null, trail: 0, chain: ['plasma'] }];
const abCount = nb.triggerAirburstSplits(220, 200, 90, 'cryo', null);
assert.strictEqual(abCount, 1, 'Cryo wave must intercept 1 flying plasma orb');
assert.strictEqual(G.proj.length, 3, 'Intercepted Plasma orb must split into 3 Cryo-Shrapnel fragments');
assert(G.proj.every(f => f.isAirburstFrag && f.cryoInfused && f.chain.includes('cryo_airburst')), 'Airburst fragments must carry cryoInfused & cryo_airburst tag');

console.log('--- 2. Testing Kinetic Counter-Battery Mortar Mirror & Herald Jackpot (Axiom 1B) ---');
const shieldFoe = { id: 10, type: 'carrier', hp: 500, maxHp: 500, shield: 180, maxShield: 180, armor: 0.2, shred: 0, dead: false, x: 480, y: 240, r: 18 };
G.enemies = [shieldFoe];
G.incomingMortars = [{ id: 88, sx: 480, sy: 180, tx: 220, ty: 220, originX: 480, originY: 180, x: 300, y: 210, progress: 0.4, speed: 0.65, radius: 50, damage: 200, reflected: false, isHeraldMortar: true }];
const refCount = nb.reflectMortarsFromShockwave(310, 210, 60, null);
assert.strictEqual(refCount, 1, 'Shockwave must reflect hostile incoming mortar');
assert.strictEqual(G.incomingMortars[0].reflected, true, 'Mortar reflected flag must be set');
assert.strictEqual(G.incomingMortars[0].damage, 400, 'Reflected mortar must deal 2.0x damage');
const coresPre = SAVE.cores || 0;
detonateMortar(G.incomingMortars[0]);
assert.strictEqual(shieldFoe.shield, 0, 'Reflected Herald mortar must shatter all enemy shields');
assert((SAVE.cores || 0) >= coresPre + 2, 'Herald Counter-Battery must drop +2 Nanite Cores');

console.log('--- 3. Testing Cryo-Thermal Heat Siphon & Superheated Steam Shred (Axiom 2A) ---');
const hotGatling = { id: 501, type: 'gatling', x: 240, y: 200, heat: 72, cd: 0.2 };
const cryoTw = { id: 502, type: 'cryo', x: 295, y: 200, heat: 0, cd: 1.0 };
G.towers = [hotGatling, cryoTw];
const siphoned = nb.processCryoHeatSiphon(cryoTw);
assert.strictEqual(siphoned, hotGatling, 'Adjacent Cryo must siphon overheated neighbor tower');
assert.strictEqual(hotGatling.heat, 36, 'Heat Siphon must cut hot tower heat by 50%');
assert(G.alchemical.steamPockets.length >= 1, 'Heat Siphon must emit Superheated Steam Pocket');
const pocket = G.alchemical.steamPockets[0];
const steamVictim = { id: 503, type: 'brute', hp: 500, maxHp: 500, armor: 0.60, shred: 0, dead: false, x: pocket.x, y: pocket.y, r: 16 };
G.enemies = [steamVictim];
nb.dealDamage(steamVictim, 20, 'phys', hotGatling);
assert(steamVictim.shred > 0, 'Physical fire hitting target in Steam Pocket must shred armor');

console.log('--- 4. Testing Phase Beacon Homing Lock (Axiom 2B) ---');
const beaconVictim = { id: 601, type: 'brute', hp: 700, maxHp: 700, armor: 0.2, shred: 0.1, slowT: 2.0, dead: false, x: 380, y: 260, r: 16, beaconT: 0 };
G.enemies = [beaconVictim];
nb.dealDamage(beaconVictim, 40, 'phys', { id: 504, type: 'rail', x: 100, y: 260 }, { crit: true, chain: ['rail'] });
assert(beaconVictim.beaconT > 0, 'Crit on >=2 debuffed target must ignite Phase Beacon Lock');

console.log('--- 5. Testing 4-Status Critical Contagion Meltdown & Penta-Era Masterwork (Axiom 3A) ---');
G.skills = { emp: { cd: 8 } };
const src4 = { id: 701, type: 'brute', hp: 800, maxHp: 800, armor: 0.2, shred: 0.1, slowT: 2.0, thermiteT: 3.0, brittleT: 2.0, dead: false, x: 500, y: 260, r: 16, lastMeltdownT: -9 };
const nearAlly = { id: 702, type: 'brute', hp: 800, maxHp: 800, armor: 0.2, shred: 0, slowT: 0, brittleT: 0, dead: false, x: 535, y: 260, r: 16, lastMeltdownT: -9 };
G.enemies = [src4, nearAlly];
const mldBefore = G.alchemical.contagionCount;
nb.dealDamage(src4, 25, 'plasma', { id: 505, type: 'plasma', x: 400, y: 200 }, { chain: ['plasma'] });
assert(G.alchemical.contagionCount > mldBefore, '4 simultaneous statuses must trigger Status Critical Meltdown');
assert(nearAlly.slowT > 0 && nearAlly.brittleT > 0, 'Meltdown Contagion must spread statuses to nearby hostiles');
assert(G.skills.emp.cd < 8, 'Meltdown implosion must cut Commander skill cooldowns');

const pentaBefore = G.alchemical.pentaMasterworkCount;
nb.evaluateEmergentNovelty(['rail', 'cryo_refract', 'crossfire_pin', 'prism_bounce', 'polarity_tether', 'cryo_airburst'], 500, 260);
assert.strictEqual(G.alchemical.pentaMasterworkCount, pentaBefore + 1, '5-Era combo (25+26+27+29+30) must unlock Penta-Era Masterwork');

console.log('--- 6. Testing Tactician Phase Rift Tile & Entropy Weaver AI (Axiom 3B) ---');
G.alchemical.phaseRifts = [];
G.alchemical.recentEraTags = [];
const rift = nb.maybeSpawnPhaseRift(['25', '27', '30'], 610, 260);
assert(rift && G.alchemical.phaseRifts.length === 1, '3-Era diversity must spawn Tactician Phase Rift Tile');
const riftFoe = { id: 801, type: 'brute', hp: 500, maxHp: 500, armor: 0, shred: 0, dead: false, x: 640, y: 260, r: 16 };
G.enemies = [riftFoe];
const dupFired = nb.checkPhaseRiftDuplicate(580, 260, 640, 260, 100, 'phys', null, ['rail']);
assert.strictEqual(dupFired, true, 'Shot crossing Phase Rift must trigger free Phantom Duplicate hit');
assert(riftFoe.hp < 500, 'Phase Rift duplicate hit must damage target in zone');

const absorber = { id: 802, type: 'null_absorber', isNullAbsorber: true, hp: 300, maxHp: 560, armor: 0.35, dead: false, x: 700, y: 260, r: 16, absCd: 0 };
const debuffedAlly = { id: 803, type: 'scout', hp: 100, maxHp: 100, slowT: 2.0, brittleT: 2.0, dead: false, x: 730, y: 260, r: 10 };
G.enemies = [absorber, debuffedAlly];
nb.updateAlchemicalSystems(0.05);
assert(absorber.hp > 300 && debuffedAlly.slowT === 0, 'Null Catalyst Sponge must drain neighbor debuffs to heal itself');

G.alchemical.motifFreq = { contagion: 3, beacon: 3, siphon: 3 };
const weavers = nb.analyzeEntropyWeavers(8);
assert(weavers.includes('null_absorber') && weavers.includes('blink_hijacker') && weavers.includes('swarm_herald'), 'Entropy Weavers must counter Contagion/Beacon/Siphon builds');

console.log('--- 7. Checking Landing Page 30.0 Sandbox Demo & Zero Topbar Bloat ---');
nb.renderLandingPage('demo_alchemical');
assert(document.getElementById('lpShell').innerHTML.includes('CRYO AIRBURST + 4-STATUS MELTDOWN'), 'Landing Page must render 30.0 Live Combat Sandbox demo');
const buttonCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(buttonCount, 23, `index.html topbar must retain exact 23 .cbtn buttons without bloat (got ${buttonCount})`);

console.log('\nALL BASTION TD 30.0 ALCHEMICAL AIRBURST & PHASE CONTAGION TESTS PASSED!');
