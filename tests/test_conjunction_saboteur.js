// ============================================================
// Test Suite: Bastion TD 38.0 - Conjunction Saboteur & Sandbox (Opsi B)
// Tests:
// 1. Axiom 1A: Hazard Conjunction Fusion (radiation+water -> steam_boil, caltrops+spore -> irradiated, mine+radiation -> volatile fusion, singularity pull)
// 2. Axiom 1B: Sympathetic Mine Sniping (rail/blast -> 1.45x radius + armor-ignore shrapnel + ammo_leach crack)
// 3. Axiom 2A & 2B: Track-Lock Tunneling (>=3 hits +12%/stack & pierce vs juke_mirage) & Whip-Snap Switch (>=50 deg -> 1.35x + 0.45x arc back vs slag_sweeper)
// 4. Axiom 3A: 5th-Shot Logistics Cadence (barrage knockback, ration refund/heal/+6G/crit vs ammo_leach, standard caltrops drop, citadel cd cool)
// 5. Axiom 3B: Trideca-Era 13-Era Singularity (+750G, +12 Cores, +60 Ammo, +2 Lives, leyline mines/caltrops) & Conjunction Saboteur AI
// 6. Opsi B Landing Page Conjunction Sandbox Tab & Zero Topbar Bloat (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 38.0: The Hazard Conjunction, Target Whip-Snap & Logistics Cadence Engine...\n');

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

console.log('--- 1. Testing Hazard Conjunction Fusion (Axiom 1A) ---');
assert(nb.CONJUNCTION_SABOTEUR_CONFIG, 'CONJUNCTION_SABOTEUR_CONFIG must exist');
assert(G.conjunction, 'G.conjunction must initialize on newGame()');

const mFoe = { id: 101, type: 'brute', hp: 1000, maxHp: 1000, armor: 0, shred: 0, thermiteT: 0, x: 420, y: 200, dead: false, r: 16 };
G.enemies = [mFoe];
G.hazards = [
  { type: 'radiation', x: 200, y: 200, r: 40, life: 5, max: 5, dps: 30 },
  { type: 'water_pool', x: 225, y: 200, r: 40, life: 6, max: 6, dps: 15 },
  { type: 'caltrops', x: 320, y: 200, r: 35, life: 5, max: 5, dps: 20 },
  { type: 'spore_cloud', x: 340, y: 200, r: 45, life: 5, max: 5, dps: 20 },
  { type: 'mine', x: 400, y: 200, r: 22, life: 10, max: 10 },
  { type: 'radiation', x: 410, y: 200, r: 40, life: 5, max: 5, dps: 30 },
  { type: 'singularity', x: 600, y: 200, r: 50, life: 6, max: 6 },
  { type: 'frostfire', x: 645, y: 200, r: 40, life: 5, max: 5, dps: 40 }
];
const rxCount = nb.resolveHazardConjunction(1.0);
assert(rxCount >= 4, `Expected >=4 hazard conjunction reactions, got ${rxCount}`);
assert(G.hazards.some(h => h.type === 'steam_boil'), 'Radiation + water_pool must fuse into steam_boil');
const irrCal = G.hazards.find(h => h.type === 'caltrops');
assert(irrCal && irrCal._irradiated === true && irrCal.shredMult >= 2.2, 'Caltrops + spore_cloud must irradiate caltrops');
assert(mFoe.thermiteT >= 2.9 && mFoe.hp < 1000, 'Mine + radiation must trigger Volatile Mine Fusion igniting thermite');
const pulledFrost = G.hazards.find(h => h.type === 'frostfire');
assert(pulledFrost && pulledFrost.x < 645 && pulledFrost._singAmp === true && pulledFrost.dps > 40, 'Singularity must pull overlapping frostfire & boost DPS +35%');
assert(G.conjunction.hazardFusionCount >= 4, 'hazardFusionCount must track reactions');

console.log('--- 2. Testing Sympathetic Mine Sniping & Ammo Leach Crack (Axiom 1B) ---');
G.hazards = [{ type: 'mine', x: 300, y: 200, r: 22, life: 10, max: 10 }];
const armoredSnipeTarget = { id: 201, type: 'brute', hp: 500, maxHp: 500, armor: 0.60, shred: 0, x: 370, y: 200, dead: false, r: 16 };
const leachByMine = { id: 202, type: 'ammo_leach', isAmmoLeach: true, leachCracked: false, shield: 120, hp: 900, maxHp: 900, armor: 0, shred: 0, x: 340, y: 200, dead: false, r: 18 };
G.enemies = [armoredSnipeTarget, leachByMine];
const railTw = { id: 1, type: 'rail', tier: 1, x: 180, y: 200 };
const gPreMine = G.gold;
const snipes = nb.triggerSympatheticDetonation(180, 200, 420, 200, 32, railTw);
assert.strictEqual(snipes, 1, 'Ray within 32px must snipe mine in G.hazards');
assert.strictEqual(G.hazards.length, 0, 'Sniped mine must be consumed');
assert.strictEqual(armoredSnipeTarget.hp, 350, `Sympathetic mine at 70px (1.45x blast) must deal full 150 true-armor-ignore dmg (hp=${armoredSnipeTarget.hp})`);
assert(leachByMine.leachCracked === true && G.gold >= gPreMine + 44, 'Sympathetic mine blast must crack ammo_leach & award +44G');

