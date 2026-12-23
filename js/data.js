'use strict';
/* Path, tower/enemy definitions and wave generator */

/* ============================================================
   PATH
   ============================================================ */
/* ============================================================
   MAP SECTORS & EXPEDITIONS (17 DISTINCT TACTICAL BIOMES)
   ============================================================ */
const MAP_SECTORS = {
  foundry: {
    id: 'foundry', num: '01', act: 'frontier',
    name: 'The Iron Foundry', shortName: 'FOUNDRY', subtitle: 'Industrial Smelting Facility',
    biome: 'Basalt Magma & Smelting Vents',
    color: '#f97316', border: '#c2410c', bg: '#171d1b',
    topology: 'Serpentine Gauntlet (Narrow Funnel)',
    hazardDesc: 'High-Pressure Fuel Cells (450 AoE + 100% Armor Shred)',
    climateDesc: 'Heat Vents: Periodic lava bursts ignite hostiles with Thermite Burn.',
    breachWave: 8, uniqueMonster: 'slag_forger',
    spawnLabels: { gate0: 'GATE 1', gate1: '! BREACH !' },
    particle: { color: 'rgba(249,115,22,0.35)', dirY: -1, speed: 18 },
    wp0: [[0, 1], [5, 1], [5, 4], [2, 4], [2, 7], [8, 7], [8, 3], [11, 3], [11, 8], [14, 8], [14, 2], [15, 2]],
    wp1: [[7, 0], [7, 1], [11, 1], [11, 3], [11, 8], [14, 8], [14, 2], [15, 2]],
    start0: { x: -TILE * 0.6, y: 1 * TILE + TILE / 2 },
    start1: { x: 7 * TILE + TILE / 2, y: -TILE * 0.6 },
    base: { x: 15 * TILE + TILE / 2, y: 2 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 6, r: 2, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 10, r: 5, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 7, r: 5, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'fuel_cell', name: 'FUEL CELL', color: '#f97316', c: 6, row: 3, r: 16, hp: 60, dead: false },
      { id: 2, type: 'fuel_cell', name: 'FUEL CELL', color: '#f97316', c: 12, row: 7, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [27, 35, 32], road: [42, 47, 51], curb: '#566068', lane: 'rgba(226,167,46,0.5)', accent: '#f97316' }
  },
  abyss: {
    id: 'abyss', num: '02', act: 'frontier',
    name: 'Sub-Zero Abyss', shortName: 'ABYSS', subtitle: 'Cryogenic Permafrost Trench',
    biome: 'Glacial Permafrost & Ice Rift',
    color: '#38bdf8', border: '#0284c7', bg: '#0c1a24',
    topology: 'Dual-Front Convergence (West & North Entries)',
    hazardDesc: 'Cryo Nitrogen Tanks (Instant 4.0s AoE Freeze)',
    climateDesc: 'Frozen Slipstream: +15% enemy speed, but +50% Brittle/Shatter damage taken.',
    dualFront: true, breachWave: 1, uniqueMonster: 'cryo_wraith',
    spawnLabels: { gate0: 'WEST', gate1: 'NORTH' },
    particle: { color: 'rgba(224,242,254,0.45)', dirY: 1, speed: 24 },
    wp0: [[0, 2], [4, 2], [4, 5], [8, 5], [11, 5], [11, 2], [14, 2], [15, 2]],
    wp1: [[8, 0], [8, 3], [6, 3], [6, 5], [8, 5], [11, 5], [11, 2], [14, 2], [15, 2]],
    start0: { x: -TILE * 0.6, y: 2 * TILE + TILE / 2 },
    start1: { x: 8 * TILE + TILE / 2, y: -TILE * 0.6 },
    base: { x: 15 * TILE + TILE / 2, y: 2 * TILE + TILE / 2 },
    leylines: {
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 8, r: 4, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 5, r: 2, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 10, r: 3, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' }
    },
    hazards: [
      { id: 1, type: 'cryo_tank', name: 'CRYO NITROGEN TANK', color: '#38bdf8', c: 7, row: 4, r: 16, hp: 60, dead: false },
      { id: 2, type: 'cryo_tank', name: 'CRYO NITROGEN TANK', color: '#38bdf8', c: 10, row: 4, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [15, 28, 42], road: [28, 45, 65], curb: '#7dd3fc', lane: 'rgba(56,189,248,0.6)', accent: '#38bdf8' }
  },
  quarantine: {
    id: 'quarantine', num: '03', act: 'frontier',
    name: 'Toxic Bio-Quarantine', shortName: 'QUARANTINE', subtitle: 'Contaminated Biochemical Vault',
    biome: 'Acidic Sludge & Fungal Spores',
    color: '#a3e635', border: '#65a30d', bg: '#181220',
    topology: 'The Split Switchback (Parit Zig-Zag & Bio-Flank)',
    hazardDesc: 'Unstable Spore Pods (2.5s Hostile Reverse Confusion + Acid)',
    climateDesc: 'Corrosive Acid Runoffs: Hostiles continuously lose 15% armor/sec in sludge.',
    breachWave: 6, uniqueMonster: 'spore_bloater',
    spawnLabels: { gate0: 'GATE 1', gate1: 'FLANK' },
    particle: { color: 'rgba(163,230,53,0.35)', dirY: -0.5, speed: 12 },
    wp0: [[0, 7], [3, 7], [3, 1], [7, 1], [7, 8], [11, 8], [11, 2], [14, 2], [14, 7], [15, 7]],
    wp1: [[3, 4], [7, 4], [11, 4], [14, 4], [14, 7], [15, 7]],
    start0: { x: -TILE * 0.6, y: 7 * TILE + TILE / 2 },
    start1: { x: -TILE * 0.6, y: 4 * TILE + TILE / 2 },
    base: { x: 15 * TILE + TILE / 2, y: 7 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 5, r: 3, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 9, r: 5, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 12, r: 5, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' }
    },
    hazards: [
      { id: 1, type: 'spore_pod', name: 'SPORE POD', color: '#a3e635', c: 5, row: 5, r: 16, hp: 60, dead: false },
      { id: 2, type: 'spore_pod', name: 'SPORE POD', color: '#a3e635', c: 12, row: 6, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [26, 20, 34], road: [38, 32, 46], curb: '#4d7c0f', lane: 'rgba(163,230,53,0.6)', accent: '#a3e635' }
  },
  skyspire: {
    id: 'skyspire', num: '04', act: 'frontier',
    name: 'Orbital Sky-Spire', shortName: 'SKY-SPIRE', subtitle: 'High-Orbit Citadel Platform',
    biome: 'Deep Space Void & Titanium Hex',
    color: '#818cf8', border: '#4f46e5', bg: '#080b14',
    topology: 'Concentric Spiral (Pusaran Luar Menuju Inti Pusat)',
    hazardDesc: 'Overcharged Tesla Pylons (350 Chain AoE + Shield Drain)',
    climateDesc: 'Void Gravity: Heavy kinetic & railgun hits have 20% chance to blast hostiles off edge.',
    breachWave: 7, uniqueMonster: 'void_stalker',
    spawnLabels: { gate0: 'ORBIT', gate1: 'DROP POD' },
    particle: { color: 'rgba(165,180,252,0.45)', dirY: -0.2, speed: 8 },
    wp0: [[0, 1], [14, 1], [14, 8], [1, 8], [1, 3], [12, 3], [12, 6], [4, 6], [4, 4], [8, 4]],
    wp1: [[8, 9], [8, 6], [4, 6], [4, 4], [8, 4]],
    start0: { x: -TILE * 0.6, y: 1 * TILE + TILE / 2 },
    start1: { x: 8 * TILE + TILE / 2, y: H + TILE * 0.6 },
    base: { x: 8 * TILE + TILE / 2, y: 4 * TILE + TILE / 2 },
    leylines: {
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 7, r: 2, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 9, r: 2, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 7, r: 5, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'tesla_pylon', name: 'TESLA PYLON', color: '#facc15', c: 6, row: 2, r: 16, hp: 60, dead: false },
      { id: 2, type: 'tesla_pylon', name: 'TESLA PYLON', color: '#facc15', c: 10, row: 5, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [20, 24, 38], road: [35, 40, 60], curb: '#6366f1', lane: 'rgba(129,140,248,0.6)', accent: '#818cf8' }
  },
  dunes: {
    id: 'dunes', num: '05', act: 'frontier',
    name: 'Sunken Dunes', shortName: 'DUNES', subtitle: 'Ancient Monolith Canyon',
    biome: 'Golden Desert Sands & Sandstone Ruins',
    color: '#eab308', border: '#ca8a04', bg: '#251c12',
    topology: 'Canyon Double-Fork (Split Around Sunken Relic)',
    hazardDesc: 'Relic Sun Monoliths (Concentrated 400 Solar Ray Beam)',
    climateDesc: 'Quicksand Drift: Enemies slowed 15% on sand; dust cuts tower range 10% unless on Sensor.',
    breachWave: 4, uniqueMonster: 'sand_burrower',
    spawnLabels: { gate0: 'CANYON', gate1: 'MESA' },
    particle: { color: 'rgba(234,179,8,0.35)', dirY: 0.4, speed: 30 },
    wp0: [[0, 4], [3, 4], [3, 7], [7, 7], [7, 8], [11, 8], [11, 5], [14, 5], [15, 5]],
    wp1: [[0, 4], [3, 4], [3, 1], [8, 1], [8, 3], [11, 3], [11, 5], [14, 5], [15, 5]],
    start0: { x: -TILE * 0.6, y: 4 * TILE + TILE / 2 },
    start1: { x: -TILE * 0.6, y: 4 * TILE + TILE / 2 },
    base: { x: 15 * TILE + TILE / 2, y: 5 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 5, r: 2, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 9, r: 6, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 5, r: 6, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'sun_monolith', name: 'SUN MONOLITH', color: '#fbbf24', c: 6, row: 4, r: 16, hp: 60, dead: false },
      { id: 2, type: 'sun_monolith', name: 'SUN MONOLITH', color: '#fbbf24', c: 10, row: 6, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [48, 38, 24], road: [62, 48, 32], curb: '#a16207', lane: 'rgba(234,179,8,0.6)', accent: '#eab308' }
  },
  metropolis: {
    id: 'metropolis', num: '06', act: 'frontier',
    name: 'Neon Cyber-Metropolis', shortName: 'METROPOLIS', subtitle: 'Sector 06 Data Haven Highway',
    biome: 'Cyberpunk Skyway & Neon Grid',
    color: '#06b6d4', border: '#0891b2', bg: '#0e131d',
    topology: 'Multi-Lane Skyway & Express Overpass',
    hazardDesc: 'EMP Security Terminals (3.5s Stun + Total Shield Strip)',
    climateDesc: 'Overclocked Grid: +15 MW Grid Power capacity, Commander Skills charge +15% faster.',
    breachWave: 6, uniqueMonster: 'cyber_leecher',
    spawnLabels: { gate0: 'HIGHWAY', gate1: 'EXPRESS' },
    particle: { color: 'rgba(34,211,238,0.4)', dirY: -1, speed: 22 },
    wp0: [[0, 2], [6, 2], [6, 6], [2, 6], [2, 8], [13, 8], [13, 5], [9, 5], [9, 2], [15, 2]],
    wp1: [[0, 2], [6, 2], [9, 2], [15, 2]],
    start0: { x: -TILE * 0.6, y: 2 * TILE + TILE / 2 },
    start1: { x: -TILE * 0.6, y: 2 * TILE + TILE / 2 },
    base: { x: 15 * TILE + TILE / 2, y: 2 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 7, r: 4, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 11, r: 4, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 4, r: 4, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'emp_terminal', name: 'EMP TERMINAL', color: '#22d3ee', c: 4, row: 3, r: 16, hp: 60, dead: false },
      { id: 2, type: 'emp_terminal', name: 'EMP TERMINAL', color: '#22d3ee', c: 11, row: 6, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [16, 20, 28], road: [24, 28, 38], curb: '#06b6d4', lane: 'rgba(34,211,238,0.7)', accent: '#06b6d4' }
  },
  abyssal: {
    id: 'abyssal', num: '07', act: 'frontier',
    name: 'Abyssal Trench', shortName: 'ABYSSAL', subtitle: 'Deep Oceanic Geothermal Rift',
    biome: 'Bioluminescent Abyss & Thermal Reef',
    color: '#2dd4bf', border: '#0d9488', bg: '#08141e',
    topology: 'Submerged Trench Chasm (Aquatic Labyrinth)',
    hazardDesc: 'Hydrothermal Geysers (300 Dmg + 2.0s Knockup + Slow Puddles)',
    climateDesc: 'Depth Pressure: Enemies +10% base armor; Tesla jumps +2 targets and deals +25% dmg.',
    breachWave: 5, uniqueMonster: 'tide_carapace',
    spawnLabels: { gate0: 'TRENCH', gate1: 'RIFT' },
    particle: { color: 'rgba(45,212,191,0.45)', dirY: -1.2, speed: 16 },
    wp0: [[0, 5], [3, 5], [3, 1], [7, 1], [7, 7], [11, 7], [11, 3], [14, 3], [14, 6], [15, 6]],
    wp1: [[0, 5], [5, 5], [5, 8], [11, 8], [11, 3], [14, 3], [14, 6], [15, 6]],
    start0: { x: -TILE * 0.6, y: 5 * TILE + TILE / 2 },
    start1: { x: -TILE * 0.6, y: 5 * TILE + TILE / 2 },
    base: { x: 15 * TILE + TILE / 2, y: 6 * TILE + TILE / 2 },
    leylines: {
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 9, r: 4, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 12, r: 4, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 4, r: 3, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' }
    },
    hazards: [
      { id: 1, type: 'hydro_geyser', name: 'HYDRO GEYSER', color: '#2dd4bf', c: 5, row: 3, r: 16, hp: 60, dead: false },
      { id: 2, type: 'hydro_geyser', name: 'HYDRO GEYSER', color: '#2dd4bf', c: 9, row: 5, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [10, 22, 32], road: [18, 34, 46], curb: '#0d9488', lane: 'rgba(45,212,191,0.6)', accent: '#2dd4bf' }
  },
  // === CRUCIBLE ACT: EXPANSION SECTORS 08-12 ===
  caldera: {
    id: 'caldera', num: '08', act: 'crucible',
    name: 'Obsidian Caldera', shortName: 'CALDERA', subtitle: 'Intersecting Magma Crossroads',
    biome: 'Volcanic Glass & Ash Basins',
    color: '#ef4444', border: '#b91c1c', bg: '#1a0e0e',
    topology: 'Figure-8 Crossroads (Central X-Convergence at [7,4])',
    hazardDesc: 'Magma Vent Cores (380 Plasma AoE + Burning Lava Ash)',
    climateDesc: 'Caldera Surge: Plasma explosions +15% splash radius; crossroads invite Crossfire Pins.',
    breachWave: 3, uniqueMonster: 'magma_elemental',
    spawnLabels: { gate0: 'NORTH-W', gate1: 'SOUTH-W' },
    particle: { color: 'rgba(239,68,68,0.42)', dirY: -1.4, speed: 22 },
    wp0: [[0, 2], [7, 2], [7, 7], [12, 7], [12, 4], [15, 4]],
    wp1: [[0, 7], [4, 7], [4, 4], [12, 4], [15, 4]],
    start0: { x: -TILE * 0.6, y: 2 * TILE + TILE / 2 },
    start1: { x: -TILE * 0.6, y: 7 * TILE + TILE / 2 },
    base: { x: 15 * TILE + TILE / 2, y: 4 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 5, r: 5, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 9, r: 2, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 2, r: 5, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'magma_vent', name: 'MAGMA VENT', color: '#ef4444', c: 6, row: 3, r: 16, hp: 60, dead: false },
      { id: 2, type: 'magma_vent', name: 'MAGMA VENT', color: '#ef4444', c: 10, row: 6, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [34, 18, 18], road: [52, 28, 28], curb: '#b91c1c', lane: 'rgba(239,68,68,0.55)', accent: '#ef4444' }
  },
  solaris: {
    id: 'solaris', num: '09', act: 'crucible',
    name: 'Solaris Mirror Array', shortName: 'SOLARIS', subtitle: 'Orbital Lens Calibration Deck',
    biome: 'Refractive Quartz & Helios Glass',
    color: '#fde047', border: '#ca8a04', bg: '#161622',
    topology: 'Twin Optical Wing Corridors Flanking Center Island',
    hazardDesc: 'Prism Obelisks (4-Way Optical Laser Volley + Brittle Refract)',
    climateDesc: 'Solar Focusing: Photon Prisms gain +1 max bounce capacity and +15% crystal refract dmg.',
    dualFront: true, breachWave: 1, uniqueMonster: 'mirror_sentinel',
    spawnLabels: { gate0: 'UPPER', gate1: 'LOWER' },
    particle: { color: 'rgba(253,224,71,0.38)', dirY: 0.3, speed: 14 },
    wp0: [[0, 1], [13, 1], [13, 4], [15, 4]],
    wp1: [[0, 8], [13, 8], [13, 4], [15, 4]],
    start0: { x: -TILE * 0.6, y: 1 * TILE + TILE / 2 },
    start1: { x: -TILE * 0.6, y: 8 * TILE + TILE / 2 },
    base: { x: 15 * TILE + TILE / 2, y: 4 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 5, r: 4, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 8, r: 4, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 11, r: 4, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'prism_obelisk', name: 'PRISM OBELISK', color: '#fde047', c: 6, row: 2, r: 16, hp: 60, dead: false },
      { id: 2, type: 'prism_obelisk', name: 'PRISM OBELISK', color: '#fde047', c: 6, row: 7, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [28, 28, 42], road: [44, 44, 62], curb: '#eab308', lane: 'rgba(253,224,71,0.6)', accent: '#fde047' }
  },
  cryovault: {
    id: 'cryovault', num: '10', act: 'crucible',
    name: 'Sub-Glacial Reactor', shortName: 'CRYOVAULT', subtitle: 'Cryo-Stasis Coolant Chamber',
    biome: 'Deep Ice Vault & Liquid Helium Pipes',
    color: '#67e8f9', border: '#0891b2', bg: '#091822',
    topology: 'Perimeter Shell Wrap Into Inner Core [8,5]',
    hazardDesc: 'Cryo Nitrogen Tanks (4.0s Deep Freeze + Brittle)',
    climateDesc: 'Absolute Stasis: Ice-Tomb corpses persist +35% longer; frozen targets suffer +20% kinetic dmg.',
    breachWave: 4, uniqueMonster: 'permafrost_titan',
    spawnLabels: { gate0: 'UPPER', gate1: 'LOWER' },
    particle: { color: 'rgba(103,232,249,0.45)', dirY: 1.1, speed: 20 },
    wp0: [[0, 1], [14, 1], [14, 8], [3, 8], [3, 5], [8, 5]],
    wp1: [[0, 8], [3, 8], [3, 5], [8, 5]],
    start0: { x: -TILE * 0.6, y: 1 * TILE + TILE / 2 },
    start1: { x: -TILE * 0.6, y: 8 * TILE + TILE / 2 },
    base: { x: 8 * TILE + TILE / 2, y: 5 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 6, r: 3, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 10, r: 4, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 6, r: 7, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'cryo_tank', name: 'CRYO NITROGEN TANK', color: '#67e8f9', c: 11, row: 2, r: 16, hp: 60, dead: false },
      { id: 2, type: 'cryo_tank', name: 'CRYO NITROGEN TANK', color: '#67e8f9', c: 5, row: 6, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [12, 30, 44], road: [24, 52, 70], curb: '#22d3ee', lane: 'rgba(103,232,249,0.6)', accent: '#67e8f9' }
  },
  nexus: {
    id: 'nexus', num: '11', act: 'crucible',
    name: 'Rift Pincer Nexus', shortName: 'NEXUS', subtitle: 'Bilateral Warp Gate Arena',
    biome: 'Dimensional Void Crystals & Warp Slate',
    color: '#c084fc', border: '#9333ea', bg: '#120d1e',
    topology: 'East-West Opposing Pincer Assault on Center Citadel',
    hazardDesc: 'Chrono Stasis Pylons (3.0s Time Freeze + Path Pushback)',
    climateDesc: 'Temporal Shear: Dual-wing flanking triggers frequent Crossfire angles on center citadel.',
    dualFront: true, breachWave: 1, uniqueMonster: 'rift_conduit',
    spawnLabels: { gate0: 'WEST RIFT', gate1: 'EAST RIFT' },
    particle: { color: 'rgba(192,132,252,0.42)', dirY: -0.6, speed: 14 },
    wp0: [[0, 4], [3, 4], [3, 2], [6, 2], [6, 4], [8, 4]],
    wp1: [[15, 5], [12, 5], [12, 7], [9, 7], [9, 4], [8, 4]],
    start0: { x: -TILE * 0.6, y: 4 * TILE + TILE / 2 },
    start1: { x: W + TILE * 0.6, y: 5 * TILE + TILE / 2 },
    base: { x: 8 * TILE + TILE / 2, y: 4 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 4, r: 5, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 8, r: 2, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 11, r: 3, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'chrono_pylon', name: 'CHRONO PYLON', color: '#c084fc', c: 5, row: 5, r: 16, hp: 60, dead: false },
      { id: 2, type: 'chrono_pylon', name: 'CHRONO PYLON', color: '#c084fc', c: 10, row: 6, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [22, 16, 36], road: [38, 28, 56], curb: '#a855f7', lane: 'rgba(192,132,252,0.6)', accent: '#c084fc' }
  },
  necropolis: {
    id: 'necropolis', num: '12', act: 'crucible',
    name: 'Bio-Crypt Catacombs', shortName: 'NECROPOLIS', subtitle: 'Sunken Charnel Ossuary',
    biome: 'Cursed Granite & Ossuary Dust',
    color: '#94a3b8', border: '#475569', bg: '#111519',
    topology: 'Compact Choke Crypts + North Vault Breach',
    hazardDesc: 'Volatile Spore Pods (Confusion + Armor Shred)',
    climateDesc: 'Necrotic Miasma: Fallen corpses linger +4.0s longer; Corpse Shrapnel radius +20%.',
    breachWave: 5, uniqueMonster: 'bone_weaver',
    spawnLabels: { gate0: 'CRYPT', gate1: 'VAULT' },
    particle: { color: 'rgba(148,163,184,0.35)', dirY: -0.4, speed: 10 },
    wp0: [[0, 2], [3, 2], [3, 7], [6, 7], [6, 2], [9, 2], [9, 7], [13, 7], [13, 4], [15, 4]],
    wp1: [[6, 0], [6, 2], [9, 2], [9, 7], [13, 7], [13, 4], [15, 4]],
    start0: { x: -TILE * 0.6, y: 2 * TILE + TILE / 2 },
    start1: { x: 6 * TILE + TILE / 2, y: -TILE * 0.6 },
    base: { x: 15 * TILE + TILE / 2, y: 4 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 4, r: 4, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 7, r: 5, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 11, r: 5, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'spore_pod', name: 'SPORE POD', color: '#a3e635', c: 4, row: 5, r: 16, hp: 60, dead: false },
      { id: 2, type: 'spore_pod', name: 'SPORE POD', color: '#a3e635', c: 11, row: 3, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [22, 26, 30], road: [36, 40, 46], curb: '#64748b', lane: 'rgba(148,163,184,0.55)', accent: '#94a3b8' }
  },
  // === OMEGA ACT: EXPANSION SECTORS 13-17 ===
  pulsar: {
    id: 'pulsar', num: '13', act: 'omega',
    name: 'Pulsar Rail-Yard', shortName: 'PULSAR', subtitle: 'Maglev High-Voltage Depot',
    biome: 'Magnetic Rails & Arc Conduits',
    color: '#0ea5e9', border: '#0369a1', bg: '#09101c',
    topology: 'Dual Maglev Express Lanes With Cross-Bridge Hub',
    hazardDesc: 'EMP Terminals (3.5s Stun + Shield Wipe)',
    climateDesc: 'Maglev Induction: +10 MW Grid Capacity & +30% Grid Spillover Arc damage.',
    dualFront: true, breachWave: 1, uniqueMonster: 'volt_sprinter',
    spawnLabels: { gate0: 'TRACK A', gate1: 'TRACK B' },
    particle: { color: 'rgba(14,165,233,0.42)', dirY: -1.3, speed: 26 },
    wp0: [[0, 2], [11, 2], [11, 5], [15, 5]],
    wp1: [[0, 8], [8, 8], [8, 5], [15, 5]],
    start0: { x: -TILE * 0.6, y: 2 * TILE + TILE / 2 },
    start1: { x: -TILE * 0.6, y: 8 * TILE + TILE / 2 },
    base: { x: 15 * TILE + TILE / 2, y: 5 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 5, r: 4, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 9, r: 4, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 4, r: 6, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'emp_terminal', name: 'EMP TERMINAL', color: '#22d3ee', c: 7, row: 3, r: 16, hp: 60, dead: false },
      { id: 2, type: 'emp_terminal', name: 'EMP TERMINAL', color: '#22d3ee', c: 6, row: 7, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [14, 22, 36], road: [24, 34, 52], curb: '#0284c7', lane: 'rgba(56,189,248,0.65)', accent: '#0ea5e9' }
  },
  verdigris: {
    id: 'verdigris', num: '14', act: 'omega',
    name: 'Verdigris Overgrowth', shortName: 'VERDIGRIS', subtitle: 'Botanical Reactor Ruins',
    biome: 'Overgrown Ruins & Luminescent Moss',
    color: '#22c55e', border: '#15803d', bg: '#0d1a12',
    topology: 'Verdant S-Curve + Upper Root Canopy Shortcut',
    hazardDesc: 'Volatile Spore Pods (2.5s Reverse + Acid Erosion)',
    climateDesc: 'Living Canopy: Barricades recover +15 HP/s automatically & soil zones last +30% longer.',
    breachWave: 5, uniqueMonster: 'briar_behemoth',
    spawnLabels: { gate0: 'GROVE', gate1: 'CANOPY' },
    particle: { color: 'rgba(34,197,94,0.4)', dirY: -0.7, speed: 14 },
    wp0: [[0, 6], [4, 6], [4, 2], [9, 2], [9, 7], [13, 7], [13, 3], [15, 3]],
    wp1: [[0, 2], [4, 2], [9, 2], [9, 7], [13, 7], [13, 3], [15, 3]],
    start0: { x: -TILE * 0.6, y: 6 * TILE + TILE / 2 },
    start1: { x: -TILE * 0.6, y: 2 * TILE + TILE / 2 },
    base: { x: 15 * TILE + TILE / 2, y: 3 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 6, r: 4, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 11, r: 4, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 2, r: 4, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'spore_pod', name: 'SPORE POD', color: '#22c55e', c: 7, row: 5, r: 16, hp: 60, dead: false },
      { id: 2, type: 'spore_pod', name: 'SPORE POD', color: '#22c55e', c: 11, row: 5, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [16, 32, 22], road: [28, 48, 34], curb: '#16a34a', lane: 'rgba(34,197,94,0.6)', accent: '#22c55e' }
  },
  magnetar: {
    id: 'magnetar', num: '15', act: 'omega',
    name: 'Magnetar Observatory', shortName: 'MAGNETAR', subtitle: 'Polar Gauss Dish Array',
    biome: 'Ferrite Alloy & Ionized Fields',
    color: '#f59e0b', border: '#b45309', bg: '#161310',
    topology: 'North-South Polar Convergence Into East Funnel',
    hazardDesc: 'Overcharged Tesla Pylons (Chain Lightning + Shield Drain)',
    climateDesc: 'Ferrite Vortex: Overkill Debris seek radius +35% & Tesla surges amplify stun +25%.',
    dualFront: true, breachWave: 1, uniqueMonster: 'flux_polaris',
    spawnLabels: { gate0: 'N-POLE', gate1: 'S-POLE' },
    particle: { color: 'rgba(245,158,11,0.4)', dirY: -0.9, speed: 20 },
    wp0: [[7, 0], [7, 2], [2, 2], [2, 7], [12, 7], [12, 4], [15, 4]],
    wp1: [[7, 9], [7, 7], [12, 7], [12, 4], [15, 4]],
    start0: { x: 7 * TILE + TILE / 2, y: -TILE * 0.6 },
    start1: { x: 7 * TILE + TILE / 2, y: H + TILE * 0.6 },
    base: { x: 15 * TILE + TILE / 2, y: 4 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 5, r: 4, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 9, r: 4, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 4, r: 5, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'tesla_pylon', name: 'TESLA PYLON', color: '#facc15', c: 8, row: 5, r: 16, hp: 60, dead: false },
      { id: 2, type: 'tesla_pylon', name: 'TESLA PYLON', color: '#facc15', c: 10, row: 3, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [30, 26, 20], road: [46, 40, 32], curb: '#d97706', lane: 'rgba(245,158,11,0.6)', accent: '#f59e0b' }
  },
  fracture: {
    id: 'fracture', num: '16', act: 'omega',
    name: 'Chronos Fracture', shortName: 'FRACTURE', subtitle: 'Split Timeline Rift',
    biome: 'Fractured Spacetime Crystal & Onyx',
    color: '#f472b6', border: '#db2777', bg: '#180d18',
    topology: 'Outer U-Detour vs Hazardous Inner Bypass (Wave 4+)',
    hazardDesc: 'Chrono Pylons (3.0s Temporal Stasis + Path Rewind)',
    climateDesc: 'Temporal Fracture: Barricades gain +50% Max HP to seal the dangerous central shortcut.',
    breachWave: 4, uniqueMonster: 'paradox_skipper',
    spawnLabels: { gate0: 'TIMELINE', gate1: 'SHORTCUT' },
    particle: { color: 'rgba(244,114,182,0.42)', dirY: -0.5, speed: 15 },
    wp0: [[0, 2], [2, 2], [2, 8], [13, 8], [13, 2], [15, 2]],
    wp1: [[0, 2], [6, 2], [6, 4], [10, 4], [10, 2], [15, 2]],
    start0: { x: -TILE * 0.6, y: 2 * TILE + TILE / 2 },
    start1: { x: -TILE * 0.6, y: 2 * TILE + TILE / 2 },
    base: { x: 15 * TILE + TILE / 2, y: 2 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 8, r: 2, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 4, r: 5, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 11, r: 6, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'chrono_pylon', name: 'CHRONO PYLON', color: '#f472b6', c: 5, row: 3, r: 16, hp: 60, dead: false },
      { id: 2, type: 'chrono_pylon', name: 'CHRONO PYLON', color: '#f472b6', c: 11, row: 3, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [32, 18, 34], road: [48, 28, 52], curb: '#db2777', lane: 'rgba(244,114,182,0.6)', accent: '#f472b6' }
  },
  citadel: {
    id: 'citadel', num: '17', act: 'omega',
    name: 'Obsidian Citadel', shortName: 'CITADEL', subtitle: 'Apex Sanctum Stronghold',
    biome: 'Obsidian Bastion & Crimson Plasma',
    color: '#fb7185', border: '#e11d48', bg: '#160910',
    topology: 'Twin-Angle Siege Bastion (West & South Assault)',
    hazardDesc: 'Magma Vent Cores (380 Plasma AoE + Burning Lava Ash)',
    climateDesc: 'Crucible Apex: +5 Bonus Cores on Victory & +20% Gold from Cross-Axiom / Grand Apex chains.',
    dualFront: true, breachWave: 2, uniqueMonster: 'obsidian_warden',
    spawnLabels: { gate0: 'WEST SIEGE', gate1: 'SOUTH SIEGE' },
    particle: { color: 'rgba(251,113,133,0.45)', dirY: -1.1, speed: 20 },
    wp0: [[0, 5], [4, 5], [4, 2], [10, 2], [10, 5], [15, 5]],
    wp1: [[7, 9], [7, 7], [10, 7], [10, 5], [15, 5]],
    start0: { x: -TILE * 0.6, y: 5 * TILE + TILE / 2 },
    start1: { x: 7 * TILE + TILE / 2, y: H + TILE * 0.6 },
    base: { x: 15 * TILE + TILE / 2, y: 5 * TILE + TILE / 2 },
    leylines: {
      accelerator: { id: 'accelerator', name: 'Hyper-Accelerator', c: 7, r: 4, color: '#fbbf24', aura: 'rgba(251,191,36,0.22)', desc: '+45% Attack Speed to tower deployed here.' },
      sensor: { id: 'sensor', name: 'Sensor Relay', c: 8, r: 3, color: '#38bdf8', aura: 'rgba(56,189,248,0.22)', desc: '+2.5 Range and permanent Stealth true-sight.' },
      catalyst: { id: 'catalyst', name: 'Catalyst Node', c: 6, r: 5, color: '#c084fc', aura: 'rgba(192,132,252,0.22)', desc: '+50% debuff potency and doubled effect durations.' }
    },
    hazards: [
      { id: 1, type: 'magma_vent', name: 'MAGMA VENT', color: '#fb7185', c: 5, row: 6, r: 16, hp: 60, dead: false },
      { id: 2, type: 'magma_vent', name: 'MAGMA VENT', color: '#fb7185', c: 12, row: 4, r: 16, hp: 60, dead: false }
    ],
    palette: { ground: [30, 14, 20], road: [48, 22, 32], curb: '#e11d48', lane: 'rgba(251,113,133,0.6)', accent: '#fb7185' }
  }
};

const pathTile = Array.from({ length: ROWS }, () => Array(COLS).fill(false));
let WP_TILES = [];
const PATH = [];
const SEG = [];
let PLEN = 0;
let WP_BREACH = [];
const PATH_BREACH = [];
const SEG_BREACH = [];
let PLEN_BREACH = 0;
const BASE_PT = { x: 0, y: 0 };
const SPAWN_PT = { x: 0, y: 0 };
const LEYLINE_NODES = {};

function loadSector(sectorId) {
  const sec = MAP_SECTORS[sectorId] || MAP_SECTORS.foundry;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) pathTile[r][c] = false;

  WP_TILES = sec.wp0;
  PATH.length = 0;
  PATH.push(sec.start0);
  for (const [c, r] of WP_TILES) PATH.push({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 });
  for (let i = 0; i < WP_TILES.length - 1; i++) {
    const [c1, r1] = WP_TILES[i], [c2, r2] = WP_TILES[i + 1];
    const dc = Math.sign(c2 - c1), dr = Math.sign(r2 - r1);
    let c = c1, r = r1; pathTile[r][c] = true;
    while (c !== c2 || r !== r2) { c += dc; r += dr; pathTile[r][c] = true; }
  }
  SEG.length = 0; PLEN = 0;
  for (let i = 0; i < PATH.length - 1; i++) {
    const a = PATH[i], b = PATH[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
    SEG.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, len, start: PLEN, ang: Math.atan2(b.y - a.y, b.x - a.x) });
    PLEN += len;
  }

  WP_BREACH = sec.wp1 || [];
  PATH_BREACH.length = 0;
  SEG_BREACH.length = 0;
  PLEN_BREACH = 0;
  if (WP_BREACH.length > 0) {
    PATH_BREACH.push(sec.start1);
    for (const [c, r] of WP_BREACH) PATH_BREACH.push({ x: c * TILE + TILE / 2, y: r * TILE + TILE / 2 });
    for (let i = 0; i < WP_BREACH.length - 1; i++) {
      const [c1, r1] = WP_BREACH[i], [c2, r2] = WP_BREACH[i + 1];
      const dc = Math.sign(c2 - c1), dr = Math.sign(r2 - r1);
      let c = c1, r = r1; pathTile[r][c] = true;
      while (c !== c2 || r !== r2) { c += dc; r += dr; pathTile[r][c] = true; }
    }
    for (let i = 0; i < PATH_BREACH.length - 1; i++) {
      const a = PATH_BREACH[i], b = PATH_BREACH[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
      SEG_BREACH.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, len, start: PLEN_BREACH, ang: Math.atan2(b.y - a.y, b.x - a.x) });
      PLEN_BREACH += len;
    }
  }

  BASE_PT.x = sec.base.x; BASE_PT.y = sec.base.y;
  SPAWN_PT.x = sec.start0.x <= 0 ? TILE * 0.5 : sec.start0.x;
  SPAWN_PT.y = sec.start0.y <= 0 ? TILE * 0.5 : sec.start0.y;

  for (const k in LEYLINE_NODES) delete LEYLINE_NODES[k];
  Object.assign(LEYLINE_NODES, sec.leylines);
}

