// ============================================================
// Test Suite: Bastion TD 33.0 - The Kinetic Impulse & Grid Flux Engine
// Tests:
// 1. Axiom 1A: Empty-Mag Shell Cascade (rail/gatling mag eject extends caltrops, ignites oil vent & pushes; mag_scavenger counter)
// 2. Axiom 1B: Newtonian Bumper Domino (knockback chains into neighbors -> stun + Cryo-to-Brittle; domino_bulwark absorb)
// 3. Axiom 2A: Grid Power Surplus Overvolt (>=20 MW arms Overvolted Bolt 1.35x + shield drain + heat cool; grid_parasite backfeed)
// 4. Axiom 2B: Tactical Salvage Scrap (sellTower drops scrap -> neighbor place inherits +45% spd OR explosion triggers EMP Nova)
// 5. Axiom 3A: Wave Compression Telemetry Mark (-25% skill CD) & Octa-Era Masterwork (8 Eras -> +250G + 4 Cores)
// 6. Axiom 3B: Continuum Syndicate AI (mag_scavenger, domino_bulwark, grid_parasite) & Zero Topbar Bloat
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 33.0: The Kinetic Impulse & Grid Flux Engine...\n');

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
G.gold = 5000;

console.log('--- 1. Testing Empty-Mag Shell Cascade & Mag Scavenger Counter (Axiom 1A) ---');
assert(nb.CONTINUUM_RELAY_CONFIG, 'CONTINUUM_RELAY_CONFIG must exist');
assert(G.continuum, 'G.continuum must initialize on newGame()');

const cal = { type: 'caltrops', x: 240, y: 200, life: 4.0, max: 4.0, r: 28, dps: 30 };
G.hazards = [cal];
const foeShell = { id: 101, type: 'brute', hp: 500, maxHp: 500, armor: 0.4, shred: 0, thermiteT: 0, thermiteDps: 0, x: 245, y: 200, d: 200, dead: false, r: 16 };
G.enemies = [foeShell];
const railTw = { id: 1, type: 'rail', x: 180, y: 200, angle: 0, magShots: 3, cd: 0, target: foeShell };
const shellRes = nb.ejectReloadCanister(railTw);
assert(shellRes && shellRes.ignites >= 1, '4th rail shot must eject shell canister and ignite/extend caltrops');
assert(cal.life > 5.5, 'Shell canister landing on caltrops must extend caltrops duration');
assert(foeShell.thermiteT >= 1.5 && foeShell.d < 200, 'Shell canister must apply thermite burn and push enemy');
assert.strictEqual(G.continuum.shellCount, 1, 'shellCount must increment');

const scav = { id: 102, type: 'mag_scavenger', isMagScavenger: true, scavengerCracked: false, hp: 400, maxHp: 400, shield: 0, maxShield: 0, x: 210, y: 200, dead: false, r: 14 };
G.enemies = [scav];
railTw.magShots = 3;
const scavRes = nb.ejectReloadCanister(railTw);
assert(scavRes && scavRes.siphoned === true && scav.shield > 0 && railTw.cd > 0.2, 'Mag Scavenger must siphon canister into shield and slow tower reload');

console.log('--- 2. Testing Newtonian Bumper Domino & Bulwark Counter (Axiom 1B) ---');
const bFoe1 = { id: 201, type: 'scout', hp: 300, maxHp: 300, slowT: 2.0, brittleT: 0, brittle: 0, x: 300, y: 200, d: 220, dead: false, r: 12 };
const bFoe2 = { id: 202, type: 'brute', hp: 500, maxHp: 500, stunT: 0, brittleT: 0, brittle: 0, x: 325, y: 200, d: 195, dead: false, r: 14 };
const bFoe3 = { id: 203, type: 'scout', hp: 300, maxHp: 300, stunT: 0, x: 350, y: 200, d: 170, dead: false, r: 12 };
G.enemies = [bFoe1, bFoe2, bFoe3];
const bounces = nb.resolveKineticBumperCollision(bFoe1, 40, ['kinetic'], 0);
assert(bounces >= 2, 'Bumper collision must cascade through stacked enemies');
assert(bFoe2.stunT >= 0.40 && bFoe2.brittleT > 0, 'Slowed bumper collision must stun and inflict Brittle');
assert(G.continuum.dominoCount >= 2, 'dominoCount must increment');

const calBw = { type: 'caltrops', x: 400, y: 200, life: 5.0, max: 5.0, r: 28, dps: 30 };
G.hazards = [calBw];
const bulwark = { id: 204, type: 'domino_bulwark', isDominoBulwark: true, bulwarkCracked: false, hp: 900, maxHp: 900, stunT: 0, x: 405, y: 200, d: 200, dead: false, r: 20 };
const pusher = { id: 205, type: 'scout', hp: 300, maxHp: 300, x: 390, y: 200, d: 220, dead: false, r: 12 };
G.enemies = [pusher, bulwark];
nb.resolveKineticBumperCollision(pusher, 36, ['kinetic'], 0);
assert(bulwark.stunT === 0 && calBw.life < 4.0, 'Domino Bulwark must resist bumper stun & suppress nearby caltrops');