console.log('--- 3. Testing Track-Lock Tunneling & Whip-Snap Switch + Saboteurs (Axiom 2A & 2B) ---');
const lockTw = { id: 2, type: 'gatling', tier: 1, x: 100, y: 100, angle: 0 };
const lockBrute = { id: 301, type: 'brute', hp: 2000, maxHp: 2000, armor: 0.50, shred: 0, shield: 0, x: 200, y: 100, dead: false, r: 16 };
G.enemies = [lockBrute];
const l1 = nb.dealDamage(lockBrute, 100, 'phys', lockTw, {});
const l2 = nb.dealDamage(lockBrute, 100, 'phys', lockTw, {});
const l3 = nb.dealDamage(lockBrute, 100, 'phys', lockTw, {});
const l4 = nb.dealDamage(lockBrute, 100, 'phys', lockTw, {});
assert(Math.abs(l1 - 50) < 0.01 && Math.abs(l2 - 50) < 0.01, 'Hits 1-2 stay base damage before Track-Lock triggers on hit 3');
assert(Math.abs(l3 - 64.4) < 0.05 && Math.abs(l4 - 80.6) < 0.05, `Track-Lock hits 3-4 must ramp dmg & pierce armor (l3=${l3}, l4=${l4})`);

// juke_mirage clears Track-Lock on 3rd hit and blinks forward
const mirage = { id: 302, type: 'juke_mirage', isJukeMirage: true, mirageCracked: false, jukeLockHits: 0, lastLockTowerId: null, hp: 600, maxHp: 600, armor: 0, shred: 0, d: 50, x: 220, y: 100, dead: false, r: 14 };
G.enemies = [mirage];
nb.dealDamage(mirage, 40, 'phys', lockTw, {});
nb.dealDamage(mirage, 40, 'phys', lockTw, {});
nb.dealDamage(mirage, 40, 'phys', lockTw, {});
assert(mirage.d >= 78 && lockTw._trackCount === 0, '3 consecutive hits from same tower must trigger juke_mirage +28 sidestep & clear Track-Lock');

// Whip-Snap switch (>= 50 deg) -> 1.35x burst + 0.45x arc back + slag_sweeper rupture
const snapTw = { id: 3, type: 'rail', tier: 1, x: 200, y: 200, shotsFired: 0 };
const targetA = { id: 401, type: 'scout', hp: 500, maxHp: 500, armor: 0, shred: 0, x: 300, y: 200, dead: false, r: 12 };
const sweeper = {
  id: 402, type: 'slag_sweeper', isSlagSweeper: true, sweeperCracked: false, sweeperAbsorbed: 1,
  _sweeperArmored: true, armor: 0.70, shred: 0, hp: 1000, maxHp: 1000, x: 200, y: 310, dead: false, r: 16
};
G.enemies = [targetA, sweeper];
nb.consumeTowerAmmo(snapTw, targetA);
nb.dealDamage(targetA, 100, 'phys', snapTw, {});
nb.consumeTowerAmmo(snapTw, sweeper); // 90 deg swing >= 50 deg
const gPreWhip = G.gold;
const whipDmg = nb.dealDamage(sweeper, 100, 'phys', snapTw, { fromAngle: -Math.PI / 2 });
// whipDmg >= 100*(1-0.70)*1.35 = 40.5, plus sweeper rupture deals 160 to sweeper & targetA (within 95px? targetA is 148px away, wait whipArc hits targetA!)
assert(whipDmg >= 40.4 && sweeper.whipSnappedT > 0, 'Whip-Snap >=50 deg must amplify primary hit by 1.35x & mark whipSnappedT');
assert(targetA.hp < 500, `Whip-Snap must arc 45% dmg back to prior target (targetA hp=${targetA.hp})`);
assert(sweeper.sweeperCracked === true && G.gold >= gPreWhip + 38, 'Whip-Snap must rupture absorbed slag_sweeper & award +38G');

console.log('--- 4. Testing 5th-Shot Logistics Cadence, Ammo Leach & Citadel Cool (Axiom 3A) ---');
G.logistics = { kinetic: 100, maxKinetic: 1000, plasma: 50, maxPlasma: 150, cryo: 40, maxCryo: 80, policy: 'barrage' };
const cadTw = { id: 4, type: 'gatling', tier: 1, x: 150, y: 200, shotsFired: 4 };
const barFoe = { id: 501, type: 'brute', hp: 600, maxHp: 600, armor: 0, shred: 0, d: 100, x: 240, y: 200, dead: false, r: 16 };
G.enemies = [barFoe];
nb.consumeTowerAmmo(cadTw, barFoe); // 5th shot under barrage policy
const barDmg = nb.dealDamage(barFoe, 100, 'phys', cadTw, {});
assert(Math.abs(barDmg - 145) < 0.01 && barFoe.d === 84, `Barrage 5th-shot must deal 1.45x (${barDmg}) & knockback -16px (d=${barFoe.d})`);