loadSector('foundry');

function posAt(d, hint, pathId) {
  const segs = (pathId === 1 && SEG_BREACH.length > 0) ? SEG_BREACH : SEG;
  let i = hint || 0; if (d < 0) d = 0;
  while (i < segs.length - 1 && d >= segs[i].start + segs[i].len) i++;
  const s = segs[i], t = clamp((d - s.start) / s.len, 0, 1);
  return { x: s.x1 + (s.x2 - s.x1) * t, y: s.y1 + (s.y2 - s.y1) * t, ang: s.ang, seg: i };
}

/* ============================================================
   DEFINITIONS
   ============================================================ */
const TD = {
  gatling: {
    id: 'gatling', name: 'Gatling Turret', color: '#22d3ee', cost: 50, key: '1', role: 'Rapid fire / Physical', power: [2, 3, 4],
    tip: 'Cheap, relentless single-target fire. Armor blunts physical damage, pair with Plasma (shreds armor) and Cryo (brittle = +damage taken).',
    tiers: [
      { dmg: 6, rate: 5.0, range: 2.8, upg: 0, power: 2 },
      { dmg: 11, rate: 7.5, range: 3.0, upg: 65, power: 3 }
    ],
    branches: {
      A: { branch: 'A', name: 'Overdrive Minigun', role: 'Accelerating Fire', color: '#38bdf8', dmg: 13, rate: 9, maxRate: 15, range: 3.2, upg: 135, power: 4, tip: 'Heat ramps rate up to 15/s on focused targets.' },
      B: { branch: 'B', name: 'Flak Cannon', role: 'Burst Shrapnel AoE', color: '#0ea5e9', dmg: 38, rate: 3.2, range: 3.5, flakRadius: 1.4, shrapnel: 5, upg: 135, power: 4, tip: 'Proximity flak bursts tear into clusters of light enemies.' }
    }
  },
  plasma: {
    id: 'plasma', name: 'Plasma Cannon', color: '#fb923c', cost: 95, key: '2', role: 'Splash / Armor shred', power: [5, 7, 9],
    tip: 'Slow AoE shells ignore armor and permanently shred it, so Gatlings and Railguns hit Brutes far harder afterward. Crushes Swarms.',
    tiers: [
      { dmg: 48, rate: 0.85, range: 2.7, splash: 1.2, shred: 0.15, upg: 0, power: 5 },
      { dmg: 85, rate: 0.95, range: 3.0, splash: 1.4, shred: 0.22, upg: 95, power: 7 }
    ],
    branches: {
      A: { branch: 'A', name: 'Nova Mortar', role: 'Nuclear Radiation', color: '#f97316', dmg: 155, rate: 0.55, range: 3.6, splash: 1.7, shred: 0.30, radDur: 4.5, radDps: 32, upg: 180, power: 9, tip: 'Nuclear blast leaves radioactive pool burning and shredding enemies.' },
      B: { branch: 'B', name: 'Acid Melter', role: 'Corrosive Beam', color: '#ea580c', dmg: 24, rate: 4.8, range: 3.2, splash: 0.8, shred: 0.40, acidAmp: 0.25, upg: 170, power: 9, tip: 'Rapid acid spray melts armor to 0 and amplifies all damage taken.' }
    }
  },
  cryo: {
    id: 'cryo', name: 'Cryo Emitter', color: '#60a5fa', cost: 80, key: '3', role: 'Slow / Brittle', power: [4, 5, 7],
    tip: 'Pulses slow enemies 40% and make them brittle (+20% damage from everything). Tier III pulses periodically freeze enemies (bosses are immune).',
    tiers: [
      { dmg: 4, rate: 0.9, range: 2.6, slow: 0.4, brittle: 0.2, freeze: 0, upg: 0, power: 4 },
      { dmg: 7, rate: 1.1, range: 2.9, slow: 0.48, brittle: 0.25, freeze: 0, upg: 75, power: 5 }
    ],
    branches: {
      A: { branch: 'A', name: 'Absolute Zero', role: 'Deep Freeze Shatter', color: '#93c5fd', dmg: 16, rate: 0.8, range: 3.2, slow: 0.55, brittle: 0.40, freezeDur: 2.4, shatter: true, upg: 140, power: 7, tip: 'Radial blast freezes all targets solid. Frozen units shatter on death.' },
      B: { branch: 'B', name: 'Vortex Siphon', role: 'Gravity Anomaly', color: '#3b82f6', dmg: 18, rate: 1.4, range: 3.0, slow: 0.45, brittle: 0.25, pullDist: 32, upg: 140, power: 7, tip: 'Gravitational pulse pulls enemies backwards toward the center.' }
    }
  },
  tesla: {
    id: 'tesla', name: 'Tesla Coil', color: '#facc15', cost: 120, key: '4', role: 'Chain lightning / Energy', power: [6, 8, 10],
    tip: 'Lightning chains across up to 4 enemies. Energy damage ignores armor and deals bonus damage to shields, the answer to shielded waves and bosses.',
    tiers: [
      { dmg: 22, rate: 1.5, range: 2.6, targets: 2, sm: 1.75, upg: 0, power: 6 },
      { dmg: 34, rate: 1.65, range: 2.9, targets: 3, sm: 2.0, upg: 105, power: 8 }
    ],
    branches: {
      A: { branch: 'A', name: 'Grid Overcharger', role: 'Pylon Buff Conduit', color: '#eab308', dmg: 44, rate: 1.85, range: 3.3, targets: 5, sm: 2.2, buffAura: 0.35, upg: 190, power: 10, tip: 'Chains lightning and grants +35% attack speed to adjacent friendly towers.' },
      B: { branch: 'B', name: 'EMP Disrupter', role: 'Shield Stripper / Stun', color: '#ca8a04', dmg: 58, rate: 1.3, range: 3.1, targets: 4, sm: 3.0, empStun: 1.6, stripShield: true, upg: 190, power: 10, tip: 'Instantly overloads enemy shields and disables healer/boss abilities.' }
    }
  },
  rail: {
    id: 'rail', name: 'Railgun Sniper', color: '#e11d48', cost: 180, key: '5', role: 'Pierce / Crit / Long range', power: [8, 11, 14],
    tip: 'Enormous range and critical hits; the slug pierces every enemy in a straight line. Place it on long straights to rake whole columns of Brutes.',
    tiers: [
      { dmg: 110, rate: 0.38, range: 5.5, crit: 0.2, cm: 2.5, pierce: 3, upg: 0, power: 8 },
      { dmg: 195, rate: 0.42, range: 6.5, crit: 0.25, cm: 2.5, pierce: 4, upg: 155, power: 11 }
    ],
    branches: {
      A: { branch: 'A', name: 'Orbital Lance', role: 'Continuous Thermal Beam', color: '#f43f5e', dmg: 55, rate: 2.2, range: 8.0, pierce: 6, beam: true, crit: 0.2, cm: 1.8, upg: 260, power: 14, tip: 'Sustained thermal laser cuts through up to 6 enemies simultaneously.' },
      B: { branch: 'B', name: 'Executioner', role: 'Anti-Boss Heavy Slug', color: '#be123c', dmg: 380, rate: 0.33, range: 8.5, crit: 0.35, cm: 3.2, pierce: 4, execThresh: 0.20, upg: 270, power: 14, tip: 'Hyper-kinetic round executes non-boss enemies under 20% HP instantly.' }
    }
  },
  relay: {
    id: 'relay', name: 'Fission Relay', color: '#10b981', cost: 85, key: '6', role: 'Infrastructure / +25 MW', power: [0, 0, 0],
    tip: 'Auxiliary fission sub-reactor providing +25 MW to the grid. Click an active relay to trigger Sector Overdrive (+75% Fire Rate nearby).',
    tiers: [
      { dmg: 0, rate: 0, range: 2.2, upg: 0, powerSupply: 25, power: 0 },
      { dmg: 0, rate: 0, range: 2.5, upg: 75, powerSupply: 40, power: 0 }
    ],
    branches: {
      A: { branch: 'A', name: 'Fusion Reactor', role: '+65 MW Clean Power', color: '#059669', dmg: 0, rate: 0, range: 2.8, upg: 135, powerSupply: 65, power: 0, tip: 'Advanced fusion core providing massive clean power (+65 MW capacity).' },
      B: { branch: 'B', name: 'Overcharge Pylon', role: 'Surge Emitter / +40 MW', color: '#34d399', dmg: 0, rate: 0, range: 3.0, upg: 135, powerSupply: 40, power: 0, overdriveBoost: 1.0, tip: 'Amplifies Sector Overdrive to +100% Fire Rate for nearby defenses.' }
    }
  },
  fusion_hellfire: {
    id: 'fusion_hellfire', name: 'Hellfire Rotary Cannon', color: '#f97316', cost: 180, role: 'Inferno Autocannon / Hybrid', power: [12, 16, 20], isFusion: true,
    tip: 'Super-weapon fusion of Gatling and Plasma. High-caliber explosive rounds shred armor and ignite ground into lasting thermite magma.',
    tiers: [
      { dmg: 28, pDmg: 28, rate: 9.0, range: 3.5, splash: 1.4, shred: 0.40, magmaDur: 3.5, magmaDps: 35, upg: 0, power: 12 }
    ],
    branches: {}
  },
  fusion_deathray: {
    id: 'fusion_deathray', name: 'Death-Ray Discharger', color: '#38bdf8', cost: 220, role: 'Piercing Ion Lance / Energy', power: [16, 20, 24], isFusion: true,
    tip: 'Super-weapon fusion of Railgun and Tesla. High-density piercing laser cuts entire screen and violently chains lightning to nearby foes.',
    tiers: [
      { dmg: 280, rate: 0.65, range: 9.0, pierce: 99, chainDmg: 120, chains: 5, stun: 1.2, upg: 0, power: 16 }
    ],
    branches: {}
  },
  fusion_zero: {
    id: 'fusion_zero', name: 'Absolute Zero Core', color: '#06b6d4', cost: 160, role: 'Cryogenic Stasis / Sub-Reactor', power: [0, 0, 0], isFusion: true,
    tip: 'Super-weapon fusion of Cryo and Relay. Provides +50 MW clean power. Emits continuous blizzard and periodically triggers screen-wide Time-Stop freeze.',
    tiers: [
      { dmg: 0, rate: 0, range: 3.6, slow: 0.65, brittle: 0.35, pulseInterval: 12.0, pulseFreeze: 3.5, pulseDmg: 200, powerSupply: 50, upg: 0, power: 0 }
    ],
    branches: {}
  },
  fusion_antimatter: {
    id: 'fusion_antimatter', name: 'Antimatter Obliterator', color: '#818cf8', cost: 240, role: 'Singularity Cannon / Heavy Siege', power: [18, 22, 26], isFusion: true,
    tip: 'Super-weapon fusion of Plasma and Railgun. Launches a gravitational singularity orb that pulls in enemies, executes under 25% HP, and implodes.',
    tiers: [
      { dmg: 500, rate: 0.38, range: 6.8, splash: 2.2, pullRadius: 2.5, execThresh: 0.25, upg: 0, power: 18 }
    ],
    branches: {}
  }
};
// Backward compatibility fallback for tier 2
for (const k of Object.keys(TD)) {
  if (TD[k].branches && TD[k].branches.A) TD[k].tiers[2] = TD[k].branches.A;
}

function getTierData(t) {
  const def = TD[t.type];
  if (!def) return { dmg: 0, rate: 0, range: 2.5 };
  let base;
  if (t.branch && def.branches && def.branches[t.branch]) base = def.branches[t.branch];
  else base = (def.tiers && (def.tiers[t.tier] || def.tiers[0])) || { dmg: 0, rate: 0, range: 2.5 };
  if (typeof hasRelic === 'function' && hasRelic('tungsten_ricochet') && base.range) {
    return { ...base, range: base.range * 0.8 };
  }
  return base;
}

const TKEYS = ['gatling', 'plasma', 'cryo', 'tesla', 'rail', 'relay'];
const PRIOS = [['first', 'First'], ['last', 'Last'], ['strongest', 'Strongest'], ['weakest', 'Weakest']];

/* ============================================================
   SUPER-WEAPON FUSION PROTOCOLS (4.0)
   ============================================================ */
const FUSION_RECIPES = [
  { id: 'fusion_hellfire', towerA: 'gatling', towerB: 'plasma', name: 'Hellfire Rotary Cannon', cost: 180, color: '#f97316', desc: 'Gatling + Plasma: Peluru plasma berapi menghujani musuh dan membakar tanah menjadi lahar panas.' },
  { id: 'fusion_deathray', towerA: 'rail', towerB: 'tesla', name: 'Death-Ray Discharger', cost: 220, color: '#38bdf8', desc: 'Railgun + Tesla: Laser penembus layar penuh yang memancarkan kilatan petir ionik simultan.' },
  { id: 'fusion_zero', towerA: 'cryo', towerB: 'relay', name: 'Absolute Zero Core', cost: 160, color: '#06b6d4', desc: 'Cryo + Relay: Generator permafrost +50 MW yang secara periodik menghentikan waktu musuh (Global Freeze).' },
  { id: 'fusion_antimatter', towerA: 'plasma', towerB: 'rail', name: 'Antimatter Obliterator', cost: 240, color: '#818cf8', desc: 'Plasma + Railgun: Peluru singularitas gravitasi yang menyedot musuh dan mengeksekusi HP di bawah 25%.' }
];

/* ============================================================
   CURSED BLACK MARKET PROTOCOLS (4.0)
   ============================================================ */
const CURSED_PROTOCOLS = {
  blood_pact: {
    id: 'blood_pact',
    name: 'Blood-Pact Nanites',
    icon: 'target',
    color: '#f43f5e',
    buff: '+200% Gold & +100% Nanite Cores earned.',
    penalty: 'Citadel Lives locked at 1 HP (Single leak = Instant Loss!).',
    desc: 'Semua perolehan Gold dan Cores berlipat ganda, namun nyawa markas dikunci permanen pada 1. Satu kebocoran musuh berarti tamat.'
  },
  glass_singularity: {
    id: 'glass_singularity',
    name: 'Glass Singularity',
    icon: 'spark',
    color: '#a855f7',
    buff: '+100% Critical Strike Chance & 2x Splash Radius for all towers.',
    penalty: 'Enemy kill detonations EMP-stun friendly towers for 2.0s.',
    desc: 'Setiap tembakan menara kawan dijamin serangan kritis dengan radius ledakan dobel, tetapi musuh yang mati meledak melumpuhkan menara sekitar.'
  },
  tachyon_overclock: {
    id: 'tachyon_overclock',
    name: 'Tachyon Overclock',
    icon: 'ff',
    color: '#38bdf8',
    buff: 'Railguns fire 3.5x faster with Infinite Target Pierce.',
    penalty: 'Every shot that fails to kill a target drains -5 Gold.',
    desc: 'Menara Railgun menembak 3.5x lebih cepat dan menembus musuh tanpa batas, namun setiap tembakan yang luput atau tidak membunuh menguras 5 Gold.'
  },
  entropy_conduit: {
    id: 'entropy_conduit',
    name: 'Entropy Conduit',
    icon: 'bolt',
    color: '#10b981',
    buff: 'Unlimited Power Grid MW capacity & permanent Sector Overdrive.',
    penalty: 'Periodic radiation tiles ignite every 14s, damaging towers.',
    desc: 'Kapasitas Grid Power menjadi tak terbatas dan seluruh menara mendapat Overdrive permanen, tetapi ubin radiasi periodik membakar menara.'
  }
};

/* ============================================================
   LIVE IN-GAME TACTICAL FIELD ANOMALIES (4.0)
   ============================================================ */
const FIELD_ANOMALIES = {
  supply_drop: {
    id: 'supply_drop',
    name: 'Orbital Supply Drop',
    color: '#fbbf24',
    icon: 'coin',
    desc: 'Kargo militer jatuh dari orbit. Hancurkan kargo dalam 18 detik untuk merebut 200 Gold dan chip langka sebelum diserap musuh!'
  },
  ion_thunderstrike: {
    id: 'ion_thunderstrike',
    name: 'Cosmic Ion Thunderstrike',
    color: '#38bdf8',
    icon: 'bolt',
    desc: 'Badai ionik bersiap menyambar. Musuh di dalam reticle menerima 1500 True Damage dan kehilangan seluruh shield; menara kawan lumpuh 3s.'
  },
  smuggler_drone: {
    id: 'smuggler_drone',
    name: 'Wandering Smuggler Drone',
    color: '#c084fc',
    icon: 'tag',
    desc: 'Drone penyelundup melintas di atas arena tempur. Klik drone sebelum kabur untuk membuka Flash-Sale Pasar Gelap!'
  },
  chrono_rift: {
    id: 'chrono_rift',
    name: 'Chrono-Rift Vortex',
    color: '#818cf8',
    icon: 'ff',
    desc: 'Retakan kuantum terbuka di jalur. Musuh yang melintas memiliki 50% peluang dibekukan 3.5s atau dilempar mundur 180px.'
  }
};

/* ============================================================
   REACTIVE HIVEMIND COUNTER-TRAITS (4.0)
   ============================================================ */
const HIVE_COUNTER_TRAITS = {
  reflective: {
    id: 'reflective',
    name: 'Reflective Carapace',
    desc: 'Berevolusi melawan proyektil balistik: 25% peluang memantulkan peluru.',
    color: '#f43f5e',
    thresholdBias: 'phys'
  },
  insulated: {
    id: 'insulated',
    name: 'Thermal Molten Core',
    desc: 'Berevolusi melawan pembekuan Cryo: Kebal beku dan mencairkan es sekutu terdekat.',
    color: '#f97316',
    thresholdBias: 'cryo'
  },
  carbon_weave: {
    id: 'carbon_weave',
    name: 'Insulated Carbon Weave',
    desc: 'Berevolusi melawan serangan energi: Perisai beregenerasi 2x lebih cepat.',
    color: '#38bdf8',
    thresholdBias: 'energy'
  },
  spore_mortar: {
    id: 'spore_mortar',
    name: 'Corrosive Spore Artillery',
    desc: 'Berevolusi melawan klaster menara: Meluncurkan mortir asam melumpuhkan pertahanan.',
    color: '#a3e635',
    thresholdBias: 'cluster'
  }
};

