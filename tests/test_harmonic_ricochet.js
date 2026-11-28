// ============================================================
// Test Suite: Bastion TD 27.0 - The Resonant Ricochet & Acoustic Topology
// Tests:
// 1. Axiom 1A: Photon Prism Directional Optical Ricochet (<=3 bounces) & Plasma Prism Split (Opsi A)
// 2. Axiom 1B: Singularity Pen Triangular Perimeter Resonance
// 3. Axiom 2: Shockwave Debris Magnetization & Crater Shaped-Charge Amplification
// 4. Axiom 3: Synchronous Harmonic Chord Volley (<= 0.18s reveal, shield shatter & pull)
// 5. Triple-Era Cross-Bridge: Rail -> Prism Bounce -> Ice-Tomb Refract & Grand Apex Masterwork
// 6. The Dissonance Choir AI (Null-Prism Walker, Resonance Jammer, Slag-Magnet Juggernaut, Scheduler)
// 7. Update Loop Stability, Motif Decay & Zero UI Bloat Check (Strict 23 .cbtn)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Bastion TD 27.0: The Resonant Ricochet & Acoustic Topology...\n');

const root = path.join(__dirname, '..');
const store = {};
const elements = {};
const P = new Proxy(function () { }, {
  get: (t, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'length' ? 0 : k === 'then' ? undefined : P),
  apply: () => P, set: () => true, construct: () => P
});

function makeEl(tag = 'div') {
  return {
    tagName: tag.toUpperCase(),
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
    addEventListener() {}
  };
}

globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
globalThis.document = {
  documentElement: makeEl('html'),
  getElementById: (id) => elements[id] || (elements[id] = makeEl('div')),
  createElement: makeEl,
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
G.gold = 2500;

console.log('--- 1. Testing Photon Prism Optical Ricochet & Opsi A Plasma Split (Axiom 1A) ---');
assert(nb.HARMONIC_RICOCHET_CONFIG, 'HARMONIC_RICOCHET_CONFIG must exist in data.js');
assert(G.harmonic, 'G.harmonic must initialize in newGame()');

// Chain 4 rotated Photon Prisms, verifying maxBounces=3 cap & directional reflection
const p1 = { type: 'photon_prism', x: 250, y: 200, angle: Math.PI / 2, c: 4, r: 3 }; // points South
const p2 = { type: 'photon_prism', x: 250, y: 340, angle: Math.PI, c: 4, r: 5 };     // points West
const p3 = { type: 'photon_prism', x: 140, y: 340, angle: -Math.PI / 2, c: 2, r: 5 }; // points North
const p4 = { type: 'photon_prism', x: 140, y: 200, angle: 0, c: 2, r: 3 };            // points East (should be capped out!)
G.prisms = [p1, p2, p3, p4];
const ricFoe = { id: 1, type: 'brute', hp: 1000, maxHp: 1000, armor: 0.40, shred: 0, dead: false, x: 195, y: 340, r: 15 };
const pinFoe = { id: 2, type: 'brute', hp: 1000, maxHp: 1000, armor: 0.45, shred: 0, dead: false, x: 200, y: 340, r: 15 };
const openerTower = { id: 100, type: 'gatling', x: 100, y: 340, cd: 0 };
const railSrc = { id: 101, type: 'rail', x: 100, y: 200, cd: 0 };
G.enemies = [ricFoe, pinFoe];

// Pre-hit pinFoe from West (angle 0) so bounced beam from p2 (angle PI) triggers 26.0 Crossfire Pin!
nb.dealDamage(pinFoe, 50, 'phys', openerTower, { fromAngle: 0 });
G.time += 0.25;
const bouncesUsed = nb.resolvePrismBounce(100, 200, 0, 300, 150, 'phys', railSrc, ['rail'], false);
assert.strictEqual(bouncesUsed, 3, 'Prism ricochet must honor maxBounces = 3 limit');
assert(ricFoe.hp < 1000, 'Reflected beam along rotated prism must damage enemies in new trajectory');
assert(pinFoe.shred >= 0.25 && G.topology.crossfireCount >= 1, 'Bounced reverse angle must trigger 26.0 Crossfire Pin');

// Opsi A: Plasma orb crossing Photon Prism accelerates & spawns angled Plasma fragment
G.proj = [{
  x: 200, y: 200, tx: 400, ty: 200, dmg: 120, splash: 60, shred: 0.1,
  src: { id: 102, type: 'plasma' }, trail: 0, speedMult: 1.0, chain: ['plasma']
}];
update(0.15);
assert.strictEqual(G.proj[0]._prismCoupled, true, 'Plasma projectile crossing Prism must lock prism coupling');
assert(G.proj[0].speedMult > 1.3, 'Prism must accelerate traversing Plasma orb');
assert.strictEqual(G.proj.length, 2, 'Opsi A must split 1 deflected Plasma fragment along prism.angle');
assert.strictEqual(G.proj[1].isPrismFragment, true, 'Spawned child orb must be flagged isPrismFragment');
console.log('Photon Prism Optical Ricochet and Opsi A Plasma Prism Split verified.');

console.log('--- 2. Testing Singularity Pen Perimeter Resonance (Axiom 1B) ---');
const triA = { type: 'photon_prism', x: 200, y: 200, c: 3, r: 3, angle: 0 };
const triB = { type: 'photon_prism', x: 400, y: 200, c: 6, r: 3, angle: 0 };
const triC = { type: 'photon_prism', x: 300, y: 360, c: 5, r: 6, angle: 0 };
G.prisms = [triA, triB, triC];
checkSingularityPens();
assert.strictEqual(G.singularityPens.length, 1, '3 nearby Prisms must form 1 Singularity Pen triangle');
const edgeWalker = { id: 3, type: 'scout', hp: 300, maxHp: 300, dead: false, x: 300, y: 200, r: 12 };
G.enemies = [edgeWalker];
const pensHit = nb.triggerSingularityPenResonance(300, 240, 140, railSrc, ['plasma']);
assert.strictEqual(pensHit, 1, 'Detonation inside triangle must resonate across Singularity Pen');
assert(edgeWalker.hp < 300 && G.harmonic.triPenCount >= 1, 'Triangle perimeter pulse must damage units on edges');
console.log('Singularity Pen Perimeter Resonance verified cleanly.');

console.log('--- 3. Testing Debris Magnetization & Crater Shaped-Charge (Axiom 2) ---');
G.craters = [{ x: 300, y: 300, c: 5, r: 5, duration: 20, maxDuration: 20 }];
G.debris = [];
nb.spawnOverkillDebris(305, 300, '#94a3b8', 80);
assert(G.debris.length >= 4, 'Overkill shatter must create lingering metallic debris');
const debrisTarget = { id: 4, type: 'brute', hp: 500, maxHp: 500, shield: 120, maxShield: 120, dead: false, x: 360, y: 300, r: 16 };
G.enemies = [debrisTarget];
const blastOrb = { x: 300, y: 300, tx: 300, ty: 300, dmg: 100, splash: 60, shred: 0.1, src: { id: 103, type: 'plasma' }, chain: ['plasma'] };
nb.explode(blastOrb);
assert(G.harmonic.craterEchoCount >= 1, 'Explosion over Crater must trigger Crater Shaped-Charge amplification');
assert(blastOrb.splash > 60, 'Crater Echo must enlarge splash radius (+35%)');
assert(G.harmonic.debrisShotCount >= 1 && debrisTarget.hp < 400 && debrisTarget.shield < 120,
  'Shockwave near debris must launch magnetized pieces at enemy & shred shields');
console.log('Debris Magnetization and Crater Shaped-Charge verified cleanly.');

console.log('--- 4. Testing Synchronous Harmonic Chord Volley (Axiom 3) ---');
G.prisms = [];
G.craters = [];
G.debris = [];
const burrower = { id: 5, type: 'sapper', burrowed: true, revealT: 0, hp: 500, maxHp: 500, shield: 150, maxShield: 150, dead: false, x: 300, y: 300, r: 14 };
const microSwarm = { id: 6, type: 'swarmer', mass: 0.8, hp: 100, maxHp: 100, dead: false, x: 350, y: 300, r: 10 };
G.enemies = [burrower, microSwarm];
const tG = { id: 201, type: 'gatling', x: 200, y: 300, cd: 0 };
const tP = { id: 202, type: 'plasma', x: 250, y: 200, cd: 0 };

nb.dealDamage(burrower, 50, 'phys', tG, { fromAngle: 0 });
G.time += 0.10; // within 0.18s window!
nb.dealDamage(burrower, 50, 'plasma', tP, { fromAngle: Math.PI / 2 });
assert.strictEqual(G.harmonic.chordCount, 1, 'Hits <=0.18s from 2 archetypes must trigger Synchronous Chord');
assert.strictEqual(burrower.burrowed, false, 'Chord Volley must force burrowed units to surface');
assert(burrower.revealT >= 3.5, 'Chord Volley must reveal stealth enemies');
assert(burrower.shield < 150, 'Chord Volley must apply extra shield shatter');
assert(microSwarm.x < 350, 'Chord Volley must pull nearby micro-units closer to epicenter');

// Hits beyond 0.18s window must NOT trigger Chord
G.time += 0.50;
nb.dealDamage(burrower, 30, 'phys', tG, { fromAngle: 0 });
assert.strictEqual(G.harmonic.chordCount, 1, 'Hits outside 0.18s window must not trigger Chord');
console.log('Synchronous Harmonic Chord Volley verified cleanly.');

console.log('--- 5. Testing End-to-End Rail -> Prism Bounce -> Ice-Tomb Refract & Grand Apex ---');
const bPrism = { type: 'photon_prism', x: 260, y: 300, angle: Math.PI / 2, c: 4, r: 5 };
G.prisms = [bPrism];
const tombCorpse = { id: 700, type: 'brute', x: 260, y: 380, r: 16, frozenTomb: true, freezeT: 5.0, stunT: 5.0 };
G.corpses = [tombCorpse];
const offTopLeft = { id: 7, type: 'scout', hp: 500, maxHp: 500, dead: false, x: 260 + Math.cos(Math.PI / 2 + 0.42) * 80, y: 380 + Math.sin(Math.PI / 2 + 0.42) * 80, r: 12 };
const offTopRight = { id: 8, type: 'scout', hp: 500, maxHp: 500, dead: false, x: 260 + Math.cos(Math.PI / 2 - 0.42) * 80, y: 380 + Math.sin(Math.PI / 2 - 0.42) * 80, r: 12 };
const railDecoy = { id: 9, type: 'scout', hp: 500, maxHp: 500, dead: false, x: 200, y: 300, r: 12, speed: 0 };
G.enemies = [railDecoy, offTopLeft, offTopRight];
const endRailT = { id: 299, type: 'rail', x: 120, y: 300, tier: 1, branch: 'A', angle: 0, cd: 0, ammo: 10, maxAmmo: 10, heat: 0, flash: 0, recoil: 0, dmg: 0 };
G.towers = [endRailT];
G.gold = 1000;
const preApexCount = G.harmonic.apexMasterworkCount;

nb.updateTower(endRailT, 0.05);
assert(offTopLeft.hp < 500 && offTopRight.hp < 500, 'Rail bounced off Prism through Ice-Tomb must refract via 25.0 Crystal Refraction');
assert(G.harmonic.apexMasterworkCount > preApexCount, 'Triple-Era chain (cryo_refract 25 + ice_tomb 26 + prism_bounce 27) must unlock Grand Apex Masterwork');
assert(G.gold > 1085, 'Grand Apex Masterwork must award combined Cross-Axiom + Grand Apex bounty gold');
console.log('End-to-End 25.0 x 26.0 x 27.0 Triple-Era Grand Apex Masterwork verified.');

console.log('--- 6. Testing The Dissonance Choir Counter-Units & Scheduler ---');
G.harmonic.motifFreq = { prism: 3, chord: 3, debris: 3 };
assert.deepStrictEqual(nb.analyzeDissonanceChoir(1), [], 'Dissonance Choir must remain dormant on Wave 1');
assert.strictEqual(nb.analyzeDissonanceChoir(6).length, 2, 'Wave 6 Dissonance Choir cap should schedule 2 counter-units');
const fullChoir = nb.analyzeDissonanceChoir(8);
assert(fullChoir.includes('null_prism_walker') && fullChoir.includes('resonance_jammer') && fullChoir.includes('slag_magnet_juggernaut'),
  'Dissonance Choir at Wave 8+ must field all 3 counter-predators for dominant 27.0 motifs');

// 6B: Null-Prism Walker nullifies reflected beam until scrambled by energy/tesla
const npWalker = { id: 10, type: 'null_prism_walker', isNullPrism: true, nullCracked: false, hp: 440, maxHp: 440, shield: 0, maxShield: 0, dead: false, x: 300, y: 300, r: 15 };
G.enemies = [npWalker];
nb.dealDamage(npWalker, 200, 'energy', endRailT, { isPrismBounce: true, fromAngle: 0 });
assert(npWalker.x >= 345 && npWalker.shield >= 60 && npWalker.hp === 440, 'Unscrambled Null-Prism Walker must nullify bounced beam and blink forward with shield');
nb.dealDamage(npWalker, 40, 'energy', tG, { isPrismBounce: false }); // Direct energy scrambles optics
assert.strictEqual(npWalker.nullCracked, true, 'Direct Tesla/Energy strike must scramble Null-Prism optics');
nb.dealDamage(npWalker, 100, 'phys', endRailT, { isPrismBounce: true, fromAngle: 0 });
assert(npWalker.hp < 440, 'Scrambled Null-Prism Walker must take normal damage from subsequent bounced beams');

// 6C: Resonance Jammer suppresses Chord and adds +0.35s cooldown jitter
const jammer = { id: 11, type: 'resonance_jammer', isJammer: true, hp: 500, maxHp: 500, dead: false, x: 300, y: 300, r: 16 };
G.enemies = [jammer];
const cPre = G.harmonic.chordCount;
tP.cd = 1.0;
nb.dealDamage(jammer, 40, 'phys', tG, { fromAngle: 0 });
G.time += 0.05;
nb.dealDamage(jammer, 40, 'plasma', tP, { fromAngle: 1.0 });
assert.strictEqual(G.harmonic.chordCount, cPre, 'Resonance Jammer must prevent Synchronous Chord activation');
assert(tP.cd >= 1.34, 'Resonance Jammer must inflict +0.35s cooldown jitter on jammed attacker');

// 6D: Slag-Magnet Juggernaut vacuums nearby debris into armor + shield
const jugg = { id: 12, type: 'slag_magnet_juggernaut', isSlagMagnet: true, armor: 0.40, hp: 900, maxHp: 900, shield: 0, maxShield: 0, dead: false, x: 300, y: 300, r: 20 };
G.enemies = [jugg];
G.debris = [{ x: 320, y: 300, baseY: 300, vx: 0, vy: 0, life: 5 }];
nb.updateHarmonicSystems(0.1);
assert.strictEqual(G.debris.length, 0, 'Slag-Magnet Juggernaut must vacuum idle debris within 140px');
assert(jugg.armor > 0.40 && jugg.shield >= 45, 'Absorbed debris must harden Juggernaut armor and shields');
console.log('Dissonance Choir Counter-Units & Scheduler verified cleanly.');

console.log('--- 7. Testing Update Loop Decay & Zero UI Bloat Check ---');
G.harmonic.prismBeams = [{ x1: 0, y1: 0, x2: 10, y2: 10, life: 0.1, bounce: 1 }];
nb.updateHarmonicSystems(0.2);
assert.strictEqual(G.harmonic.prismBeams.length, 0, 'Expired harmonic VFX must decay cleanly');

const buttonCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(buttonCount, 23, `index.html topbar must retain exact 23 .cbtn buttons without bloat (got ${buttonCount})`);
console.log('Update Loop Stability & Zero UI Bloat verified cleanly.');

console.log('\nAll 7 Bastion TD 27.0 Resonant Ricochet & Acoustic Topology test suites passed!\n');