G.logistics.policy = 'ration';
const bar = { id: 'bar1', x: 160, y: 200, hp: 100, maxHp: 200, capCharge: 0, maxCap: 120, shield: 0, maxShield: 150 };
G.barricades = [bar];
const leachFoe = { id: 502, type: 'ammo_leach', isAmmoLeach: true, leachCracked: false, shield: 120, hp: 900, maxHp: 900, armor: 0, shred: 0, x: 240, y: 200, dead: false, r: 18 };
G.enemies = [leachFoe];
cadTw.shotsFired = 4;
const gPreRat = G.gold;
G.logistics.kinetic = 50;
nb.consumeTowerAmmo(cadTw, leachFoe); // burns 0.5 ration, refunds +1 => 50.5
assert(G.logistics.kinetic === 50.5 && bar.hp === 118 && G.gold >= gPreRat + 6, 'Ration 5th-shot must refund +1 ammo, heal Barricade +18HP & grant +6G');
nb.dealDamage(leachFoe, 80, 'phys', cadTw, {});
assert(leachFoe.leachCracked === true && G.logistics.plasma >= 75 && G.gold >= gPreRat + 6 + 44, 'Ration 5th-shot crit must crack ammo_leach, refund +25 all ammo & award +44G');

G.logistics.policy = 'standard';
G.hazards = [];
cadTw.shotsFired = 4;
nb.consumeTowerAmmo(cadTw, barFoe);
assert(G.hazards.some(h => h.type === 'caltrops'), 'Standard 5th-shot must drop tactical caltrops patch under target');

G.citadelCd = 0.40;
nb.killEnemy({ id: 503, type: 'scout', hp: 0, maxHp: 100, reward: 10, dead: false, x: 300, y: 200 }, cadTw);
assert(Math.abs(G.citadelCd - 0.20) < 0.001, 'Kill must shave -0.20s off Citadel cooldown');

console.log('--- 5. Testing Trideca-Era (13 Era) & Conjunction Saboteur AI (Axiom 3B) ---');
G.lives = 10;
G.logistics.kinetic = 100; G.logistics.plasma = 20; G.logistics.cryo = 10;
G.hazards = [];
const gPre13 = G.gold;
const cPre13 = SAVE.cores || 0;
nb.evaluateEmergentNovelty([
  'surface_circuit', 'crossfire_pin', 'prism_bounce', 'flux_slipstream',
  'cryo_airburst', 'tri_lattice', 'phase_knot', 'bumper_domino',
  'pinch_aperture', 'septic_heal', 'branch_dipole', 'sky_shear', 'hazard_fusion'
], 300, 220);
assert.strictEqual(G.conjunction.tridecaMasterworkCount, 1, '13-Era chain (25-38) must unlock Trideca-Era Omega Singularity');
assert(G.gold >= gPre13 + 750 && (SAVE.cores || 0) >= cPre13 + 12, '13-Era Masterwork must award +750G & +12 Cores');
assert(G.lives >= 12 && G.logistics.kinetic >= 160 && G.logistics.plasma >= 80 && G.logistics.cryo >= 70, `13-Era Masterwork must heal +2 Lives & refill +60 All Ammo (lives=${G.lives}, kin=${G.logistics.kinetic}, pls=${G.logistics.plasma}, cry=${G.logistics.cryo})`);
assert(G.hazards.some(h => h.type === 'caltrops') && G.hazards.some(h => h.type === 'mine'), '13-Era Masterwork must fortify Leylines with Caltrops & Mines');

G.conjunction.motifFreq = { hazard: 3, lock: 3, whip: 3, cadence: 1 };
const sabList = nb.analyzeConjunctionSaboteur(8);
assert(sabList.includes('slag_sweeper') && sabList.includes('juke_mirage') && sabList.includes('ammo_leach'),
  'Conjunction Saboteur AI must deploy counters matching dominant 38.0 motifs');

console.log('--- 6. Testing Opsi B Landing Sandbox Conjunction Tab & Zero Topbar Bloat ---');
nb.showLandingPage('all');
nb.renderLandingPage('demo_conjunction');
const lpShellHtml = document.getElementById('lpShell').innerHTML;
assert(lpShellHtml.includes('data-lp-demo="conjunction"'), 'Landing Hero Sandbox must include Conjunction 38.0 demo tab');
assert(lpShellHtml.includes('data-lp-watch="conjunction"'), 'Combo Lab must include Watch button for Conjunction 38.0');
assert(lpShellHtml.includes('HAZARD CONJUNCTION + WHIP-SNAP 38.0'), 'Switching to demo_conjunction must update live caption');

const cbtnCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(cbtnCount, 23, `Zero topbar bloat: index.html topbar must retain strictly 23 .cbtn buttons (got ${cbtnCount})`);

console.log('\nALL BASTION TD 38.0 CONJUNCTION SABOTEUR & SANDBOX TESTS PASSED!');