/* ============================================================
   ELEMENTAL REACTION MATRIX (Fase 1)
   ============================================================ */
const ELEMENTAL_REACTIONS = {
  thermal_shock: {
    id: 'thermal_shock', name: 'Thermal Shockwave', combo: 'Cryo + Plasma', color: '#38bdf8',
    desc: 'Instant 250% AoE steam burst that permanently shatters 50% enemy armor.'
  },
  electrolytic: {
    id: 'electrolytic', name: 'Electrolytic Detonation', combo: 'Acid + Tesla', color: '#a3e635',
    desc: 'Lightning violently discharges through all acid-coated units without target cap.'
  },
  thermite: {
    id: 'thermite', name: 'Thermite Incineration', combo: 'Bleed + Radiation', color: '#f97316',
    desc: 'Ignites open physical wounds with radiation, dealing 3.5% Max HP/sec.'
  },
  superconductor: {
    id: 'superconductor', name: 'Superconductor Surge', combo: 'Cryo + Tesla', color: '#fde047',
    desc: 'Electrifying chilled targets triggers an automatic Critical Strike and prolongs stun.'
  }
};

/* ============================================================
   ROGUE-LITE TECH PERKS & SKILLS
   ============================================================ */
const PERKS = {
  superconductor: { id: 'superconductor', name: 'Superconductor', tag: 'TESLA', desc: 'Tesla Coil chains +2 extra enemies and applies Brittle (+25% damage taken).' },
  depleted_uranium: { id: 'depleted_uranium', name: 'Depleted Uranium', tag: 'GATLING', desc: 'Gatling gains +25% armor penetration and inflicts bleeding damage over time.' },
  cryo_shatter: { id: 'cryo_shatter', name: 'Cryo Shatter', tag: 'CRYO', desc: 'Enemies dying while slowed or frozen explode into icy shrapnel hitting nearby foes.' },
  chain_reaction: { id: 'chain_reaction', name: 'Chain Reaction', tag: 'PLASMA', desc: 'Plasma explosions scoring kills trigger a secondary destructive shockwave.' },
  orbital_salvo: { id: 'orbital_salvo', name: 'Orbital Salvo', tag: 'COMMAND', desc: 'Orbital Strike radius +40% and ability cooldown reduced by 35%.' },
  titan_hunter: { id: 'titan_hunter', name: 'Titan Hunter', tag: 'OFFENSE', desc: 'All towers deal +30% bonus damage against Bosses and Armored Brutes.' },
  venture_capital: { id: 'venture_capital', name: 'Venture Capital', tag: 'ECONOMY', desc: 'End-of-wave interest rate boosted to 14% (cap 260 gold).' },
  energy_shield: { id: 'energy_shield', name: 'Emergency Forcefield', tag: 'DEFENSE', desc: 'The first 2 leaked enemies per wave do not deduct player lives.' },
  nanite_infusion: { id: 'nanite_infusion', name: 'Nanite Infusion', tag: 'TACTICAL', desc: 'Nanite Caltrops duration +50% and permanently strips 30% enemy armor.' },
  targeting_matrix: { id: 'targeting_matrix', name: 'Targeting Matrix', tag: 'ALL TOWERS', desc: 'All towers gain +15% attack range and +10% Critical Chance.' }
};

const COMMANDER_DOCTRINES = {
  vanguard: {
    id: 'vanguard',
    name: 'Siege Vanguard',
    tag: 'BALLISTICS & EXPLOSIVES',
    color: '#f97316',
    desc: 'Spesialis senjata kinetik berat, fragmentasi pecahan peluru, dan artileri pemusnah.',
    passiveName: 'Shrapnel Cascade',
    passiveDesc: 'Serangan kritis fisik (Gatling/Railgun) memicu serpihan fragmentasi ke musuh di sekitarnya.',
    skills: ['orbital', 'minefield', 'sabot_rounds', 'carpet_bomb']
  },
  architect: {
    id: 'architect',
    name: 'Quantum Architect',
    tag: 'ENERGY & GRID SYNERGY',
    color: '#38bdf8',
    desc: 'Spesialis manipulasi medan energi, sinergi listrik reaktor, dan relokasi menara seketika.',
    passiveName: 'Superconductive Conduit',
    passiveDesc: 'Seluruh menara energi saling terhubung; Reaksi Elemen menghasilkan +40% kerusakan.',
    skills: ['swap_towers', 'overcharge', 'cryo_singularity', 'emp_nuke']
  },
  infiltrator: {
    id: 'infiltrator',
    name: 'Spec-Ops Infiltrator',
    tag: 'TACTICS, SABOTAGE & ECO',
    color: '#a855f7',
    desc: 'Spesialis pengacau taktis, umpan hologram, peretasan musuh, dan pencairan pasar gelap.',
    passiveName: 'Counter-Measures',
    passiveDesc: 'Musuh siluman menerima 2.5x kerusakan saat diungkap. Kebocoran pertama di setiap wave dinetralkan drone pangkalan.',
    skills: ['holo_beacon', 'cyber_hijack', 'caltrops', 'liquidation']
  }
};

const COMMANDER_SKILLS = {
  // Vanguard skills
  orbital: { id: 'orbital', name: 'Orbital Strike', key: 'Q', cd: 32, icon: 'target', desc: 'Dentuman meteor kinetik berdaya hancur tinggi dan mengungkap musuh siluman.' },
  minefield: { id: 'minefield', name: 'Proximity Minefield', key: 'W', cd: 28, icon: 'spark', desc: 'Menebar 6 ranjau ledak di jalur tempur (180 damage fisik + 35% slow).' },
  sabot_rounds: { id: 'sabot_rounds', name: 'AP Sabot Rounds', key: 'E', cd: 24, icon: 'target', desc: 'Menara fisik mengabaikan 75% armor musuh dan memperoleh +25% crit selama 6s.' },
  carpet_bomb: { id: 'carpet_bomb', name: 'Carpet Bombing', key: 'R', cd: 50, icon: 'flag', desc: '5 pengeboman udara berturut-turut di sepanjang jalur lintasan utama (300 dmg tiap ledakan).' },
  // Architect skills
  swap_towers: { id: 'swap_towers', name: 'Spatial Shift', key: 'Q', cd: 14, icon: 'redo', desc: 'Menukar seketika posisi 2 menara kawan tanpa biaya jual/beli.' },
  overcharge: { id: 'overcharge', name: 'Overcharge Surge', key: 'W', cd: 22, icon: 'ff', desc: 'Supercharge menara terpilih selama 8 detik (+120% attack rate, +20% jangkauan).' },
  cryo_singularity: { id: 'cryo_singularity', name: 'Cryo Singularity', key: 'E', cd: 32, icon: 'spark', desc: 'Pusaran lubang es menarik seluruh musuh dalam radius 120px dan membekukan selama 3 detik.' },
  emp_nuke: { id: 'emp_nuke', name: 'Tactical EMP Nuke', key: 'R', cd: 40, icon: 'spark', desc: 'Gelombang EMP global: menghapus perisai dan melumpuhkan sirkuit semua musuh selama 3.5 detik.' },
  // Infiltrator skills
  holo_beacon: { id: 'holo_beacon', name: 'Decoy Holo-Beacon', key: 'Q', cd: 30, icon: 'shield', desc: 'Umpan holografis (400 HP). Musuh berhenti maju dan memukuli umpan selama 5 detik.' },
  cyber_hijack: { id: 'cyber_hijack', name: 'Cyber-Hijack', key: 'W', cd: 26, icon: 'spark', desc: 'Meretas 1 musuh non-boss menjadi kawan selama 6s untuk menembaki kawanannya.' },
  caltrops: { id: 'caltrops', name: 'Nanite Caltrops', key: 'E', cd: 18, icon: 'shield', desc: 'Menebar kawat duri nanit di jalan (memperlambat 60% dan merontokkan armor).' },
  liquidation: { id: 'liquidation', name: 'Market Liquidation', key: 'R', cd: 45, icon: 'coin', desc: 'Cairkan 25% investasi menara jadi emas instan + 100% peluang crit menara selama 8s.' }
};

/* ============================================================
   MODULAR CHIPS (FASE 3)
   ============================================================ */
const MODULAR_CHIPS = {
  prism_refractor: {
    id: 'prism_refractor',
    name: 'Prism Refractor',
    target: 'rail',
    icon: 'spark',
    color: '#e0e7ff',
    desc: 'Tembakan laser Railgun terbias jadi 3 cabang saat mengenai musuh berstatus beku atau memiliki perisai.'
  },
  cryo_igniter: {
    id: 'cryo_igniter',
    name: 'Cryo-Igniter Core',
    target: 'plasma',
    icon: 'spark',
    color: '#93c5fd',
    desc: 'Ledakan Plasma meninggalkan tanah es-api: menerapkan Slow 40% sekaligus Thermite Burn (3.5% Max HP/s).'
  },
  vampiric_siphon: {
    id: 'vampiric_siphon',
    name: 'Vampiric Siphon',
    target: 'gatling',
    icon: 'coin',
    color: '#fbbf24',
    desc: 'Setiap 8 musuh yang ditumbangkan oleh menara ini menyetor +1 Gold langsung ke kas markas.'
  },
  arc_resonance: {
    id: 'arc_resonance',
    name: 'Arc Resonance',
    target: 'tesla',
    icon: 'bolt',
    color: '#a855f7',
    desc: 'Pantulan petir Tesla antar menara kawan memantul ke musuh dengan +50% bonus kerusakan.'
  },
  executioner_nanites: {
    id: 'executioner_nanites',
    name: 'Executioner Nanites',
    target: 'any',
    icon: 'target',
    color: '#f43f5e',
    desc: 'Peluang 8% untuk langsung mengeksekusi musuh non-boss yang memiliki sisa HP di bawah 30%.'
  },
  feedback_chrono: {
    id: 'feedback_chrono',
    name: 'Feedback Chrono',
    target: 'any',
    icon: 'ff',
    color: '#34d399',
    desc: 'Setiap kali menara memicu Reaksi Elemen, cooldown seluruh skill Komandan terpotong 0.5 detik.'
  },
  quantum_singularity_chip: {
    id: 'quantum_singularity_chip',
    name: 'Forbidden Singularity Core',
    target: 'any',
    icon: 'atom',
    color: '#c084fc',
    desc: 'Tembakan menara memiliki 20% peluang menciptakan lubang hitam mikro yang menyedot dan melenyapkan musuh.'
  },
  nemesis_neural_core: {
    id: 'nemesis_neural_core',
    name: 'Nemesis Neural Core',
    target: 'any',
    icon: 'spark',
    color: '#a855f7',
    desc: 'Inti neural adaptif musuh yang dibajak: Menara mendapatkan +25% Fire Rate dan tembakan menembus 30% armor musuh secara permanen.'
  }
};

/* ============================================================
   LIVING HIVE MUTATIONS (FASE 3)
   ============================================================ */
const HIVE_MUTATIONS = {
  chitin: {
    id: 'chitin',
    name: 'Chitin Armor Plating',
    desc: 'Musuh melahirkan cangkang kitin tebal yang kebal dari 4 peluru balistik pertama.',
    badge: 'CHITIN PLATING',
    color: '#fb7185'
  },
  insulation: {
    id: 'insulation',
    name: 'Cryo-Thermal Insulation',
    desc: 'Efek Cryo memicu lonjakan adrenalin musuh (+25% speed 1.5s) jika tidak dibekukan total.',
    badge: 'CRYO INSULATION',
    color: '#38bdf8'
  },
  rubber: {
    id: 'rubber',
    name: 'Grounding Rubber Hulls',
    desc: 'Tubuh musuh dilapisi karet penangkal listrik; pantulan petir Tesla dibatasi maksimal 1 kali.',
    badge: 'GROUNDED HULLS',
    color: '#fbbf24'
  },
  scrambler: {
    id: 'scrambler',
    name: 'Scrambler Drones',
    desc: 'Drone pengacau frekuensi udara memperlambat pemulihan cooldown skill Komandan sebesar -30%.',
    badge: 'SCRAMBLER DRONES',
    color: '#c084fc'
  }
};

/* ============================================================
   NAMED TITAN BOSSES (FASE 4)
   ============================================================ */
const TITAN_BOSSES = {
  goliath: {
    id: 'goliath',
    name: 'Goliath Excavator',
    wave: 10,
    hpMult: 4.5,
    armor: 0.55,
    speed: 18,
    color: '#f59e0b',
    desc: 'Titan bor tektonik baja berat. Pada 50% HP melancarkan Tectonic Drill yang melumpuhkan 2 menara terdekat selama 6 detik.'
  },
  chronoweaver: {
    id: 'chronoweaver',
    name: 'Chrono-Weaver',
    wave: 15,
    hpMult: 4.0,
    shieldPct: 0.35,
    speed: 22,
    color: '#38bdf8',
    desc: 'Master manipulasi waktu. Melompati mundur 90px saat HP turun 25%, dan membangkitkan anak buah yang gugur di dalam gelembung waktu.'
  },
  swarm_mother: {
    id: 'swarm_mother',
    name: 'Apex Swarm-Mother',
    wave: 20,
    hpMult: 5.0,
    armor: 0.30,
    speed: 20,
    color: '#ec4899',
    desc: 'Ratu biomekanik kolosal. Memuntahkan telur mikro-swarm, melepaskan drone Kamikaze udara, dan berserk saat terluka kritis.'
  }
};

/* ============================================================
   HIGH-RISK DEFENSE CONTRACTS (FASE 4)
   ============================================================ */
const DEFENSE_CONTRACTS = {
  blind_fire: {
    id: 'blind_fire',
    name: 'Operation Blind Fire',
    desc: 'Lingkaran jangkauan menara dinonaktifkan dan kecepatan game terkunci 1x.',
    rewardGold: 250,
    rewardCores: 15,
    rewardText: '+250 Gold, +15 Cores'
  },
  hyper_velocity: {
    id: 'hyper_velocity',
    name: 'Hyper-Velocity Influx',
    desc: 'Musuh bergerak +60% lebih cepat, tetapi memiliki -30% Max HP.',
    rewardChip: 'prism_refractor',
    rewardGold: 120,
    rewardText: '+1 Modular Chip, +120 Gold'
  },
  pacifist: {
    id: 'pacifist',
    name: 'Pacifist Perimeter',
    desc: 'Selesaikan wave tanpa menggunakan kemampuan komandan aktif [Q, W, E, R].',
    rewardInterest: 0.20,
    rewardText: '+20% Gold Interest Bonus'
  }
};

/* ============================================================
   WORKSHOP HQ (META-PROGRESSION - FASE 3)
   ============================================================ */
const WORKSHOP_UPGRADES = {
  treasury: {
    id: 'treasury',
    name: 'Starting Treasury',
    icon: 'coin',
    desc: 'Cadangan modal awal tambahan saat memulai setiap babak pertahanan baru.',
    maxLv: 3,
    costs: [10, 25, 45],
    effectText: lv => (lv === 0 ? '+0 Gold' : '+' + (lv * 50) + ' Gold awal')
  },
  citadel_turret: {
    id: 'citadel_turret',
    name: 'Reinforced Citadel',
    icon: 'shield',
    desc: 'Markas pusat dilengkapi meriam pertahanan otomatis saat musuh mendekati radius 2.5 tile.',
    maxLv: 2,
    costs: [20, 50],
    effectText: lv => (lv === 0 ? 'Nonaktif' : 'Meriam otomatis aktif (Lv ' + lv + ')')
  },
  logistics: {
    id: 'logistics',
    name: 'Logistics Network',
    icon: 'up',
    desc: 'Efisiensi logistik material memberikan diskon permanen untuk biaya peningkatan semua menara.',
    maxLv: 2,
    costs: [15, 35],
    effectText: lv => (lv === 0 ? '0% Diskon' : lv === 1 ? '-10% Biaya Upgrade' : '-18% Biaya Upgrade')
  },
  command_protocol: {
    id: 'command_protocol',
    name: 'Command Protocol [R]',
    icon: 'spark',
    desc: 'Mempercepat pemulihan cooldown semua skill sebesar +25%, dan memberdayakan slot [R] dengan gelombang EMP sekunder saat diaktifkan.',
    maxLv: 1,
    costs: [30],
    effectText: lv => (lv === 0 ? 'Terkunci' : '+25% CD Rate & EMP Pulse pada Skill [R]')
  }
};

/* ============================================================
   LEYLINE CONDUIT NODES (FASE 4)
   ============================================================ */
function getLeylineAt(c, r) {
  for (const k in LEYLINE_NODES) {
    const node = LEYLINE_NODES[k];
    if (node.c === c && node.r === r) return node;
  }
  return null;
}

const WAVE_MUTATORS = {
  ion_storm: { id: 'ion_storm', name: 'Ion Storm', desc: '+25% Energy Damage, -15% Ballistic Rate', cls: 'purple' },
  heavy_plating: { id: 'heavy_plating', name: 'Heavy Plating', desc: '+20% Enemy Armor', cls: 'orange' },
  frenzy: { id: 'frenzy', name: 'Frenzy Surge', desc: 'Enemies sprint below 40% HP', cls: 'orange' },
  emp_jam: { id: 'emp_jam', name: 'EMP Interference', desc: '-10% Tower Range', cls: 'purple' },
  solar_flare: { id: 'solar_flare', name: 'Solar Flare', desc: '+35% Energy Damage, -15% Tower Range', cls: 'orange' },
  nanite_plague: { id: 'nanite_plague', name: 'Nanite Plague', desc: 'Fallen hostiles release micro-swarms', cls: 'purple' },
  cryo_lockdown: { id: 'cryo_lockdown', name: 'Cryo Lockdown', desc: '-20% Enemy Speed, -20% Tower Attack Rate', cls: 'cyan' },
  overcharge_anomaly: { id: 'overcharge_anomaly', name: 'Overcharge Surge', desc: '+30% Tower Rate, +25% Enemy Speed', cls: 'yellow' }
};

/* ============================================================
   ASCENSION PROTOCOLS (FASE 5)
   ============================================================ */
const ASCENSION_MODIFIERS = [
  { level: 0, id: 'standard', name: 'Standard Mode', desc: 'Sistem pertahanan reguler tanpa protokol hukuman.', badge: 'NORMAL', color: '#94a3b8', pacts: [] },
  { level: 1, id: 'inflation', name: 'Hyper-Inflation', desc: 'Biaya logistik material meningkat: Harga menara naik +15%.', badge: 'ASC I', color: '#f59e0b', pacts: ['Harga pembangunan menara +15%'] },
  { level: 2, id: 'fragile', name: 'Fragile Perimeter', desc: 'Integritas perimeter rapuh: Nyawa awal markas hanya 12 Lives.', badge: 'ASC II', color: '#f97316', pacts: ['Harga menara +15%', 'Nyawa awal berkurang menjadi 12'] },
  { level: 3, id: 'swarm_influx', name: 'Swarm Influx', desc: 'Infestasi swarm masif: Jumlah swarm +50% dan bergerak +15% lebih cepat.', badge: 'ASC III', color: '#ef4444', pacts: ['Harga menara +15%', 'Nyawa awal 12', 'Jumlah swarm +50% & speed +15%'] },
  { level: 4, id: 'shield_protocol', name: 'Shield Protocol', desc: 'Protokol perisai pertahanan musuh: Seluruh musuh memiliki perisai 20% HP.', badge: 'ASC IV', color: '#38bdf8', pacts: ['Harga menara +15%', 'Nyawa 12', 'Swarm +50%', 'Semua musuh memiliki perisai 20% HP'] },
  { level: 5, id: 'nemesis', name: 'Nemesis Awakening', desc: 'Kebangkitan Nemesis: Boss kebal eksekusi Railgun & memanggil Champion Escort saat Berserk.', badge: 'ASC V', color: '#a855f7', pacts: ['Harga menara +15%', 'Nyawa 12', 'Swarm +50%', 'Perisai musuh 20%', 'Boss kebal eksekusi & panggil 2 Champion saat Berserk'] }
];

function getAscensionData(lv) {
  return ASCENSION_MODIFIERS[clamp(lv || 0, 0, ASCENSION_MODIFIERS.length - 1)];
}