console.log('--- 3. Testing Grid Surplus Overvolt & Parasite Backfeed (Axiom 2A) ---');
const sTw = { id: 30, type: 'gatling', tier: 0, x: 200, y: 150, heat: 50, overvoltedReady: false };
const sTarget = { id: 301, type: 'brute', hp: 600, maxHp: 600, shield: 120, maxShield: 120, armor: 0, shred: 0, x: 250, y: 200, dead: false, r: 16 };
G.towers = [sTw]; // Surplus ~58 MW >= 20 MW
G.enemies = [sTarget];
G.continuum.surplusCd = 0.05;
nb.updateContinuumSystems(0.1);
assert.strictEqual(sTw.overvoltedReady, true, 'Grid Surplus >= 20 MW must arm tower with Overvolted Ready');
const ovDmg = nb.dealDamage(sTarget, 100, 'energy', sTw, {});
assert(ovDmg >= 134, 'Overvolted Bolt must amplify damage by at least 1.35x');
assert(sTarget.shield <= 40 && sTw.heat <= 35, 'Overvolted Bolt must drain enemy shield & cool tower heat by 15');

console.log('--- 4. Testing Tactical Salvage Scrap Hot-Swap & EMP Nova (Axiom 2B) ---');
let colA = 4, rowA = 3;
outer: for (let r = 1; r < ROWS - 1; r++) {
  for (let c = 1; c < COLS - 2; c++) {
    if (!pathTile[r][c] && !pathTile[r][c + 1] && !G.grid[r][c] && !G.grid[r][c + 1]) {
      colA = c; rowA = r; break outer;
    }
  }
}
const origT = nb.placeTower(colA, rowA, 'gatling');
origT.tier = 1;
nb.sellTower(origT);
assert.strictEqual(G.continuum.salvageScraps.length, 1, 'Selling active tower must leave Salvage Capacitor Scrap');
const hotSwapped = nb.placeTower(colA + 1, rowA, 'plasma');
assert(hotSwapped && hotSwapped.legacyTuningT >= 9.0, 'Placing tower near Salvage Scrap must grant +45% Legacy Tuning buff');

// Test Salvage EMP Nova detonation
const novaFoe = { id: 401, type: 'mag_scavenger', isMagScavenger: true, scavengerCracked: false, hp: 500, maxHp: 500, shield: 150, maxShield: 150, stunT: 0, x: origT.x, y: origT.y, dead: false, r: 14 };
G.enemies = [novaFoe];
G.continuum.salvageScraps.push({ x: origT.x, y: origT.y, life: 10, maxLife: 10, type: 'gatling' });
const novCount = nb.detonateSalvageScrapsAt(origT.x, origT.y, 70);
assert.strictEqual(novCount, 1, 'Blast near Salvage Scrap must detonate EMP Shrapnel Nova');
assert(novaFoe.shield === 0 && novaFoe.stunT >= 1.5 && novaFoe.scavengerCracked === true, 'Salvage EMP Nova must wipe shields, stun, and crack Mag Scavenger');

console.log('--- 5. Testing Wave Compression Telemetry, Octa-Era Masterwork & Continuum AI (Axiom 3A & 3B) ---');
G.skills.orbital = { cd: 20 };
G.callStreak = 2;
const leadFoe = { id: 501, type: 'scout', hp: 200, maxHp: 200, d: 300, telemetryMarkT: 0, x: 300, y: 250, dead: false, r: 12 };
G.enemies = [leadFoe];
const marked = nb.spawnTelemetrySurgeMark();
assert(marked === leadFoe && leadFoe.telemetryMarkT > 0, 'Wave Compression (callStreak >= 2) must mark lead foe with Telemetry Surge');
nb.claimTelemetryMark(leadFoe, ['call_wave']);
assert(G.skills.orbital.cd <= 15.1, 'Claiming Telemetry Mark must cut active skill cooldown by 25%');

const preGold = G.gold;
const preCores = SAVE.cores || 0;
nb.evaluateEmergentNovelty([
  'surface_circuit', 'crossfire_pin', 'prism_bounce', 'flux_slipstream',
  'cryo_airburst', 'tri_lattice', 'phase_knot', 'bumper_domino'
], 400, 300);
assert.strictEqual(G.continuum.octaMasterworkCount, 1, '8-Era cross chain (25-33) must trigger Octa-Era Masterwork');
assert(G.gold >= preGold + 250 && (SAVE.cores || 0) >= preCores + 4, 'Octa-Era Masterwork must grant +250G & +4 Nanite Cores');

G.continuum.motifFreq = { shell: 3, domino: 3, surplus: 3, salvage: 2 };
const synSpawn = nb.analyzeContinuumSyndicate(8);
assert(synSpawn.includes('mag_scavenger') && synSpawn.includes('domino_bulwark') && synSpawn.includes('grid_parasite'),
  'Continuum Syndicate AI must spawn counter-units matching dominant 33.0 motifs');

console.log('--- 6. Checking Zero Topbar Bloat ---');
const cbtnCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(cbtnCount, 23, `Zero topbar bloat: index.html topbar must retain strictly 23 .cbtn buttons (got ${cbtnCount})`);

console.log('\nALL BASTION TD 33.0 KINETIC IMPULSE & GRID FLUX TESTS PASSED!');
