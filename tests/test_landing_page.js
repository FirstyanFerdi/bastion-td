// ============================================================
// Test Suite: Pre-Game Landing Page (Opsi 2 Scrollable Showcase + Floating Play CTA)
// Tests:
// 1. Static HTML Hooks (#landingPage, #lpBgCanvas, #lpShell) & Strict 23 .cbtn Count
// 2. Live SAVE Telemetry & Floating Play CTA Bar / Dock
// 3. Full Webpage Sections: Emergent Physics, Arsenal (6 Turrets + 12 Branches + Prism + Mech), All 17 Sectors & Act Filter, Combo Lab
// 4. Scroll Anchors + Navigation Flows (Deck <-> ◀ Intro, Workshop Round-Trip, Quick Deploy, Sector Deploy, Skip Intro)
// ============================================================

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

console.log('Testing Pre-Game Landing Page (Opsi 2 Scrollable Showcase + Floating CTA)...\n');

const root = path.join(__dirname, '..');
const store = {
  nb_bestWave: '14',
  nb_bestScore: '54321',
  nb_cores: '19',
  nb_maxAscension: '2',
  nb_sectorMastery: JSON.stringify({
    foundry: { cleared: true, bestWave: 20, stars: [true, true, true] },
    abyss: { cleared: true, bestWave: 20, stars: [true, true, false] }
  }),
  nb_emergentDiscoveries: JSON.stringify({ comet: true, conductor: true, prism: true })
};