const ED = {
  scout: { name: 'Scout', hp: 42, speed: 110, r: 10, armor: 0, reward: 4, leak: 1 },
  brute: { name: 'Armored Brute', hp: 260, speed: 44, r: 18, armor: 0.65, reward: 16, leak: 2 },
  swarm: { name: 'Swarm', hp: 15, speed: 88, r: 6, armor: 0, reward: 2, leak: 1 },
  healer: { name: 'Healer', hp: 125, speed: 62, r: 12, armor: 0, reward: 14, leak: 1 },
  stealth: { name: 'Stealth Infiltrator', hp: 52, speed: 115, r: 9, armor: 0, reward: 9, leak: 1, stealth: true },
  carrier: { name: 'Shield Carrier', hp: 420, speed: 38, r: 20, armor: 0.40, reward: 30, leak: 2, carrier: true },
  breacher: { name: 'EMP Breacher', hp: 95, speed: 95, r: 12, armor: 0, reward: 10, leak: 1, breacher: true },
  boss: { name: 'Boss', hp: 2200, speed: 32, r: 28, armor: 0.30, reward: 160, leak: 8 },
  gorger: { name: 'Hive Gorger', hp: 360, speed: 60, r: 16, armor: 0.35, reward: 18, leak: 2, gorger: true },
  alpha_gorgon: { name: 'Alpha Gorgon Apex', hp: 900, speed: 48, r: 26, armor: 0.50, reward: 50, leak: 4 },
  sapper: { name: 'Subterranean Sapper', hp: 210, speed: 72, r: 13, armor: 0.20, reward: 16, leak: 2, sapper: true },
  chaff_skimmer: { name: 'Chaff Cloud Skimmer', hp: 240, speed: 68, r: 15, armor: 0.30, reward: 20, leak: 2, skimmer: true },
  harpoon_leecher: { name: 'Harpoon Leecher', hp: 280, speed: 58, r: 16, armor: 0.35, reward: 24, leak: 2, leecher: true },
  phase_burrower: { name: 'Phase Burrower', hp: 280, speed: 75, r: 14, armor: 0.35, reward: 22, leak: 2, burrower: true },
  temporal_aberration: { name: 'Temporal Aberration', hp: 420, speed: 65, r: 16, armor: 0.40, reward: 50, leak: 3, isAberration: true },
  nemesis_dread_colossus: { name: 'Nemesis Dread-Colossus', hp: 1600, speed: 38, r: 24, armor: 0.55, reward: 80, leak: 4, isColossus: true },
  kamikaze_raptor: { name: 'Kamikaze Phase-Raptor', hp: 95, speed: 135, r: 10, armor: 0.10, reward: 12, leak: 1, isRaptor: true },
  chitin_phase_carapace: { name: 'Chitinous Phase-Carapace', hp: 550, speed: 52, r: 18, armor: 0.50, reward: 35, leak: 2, isCarapace: true },
  thermophilic_devourer: { name: 'Thermophilic Cryo-Devourer', hp: 480, speed: 64, r: 17, armor: 0.35, reward: 32, leak: 2, isDevourer: true },
  faraday_behemoth: { name: 'Faraday Bio-Behemoth', hp: 850, speed: 40, r: 22, armor: 0.45, reward: 55, leak: 3, isFaraday: true },
  resonance_weaver: { name: 'Sub-Spatial Resonance Weaver', hp: 320, speed: 82, r: 15, armor: 0.25, reward: 28, leak: 2, isWeaver: true },
  void_phantom: { name: 'Void Phantom', hp: 450, speed: 70, r: 16, armor: 0.30, reward: 40, leak: 2, isPhantom: true },
  causal_wraith: { name: 'Causal Paradox Wraith', hp: 600, speed: 60, r: 18, armor: 0.50, reward: 60, leak: 3, isWraith: true },
  golden_drone: { name: 'Golden Nanite Drone', hp: 50, speed: 45, r: 12, armor: 0, reward: 85, leak: 0, isLootDrone: true },
  doppelganger: { name: 'Corrupted Titan Doppelgänger', hp: 2500, speed: 45, r: 24, armor: 0.50, reward: 200, leak: 4, isDoppel: true },
  // 22.0 The Epoch Horizon & Macro-Scale Metamorphosis Hostiles
  slime_weaver: { name: 'Corrosive Slime Weaver', hp: 420, speed: 65, r: 15, armor: 0.20, reward: 35, leak: 2, isSlimeWeaver: true },
  rift_breacher: { name: 'Dimensional Rift Breacher', hp: 550, speed: 75, r: 16, armor: 0.35, reward: 50, leak: 2, isEtherVoid: true },
  planetary_leviathan: { name: 'Planetary World-Eater Leviathan', hp: 8500, speed: 32, r: 35, armor: 0.60, reward: 500, leak: 5, isLeviathan: true },
  // 25.0 The Unified Emergent Crucible: Mirror Architect Counter-Hijackers
  galvanic_siphon: { name: 'Galvanic Siphon Leech', hp: 520, speed: 56, r: 16, armor: 0.25, reward: 42, leak: 2, isSiphon: true, mass: 2.2 },
  mirror_husk: { name: 'Prismatic Mirror-Husk', hp: 460, speed: 62, r: 15, armor: 0.45, reward: 38, leak: 2, isMirrorHusk: true, mass: 1.8 },
  anchor_behemoth: { name: 'Tectonic Anchor-Behemoth', hp: 980, speed: 36, r: 21, armor: 0.60, reward: 65, leak: 3, isAnchor: true, mass: 5.0 },
  // 26.0 The Topological Crucible: Symbiotic Predator Ecology Units
  corpse_scavenger: { name: 'Necro-Scavenger Swarmer', hp: 290, speed: 95, r: 13, armor: 0.15, reward: 26, leak: 2, isScavenger: true, mass: 0.9 },
  phase_splitter: { name: 'Phase-Splitter Twin', hp: 410, speed: 68, r: 15, armor: 0.25, reward: 34, leak: 2, isSplitter: true, mass: 1.5 },
  martyr_dampener: { name: 'Martyr Overkill Buffer', hp: 140, speed: 86, r: 12, armor: 0.10, reward: 24, leak: 1, isMartyr: true, mass: 0.8 },
  // 27.0 The Resonant Ricochet & Acoustic Topology: Dissonance Choir Counter-Units
  null_prism_walker: { name: 'Null-Prism Refraction Walker', hp: 440, speed: 66, r: 15, armor: 0.30, reward: 40, leak: 2, isNullPrism: true, mass: 1.6 },
  resonance_jammer: { name: 'Harmonic Resonance Jammer', hp: 510, speed: 58, r: 16, armor: 0.25, reward: 46, leak: 2, isJammer: true, mass: 2.0 },
  slag_magnet_juggernaut: { name: 'Slag-Magnet Juggernaut', hp: 920, speed: 40, r: 20, armor: 0.40, reward: 64, leak: 3, isSlagMagnet: true, mass: 4.5 },
  // 29.0 The Chrono-Flux & Phase Symbiosis: The Quantum Syndicate AI Counter-Units
  flux_anchor: { name: 'Flux Polarity Inverter', hp: 540, speed: 54, r: 16, armor: 0.35, reward: 46, leak: 2, isFluxAnchor: true, mass: 2.8, color: '#fb7185' },
  echo_leech: { name: 'Slipstream Echo-Leech', hp: 360, speed: 84, r: 14, armor: 0.20, reward: 38, leak: 2, isEchoLeech: true, mass: 1.1, color: '#38bdf8' },
  paradox_catalyst: { name: 'Chrono-Vault Catalyst', hp: 1450, speed: 42, r: 22, armor: 0.45, reward: 95, leak: 3, isParadoxCatalyst: true, mass: 4.0, color: '#fde047' },
  // 30.0 The Alchemical Airburst & Phase Contagion: Entropy Weaver Collective
  null_absorber: { name: 'Null Catalyst Sponge', hp: 560, speed: 52, r: 16, armor: 0.35, reward: 48, leak: 2, isNullAbsorber: true, mass: 2.9, color: '#a855f7' },
  blink_hijacker: { name: 'Phase Blink Hijacker', hp: 350, speed: 82, r: 14, armor: 0.18, reward: 40, leak: 2, isBlinkHijacker: true, mass: 1.2, color: '#f472b6' },
  swarm_herald: { name: 'Counter-Battery Herald', hp: 780, speed: 44, r: 19, armor: 0.42, reward: 68, leak: 3, isSwarmHerald: true, mass: 3.8, color: '#f59e0b' },
  // 31.0 The Resonance Field & Kinetic Domino: The Resonance Parasite Brood
  resonance_leech: { name: 'Lattice Disruptor', hp: 460, speed: 70, r: 15, armor: 0.25, reward: 44, leak: 2, isResonanceLeech: true, mass: 1.6, color: '#22d3ee' },
  shield_martyr: { name: 'EMP Capacitor Drone', hp: 410, speed: 64, r: 14, armor: 0.22, reward: 42, leak: 2, isShieldMartyr: true, mass: 1.4, color: '#fbbf24' },
  gravity_juggernaut: { name: 'Momentum Anchor Juggernaut', hp: 1050, speed: 38, r: 21, armor: 0.55, reward: 78, leak: 3, isGravityJugg: true, mass: 4.8, color: '#818cf8' },
  // 32.0 The Vector Intersection & Kinetic Shear: Horizon Breaker Vanguard
  gyro_stabilizer: { name: 'Gyroscopic Corner-Runner', hp: 450, speed: 72, r: 15, armor: 0.25, reward: 46, leak: 2, isGyroStabilizer: true, mass: 1.7, color: '#38bdf8' },
  knot_siphon: { name: 'Laser-Node Devourer', hp: 520, speed: 58, r: 16, armor: 0.30, reward: 50, leak: 2, isKnotSiphon: true, mass: 2.2, color: '#e879f9' },
  null_sovereign: { name: 'Leyline Nullifier Sovereign', hp: 1180, speed: 40, r: 21, armor: 0.58, reward: 88, leak: 3, isNullSovereign: true, mass: 5.0, color: '#f59e0b' },
  // 33.0 The Kinetic Impulse & Grid Flux Engine: Continuum Syndicate
  mag_scavenger: { name: 'Mag Scavenger Drone', hp: 410, speed: 74, r: 14, armor: 0.22, reward: 46, leak: 2, isMagScavenger: true, mass: 1.5, color: '#fbbf24' },
  domino_bulwark: { name: 'Inertial Anchor Bulwark', hp: 960, speed: 42, r: 20, armor: 0.52, reward: 74, leak: 3, isDominoBulwark: true, mass: 4.5, color: '#818cf8' },
  grid_parasite: { name: 'Capacitor Siphon Phantom', hp: 520, speed: 66, r: 15, armor: 0.28, reward: 56, leak: 2, isGridParasite: true, mass: 1.9, color: '#22d3ee' },
  // 34.0 The Cross-Road Aperture & Structural Fracture Engine: Apex Breaker Syndicate
  corridor_jammer: { name: 'Corridor Aperture Jammer', hp: 460, speed: 68, r: 15, armor: 0.25, reward: 48, leak: 2, isCorridorJammer: true, mass: 1.7, color: '#a855f7' },
  void_capacitor: { name: 'Hollow-Plate Capacitor', hp: 940, speed: 44, r: 19, armor: 0.48, reward: 76, leak: 3, isVoidCapacitor: true, mass: 4.2, color: '#38bdf8' },
  stimulus_raider: { name: 'Treasury Thief Stalker', hp: 340, speed: 105, r: 13, armor: 0.14, reward: 52, leak: 2, isStimulusRaider: true, mass: 1.0, color: '#fbbf24' },
  // 35.0 The Parasitic Inversion & Tier-Ladder Resonance: Eclipse Inquisitorate
  plague_purifier: { name: 'Purifying Medic Drone', hp: 440, speed: 64, r: 15, armor: 0.24, reward: 48, leak: 2, isPlaguePurifier: true, mass: 1.6, color: '#4ade80' },
  ladder_jammer: { name: 'Link-Severance Stalker', hp: 500, speed: 70, r: 15, armor: 0.28, reward: 52, leak: 2, isLadderJammer: true, mass: 1.8, color: '#f43f5e' },
  bastion_leech: { name: 'Perimeter Siege Nullifier', hp: 1080, speed: 44, r: 20, armor: 0.54, reward: 82, leak: 3, isBastionLeech: true, mass: 4.6, color: '#f59e0b' },
  // 36.0 The Branch Dipole, Relay Quench & Crowd Compression: Paradox Arbitrage
  dipole_breaker: { name: 'Dipole Branch Nullifier', hp: 520, speed: 66, r: 15, armor: 0.28, reward: 52, leak: 2, isDipoleBreaker: true, mass: 1.8, color: '#c084fc' },
  quench_leech: { name: 'Thermal Quench Siphon', hp: 480, speed: 72, r: 15, armor: 0.24, reward: 50, leak: 2, isQuenchLeech: true, mass: 1.6, color: '#fb7185' },
  crowd_splitter: { name: 'Acoustic Dispersal Carrier', hp: 960, speed: 46, r: 19, armor: 0.48, reward: 78, leak: 3, isCrowdSplitter: true, mass: 4.1, color: '#38bdf8' },
  // 37.0 The Ballistic Interception, Rear-Arc Flank & Harmonic Frequency Engine: Resonance Vindicator
  beam_interceptor: { name: 'Beam Deflection Drone', hp: 560, speed: 68, r: 15, armor: 0.26, reward: 54, leak: 2, isBeamInterceptor: true, mass: 1.9, color: '#22d3ee' },
  rear_turtle: { name: 'Rear-Plated Juggernaut', hp: 880, speed: 48, r: 18, armor: 0.44, reward: 72, leak: 3, isRearTurtle: true, mass: 3.8, color: '#fbbf24' },
  freq_drainer: { name: 'Grid Harmonic Leach', hp: 510, speed: 74, r: 14, armor: 0.22, reward: 52, leak: 2, isFreqDrainer: true, mass: 1.7, color: '#f472b6' },
  // 38.0 The Hazard Conjunction, Target Whip-Snap & Logistics Cadence Engine: Conjunction Saboteur
  slag_sweeper: { name: 'Hazard Slag-Sweeper', hp: 620, speed: 64, r: 16, armor: 0.25, reward: 56, leak: 2, isSlagSweeper: true, mass: 2.2, color: '#f97316' },
  juke_mirage: { name: 'Phase Juke Mirage', hp: 500, speed: 78, r: 14, armor: 0.20, reward: 54, leak: 2, isJukeMirage: true, mass: 1.5, color: '#38bdf8' },
  ammo_leach: { name: 'Logistics Siphon Carrier', hp: 920, speed: 48, r: 18, armor: 0.42, reward: 74, leak: 3, isAmmoLeach: true, mass: 3.9, color: '#a855f7' },
  // 39.0 The Thermoelectric Seebeck, Prismatic Optical Cavity & Faraday Anomaly Engine: Thermoelectric Sovereign
  seebeck_siphon: { name: 'Thermal Equilibrium Leech', hp: 540, speed: 68, r: 15, armor: 0.24, reward: 56, leak: 2, isSeebeckSiphon: true, mass: 1.8, color: '#38bdf8' },
  prism_nullifier: { name: 'Faceted Prism Nullifier', hp: 900, speed: 46, r: 18, armor: 0.44, reward: 74, leak: 3, isPrismNullifier: true, mass: 4.0, color: '#c084fc' },
  anomaly_hijacker: { name: 'Chrono-Smuggler Interceptor', hp: 480, speed: 82, r: 14, armor: 0.18, reward: 58, leak: 2, isAnomalyHijacker: true, mass: 1.4, color: '#fbbf24' },
  // 40.0 The Atmospheric Catalysis, Lattice Choreographer & Pheromone Conduit Engine: Aether Conductor
  storm_insulator: { name: 'Dielectric Storm-Leech', hp: 560, speed: 66, r: 15, armor: 0.25, reward: 58, leak: 2, isStormInsulator: true, mass: 1.9, color: '#22d3ee' },
  string_dampener: { name: 'Harmonic Mute Strider', hp: 520, speed: 78, r: 14, armor: 0.22, reward: 56, leak: 2, isStringDampener: true, mass: 1.6, color: '#a855f7' },
  scent_stalker: { name: 'Pheromone Barricade Sapper', hp: 860, speed: 52, r: 17, armor: 0.36, reward: 68, leak: 3, isScentStalker: true, mass: 3.4, color: '#f97316' },
  // 41.0 The Zero-G Fluid Alchemy, Portal Vector Sling & Parry Echo Engine: Continuum Warden
  gas_scrubber: { name: 'Cryo-Catalyst Scrubber', hp: 580, speed: 62, r: 15, armor: 0.26, reward: 60, leak: 2, isGasScrubber: true, mass: 2.0, color: '#84cc16' },
  fold_anchor: { name: 'Dimensional Pin-Strider', hp: 540, speed: 74, r: 14, armor: 0.24, reward: 58, leak: 2, isFoldAnchor: true, mass: 1.7, color: '#c084fc' },
  gravity_leech: { name: 'Artillery Null-Bulwark', hp: 920, speed: 46, r: 18, armor: 0.42, reward: 76, leak: 3, isGravityLeech: true, mass: 4.1, color: '#38bdf8' },
  // 28.0 17-Sector Exclusive Signature Unique Hostiles (1 per Sector)
  slag_forger: { name: 'Slag-Forger Golem', hp: 480, speed: 52, r: 16, armor: 0.45, reward: 38, leak: 2, color: '#f97316', sectorSignature: 'foundry', mass: 2.8, traitDesc: 'Thermite-immune; drops molten ash on death.' },
  cryo_wraith: { name: 'Glacial Cryo-Wraith', hp: 360, speed: 74, r: 14, armor: 0.20, reward: 36, leak: 2, color: '#38bdf8', sectorSignature: 'abyss', mass: 1.3, traitDesc: 'Freeze-immune; chills nearby towers.' },
  spore_bloater: { name: 'Spore-Mire Bloater', hp: 440, speed: 55, r: 16, armor: 0.25, reward: 36, leak: 2, color: '#a3e635', sectorSignature: 'quarantine', mass: 2.2, traitDesc: 'Acid-immune; heals nearby allies on death.' },
  void_stalker: { name: 'Orbital Void-Stalker', hp: 340, speed: 80, r: 13, armor: 0.15, reward: 38, leak: 2, color: '#818cf8', sectorSignature: 'skyspire', mass: 1.1, traitDesc: 'Phase-blinks +38px every 4 hits unless stunned.' },
  sand_burrower: { name: 'Dune Sand-Wyrm', hp: 410, speed: 68, r: 14, armor: 0.30, reward: 38, leak: 2, color: '#eab308', sectorSignature: 'dunes', mass: 1.9, traitDesc: 'Periodically burrows stealthily in sand.' },
  cyber_leecher: { name: 'Neon Grid-Leecher', hp: 380, speed: 70, r: 14, armor: 0.20, reward: 38, leak: 2, color: '#06b6d4', sectorSignature: 'metropolis', mass: 1.5, traitDesc: 'Projects +35 shield pulses to nearby allies.' },
  tide_carapace: { name: 'Abyssal Leviathan-Crab', hp: 720, speed: 46, r: 18, armor: 0.48, reward: 52, leak: 3, color: '#2dd4bf', sectorSignature: 'abyssal', mass: 3.5, traitDesc: 'Regenerates HP in water/wet pools.' },
  magma_elemental: { name: 'Caldera Pyre-Core', hp: 460, speed: 64, r: 15, armor: 0.30, reward: 42, leak: 2, color: '#ef4444', sectorSignature: 'caldera', mass: 2.1, traitDesc: 'Plasma hits enrage speed; 1.45x weak to Cryo.' },
  mirror_sentinel: { name: 'Solaris Mirror-Sentinel', hp: 430, speed: 62, r: 15, armor: 0.35, reward: 44, leak: 2, color: '#fde047', sectorSignature: 'solaris', mass: 1.8, traitDesc: 'Reflects 1st non-crit tap every 3s until cracked.' },
  permafrost_titan: { name: 'Vault Permafrost-Colossus', hp: 640, speed: 44, r: 18, armor: 0.38, reward: 52, leak: 3, color: '#67e8f9', sectorSignature: 'cryovault', mass: 3.4, traitDesc: '40% HP glacial shield; 1.6x weak to Brittle.' },
  rift_conduit: { name: 'Dual-Rift Strider', hp: 330, speed: 88, r: 13, armor: 0.15, reward: 40, leak: 2, color: '#c084fc', sectorSignature: 'nexus', mass: 1.2, traitDesc: '20% evasion vs long-range shots (>220px).' },
  bone_weaver: { name: 'Crypt Bone-Weaver', hp: 470, speed: 58, r: 15, armor: 0.28, reward: 44, leak: 2, color: '#94a3b8', sectorSignature: 'necropolis', mass: 2.0, traitDesc: 'Absorbs nearby corpse every 4s for +110 shield.' },
  volt_sprinter: { name: 'Pulsar Volt-Runner', hp: 300, speed: 104, r: 12, armor: 0.15, reward: 40, leak: 1, color: '#0ea5e9', sectorSignature: 'pulsar', mass: 0.9, traitDesc: '+25% speed when Grid Load >=80%; weak to EMP.' },
  briar_behemoth: { name: 'Verdigris Briar-Hulk', hp: 760, speed: 44, r: 18, armor: 0.40, reward: 54, leak: 3, color: '#22c55e', sectorSignature: 'verdigris', mass: 3.2, traitDesc: 'Regenerates 22 HP/s unless burned by Plasma/Acid.' },
  flux_polaris: { name: 'Magnetar Polar-Core', hp: 520, speed: 58, r: 16, armor: 0.35, reward: 48, leak: 2, color: '#f59e0b', sectorSignature: 'magnetar', mass: 2.6, traitDesc: 'Pulls nearby Overkill Debris into kinetic shields.' },
  paradox_skipper: { name: 'Chronos Time-Skipper', hp: 450, speed: 70, r: 14, armor: 0.22, reward: 48, leak: 2, color: '#f472b6', sectorSignature: 'fracture', mass: 1.5, traitDesc: 'Rewinds +25% HP once on dropping below 35% HP.' },
  obsidian_warden: { name: 'Omega Obsidian-Warden', hp: 980, speed: 42, r: 19, armor: 0.55, reward: 68, leak: 3, color: '#fb7185', sectorSignature: 'citadel', mass: 4.6, traitDesc: 'Adapts 35% resistance to repeated elements; Crossfire breaks.' }
};
const hpScale = n => 1 + 0.22 * (n - 1) + 0.015 * (n - 1) * (n - 1);
const WIN_WAVE = 20;

/* ============================================================
   CHAMPION AFFIXES & ADAPTIVE THREAT (FASE 2)
   ============================================================ */
const CHAMPION_AFFIXES = {
  regenerator: {
    id: 'regenerator', name: 'Regenerator', color: '#22c55e', auraColor: 'rgba(34,197,94,0.3)',
    tip: 'Memulihkan 6% HP/detik jika tidak diserang selama 1.2 detik.'
  },
  phase_shifter: {
    id: 'phase_shifter', name: 'Phase-Shifter', color: '#a855f7', auraColor: 'rgba(168,85,247,0.35)',
    tip: 'Berteleportasi maju 70px saat terkena dampak kerusakan besar (>=80).'
  },
  avenger: {
    id: 'avenger', name: 'Avenger', color: '#f97316', auraColor: 'rgba(249,115,22,0.35)',
    tip: 'Kecepatan dan armor bertambah tiap kali sekutu di dekatnya gugur (maks 5x).'
  },
  dome: {
    id: 'dome', name: 'Projector Dome', color: '#38bdf8', auraColor: 'rgba(56,189,248,0.3)',
    tip: 'Memancarkan kubah penahan proyektil dan menghentikan penetrasi Railgun.'
  }
};

const THREAT_VARIANTS = {
  deflector: {
    id: 'deflector', name: 'Kinetic Deflector', color: '#94a3b8',
    tip: 'Musuh mengembangkan perisai anti-kinetik: -50% physical damage!'
  },
  thermal_juggernaut: {
    id: 'thermal_juggernaut', name: 'Thermal Juggernaut', color: '#ea580c',
    tip: 'Memancarkan gelombang panas yang mencairkan efek beku & slow sekutu sekitar!'
  },
  artillery: {
    id: 'artillery', name: 'Artillery Walker', color: '#ef4444',
    tip: 'Membombardir kluster menara terpadat dari jarak jauh dengan tembakan EMP!'
  }
};

function getThreatDirectorAnalysis() {
  if (typeof G === 'undefined' || !G.towers || G.towers.length < 3) return null;
  const towers = G.towers;
  let phys = 0, cryo = 0;
  for (const t of towers) {
    if (t.type === 'gatling' || t.type === 'rail') phys++;
    else if (t.type === 'cryo') cryo++;
  }
  const physRatio = phys / towers.length;
  const cryoRatio = cryo / towers.length;

  let maxCluster = 0;
  for (let i = 0; i < towers.length; i++) {
    let cnt = 0;
    for (let j = 0; j < towers.length; j++) {
      if ((towers[i].x - towers[j].x) ** 2 + (towers[i].y - towers[j].y) ** 2 <= (2.6 * 40) ** 2) cnt++;
    }
    if (cnt > maxCluster) maxCluster = cnt;
  }

  if (physRatio >= 0.55) return THREAT_VARIANTS.deflector;
  if (cryo >= 2 || cryoRatio >= 0.30) return THREAT_VARIANTS.thermal_juggernaut;
  if (maxCluster >= 4 && towers.length >= 4) return THREAT_VARIANTS.artillery;
  return null;
}

function buildSpawns(n) {
  const ev = [], add = (t, type) => ev.push({ t, type, affix: null, threat: null, pathId: 0 });
  const scouts = n === 1 ? 8 : 6 + Math.floor(n * 1.2);
  const sg = Math.max(0.24, 0.7 - n * 0.016);
  for (let i = 0; i < scouts; i++) add(i * sg, 'scout');
  if (n >= 3 && n % 2 === 1) {
    const ascSwarmMult = (typeof G !== 'undefined' && G && G.ascension >= 3) ? 1.5 : 1.0;
    const per = Math.round((8 + (n % 5)) * ascSwarmMult), cl = 1 + Math.floor(n / 8);
    for (let k = 0; k < cl; k++) for (let i = 0; i < per; i++) add(2.5 + k * 5 + i * 0.06, 'swarm');
  }
  if (n >= 4) { const b = 1 + Math.floor((n - 4) / 2); for (let i = 0; i < b; i++) add(1.5 + i * 1.8, 'brute'); }
  if (n >= 5) { const sap = 1 + Math.floor((n - 5) / 4); for (let i = 0; i < sap; i++) add(3.5 + i * 4.0, 'sapper'); }
  if (n >= 6) { const h = 1 + Math.floor((n - 6) / 4); for (let i = 0; i < h; i++) add(3 + i * 2.6, 'healer'); }
  if (n >= 6) { const g = 1 + Math.floor((n - 6) / 4); for (let i = 0; i < g; i++) add(4.5 + i * 4.2, 'gorger'); }
  if (n >= 7) { const st = 1 + Math.floor((n - 7) / 3); for (let i = 0; i < st; i++) add(4 + i * 2.2, 'stealth'); }
  if (n >= 7) { const cs = 1 + Math.floor((n - 7) / 4); for (let i = 0; i < cs; i++) add(2.8 + i * 3.8, 'chaff_skimmer'); }
  if (n >= 8) { const hl = 1 + Math.floor((n - 8) / 4); for (let i = 0; i < hl; i++) add(5.0 + i * 4.5, 'harpoon_leecher'); }
  if (n >= 8 && typeof G !== 'undefined' && G && G.nemesis && G.nemesis.spatialVuln >= 0.35) { add(4.2, 'phase_burrower'); }
  if (n >= 9) { const cr = 1 + Math.floor((n - 9) / 5); for (let i = 0; i < cr; i++) add(5 + i * 4.5, 'carrier'); }
  if (n >= 11) { const br = 1 + Math.floor((n - 11) / 4); for (let i = 0; i < br; i++) add(2 + i * 3.2, 'breacher'); }
  if (n % 5 === 0) {
    const bc = 1 + Math.floor(n / 20);
    for (let i = 0; i < bc; i++) {
      const sp = { t: 6 + i * 9, type: 'boss', affix: null, threat: null, pathId: 0 };
      if (n === 10) sp.titanId = 'goliath';
      else if (n === 15) sp.titanId = 'chronoweaver';
      else if (n === 20) sp.titanId = 'swarm_mother';
      ev.push(sp);
    }
  }

  // Adaptive Threat Director
  const threat = getThreatDirectorAnalysis();
  if (n >= 5 && threat) {
    let applied = 0;
    for (let i = 0; i < ev.length; i++) {
      if (ev[i].type !== 'swarm' && ev[i].type !== 'boss') {
        ev[i].threat = threat.id;
        applied++;
        if (applied >= (threat.id === 'deflector' ? 3 : 1)) break;
      }
    }
  }

  // 25.0 Mirror Architect AI: Counter-Hijack Emergent Chain Spawns
  if (typeof analyzeMirrorArchitectThreats === 'function') {
    const hijackList = analyzeMirrorArchitectThreats(n);
    for (let hIdx = 0; hIdx < hijackList.length; hIdx++) {
      const unitType = hijackList[hIdx];
      add(3.2 + hIdx * 2.5, unitType);
    }
  }

  // 26.0 Symbiotic Predator Ecology: Asymmetric Counter-Spawns
  if (typeof analyzeSymbioticEcology === 'function') {
    const ecoList = analyzeSymbioticEcology(n);
    for (let eIdx = 0; eIdx < ecoList.length; eIdx++) {
      add(4.0 + eIdx * 2.8, ecoList[eIdx]);
    }
  }

  // 27.0 The Dissonance Choir: Counter-Spawns for Prism, Chord & Debris Dominance
  if (typeof analyzeDissonanceChoir === 'function') {
    const choirList = analyzeDissonanceChoir(n);
    for (let cIdx = 0; cIdx < choirList.length; cIdx++) {
      add(4.8 + cIdx * 2.7, choirList[cIdx]);
    }
  }

  // 29.0 The Quantum Syndicate: Adaptive Counters & Early-Wave Collision Jackpot
  if (typeof analyzeQuantumSyndicate === 'function') {
    const synList = analyzeQuantumSyndicate(n);
    for (let qIdx = 0; qIdx < synList.length; qIdx++) {
      add(5.2 + qIdx * 2.5, synList[qIdx]);
    }
  }
  // 30.0 The Entropy Weaver Collective: Counter-Spawns for Contagion, Beacon & Heat Siphon
  if (typeof analyzeEntropyWeavers === 'function') {
    const weavList = analyzeEntropyWeavers(n);
    for (let wIdx = 0; wIdx < weavList.length; wIdx++) {
      add(5.6 + wIdx * 2.6, weavList[wIdx]);
    }
  }
  // 31.0 The Resonance Parasite Brood: Counter-Spawns for Lattice, Supernova & Ragdoll Dominance
  if (typeof analyzeResonanceBrood === 'function') {
    const broodList = analyzeResonanceBrood(n);
    for (let bIdx = 0; bIdx < broodList.length; bIdx++) {
      add(6.0 + bIdx * 2.6, broodList[bIdx]);
    }
  }
  // 32.0 The Horizon Breaker Vanguard: Counter-Spawns for Phase Knot, Corner Skid & Pincer/Leyline Dominance
  if (typeof analyzeHorizonVanguard === 'function') {
    const vanList = analyzeHorizonVanguard(n);
    for (let vIdx = 0; vIdx < vanList.length; vIdx++) {
      add(6.4 + vIdx * 2.5, vanList[vIdx]);
    }
  }
  // 33.0 The Continuum Syndicate: Counter-Spawns for Shell Cascade, Bumper Domino & Grid Surplus Dominance
  if (typeof analyzeContinuumSyndicate === 'function') {
    const conList = analyzeContinuumSyndicate(n);
    for (let kIdx = 0; kIdx < conList.length; kIdx++) {
      add(6.8 + kIdx * 2.4, conList[kIdx]);
    }
  }
  // 34.0 The Apex Breaker Syndicate: Counter-Spawns for Cross-Road Pinch, Over-Shred & Treasury Tempo
  if (typeof analyzeApexBreakerAI === 'function') {
    const axList = analyzeApexBreakerAI(n);
    for (let xIdx = 0; xIdx < axList.length; xIdx++) {
      add(7.2 + xIdx * 2.4, axList[xIdx]);
    }
  }
  // 35.0 The Eclipse Inquisitorate: Counter-Spawns for Septic Heal, Tier Ladder & Bastion Vengeance
  if (typeof analyzeEclipseInquisitorate === 'function') {
    const ecList = analyzeEclipseInquisitorate(n);
    for (let e2Idx = 0; e2Idx < ecList.length; e2Idx++) {
      add(7.6 + e2Idx * 2.4, ecList[e2Idx]);
    }
  }
  // 36.0 The Paradox Arbitrage Directorate: Counter-Spawns for Branch Dipole, Relay Quench & Crowd Compression
  if (typeof analyzeParadoxArbitrage === 'function') {
    const arList = analyzeParadoxArbitrage(n);
    for (let aIdx = 0; aIdx < arList.length; aIdx++) {
      add(8.0 + aIdx * 2.3, arList[aIdx]);
    }
  }
  // 37.0 The Resonance Vindicator AI: Counter-Spawns for Sky-Shear, Rear-Arc Flank & Harmonic Frequency
  if (typeof analyzeResonanceVindicator === 'function') {
    const rvList = analyzeResonanceVindicator(n);
    for (let rIdx = 0; rIdx < rvList.length; rIdx++) {
      add(8.6 + rIdx * 2.4, rvList[rIdx]);
    }
  }
  // 38.0 The Conjunction Saboteur AI: Counter-Spawns for Hazard Conjunction, Track-Lock, Whip-Snap & Cadence
  if (typeof analyzeConjunctionSaboteur === 'function') {
    const csList = analyzeConjunctionSaboteur(n);
    for (let cIdx = 0; cIdx < csList.length; cIdx++) {
      add(9.0 + cIdx * 2.4, csList[cIdx]);
    }
  }
  // 39.0 The Thermoelectric Sovereign AI: Counter-Spawns for Seebeck Bridge, Prism Cavity & Anomaly Harvest
  if (typeof analyzeThermoelectricSovereign === 'function') {
    const svList = analyzeThermoelectricSovereign(n);
    for (let sIdx = 0; sIdx < svList.length; sIdx++) {
      add(9.4 + sIdx * 2.4, svList[sIdx]);
    }
  }
  // 40.0 The Aether Conductor AI: Counter-Spawns for Weather Catalysis, Lattice Pluck, Swap & Pheromone Flare
  if (typeof analyzeAetherConductor === 'function') {
    const acList = analyzeAetherConductor(n);
    for (let aIdx = 0; aIdx < acList.length; aIdx++) {
      add(9.8 + aIdx * 2.4, acList[aIdx]);
    }
  }
  // 41.0 The Continuum Warden AI: Counter-Spawns for Cloud Catalysis, Zero-G Suspension, Fold Sling & Parry Echo
  if (typeof analyzeContinuumWarden === 'function') {
    const wdList = analyzeContinuumWarden(n);
    for (let wIdx = 0; wIdx < wdList.length; wIdx++) {
      add(10.2 + wIdx * 2.4, wdList[wIdx]);
    }
  }
  if (typeof G !== 'undefined' && G && G.symbiosis && G.symbiosis.waveCollisionActive) {
    add(1.8, 'paradox_catalyst');
  }

  // Elite Champion Affixes (wave >= 6, ~25% chance for non-swarm, non-boss)
  if (n >= 6) {
    const affixKeys = Object.keys(CHAMPION_AFFIXES);
    for (let i = 0; i < ev.length; i++) {
      const item = ev[i];
      if (item.type !== 'swarm' && item.type !== 'boss') {
        const hash = ((n * 137 + i * 43) % 100);
        if (hash < 25) {
          const affixIndex = (n * 3 + i * 7) % affixKeys.length;
          item.affix = affixKeys[affixIndex];
        }
      }
    }
  }

  // Multi-Sector Dynamic Route Spawning + Exclusive Signature Unique Monster Ecology
  const curSec = (typeof G !== 'undefined' && G && G.sector) ? G.sector : ((typeof SAVE !== 'undefined' && SAVE.currentSector) || 'foundry');
  const secObj = (typeof MAP_SECTORS !== 'undefined' && MAP_SECTORS[curSec]) ? MAP_SECTORS[curSec] : null;
  if (secObj && secObj.uniqueMonster && ED[secObj.uniqueMonster] && n >= 3) {
    const sigCount = Math.min(4, 1 + Math.floor((n - 2) / 3));
    for (let sIdx = 0; sIdx < sigCount; sIdx++) {
      add(3.6 + sIdx * 2.9, secObj.uniqueMonster);
    }
  }

  if (secObj && secObj.dualFront) {
    for (let i = 0; i < ev.length; i++) {
      if (ev[i].type !== 'boss') {
        ev[i].pathId = (i % 2 === 0 ? 0 : 1);
      }
    }
  } else if (curSec === 'quarantine' && n >= 6) {
    for (let i = 0; i < ev.length; i++) {
      if ((ev[i].type === 'breacher' || ev[i].type === 'stealth' || (i + n) % 3 === 0) && ev[i].type !== 'boss') {
        ev[i].pathId = 1;
      }
    }
  } else {
    const bWave = (secObj && secObj.breachWave) || 8;
    if (n >= bWave) {
      for (let i = 0; i < ev.length; i++) {
        const item = ev[i];
        const allowSplit = (curSec === 'foundry') ? (item.type !== 'boss' && item.type !== 'swarm') : (item.type !== 'boss');
        if (allowSplit && ((i + n) % 3 === 0)) {
          item.pathId = 1;
        }
      }
    }
  }

  ev.sort((a, b) => a.t - b.t);
  return ev;
}

/* ============================================================
   BASTION TD 5.0: DEEP INTERCONNECTED MATRIX DEFINITIONS
   ============================================================ */

const RESONANCE_CONDUITS = {
  ion_plasma: {
    id: 'ion_plasma', pair: 'tesla', name: 'Ion Plasma Arc', color: '#facc15',
    dps: 55, chainChance: 0.20, chainDmg: 45, tip: 'Energy laser with 20% chain lightning zap'
  },
  stasis_line: {
    id: 'stasis_line', pair: 'cryo', name: 'Supercooled Stasis Line', color: '#06b6d4',
    dps: 25, slow: 0.55, brittle: 0.25, tip: '55% slow & instant brittle vulnerability'
  },
  sensor_wire: {
    id: 'sensor_wire', pair: 'gatling', name: 'Kinetic Sensor Wire', color: '#22d3ee',
    dps: 40, shred: 0.35, revealStealth: true, tip: 'Unmasks stealth & 35% armor shred'
  },
  incinerator_beam: {
    id: 'incinerator_beam', pair: 'plasma', name: 'Thermite Incinerator Beam', color: '#f97316',
    dps: 70, magmaDuration: 3.0, tip: 'Lingering magma burns + 30% splash radius boost'
  },
  hyper_bridge: {
    id: 'hyper_bridge', pair: 'relay', name: 'Hyper-Capacity Grid Bridge', color: '#10b981',
    dps: 30, powerBoost: 1.0, tip: 'Double MW power output for both linked relays'
  },
  singularity_cord: {
    id: 'singularity_cord', pair: 'rail', name: 'Tachyon Singularity Cord', color: '#e11d48',
    dps: 85, critBonus: 0.25, tip: 'Extreme piercing laser with +25% critical hit rate'
  }
};

const THERMAL_CONFIG = {
  maxHeat: 100,
  overheatThreshold: 100,
  overheatPenalty: 0.60, // -40% fire rate
  naturalDissipation: 8.0, // heat lost per second
  cryoDissipationBonus: 16.0, // extra heat lost if near Cryo tower
  purgeCooldown: 25.0,
  purgeDamage: 220,
  purgeRadius: 175
};

const BIOMASS_CONFIG = {
  sporeDropChance: 0.55,
  creepSpeedMult: 1.30, // +30% speed on infested tiles
  spireMaxHp: 650,
  spireFireInterval: 6.0,
  spireRewardGold: 45,
  spireRewardCores: 5
};

const TACTICAL_MATRIX_PROTOCOLS = {
  // Branch 1: Warfare Overclock
  sabot_pierce: {
    id: 'sabot_pierce', branch: 'warfare', name: 'Sabot Armor-Piercing', cost: 1, icon: 'target',
    desc: '+20% Armor Shred and +15% physical damage across all friendly defenses.',
    tier: 1
  },
  critical_cascade: {
    id: 'critical_cascade', branch: 'warfare', name: 'Critical Cascade', cost: 2, icon: 'boom',
    desc: 'Critical hits have a 25% chance to trigger an explosive secondary blast hitting 2 nearby foes.',
    req: 'sabot_pierce', tier: 2
  },
  execution_protocol: {
    id: 'execution_protocol', branch: 'warfare', name: 'Apex Executioner', cost: 3, icon: 'crosshair',
    desc: 'Non-boss hostiles falling below 15% Max HP are executed instantly by any incoming hit.',
    req: 'critical_cascade', tier: 3
  },

  // Branch 2: Grid Architecture
  prism_beam_width: {
    id: 'prism_beam_width', branch: 'grid', name: 'Prism Beam Amplification', cost: 1, icon: 'zap',
    desc: 'Resonance Beams deal +50% DPS and their contact hitbox width is doubled.',
    tier: 1
  },
  conduit_supercharge: {
    id: 'conduit_supercharge', branch: 'grid', name: 'Conduit Supercharge', cost: 2, icon: 'bolt',
    desc: 'Towers linked to an active Resonance Conduit gain +20% fire rate and -25% heat build-up.',
    req: 'prism_beam_width', tier: 2
  },
  zero_point_relay: {
    id: 'zero_point_relay', branch: 'grid', name: 'Zero-Point Hyper-Grid', cost: 3, icon: 'atom',
    desc: 'Relays provide +20 MW capacity each and are completely immune to brownouts.',
    req: 'conduit_supercharge', tier: 3
  },

  // Branch 3: Logistics & Recon
  contraband_scavenger: {
    id: 'contraband_scavenger', branch: 'logistics', name: 'Contraband Scavenger', cost: 1, icon: 'coin',
    desc: 'Supply Drops, Spore Spires, and Smuggler Drones award +50% Gold and double Nanite Cores.',
    tier: 1
  },
  thermal_purge_turbo: {
    id: 'thermal_purge_turbo', branch: 'logistics', name: 'Thermodynamic Venting', cost: 2, icon: 'flame',
    desc: 'Thermal Steam Purge cooldown cut in half (-50%) and deals +250 boiling steam damage.',
    req: 'contraband_scavenger', tier: 2
  },
  emergency_blackout: {
    id: 'emergency_blackout', branch: 'logistics', name: 'Emergency Grid EMP', cost: 3, icon: 'shield',
    desc: 'Once per wave, if Bastion lives drop below 6, triggers a 3.5s global EMP stun to all enemies.',
    req: 'thermal_purge_turbo', tier: 3
  }
};

/* ============================================================
   BASTION TD 6.0: THE LIVING PARADOX & REALITY MANIPULATION
   ============================================================ */
const CHRONO_CONFIG = {
  rewindDuration: 5.0,    // seconds
  historyInterval: 0.1,   // sample every 100ms
  historyCapacity: 50,    // 50 * 0.1s = 5.0s
  cooldown: 35.0,         // seconds
  entropyPerUse: 35,      // % entropy added
  maxEntropy: 100,
  entropyDecayRate: 2.5   // % decay per second
};

const NEURAL_SYNAPSE_CONFIG = {
  maxSynapses: 3,
  maxDistance: 4.2 * TILE,
  pairs: {
    'gatling+rail': {
      id: 'gatling_rail',
      name: 'Kinetic Ballistic Accelerator',
      color: '#38bdf8',
      desc: 'Gatling gains +2 Target Pierce; Railgun gains Spinup Acceleration (+50% Rate).'
    },
    'cryo+plasma': {
      id: 'cryo_plasma',
      name: 'Thermonuclear Permafrost',
      color: '#c084fc',
      desc: 'Cryo attacks leave boiling frost puddles that continuously trigger Thermal Shockwave.'
    },
    'tesla+relay': {
      id: 'tesla_relay',
      name: 'Conduit Perimeter Lightning',
      color: '#facc15',
      desc: 'Chain lightning propagates across all active Resonance Laser Beams on the map.'
    }
  }
};

const RECLAIMER_CONFIG = {
  corpseLifetime: 14.0,
  reclaimRange: 3.5 * TILE,
  colossusHp: 850,
  colossusDuration: 18.0,
  droneCount: 4,
  droneDmg: 90,
  shieldAmount: 250
};

const SYNDICATE_CONFIG = {
  spawnWaves: [6, 12, 18],
  gunshipMaxHp: 900,
  bribeCost: 120,
  bribeDurationWaves: 1,
  rewardGold: 220,
  rewardCores: 30,
  forbiddenChip: 'quantum_singularity_chip'
};

/* ============================================================
   BASTION TD 7.0: THE GRAND EXPEDITION & TITAN MECH WARFARE
   ============================================================ */

const TITAN_MECH_CONFIG = {
  speed: 155,
  maxHp: 1200,
  maxBattery: 100,
  batteryDrainPerSec: 2.8,
  batteryRechargeRate: 18.0, // when docked at base
  vulcanDmg: 32,
  vulcanRate: 8.5, // 8.5 shots per sec
  bladeDmg: 360,
  bladeCd: 1.4,
  bladeRadius: 82,
  bladeArc: Math.PI * 0.9,
  color: '#38bdf8',
  bladeColor: '#f59e0b'
};

const DREADNOUGHT_CONFIG = {
  maxCharge: 100,
  chargePerKill: 0.8,
  chargePerWave: 15,
  shadowDuration: 4.0,
  rodsCount: 3,
  rodDmg: 720,
  rodRadius: 140,
  craterDuration: 12.0,
  craterDps: 55
};

const ANOMALY_RELICS = {
  tungsten_ricochet: {
    id: 'tungsten_ricochet',
    name: 'Tungsten Ricochet Core',
    color: '#38bdf8',
    desc: 'All tower range -20%, but projectiles ricochet to 2 additional enemies for 70% damage.',
    tag: 'OFFENSIVE'
  },
  nanite_catalyst: {
    id: 'nanite_catalyst',
    name: 'Nanite Bio-Catalyst',
    color: '#10b981',
    desc: 'Enemy kills refund +4 Gold and accelerate adjacent towers fire rate by +15% for 3 seconds.',
    tag: 'ECONOMY'
  },
  quantum_capacitance: {
    id: 'quantum_capacitance',
    name: 'Zero-Point Capacitance',
    color: '#c084fc',
    desc: 'Grid power capacity +35 MW. All active Commander skills cooldowns reduced by 30%.',
    tag: 'UTILITY'
  },
  berserker_core: {
    id: 'berserker_core',
    name: 'Overcharged Berserker Matrix',
    color: '#f43f5e',
    desc: 'Markas Base takes 2x leak damage, but all defenses gain +50% guaranteed Critical Strikes.',
    tag: 'HIGH-RISK'
  }
};

const ANOMALY_VAULTS = {
  relic_vault: {
    id: 'relic_vault',
    name: 'Precursor Relic Vault',
    color: '#38bdf8',
    icon: 'target',
    desc: 'Access an ancient alien vault containing a game-altering Exotic Relic boon.'
  },
  hazard_vault: {
    id: 'hazard_vault',
    name: 'Nanite Infestation Chamber',
    color: '#f59e0b',
    icon: 'spark',
    desc: 'Purge a volatile hazard nest to harvest +75 Nanite Cores and +350 Gold immediately.'
  },
  smuggler_sanctum: {
    id: 'smuggler_sanctum',
    name: 'Syndicate Black Market Sanctum',
    color: '#c084fc',
    icon: 'coin',
    desc: 'Sacrifice 4 base lives to requisition 2 forbidden Modular Chips directly.'
  }
};

const CYBER_LOGIC_PRESETS = {
  none: { id: 'none', name: 'Default Targeting', desc: 'Standard target priority rules.' },
  shield_buster: {
    id: 'shield_buster',
    name: 'Logic: Shield Annihilator',
    color: '#38bdf8',
    desc: 'IF target shield > 150 -> Overclock energy and prioritize shielded hostiles.'
  },
  thermal_vent: {
    id: 'thermal_vent',
    name: 'Logic: Auto-Heat Regulator',
    color: '#f97316',
    desc: 'IF tower heat > 80% -> Dampen rate to prevent meltdown and seek coldest foes.'
  },
  titan_lock: {
    id: 'titan_lock',
    name: 'Logic: Apex Predator Lock',
    color: '#f43f5e',
    desc: 'IF Boss or Champion hostile is alive -> Lock 100% fire exclusively on them.'
  },
  swarm_flak: {
    id: 'swarm_flak',
    name: 'Logic: Cluster Flak Seeker',
    color: '#10b981',
    desc: 'IF > 3 enemies clustered -> Shift focus to center of hostile swarm.'
  }
};

const MARKET_CONFIG = {
  threshold: 3, // >= 3 of same tower type triggers supply scarcity
  penaltyPerExtra: 0.15, // +15% cost per tower beyond threshold
  discountRatio: 0.15 // -15% cost for unused tower types
};

const HIVEMIND_FORMATIONS = {
  phalanx: {
    id: 'phalanx',
    name: 'Phalanx Vanguard',
    color: '#f97316',
    desc: 'Brute leads escorted by Carrier and Healer with +30% Armor shield.'
  },
  drop_pod: {
    id: 'drop_pod',
    name: 'Drop-Pod Blindspot Raid',
    color: '#ef4444',
    desc: 'Orbital pods drop hostiles directly into unfortified grid sectors.'
  }
};

/* ============================================================
   BASTION TD 8.0: MASTERCLASS AAA/INDIE OVERHAUL SPECIFICATIONS
   ============================================================ */

const MEGASTRUCTURE_CONFIG = {
  ion_uplink: {
    id: 'ion_uplink',
    name: 'Ion Beam Orbital Uplink Array',
    shortName: 'Ion Uplink',
    dockRole: 'Solar Beam',
    color: '#38bdf8',
    size: 2, // 2x2 grid
    cost: 800, // Rebalanced: 280 -> 450 -> 800
    repairCost: 280,
    maxDurability: 3, // Operates for 3 waves before core overload
    power: 25,
    role: 'Solar Laser Pillar',
    desc: '2x2 Orbital relay that channels a continuous solar laser beam (420 DPS). Operational lifespan: 3 waves before core breakdown.',
    beamRadius: 65,
    dps: 420
  },
  drone_carrier: {
    id: 'drone_carrier',
    name: 'Autonomous Drone Carrier Base',
    shortName: 'Drone Base',
    dockRole: 'Drone Hangar',
    color: '#10b981',
    size: 2, // 2x2 grid
    cost: 700, // Rebalanced: 260 -> 400 -> 700
    repairCost: 240,
    maxDurability: 4, // Operates for 4 waves before hangar overhaul
    power: 20,
    role: 'Airborne Carrier Hangar',
    desc: '2x2 Armored hangar launching 4 Interceptors and 2 Repair Bots. Operational lifespan: 4 waves before hangar overhaul.',
    interceptorCount: 4,
    repairBotCount: 2,
    droneDmg: 28,
    droneRate: 2.2
  },
  tectonic_siphon: {
    id: 'tectonic_siphon',
    name: 'Tectonic Resonance Siphon',
    shortName: 'Tectonic',
    dockRole: 'Seismic Drill',
    color: '#f59e0b',
    size: 2, // 2x2 grid
    cost: 950, // Rebalanced: 300 -> 500 -> 950
    repairCost: 330,
    maxDurability: 3, // Operates for 3 waves before drill failure
    power: 30,
    role: 'Seismic Chasm Pulverizer',
    desc: '2x2 Core drill pulsing 250 dmg earthquakes and swallowing low-HP foes. Operational lifespan: 3 waves before drill failure.',
    pulseInterval: 3.0,
    quakeRadius: 180,
    quakeDmg: 250
  }
};

const MULTI_PART_TITAN_CONFIG = {
  parts: {
    carapace: {
      id: 'carapace',
      name: 'Armored Carapace Plating',
      color: '#94a3b8',
      maxHp: 800,
      damageReduction: 0.80, // blocks 80% damage to boss until broken
      breakText: 'CARAPACE SHATTERED! CORE EXPOSED!'
    },
    mortar_pod: {
      id: 'mortar_pod',
      name: 'Bio-Spore Artillery Pod',
      color: '#a3e635',
      maxHp: 500,
      fireInterval: 5.0,
      breakText: 'MORTAR POD SEVERED! ARTILLERY DISABLED!'
    },
    joints: {
      id: 'joints',
      name: 'Locomotive Knee Tendons',
      color: '#f97316',
      maxHp: 650,
      breakText: 'LOCOMOTIVE CRIPPLED! TITAN STAGGERED (6s)!'
    },
    core: {
      id: 'core',
      name: 'Exposed Nerve Core',
      color: '#f43f5e',
      maxHp: 1200,
      critMultiplier: 3.0, // 300% damage when vulnerable
      grappleMultiplier: 4.5 // 450% damage when grappled by Titan Mech
    }
  }
};

const LOGISTICS_CONFIG = {
  types: {
    kinetic_belt: {
      id: 'kinetic_belt',
      name: 'Tungsten Kinetic Belt',
      color: '#fbbf24',
      cost: 25,
      desc: 'Pneumatic conveyer carrying Tungsten Sabot Slugs: +50% Piercing & +35% Fire Rate to connected turrets.'
    },
    cryo_pipe: {
      id: 'cryo_pipe',
      name: 'Super-Cryo Coolant Pipe',
      color: '#38bdf8',
      cost: 25,
      desc: 'High-pressure liquid nitrogen pipe: Dumps 100% turret heat instantly and grants permanent immunity to Overheat.'
    },
    plasma_pipe: {
      id: 'plasma_pipe',
      name: 'Thermonuclear Fuel Conduit',
      color: '#f97316',
      cost: 30,
      desc: 'Magnetic plasma conduit: +40% Explosion Splash Radius and ignites targets with Thermite Incineration.'
    }
  },
  overpressureThreshold: 100
};

const GENE_SPLICING_CONFIG = {
  brute_chitin: {
    id: 'brute_chitin',
    name: 'Brute Bio-Chitin Weave',
    color: '#f43f5e',
    cost: 40, // Cores
    desc: 'All defenses gain reactive bio-shield absorbing first 120 damage per wave.'
  },
  healer_leech: {
    id: 'healer_leech',
    name: 'Bio-Corrosive Leeching',
    color: '#34d399',
    cost: 40,
    desc: 'Projectiles melt 20% enemy armor permanently and every 25 kills restores 1 Base Life.'
  },
  chrono_slip: {
    id: 'chrono_slip',
    name: 'Tachyon Displacement Genome',
    color: '#818cf8',
    cost: 50,
    desc: '15% chance on hit to warp hostile 50px backward along path.'
  }
};

const DARK_TECH_CURIOS = {
  blood_forge: {
    id: 'blood_forge',
    name: 'The Blood-Forge Reactor',
    color: '#e11d48',
    desc: 'All turrets gain +200% Fire Rate & 0 MW Power Cost. SACRIFICE: Lose 1 Base Life every 15s unless 30 hostiles are killed per cycle.'
  },
  singularity_agony: {
    id: 'singularity_agony',
    name: 'Singularity Core of Agony',
    color: '#a855f7',
    desc: 'Hostile kills create mini-black holes sucking in nearby foes. SACRIFICE: All turrets suffer -40% Range penalty.'
  }
};

/* ============================================================
   BASTION TD 9.0: LIVING ECOSYSTEM & NEMESIS NETWORK DATA
   ============================================================ */
const ECOSYSTEM_CONFIG = {
  soil: {
    thermal_ash: {
      id: 'thermal_ash',
      name: 'Thermal Ash & Vitrified Soil',
      color: '#f97316',
      duration: 18.0,
      dps: 45,
      noRegen: true,
      heatSlow: 0.50,
      desc: 'Superheated ground: Deals 45 DPS Burn and suppresses natural regeneration. Turrets dissipate heat 50% slower.'
    },
    frost_slick: {
      id: 'frost_slick',
      name: 'Frost Slick Ice Slide',
      color: '#38bdf8',
      duration: 12.0,
      speedMult: 1.60,
      skidDamage: 120,
      skidStun: 2.0,
      desc: 'Frictionless glacial ice: +60% hostile move speed, but corner turns trigger skid collision (120 dmg + 2s Stun).'
    },
    acid_sinkhole: {
      id: 'acid_sinkhole',
      name: 'Acidic Sinkhole Erosion',
      color: '#84cc16',
      duration: 25.0,
      swallowLight: true,
      slowHeavy: 0.50,
      jitter: 0.25,
      desc: 'Caustic sinkhole: Instantly swallows light units (Scout/Swarm); slows heavy units by 50% and jitters adjacent turrets.'
    }
  },
  weather: {
    clear: {
      id: 'clear',
      name: 'Clear Atmosphere',
      color: '#38bdf8',
      desc: 'Optimal visibility and standard defensive engagement conditions.'
    },
    ion_squall: {
      id: 'ion_squall',
      name: 'Ion Squall Thunderstorm',
      color: '#818cf8',
      interval: 3.5,
      strikeDamage: 150,
      strikeStun: 1.5,
      towerOverchargeDur: 4.0,
      desc: 'Violent atmospheric ionization: Periodic lightning stuns aliens, overcharges metal turrets (+100% Rate), and recharges Titan Mech.'
    },
    spore_fog: {
      id: 'spore_fog',
      name: 'Toxic Spore Fog',
      color: '#a3e635',
      rangePenalty: 0.35,
      desc: 'Dense bio-particulate mist: -35% turret targeting range unless illuminated by Sensor Leylines or energetic beams.'
    }
  }
};

const NEURAL_NEMESIS_CONFIG = {
  profiles: {
    choke_heavy: {
      id: 'choke_heavy',
      name: 'Choke-Point Gauntlet',
      counter: 'sapper',
      desc: '>50% firepower concentrated in tight chokepoint. AI counters with Subterranean Sappers tunneling under defenses.'
    },
    sniper_long_range: {
      id: 'sniper_long_range',
      name: 'Railgun Sniper Dominance',
      counter: 'chaff_skimmer',
      desc: 'Dominant long-distance physical sniper fire. AI counters with Chaff Skimmers projecting aerosol deflection shields.'
    },
    elemental_spam: {
      id: 'elemental_spam',
      name: 'Cryo / Thermal Looping',
      counter: 'thermophile',
      desc: 'Continuous crowd-control and burn loops. AI counters with Thermophiles absorbing ice and fire to surge with shields.'
    },
    mech_brawler: {
      id: 'mech_brawler',
      name: 'Titan Mech Brawler',
      counter: 'harpoon_leecher',
      desc: 'Heavy frontline Mech combat. AI counters with Harpoon Leechers locking movement and draining reactor power.'
    }
  },
  bounty: {
    gold: 100,
    cores: 35,
    exoticChip: 'nemesis_neural_core'
  }
};

const DESTRUCTIBLE_TERRAIN_CONFIG = {
  cragHp: 300,
  rockslideDuration: 20.0,
  rockslideDamage: 250,
  clearingRate: 20, // DPS dealt by heavy hostiles pounding on rubble
  barricadeCost: 40,
  barricadeHp: 400
};

const ECO_MUTATION_CONFIG = {
  gorger: {
    devourRadius: 140,
    eatThreshold: 3
  },
  alpha_gorgon: {
    hpMult: 2.5,
    armor: 0.45,
    rMult: 1.8,
    bountyMult: 3.0
  },
  symbiotic_parasite: {
    hp: 120,
    absorbCc: true
  }
};

/* ============================================================
   BASTION TD 10.0: THE CRUCIBLE OF ASCENDANCY DATA SPECIFICATIONS
   ============================================================ */

const CRUCIBLE_GAMBITS = {
  blood_oath: {
    id: 'blood_oath',
    name: 'Blood Oath of the Vanguard',
    icon: 'target',
    color: '#ef4444',
    risk: 'Lethal',
    desc: 'Base HP is forced to 1 Live! A single breach triggers instant game over. Hostile speed +25%.',
    rewardDesc: '+200% Gold Interest, +3 Nanite Cores, and guaranteed random Modular Chip.',
    bonusInterest: 2.0,
    bonusCores: 3,
    grantChip: true
  },
  meltdown: {
    id: 'meltdown',
    name: 'Thermodynamic Meltdown',
    icon: 'spark',
    color: '#f97316',
    risk: 'Extreme',
    desc: 'All towers produce 3x thermal heat. Overheating >100% causes violent detonation and destruction.',
    rewardDesc: '100% Guaranteed Critical Strike on all towers and +50% explosive AoE radius.',
    critRate: 1.0,
    critMult: 2.0,
    splashBoost: 1.5
  },
  void_tithe: {
    id: 'void_tithe',
    name: 'Cursed Tithe of the Void',
    icon: 'spark',
    color: '#a855f7',
    risk: 'High',
    desc: 'Megastructure lifespan reduced to 1 wave (seizes immediately after wave). Repair cost +100%.',
    rewardDesc: 'Megastructure damage quadrupled (4x damage output; Ion Uplink deals 1,680 DPS!).',
    megaDmgMult: 4.0
  },
  blind_perimeter: {
    id: 'blind_perimeter',
    name: 'Blinded Perimeter',
    icon: 'flag',
    color: '#64748b',
    risk: 'Moderate',
    desc: 'Battlefield covered in impenetrable combat fog. Tower targeting range reduced by 30%.',
    rewardDesc: 'Every enemy defeated drops double gold (2x Gold bounty).',
    goldMult: 2.0,
    rangePenalty: 0.70
  }
};