const elements = {};
let scrolledTarget = null;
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
    width: 0,
    height: 0,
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
    scrollTo(opts) { this.scrollTop = opts && opts.top ? opts.top : 0; },
    querySelector(sel) {
      if (sel && sel.startsWith('[data-lp-sec="')) {
        return { scrollIntoView() { scrolledTarget = sel; } };
      }
      return makeEl('canvas');
    },
    querySelectorAll() { return []; },
    toDataURL() { return 'data:image/png;base64,mock'; },
    getContext() { return P; },
    addEventListener(type, fn) {
      if (!listeners[type]) listeners[type] = [];
      listeners[type].push(fn);
    },
    _trigger(type, ev) {
      for (const fn of (listeners[type] || [])) fn(ev);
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

console.log('--- 1. Static HTML Structure & Zero Topbar Bloat ---');
assert(html.includes('id="landingPage"'), 'index.html must contain #landingPage');
assert(html.includes('id="lpBgCanvas"'), 'index.html must contain #lpBgCanvas');
assert(html.includes('id="lpShell"'), 'index.html must contain #lpShell');
const cbtnCount = (html.match(/class="cbtn\s/g) || []).length;
assert.strictEqual(cbtnCount, 23, `index.html topbar .cbtn count must remain 23 (found ${cbtnCount})`);

const scripts = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]);
for (const f of scripts) {
  vm.runInThisContext(fs.readFileSync(path.join(root, f), 'utf8'), { filename: f });
}

const nb = window.__nb;
const lpEl = document.getElementById('landingPage');
const shellEl = document.getElementById('lpShell');
const ovEl = document.getElementById('overlay');

console.log('--- 2. Floating Sticky Navbar, Floating Play Dock & Live SAVE Telemetry ---');
assert.strictEqual(nb.isLandingVisible(), true, 'Landing page should be visible on initial load when skipLanding is false');
assert(!shellEl.innerHTML.includes('cbtn'), 'Landing page shell must not contain any .cbtn elements');
assert(shellEl.innerHTML.includes('class="lp-nav"'), 'Scrollable landing must include sticky floating navbar');
assert(shellEl.innerHTML.includes('class="lp-float-dock"'), 'Scrollable landing must include floating bottom-right PLAY NOW capsule');
assert(shellEl.innerHTML.includes('2 / 17'), 'Landing telemetry should display live 2 / 17 sectors secured');
assert(shellEl.innerHTML.includes('14'), 'Landing telemetry should display live bestWave=14');
assert(shellEl.innerHTML.includes((54321).toLocaleString()), 'Landing telemetry should display live formatted bestScore');
assert(shellEl.innerHTML.includes('19'), 'Landing telemetry should display live Nanite Cores=19');
assert(shellEl.innerHTML.includes('Tier 2'), 'Landing telemetry should display live Ascension Tier 2');
assert(shellEl.innerHTML.includes('>3<'), 'Landing telemetry should display 3 emergent discoveries');

console.log('--- 3. Showcase Sections: Physics, Arsenal, All 17 Sectors & Act Filter, Combo Lab ---');
assert(shellEl.innerHTML.includes('data-lp-sec="physics"') && shellEl.innerHTML.includes('Mirror Architect'), 'Physics section & adaptive AI factions must render');
assert(shellEl.innerHTML.includes('Gatling Turret') && shellEl.innerHTML.includes('Overdrive Minigun') && shellEl.innerHTML.includes('Orbital Lance'), 'Arsenal section must showcase core turrets and Tier III branches');
assert(shellEl.innerHTML.includes('Photon Prism') && shellEl.innerHTML.includes('Titan Mech Pilot Mode'), 'Arsenal must spotlight Photon Prism & Titan Mech');
assert(shellEl.innerHTML.includes('01 FOUNDRY') && shellEl.innerHTML.includes('08 CALDERA') && shellEl.innerHTML.includes('17 CITADEL'), 'ALL 17 atlas view must render Foundry, Caldera & Citadel');
assert(shellEl.innerHTML.includes('Slag-Forger Golem') && shellEl.innerHTML.includes('Omega Obsidian-Warden'), 'Atlas must show unique monsters per sector');
assert(shellEl.innerHTML.includes('Laser Pembias') && shellEl.innerHTML.includes('[TAB]'), 'Combo Lab & hotkeys section must render');

function fakeClick(dataset) {
  return {
    target: {
      closest(sel) {
        if (sel === '[data-lp-demo]' && dataset.lpDemo) return { dataset };
        if (sel === '[data-lp-watch]' && dataset.lpWatch) return { dataset };
        if (sel === '[data-lp-scroll]' && dataset.lpScroll) return { dataset };
        if (sel === '[data-lp-act]' && dataset.lpAct) return { dataset };
        if (sel === '[data-lp]' && dataset.lp) return { dataset };
        if ((sel === '[data-ov]' || sel === 'button') && dataset.ov) return { dataset };
        return null;
      }
    }
  };
}

console.log('--- 4. Live Hero Diorama Switcher, Scroll Anchors, Act Filter & Navigation Flows ---');
assert(shellEl.innerHTML.includes('data-lp-diorama'), 'Hero must include Live Combat Diorama canvas');
assert(shellEl.innerHTML.includes('lp-stat-bars'), 'Arsenal cards must display normalized stat meters');
assert(shellEl.innerHTML.includes('data-lp-progress'), 'Sticky navbar must include scroll progress indicator');

lpEl._trigger('click', fakeClick({ lpDemo: 'comet' }));
assert(shellEl.innerHTML.includes('CRYO-PLASMA COMET CATALYSIS'), 'Clicking comet demo tab must switch Hero Diorama mode');

lpEl._trigger('click', fakeClick({ lpWatch: 'circuit' }));
assert(shellEl.innerHTML.includes('SURFACE CIRCUIT + HARMONIC CHORD'), 'Clicking Combo Lab Watch button must switch diorama to circuit demo');

lpEl._trigger('click', fakeClick({ lpScroll: 'sectors' }));
assert.strictEqual(scrolledTarget, '[data-lp-sec="sectors"]', 'Navbar anchor link must smooth-scroll to matching section');

lpEl.scrollTop = 940;
lpEl._trigger('click', fakeClick({ lpAct: 'omega' }));
assert.strictEqual(lpEl.scrollTop, 940, 'Filtering Act must preserve page scrollTop position');
assert(shellEl.innerHTML.includes('13 PULSAR') && shellEl.innerHTML.includes('17 CITADEL'), 'Omega Act filter must show sectors 13-17');
assert(!shellEl.innerHTML.includes('01 FOUNDRY') || !shellEl.innerHTML.includes('data-sec="foundry"'), 'Omega filter must omit Foundry atlas card');

lpEl._trigger('click', fakeClick({ lpAct: 'all' }));
assert(shellEl.innerHTML.includes('data-sec="foundry"'), 'Restoring ALL 17 filter must show Foundry again');

lpEl._trigger('click', fakeClick({ lp: 'enter_deck' }));
assert.strictEqual(nb.isLandingVisible(), false, 'ENTER COMMAND DECK / Floating PLAY NOW must hide landing page');
assert(ovEl.innerHTML.includes('data-ov="to_landing"'), 'Command Deck menu must include Intro return button');

ovEl._trigger('click', fakeClick({ ov: 'to_landing' }));
assert.strictEqual(nb.isLandingVisible(), true, 'Clicking Intro button in Command Deck must reopen landing page');

lpEl._trigger('click', fakeClick({ lp: 'open_workshop' }));
assert.strictEqual(nb.isLandingVisible(), false, 'Opening Workshop from landing must hide landing page');
assert(ovEl.innerHTML.includes('data-ov="close_workshop"'), 'Workshop overlay must render close_workshop action');

ovEl._trigger('click', fakeClick({ ov: 'close_workshop' }));
assert.strictEqual(nb.isLandingVisible(), true, 'Closing Workshop opened from landing must return to landing page');

lpEl._trigger('click', fakeClick({ lp: 'deploy_sector', sec: 'abyss' }));
assert.strictEqual(nb.isLandingVisible(), false, 'Deploying an unlocked sector must hide landing page');
assert.strictEqual(SAVE.currentSector, 'abyss', 'Deploying abyss from landing must switch currentSector to abyss');
assert.strictEqual(nb.G.state, 'prep', 'Deploying sector must enter prep state');

nb.showLandingPage('all');
assert.strictEqual(nb.isLandingVisible(), true, 'showLandingPage() must restore landing visibility');

lpEl._trigger('click', fakeClick({ lp: 'toggle_skip' }));
assert.strictEqual(SAVE.skipLanding, true, 'Toggling skipLanding must update SAVE.skipLanding=true');
assert.strictEqual(store.nb_skipLanding, 'true', 'skipLanding toggle must persist to localStorage');

lpEl._trigger('click', fakeClick({ lp: 'quick_deploy' }));
assert.strictEqual(nb.isLandingVisible(), false, 'Quick Deploy must hide landing page');
assert.strictEqual(nb.G.state, 'prep', 'Quick Deploy must launch into active prep state');

console.log('\nALL LANDING PAGE (OPSI 2) TESTS PASSED!');