const PHOTON_PRISM_CONFIG = {
  cost: 60,
  size: 1,
  color: '#38bdf8',
  glowColor: '#818cf8',
  backfireStun: 4.0,
  deflectAngleStep: Math.PI / 2, // 90 degrees rotation
  singularitySlow: 0.60,
  singularityShred: 0.10, // 10% armor shred per sec in pen
  name: 'Photon Reflection Prism',
  desc: 'Optical prism that bends energy lasers and sabot rounds 90°. Aligning 3 prisms forms a Singularity Pen stasis field!'
};

const ENIGMA_BOSS_CONFIG = {
  polarities: ['thermal', 'cryo', 'conductive'],
  cycleInterval: 8.0, // Shifts element every 8 seconds
  thermal: {
    color: '#f97316',
    name: 'Thermal Resonance',
    absorbs: 'plasma', // heals 150% from plasma
    vulnerable: 'cryo', // takes 200% damage from cryo
    immuneDesc: 'Absorbs Plasma & Heat to Heal. Vulnerable to Cryo!'
  },
  cryo: {
    color: '#38bdf8',
    name: 'Cryogenic Sheath',
    absorbs: 'cryo', // immune/heals from freeze
    vulnerable: 'phys', // takes 200% from gatling/rail
    immuneDesc: 'Absorbs Freeze & Slow. Vulnerable to Kinetic Sabot!'
  },
  conductive: {
    color: '#c084fc',
    name: 'Superconductor Matrix',
    absorbs: 'energy', // reflects tesla lightning
    vulnerable: 'plasma', // vulnerable to plasma splash
    immuneDesc: 'Reflects Tesla Lightning. Vulnerable to Plasma Explosions!'
  },
  devastatorChargeTime: 12.0, // 12 seconds countdown to apocalyptic wipe
  catalystPylons: 3 // Pylons spawned around map to interrupt wipe
};

const PANDORA_RELICS = {
  glass_monolith: {
    id: 'glass_monolith',
    name: 'The Glass Monolith',
    color: '#f43f5e',
    buff: '+80% All Tower & Defense Damage',
    drawback: '+50% Higher Construction & Repair Gold Costs',
    dmgMult: 1.80,
    costMult: 1.50
  },
  midas_transmutation: {
    id: 'midas_transmutation',
    name: "Midas' Transmutation",
    color: '#fbbf24',
    buff: '+100% Gold Dropped from Defeated Enemies',
    drawback: 'Gold drops as physical coins expiring in 3.5s before rotting',
    coinLifespan: 3.5,
    coinBonus: 2.0
  },
  chrono_debt: {
    id: 'chrono_debt',
    name: 'Chrono-Debt Matrix',
    color: '#818cf8',
    buff: 'Emergency 8-Second Time Rewind at Will (Key [Z])',
    drawback: 'Every rewind spawns an extra Berserk Champion on the next wave',
    rewindDuration: 8.0
  }
};

const SKILL_PROFILER_CONFIG = {
  highThreshold: 1.35,
  lowThreshold: 0.70,
  antimatterBonusSpeed: 1.30,
  antimatterTrialZoneRadius: 180,
  airdropGoldReward: 120,
  airdropEmpDuration: 3.0
};

/* ============================================================
   BASTION TD 11.0: THE INFINITE CHRONICLES DATA SPECIFICATIONS
   ============================================================ */

const EXPEDITION_NODE_TYPES = {
  combat: { id: 'combat', name: 'Combat Sector', icon: 'target', color: '#f59e0b', desc: 'Standard hostile wave incursion. Yields tactical gold and combat XP.' },
  elite: { id: 'elite', name: 'Elite Crucible', icon: 'spark', color: '#ef4444', desc: 'High-threat sector with Champion hostiles. Guarantees Prismatic Relic and Nanite Cores.' },
  black_market: { id: 'black_market', name: 'Smuggler Black Market', icon: 'coin', color: '#fbbf24', desc: 'Underground trading depot. Barter cores for prototype weapons and mercenary drones.' },
  void_shrine: { id: 'void_shrine', name: 'Mystery Void Shrine', icon: 'flag', color: '#a855f7', desc: 'Ancient alien obelisk. Offers cursed pacts with extreme risk and transcendent rewards.' },
  rest_depot: { id: 'rest_depot', name: 'Overhaul Engineering Depot', icon: 'wrench', color: '#38bdf8', desc: 'Forward defense repair depot. Restores all defenses, vents heat, and repairs megastructures.' },
  cataclysm_gate: { id: 'cataclysm_gate', name: 'Cataclysm Apex Gate', icon: 'shield', color: '#ec4899', desc: 'Apex confrontation with a procedurally evolved Colossal Titan Boss.' }
};

function generateExpeditionTree(seed) {
  const rng = (s) => {
    let t = s += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
  let curSeed = seed || Date.now();
  const nextRng = () => rng(curSeed++);

  const sectors = ['foundry', 'biolab', 'core', 'glacial'];
  const nodes = [];

  // Tier 0: Landing Zone (1 node)
  nodes.push({
    id: 'node_0_0',
    tier: 0,
    type: 'combat',
    sectorId: 'foundry',
    name: 'Sector Entry: Foundry Perimeter',
    color: '#f59e0b',
    icon: 'target',
    cleared: false,
    active: true,
    connections: ['node_1_0', 'node_1_1']
  });

  // Tier 1: Two diverging sectors
  nodes.push({
    id: 'node_1_0',
    tier: 1,
    type: 'combat',
    sectorId: 'biolab',
    name: 'Biolab Xenomorphic Spores',
    color: '#84cc16',
    icon: 'target',
    cleared: false,
    active: false,
    connections: ['node_2_0', 'node_2_1']
  });
  nodes.push({
    id: 'node_1_1',
    tier: 1,
    type: nextRng() > 0.5 ? 'void_shrine' : 'black_market',
    sectorId: 'foundry',
    name: 'Smuggler Relay Depot',
    color: '#fbbf24',
    icon: 'coin',
    cleared: false,
    active: false,
    connections: ['node_2_1', 'node_2_2']
  });

  // Tier 2: Three sectors
  nodes.push({
    id: 'node_2_0',
    tier: 2,
    type: 'elite',
    sectorId: 'glacial',
    name: 'Cryogenic Crucible Rift',
    color: '#ef4444',
    icon: 'spark',
    cleared: false,
    active: false,
    connections: ['node_3_0']
  });
  nodes.push({
    id: 'node_2_1',
    tier: 2,
    type: 'void_shrine',
    sectorId: 'core',
    name: 'Void Anomaly Shrine',
    color: '#a855f7',
    icon: 'flag',
    cleared: false,
    active: false,
    connections: ['node_3_0', 'node_3_1']
  });
  nodes.push({
    id: 'node_2_2',
    tier: 2,
    type: 'combat',
    sectorId: 'core',
    name: 'Magma Core Sub-Level',
    color: '#f97316',
    icon: 'target',
    cleared: false,
    active: false,
    connections: ['node_3_1']
  });

  // Tier 3: Two pre-boss preparation hubs
  nodes.push({
    id: 'node_3_0',
    tier: 3,
    type: 'rest_depot',
    sectorId: 'foundry',
    name: 'Engineering Overhaul Depot',
    color: '#38bdf8',
    icon: 'wrench',
    cleared: false,
    active: false,
    connections: ['node_4_0']
  });
  nodes.push({
    id: 'node_3_1',
    tier: 3,
    type: 'elite',
    sectorId: 'core',
    name: 'Apex Vanguard Gauntlet',
    color: '#ef4444',
    icon: 'spark',
    cleared: false,
    active: false,
    connections: ['node_4_0']
  });

  // Tier 4: Cataclysm Boss Gate
  nodes.push({
    id: 'node_4_0',
    tier: 4,
    type: 'cataclysm_gate',
    sectorId: 'core',
    name: 'Cataclysm Apex Colossus',
    color: '#ec4899',
    icon: 'shield',
    cleared: false,
    active: false,
    connections: []
  });

  return nodes;
}

const CHIMERA_PREFIXES = {
  glacial: {
    id: 'glacial',
    name: 'Glacial',
    color: '#38bdf8',
    desc: 'Infuses projectiles with liquid nitrogen. Hits slow hostiles by 35% and deal +20% damage to already chilled targets.'
  },
  thermobaric: {
    id: 'thermobaric',
    name: 'Thermobaric',
    color: '#f97316',
    desc: 'Explosive thermobaric warheads. Grants +45% explosive splash radius and burns targets for 3 seconds.'
  },
  singularity: {
    id: 'singularity',
    name: 'Singularity',
    color: '#a855f7',
    desc: 'Gravitational collapse rounds. 20% chance on impact to spawn a micro-vortex pulling nearby foes together.'
  },
  vanguard: {
    id: 'vanguard',
    name: 'Vanguard',
    color: '#34d399',
    desc: 'Titan-grade optical sensors. Grants +40% targeting range and +20% kinetic armor piercing.'
  },
  hyper_thermal: {
    id: 'hyper_thermal',
    name: 'Hyper-Thermal',
    color: '#ef4444',
    desc: 'Supercharged plasma feeds. Grants +65% attack rate but generates +2 heat units per shot.'
  }
};

const CHIMERA_SUFFIXES = {
  of_ricochet: {
    id: 'of_ricochet',
    name: 'of Ricochet',
    color: '#fbbf24',
    desc: 'Reflective alloy sabots. Projectiles bounce to 2 additional nearby hostiles dealing 60% splash damage.'
  },
  of_fission: {
    id: 'of_fission',
    name: 'of Fission',
    color: '#e11d48',
    desc: 'Unstable isotope cores. Slain hostiles violently burst into 3 seeking shrapnel clusters.'
  },
  of_execution: {
    id: 'of_execution',
    name: 'of Execution',
    color: '#c084fc',
    desc: 'Neural reaper matrix. Deals +120% true critical damage against enemies below 30% maximum HP.'
  },
  of_midas: {
    id: 'of_midas',
    name: 'of Midas',
    color: '#eab308',
    desc: 'Alchemical transmutation. Every 4th shot directly extracts +3 Gold from target enemy.'
  },
  of_superconductor: {
    id: 'of_superconductor',
    name: 'of Superconductor',
    color: '#818cf8',
    desc: 'Zero-resistance coils. Discharges electric arcs to 3 adjacent targets with 40% chance to briefly stun.'
  }
};

const RULE_BENDING_RELICS = {
  temporal_battery: {
    id: 'temporal_battery',
    name: 'Temporal Siphon Battery',
    color: '#38bdf8',
    desc: 'During Bullet-Time or Pause, towers accumulate kinetic charge released as a 1,200 damage piercing laser upon resume.'
  },
  transmutation_chamber: {
    id: 'transmutation_chamber',
    name: 'Transmutation Chamber',
    color: '#a855f7',
    desc: 'Upgrades 1 random Tier I tower directly into a Tier III Branch for free, but disables the ability to sell defenses.'
  },
  symbiotic_parasite: {
    id: 'symbiotic_parasite',
    name: 'Symbiotic Parasite Colony',
    color: '#f43f5e',
    desc: 'Sacrifices 1 Markas Live every 3 waves, but all constructed towers gain a massive +85% attack rate boost.'
  },
  quantum_reroute: {
    id: 'quantum_reroute',
    name: 'Quantum Power Reroute',
    color: '#10b981',
    desc: 'Channels total grid power directly into weapon amplifiers: every 10 MW of power increases all tower damage by +15%.'
  }
};

const NEMESIS_GENOME_TRAITS = {
  kinetic_dissipation: {
    id: 'kinetic_dissipation',
    name: 'Kinetic Dissipation Shell',
    color: '#94a3b8',
    desc: 'Absorbs ballistic impacts: takes -60% damage from Gatling & Railgun, but takes +150% damage from Tesla & Plasma.',
    counterType: 'phys'
  },
  cryo_metabolic: {
    id: 'cryo_metabolic',
    name: 'Cryo-Metabolic Adrenaline',
    color: '#38bdf8',
    desc: 'Immune to freeze & slow. Being chilled stimulates adrenal glands, surging movement speed by +50%!',
    counterType: 'cryo'
  },
  swarm_fission: {
    id: 'swarm_fission',
    name: 'Swarm Fission Reaction',
    color: '#ef4444',
    desc: 'When receiving >25% maximum HP damage in a single hit, unit violently splits into 3 fast mini-skitterers.',
    counterType: 'plasma'
  },
  resonance_stealth: {
    id: 'resonance_stealth',
    name: 'Resonance Stealth Cloak',
    color: '#c084fc',
    desc: 'Unit activates cloaking camouflage when passing within 140px of high-power towers (>= 6 MW load).',
    counterType: 'energy'
  }
};

const QUANTUM_HEAT_MODIFIERS = {
  heat_speed: {
    id: 'heat_speed',
    name: 'Vanguard Thrusters',
    heat: 1,
    color: '#38bdf8',
    desc: 'Hostile movement speed increased by +15% across all sectors.'
  },
  heat_costs: {
    id: 'heat_costs',
    name: 'Supply Line Embargo',
    heat: 2,
    color: '#f59e0b',
    desc: 'All tower construction and upgrade gold costs increased by +20%.'
  },
  heat_armor: {
    id: 'heat_armor',
    name: 'Reinforced Carapace',
    heat: 3,
    color: '#f97316',
    desc: 'All hostiles gain +40 base Armor and +15% damage resistance.'
  },
  heat_bosses: {
    id: 'heat_bosses',
    name: 'Dual Colossi Protocol',
    heat: 5,
    color: '#ef4444',
    desc: 'Boss encounters spawn TWO Titan Colossi simultaneously with split HP!'
  },
  heat_overheat: {
    id: 'heat_overheat',
    name: 'Volatile Meltdown',
    heat: 4,
    color: '#dc2626',
    desc: 'Towers whose heat exceeds 100% explode violently, destroying the tower.'
  },
  heat_permadeath: {
    id: 'heat_permadeath',
    name: 'Ironclad Command',
    heat: 5,
    color: '#7c3aed',
    desc: 'Base HP is hard-capped at 3 Lives for the entire expedition. Markas healing disabled.'
  },
  heat_extinction: {
    id: 'heat_extinction',
    name: 'Absolute Extinction',
    heat: 5,
    color: '#ec4899',
    desc: 'Enigma bosses have 4 shifting polarities, hostile HP doubled (+100%), double Champion affixes.'
  }
};

const CHAOS_INCURSIONS = {
  smuggler_heist: {
    id: 'smuggler_heist',
    name: 'Smuggler Cargo Heist',
    color: '#fbbf24',
    duration: 15.0,
    rewardGold: 250,
    rewardCores: 8,
    desc: 'Neutral high-speed smuggler vessel crossing sector! Intercept before it escapes in 15s to claim +250G and cores!'
  },
  anomaly_rift: {
    id: 'anomaly_rift',
    name: 'Void Anomaly Tear',
    color: '#a855f7',
    duration: 20.0,
    desc: 'Dimensional tear opened! Continuously leaks Void Horrors until sealed by clicking or triggering an orbital skill!'
  },
  solar_emp_storm: {
    id: 'solar_emp_storm',
    name: 'Solar EMP Storm Front',
    color: '#38bdf8',
    duration: 8.0,
    desc: 'Solar flare disruption: 50% of grid power is knocked offline! Towers throttled until power stabilizes!'
  }
};

const DYNAMIC_ENTROPY_CONFIG = {
  morphIntervalWaves: 4,
  maxDetoursPerSector: 2,
  cragCollapseDamage: 400
};

/* ============================================================
   12.0 SOVEREIGN DEPTH & STRATEGIC LOGISTICS CONFIGURATION
   ============================================================ */

const MUNITIONS_LOGISTICS_CONFIG = {
  types: {
    kinetic: {
      id: 'kinetic',
      name: 'Solid Kinetic Shells',
      color: '#f59e0b',
      max: 1000,
      start: 1000,
      resupplyPerWave: 250,
      towers: ['gatling', 'rail']
    },
    plasma: {
      id: 'plasma',
      name: 'Compressed Plasma Cells',
      color: '#38bdf8',
      max: 150,
      start: 150,
      resupplyPerWave: 35,
      towers: ['plasma', 'ion_uplink', 'fusion_hellfire', 'fusion_deathray']
    },
    cryo: {
      id: 'cryo',
      name: 'Liquid Cryo Coolant',
      color: '#06b6d4',
      max: 80,
      start: 80,
      resupplyPerWave: 20,
      towers: ['cryo', 'fusion_zero']
    }
  },
  policies: {
    standard: {
      id: 'standard',
      name: 'Standard Issue',
      color: '#38bdf8',
      fireRateMult: 1.0,
      ammoBurnMult: 1.0,
      desc: 'Nominal consumption & fire rate across all weapon systems.'
    },
    barrage: {
      id: 'barrage',
      name: 'Full Military Barrage',
      color: '#ef4444',
      fireRateMult: 1.25,
      ammoBurnMult: 2.0,
      desc: '+25% Fire Rate, x2.0 Ammo Burn rate.'
    },
    ration: {
      id: 'ration',
      name: 'Strict Conservation',
      color: '#10b981',
      fireRateMult: 0.85,
      ammoBurnMult: 0.5,
      critBonus: 0.10,
      desc: '-15% Fire Rate, -50% Ammo Burn, +10% Crit Chance.'
    }
  }
};

const SOVEREIGN_EDICTS = {
  edict_steel: {
    id: 'edict_steel',
    waveReq: 5,
    name: 'Edict of Kinetic Industry',
    color: '#f59e0b',
    icon: 'zap',
    desc: '+40% Kinetic damage & +1 pierce. Energy weapons +50% power drain; Cryo towers cost +35% gold.',
    bonus: { kineticDmg: 0.40, pierce: 1, energyPowerMult: 1.5, cryoCostMult: 1.35 }
  },
  edict_subzero: {
    id: 'edict_subzero',
    waveReq: 5,
    name: 'Edict of Sub-Zero Synchronicity',
    color: '#06b6d4',
    icon: 'shield',
    desc: 'Freeze duration +60% and deals +50% brittle damage. Fire & plasma burn effects disabled.',
    bonus: { freezeDurMult: 1.6, brittleDmgMult: 1.5, disableBurn: true }
  },
  edict_automation: {
    id: 'edict_automation',
    waveReq: 5,
    name: 'Edict of Autonomous Logistics',
    color: '#10b981',
    icon: 'wrench',
    desc: '+100% Ammo max reserves & +50% resupply. Tower dismantle refund reduced to 0%.',
    bonus: { ammoReservesMult: 2.0, resupplyMult: 1.5, noRefund: true }
  },
  edict_fission: {
    id: 'edict_fission',
    waveReq: 10,
    name: 'Edict of Hyper-Fission',
    color: '#e11d48',
    icon: 'burn',
    desc: '+50% Plasma splash radius & +35% damage. Grid recovery is 30% slower.',
    bonus: { plasmaSplash: 0.50, plasmaDmg: 0.35, gridRecoveryMult: 0.7 }
  },
  edict_cybernetic: {
    id: 'edict_cybernetic',
    waveReq: 10,
    name: 'Edict of Cybernetic Neural Grid',
    color: '#8b5cf6',
    icon: 'radar',
    desc: 'All towers gain +1 Modular Chip socket. Base lives permanently reduced by 5.',
    bonus: { extraChipSlot: 1, livesPenalty: 5 }
  },
  edict_void: {
    id: 'edict_void',
    waveReq: 10,
    name: 'Edict of Void Transcendence',
    color: '#ec4899',
    icon: 'up',
    desc: 'Chrono-Echo Splicer rewinds 8 seconds instead of 5, +50% Echo damage. Enemy speed +10%.',
    bonus: { chronoBonus: 3, echoDmgMult: 1.5, enemySpeedMult: 1.10 }
  }
};

const HARMONIC_LATTICE_CONFIG = {
  singularity: {
    id: 'singularity',
    towers: ['tesla', 'cryo', 'plasma'],
    name: 'Singularity Crucible',
    color: '#818cf8',
    desc: 'Gravitational stasis field (-50% speed, -100% shields stripped in triangle)'
  },
  kinetic_grid: {
    id: 'kinetic_grid',
    towers: ['rail', 'gatling', 'relay'],
    name: 'Hyper-Velocity Kinetic Grid',
    color: '#f59e0b',
    desc: 'Ballistic acceleration field (+25% bullet velocity, Gatling shots gain +2 pierce)'
  }
};

const CORRUPTED_CHIPS = {
  glass_annihilator: {
    id: 'glass_annihilator',
    name: 'Glass Annihilator Core',
    color: '#ef4444',
    desc: '+120% Crit Damage, Infinite Range, but 3x Ammo Burn & Cannot target Air.',
    stats: { critDmg: 1.20, range: 9999, ammoBurn: 3.0, groundOnly: true }
  },
  symbiotic_leech: {
    id: 'symbiotic_leech',
    name: 'Symbiotic Leech Core',
    color: '#10b981',
    desc: '+2 Gold on kill & repairs Mech hull, but consumes -15 MW power while idle.',
    stats: { bonusGold: 2, mechHeal: 10, idlePowerDrain: 15 }
  },
  chaos_cascade: {
    id: 'chaos_cascade',
    name: 'Chaos Cascade Regulator',
    color: '#a855f7',
    desc: 'Alternates ammo types ignoring enemy immunities, but 3% chance per shot to damage allied Barricades.',
    stats: { omniType: true, friendlyFireChance: 0.03 }
  }
};

/* ============================================================
   13.0 VISCERAL RESONANCE & KINETIC TRANSCENDENCE CONFIGURATION
   ============================================================ */

const VISCERAL_CONFIG = {
  overkill: {
    debrisMin: 3,
    debrisMax: 6,
    arcDischargeThreshold: 25,
    arcDischargeRatio: 0.70,
    arcRange: 130
  },
  combos: {
    streakWindow: 1.1,
    tiers: [
      { count: 5, label: 'DECIMATION!', color: '#fbbf24', shake: 3.5, bonusBounty: 0 },
      { count: 10, label: 'ANNIHILATION!', color: '#f97316', shake: 6.0, bonusBounty: 0.10 },
      { count: 20, label: 'APEX GODLIKE RAMPAGE!', color: '#c084fc', shake: 10.0, bonusBounty: 0.20 }
    ]
  },
  aegis: {
    triggerLifeThreshold: 2,
    bulletTimeDuration: 3.0,
    bulletTimeScale: 0.35,
    overchargeDuration: 10.0,
    repulsorPushTiles: 3
  },
  parry: {
    distancePx: 75,
    reflectedDamageMultiplier: 3.5,
    staggerDuration: 2.5,
    hitStopDuration: 0.12
  },
  cadence: {
    windowSeconds: 3.0,
    overdriveDuration: 6.0,
    fireRateBoost: 0.60
  },
  chronosSpear: {
    laserWarmup: 1.0,
    hpDamagePct: 0.70,
    gravityChasmDuration: 8.0,
    chasmRadius: 110,
    shake: 22.0
  },
  mechRadio: {
    voiceLines: {
      engage: 'Vanguard-01: Systems optimal. Engaging hostiles.',
      pacified: 'Vanguard-01: Chokepoint pacified. Threats eliminated.',
      critical: 'Warning: Hull at 25%! Diverting auxiliary flux.',
      parry: 'Vanguard-01: Incoming heavy ordnance deflected!',
      aegis: 'Citadel critical! Emergency Aegis capacitors fired!'
    }
  }
};

/* ============================================================
   BASTION TD 14.0: THE OMNI-RESONANCE MATRIX CONFIGURATIONS
   ============================================================ */

const FRANKENSTEIN_FOUNDRY_CONFIG = {
  chassis: {
    pneumatic_biped: {
      name: 'Pneumatic Biped',
      desc: 'Mobile walker. Slowly traverses adjacent empty tiles to adjust line of fire.',
      speed: 25,
      cost: 75,
      hp: 350,
      color: '#38bdf8'
    },
    highground_bastion: {
      name: 'High-Ground Bastion',
      desc: 'Reinforced stationary chassis. Grants +40% Range and immunity to stun/EMP.',
      rangeMult: 1.40,
      cost: 60,
      hp: 550,
      color: '#fbbf24'
    },
    hex_hover_drone: {
      name: 'Hex-Hover Drone',
      desc: 'Floating aerial platform. Orbits its deployment anchor tile in a 40px radius circle.',
      orbitRadius: 40,
      orbitSpeed: 1.2,
      cost: 90,
      hp: 280,
      color: '#c084fc'
    }
  },
  payloads: {
    tachyon_rail: {
      name: 'Tachyon Hyper-Rail',
      type: 'phys',
      damage: 180,
      rate: 0.8,
      pierce: 5,
      range: 4.5,
      color: '#38bdf8'
    },
    cluster_mortar: {
      name: 'Cluster Swarm Mortar',
      type: 'plasma',
      damage: 120,
      rate: 0.6,
      shrapnelCount: 4,
      range: 3.5,
      splashRad: 55,
      color: '#f97316'
    },
    tesla_arc: {
      name: 'Tesla Arc Caster',
      type: 'energy',
      damage: 85,
      rate: 1.6,
      chainTargets: 4,
      range: 3.0,
      color: '#a855f7'
    },
    cryo_chemical: {
      name: 'Cryo-Chemical Sprayer',
      type: 'cryo',
      damage: 45,
      rate: 4.0,
      slow: 0.60,
      range: 2.8,
      color: '#67e8f9'
    }
  },
  cpus: {
    apex_sniper: {
      name: 'Apex Sniper Core',
      desc: 'Always targets the highest current HP hostile in range with +35% Crit Chance.',
      critChance: 0.35,
      prio: 'boss'
    },
    overkill_dynamo: {
      name: 'Overkill Dynamo Core',
      desc: '50% of overkill damage generated is refunded directly as munitions supply.',
      ammoRefundRatio: 0.50
    },
    recoil_accelerator: {
      name: 'Recoil Accelerator Core',
      desc: 'Continuous firing ramps up attack speed by +10% per second up to +80%.',
      maxRamp: 0.80,
      rampRate: 0.10
    },
    martyr_capacitor: {
      name: 'Martyr Capacitor Core',
      desc: 'When HP reaches 0, detonates in a cataclysmic 600 flat damage nuclear explosion.',
      deathDmg: 600,
      deathRadius: 100
    }
  }
};

const ALCHEMY_MATRIX_CONFIG = {
  steamCloud: {
    duration: 6.0,
    radius: 65,
    enemyAccuracyPenalty: 0.40,
    laserRefractionAoE: 1.8
  },
  bioGas: {
    duration: 8.0,
    radius: 70,
    thermobaricDmg: 450,
    thermobaricRadius: 110
  },
  gravitationalSlingshot: {
    velocityMult: 5.0,
    damageMult: 2.5,
    infinitePierce: true
  }
};

const SENTIENT_HIVEMIND_CONFIG = {
  cannibalism: {
    feedRadius: 85,
    corpseFeedTime: 2.5,
    feedsToMetamorphosis: 3
  },
  apexJuggernaut: {
    name: 'Abyssal Apex Juggernaut',
    hpMult: 4.5,
    armor: 0.65,
    speed: 40,
    color: '#831843'
  },
  sapperBreach: {
    killboxTowerThreshold: 6,
    breachDistanceTiles: 4
  }
};

const QUANTUM_BOURSE_CONFIG = {
  initialPrices: {
    kinetic: 1.0,
    plasma: 2.5,
    cryo: 4.0
  },
  voidBargains: {
    blood_conduit: {
      name: 'The Blood Conduit',
      desc: 'Zero munition burn for all towers, but markas loses 1 life every 45s. +150% Global Crit Damage.',
      critBonus: 1.50,
      lifeDrainInterval: 45
    },
    chronos_bankruptcy: {
      name: 'Chronos Bankruptcy',
      desc: 'Gain 2,000 Gold immediately, but all tower reload rates are halved (-50% SPD) for 3 waves.',
      instantGold: 2000,
      waveDuration: 3,
      speedPenalty: 0.50
    },
    quantum_singularity_bond: {
      name: 'Quantum Singularity Bond',
      desc: 'Grid power capacity tripled (+200%), but any electrical failure instantly causes catastrophic Meltdown.',
      powerMult: 3.0
    }
  }
};

const TITAN_EXOSUIT_CONFIG = {
  liftRange: 60,
  overchargeTetherCost: 25,
  overchargeTetherDuration: 8.0,
  overchargeTetherSpeedMult: 2.5,
  archetypes: {
    vanguard: {
      name: 'Vanguard Juggernaut',
      desc: 'Balanced brawler equipped with Hydraulic Thermal Blade, Vulcan cannon, and Aegis Parry.',
      hp: 1200,
      speed: 155,
      bladeDmg: 360,
      vulcanDmg: 32
    },
    phantom: {
      name: 'Phantom Stalker',
      desc: 'High-speed assassin. Phase-Blink dash through enemies and deploy monofilament wire nets.',
      hp: 800,
      speed: 220,
      bladeDmg: 520,
      vulcanDmg: 24,
      blinkCd: 4.0
    },
    archon: {
      name: 'Archon Siege Battery',
      desc: 'Colossal mobile artillery. Deploys into a stationary Heavy Ion Cannon turret.',
      hp: 1800,
      speed: 100,
      bladeDmg: 200,
      vulcanDmg: 65,
      siegeDmg: 850
    }
  }
};

/* ============================================================
   BASTION TD 15.0: APEX ASCENDANT CONFIGURATIONS
   ============================================================ */

const CHRONO_NEXUS_CONFIG = {
  anchorDuration: 12.0,
  echoDmgRatio: 0.75,
  paradoxThreshold: 0.35,
  paradoxBacklashDmg: 30,
  maxEchoEvents: 80
};

const DNTM_CONFIG = {
  evalInterval: 4.0,
  thresholds: {
    killboxDensity: 6, // >= 6 towers within 3.2 tiles
    elementMonopoly: 0.60, // >= 60% damage of same type
    mechReliance: 0.50, // >= 50% mech active time
    goldHoarding: 2000 // >= 2000 unspent gold
  },
  counters: {
    seismic_sapper: {
      name: 'Seismic Sapper',
      hp: 650,
      speed: 48,
      subterranean: true,
      eruptDuration: 2.5,
      disableRadius: 2.5 * 40
    },
    chameleon_carapace: {
      reflectPct: 0.40,
      armorBonus: 0.30
    },
    harpoon_walker: {
      name: 'Harpoon Colossus',
      hp: 1400,
      speed: 35,
      tetherRange: 180,
      tetherPullSpeed: 45
    },
    gold_eater: {
      name: 'Corrosive Gold-Devourer',
      hp: 420,
      speed: 85,
      goldDrainPct: 0.08
    }
  }
};

const GEOMORPHIC_CONFIG = {
  fissureLength: 8,
  fissureDps: 140,
  fissureSlow: 0.40,
  fissureDuration: 25.0,
  zeroGravityDuration: 8.0,
  zeroGravityRadius: 75,
  zeroGravitySlow: 0.85,
  zeroGravityJuggleMult: 3.0,
  ionSiphonMwBonus: 50
};

const CYBER_ENGRAMS_DATABASE = {
  prefixes: {
    singularity: {
      id: 'singularity',
      name: 'Singularity-',
      color: '#818cf8',
      desc: 'Proyekil menciptakan tarikan gravitasi 65px di titik impak.',
      pullRadius: 65,
      pullStrength: 80
    },
    superconductive: {
      id: 'superconductive',
      name: 'Superconductive-',
      color: '#38bdf8',
      desc: 'Melompatkan 85% kerusakan ke 4 target tambahan melalui busur petir.',
      chainTargets: 4,
      chainRatio: 0.85
    },
    chronos: {
      id: 'chronos',
      name: 'Chronos-',
      color: '#06b6d4',
      desc: 'Memperlambat aliran waktu target sebesar -50% selama 3 detik.',
      timeSlow: 0.50,
      slowDuration: 3.0
    },
    vampiric: {
      id: 'vampiric',
      name: 'Vampiric-',
      color: '#f43f5e',
      desc: 'Setiap multi-kill mengembalikan +15 amunisi kinetik dan +10 MW cadangan daya.',
      ammoRefund: 15,
      powerRecharge: 10
    }
  },
  suffixes: {
    supernova: {
      id: 'supernova',
      name: '...of the Supernova',
      color: '#f97316',
      desc: 'Kematian target memicu ledakan kosmik setara 350% dari sisa overkill damage.',
      overkillExplosionMult: 3.50,
      radius: 90
    },
    dreadnought: {
      id: 'dreadnought',
      name: '...of the Dreadnought',
      color: '#fbbf24',
      desc: 'Kerusakan menara meningkat permanen +8% setiap gelombang bertahan (hingga +160%).',
      scalingPerWave: 0.08,
      maxScaling: 1.60
    },
    void_collapse: {
      id: 'void_collapse',
      name: '...of Void Collapse',
      color: '#c084fc',
      desc: 'Mengubah 100% kerusakan menjadi True Void Damage (menembus perisai dan armor).',
      trueDamage: true
    }
  }
};

const ADRENALINE_GAMBLE_CONFIG = {
  maxStreak: 5,
  bountyMults: [1.0, 1.5, 2.2, 3.5, 5.0],
  hostileSpeedBuffs: [0, 0.12, 0.25, 0.40, 0.60]
};

/* ============================================================
   BASTION TD 16.0: ADAPTIVE ENTROPY MATRIX CONFIGURATIONS
   ============================================================ */

const ENTROPY_CONFIG = {
  // Spatial Clumping (Anti-Killbox)
  hhiThreshold: 0.65,
  flankWarningDuration: 5.0,
  flankDuration: 28.0,
  clusterOverheatThreshold: 6,

  // Shannon Diversity (Anti-Monoculture)
  shannonMonoThreshold: 0.65,
  prismaticWindow: 2.5,
  prismaticDamageMult: 3.0,
  supplyStrainThreshold: 6,

  // Treasury Stagnation (Anti-Gold Hoarding)
  tsiThreshold: 0.70,
  siphonRate: 25,
  heistBountyMult: 1.50,

  // Mech Over-Reliance
  mechKillRatioThreshold: 0.50,
  stalkerSpawnRate: 15.0,

  // CC Lockout (Anti-Permastun)
  ccLockoutThreshold: 4.5,
  frenzyDuration: 5.0,
  thermalShockPct: 0.40,

  // Tactical Versatility Ledger (TVM)
  ranks: {
    D: { minScore: 0, mult: 0.8, color: '#94a3b8', name: 'Stale' },
    C: { minScore: 40, mult: 1.0, color: '#38bdf8', name: 'Adequate' },
    B: { minScore: 60, mult: 1.25, color: '#4ade80', name: 'Tactician' },
    A: { minScore: 75, mult: 1.50, color: '#fbbf24', name: 'Strategist' },
    S: { minScore: 85, mult: 1.80, color: '#f97316', name: 'Mastermind' },
    SS: { minScore: 92, mult: 2.10, color: '#c084fc', name: 'Ascendant' },
    SSS: { minScore: 97, mult: 2.50, color: '#f43f5e', name: 'Omni-Strategist' }
  }
};

const PHENOTYPIC_MUTATIONS = {
  phys: {
    id: 'phenotypic_chitin',
    name: 'Hardened Reactive Chitin',
    color: '#94a3b8',
    desc: 'Bullet damage under 45 is reduced by 80% with sparks ricochet.',
    flatDamageCap: 45,
    reductionRatio: 0.80
  },
  energy: {
    id: 'phenotypic_grounding',
    name: 'Superconductive Grounding Rods',
    color: '#38bdf8',
    desc: 'Absorbs electric arcs, turning energy into +35% speed surge.',
    speedBuff: 0.35
  },
  plasma: {
    id: 'phenotypic_dispersal',
    name: 'Ablative Thermal Dispersers',
    color: '#f97316',
    desc: 'AoE splash blast radius halved with thermal reflection.',
    splashRadiusMult: 0.50
  },
  cryo: {
    id: 'phenotypic_adrenaline',
    name: 'Cryo-Adrenaline Endocrine',
    color: '#06b6d4',
    desc: 'Chilling hostiles grants immune rage and +50% movement haste.',
    speedBuff: 0.50
  }
};

const TACTICAL_DIRECTIVES = [
  {
    id: 'directive_prismatic',
    title: 'Directive #301: Prismatic Resonance',
    desc: 'Trigger at least 3 Prismatic Super-Detonations using 3-element combinations.',
    targetCount: 3,
    rewardGold: 450,
    rewardCores: 3
  },
  {
    id: 'directive_diversify',
    title: 'Directive #402: Technical Diversification',
    desc: 'Field at least 4 distinct tower families on the grid simultaneously.',
    targetCount: 4,
    rewardGold: 500,
    rewardCores: 4
  },
  {
    id: 'directive_thermal_shock',
    title: 'Directive #503: Thermal Shock Shatter',
    desc: 'Execute 4 chilled or frozen hostiles using heavy kinetic or plasma strikes.',
    targetCount: 4,
    rewardGold: 550,
    rewardCores: 4
  },
  {
    id: 'directive_heist_intercept',
    title: 'Directive #604: Cartel Heist Intercept',
    desc: 'Intercept and destroy a Syndicate Siphon Rig before it siphons 300 Gold.',
    targetCount: 1,
    rewardGold: 600,
    rewardCores: 5
  }
];

/* ============================================================
   17.0 THE CHRONO-TACTICAL SINGULARITY & NEURAL SWARM CONFIGS
   ============================================================ */
const SINGULARITY_CONFIG = {
  // Level 1: Visceral Micro-Tactics & Juice
  parryWindowDuration: 0.25,     // 250ms window before impact
  deflectionCritMult: 3.0,       // 300% Crit True Damage
  mechBatteryRecharge: 25,       // +25% Mech Battery on perfect parry
  timeDilation: 0.35,            // 0.35s slow-motion bullet-time
  corpseDuration: 8.0,           // Corpse remains 8 seconds
  corpseShrapnelPct: 0.20,       // 20% max HP shrapnel AoE damage
  harmonicChainWindow: 1.2,      // 1.2s cadence to chain overcharge
  harmonicBuffDuration: 8.0,     // 8s buff duration
  harmonicFireRateBonus: 0.40,   // +40% Fire Rate
  harmonicRangeBonus: 0.25       // +25% Attack Range
};

const NEMESIS_CONFIG = {
  // Level 2: Cognitive Adversarial Adaptation
  overkillRelianceThreshold: 0.45, // Trigger Decoy Bait Waves
  spatialVulnThreshold: 0.35,      // Trigger Phase Burrowers targeting rear
  dominantElementThreshold: 0.50,  // Trigger Dispersion Cocoon
  decoyHpRatio: 0.20,              // Decoys have 20% normal HP
  cocoonAbsorbRatio: 0.70,         // Absorbs 70% of dominant damage
  cocoonShieldRadius: 85,          // Grants Overshield to allies within 85px
  cocoonOppositeVulnMult: 1.50     // Takes 150% damage from opposite element
};

const PARADOX_CONFIG = {
  // Level 3: Temporal Paradox Continuum & Ghost Army Co-op
  duration: 15.0,                  // 15 seconds rewound playback
  historyInterval: 0.1,            // Snapshot every 100ms
  maxHistoryFrames: 150,           // 15 seconds ring buffer
  chargeFromParry: 10,             // +10% Paradox Charge
  chargeFromSiphon: 5,             // +5% Paradox Charge
  chargeFromHarmonic: 15,          // +15% Paradox Charge
  aberrationCount: 3,              // Aberrations spawned on temporal breach
  aberrationRewardGold: 50,
  aberrationRewardCores: 2,
  aberrationTvmScore: 2500
};

/* ============================================================
   18.0 THE CATACLYSMIC CONVERGENCE & CRISIS ESCALATION CONFIGS
   ============================================================ */
const CATACLYSM_CONFIG = {
  duration: 20.0,
  magmaDamagePct: 0.08,             // 8% Max HP/sec True Damage
  magmaArmorShred: 1.0,             // 100% Armor Shred
  blizzardBallisticRatePenalty: 0.40, // -40% Ballistic Attack Speed
  blizzardShatterRadius: 110,       // 110px Cryo Shrapnel Radius
  blizzardShatterDamageMult: 2.50,  // 250% Shatter Damage
  ionSurgePowerSupply: 150,         // +150 MW Grid Surplus
  ionSurgeRateMult: 2.0             // 2x Energy Attack Speed
};

const OMEGA_CRISIS_CONFIG = {
  harvesterDuration: 25.0,
  harvesterHp: 3500,
  harvesterRewardGold: 500,
  harvesterRewardCores: 10,
  sporeQueenDuration: 14.0,
  sporeQueenHp: 2000,
  sporeQueenRewardGold: 350,
  reactorMeltdownDuration: 18.0,
  reactorValveCount: 3,
  reactorBuffDuration: 15.0,
  reactorBuffDmgMult: 2.0           // +100% Damage on success
};

const PREDATOR_SCALING_CONFIG = {
  velocityThreshold: 2.2,           // V_tac threshold for Apex Retribution
  bountyGoldMult: 2.0,              // 2x Gold
  bountyScoreMult: 3.0              // 3x Score
};

/* ============================================================
   19.0 THE OMNI-SYNTHESIS CRUCIBLE & EVOLUTIONARY PHYLOGENY CONFIGS
   ============================================================ */

const OMNI_SYNTHESIS_CONFIG = {
  boseEinsteinRadius: 140,
  boseEinsteinDmgMult: 3.50,         // 350% True Damage Supernova
  thermobaricDuration: 6.0,
  thermobaricDps: 120,               // 120 DPS True Damage
  thermobaricRadius: 95,
  tachyonRicochetMax: 6,
  tachyonDmgMult: 1.80,
  magmaGeyserDuration: 5.0,
  magmaGeyserDps: 45,
  magmaGeyserSlow: 0.50
};

const MODULAR_SUBCORE_DATABASE = {
  emitters: {
    omni_scatter: { id: 'omni_scatter', name: 'Omni-Scatter Array', pellets: 7, arc: Math.PI * 0.45, desc: 'Cone scatter of 7 micro-pellets' },
    orbital_drone: { id: 'orbital_drone', name: 'Orbital Decoupled Drone', orbitRadius: 45, orbitSpeed: 2.2, desc: 'Weapon mounted on decoupled orbiting drone' },
    penetrating_lance: { id: 'penetrating_lance', name: 'Penetrating Lance', pierce: 99, rateMult: 0.75, desc: 'Infinite piercing concentrated beam' }
  },
  payloads: {
    entanglement_nanites: { id: 'entanglement_nanites', name: 'Entanglement Nanites', duplicateDmgPct: 0.50, desc: 'Marks target; 50% damage replicated to all linked hostiles' },
    thermobaric_cluster: { id: 'thermobaric_cluster', name: 'Thermobaric Micro-Cluster', subBombs: 3, subDmg: 40, desc: 'Spawns 3 micro-bombs on impact' },
    cryo_leech: { id: 'cryo_leech', name: 'Cryo-Leech Siphon', siphonPct: 0.15, desc: 'Converts 15% damage to Mech Battery or Grid Power' }
  },
  logics: {
    killbox_priority: { id: 'killbox_priority', name: 'Killbox Centroid Focus', desc: 'Focuses fire on centroid of overlapping tower killzone' },
    high_chitin: { id: 'high_chitin', name: 'High-Chitin Eliminator', armorThreshold: 0.40, desc: 'Prioritizes hostiles with armor >= 40%' },
    velocity_interceptor: { id: 'velocity_interceptor', name: 'Velocity Interceptor', leadTime: 0.25, desc: 'Predictive leading target lock on fastest runner' }
  }
};

const ADAPTIVE_PHYLOGENY_CONFIG = {
  evalIntervalWaves: 2,
  minWave: 4,
  kinThreshold: 0.40,
  cryoThreshold: 0.30,
  elecThreshold: 0.35,
  tetherThreshold: 2
};

const PARADIGM_SHIFT_CONFIG = {
  inverted_entropy: { id: 'inverted_entropy', name: 'Law of Inverted Entropy', zeroPower: true, rateMult: 2.0, wispSpeed: 45 },
  reactor_runaway: { id: 'reactor_runaway', name: 'Super-Critical Reactor Runaway', critBonus: 0.50, critMult: 3.0, meltdownInterval: 15.0 },
  quantum_duplication: { id: 'quantum_duplication', name: 'Quantum Duplication Paradox', mirrorTowers: true, twinBosses: true }
};

/* ============================================================
   20.0 THE TRANSCENDENT ARCHITECTURE & NON-EUCLIDEAN CRUCIBLE
   ============================================================ */

const SPACE_FOLD_CONFIG = {
  foldDuration: 12.0,
  penetrationMult: 4,
  maxStress: 100,
  stressPerPass: 12,
  decayRate: 4.0,
  stabilizeAmount: 30
};

const EPIGENETIC_SWARM_CONFIG = {
  alleles: ['kin', 'heat', 'elec', 'cryo', 'twitch', 'mitosis', 'frenzy', 'entropic'],
  mutationThreshold: 0.55,
  mutagens: {
    anti_cryo: { id: 'anti_cryo', name: 'Cryo-Sublimation Exoskeleton', desc: 'Converts freeze into +75% armor and steam burst (+50% speed)' },
    faraday: { id: 'faraday', name: 'Faraday Shock-Absorber', desc: 'Converts electric arcs into communal overshields' },
    chitin: { id: 'chitin', name: 'Chitin Hardening', desc: 'Reflects kinetic railgun/gatling rounds' }
  }
};

const OVERCLOCK_CONFIG = {
  minThrottle: 1.0,
  maxThrottle: 5.0,
  heatRate: 0.08,
  supercriticalDuration: 4.0,
  supercriticalDmgMult: 8.0,
  nukeDamage: 10000,
  nukeRadius: 250,
  craterDuration: 20.0
};

const PARADOX_COOP_CONFIG = {
  rewindWindow: 12.0,
  ghostDuration: 12.0,
  snapshotInterval: 0.5,
  maxFriction: 100
};

const TITAN_STANCE_CONFIG = {
  stances: ['siege_bastion', 'valkyrie_blade', 'matter_siphon'],
  siegeBonusRange: 0.60,
  valkyrieSpeed: 240,
  parryWindow: 0.35,
  bulletTimeDuration: 1.5,
  finisherThreshold: 0.20,
  siphonCoolAmount: 40
};

/* ============================================================
   21.0 THE MAESTRO DYNAMIC PACING DIRECTOR CONFIGS
   ============================================================ */

const MAESTRO_DIRECTOR_CONFIG = {
  weights: {
    lives: 35,
    proximity: 35,
    heat: 15,
    mech: 15
  },
  thresholds: {
    crescendo: 40,
    panic: 85,
    respiteDuration: 12.0,
    buildupDuration: 10.0
  },
  gambits: {
    crucible_surge: {
      id: 'crucible_surge',
      name: 'The Crucible Surge',
      desc: 'Enemies gain +50% speed for 15s. Survive to earn +500G and +10 Cores.',
      rewardGold: 500,
      rewardCores: 10,
      duration: 15.0
    },
    silent_arsenal: {
      id: 'silent_arsenal',
      name: 'Silent Arsenal',
      desc: 'Strongest tower is EMP locked for 10s. Survive without leaking to earn +400G.',
      rewardGold: 400,
      rewardCores: 8,
      duration: 10.0
    },
    titan_duel: {
      id: 'titan_duel',
      name: 'Titan Duel Pact',
      desc: 'Spawns a Corrupted Titan Doppelgänger. Defeat it in 20s to earn +600G and +15 Cores.',
      rewardGold: 600,
      rewardCores: 15,
      duration: 20.0
    },
    fragile_perfection: {
      id: 'fragile_perfection',
      name: 'Fragile Perfection',
      desc: 'Any leak results in instant defeat for the next 15s. Reward: +750G.',
      rewardGold: 750,
      rewardCores: 20,
      duration: 15.0
    }
  }
};

/* ============================================================
   BASTION TD 22.0: THE EPOCH HORIZON & MACRO-SCALE METAMORPHOSIS
   ============================================================ */
const EPOCH_CONFIG = {
  epochs: {
    1: {
      id: 1,
      name: 'Tactical Guerilla',
      subtitle: 'Scavenger Logistics & Micro-Survival',
      color: '#f59e0b',
      waveRange: [1, 8],
      salvageMultiplier: 1.0,
      craftCosts: {
        scrap_barricade: 30,
        nanite_mine: 20
      }
    },
    2: {
      id: 2,
      name: 'Industrial Cyber-Grid',
      subtitle: 'Automated Monorail & Geo-Engineering',
      color: '#38bdf8',
      waveRange: [9, 18],
      gridFireRateBonus: 0.40,
      gridCoolingBonus: 2.0,
      chasmCost: 150,
      chasmDuration: 14.0
    },
    3: {
      id: 3,
      name: 'Orbital Hegemony',
      subtitle: 'Celestial Megastructures & Ether Void Warfare',
      color: '#a855f7',
      waveRange: [19, 999],
      orbitalLanceCooldown: 25.0,
      orbitalLanceWidth: 60,
      orbitalLanceDamage: 1200,
      chronosSingularityDuration: 8.0
    }
  },
  nemesisOvermind: {
    powerThresholds: {
      epoch2Ramp: 1.5,
      epoch3Ramp: 2.5
    },
    counterMeasures: {
      slimeWeaverInterval: 12.0,
      etherRiftInterval: 10.0
    }
  }
};

/* ============================================================
   BASTION TD 23.0: THE PHOENIX PROTOCOL & CAUSAL FAILURE ENGINE
   ============================================================ */
const PHOENIX_CONFIG = {
  standoff: {
    duration: 10.0,
    requiredKills: 15,
    singularityBossDamagePct: 0.40,
    scarredCritBonus: 0.25,
    mechSpeedMultiplier: 1.6,
    mechAttackSpeedMultiplier: 4.0
  },
  causalHeritage: {
    monolithDiscount: 0.50,
    monolithRangeBonus: 0.20,
    scarDuration: 999.0,
    scarDamageDps: 45
  },
  blackbox: {
    baseEDMMultiplier: 10,
    overheatEDMBonus: 25,
    overkillEDMRatio: 0.05
  },
  grudge: {
    defaultBountyGold: 500,
    defaultBountyCores: 15
  }
};

/* ============================================================
   BASTION TD 24.0: THE LIVING BIOSPHERE & DYNAMIC COMMODITY CRUCIBLE
   ============================================================ */
const BIOSPHERE_CONFIG = {
  thermodynamics: {
    heatPerPlasmaDmg: 0.08,
    heatPerLaserDmg: 0.05,
    coolPerCryoDmg: 0.10,
    chemPerPhysDmg: 0.04,
    scrubberRate: 15.0,
    superheatThreshold: 100,
    glacialThreshold: -100,
    superheatCoolingPenalty: 0.35, // -35% cooling speed
    superheatBurnAreaBonus: 0.25,
    glacialSlideSpeedBonus: 0.60,
    harmonyMin: -35,
    harmonyMax: 35
  },
  commodities: {
    titanium: {
      id: 'titanium',
      name: 'Titanium Bar',
      symbol: 'Ti',
      color: '#94a3b8',
      basePrice: 50,
      minPrice: 15,
      maxPrice: 200,
      volatility: 0.25,
      towerCategory: ['gatling', 'railgun', 'flak', 'mortar']
    },
    promethium: {
      id: 'promethium',
      name: 'Promethium Fuel',
      symbol: 'Pm',
      color: '#f97316',
      basePrice: 60,
      minPrice: 20,
      maxPrice: 240,
      volatility: 0.30,
      towerCategory: ['plasma', 'laser', 'flamethrower']
    },
    cryo_polymer: {
      id: 'cryo_polymer',
      name: 'Cryo-Polymer',
      symbol: 'Cp',
      color: '#38bdf8',
      basePrice: 45,
      minPrice: 15,
      maxPrice: 180,
      volatility: 0.25,
      towerCategory: ['cryo', 'frost_spire']
    },
    nanofluid: {
      id: 'nanofluid',
      name: 'Quantum Nanofluid',
      symbol: 'Qn',
      color: '#a855f7',
      basePrice: 75,
      minPrice: 25,
      maxPrice: 300,
      volatility: 0.35,
      towerCategory: ['tesla', 'drone_carrier', 'ion_uplink']
    }
  },
  geomorphicNodes: {
    oil_vent: {
      id: 'oil_vent',
      name: 'Crude Oil Vent',
      color: '#1e293b',
      burnColor: '#f97316',
      frozenColor: '#67e8f9',
      slowFactor: 0.35,
      ignitedDps: 120,
      ignitedDuration: 12.0,
      frozenDuration: 10.0
    },
    spore_grove: {
      id: 'spore_grove',
      name: 'Bioluminescent Spore Grove',
      color: '#10b981',
      leechDps: 30,
      leechDuration: 4.0,
      blindRadius: 80
    },
    magnetic_lodestone: {
      id: 'magnetic_lodestone',
      name: 'Magnetic Lodestone Monolith',
      color: '#6366f1',
      railgunDamageBonus: 0.40,
      empStunDuration: 3.0,
      overloadHits: 10
    }
  },
  retribution: {
    kdrThreshold: 25,
    immuneWarningThreshold: 60,
    sporeFogThreshold: 85,
    rootWalkerThreshold: 100,
    flareRadius: 160,
    flareDuration: 12.0
  },
  harmony: {
    freeLogistics: true,
    broodlingInterval: 14.0,
    broodlingHp: 350,
    broodlingDps: 60,
    rewardMultiplier: 2.0
  }
};

/* ============================================================
   BASTION TD 25.0: THE UNIFIED EMERGENT CRUCIBLE
   Clean 3-Axiom Physics, Medium Coupling & Mirror Architect AI
   ============================================================ */
const EMERGENT_CRUCIBLE_CONFIG = {
  maxChainDepth: 6,
  novelty: {
    minChainLength: 2,
    freshMultiplier: 1.5,
    staleThreshold: 5,
    staleMultiplier: 0.25,
    baseDiscoveryGold: 22,
    rareCoreMinLength: 4
  },
  mediumCoupling: {
    slingshotSpeedMult: 1.65,
    slingshotSplashBonus: 1.35,
    slingshotDmgMult: 1.30,
    conduitIonizeMult: 1.25,
    conduitArcRadius: 85,
    cryoInfuseMult: 1.25,
    cryoRefractAngle: 0.42,
    cryoRefractRange: 145,
    cryoRefractDmgShare: 0.55,
    steamCoolingAmount: 18,
    steamScaldDps: 45,
    exhaustHeatThreshold: 75,
    exhaustRadius: 78
  },
  surfaceCircuit: {
    maxTiles: 16,
    conductiveSoilTypes: ['frost_slick', 'acid_sinkhole'],
    conductiveHazardTypes: ['radiation', 'frostfire'],
    damageShare: 0.65
  },
  kineticBowling: {
    impulsePerDeltaT: 32,
    collisionRadius: 28,
    damagePerMassSpeed: 18,
    frostSlideBonus: 1.5
  },
  unitMass: {
    swarm: 0.4,
    scout: 0.8,
    stealth: 0.7,
    healer: 1.1,
    breacher: 1.2,
    sapper: 1.3,
    gorger: 2.0,
    brute: 3.0,
    carrier: 3.5,
    boss: 8.0,
    galvanic_siphon: 2.2,
    mirror_husk: 1.8,
    anchor_behemoth: 5.0,
    corpse_scavenger: 0.9,
    phase_splitter: 1.5,
    martyr_dampener: 0.8,
    null_prism_walker: 1.6,
    resonance_jammer: 2.0,
    slag_magnet_juggernaut: 4.5,
    flux_anchor: 2.8,
    echo_leech: 1.1,
    paradox_catalyst: 4.0,
    null_absorber: 2.9,
    blink_hijacker: 1.2,
    swarm_herald: 3.8,
    resonance_leech: 1.6,
    shield_martyr: 1.4,
    gravity_juggernaut: 4.8,
    gyro_stabilizer: 1.7,
    knot_siphon: 2.2,
    null_sovereign: 5.0,
    mag_scavenger: 1.5,
    domino_bulwark: 4.5,
    grid_parasite: 1.9,
    corridor_jammer: 1.7,
    void_capacitor: 4.2,
    stimulus_raider: 1.0,
    plague_purifier: 1.6,
    ladder_jammer: 1.8,
    bastion_leech: 4.6,
    dipole_breaker: 1.8,
    quench_leech: 1.6,
    crowd_splitter: 4.1,
    beam_interceptor: 1.9,
    rear_turtle: 3.8,
    freq_drainer: 1.7,
    slag_sweeper: 2.2,
    juke_mirage: 1.5,
    ammo_leach: 3.9,
    seebeck_siphon: 1.8,
    prism_nullifier: 4.0,
    anomaly_hijacker: 1.4,
    storm_insulator: 1.9,
    string_dampener: 1.6,
    scent_stalker: 3.4,
    gas_scrubber: 2.0,
    fold_anchor: 1.7,
    gravity_leech: 4.1
  },
  mirrorArchitect: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockChains: 3,
    empBacklashDur: 2.5,
    hijackTriggerCount: 2
  }
};

/* ============================================================
   BASTION TD 26.0: THE TOPOLOGICAL CRUCIBLE & LIVING MATTER ALCHEMY
   Geometric Crossfire, Overkill Relay, Corpse/Barricade Matter & Counter-Ecology
   ============================================================ */
const TOPOLOGICAL_ALCHEMY_CONFIG = {
  crossfire: {
    windowSec: 1.8,
    minAngleRad: 2.094, // ~120 degrees opposing angles
    dmgMult: 1.35,
    armorShred: 0.25,
    pinSlowAmt: 0.35,
    pinSlowDur: 1.0
  },
  overkillRelay: {
    minOverkill: 20,
    radiusTiles: 2.2,
    cooldownCutPct: 0.55,
    maxNeighbors: 2,
    martyrAbsorbRadius: 95
  },
  gridSpillover: {
    loadThreshold: 0.85,
    interval: 1.6,
    radiusTiles: 1.5,
    dmg: 38
  },
  corpseAlchemy: {
    chainRadius: 85,
    shrapnelDmgRatio: 0.45,
    maxChainExplosions: 4,
    iceTombDuration: 5.0,
    iceTombMinRadius: 12,
    iceTombBlockRadius: 34,
    voltaicRepairAmount: 40,
    voltaicChargeCut: 0.30
  },
  barricadeCapacitor: {
    maxCharge: 120,
    chargePerHitRatio: 1.2,
    nearbyCdBoost: 0.20,
    novaRadius: 110,
    novaDmg: 160
  },
  ecology: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockCrossAxioms: 2,
    triggerCount: 2
  }
};

/* ============================================================
   BASTION TD 27.0: THE RESONANT RICOCHET & ACOUSTIC TOPOLOGY
   Photon Prism Ricochet, Debris Magnetization, Crater Echo & Synchronous Chords
   ============================================================ */
const HARMONIC_RICOCHET_CONFIG = {
  prismBounce: {
    hitRadius: 28,
    maxBounces: 3,
    beamRange: 460,
    dmgMult: 1.30,
    critAfterBounce: 2,
    plasmaSplitSpeedMult: 1.45,
    plasmaSplitDmgRatio: 0.45
  },
  singularityResonance: {
    edgeHitWidth: 26,
    dmgShare: 0.50
  },
  debrisMagnet: {
    triggerRadius: 100,
    seekRadius: 165,
    dmgPerPiece: 45,
    shieldShredBonus: 0.50,
    impulse: 14,
    maxPiecesPerBlast: 6
  },
  craterEcho: {
    matchRadius: 72,
    splashRadiusBonus: 0.35,
    debrisSpawnCount: 3
  },
  chordVolley: {
    windowSec: 0.18,
    radius: 80,
    shieldShatterMult: 0.40,
    revealDur: 4.0,
    pullPx: 16
  },
  choir: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2,
    jammerRadius: 95,
    jammerCdJitter: 0.35,
    nullBlinkPx: 50,
    slagVacuumRadius: 140,
    slagArmorGain: 0.08,
    slagShieldGain: 45
  }
};

/* ============================================================
   BASTION TD 29.0: THE CHRONO-FLUX & PHASE SYMBIOSIS ENGINE
   Flux Slipstreams, Polarity Tether Snap, Relay Imprint,
   Cascade Domino Frenzy, Wave Collision & Quantum Syndicate AI
   ============================================================ */
const CHRONO_SYMBIOSIS_CONFIG = {
  slipstream: {
    duration: 2.6,
    maxActive: 14,
    width: 28,
    projVelMult: 1.40,
    dmgBoostMult: 1.15,
    pierceBonus: 1,
    dragRatio: 0.20,
    leechSpeedMult: 2.0
  },
  polarity: {
    poleDuration: 2.4,
    snapRadius: 115,
    snapCooldown: 0.9,
    midSlamDmg: 95,
    pullRatio: 0.42,
    repulsorJumpPx: 42
  },
  relayImprint: {
    duration: 4.5,
    radiusTiles: 2.2,
    mechBuffDuration: 6.0,
    mechVulcanBonus: 14,
    mechBladeBonus: 120
  },
  cascade: {
    windowSec: 4.0,
    maxTier: 5,
    frenzyRateBoost: 0.12,
    overclockCdCut: 0.25,
    mechBatteryGain: 15,
    omegaGoldBonus: 45
  },
  waveCollision: {
    duration: 16.0,
    bountyMult: 2.0
  },
  syndicate: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2,
    shieldGain: 80,
    catalystRewardCores: 2
  }
};

/* ============================================================
   BASTION TD 30.0: THE ALCHEMICAL AIRBURST & PHASE CONTAGION ENGINE
   Mid-Air Airbursts, Mortar Mirror, Heat Siphon, Phase Beacons,
   4-Status Domino Meltdown, Phase Rifts & Entropy Weaver AI
   ============================================================ */
const ALCHEMICAL_AIRBURST_CONFIG = {
  airburst: {
    fragCount: 3,
    fragSpreadRad: 0.36,
    fragDmgRatio: 0.42,
    fragDistPx: 145
  },
  heatSiphon: {
    radiusTiles: 1.8,
    minTowerHeat: 55,
    steamDuration: 3.5,
    steamShredBonus: 0.18
  },
  beacon: {
    duration: 2.5,
    homingRadiusTiles: 3.5,
    minDebuffs: 2,
    bonusDmgMult: 1.18
  },
  contagion: {
    minStatuses: 4,
    radiusPx: 95,
    spreadCount: 3,
    implosionDmg: 120,
    cdCutSec: 1.0,
    cooldownSec: 1.8
  },
  phaseRift: {
    duration: 8.0,
    radiusPx: 36,
    triggerEraCount: 3,
    dupDmgRatio: 0.45
  },
  weavers: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2,
    absorberRadius: 100,
    absorberHeal: 95,
    hijackBlinkPx: 85,
    heraldMortarCd: 6.5,
    heraldJackpotCores: 2
  }
};

/* ============================================================
   BASTION TD 31.0: THE RESONANCE FIELD & KINETIC DOMINO ENGINE
   Tri-Lattice Field, Barricade Wall Resonance, Shield Supernova,
   Death-Body Ragdoll Bowling, Chrono HVT Bounties & Parasite Brood
   ============================================================ */
const RESONANCE_DOMINO_CONFIG = {
  lattice: {
    maxEdgeTiles: 3.0,
    critBonus: 0.18,
    snapSlowAmt: 0.55,
    snapDur: 0.50,
    leechSpeedBoost: 1.45
  },
  wallResonance: {
    pushPx: 35,
    capChargeGain: 15,
    barHitRadiusPx: 62
  },
  shieldSupernova: {
    radiusPx: 80,
    dmgRatio: 0.65,
    cdCutRatio: 0.20,
    towerRadiusTiles: 2.2,
    martyrRadiusPx: 100,
    martyrBarrierDur: 3.0
  },
  ragdoll: {
    minOverkillRatio: 0.45,
    launchPx: 110,
    hitWidthPx: 26,
    stunDur: 0.75,
    baseDmg: 110,
    juggHeal: 120
  },
  hvt: {
    intervalSec: 13.5,
    durationSec: 6.0,
    bonusGold: 35,
    rewardCores: 1
  },
  solarGamble: {
    minHeat: 95,
    dmgMult: 2.5,
    zoneRadiusPx: 110
  },
  brood: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2
  }
};

/* ============================================================
   BASTION TD 32.0: THE VECTOR INTERSECTION & KINETIC SHEAR ENGINE
   Corner Skid, Cross-Ray Phase Knot, Targeting Pincer (First/Last),
   Sweet-Spot Rim, Leyline Ripple, Zero-Leak Blessing & Horizon Vanguard
   ============================================================ */
const HORIZON_VANGUARD_CONFIG = {
  cornerSkid: {
    stunDur: 0.90,
    armorShred: 0.25,
    cooldownSec: 2.5,
    pushOffPx: 14,
    gyroSpeedBoost: 1.40
  },
  phaseKnot: {
    rayWindowSec: 0.50,
    durationSec: 3.0,
    pullRadiusPx: 70,
    siphonRadiusPx: 85,
    siphonShieldGain: 85,
    siphonEmpDur: 1.5
  },
  pincer: {
    windowSec: 2.0,
    exposeMult: 1.28,
    bleedDur: 2.8,
    bleedDps: 22,
    revealDur: 3.5
  },
  sweetSpot: {
    minRangeRatio: 0.80,
    maxRangeRatio: 1.10,
    dmgMult: 1.30
  },
  leylineRipple: {
    shotsInterval: 8,
    radiusTiles: 3.0,
    buffDur: 4.0,
    speedBoost: 1.25,
    nullRadiusPx: 150
  },
  precision: {
    cdCutRatio: 0.35,
    bonusGold: 25
  },
  vanguard: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2,
    sovereignCores: 2
  }
};

/* ============================================================
   BASTION TD 33.0: THE KINETIC IMPULSE & GRID FLUX ENGINE
   Empty-Mag Shell Cascade, Newtonian Bumper Domino, Grid Surplus
   Overvolt, Tactical Salvage Scrap, Wave Telemetry & Continuum AI
   ============================================================ */
const CONTINUUM_RELAY_CONFIG = {
  shellCascade: {
    gatlingMag: 18,
    railMag: 4,
    dropRadiusTiles: 2.4,
    hitRadiusPx: 55,
    pushPx: 18,
    thermiteDur: 2.0,
    thermiteDps: 18,
    hazardBonusDmg: 65,
    caltropsExtendSec: 2.5,
    scavengerRadiusTiles: 2.2,
    scavengerShieldGain: 75,
    scavengerSlowSec: 0.35,
    scavengerBounty: 20
  },
  bumperDomino: {
    minPushPx: 15,
    collideRadiusPx: 28,
    maxBounces: 4,
    stunDur: 0.45,
    baseDmg: 35,
    brittleDur: 3.0,
    brittleAmp: 0.35,
    bulwarkPulseRadius: 75
  },
  gridSurplus: {
    minSurplusMw: 20,
    baseIntervalSec: 4.0,
    parasiteIntervalSec: 8.5,
    dmgMult: 1.35,
    shieldDrain: 80,
    heatCool: 15,
    parasiteBounty: 35
  },
  salvageScrap: {
    minShotsFired: 5,
    durationSec: 12.0,
    inheritRadiusTiles: 2.0,
    buffDur: 10.0,
    buffSpeedMult: 1.45,
    novaRadiusPx: 110,
    novaDmg: 120,
    novaEmpDur: 1.8
  },
  telemetryCall: {
    minCallStreak: 2,
    markDur: 5.0,
    cdCutRatio: 0.25
  },
  syndicate: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2
  }
};

/* ============================================================
   BASTION TD 34.0: THE CROSS-ROAD APERTURE & STRUCTURAL FRACTURE ENGINE
   Cross-Road Pinch Aperture, Aero-Shear Drag, Sub-Armor Hollowing,
   Treasury Capacitor vs Combat Stimulus, Nona-Era & Apex Breaker AI
   ============================================================ */
const AXIOM_APERTURE_CONFIG = {
  aperture: {
    maxPairDistTiles: 2.6,
    nodeRadiusPx: 42,
    slowAcidBoost: 0.35,
    snapEveryHits: 4,
    snapDmgRatio: 0.50,
    jammerDisableSec: 4.0,
    jammerShieldGain: 90,
    jammerBounty: 25
  },
  aeroShear: {
    minSpeedPx: 95,
    dmgBonus: 0.25,
    ashDurSec: 4.0,
    inertiaShred: 0.15
  },
  subArmor: {
    maxNegShred: 0.40,
    shardCritDmg: 40,
    shardRadiusPx: 75,
    capacitorShieldGain: 160
  },
  treasury: {
    tierStepGold: 150,
    tierCdBonus: 0.15,
    maxCdBonus: 0.45,
    spendThreshold: 200,
    stimulusDur: 6.0,
    stimulusSpeedMult: 1.25,
    raiderStealGold: 20,
    raiderBounty: 45
  },
  skillAmp: {
    radiusMult: 1.30,
    detectRadiusPx: 85
  },
  syndicate: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2
  }
};

/* ============================================================
   BASTION TD 35.0: THE PARASITIC INVERSION & TIER-LADDER ENGINE
   Septic Heal Inversion, Shield Short-Circuit, T0xT2 Tier Ladder,
   Bastion Perimeter Vengeance, Dispersion & Eclipse Inquisitorate
   ============================================================ */
const ECLIPSE_INVERSION_CONFIG = {
  septicHeal: {
    dmgMult: 1.80,
    acidDur: 2.0,
    purifierRadiusPx: 105,
    purifierBounty: 28
  },
  shieldCircuit: {
    dmgRatio: 0.55,
    empStunDur: 0.80,
    circuitRadiusPx: 85,
    jammerBounty: 30
  },
  tierLadder: {
    maxDistTiles: 2.5,
    spotDurSec: 3.0,
    apexDmgMult: 1.22,
    critBonusMult: 0.35,
    jammerRadiusPx: 120,
    jammerDisableSec: 4.5
  },
  vengeance: {
    baseRadiusTiles: 3.2,
    rampageRadiusTiles: 3.8,
    pushPx: 45,
    stunDur: 1.2,
    rampageDur: 5.0,
    rampageSpeedMult: 1.35,
    leechShieldGain: 200,
    leechBounty: 45
  },
  dispersion: {
    minDistPx: 180,
    streakTarget: 4,
    bonusGold: 15,
    cdCutSec: 1.5
  },
  inquisitorate: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2
  }
};

/* ============================================================
   BASTION TD 36.0: THE BRANCH DIPOLE, RELAY QUENCH & CROWD COMPRESSION ENGINE
   Branch A x Branch B Dipole, Exposed Stealth Ambush, Relay Cryo Quench,
   Crowd Compression Shock, Tower Veteran Ranks & Paradox Arbitrage AI
   ============================================================ */
const PARADOX_ARBITRAGE_CONFIG = {
  dipole: {
    windowSec: 2.5,
    dmgMult: 1.28,
    armorShred: 0.18,
    stunDur: 1.0,
    blastRatio: 0.35,
    blastRadiusPx: 65,
    breakerRadiusPx: 115,
    breakerArmorGain: 45,
    breakerBounty: 32
  },
  ambush: {
    exposeDurSec: 3.0,
    critBonusMult: 0.40,
    bountyGold: 8
  },
  relayQuench: {
    radiusTiles: 2.6,
    shutdownCutSec: 1.5,
    vaporDmg: 40,
    vaporSlowDur: 1.5,
    heatCool: 25,
    leechExtendSec: 0.8,
    leechBounty: 35
  },
  crowd: {
    minCount: 3,
    radiusPx: 48,
    baseDmg: 22,
    perUnitDmg: 8,
    shieldDrain: 35,
    splitterShieldGain: 110,
    splitterPushPx: 42,
    splitterBounty: 40
  },
  veteran: {
    killsPerRank: 10,
    maxRanks: 5,
    speedPerRank: 0.06
  },
  directorate: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2
  }
};

// 37.0 The Ballistic Interception, Rear-Arc Flank & Harmonic Frequency Engine Config
const RESONANCE_VINDICATOR_CONFIG = {
  skyShear: {
    interceptDist: 28,
    splashMult: 1.45,
    dmgMult: 1.35,
    shieldStrip: 75,
    deflectorRadius: 120,
    deflectShield: 90,
    interceptorBounty: 34
  },
  flank: {
    maxAngleRad: 0.96,
    armorBypass: 0.50,
    dmgMult: 1.25,
    surplusShred: 0.10,
    exposedDur: 3.5,
    turtleMult: 0.70,
    turtleBounty: 36
  },
  freqResonance: {
    highThreshold: 49.5,
    lowThreshold: 49.2,
    energyCritBonus: 0.18,
    energyDmgMult: 1.12,
    kineticRateBonus: 0.28,
    cryoRestoreHz: 0.6,
    relayRestoreRate: 0.25,
    drainerHzPerSec: 0.5,
    drainerResetHz: 1.5,
    drainerBounty: 42
  },
  rubbleEcho: {
    triggerRadius: 82,
    echoRadius: 78,
    dmg: 45,
    stunDur: 0.7,
    minInterval: 0.35
  },
  surgical: {
    maxOverkillPct: 0.12,
    minTargetMaxHp: 100,
    bountyGold: 12,
    heatCool: 10
  },
  masterwork: {
    minEraCount: 12,
    rewardGold: 600,
    rewardCores: 10
  },
  vindicatorAI: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2
  }
};

// 38.0 The Hazard Conjunction, Target Whip-Snap & Logistics Cadence Engine Config
const CONJUNCTION_SABOTEUR_CONFIG = {
  hazardFusion: {
    steamBoilDps: 55,
    steamBrittleBonus: 0.15,
    irradiatedShredMult: 2.2,
    irradiatedBleedDur: 2.5,
    mineFusionSplashMult: 1.65,
    singPullRate: 28,
    singDpsMult: 1.35,
    sympatheticDist: 32,
    mineSnipeRadiusMult: 1.45,
    mineSnipeBaseDmg: 150
  },
  tracking: {
    minConsecutiveHits: 3,
    bonusPerStack: 0.12,
    maxStacks: 4,
    armorPiercePerStack: 0.15,
    whipAngleRad: 0.873,
    whipDmgMult: 1.35,
    whipArcMult: 0.45
  },
  cadence: {
    shotPeriod: 5,
    barrageSplashMult: 1.45,
    barrageKnockbackPx: 16,
    rationRefundAmmo: 1,
    rationBarricadeHeal: 18,
    rationGold: 6,
    standardCaltropDur: 6.0,
    citadelKillCool: 0.20,
    citadelEmpCleanseRadius: 180
  },
  masterwork: {
    minEraCount: 13,
    rewardGold: 750,
    rewardCores: 12,
    refillAmmo: 60,
    healLives: 2,
    maxLivesCap: 20
  },
  saboteurAI: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2,
    sweeperRadius: 85,
    sweeperArmorBonus: 0.45,
    sweeperBurstDmg: 160,
    sweeperBounty: 38,
    jukeHitsTrigger: 3,
    jukeStepPx: 28,
    jukeBounty: 36,
    leachDrainAmmo: 2,
    leachRefundAllAmmo: 25,
    leachBounty: 44
  }
};

// 39.0 The Thermoelectric Seebeck, Prismatic Optical Cavity & Faraday Anomaly Engine Config
const SOVEREIGN_THERMAL_CONFIG = {
  seebeck: {
    minHeatDiff: 40,
    heatTransferPerSec: 6.0,
    gridHzPerSec: 0.35,
    rateBonus: 0.22,
    arcRadiusPx: 75,
    arcDmg: 40,
    arcCd: 1.1
  },
  flashVent: {
    minHeat: 85,
    coolAmt: 35,
    nextShotMult: 1.40
  },
  prismOptics: {
    teslaPrismRadius: 95,
    bounceRangeMult: 1.60,
    bonusTargets: 2,
    shieldStrip: 45,
    flashSlowDur: 0.8,
    cavityMaxDistTiles: 4.5,
    cavityDur: 2.0,
    cavityDps: 75
  },
  anomalyHarvest: {
    supplyGold: 65,
    supplyAmmo: 15,
    supplyCdRefund: 0.15,
    droneGold: 90,
    droneCores: 1,
    chronoDmgMult: 1.30,
    faradayOverchargeDur: 4.0,
    faradayGridHz: 1.2
  },
  masterwork: {
    minEraCount: 14,
    rewardGold: 900,
    rewardCores: 15,
    aegisDur: 3.5,
    mechBatteryFull: 100
  },
  sovereignAI: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2,
    siphonRadius: 110,
    siphonShieldPerSec: 50,
    siphonBounty: 38,
    nullifierBeamMult: 0.65,
    nullifierCavityFreeze: 2.0,
    nullifierBounty: 40,
    hijackerRadius: 120,
    hijackerSpeedBonus: 1.35,
    hijackerBounty: 46,
    hijackerCores: 1
  }
};

// 40.0 The Atmospheric Catalysis, Harmonic Lattice Choreographer & Pheromone Conduit Engine Config
const AETHER_CONDUCTOR_CONFIG = {
  weatherAlchemy: {
    sporeIgnitionDmg: 120,
    sporeIgnitionRadius: 110,
    sporeClearDur: 4.0,
    ionConduitDmg: 45,
    ionConduitRadius: 140,
    ionShieldStrip: 35,
    causticDmg: 95,
    causticRadius: 95,
    causticBrittle: 0.25,
    quenchCoolAmt: 20,
    frostStunBonus: 0.8
  },
  latticeChoreo: {
    pluckDistPx: 24,
    pluckDur: 1.5,
    pluckCd: 0.6,
    pluckDmg: 55,
    chordMarkDur: 3.0,
    pluckGridHz: 0.30,
    pluckDreadCharge: 5,
    swapKnockbackPx: 24,
    swapRushDur: 4.0,
    swapSpeedBonus: 0.35,
    swapCorridorPx: 42
  },
  pheromoneConduit: {
    minPheromone: 2.0,
    flareDmg: 75,
    flareRadius: 85,
    maxHops: 4,
    flareDreadCharge: 5,
    barricadeLinkPx: 125,
    barricadeGridHz: 0.15,
    barricadeShieldHeal: 14,
    orbitalChordMult: 1.35
  },
  masterwork: {
    minEraCount: 15,
    rewardGold: 1200,
    rewardCores: 18,
    pinpointRodDmg: 720,
    pinpointRodRadius: 140,
    choirDur: 4.0,
    choirSpeedBonus: 0.45
  },
  aetherAI: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2,
    insulatorShieldPerSec: 45,
    insulatorStormMult: 0.65,
    insulatorBounty: 40,
    dampenerMuteDur: 2.5,
    dampenerSwapDodge: 0.30,
    dampenerBounty: 42,
    dampenerGridHz: 0.5,
    stalkerEatMin: 0.5,
    stalkerSpeedBonus: 1.40,
    stalkerSiegeMult: 2.5,
    stalkerBounty: 48,
    stalkerCores: 1
  }
};

// 41.0 The Zero-G Fluid Alchemy, Portal Vector Sling & Parry Echo Engine Config
const CONTINUUM_WARDEN_CONFIG = {
  cloudAlchemy: {
    bioGasChainRadius: 140,
    ionizedSteamDmg: 65,
    ionizedSteamShieldStrip: 30,
    ionizedSteamGridHz: 0.25,
    fissureCoolAmt: 18,
    zeroGShellSpeedMult: 0.35,
    zeroGCloudLifeDiv: 1.5,
    zeroGCloudRadiusMult: 1.5,
    zeroGBallisticMult: 1.30,
    zeroGArmorPen: 0.15
  },
  portalSling: {
    entryRadiusPx: 38,
    slingshotDmgMult: 1.45,
    stressPerShot: 8,
    conduitSyncRadiusPx: 125,
    minionRateBoost: 2.0,
    emitterBatteryHeal: 8,
    conduitSpeedBonus: 0.25,
    conduitHeatCool: 15
  },
  parryEcho: {
    echoDelaySec: 1.0,
    echoDmgRatio: 0.50,
    echoRadiusPx: 80
  },
  masterwork: {
    minEraCount: 16,
    rewardGold: 1600,
    rewardCores: 24,
    overdriveDur: 5.0,
    gridBoostHz: 0.8,
    mechBatteryFull: 100
  },
  wardenAI: {
    unlockWave: 5,
    earlyUnlockWave: 3,
    earlyUnlockMasterworks: 2,
    triggerCount: 2,
    scrubberRadius: 115,
    scrubberHealPerSec: 60,
    scrubberPlasmaMult: 0.65,
    scrubberBurstDmg: 190,
    scrubberBounty: 44,
    anchorRadius: 110,
    anchorLifeDrainPerSec: 4.0,
    anchorBounty: 46,
    anchorParadoxCharge: 10,
    leechRadius: 120,
    leechShieldPerSec: 45,
    leechBounty: 52,
    leechCores: 1
  }
};









