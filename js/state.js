'use strict';
/* Object pools, game state, particles/fx and damage model */

/* ============================================================
   POOLS
   ============================================================ */
class Pool {
  constructor(n, make) { this.items = Array.from({ length: n }, make); this.i = 0; }
  get() {
    const n = this.items.length;
    for (let k = 0; k < n; k++) {
      const it = this.items[(this.i + k) % n];
      if (!it.active) { this.i = (this.i + k + 1) % n; it.active = true; return it; }
    }
    const it = this.items[this.i]; this.i = (this.i + 1) % n; it.active = true; return it;
  }
  clear() { for (const it of this.items) it.active = false; }
}
const partPool = new Pool(900, () => ({ active: false, x: 0, y: 0, vx: 0, vy: 0, life: 0, max: 1, size: 2, color: '#fff', drag: 0, round: false }));
const fxPool = new Pool(160, () => ({ active: false, type: '', x1: 0, y1: 0, x2: 0, y2: 0, life: 0, max: 1, color: '#fff', w: 2, pts: null, r0: 0, r1: 0 }));
const textPool = new Pool(140, () => ({ active: false, x: 0, y: 0, vy: 0, life: 0, max: 1, text: '', color: '#fff', size: 12 }));

/* ============================================================
   GAME STATE
   ============================================================ */
let G = null;
let S = 1.5;            // render scale
let canvas, ctx, mapCanvas, last = 0;
let eid = 0;

function emptyGrid() { return Array.from({ length: ROWS }, () => Array(COLS).fill(null)); }

function hasPerk(id) { return G && G.perks && G.perks.indexOf(id) >= 0; }

function initDoctrineSkills() {
  if (!G) return;
  G.skills = {};
  if (typeof COMMANDER_SKILLS !== 'undefined') {
    for (const skId of Object.keys(COMMANDER_SKILLS)) {
      G.skills[skId] = { cd: 0 };
    }
  }
}

function newGame(keepSpeed) {
  const asc = (typeof SAVE !== 'undefined' && SAVE.ascension) || 0;
  const startLives = asc >= 2 ? 12 : 25;
  const speed = keepSpeed && G ? G.speed : 1;
  const startBonus = typeof getWorkshopLevel === 'function' ? getWorkshopLevel('treasury') * 50 : 0;
  const docId = (typeof SAVE !== 'undefined' && SAVE.doctrine) || 'vanguard';
  const curSecId = (typeof SAVE !== 'undefined' && SAVE.currentSector) || 'foundry';
  if (typeof loadSector === 'function') loadSector(curSecId);
  const sec = (typeof MAP_SECTORS !== 'undefined' && MAP_SECTORS[curSecId]) ? MAP_SECTORS[curSecId] : (typeof MAP_SECTORS !== 'undefined' ? MAP_SECTORS.foundry : null);
  G = {
    state: 'prep', lives: startLives, gold: 250 + startBonus, wave: 0, score: 0, time: 0, anim: 0, speed, paused: false,
    enemies: [], towers: [], proj: [], queue: [], grid: emptyGrid(),
    sel: null, placing: null, hover: null, mouse: { x: 0, y: 0, in: false },
    prepT: 20, shake: 0, dmgFlash: 0, baseFlash: 0, banner: null, endless: false, uiDirty: true, kills: 0,
    perks: [], skills: {},
    hazards: [], casting: null, mutator: null, drafting: null, leakedThisWave: 0, citadelCd: 0,
    sector: curSecId,
    fuelCells: sec ? sec.hazards.map(h => ({ ...h, x: h.c * TILE + TILE / 2, y: h.row * TILE + TILE / 2 })) : [
      { id: 1, type: 'fuel_cell', name: 'FUEL CELL', color: '#f97316', c: 6, row: 3, x: 6 * TILE + TILE / 2, y: 3 * TILE + TILE / 2, r: 16, hp: 60, maxHp: 60, dead: false },
      { id: 2, type: 'fuel_cell', name: 'FUEL CELL', color: '#f97316', c: 12, row: 7, x: 12 * TILE + TILE / 2, y: 7 * TILE + TILE / 2, r: 16, hp: 60, maxHp: 60, dead: false }
    ],
    ascension: asc,
    doctrine: docId,
    damageTrack: { phys: 0, cryo: 0, energy: 0, plasma: 0, skills: 0 },
    hiveMutation: null,
    activeContract: null,
    contractFailed: false,
    infiltratorDroneUsed: -1,
    sabotRoundsT: 0,
    liquidationT: 0,
    skillsUsedThisWave: 0,
    swapSource: null,
    callStreak: 0,
    adrenalineT: 0,
    cursedProtocols: [],
    overloadT: 0,
    overloadCd: 0,
    meltdownT: 0,
    anomalies: [],
    anomalySpawnCd: 22,
    hivePressure: { phys: 0, energy: 0, cryo: 0, cluster: 0 },
    smugglerOffered: {},
    tpp: 0,
    matrixUnlocked: {},
    creep: {},
    sporeSpires: [],
    resonanceLines: [],
    thermalPurgeCd: 0,
    seismicPillars: [],
    emergencyBlackoutUsed: false,
    // 6.0 Living Paradox & Reality Systems
    timeHistory: [],
    chronoCd: 0,
    paradoxEntropy: 0,
    timeRippleT: 0,
    ghostEchoes: [],
    synapses: [],
    corpses: [],
    reclaimedMinions: [],
    syndicateGunship: null,
    // 7.0 Grand Expedition & Titan Mech Warfare Systems
    mech: {
      active: false,
      x: BASE_PT ? BASE_PT.x : 850,
      y: BASE_PT ? BASE_PT.y : 300,
      hp: 1200,
      maxHp: 1200,
      battery: 100,
      bladeCd: 0,
      vulcanCd: 0,
      facing: 0,
      swingT: 0,
      vx: 0,
      vy: 0,
      isDocked: true,
      stance: 'valkyrie_blade',
      parryWindowT: 0
    },
    dreadnought: {
      charge: 0,
      maxCharge: 100,
      active: false,
      t: 0,
      rods: [],
      craters: []
    },
    anomalousRelics: [],
    vaultsOffered: {},
    activeVaultModal: null,
    wartimeMarket: {},
    dropPods: [],
    mechKeys: { w: false, a: false, s: false, d: false },
    // 8.0 Masterclass AAA/Indie Systems
    megastructures: [],
    logisticsConduits: [],
    pheromoneMap: {},
    geneSplices: {},
    darkCurios: [],
    bloodForgeTimer: 0,
    bloodForgeKills: 0,
    activeBossTitan: null,
    grapplePrompt: null,
    placingMegastructure: null,
    // 9.0 Living Ecosystem & Nemesis Network Systems
    soilTiles: {},
    currentWeather: 'clear',
    weatherTimer: 0,
    ionSquallTimer: 0,
    profilerStats: { choke: 0, sniper: 0, elemental: 0, mech: 0 },
    adaptabilityScore: 1.0,
    activeNemesis: null,
    nemesisRoster: (typeof SAVE !== 'undefined' && SAVE.nemesisRoster) ? SAVE.nemesisRoster : [],
    acidDeathTally: {},
    destructibleCrags: [
      { id: 'crag_1', c: 4, r: 2, roadC: 5, roadR: 2, hp: 300, maxHp: 300, collapsed: false, x: 4 * TILE + TILE / 2, y: 2 * TILE + TILE / 2 },
      { id: 'crag_2', c: 9, r: 6, roadC: 8, roadR: 6, hp: 300, maxHp: 300, collapsed: false, x: 9 * TILE + TILE / 2, y: 6 * TILE + TILE / 2 }
    ],
    rockslides: [],
    barricades: [],
    // 10.0 Crucible of Ascendancy Systems
    cer: 1.0,
    playerActions: 0,
    apmTimer: 0,
    activeGambit: null,
    prisms: [],
    singularityPens: [],
    bulletTimeT: 0,
    bulletTimeCd: 0,
    bulletTimePainted: [],
    enigmaPolarity: 'thermal',
    enigmaTimer: 0,
    devastatorTimer: 0,
    catalystPylons: [],
    midasCoins: [],
    pandoraRelics: {},
    airdropCrates: [],
    rhythmFeedback: null,
    placingPrism: false,
    // 11.0 The Infinite Chronicles Systems
    expedition: (typeof generateExpeditionTree === 'function') ? { nodes: generateExpeditionTree(), currentNodeId: 'node_0_0', history: [], active: true } : null,
    activeHeatModifiers: [],
    currentHeat: 0,
    chimeraDraft: null,
    nemesisGenome: null,
    chaosIncursion: null,
    chaosTimer: 0,
    dynamicPathMorphed: false,
    ruleRelics: {},
    // 12.0 Sovereign Depth & Strategic Logistics Systems
    logistics: {
      kinetic: (typeof MUNITIONS_LOGISTICS_CONFIG !== 'undefined' ? MUNITIONS_LOGISTICS_CONFIG.types.kinetic.start : 1000),
      maxKinetic: (typeof MUNITIONS_LOGISTICS_CONFIG !== 'undefined' ? MUNITIONS_LOGISTICS_CONFIG.types.kinetic.max : 1000),
      plasma: (typeof MUNITIONS_LOGISTICS_CONFIG !== 'undefined' ? MUNITIONS_LOGISTICS_CONFIG.types.plasma.start : 150),
      maxPlasma: (typeof MUNITIONS_LOGISTICS_CONFIG !== 'undefined' ? MUNITIONS_LOGISTICS_CONFIG.types.plasma.max : 150),
      cryo: (typeof MUNITIONS_LOGISTICS_CONFIG !== 'undefined' ? MUNITIONS_LOGISTICS_CONFIG.types.cryo.start : 80),
      maxCryo: (typeof MUNITIONS_LOGISTICS_CONFIG !== 'undefined' ? MUNITIONS_LOGISTICS_CONFIG.types.cryo.max : 80),
      policy: 'standard'
    },
    gridFreq: 50.0,
    gridInertia: 100,
    blackoutT: 0,
    terraScars: {},
    edicts: [],
    edictModal: null,
    syndicateDebt: { borrowed: 0, balance: 0, wavesLeft: 4, enforcersSpawned: false },
    harmonicLattices: [],
    tacticalProfile: { physDmg: 0, energyDmg: 0, cryoDmg: 0, chokepointKills: 0, longRangeKills: 0, totalKills: 0 },
    activeHiveMutations: { volatileAcid: false, cryoAdrenaline: false, opticalChaff: false, burrowers: false },
    // 13.0 Visceral Resonance & Kinetic Transcendence
    debris: [],
    moltenSlags: [],
    killStreak: 0,
    killStreakTimer: 0,
    aegisLockdownT: 0,
    aegisOverchargeT: 0,
    aegisTriggeredThisMatch: false,
    incomingMortars: [],
    mechCompanionMode: 'bulwark',
    mechRadioMessage: null,
    recentElements: { phys: 0, plasma: 0, cryo: 0, energy: 0 },
    harmonicCadenceT: 0,
    chronosSpearAvailable: true,
    chronosSpearActive: null,
    hitStopT: 0,
    // 14.0 The Omni-Resonance Matrix & Hyper-Evolution
    customChassis: [],
    carriedTower: null,
    steamClouds: [],
    bioGasClouds: [],
    bourseCommodities: {
      kinetic: (typeof QUANTUM_BOURSE_CONFIG !== 'undefined' ? QUANTUM_BOURSE_CONFIG.initialPrices.kinetic : 1.0),
      plasma: (typeof QUANTUM_BOURSE_CONFIG !== 'undefined' ? QUANTUM_BOURSE_CONFIG.initialPrices.plasma : 2.5),
      cryo: (typeof QUANTUM_BOURSE_CONFIG !== 'undefined' ? QUANTUM_BOURSE_CONFIG.initialPrices.cryo : 4.0)
    },
    bourseHoldings: { kinetic: 0, plasma: 0, cryo: 0 },
    voidBargainsActive: [],
    exosuitType: 'vanguard',
    tetherActive: null,
    biomassFeeders: {},
    subterraneanBreach: null,
    cyberCoresLoot: [],
    bloodConduitTimer: 0,
    chronosBankruptcyWaves: 0,
    // 15.0 Apex Ascendant Systems
    chronoAnchor: null,
    temporalEchoes: [],
    dntm: { timer: 0, killboxScore: 0, dominantElement: 'phys', elementBias: { phys: 0, plasma: 0, cryo: 0, energy: 0 }, mechActiveTime: 0, totalWaveTime: 0, activeCounters: [] },
    geomorphicFissures: [],
    zeroGravityFields: [],
    cyberEngramsInventory: [],
    adrenalineHeat: 1,
    finisherPrompt: null,
    // 16.0 The Adaptive Entropy Matrix Systems
    entropy: {
      timer: 0,
      hhi: 0,
      shannonH: 1.0,
      tsi: 0,
      mechKillPct: 0,
      waveKillsTotal: 0,
      waveMechKills: 0,
      tvmScore: 65,
      tvmRank: 'B',
      flankBreachWarningT: 0,
      flankBreachActiveT: 0,
      siphonRig: null,
      directive: null,
      directivesCompleted: 0,
      clusterOverheated: false,
      activeMutations: [],
      killboxConsecutiveWaves: 0
    },
    elementHitsThisInterval: { phys: 0, energy: 0, plasma: 0, cryo: 0 },
    // 17.0 The Chrono-Tactical Singularity & Neural Swarm Systems
    hostileProjectiles: [],
    lootParticles: [],
    harmonicBeams: [],
    harmonicOverdriveChain: 0,
    harmonicChainTowers: [],
    lastOverdriveTime: 0,
    timeDilation: 0,
    nemesis: {
      aggressionIndex: 0.5,
      overkillReliance: 0,
      spatialVuln: 0,
      dominantElement: 'phys',
      superweaponKills: 0,
      frontlineKills: 0,
      totalTrackedKills: 0,
      activeDecoyWave: false,
      decoyTimer: 0,
      predictedTactic: 'Frontal Swarm Incursion',
      counterMeasureHint: 'Prepare versatile hybrid defenses.',
      scannedThisWave: false
    },
    paradox: {
      charge: 0,
      maxCharge: 100,
      active: false,
      timer: 0,
      maxDuration: 15.0,
      historyBuffer: [],
      ghostEntities: [],
      aberrationsSpawned: false,
      snapshotTimer: 0
    },
    // 18.0 The Cataclysmic Convergence & Dynamic Escalation Systems
    cataclysm: {
      activeType: null,
      timer: 0,
      maxDuration: 20.0,
      fissures: [],
      blizzardActive: false,
      ionSurgeActive: false
    },
    omegaCrisis: {
      active: false,
      type: null,
      timer: 0,
      maxTimer: 25.0,
      entity: null,
      triumphT: 0,
      reactorBuffT: 0
    },
    predatorScaling: {
      velocity: 1.0,
      apexRetribution: false,
      dreadColossiSpawned: 0
    },
    // 19.0 The Omni-Synthesis Crucible & Evolutionary Phylogeny Systems
    omniSynthesis: {
      cyclones: [],
      singularities: [],
      tachyonBeams: [],
      magmaGeysers: []
    },
    fluxConduits: [],
    phylogeny: {
      dominantVector: null,
      activeMutations: [],
      profile: { kin: 0, cryo: 0, elec: 0, plasma: 0 },
      lastEvalWave: 0
    },
    paradigmShift: {
      active: null,
      wisps: [],
      runawayTimer: 0,
      mirrorTowers: false
    },
    // 20.0 The Transcendent Architecture & Non-Euclidean Systems
    spatialFolds: [],
    epigeneticSwarm: {
      damageVector: { phys: 0, cryo: 0, energy: 0, plasma: 0 },
      generation: 1,
      activeMutations: [],
      evalTimer: 0
    },
    craters: [],
    paradoxCoop: {
      active: false,
      snapshots: [],
      ghostFleet: [],
      ghostT: 0,
      entropicFriction: 0,
      snapshotTimer: 0
    },
    // 21.0 The Maestro Dynamic Pacing Director Systems
    maestro: {
      tension: 0,
      phase: 'buildup',
      phaseTimer: 10.0,
      skillScore: 1.0,
      activeGambit: null,
      miracleAvailable: true,
      miracleT: 0,
      respiteT: 0,
      totalClutches: 0,
      dronesSpawned: 0
    },
    // 22.0 The Epoch Horizon & Macro-Scale Metamorphosis Systems
    epoch: {
      current: 1,
      salvage: 0,
      powerVector: 1.0,
      gridEfficiency: 0,
      chasms: [],
      orbitalCooldown: 0,
      orbitalBeams: [],
      chronosSingularityActive: false,
      chronosTimer: 0,
      etherEnemiesKilled: 0,
      overmindEvalTimer: 0,
      combatSkiffs: []
    },
    // 23.0 The Phoenix Protocol & Causal Failure Engine Systems
    phoenix: {
      ghostStandoff: false,
      standoffTimer: 0,
      standoffKills: 0,
      standoffTriggered: false,
      scarredBastion: false,
      blackboxData: null,
      blackboxActive: false
    },
    causalMonolith: (typeof SAVE !== 'undefined' && SAVE.causalMonolith) ? { ...SAVE.causalMonolith, restored: false } : null,
    causalScars: (typeof SAVE !== 'undefined' && SAVE.causalScars) ? SAVE.causalScars.map(s => ({ ...s })) : [],
    grudgeNemesis: (typeof SAVE !== 'undefined' && SAVE.grudgeNemesis) ? { ...SAVE.grudgeNemesis } : null,
    // 24.0 The Living Biosphere & Dynamic Commodity Crucible Systems
    biosphere: {
      footprint: 0,
      state: 'equilibrium',
      harmonyScore: 0.5,
      inHarmony: false,
      immuneIndex: 0,
      sporeFogActive: false,
      sporeFogTimer: 0,
      sensorFlares: [],
      scrubbers: [],
      geomorphicNodes: [
        { id: 1, type: 'oil_vent', x: 260, y: 220, r: 35, state: 'idle', stateTimer: 0 },
        { id: 2, type: 'spore_grove', x: 520, y: 380, r: 40, state: 'idle', stateTimer: 0 },
        { id: 3, type: 'magnetic_lodestone', x: 740, y: 190, r: 30, state: 'idle', charges: 0 }
      ],
      symbioticBroodlings: [],
      broodlingTimer: 0,
      rootWalkersSpawned: 0
    },
    bourse: {
      prices: {
        titanium: 50,
        promethium: 60,
        cryo_polymer: 45,
        nanofluid: 75
      },
      holdings: {
        titanium: 20,
        promethium: 15,
        cryo_polymer: 20,
        nanofluid: 10
      },
      futures: [],
      priceTrends: { titanium: 0, promethium: 0, cryo_polymer: 0, nanofluid: 0 },
      consumptionThisWave: { titanium: 0, promethium: 0, cryo_polymer: 0, nanofluid: 0 },
      embargoActive: false,
      embargoTimer: 0
    },
    // 25.0 The Unified Emergent Crucible Systems
    emergent: {
      discoveredChains: {},
      uniqueCount: 0,
      totalChains: 0,
      recentSignatures: [],
      signatureFreq: { circuit: 0, refract: 0, kinetic: 0 },
      hijackThreats: [],
      totalBonusGold: 0,
      activeBanner: null,
      circuitArcs: [],
      refractBeams: [],
      bowlingImpacts: []
    },
    // 26.0 The Topological Crucible & Living Matter Alchemy Systems
    topology: {
      crossfireCount: 0,
      relayCount: 0,
      spilloverCount: 0,
      corpseAlchemyCount: 0,
      barricadeNovaCount: 0,
      crossAxiomCount: 0,
      discoveredMasterworks: {},
      motifFreq: { crossfire: 0, overkill: 0, corpse: 0 },
      ecologyThreats: [],
      spilloverT: 0,
      crossfireArcs: [],
      relayPulses: []
    },
    // 27.0 The Resonant Ricochet & Acoustic Topology Systems
    harmonic: {
      prismBounceCount: 0,
      triPenCount: 0,
      debrisShotCount: 0,
      craterEchoCount: 0,
      chordCount: 0,
      apexMasterworkCount: 0,
      discoveredApex: {},
      motifFreq: { prism: 0, chord: 0, debris: 0 },
      choirThreats: [],
      prismBeams: [],
      chordRings: [],
      debrisStreaks: []
    },
    // 29.0 The Chrono-Flux & Phase Symbiosis Engine
    symbiosis: {
      slipstreams: [],
      tetherArcs: [],
      relayImprintCount: 0,
      polaritySnapCount: 0,
      slipstreamBoostCount: 0,
      hazardEchoCount: 0,
      cascadeTier: 0,
      cascadeCount: 0,
      cascadeTimer: 0,
      maxCascadeReached: 0,
      cascadeGoldEarned: 0,
      omegaCoreAwardedThisWave: false,
      waveCollisionT: 0,
      waveCollisionActive: false,
      singularityMasterworkCount: 0,
      discoveredSymbiosis: {},
      motifFreq: { slipstream: 0, polarity: 0, relay: 0 },
      syndicateThreats: []
    },
    // 30.0 The Alchemical Airburst & Phase Contagion Engine
    alchemical: {
      airburstCount: 0,
      mortarMirrorCount: 0,
      siphonCount: 0,
      beaconCount: 0,
      contagionCount: 0,
      riftSpawnCount: 0,
      pentaMasterworkCount: 0,
      discoveredPenta: {},
      steamPockets: [],
      phaseRifts: [],
      beaconArcs: [],
      contagionRings: [],
      recentEraTags: [],
      motifFreq: { contagion: 0, siphon: 0, beacon: 0 },
      weaverThreats: []
    },
    // 31.0 The Resonance Field & Kinetic Domino Engine
    resonanceDomino: {
      lattices: [],
      wallPulses: [],
      supernovaRings: [],
      ragdollTrails: [],
      latticeCount: 0,
      wallPulseCount: 0,
      supernovaCount: 0,
      ragdollCount: 0,
      hvtClaimedCount: 0,
      solarFlareCount: 0,
      hexaMasterworkCount: 0,
      discoveredHexa: {},
      hvtTimerCd: 8.0,
      motifFreq: { lattice: 0, supernova: 0, ragdoll: 0 },
      broodThreats: []
    },
    // 32.0 The Vector Intersection & Kinetic Shear Engine
    horizon: {
      recentRays: [],
      phaseKnots: [],
      leylineRipples: [],
      cornerSkidCount: 0,
      phaseKnotCount: 0,
      pincerCount: 0,
      sweetSpotCount: 0,
      leylineRippleCount: 0,
      precisionBlessings: 0,
      heptaMasterworkCount: 0,
      discoveredHepta: {},
      triggeredThisWave: false,
      motifFreq: { knot: 0, skid: 0, pincer: 0 },
      vanguardThreats: []
    },
    // 33.0 The Kinetic Impulse & Grid Flux Engine
    continuum: {
      shellDrops: [],
      salvageScraps: [],
      dominoArcs: [],
      surplusBolts: [],
      shellCount: 0,
      dominoCount: 0,
      surplusSurgeCount: 0,
      salvageInheritCount: 0,
      salvageNovaCount: 0,
      telemetryClaimCount: 0,
      octaMasterworkCount: 0,
      discoveredOcta: {},
      surplusCd: 4.0,
      motifFreq: { shell: 0, domino: 0, surplus: 0, salvage: 0 },
      syndicateThreats: []
    },
    // 34.0 The Cross-Road Aperture & Structural Fracture Engine
    axiom: {
      pinchNodes: [],
      snapArcs: [],
      shearTrails: [],
      shardSplashes: [],
      pinchSnapCount: 0,
      aeroShearCount: 0,
      hollowFractureCount: 0,
      treasurySurgeTicks: 0,
      stimulusSurgeCount: 0,
      skillAmpCount: 0,
      nonaMasterworkCount: 0,
      discoveredNona: {},
      midwaveSpend: 0,
      stimulusT: 0,
      motifFreq: { aperture: 0, shear: 0, hollow: 0, treasury: 0 },
      breakerThreats: []
    },
    // 35.0 The Parasitic Inversion & Tier-Ladder Resonance Engine
    eclipse: {
      ladders: [],
      septicArcs: [],
      shortCircuitArcs: [],
      vengeanceRings: [],
      septicCount: 0,
      shortCircuitCount: 0,
      ladderSpotCount: 0,
      vengeanceCount: 0,
      dispersionCount: 0,
      decaMasterworkCount: 0,
      discoveredDeca: {},
      lastKillX: null,
      lastKillY: null,
      dispersionStreak: 0,
      rampageT: 0,
      ladderDisabledT: 0,
      motifFreq: { septic: 0, short: 0, ladder: 0, vengeance: 0 },
      inquisitorThreats: []
    },
    // 36.0 The Branch Dipole, Relay Quench & Crowd Compression Engine
    arbitrage: {
      dipoleArcs: [],
      quenchRings: [],
      crowdRings: [],
      dipoleCount: 0,
      ambushCount: 0,
      quenchCount: 0,
      crowdCount: 0,
      veteranCount: 0,
      undecaMasterworkCount: 0,
      discoveredUndeca: {},
      motifFreq: { dipole: 0, ambush: 0, quench: 0, crowd: 0 },
      arbitrageThreats: []
    },
    vindicator: {
      skyShearCount: 0,
      flankHits: 0,
      freqLockHits: 0,
      sagSurgeHits: 0,
      rubbleEchoCount: 0,
      surgicalKills: 0,
      lastRubbleT: 0,
      freqSurgeT: 0,
      discoveredDuodeca: {},
      duodecaMasterworkCount: 0,
      skyShearArcs: [],
      rubbleEchoRings: [],
      motifFreq: { intercept: 0, flank: 0, freq: 0, surgical: 0 },
      vindicatorThreats: []
    },
    conjunction: {
      hazardFusionCount: 0,
      mineSnipeCount: 0,
      trackLockHits: 0,
      whipSnapCount: 0,
      cadenceProcs: 0,
      discoveredTrideca: {},
      tridecaMasterworkCount: 0,
      fusionLinks: [],
      whipArcs: [],
      motifFreq: { hazard: 0, lock: 0, whip: 0, cadence: 0 },
      saboteurThreats: []
    },
    sovereign: {
      seebeckPairs: 0,
      seebeckArcs: 0,
      flashVents: 0,
      prismTeslaProcs: 0,
      cavityActivations: 0,
      anomaliesHarvested: 0,
      faradayCaptures: 0,
      discoveredTetradeca: {},
      tetradecaMasterworkCount: 0,
      seebeckLinks: [],
      cavities: [],
      harvestBeams: [],
      motifFreq: { seebeck: 0, cavity: 0, anomaly: 0, vent: 0 },
      sovereignThreats: []
    },
    // 40.0 The Atmospheric Catalysis, Lattice Choreographer & Pheromone Conduit Engine
    aether: {
      weatherCatalysis: 0,
      soilAlchemy: 0,
      latticePlucks: 0,
      swapMomentumCount: 0,
      pheromoneFlares: 0,
      barricadeConduits: 0,
      orbitalPrecisionHits: 0,
      discoveredPentadeca: {},
      pentadecaMasterworkCount: 0,
      choirT: 0,
      swapWakes: [],
      pluckBeams: [],
      flareLinks: [],
      weatherRings: [],
      motifFreq: { weather: 0, pluck: 0, swap: 0, pheromone: 0 },
      aetherThreats: []
    },
    // 41.0 The Zero-G Fluid Alchemy, Portal Vector Sling & Parry Echo Engine
    warden: {
      cloudCatalysis: 0,
      ionizedSteams: 0,
      zeroGSuspensions: 0,
      portalSlings: 0,
      conduitSyncs: 0,
      parryEchoes: 0,
      discoveredHexadeca: {},
      hexadecaMasterworkCount: 0,
      echoOverdriveT: 0,
      pendingEchoes: [],
      portalBeams: [],
      cloudLinks: [],
      echoRings: [],
      motifFreq: { cloud: 0, zerog: 0, fold: 0, parry: 0 },
      wardenThreats: []
    }
  };
  initDoctrineSkills();
  partPool.clear(); fxPool.clear(); textPool.clear();
}

function hasEdict(id) {
  return Boolean(G && G.edicts && G.edicts.includes(id));
}

function setLogisticsPolicy(pol) {
  const conf = typeof MUNITIONS_LOGISTICS_CONFIG !== 'undefined' ? MUNITIONS_LOGISTICS_CONFIG : null;
  if (!G || !G.logistics || !conf || !conf.policies[pol]) return;
  G.logistics.policy = pol;
  G.uiDirty = true;
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('click');
}

function takeSyndicateLoan() {
  if (!G) return false;
  if (G.syndicateDebt && G.syndicateDebt.balance > 0) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.gold += 600;
  G.syndicateDebt = { borrowed: 600, balance: 850, wavesLeft: 4, enforcersSpawned: false };
  G.uiDirty = true;
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('coin');
  if (typeof addText === 'function' && typeof BASE_PT !== 'undefined') {
    addText(BASE_PT.x, BASE_PT.y - 30, '+600G (SYNDICATE BOND)', '#fbbf24', 16);
  }
  return true;
}

function detonateFuelCell(fc) {
  if (!fc || fc.dead) return;
  fc.dead = true;
  fc.hp = 0;
  const R = 120;
  const col = fc.color || '#f97316';
  addRing(fc.x, fc.y, 12, R, 0.7, col, 5);
  burst(fc.x, fc.y, 40, col, 220, 0.85, 4.5, true);
  burst(fc.x, fc.y, 20, '#fff7ed', 150, 0.5, 3, true);
  shake(14);

  if (fc.type === 'cryo_tank') {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('freeze');
    addText(fc.x, fc.y - 28, 'NITROGEN FLASH-FREEZE!', '#38bdf8', 16);
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - fc.x, e.y - fc.y);
      if (d <= R + e.r) {
        e.freezeT = Math.max(e.freezeT || 0, 4.0);
        e.slowT = Math.max(e.slowT, 6.0);
        e.brittleT = Math.max(e.brittleT, 6.0);
        dealDamage(e, 180, 'cryo', null);
      }
    }
  } else if (fc.type === 'spore_pod') {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');
    addText(fc.x, fc.y - 28, 'SPORE CONFUSION BURST!', '#a3e635', 16);
    G.hazards.push({ type: 'spore_cloud', x: fc.x, y: fc.y, r: 90, life: 4.0, max: 4.0, dps: 30, src: null });
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - fc.x, e.y - fc.y);
      if (d <= R + e.r) {
        e.reversed = 2.5; // Walk backwards!
        if (e.armor > 0) e.shred = Math.min(e.armor, e.shred + e.armor * 0.5);
        dealDamage(e, 150, 'plasma', null);
      }
    }
  } else if (fc.type === 'tesla_pylon') {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('hit');
    addText(fc.x, fc.y - 28, 'TESLA OVERLOAD SURGE!', '#facc15', 16);
    let hitCount = 0;
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - fc.x, e.y - fc.y);
      if (d <= 200 + e.r && hitCount < 8) {
        hitCount++;
        addFx('bolt', fc.x, fc.y, e.x, e.y, 0.25, '#facc15', 3.5);
        e.shield = 0;
        e.stunT = Math.max(e.stunT || 0, 1.8);
        dealDamage(e, 350, 'energy', null);
      }
    }
  } else if (fc.type === 'sun_monolith') {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');
    addText(fc.x, fc.y - 28, 'SOLAR BEAM ERUPTION!', '#fbbf24', 16);
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - fc.x, e.y - fc.y);
      if (d <= 140 + e.r) {
        e.thermiteT = Math.max(e.thermiteT || 0, 5.0);
        e.thermiteDps = Math.max(e.thermiteDps || 0, 55);
        dealDamage(e, 400, 'energy', null);
      }
    }
  } else if (fc.type === 'emp_terminal') {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');
    addText(fc.x, fc.y - 28, 'EMP SECURITY PULSE!', '#22d3ee', 16);
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - fc.x, e.y - fc.y);
      if (d <= 150 + e.r) {
        e.shield = 0;
        e.stunT = Math.max(e.stunT || 0, 3.5);
        dealDamage(e, 250, 'energy', null);
      }
    }
  } else if (fc.type === 'hydro_geyser') {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');
    addText(fc.x, fc.y - 28, 'HYDRO-KINETIC GEYSER!', '#2dd4bf', 16);
    G.hazards.push({ type: 'water_pool', x: fc.x, y: fc.y, r: 85, life: 6.0, max: 6.0, dps: 15, src: null });
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - fc.x, e.y - fc.y);
      if (d <= 130 + e.r) {
        e.stunT = Math.max(e.stunT || 0, 2.0);
        dealDamage(e, 300, 'cryo', null);
      }
    }
  } else if (fc.type === 'magma_vent') {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');
    addText(fc.x, fc.y - 28, 'MAGMA VENT ERUPTION!', '#ef4444', 16);
    G.hazards.push({ type: 'radiation', x: fc.x, y: fc.y, r: 95, life: 5.0, max: 5.0, dps: 45, shred: 0.30, src: null });
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - fc.x, e.y - fc.y) <= 130 + e.r) {
        e.thermiteT = Math.max(e.thermiteT || 0, 4.0);
        e.thermiteDps = Math.max(e.thermiteDps || 0, 48);
        if (e.armor > 0) e.shred = Math.min(e.armor, e.shred + e.armor * 0.5);
        dealDamage(e, 380, 'plasma', null);
      }
    }
  } else if (fc.type === 'prism_obelisk') {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('rail');
    addText(fc.x, fc.y - 28, 'PRISM OBELISK VOLLEY!', '#fde047', 16);
    for (const ang of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
      const ex = fc.x + Math.cos(ang) * 240, ey = fc.y + Math.sin(ang) * 240;
      addFx('rail', fc.x, fc.y, ex, ey, 0.35, '#fde047', 5);
      for (const e of G.enemies) {
        if (e.dead) continue;
        if (typeof distToSeg === 'function' && distToSeg(e.x, e.y, fc.x, fc.y, ex, ey) <= (e.r || 14) + 12) {
          e.brittle = Math.max(e.brittle || 0, 0.35);
          e.brittleT = Math.max(e.brittleT || 0, 4.5);
          if ((e.stunT > 0 || e.freezeT > 0) && typeof triggerFrozenCrystalRefraction === 'function') {
            triggerFrozenCrystalRefraction(e, 260, ang, null, ['prism_obelisk']);
          }
          dealDamage(e, 260, 'energy', null, { crit: true, fromAngle: ang });
        }
      }
    }
  } else if (fc.type === 'chrono_pylon') {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('emp');
    addText(fc.x, fc.y - 28, 'CHRONO STASIS PULSE!', '#c084fc', 16);
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - fc.x, e.y - fc.y) <= 145 + e.r) {
        e.stunT = Math.max(e.stunT || 0, 3.0);
        if (typeof e.d === 'number' && e.d > 0 && !e.isAnchor) e.d = Math.max(0, e.d - 35);
        dealDamage(e, 200, 'energy', null);
      }
    }
  } else {
    // Default fuel cell
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');
    addText(fc.x, fc.y - 28, 'FUEL CELL DETONATION!', '#f97316', 17);
    G.hazards.push({ type: 'radiation', x: fc.x, y: fc.y, r: 90, life: 4.5, max: 4.5, dps: 42, shred: 0.35, src: null });
    for (const e of G.enemies) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - fc.x, e.y - fc.y);
      if (d <= 110 + e.r) {
        if (e.armor > 0) e.shred = e.armor; // 100% armor shred
        dealDamage(e, 450, 'plasma', null);
      }
    }
  }

  // 9.0 Fuel Cell Blast Damage to Destructible Crags
  if (G && G.destructibleCrags && typeof damageCrag === 'function') {
    for (const crag of G.destructibleCrags) {
      if (!crag.collapsed && Math.hypot(crag.x - fc.x, crag.y - fc.y) <= 120) {
        damageCrag(crag, 300);
      }
    }
  }
}

/* ============================================================
   HIGH-STAKES OVERDRIVE & SUPER-WEAPONS (4.0)
   ============================================================ */
function triggerCoreOverload() {
  if (!G || G.state === 'menu' || G.overloadT > 0 || G.overloadCd > 0 || G.meltdownT > 0) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.overloadT = 8.0;
  G.overloadCd = 45.0;
  shake(14);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overload');
  addRing(BASE_PT.x, BASE_PT.y, 16, 220, 0.75, '#f43f5e', 5);
  burst(BASE_PT.x, BASE_PT.y, 45, '#fb7185', 200, 0.8, 4.5, true);
  burst(BASE_PT.x, BASE_PT.y, 25, '#fbbf24', 160, 0.6, 3.5, true);
  addText(W / 2, 75, 'CORE OVERLOAD: +250% HYPER-DRIVE!', '#fbbf24', 20);
  if (typeof recordCodexDiscovery === 'function') recordCodexDiscovery('core_overload', 'anomaly');
  G.uiDirty = true;
  return true;
}

function applyCursedProtocol(protoId) {
  if (!G || typeof CURSED_PROTOCOLS === 'undefined' || !CURSED_PROTOCOLS[protoId]) return false;
  G.cursedProtocols = G.cursedProtocols || [];
  if (G.cursedProtocols.includes(protoId)) return false;
  G.cursedProtocols.push(protoId);
  const def = CURSED_PROTOCOLS[protoId];
  if (protoId === 'blood_pact') {
    G.lives = 1;
    shake(12);
  }
  shake(8);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('strike');
  burst(W / 2, H / 2, 35, def.color, 180, 0.7, 4, true);
  addRing(W / 2, H / 2, 12, 160, 0.65, def.color, 4);
  addText(W / 2, 75, 'CURSED PROTOCOL ACCEPTED: ' + def.name.toUpperCase(), def.color, 18);
  if (typeof recordCodexDiscovery === 'function') recordCodexDiscovery(protoId, 'cursed');
  G.uiDirty = true;
  return true;
}

function fuseTowers(t1, t2) {
  if (!G || !t1 || !t2 || t1 === t2) return false;
  if (typeof FUSION_RECIPES === 'undefined') return false;
  const recipe = FUSION_RECIPES.find(r =>
    (t1.type === r.towerA && t2.type === r.towerB) ||
    (t1.type === r.towerB && t2.type === r.towerA)
  );
  if (!recipe) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  const cost = recipe.cost || 200;
  if (G.gold < cost) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.gold -= cost;
  t1.type = recipe.id;
  t1.tier = 0;
  t1.branch = null;
  t1.invested = (t1.invested || 0) + (t2.invested || 0) + cost;
  t1.chips = [...(t1.chips || []), ...(t2.chips || [])].slice(0, 2);
  t1.heat = 0;
  t1.recoil = 1;
  t1.flash = 1;
  t1.fusionPulseT = 0;
  G.grid[t2.r][t2.c] = null;
  const idx = G.towers.indexOf(t2);
  if (idx >= 0) G.towers.splice(idx, 1);
  if (G.sel === t2) G.sel = t1;
  shake(14);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('fusion');
  burst(t1.x, t1.y, 40, recipe.color, 220, 0.8, 5, true);
  burst(t2.x, t2.y, 30, recipe.color, 180, 0.6, 4, true);
  addRing(t1.x, t1.y, 14, 110, 0.7, recipe.color, 5);
  addRing(t2.x, t2.y, 10, 80, 0.5, recipe.color, 4);
  addText(t1.x, t1.y - 32, 'SUPER-WEAPON FUSED: ' + recipe.name.toUpperCase() + '!', recipe.color, 16);
  if (typeof recordCodexDiscovery === 'function') recordCodexDiscovery(recipe.id, 'fusion');
  if (typeof updateResonanceConduits === 'function') updateResonanceConduits();
  G.uiDirty = true;
  return true;
}

/* ============================================================
   GRID RESONANCE BEAM CONDUITS (5.0)
   ============================================================ */
function updateResonanceConduits() {
  if (!G || !G.towers || typeof RESONANCE_CONDUITS === 'undefined') return;
  const lines = [];
  const relays = G.towers.filter(t => t.type === 'relay' || t.type === 'fusion_zero');

  const DIRS = [
    [0, 1], [0, -1], [1, 0], [-1, 0],
    [1, 1], [1, -1], [-1, 1], [-1, -1]
  ];

  for (const relay of relays) {
    if (relay.shutdownT > 0) continue;
    for (const [dc, dr] of DIRS) {
      for (let dist = 1; dist <= 5; dist++) {
        const nc = relay.c + dc * dist, nr = relay.r + dr * dist;
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) break;
        const target = G.grid[nr][nc];
        if (target) {
          if (target !== relay) {
            let cKey = 'hyper_bridge';
            if (target.type === 'tesla') cKey = 'ion_plasma';
            else if (target.type === 'cryo' || target.type === 'fusion_zero') cKey = 'stasis_line';
            else if (target.type === 'gatling' || target.type === 'fusion_hellfire') cKey = 'sensor_wire';
            else if (target.type === 'plasma' || target.type === 'fusion_antimatter') cKey = 'incinerator_beam';
            else if (target.type === 'rail' || target.type === 'fusion_deathray') cKey = 'singularity_cord';

            const conf = RESONANCE_CONDUITS[cKey] || RESONANCE_CONDUITS.hyper_bridge;
            const lineId = [Math.min(relay.c, target.c), Math.min(relay.r, target.r), Math.max(relay.c, target.c), Math.max(relay.r, target.r)].join('_');
            if (!lines.some(l => l.id === lineId)) {
              lines.push({
                id: lineId,
                type: cKey,
                relay,
                target,
                x1: relay.x, y1: relay.y,
                x2: target.x, y2: target.y,
                c1: relay.c, r1: relay.r,
                c2: target.c, r2: target.r,
                conf
              });
            }
          }
          break;
        }
      }
    }
  }
  G.resonanceLines = lines;
}

/* ============================================================
   THERMODYNAMICS & HEAT PURGE (5.0)
   ============================================================ */
function triggerThermalPurge() {
  if (!G || G.thermalPurgeCd > 0) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  const isTurbo = hasMatrixProtocol('thermal_purge_turbo');
  const cd = isTurbo ? THERMAL_CONFIG.purgeCooldown * 0.5 : THERMAL_CONFIG.purgeCooldown;
  const dmg = isTurbo ? THERMAL_CONFIG.purgeDamage + 250 : THERMAL_CONFIG.purgeDamage;

  G.thermalPurgeCd = cd;
  for (const t of G.towers) {
    if (t.heat > 0) {
      t.heat = 0;
      burst(t.x, t.y, 10, '#cbd5e1', 90, 0.4, 3, true);
    }
  }

  shake(12);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('steam_purge');
  addRing(W / 2, H / 2, 20, Math.max(W, H), 0.85, '#cbd5e1', 6);
  burst(W / 2, H / 2, 50, '#f8fafc', 260, 0.8, 5, true);
  addText(W / 2, 90, '⚡ THERMAL STEAM PURGE ACTIVATED!', '#cbd5e1', 20);

  for (const e of G.enemies) {
    if (e.dead) continue;
    dealDamage(e, dmg, 'plasma', null);
  }

  G.creep = {};
  G.uiDirty = true;
  return true;
}

/* ============================================================
   BIOMASS CREEP & SPORE EXPANSION (5.0)
   ============================================================ */
function addBiomassCreep(col, row) {
  if (!G || col < 0 || row < 0 || col >= COLS || row >= ROWS) return;
  G.creep = G.creep || {};
  const key = row + ',' + col;
  if (!G.creep[key]) {
    G.creep[key] = { r: row, c: col, life: 25.0 };
    burst(col * TILE + TILE / 2, row * TILE + TILE / 2, 6, '#84cc16', 70, 0.4, 2.5, true);
  } else {
    G.creep[key].life = 25.0;
  }
}

function cleanseBiomassCreep(col, row) {
  if (!G || !G.creep) return;
  const key = row + ',' + col;
  if (G.creep[key]) {
    delete G.creep[key];
    burst(col * TILE + TILE / 2, row * TILE + TILE / 2, 8, '#f8fafc', 90, 0.35, 2.5, true);
    if (Math.random() < 0.25) {
      G.gold += 3;
      addText(col * TILE + TILE / 2, row * TILE + TILE / 2 - 12, '+3G BIO-SALVAGE', '#34d399', 11);
    }
  }
}

/* ============================================================
   TACTICAL PROTOCOL MATRIX (5.0)
   ============================================================ */
function hasMatrixProtocol(id) {
  return Boolean(G && G.matrixUnlocked && G.matrixUnlocked[id]);
}

function unlockMatrixProtocol(id) {
  if (!G || typeof TACTICAL_MATRIX_PROTOCOLS === 'undefined') return false;
  const proto = TACTICAL_MATRIX_PROTOCOLS[id];
  if (!proto) return false;
  if (G.matrixUnlocked && G.matrixUnlocked[id]) return false;
  if (proto.req && (!G.matrixUnlocked || !G.matrixUnlocked[proto.req])) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  if ((G.tpp || 0) < proto.cost) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.tpp -= proto.cost;
  G.matrixUnlocked = G.matrixUnlocked || {};
  G.matrixUnlocked[id] = true;
  shake(8);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('matrix_unlock');
  burst(W / 2, 90, 30, '#818cf8', 180, 0.7, 4, true);
  addRing(W / 2, 90, 10, 80, 0.5, '#818cf8', 4);
  addText(W / 2, 90, 'PROTOCOL ENGAGED: ' + proto.name.toUpperCase(), '#818cf8', 18);
  G.uiDirty = true;
  return true;
}

/* ============================================================
   BASTION TD 6.0: THE LIVING PARADOX & REALITY SYSTEMS
   ============================================================ */
function recordTimeSnapshot() {
  if (!G || G.state !== 'active' || !CHRONO_CONFIG) return;
  G.timeHistory = G.timeHistory || [];
  const enemySnaps = (G.enemies || []).map(e => ({
    id: e.id, type: e.type, hp: e.hp, maxHp: e.maxHp, shield: e.shield, maxShield: e.maxShield,
    d: e.d, x: e.x, y: e.y, pathId: e.pathId || 0, dead: e.dead, speed: e.speed
  }));
  G.timeHistory.push({
    time: G.time, gold: G.gold, lives: G.lives, enemies: enemySnaps
  });
  if (G.timeHistory.length > (CHRONO_CONFIG.historyCapacity || 50)) {
    G.timeHistory.shift();
  }
}

function triggerChronoRewind() {
  if (!G || (G.state !== 'active' && G.state !== 'prep') || G.drafting) return false;
  if ((G.chronoCd || 0) > 0) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  if (!G.timeHistory || G.timeHistory.length < 5) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  const snap = G.timeHistory[0];
  G.lives = Math.max(G.lives, snap.lives);
  G.gold = Math.max(G.gold, snap.gold);

  // Restore or resurrect enemies
  const snapIds = new Set(snap.enemies.map(s => s.id));
  for (const s of snap.enemies) {
    let cur = (G.enemies || []).find(e => e.id === s.id);
    if (!cur) {
      if (typeof spawnEnemy === 'function') {
        spawnEnemy(s.type, G.wave, null, null, s.pathId);
        cur = G.enemies[G.enemies.length - 1];
        if (cur) cur.id = s.id;
      }
    }
    if (cur) {
      cur.dead = false;
      cur.hp = s.hp;
      cur.maxHp = s.maxHp;
      cur.shield = s.shield;
      cur.maxShield = s.maxShield;
      cur.d = s.d;
      cur.x = s.x;
      cur.y = s.y;
    }
  }
  // Remove enemies that spawned after the snapshot
  if (G.enemies) {
    G.enemies = G.enemies.filter(e => snapIds.has(e.id));
  }

  // Create Ghost Echoes for all constructed defenses (they fire past timeline salvos!)
  G.ghostEchoes = G.ghostEchoes || [];
  if (G.towers) {
    for (const t of G.towers) {
      G.ghostEchoes.push({
        x: t.x, y: t.y, type: t.type, tier: t.tier, branch: t.branch,
        life: 5.0, maxLife: 5.0, fireCd: 0.15, angle: t.angle || 0, color: '#38bdf8'
      });
    }
  }

  // Paradox Entropy buildup
  G.paradoxEntropy = Math.min(100, (G.paradoxEntropy || 0) + (CHRONO_CONFIG.entropyPerUse || 35));
  if (G.paradoxEntropy >= 100 && typeof spawnEnemy === 'function') {
    spawnEnemy('scout', G.wave, 'phase_shifter', null, 0);
    const horror = G.enemies[G.enemies.length - 1];
    if (horror) {
      horror.isParadoxHorror = true;
      horror.hp = Math.round(horror.hp * 2.5);
      horror.maxHp = horror.hp;
      horror.armor = 0.85;
      burst(horror.x, horror.y, 30, '#c084fc', 180, 0.7, 4, true);
      addText(horror.x, horror.y - 30, 'PARADOX HORROR MANIFESTED!', '#c084fc', 16);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boss');
    }
  }

  G.chronoCd = CHRONO_CONFIG.cooldown || 35.0;
  G.timeRippleT = 1.0;
  shake(14);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('time_rewind');
  burst(W / 2, H / 2, 45, '#38bdf8', 220, 0.8, 5, true);
  addRing(W / 2, H / 2, 20, Math.max(W, H), 0.9, '#38bdf8', 6);
  addText(W / 2, 85, 'CHRONO-REWIND ACTIVATED! (+GHOST ECHOES)', '#38bdf8', 18);
  G.timeHistory = [];
  G.uiDirty = true;
  return true;
}

function createNeuralSynapse(t1, t2) {
  if (!G || !t1 || !t2 || t1 === t2) return false;
  G.synapses = G.synapses || [];
  if (G.synapses.length >= (NEURAL_SYNAPSE_CONFIG.maxSynapses || 3)) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  const dist = Math.hypot(t1.x - t2.x, t1.y - t2.y);
  if (dist > (NEURAL_SYNAPSE_CONFIG.maxDistance || 4.2 * TILE)) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  const id1 = t1.c + ',' + t1.r + '-' + t2.c + ',' + t2.r;
  const id2 = t2.c + ',' + t2.r + '-' + t1.c + ',' + t1.r;
  if (G.synapses.some(s => s.id === id1 || s.id === id2)) return false;

  const pairKey = [t1.type, t2.type].sort().join('+');
  let pairObj = NEURAL_SYNAPSE_CONFIG.pairs[pairKey];
  if (!pairObj) {
    pairObj = { id: 'generic_synapse', name: 'Neural Resonance Conduit', color: '#c084fc', desc: '+15% Attack Speed & shared targeting awareness.' };
  }

  const newSyn = {
    id: id1,
    t1Id: t1.id, t2Id: t2.id,
    c1: t1.c, r1: t1.r, c2: t2.c, r2: t2.r,
    x1: t1.x, y1: t1.y, x2: t2.x, y2: t2.y,
    pairKey: pairKey,
    pair: pairObj
  };
  G.synapses.push(newSyn);

  shake(6);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('neural_link');
  burst(t1.x, t1.y, 16, pairObj.color, 90, 0.45, 3, true);
  burst(t2.x, t2.y, 16, pairObj.color, 90, 0.45, 3, true);
  addRing((t1.x + t2.x) / 2, (t1.y + t2.y) / 2, 8, dist / 2, 0.5, pairObj.color, 3);
  addText((t1.x + t2.x) / 2, (t1.y + t2.y) / 2 - 16, 'SYNAPSE LINK: ' + pairObj.name.toUpperCase(), pairObj.color, 14);
  G.uiDirty = true;
  return true;
}

function removeNeuralSynapse(id) {
  if (!G || !G.synapses) return false;
  const idx = G.synapses.findIndex(s => s.id === id);
  if (idx >= 0) {
    G.synapses.splice(idx, 1);
    G.uiDirty = true;
    return true;
  }
  return false;
}

function getTowerSynapses(t) {
  if (!G || !G.synapses || !t) return [];
  return G.synapses.filter(s => (s.c1 === t.c && s.r1 === t.r) || (s.c2 === t.c && s.r2 === t.r));
}

function reclaimCorpse(idx) {
  if (!G || !G.corpses || !G.corpses[idx]) return false;
  const c = G.corpses.splice(idx, 1)[0];
  G.reclaimedMinions = G.reclaimedMinions || [];
  let minion = null;
  if (c.type === 'brute') {
    minion = { type: 'colossus', x: c.x, y: c.y, hp: 850, maxHp: 850, life: 18.0, maxLife: 18.0, r: 22, color: '#94a3b8' };
  } else if (c.type === 'carrier') {
    minion = { type: 'drone_hive', x: c.x, y: c.y, hp: 450, maxHp: 450, life: 20.0, maxLife: 20.0, droneCd: 1.5, r: 18, color: '#34d399' };
  } else if (c.type === 'healer') {
    minion = { type: 'shield_emitter', x: c.x, y: c.y, hp: 500, maxHp: 500, life: 20.0, maxLife: 20.0, pulseCd: 2.5, r: 16, color: '#6ee7b7' };
  } else {
    minion = { type: 'colossus', x: c.x, y: c.y, hp: 500, maxHp: 500, life: 15.0, maxLife: 15.0, r: 16, color: '#38bdf8' };
  }
  G.reclaimedMinions.push(minion);
  shake(6);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('corpse_reclaim');
  burst(c.x, c.y, 25, '#10b981', 130, 0.55, 3.5, true);
  addRing(c.x, c.y, 10, 60, 0.5, '#10b981', 4);
  addText(c.x, c.y - 22, 'RECLAIMED: ' + minion.type.toUpperCase(), '#10b981', 14);
  G.uiDirty = true;
  return true;
}

function bribeSyndicate() {
  if (!G || !G.syndicateGunship || G.gold < (SYNDICATE_CONFIG.bribeCost || 120)) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.gold -= SYNDICATE_CONFIG.bribeCost || 120;
  G.syndicateGunship.state = 'bribed';
  G.syndicateGunship.droneCd = 0.5;
  shake(8);
  if (typeof Sfx !== 'undefined' && Sfx.play) { Sfx.play('coin'); Sfx.play('victory'); }
  burst(G.syndicateGunship.x, G.syndicateGunship.y, 30, '#fbbf24', 160, 0.6, 4, true);
  addText(G.syndicateGunship.x, G.syndicateGunship.y - 25, 'SYNDICATE HIRED: ALLIED DRONES ACTIVE!', '#fbbf24', 16);
  G.uiDirty = true;
  return true;
}

function raidSyndicate() {
  if (!G || !G.syndicateGunship) return false;
  G.syndicateGunship.state = 'hostile';
  shake(10);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');
  burst(G.syndicateGunship.x, G.syndicateGunship.y, 25, '#f43f5e', 140, 0.5, 3.5, true);
  addText(G.syndicateGunship.x, G.syndicateGunship.y - 25, 'GUNSHIP RAID INITIATED!', '#f43f5e', 16);
  G.uiDirty = true;
  return true;
}

function triggerTectonicShift(centerCol, centerRow) {
  if (!G || (G.state !== 'prep' && G.state !== 'active')) return false;
  const cc = centerCol !== undefined ? centerCol : Math.floor(COLS / 2);
  const cr = centerRow !== undefined ? centerRow : Math.floor(ROWS / 2);
  const radius = 2.5 * TILE;
  const cx = cc * TILE + TILE / 2;
  const cy = cr * TILE + TILE / 2;

  shake(12);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('hit');
  addRing(cx, cy, 10, radius, 0.65, '#f59e0b', 4);
  burst(cx, cy, 28, '#f59e0b', 160, 0.6, 3.5, false);
  addText(cx, cy - 25, 'TECTONIC MAG-LEV SHIFT!', '#f59e0b', 16);

  // 1. Kinetic push & Centrifuge Loop Trap for hostiles in zone
  let affectedEnemies = 0;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const dist = Math.hypot(e.x - cx, e.y - cy);
    if (dist <= radius + e.r) {
      affectedEnemies++;
      // Knockback distance along path or drop into kinetic chasm if low HP
      if (e.type !== 'boss' && e.hp < e.maxHp * 0.25) {
        killEnemy(e);
        burst(e.x, e.y, 16, '#0f172a', 120, 0.5, 3, true);
        addText(e.x, e.y - 15, 'CHASM DROP (VOID)!', '#38bdf8', 13);
      } else {
        e.d = Math.max(0, e.d - 75);
        const np = posAt(e.d, 0, e.pathId || 0);
        e.x = np.x; e.y = np.y;
        e.stunT = Math.max(e.stunT || 0, 1.2);
        burst(e.x, e.y, 8, '#f59e0b', 90, 0.35, 2.5, true);
        addText(e.x, e.y - 15, 'CENTRIFUGE LOOP!', '#f59e0b', 12);
      }
    }
  }

  // 2. Enemy AI Adaptation: Titan or Breacher implants Tectonic Spikes (Seismic Pillar)
  if (G.enemies.some(e => !e.dead && (e.type === 'boss' || e.type === 'breacher'))) {
    if (!G.seismicPillars) G.seismicPillars = [];
    if (G.seismicPillars.length < 3) {
      G.seismicPillars.push({
        id: Date.now() + Math.random(),
        c: cc, row: cr,
        x: cx, y: cy,
        hp: 350, maxHp: 350
      });
      addText(cx, cy + 25, 'TITAN COUNTER: TECTONIC SPIKE!', '#ef4444', 13);
    }
  }

  G.uiDirty = true;
  return true;
}

/* ============================================================
   BASTION TD 7.0: TITAN MECH, DREADNOUGHT, ANOMALIES & MARKET
   ============================================================ */

function toggleMechPilot(forceState) {
  if (!G || !G.mech) return false;
  const nextState = forceState !== undefined ? forceState : !G.mech.active;
  if (nextState && G.mech.battery <= 5) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    addText(G.mech.x, G.mech.y - 30, 'BATTERY DEPLETED!', '#f43f5e', 14);
    return false;
  }
  G.mech.active = nextState;
  if (G.mech.active) {
    G.mech.isDocked = false;
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('upgrade');
    shake(6);
    burst(G.mech.x, G.mech.y, 25, '#38bdf8', 140, 0.5, 3.5, true);
    addRing(G.mech.x, G.mech.y, 10, 60, 0.45, '#38bdf8', 3);
    addText(G.mech.x, G.mech.y - 35, 'TITAN MECH: PILOT ENGAGED [TAB]', '#38bdf8', 16);
  } else {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('click');
    addText(G.mech.x, G.mech.y - 25, 'AUTONOMOUS STANDBY', '#94a3b8', 12);
  }
  G.uiDirty = true;
  return G.mech.active;
}

function updateMech(dt) {
  if (!G || !G.mech) return;
  const m = G.mech;
  const cfg = typeof TITAN_MECH_CONFIG !== 'undefined' ? TITAN_MECH_CONFIG : {
    speed: 155, batteryDrainPerSec: 2.8, batteryRechargeRate: 18.0, vulcanDmg: 32, vulcanRate: 8.5, bladeDmg: 360, bladeCd: 1.4, bladeRadius: 82
  };

  // Cooldowns
  if (m.bladeCd > 0) m.bladeCd = Math.max(0, m.bladeCd - dt);
  if (m.vulcanCd > 0) m.vulcanCd = Math.max(0, m.vulcanCd - dt);
  if (m.swingT > 0) m.swingT = Math.max(0, m.swingT - dt * 4.5);
  if (m.imprintT > 0) {
    m.imprintT = Math.max(0, m.imprintT - dt);
    if (m.imprintT <= 0) m.imprintedElem = null;
  }

  // 29.0 Titan Mech Elemental Absorption from Nearby Imprinted Relay or Charged Barricade
  if (m.active && G.towers) {
    const syCfg = (typeof getSymbiosisCfg === 'function') ? getSymbiosisCfg().relayImprint : { radiusTiles: 2.2, mechBuffDuration: 6.0 };
    const radPx = (syCfg.radiusTiles || 2.2) * (typeof TILE !== 'undefined' ? TILE : 56);
    for (const tw of G.towers) {
      if (tw && tw.type === 'relay' && tw.imprintedElem && tw.imprintT > 0 && !(tw.empT > 0)) {
        if (Math.hypot(tw.x - m.x, tw.y - m.y) <= radPx) {
          if (m.imprintedElem !== tw.imprintedElem && typeof addText === 'function') {
            addText(m.x, m.y - 28, 'MECH IMPRINT: ' + tw.imprintedElem.toUpperCase(), '#38bdf8', 12);
          }
          m.imprintedElem = tw.imprintedElem;
          m.imprintT = syCfg.mechBuffDuration || 6.0;
          break;
        }
      }
    }
  }

  const baseDist = Math.hypot(m.x - BASE_PT.x, m.y - BASE_PT.y);
  const nearBase = baseDist <= 60;

  if (m.active) {
    // Battery Drain
    m.battery = Math.max(0, m.battery - dt * cfg.batteryDrainPerSec);
    if (m.battery <= 0) {
      toggleMechPilot(false);
      addText(m.x, m.y - 35, 'SYSTEM SHUTDOWN - ZERO BATTERY', '#ef4444', 14);
    }

    // WASD Movement
    let dx = 0, dy = 0;
    if (G.mechKeys) {
      if (G.mechKeys.w) dy -= 1;
      if (G.mechKeys.s) dy += 1;
      if (G.mechKeys.a) dx -= 1;
      if (G.mechKeys.d) dx += 1;
    }
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      dx /= len; dy /= len;
      m.vx = dx * cfg.speed;
      m.vy = dy * cfg.speed;
      m.x = clamp(m.x + m.vx * dt, 24, W - 24);
      m.y = clamp(m.y + m.vy * dt, 24, H - 24);

      // 17.0 Kinetic Corpse Crushing by Titan Mech
      if (G.corpses && G.corpses.length > 0) {
        for (let ci = G.corpses.length - 1; ci >= 0; ci--) {
          const cp = G.corpses[ci];
          if (!cp.crushed && Math.hypot(m.x - cp.x, m.y - cp.y) <= 34) {
            if (typeof triggerCorpseCrush === 'function') triggerCorpseCrush(cp, ci);
          }
        }
      }
      // 18.0 Titan Mech Emergency Cooling Valve Stomp
      if (G.omegaCrisis && G.omegaCrisis.active && G.omegaCrisis.type === 'reactor_meltdown' && G.omegaCrisis.valves) {
        for (const v of G.omegaCrisis.valves) {
          if (!v.purged && Math.hypot(m.x - v.x, m.y - v.y) <= 40) {
            if (typeof purgeReactorValve === 'function') purgeReactorValve(v.id);
          }
        }
      }
      // 19.0 Titan Mech Plasma Wisp Collection
      if (G.paradigmShift && G.paradigmShift.active === 'inverted_entropy' && G.paradigmShift.wisps) {
        for (let wi = G.paradigmShift.wisps.length - 1; wi >= 0; wi--) {
          const w = G.paradigmShift.wisps[wi];
          if (Math.hypot(m.x - w.x, m.y - w.y) <= 40) {
            G.gold = (G.gold || 0) + w.val;
            if (typeof burst === 'function') burst(w.x, w.y, 8, '#06b6d4', 60, 0.3, 2, false);
            if (typeof addText === 'function') addText(w.x, w.y - 15, '+' + w.val + 'G WISP', '#06b6d4', 11);
            if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('coin');
            G.paradigmShift.wisps.splice(wi, 1);
          }
        }
      }
      // Footstep sound tick
      m.stepTimer = (m.stepTimer || 0) + dt;
      if (m.stepTimer >= 0.35) {
        m.stepTimer = 0;
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('mech_step');
        burst(m.x - dx * 8, m.y - dy * 8, 3, '#64748b', 40, 0.25, 2, false);
      }
    } else {
      m.vx = 0; m.vy = 0;
    }

    // Face mouse cursor
    if (G.mouse && G.mouse.in) {
      m.facing = Math.atan2(G.mouse.y - m.y, G.mouse.x - m.x);
    }

    // 18.0 Spore Queen Tether Severance via Titan Mech Blade proximity
    if (m.swingT > 0 && G.omegaCrisis && G.omegaCrisis.active && G.omegaCrisis.type === 'spore_queen' && G.omegaCrisis.entity && !G.omegaCrisis.entity.tetherSevered) {
      const q = G.omegaCrisis.entity;
      if (Math.hypot(m.x - q.x, m.y - q.y) <= 65 || (q.tetheredTower && Math.hypot(m.x - q.tetheredTower.x, m.y - q.tetheredTower.y) <= 65)) {
        if (typeof severQueenTether === 'function') severQueenTether();
      }
    }
  } else {
    // Passive Docking Recharge near base
    if (nearBase) {
      m.isDocked = true;
      if (m.battery < 100) {
        m.battery = Math.min(100, m.battery + dt * cfg.batteryRechargeRate);
      }
      if (m.hp < m.maxHp) {
        m.hp = Math.min(m.maxHp, m.hp + dt * 60);
      }
    }
  }
}

function mechFireVulcan(tx, ty) {
  if (!G || !G.mech || !G.mech.active || G.mech.vulcanCd > 0) return false;
  const m = G.mech;
  const cfg = typeof TITAN_MECH_CONFIG !== 'undefined' ? TITAN_MECH_CONFIG : { vulcanRate: 8.5, vulcanDmg: 32 };
  m.vulcanCd = 1 / cfg.vulcanRate;

  const dx = tx - m.x, dy = ty - m.y;
  const dLen = Math.hypot(dx, dy) || 1;
  const nx = dx / dLen, ny = dy / dLen;

  // Barrel offset
  const bx = m.x + nx * 22 - ny * 6;
  const by = m.y + ny * 22 + nx * 6;

  addFx('tracer', bx, by, bx + nx * 450, by + ny * 450, 0.08, '#38bdf8', 2.8);
  burst(bx, by, 3, '#f59e0b', 70, 0.15, 2, false);
  if (typeof recordFluxSlipstream === 'function') {
    recordFluxSlipstream(bx, by, bx + nx * 240, by + ny * 240, m.imprintedElem === 'plasma' ? '#fb923c' : '#38bdf8');
  }
  if (typeof registerRayAndCheckKnot === 'function') {
    registerRayAndCheckKnot(bx, by, bx + nx * 260, by + ny * 260, { id: 'titan_mech', type: 'mech' });
  }
  if (typeof interceptPlasmaOrbWithRay === 'function') {
    interceptPlasmaOrbWithRay(bx, by, bx + nx * 260, by + ny * 260, { id: 'titan_mech', type: 'mech' });
  }
  if (typeof triggerSympatheticDetonation === 'function') {
    triggerSympatheticDetonation(bx, by, bx + nx * 260, by + ny * 260, 32, { id: 'titan_mech', type: 'mech' });
  }
  if (typeof harvestAnomalyByFire === 'function') {
    harvestAnomalyByFire(bx, by, bx + nx * 260, by + ny * 260, { id: 'titan_mech', type: 'mech' });
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('mech_vulcan');

  // Raycast hit enemy
  let hitEnemy = null, hitDist = 450;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const ex = e.x - bx, ey = e.y - by;
    const dot = ex * nx + ey * ny;
    if (dot > 0 && dot < hitDist) {
      const perp = Math.abs(ex * ny - ey * nx);
      if (perp <= e.r + 6) {
        hitDist = dot;
        hitEnemy = e;
      }
    }
  }
  if (hitEnemy) {
    dealDamage(hitEnemy, cfg.vulcanDmg, 'phys', null);
    if (m.imprintedElem && m.imprintT > 0 && !hitEnemy.dead) {
      const bonusDmg = (typeof getSymbiosisCfg === 'function') ? getSymbiosisCfg().relayImprint.mechVulcanBonus : 14;
      dealDamage(hitEnemy, bonusDmg, m.imprintedElem, null, { isReaction: true, chain: ['mech_vulcan', 'relay_mech_imprint'] });
    }
    burst(hitEnemy.x, hitEnemy.y, 4, '#38bdf8', 90, 0.25, 2.5, true);
  }
  // 9.0 Vulcan Direct Fire Damage to Destructible Crags
  if (G && G.destructibleCrags && typeof damageCrag === 'function') {
    for (const crag of G.destructibleCrags) {
      if (!crag.collapsed) {
        const cx = crag.x - bx, cy = crag.y - by;
        const dot = cx * nx + cy * ny;
        if (dot > 0 && dot < hitDist) {
          const perp = Math.abs(cx * ny - cy * nx);
          if (perp <= 26) {
            damageCrag(crag, cfg.vulcanDmg);
          }
        }
      }
    }
  }
  return true;
}

function mechSwingBlade() {
  if (!G || !G.mech || !G.mech.active || G.mech.bladeCd > 0) return false;
  const m = G.mech;
  const cfg = typeof TITAN_MECH_CONFIG !== 'undefined' ? TITAN_MECH_CONFIG : { bladeCd: 1.4, bladeDmg: 360, bladeRadius: 82, bladeArc: Math.PI * 0.9 };
  m.bladeCd = cfg.bladeCd;
  m.swingT = 1.0;

  shake(8);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('mech_blade');
  addRing(m.x, m.y, 15, cfg.bladeRadius, 0.4, '#f59e0b', 4.5);
  burst(m.x + Math.cos(m.facing) * 35, m.y + Math.sin(m.facing) * 35, 20, '#f59e0b', 160, 0.45, 3.5, true);

  // Cleave all hostiles within arc
  let cleaved = 0;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const dist = Math.hypot(e.x - m.x, e.y - m.y);
    if (dist <= cfg.bladeRadius + e.r) {
      const ang = Math.atan2(e.y - m.y, e.x - m.x);
      let diff = Math.abs(ang - m.facing);
      if (diff > Math.PI) diff = TAU - diff;
      if (diff <= cfg.bladeArc / 2) {
        cleaved++;
        dealDamage(e, cfg.bladeDmg, 'plasma', null);
        if (m.imprintedElem && m.imprintT > 0 && !e.dead) {
          const bladeBonus = (typeof getSymbiosisCfg === 'function') ? getSymbiosisCfg().relayImprint.mechBladeBonus : 120;
          if (m.imprintedElem === 'cryo') {
            e.slowAmt = Math.max(e.slowAmt || 0, 0.55); e.slowT = Math.max(e.slowT || 0, 2.5);
            e.brittle = Math.max(e.brittle || 0, 0.30); e.brittleT = Math.max(e.brittleT || 0, 3.0);
          } else if (m.imprintedElem === 'energy') {
            e.stunT = Math.max(e.stunT || 0, 0.9);
          }
          dealDamage(e, bladeBonus, m.imprintedElem, null, { isReaction: true, chain: ['mech_blade', 'relay_mech_imprint'] });
        }
        burst(e.x, e.y, 10, '#f59e0b', 130, 0.35, 3, true);
        addText(e.x, e.y - e.r - 18, m.imprintedElem ? (m.imprintedElem.toUpperCase() + ' CLEAVE!') : 'THERMAL CLEAVE!', '#f59e0b', 13);
      }
    }
  }
  if (m.imprintedElem === 'cryo' && typeof ventSupercriticalBurst === 'function') {
    ventSupercriticalBurst(m.x, m.y, { type: 'mech_cryo', x: m.x, y: m.y }, 120);
  }
  // 9.0 Titan Thermal Blade Cleave Damage to Destructible Crags
  if (G && G.destructibleCrags && typeof damageCrag === 'function') {
    for (const crag of G.destructibleCrags) {
      if (!crag.collapsed && Math.hypot(crag.x - m.x, crag.y - m.y) <= cfg.bladeRadius + 26) {
        damageCrag(crag, cfg.bladeDmg);
      }
    }
  }

  // 18.0 Titan Thermal Blade Cleave against Omega Crisis Entities
  if (G && G.omegaCrisis && G.omegaCrisis.active && G.omegaCrisis.entity) {
    const ent = G.omegaCrisis.entity;
    if (Math.hypot(ent.x - m.x, ent.y - m.y) <= cfg.bladeRadius + (ent.r || 30)) {
      ent.hp = Math.max(0, ent.hp - cfg.bladeDmg);
      burst(ent.x, ent.y, 18, '#f59e0b', 140, 0.45, 3.5, true);
      addText(ent.x, ent.y - 25, 'TITAN BLADE STRIKE! -' + cfg.bladeDmg, '#f59e0b', 15);
      if (ent.type === 'spore_queen' && typeof severQueenTether === 'function') {
        severQueenTether();
      }
      if (ent.hp <= 0 && typeof resolveOmegaCrisis === 'function') {
        resolveOmegaCrisis(true);
      }
    }
  }
  // 30.0 Titan Mech Thermal Blade Sweep reflects nearby hostile mortars too
  if (typeof reflectMortarsFromShockwave === 'function') {
    reflectMortarsFromShockwave(m.x, m.y, cfg.bladeRadius, null);
  }
  return true;
}

function chargeDreadnought(amount) {
  if (!G || !G.dreadnought) return;
  const d = G.dreadnought;
  const maxC = typeof DREADNOUGHT_CONFIG !== 'undefined' ? DREADNOUGHT_CONFIG.maxCharge : 100;
  d.charge = Math.min(maxC, d.charge + amount);
}

function triggerDreadnoughtStrike() {
  if (!G || !G.dreadnought || G.dreadnought.active) return false;
  const d = G.dreadnought;
  const maxC = typeof DREADNOUGHT_CONFIG !== 'undefined' ? DREADNOUGHT_CONFIG.maxCharge : 100;
  if (d.charge < maxC) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  d.charge = 0;
  d.active = true;
  d.t = 0;
  d.rods = [];

  shake(18);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('dreadnought_horn');
  G.banner = { text: 'ORBITAL DREADNOUGHT ENGAGED', sub: 'Kinetic Tungsten Rods incoming from orbit!', t: 0, max: 4.0, color: '#f59e0b' };

  // Calculate 3 impact target coordinates along hostile clusters or path
  const pts = [];
  if (G.enemies.length >= 3) {
    pts.push({ x: G.enemies[0].x, y: G.enemies[0].y });
    pts.push({ x: G.enemies[Math.floor(G.enemies.length / 2)].x, y: G.enemies[Math.floor(G.enemies.length / 2)].y });
    pts.push({ x: G.enemies[G.enemies.length - 1].x, y: G.enemies[G.enemies.length - 1].y });
  } else {
    pts.push({ x: W * 0.35, y: H * 0.5 });
    pts.push({ x: W * 0.55, y: H * 0.4 });
    pts.push({ x: W * 0.75, y: H * 0.6 });
  }

  for (let i = 0; i < pts.length; i++) {
    d.rods.push({
      x: pts[i].x, y: pts[i].y,
      delay: 1.2 + i * 0.7,
      landed: false
    });
  }
  G.uiDirty = true;
  return true;
}

function updateDreadnought(dt) {
  if (!G || !G.dreadnought) return;
  const d = G.dreadnought;
  const cfg = typeof DREADNOUGHT_CONFIG !== 'undefined' ? DREADNOUGHT_CONFIG : {
    shadowDuration: 4.0, rodDmg: 720, rodRadius: 140, craterDuration: 12.0, craterDps: 55
  };

  if (d.active) {
    d.t += dt;
    // Check rod impacts
    for (const r of d.rods) {
      if (!r.landed && d.t >= r.delay) {
        r.landed = true;
        shake(22);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('orbital_impact');
        addRing(r.x, r.y, 15, cfg.rodRadius, 0.85, '#f59e0b', 7);
        burst(r.x, r.y, 60, '#f97316', 280, 1.1, 5.5, true);
        burst(r.x, r.y, 35, '#fff', 190, 0.7, 4, true);
        addText(r.x, r.y - 30, 'KINETIC IMPACT: -' + cfg.rodDmg + ' AOE!', '#f59e0b', 20);

        // AoE Damage
        for (const e of G.enemies) {
          if (e.dead) continue;
          const dist = Math.hypot(e.x - r.x, e.y - r.y);
          if (dist <= cfg.rodRadius + e.r) {
            dealDamage(e, cfg.rodDmg, 'plasma', null, { isOrbital: true, chain: ['orbital'] });
            e.stunT = Math.max(e.stunT || 0, 2.5);
          }
        }
        if (typeof triggerPheromoneFlare === 'function') triggerPheromoneFlare(r.x, r.y, null, { isOrbital: true });

        // 9.0 Dreadnought Kinetic Rod Damage to Destructible Crags
        if (G && G.destructibleCrags && typeof damageCrag === 'function') {
          for (const crag of G.destructibleCrags) {
            if (!crag.collapsed && Math.hypot(crag.x - r.x, crag.y - r.y) <= cfg.rodRadius + 26) {
              damageCrag(crag, cfg.rodDmg);
            }
          }
        }
        if (typeof triggerRubbleEcho === 'function') triggerRubbleEcho(r.x, r.y, null, ['orbital']);

        // Leave Molten Crater
        if (!d.craters) d.craters = [];
        d.craters.push({
          x: r.x, y: r.y, r: cfg.rodRadius * 0.75,
          life: cfg.craterDuration, maxLife: cfg.craterDuration,
          dps: cfg.craterDps
        });
      }
    }

    if (d.t >= cfg.shadowDuration + 2.0 && d.rods.every(r => r.landed)) {
      d.active = false;
    }
  }

  // Update craters
  if (d.craters && d.craters.length > 0) {
    for (let i = d.craters.length - 1; i >= 0; i--) {
      const cr = d.craters[i];
      cr.life -= dt;
      for (const e of G.enemies) {
        if (!e.dead && Math.hypot(e.x - cr.x, e.y - cr.y) <= cr.r + e.r) {
          dealDamage(e, cr.dps * dt, 'plasma', null);
        }
      }
      if (cr.life <= 0) d.craters.splice(i, 1);
    }
  }
}

function hasRelic(relicId) {
  return G && G.anomalousRelics && G.anomalousRelics.includes(relicId);
}

function triggerAnomalyVault(wave) {
  if (!G || (G.vaultsOffered && G.vaultsOffered[wave])) return false;
  if (!G.vaultsOffered) G.vaultsOffered = {};
  G.vaultsOffered[wave] = true;
  G.activeVaultModal = {
    wave: wave,
    options: Object.values(ANOMALY_VAULTS)
  };
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('vault_open');
  showOverlay('anomaly_vault');
  return true;
}

function selectAnomalyVault(vaultId, relicId) {
  if (!G) return false;
  if (vaultId === 'relic_vault') {
    const rId = relicId || Object.keys(ANOMALY_RELICS)[Math.floor(Math.random() * Object.keys(ANOMALY_RELICS).length)];
    if (!G.anomalousRelics) G.anomalousRelics = [];
    if (!G.anomalousRelics.includes(rId)) {
      G.anomalousRelics.push(rId);
      const r = ANOMALY_RELICS[rId];
      burst(W / 2, H / 2, 35, r.color, 180, 0.8, 4, true);
      addText(W / 2, H / 2 - 40, 'EXOTIC RELIC: ' + r.name.toUpperCase(), r.color, 18);
    }
  } else if (vaultId === 'hazard_vault') {
    G.gold += 350;
    if (typeof addCores === 'function') addCores(75);
    burst(W / 2, H / 2, 30, '#f59e0b', 160, 0.7, 4, true);
    addText(W / 2, H / 2 - 40, 'INFESTATION PURGED: +350G +75 CORES!', '#f59e0b', 18);
  } else if (vaultId === 'smuggler_sanctum') {
    G.lives = Math.max(1, G.lives - 4);
    if (typeof addChip === 'function') {
      addChip('quantum_singularity_chip', 1);
      addChip('hyper_overdrive_chip', 1);
    }
    burst(W / 2, H / 2, 30, '#c084fc', 160, 0.7, 4, true);
    addText(W / 2, H / 2 - 40, 'SANCTUM PACT: -4 LIVES + 2 FORBIDDEN CHIPS', '#c084fc', 16);
  }
  G.activeVaultModal = null;
  showOverlay(null);
  G.uiDirty = true;
  return true;
}

function updateWartimeMarket() {
  if (!G || !G.towers) return;
  const counts = {};
  for (const t of G.towers) {
    counts[t.type] = (counts[t.type] || 0) + 1;
  }
  G.wartimeMarket = {};
  const tKeys = typeof TKEYS !== 'undefined' ? TKEYS : ['gatling', 'plasma', 'cryo', 'rail', 'tesla', 'relay'];
  const thresh = typeof MARKET_CONFIG !== 'undefined' ? MARKET_CONFIG.threshold : 3;
  for (const k of tKeys) {
    const c = counts[k] || 0;
    if (c >= thresh) {
      G.wartimeMarket[k] = 1.0 + (c - thresh + 1) * (MARKET_CONFIG.penaltyPerExtra || 0.15);
    } else if (c === 0 && G.towers.length >= 6) {
      G.wartimeMarket[k] = 1.0 - (MARKET_CONFIG.discountRatio || 0.15);
    } else {
      G.wartimeMarket[k] = 1.0;
    }
  }
}

function spawnDropPod(x, y, hostiles) {
  if (!G) return;
  if (!G.dropPods) G.dropPods = [];
  let px = x, py = y;
  if (typeof px !== 'number' || typeof py !== 'number' || (y === undefined && typeof x === 'number')) {
    const pIdx = Math.floor((typeof MAIN_PATH !== 'undefined' ? MAIN_PATH.length : 10) * 0.45);
    const pt = (typeof MAIN_PATH !== 'undefined' && MAIN_PATH[pIdx]) ? MAIN_PATH[pIdx] : { x: W * 0.45, y: H * 0.45 };
    px = pt.x + (typeof rand === 'function' ? rand(-25, 25) : 0);
    py = pt.y + (typeof rand === 'function' ? rand(-25, 25) : 0);
  }
  const dp = {
    id: Date.now() + Math.random(),
    x: px, y: py,
    t: 0,
    landDelay: 2.2,
    landed: false,
    hostiles: hostiles || ['breacher', 'stealth', 'scout']
  };
  G.dropPods.push(dp);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('drop');
  addRing(px, py, 10, 60, 0.6, '#ef4444', 3);
  addText(px, py - 25, '! INCOMING DROP-POD !', '#ef4444', 13);
  return dp;
}

function updateDropPods(dt) {
  if (!G || !G.dropPods || G.dropPods.length === 0) return;
  for (let i = G.dropPods.length - 1; i >= 0; i--) {
    const dp = G.dropPods[i];
    dp.t += dt;
    if (!dp.landed && dp.t >= dp.landDelay) {
      dp.landed = true;
      shake(10);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');
      burst(dp.x, dp.y, 25, '#ef4444', 160, 0.6, 4, true);
      addRing(dp.x, dp.y, 10, 80, 0.5, '#ef4444', 4);
      addText(dp.x, dp.y - 20, 'DROP-POD TOUCHDOWN!', '#ef4444', 14);

      // Spawn hostiles at drop-pod location
      if (typeof spawnEnemy === 'function') {
        for (const type of dp.hostiles) {
          spawnEnemy(type, G.wave);
          const spawned = G.enemies[G.enemies.length - 1];
          if (spawned) {
            spawned.x = dp.x + rand(-15, 15);
            spawned.y = dp.y + rand(-15, 15);
          }
        }
      }
      G.dropPods.splice(i, 1);
    }
  }
}

/* ============================================================
   EFFECTS
   ============================================================ */
function burst(x, y, n, color, spd, life, size, round) {
  for (let i = 0; i < n; i++) {
    const p = partPool.get(), a = Math.random() * TAU, s = rand(0.25, 1) * spd;
    p.x = x; p.y = y; p.vx = Math.cos(a) * s; p.vy = Math.sin(a) * s;
    p.life = p.max = rand(0.5, 1) * life; p.size = rand(0.6, 1) * size; p.color = color; p.drag = 2.2; p.round = !!round;
  }
}
function addText(x, y, text, color, size) {
  const t = textPool.get();
  t.x = x + rand(-6, 6); t.y = y; t.vy = 34; t.life = t.max = 0.9; t.text = text; t.color = color; t.size = size || 12;
}
function addFx(type, x1, y1, x2, y2, life, color, w) {
  const f = fxPool.get();
  f.type = type; f.x1 = x1; f.y1 = y1; f.x2 = x2; f.y2 = y2; f.life = f.max = life; f.color = color; f.w = w || 2; f.pts = null; f.r0 = 0; f.r1 = 0;
  return f;
}
function addRing(x, y, r0, r1, life, color, w) {
  const f = addFx('ring', x, y, x, y, life, color, w || 3); f.r0 = r0; f.r1 = r1; return f;
}
function addBolt(x1, y1, x2, y2, color) {
  const f = addFx('bolt', x1, y1, x2, y2, 0.2, color, 3);
  const d = Math.hypot(x2 - x1, y2 - y1), n = Math.max(3, Math.floor(d / 16)), nx = -(y2 - y1) / (d || 1), ny = (x2 - x1) / (d || 1);
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, o = (i === 0 || i === n) ? 0 : rand(-8, 8);
    pts.push(x1 + (x2 - x1) * t + nx * o, y1 + (y2 - y1) * t + ny * o);
  }
  f.pts = pts;
}
function shake(a) { G.shake = Math.max(G.shake, a); }

/* ============================================================
   DAMAGE
   ============================================================ */
function dealDamage(e, amount, type, src, opts) {
  if (e.dead) return 0;
  opts = opts || {};
  let a = amount;
  if (G && G.damageTrack && G.damageTrack[type] !== undefined) {
    G.damageTrack[type] += amount;
  }

  // 13.0 Visceral Resonance: Harmonic Cadence Element Tracker
  if (G && G.recentElements) {
    const el = (type === 'kinetic' || type === 'phys') ? 'phys' : (type === 'laser' || type === 'tesla' || type === 'energy') ? 'energy' : type;
    if (G.recentElements[el] !== undefined) {
      G.recentElements[el] = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.cadence) ? VISCERAL_CONFIG.cadence.windowSeconds : 3.0;
      if (G.harmonicCadenceT <= 0 &&
        G.recentElements.phys > 0 &&
        G.recentElements.plasma > 0 &&
        G.recentElements.cryo > 0 &&
        G.recentElements.energy > 0) {
        G.harmonicCadenceT = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.cadence) ? VISCERAL_CONFIG.cadence.overdriveDuration : 6.0;
        if (typeof shake === 'function') shake(9.0);
        if (typeof addRing === 'function') addRing(e.x, e.y, 20, 160, 0.6, '#ec4899', 5);
        if (typeof burst === 'function') burst(e.x, e.y, 30, '#a855f7', 200, 0.7, 4, true);
        if (typeof addText === 'function') addText(e.x, e.y - 40, '★ HARMONIC CADENCE OVERDRIVE! ★', '#ec4899', 18);
        G.banner = {
          text: '★ HARMONIC CADENCE OVERDRIVE! ★',
          color: '#ec4899',
          sub: '4-ELEMENT SYMPHONY · +60% ATK SPD · ZERO HEAT · ZERO AMMO BURN (6s)',
          t: 3.2
        };
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('nuke');
      }
    }
  }

  // Cursed Protocol: Glass Singularity (Guaranteed Critical Strikes)
  if (G && G.cursedProtocols && G.cursedProtocols.includes('glass_singularity')) {
    opts.crit = true;
  }

  // 7.0 Exotic Relic: Berserker Matrix (Guaranteed Crits)
  if (hasRelic('berserker_core')) {
    opts.crit = true;
    a *= 1.50;
  }

  // Reactive Hivemind Evolutionary Pressure Tracking (4.0)
  if (G && G.hivePressure) {
    if (type === 'phys') G.hivePressure.phys += a;
    else if (type === 'energy' || type === 'plasma') G.hivePressure.energy += a;
    else if (type === 'cryo') G.hivePressure.cryo += a;
    if (opts.isSplash) G.hivePressure.cluster += a;
  }

  // 9.0 Tactical Profiler Tracking
  if (G && G.profilerStats) {
    if (src === 'mech' || (src && src.isMech)) {
      G.profilerStats.mech = (G.profilerStats.mech || 0) + a;
    } else if (type === 'cryo' || type === 'plasma') {
      G.profilerStats.elemental = (G.profilerStats.elemental || 0) + a;
    } else if (src && (src.type === 'rail' || (src.range && src.range >= 3.5))) {
      G.profilerStats.sniper = (G.profilerStats.sniper || 0) + a;
    } else {
      G.profilerStats.choke = (G.profilerStats.choke || 0) + a;
    }
  }

  // 12.0 Sovereign Edicts Damage Modifiers
  if (typeof hasEdict === 'function') {
    if (hasEdict('edict_steel') && type === 'phys') a *= 1.40;
    if (hasEdict('edict_fission') && (type === 'plasma' || type === 'energy')) a *= 1.35;
    if (hasEdict('edict_subzero')) {
      if (e.slowT > 0 || e.freezeT > 0) a *= 1.50; // +50% Brittle damage
    }
  }

  // 14.0 The Omni-Resonance Matrix Modifiers & Chemical Alchemy
  if (src && src.cpu === 'apex_sniper') {
    opts.crit = true;
    a *= 1.35;
  }
  if (src && src.tetherOverchargeT > 0) {
    a *= 1.40;
  }
  if (G && G.voidBargainsActive && G.voidBargainsActive.includes('blood_conduit')) {
    opts.crit = true;
    a *= 2.50;
  }
  if (type === 'cryo' && G && G.moltenSlags && G.moltenSlags.some(s => Math.hypot(e.x - s.x, e.y - s.y) <= (s.r || 38))) {
    if (typeof spawnSteamCloud === 'function') spawnSteamCloud(e.x, e.y);
  }
  if ((type === 'energy' || type === 'tesla') && G && G.bioGasClouds && G.bioGasClouds.length > 0) {
    for (let i = G.bioGasClouds.length - 1; i >= 0; i--) {
      const g = G.bioGasClouds[i];
      if (g && Math.hypot(e.x - g.x, e.y - g.y) <= (g.r || 70)) {
        if (typeof detonateThermobaricBioGas === 'function') detonateThermobaricBioGas(g);
        const stillIdx = G.bioGasClouds.indexOf(g);
        if (stillIdx !== -1) G.bioGasClouds.splice(stillIdx, 1);
        break;
      }
    }
  }

  // 15.0 Chrono-Anchor Event Recording
  if (G && G.chronoAnchor && G.chronoAnchor.active && src) {
    if (typeof recordChronoEvent === 'function') {
      recordChronoEvent(src.x || e.x, src.y || e.y, e.x, e.y, a);
    }
  }

  // 15.0 DNTM Tactical Profiling Element Tracking
  if (G && G.dntm && G.dntm.elementBias) {
    if (type === 'phys') G.dntm.elementBias.phys = (G.dntm.elementBias.phys || 0) + a;
    else if (type === 'plasma') G.dntm.elementBias.plasma = (G.dntm.elementBias.plasma || 0) + a;
    else if (type === 'cryo') G.dntm.elementBias.cryo = (G.dntm.elementBias.cryo || 0) + a;
    else if (type === 'energy' || type === 'tesla') G.dntm.elementBias.energy = (G.dntm.elementBias.energy || 0) + a;
  }

  // 15.0 Zero-Gravity Aerial Juggle Field (+200% DMG)
  if (G && G.zeroGravityFields && G.zeroGravityFields.length > 0) {
    for (const zg of G.zeroGravityFields) {
      if (Math.hypot(e.x - zg.x, e.y - zg.y) <= (zg.r || 75)) {
        a *= (typeof GEOMORPHIC_CONFIG !== 'undefined' ? GEOMORPHIC_CONFIG.zeroGravityJuggleMult : 3.0);
        opts.crit = true;
        break;
      }
    }
  }

  // 15.0 Ancient Cyber-Engram Weapon Affixes
  if (src && src.engramSuffix === 'void_collapse') {
    if (e.shield > 0) e.shield = 0;
    a *= 1.30;
  }
  if (src && src.engramPrefix === 'chronos') {
    e.slowAmt = Math.max(e.slowAmt || 0, 0.50);
    e.slowT = 3.0;
  }
  if (src && src.engramPrefix === 'singularity') {
    for (const other of (G.enemies || [])) {
      if (other !== e && !other.dead && Math.hypot(other.x - e.x, other.y - e.y) <= 65) {
        const ang = Math.atan2(e.y - other.y, e.x - other.x);
        other.x += Math.cos(ang) * 12;
        other.y += Math.sin(ang) * 12;
      }
    }
  }
  if (src && src.engramPrefix === 'superconductive' && !opts.isChained) {
    let chainedCount = 0;
    for (const other of (G.enemies || [])) {
      if (other !== e && !other.dead && chainedCount < 4 && Math.hypot(other.x - e.x, other.y - e.y) <= 85) {
        dealDamage(other, a * 0.85, 'tesla', src, { isChained: true });
        chainedCount++;
      }
    }
  }

  // 17.0 The Chrono-Tactical Singularity: Ghost Immunity & Dispersion Cocoon
  if (e.isAberration && opts.isGhost) {
    if (Math.random() < 0.25 && typeof addText === 'function') addText(e.x, e.y - 15, 'PHASE SHIFT (LIVE ONLY)', '#c084fc', 11);
    return 0; // Immune to past timeline ghost fleet!
  }

  // 18.0 The Cataclysmic Convergence & Crisis Escalation Modifiers
  if (G && G.cataclysm && G.cataclysm.blizzardActive) {
    if (type === 'phys' || (src && src.type === 'gatling')) {
      a *= 0.60; // -40% ballistic dampening in deep blizzard
    }
    if (type === 'cryo') {
      e.freezeT = Math.max(e.freezeT || 0, 5.0); // Permanent deep freeze
    }
    if ((e.freezeT > 0 || e.slowT > 0) && (type === 'phys' || type === 'kinetic' || (src && src.type === 'rail')) && a >= 35) {
      if (typeof triggerBlizzardShatter === 'function') {
        a = triggerBlizzardShatter(e, a);
      }
    }
  }

  if (G && G.omegaCrisis && G.omegaCrisis.reactorBuffT > 0) {
    a *= 2.0; // +100% Damage from Reactor Purge Supercharge
    opts.crit = true;
  }

  if (e.isColossus) {
    if (!e.damageTracker) e.damageTracker = {};
    e.damageTracker[type] = (e.damageTracker[type] || 0) + a;
    if (e.adaptedElement === type) {
      a *= 0.30; // -70% damage against adapted element
      if (Math.random() < 0.25 && typeof addText === 'function') addText(e.x, e.y - 18, 'ADAPTED -70%', '#a855f7', 11);
    }
  }
  if (e.dispersionCocoon) {
    if (type === e.cocoonElement) {
      const absorbed = a * 0.70;
      a *= 0.30;
      if (G && G.enemies) {
        for (const ally of G.enemies) {
          if (ally !== e && !ally.dead && Math.hypot(ally.x - e.x, ally.y - e.y) <= 85) {
            ally.shield = Math.min((ally.maxHp || 300) * 0.5, (ally.shield || 0) + Math.round(absorbed * 0.5));
          }
        }
      }
      if (Math.random() < 0.3 && typeof burst === 'function') burst(e.x, e.y, 6, '#38bdf8', 60, 0.25, 2, false);
      if (Math.random() < 0.25 && typeof addText === 'function') addText(e.x, e.y - 18, 'COCOON ABSORB!', '#38bdf8', 11);
    } else if (type === 'phys' || type === 'kinetic' || (e.cocoonElement === 'plasma' && type === 'cryo') || (e.cocoonElement === 'cryo' && type === 'plasma')) {
      a *= 1.50;
      e.dispersionCocoon = false;
      if (typeof burst === 'function') burst(e.x, e.y, 16, '#fbbf24', 120, 0.45, 3, true);
      if (typeof addText === 'function') addText(e.x, e.y - 20, 'COCOON SHATTERED!', '#fbbf24', 13);
    }
  }
  if (src && src.harmonicBuff > 0) {
    a *= 1.30;
    opts.crit = true;
  }

  // 19.0 The Omni-Synthesis Crucible: Resonant Syntheses Triggers
  if (type === 'cryo' && (e.inZeroGravity || (G && G.zeroGravityFields && G.zeroGravityFields.some(zg => Math.hypot(zg.x - e.x, zg.y - e.y) <= (zg.r || 60))))) {
    if (typeof triggerBoseEinsteinSingularity === 'function') triggerBoseEinsteinSingularity(e.x, e.y);
  }
  if ((type === 'plasma' || type === 'energy') && (e.inBioGas || (G && G.bioGasClouds && G.bioGasClouds.some(bg => Math.hypot(bg.x - e.x, bg.y - e.y) <= 80)))) {
    if (typeof triggerThermobaricCyclone === 'function') triggerThermobaricCyclone(e.x, e.y);
  }
  if ((type === 'phys' || type === 'kinetic' || (src && src.type === 'rail')) && G && G.fluxConduits && G.fluxConduits.some(fc => fc.type === 'rail_tesla' && !fc.disabledT)) {
    if (typeof triggerTachyonWeb === 'function') triggerTachyonWeb(e.x, e.y, src);
  }
  if ((type === 'plasma' || src === 'magma_fissure') && (e.slowT > 0 || e.freezeT > 0) && G && G.soilTiles && G.soilTiles[Math.floor(e.x / TILE) + '_' + Math.floor(e.y / TILE)] && G.soilTiles[Math.floor(e.x / TILE) + '_' + Math.floor(e.y / TILE)].type === 'thermal_ash') {
    if (typeof triggerMagmaGeyser === 'function') triggerMagmaGeyser(e.x, e.y);
  }

  // 19.0 Modular Sub-Core Payloads
  if (src && src.subCores && src.subCores[1] === 'entanglement_nanites') {
    e.naniteEntangled = true;
  }
  if (e.naniteEntangled && !opts.isReplicated && G && G.enemies) {
    for (const other of G.enemies) {
      if (other !== e && !other.dead && other.naniteEntangled) {
        dealDamage(other, a * 0.50, type, src, { isReplicated: true, noReaction: true });
      }
    }
  }
  if (src && src.subCores && src.subCores[1] === 'thermobaric_cluster' && !opts.isCluster && G && G.enemies) {
    for (let cI = 0; cI < 3; cI++) {
      const cx = e.x + (Math.random() - 0.5) * 50;
      const cy = e.y + (Math.random() - 0.5) * 50;
      if (typeof burst === 'function') burst(cx, cy, 8, '#f97316', 70, 0.3, 2, false);
      for (const foe of G.enemies) {
        if (!foe.dead && Math.hypot(foe.x - cx, foe.y - cy) <= 40) {
          dealDamage(foe, 40, 'plasma', src, { isCluster: true, noReaction: true });
        }
      }
    }
  }
  if (src && src.subCores && src.subCores[1] === 'cryo_leech') {
    if (G && G.mech && G.mech.active) {
      G.mech.battery = Math.min(100, (G.mech.battery || 0) + a * 0.15 * 0.05);
    }
  }

  // 19.0 Paradigm Shift: Super-Critical Reactor Runaway
  if (G && G.paradigmShift && G.paradigmShift.active === 'reactor_runaway') {
    a *= 1.5;
    opts.crit = true;
  }

  // 19.0 Adaptive Phylogeny Counter-Taxa Defenses
  if (e.isCarapace && (type === 'phys' || type === 'kinetic')) {
    e.carapaceHits = (e.carapaceHits || 0) + 1;
    if (e.carapaceHits >= 5) {
      e.carapaceHits = 0;
      e.armor = Math.min(0.85, (e.armor || 0.50) + 0.35);
      if (typeof burst === 'function') burst(e.x, e.y, 16, '#94a3b8', 110, 0.4, 3, true);
      if (typeof addRing === 'function') addRing(e.x, e.y, 8, 60, 0.35, '#94a3b8', 3);
      if (typeof addText === 'function') addText(e.x, e.y - 20, 'KINETIC DEFLECTION +35% ARMOR!', '#94a3b8', 12);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shatter');
    }
  }
  if (e.isDevourer && (type === 'cryo' || e.slowT > 0 || e.freezeT > 0)) {
    e.slowT = 0; e.slowAmt = 0; e.freezeT = 0;
    e.speedBoostT = 3.5;
    if (typeof burst === 'function') burst(e.x, e.y, 18, '#f97316', 100, 0.4, 3, true);
    if (typeof addText === 'function') addText(e.x, e.y - 22, 'STEAM ERUPTION +60% SPD!', '#f97316', 13);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('steam_purge');
    if (G && G.enemies) {
      for (const ally of G.enemies) {
        if (ally !== e && !ally.dead && Math.hypot(ally.x - e.x, ally.y - e.y) <= 80) {
          ally.speedBoostT = 3.5;
        }
      }
    }
  }
  if (e.isFaraday && (type === 'tesla' || type === 'energy')) {
    e.shield = Math.min((e.maxHp || 850) * 0.5, (e.shield || 0) + 60);
    if (typeof burst === 'function') burst(e.x, e.y, 14, '#38bdf8', 90, 0.35, 2.5, true);
    if (typeof addText === 'function') addText(e.x, e.y - 22, 'GROUNDED ARC -> OVERSHIELD!', '#38bdf8', 12);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('emp');
    if (G && G.enemies) {
      for (const ally of G.enemies) {
        if (ally !== e && !ally.dead && Math.hypot(ally.x - e.x, ally.y - e.y) <= 100) {
          ally.shield = Math.min((ally.maxHp || 300) * 0.4, (ally.shield || 0) + 40);
        }
      }
    }
    return 0; // Completely immune to electricity!
  }

  // 20.0 Causal Paradox Wraith Damage Filtering
  if (e.isWraith && src !== 'titan_mech' && (!opts || !opts.isParry)) {
    return 0; // Immune to all tower weapons, only Titan Mech parry/finisher can destroy!
  }

  // 25.0 Mirror Architect Hijack: Prismatic Mirror-Husk
  if (e.isMirrorHusk && !e.dead) {
    const isBeamOrEnergy = type === 'energy' || type === 'laser' || opts.isRefract || (src && (src.type === 'rail' || src.type === 'fusion_deathray'));
    const isBluntOrKinetic = !isBeamOrEnergy && ((type === 'phys' && a >= 45) || type === 'plasma' || opts.isKineticBowling || opts.isImpulse);
    if (!e.mirrorCracked && isBeamOrEnergy) {
      if (src && typeof src === 'object') {
        const backlashDur = (typeof EMERGENT_CRUCIBLE_CONFIG !== 'undefined') ? EMERGENT_CRUCIBLE_CONFIG.mirrorArchitect.empBacklashDur : 2.5;
        src.empT = Math.max(src.empT || 0, backlashDur);
        if (typeof addFx === 'function') addFx('rail', e.x, e.y, src.x, src.y, 0.25, '#f43f5e', 5);
        addText(src.x, src.y - 22, 'MIRROR BACKLASH!', '#f43f5e', 12);
      }
      if (G && G.enemies) {
        for (const ally of G.enemies) {
          if (!ally.dead && ally !== e && Math.hypot(ally.x - e.x, ally.y - e.y) <= 85) {
            ally.maxShield = Math.max(ally.maxShield || 0, Math.round((ally.maxHp || 300) * 0.25));
            ally.shield = Math.min(ally.maxShield, (ally.shield || 0) + 45);
          }
        }
      }
      burst(e.x, e.y, 8, '#f43f5e', 90, 0.35, 2.5, true);
      addText(e.x, e.y - e.r - 20, 'REFLECTED!', '#f43f5e', 12);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shield');
      a *= 0.10;
    } else if (!e.mirrorCracked && isBluntOrKinetic) {
      e.mirrorCracked = true;
      burst(e.x, e.y, 12, '#fbbf24', 110, 0.4, 3, true);
      addText(e.x, e.y - e.r - 18, 'MIRROR CRACKED!', '#fbbf24', 12);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shatter');
    }
  }

  // 27.0 Null-Prism Walker Counter Check & Optic Scramble
  if (e.isNullPrism && !e.dead) {
    if (!e.nullCracked && (((!opts || !opts.isPrismBounce) && (type === 'energy' || type === 'tesla')) || (opts && (opts.isDebrisShot || opts.isImpulse)))) {
      e.nullCracked = true;
      if (typeof burst === 'function') burst(e.x, e.y, 10, '#22d3ee', 100, 0.35, 2.5, true);
      if (typeof addText === 'function') addText(e.x, e.y - (e.r || 15) - 20, '⚡ OPTICS SCRAMBLED!', '#22d3ee', 12);
    } else if (opts && opts.isPrismBounce && !e.nullCracked && !(e.stunT > 0 || e.empT > 0)) {
      const hCfg = getHarmonicCfg();
      const blinkPx = hCfg.choir.nullBlinkPx || 50;
      if (typeof e.d === 'number' && e.d >= 0 && typeof posAt === 'function') {
        e.d += blinkPx;
        const bp = posAt(e.d, e.seg || 0, e.pathId || 0);
        e.seg = bp.seg;
        e.x = bp.x - Math.sin(bp.ang) * (e.off || 0);
        e.y = bp.y + Math.cos(bp.ang) * (e.off || 0);
      } else {
        e.x += Math.cos(opts.fromAngle || 0) * blinkPx;
        e.y += Math.sin(opts.fromAngle || 0) * blinkPx;
      }
      e.maxShield = Math.max(e.maxShield || 0, 120);
      e.shield = Math.min(e.maxShield, (e.shield || 0) + 60);
      if (G && G.harmonic && G.harmonic.motifFreq) G.harmonic.motifFreq.prism = (G.harmonic.motifFreq.prism || 0) + 1;
      if (typeof burst === 'function') burst(e.x, e.y, 12, '#a855f7', 110, 0.4, 3, true);
      if (typeof addText === 'function') addText(e.x, e.y - (e.r || 15) - 22, '❖ PRISM NULLIFIED!', '#a855f7', 13);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shield');
      return 0;
    }
  }

  // 26.0 Geometric Crossfire Pincer Evaluation & Phase-Splitter Counter
  let cfPinRes = null;
  if (typeof processCrossfirePinning === 'function' && !e.dead && (!opts || (!opts.isReaction && !opts.isGridSpillover && !opts.isCorpseChain && !opts.noShrapnel))) {
    cfPinRes = processCrossfirePinning(e, src, a, opts);
    if (cfPinRes) {
      a = cfPinRes.dmg;
      if (cfPinRes.splitTriggered) return 0;
    }
  }

  // 27.0 Synchronous Harmonic Chord Volley (<= 0.18s cross-archetype strike)
  if (typeof processSynchronousChord === 'function' && !e.dead && (!opts || (!opts.isReaction && !opts.isGridSpillover && !opts.isCorpseChain && !opts.isDebrisShot && !opts.isChordSecondary && !opts.noShrapnel))) {
    a = processSynchronousChord(e, src, a, opts);
  }

  // 29.0 Quantum Syndicate Echo-Leech Elemental Barrier Mitigation
  if (e.isEchoLeech && e.immuneElem && e.immuneElem === type && e.shield > 0) {
    a *= 0.30;
    if (Math.random() < 0.35 && typeof addText === 'function') addText(e.x, e.y - (e.r || 14) - 18, 'ECHO SIPHON -70%', '#38bdf8', 11);
  }

  // 20.0 Epigenetic Swarm Adaptive Gene Mutations & Tracking
  if (G && G.epigeneticSwarm) {
    const swType = (type === 'kinetic' || type === 'phys') ? 'phys' : ((type === 'tesla' || type === 'energy') ? 'energy' : type);
    G.epigeneticSwarm.damageVector[swType] = (G.epigeneticSwarm.damageVector[swType] || 0) + a;

    if (G.epigeneticSwarm.activeMutations.includes('anti_cryo') && type === 'cryo') {
      e.armor = Math.min(0.85, (e.armor || 0.2) + 0.75);
      e.slowT = 0; e.freezeT = 0;
      if (G.enemies) {
        for (const ally of G.enemies) {
          if (ally !== e && !ally.dead && Math.hypot(ally.x - e.x, ally.y - e.y) <= 80) {
            ally.speedBoostT = 3.0;
          }
        }
      }
    }
    if (G.epigeneticSwarm.activeMutations.includes('faraday') && (type === 'tesla' || type === 'energy')) {
      if (G.enemies) {
        for (const ally of G.enemies) {
          if (!ally.dead && Math.hypot(ally.x - e.x, ally.y - e.y) <= 90) {
            ally.shield = Math.min((ally.maxHp || 400) * 0.5, (ally.shield || 0) + 40);
          }
        }
      }
      return 0;
    }
    if (G.epigeneticSwarm.activeMutations.includes('chitin') && (type === 'phys' || type === 'kinetic')) {
      a *= 0.35;
      if (Math.random() < 0.25 && typeof burst === 'function') {
        burst(e.x, e.y, 6, '#94a3b8', 60, 0.25, 2, false);
      }
    }
  }

  // 20.0 Chrono-Topological Space-Fold Railgun Piercing Echo
  if (src && src.type === 'rail' && !opts.isEcho && G && G.spatialFolds && G.spatialFolds.length > 0) {
    for (const fold of G.spatialFolds) {
      if (!fold.active) continue;
      if (Math.hypot(e.x - fold.ptA.x, e.y - fold.ptA.y) <= 45) {
        const mult = typeof SPACE_FOLD_CONFIG !== 'undefined' ? SPACE_FOLD_CONFIG.penetrationMult : 4;
        dealDamage(e, a * mult, type, src, { isEcho: true, noReaction: true });
        if (typeof addText === 'function') addText(fold.ptB.x, fold.ptB.y - 20, 'FOLD PIERCING x' + mult + '!', '#38bdf8', 14);
        break;
      }
    }
  }

  // 15.0 DNTM Chameleon Carapace Reflection
  if (e.chameleonReflect && G && G.dntm && G.dntm.dominantElement === type) {
    a *= 0.60;
    if (Math.random() < 0.40) {
      burst(e.x, e.y, 8, '#f43f5e', 90, 0.35, 2.5, true);
      addText(e.x, e.y - 18, 'REFLECTED!', '#f43f5e', 11);
    }
  }

  // 16.0 Adaptive Entropy: Phenotypic Armor Reductions
  if (G && G.entropy && G.entropy.activeMutations) {
    if (G.entropy.activeMutations.includes('phys') && (type === 'phys' || type === 'kinetic') && a < 45) {
      a *= 0.20;
      if (Math.random() < 0.3) burst(e.x, e.y, 4, '#94a3b8', 50, 0.2, 1.5, true);
    } else if (G.entropy.activeMutations.includes('energy') && (type === 'energy' || type === 'tesla')) {
      e.speedBoostT = 2.0;
      a *= 0.60;
    }
  }

  // 16.0 Prismatic Cross-Tech 3-Element Detonation
  if (G && G.time !== undefined) {
    e.recentElements = e.recentElements || {};
    const baseType = (type === 'phys' || type === 'kinetic') ? 'phys' : (type === 'laser' || type === 'tesla') ? 'energy' : type;
    e.recentElements[baseType] = G.time;
    let distinctCount = 0;
    for (const elemKey in e.recentElements) {
      if (G.time - e.recentElements[elemKey] <= 2.5) distinctCount++;
    }
    if (distinctCount >= 3 && (!e.prismaticCd || G.time - e.prismaticCd > 1.5)) {
      e.prismaticCd = G.time;
      if (typeof triggerPrismaticDetonation === 'function') {
        a = triggerPrismaticDetonation(e, a);
      }
    }
  }

  // 16.0 Thermal Shock Shatter (Cryo + heavy Phys kinetic strike)
  if (e.slowT > 0 && (type === 'phys' || type === 'kinetic') && a >= 50 && (!e.thermalShockCd || e.thermalShockCd <= 0)) {
    if (typeof triggerThermalShockShatter === 'function') {
      a = triggerThermalShockShatter(e, a, type);
    }
  }

  // 12.0 Harmonic Lattice Singularity Stasis
  if (G && G.harmonicLattices && G.harmonicLattices.length > 0 && typeof pointInTriangle === 'function') {
    for (const lat of G.harmonicLattices) {
      if (lat.id === 'singularity' && pointInTriangle(e.x, e.y, lat.p1.x, lat.p1.y, lat.p2.x, lat.p2.y, lat.p3.x, lat.p3.y)) {
        if (e.shield > 0) e.shield = 0; // Strip 100% shields in singularity
        a *= 1.25;
        break;
      }
    }
  }

  // 12.0 Tactical Profiler Tracking
  if (G && G.tacticalProfile) {
    if (type === 'phys') G.tacticalProfile.physDmg = (G.tacticalProfile.physDmg || 0) + a;
    else if (type === 'energy' || type === 'plasma') G.tacticalProfile.energyDmg = (G.tacticalProfile.energyDmg || 0) + a;
    else if (type === 'cryo') G.tacticalProfile.cryoDmg = (G.tacticalProfile.cryoDmg || 0) + a;
  }

  // 9.0 Symbiotic Parasite Protection & Snipe
  if (e.hasParasite) {
    e.slowT = 0; e.slowAmt = 0; e.stunT = 0;
    if ((src && src.type === 'rail') || a >= 200) {
      e.hasParasite = false;
      burst(e.x, e.y - 12, 12, '#84cc16', 90, 0.4, 3, true);
      addText(e.x, e.y - e.r - 24, 'PARASITE PURGED!', '#84cc16', 13);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('spore_burst');
    }
  }

  // 9.0 Nemesis Commander Hard-Counter Armor (-50% against countered damage type)
  if (e.isNemesis && e.counterType === type) {
    a *= 0.50;
    burst(e.x, e.y, 6, '#a855f7', 70, 0.3, 2, false);
    if (Math.random() < 0.25) addText(e.x, e.y - e.r - 22, 'NEMESIS RESIST -50%', '#a855f7', 12);
  }

  // 9.0 Subterranean Sapper underground damage reduction (-75% vs direct fire/non-seismic)
  if (e.burrowed) {
    const isSeismic = (opts && opts.isSeismic) || (src && src.type === 'plasma') || (src && src.megaType === 'mantle_bore');
    if (!isSeismic) {
      a *= 0.25;
      burst(e.x, e.y, 3, '#78350f', 40, 0.2, 1.5, false);
      if (Math.random() < 0.2) addText(e.x, e.y - 15, 'UNDERGROUND RESIST -75%', '#b45309', 10);
    }
  }

  // 9.0 Chaff Cloud Skimmer Projectile & Energy Mitigation (Skimmer aura or lingering Chaff Cloud hazard)
  if ((type === 'phys' || type === 'energy') && G) {
    const nearSkimmer = G.enemies && G.enemies.some(s => !s.dead && s.type === 'chaff_skimmer' && Math.hypot(s.x - e.x, s.y - e.y) <= 100);
    const inChaffCloud = G.hazards && G.hazards.some(h => h.type === 'chaff_cloud' && Math.hypot(h.x - e.x, h.y - e.y) <= h.r + e.r);
    if (nearSkimmer || inChaffCloud) {
      a *= 0.50;
      burst(e.x, e.y, 4, '#94a3b8', 50, 0.25, 2, false);
      if (Math.random() < 0.2) addText(e.x, e.y - 14, 'CHAFF DEFLECTION -50%', '#cbd5e1', 11);
    }
  }

  // 9.0 Nemesis Neural Core Chip Armor Shred
  if (src && src.chips && src.chips.includes('nemesis_neural_core') && e.armor > 0) {
    e.shred = Math.min(e.armor, (e.shred || 0) + e.armor * 0.30);
  }

  // Reactive Hivemind Counter-Traits (4.0)
  if (e.counterTrait === 'reflective' && type === 'phys' && Math.random() < 0.25) {
    burst(e.x, e.y, 6, '#f43f5e', 80, 0.3, 2, true);
    addText(e.x, e.y - e.r - 18, 'REFLECTED!', '#f43f5e', 12);
    return 0;
  }
  if (e.counterTrait === 'carbon_weave' && (type === 'energy' || type === 'plasma')) {
    a *= 0.50;
    burst(e.x, e.y, 4, '#38bdf8', 60, 0.25, 2, true);
  }
  if (e.counterTrait === 'insulated' && type === 'cryo') {
    e.slowT = 0; e.slowAmt = 0; e.freezeT = 0;
    a *= 0.35;
    burst(e.x, e.y, 4, '#f97316', 70, 0.25, 2, false);
  }

  // 8.0 Multi-Part Titan Boss Carapace Mitigation & Stagger
  if (e.parts && e.parts.carapace && !e.parts.carapace.broken) {
    if (typeof damageBossPart === 'function') damageBossPart(e, 'carapace', a * 0.5, type, src);
    a *= 0.20; // 80% reduction to main body
  } else if (e.staggerT > 0) {
    a *= 1.50; // Staggered damage amplification
  }

  // 8.0 Biochemical Gene-Splicing Effects
  if (G && G.geneSplices) {
    if (G.geneSplices.healer_leech && e.armor > 0) {
      e.shred = Math.min(e.armor, (e.shred || 0) + e.armor * 0.20);
    }
    if (G.geneSplices.chrono_slip && Math.random() < 0.15) {
      e.d = Math.max(0, e.d - 50);
      burst(e.x, e.y, 8, '#818cf8', 80, 0.3, 2, true);
      addText(e.x, e.y - e.r - 20, 'TACHYON SLIP', '#818cf8', 11);
    }
  }

  // 8.0 Kinetic Logistics Belt Pierce & Plasma Explosion Buffs
  if (src && src.kineticAmmoBuff && type === 'phys') {
    a *= 1.35;
  }

  // Hive Mutation: Chitin Armor Plating (deflects first 4 physical hits)
  if (e.chitinHits > 0 && type === 'phys') {
    e.chitinHits--;
    burst(e.x, e.y, 4, '#fb7185', 65, 0.25, 2.5, false);
    addText(e.x, e.y - e.r - 18, 'CHITIN DEFLECT (' + e.chitinHits + ')', '#fb7185', 11);
    return 0;
  }

  // 5.0 Titan Boss Goliath: Line-of-sight blockage by Seismic Pillars
  if (G && G.seismicPillars && G.seismicPillars.length > 0 && src && type !== 'cryo' && typeof distToSeg === 'function') {
    for (const p of G.seismicPillars) {
      if (p.hp > 0 && distToSeg(p.x, p.y, src.x, src.y, e.x, e.y) <= (p.r || 24)) {
        p.hp -= Math.min(p.hp, a);
        burst(p.x, p.y, 6, '#78716c', 60, 0.25, 2, false);
        addText(p.x, p.y - 20, 'SEISMIC BLOCK', '#a8a29e', 11);
        if (p.hp <= 0) {
          burst(p.x, p.y, 22, '#d6d3d1', 140, 0.5, 4, true);
          shake(5);
          addText(p.x, p.y - 25, 'PILLAR COLLAPSED', '#f59e0b', 13);
        }
        return 0; // intercepted by stone pillar
      }
    }
  }

  // 5.0 Tactical Matrix Protocol: Sabot Armor-Piercing (+20% shred & +15% phys dmg)
  if (hasMatrixProtocol('sabot_pierce')) {
    if (e.armor > 0) e.shred = Math.min(e.armor, (e.shred || 0) + e.armor * 0.20);
    if (type === 'phys') a *= 1.15;
  }

  // 5.0 Tactical Matrix Protocol: Apex Executioner (<15% HP executed)
  if (hasMatrixProtocol('execution_protocol') && e.type !== 'boss' && !e.dead) {
    if ((e.hp / e.maxHp) <= 0.15) {
      a = e.hp + 999;
      burst(e.x, e.y, 14, '#ef4444', 130, 0.4, 3, true);
      addText(e.x, e.y - e.r - 20, 'APEX EXECUTION!', '#ef4444', 14);
    }
  }

  // Hive Mutation: Cryo-Thermal Insulation (Adrenaline speed surge on cold)
  if (e.insulation && (type === 'cryo' || (src && src.type === 'cryo'))) {
    if (e.stunT <= 0 && (!e.speedBoostT || e.speedBoostT <= 0)) {
      e.speedBoostT = 1.5;
      burst(e.x, e.y, 4, '#38bdf8', 60, 0.25, 2, false);
      if (Math.random() < 0.25) addText(e.x, e.y - e.r - 16, 'ADRENALINE', '#38bdf8', 11);
    }
  }

  // Commander Doctrine: Spec-Ops Infiltrator (Revealed stealth take 2.5x dmg)
  if (G && G.doctrine === 'infiltrator' && e.type === 'stealth' && e.revealT > 0) {
    a *= 2.5;
  }

  if (type === 'phys') {
    let effArmor = Math.max(0, (e.armor || 0) - (e.shred || 0));
    if (typeof isInSteamPocket === 'function' && isInSteamPocket(e.x, e.y)) {
      const shBonus = (typeof getAlchemicalCfg === 'function') ? getAlchemicalCfg().heatSiphon.steamShredBonus : 0.18;
      e.shred = Math.min(e.armor || 0, (e.shred || 0) + shBonus);
      effArmor = Math.max(0, effArmor - shBonus);
    }
    // Commander Skill: AP Sabot Rounds ignores 75% armor
    if (G && G.sabotRoundsT > 0) effArmor *= 0.25;
    if (src && src.type === 'gatling' && hasPerk('depleted_uranium')) effArmor = Math.max(0, effArmor - 0.25);
    if (typeof isRearFlankHit === 'function' && isRearFlankHit(e, opts)) {
      const fCfg = (typeof getVindicatorCfg === 'function') ? getVindicatorCfg().flank : { armorBypass: 0.50 };
      effArmor *= (1 - (fCfg.armorBypass !== undefined ? fCfg.armorBypass : 0.50));
      opts._flankArmorBypassed = true;
    }
    if (opts && opts.isSympatheticMine) {
      effArmor = 0;
    } else if (typeof previewTrackLockStacks === 'function') {
      const lockSt = previewTrackLockStacks(e, src, opts);
      if (lockSt > 0) {
        const piercePer = (typeof getConjunctionCfg === 'function') ? (getConjunctionCfg().tracking.armorPiercePerStack || 0.15) : 0.15;
        effArmor *= Math.max(0, 1 - piercePer * lockSt);
        opts._trackLockArmorPierced = true;
      }
    }
    a *= (1 - effArmor);
  }
  if (e.brittleT > 0) a *= 1 + (e.brittle || 0.35);
  if (hasPerk('titan_hunter') && (e.type === 'boss' || e.type === 'brute' || e.type === 'carrier')) a *= 1.30;
  if (G.mutator && G.mutator.id === 'ion_storm' && (type === 'energy' || (src && src.type === 'tesla'))) a *= 1.25;
  // Natural Counter Dynamics: Shields deflect kinetic (-25%), conducted by energy (+35%)
  if (e.shield > 0) {
    if (type === 'phys') a *= 0.75;
    else if (type === 'energy' || (src && src.type === 'tesla')) a *= 1.35;
    if (opts.shieldMult) a *= opts.shieldMult;
  }
  if (G.mutator && G.mutator.id === 'solar_flare' && (type === 'energy' || type === 'plasma' || (src && (src.type === 'tesla' || src.type === 'plasma')))) a *= 1.35;

  // Sector Climates:
  if (G && G.sector === 'abyss' && (type === 'cryo' || e.brittleT > 0)) {
    a *= 1.5; // Frozen Slipstream: +50% brittle/cryo damage
  }
  if (G && G.sector === 'abyssal' && (type === 'energy' || (src && src.type === 'tesla'))) {
    a *= 1.25; // Depth water conductivity: +25% energy damage
  }
  if (G && G.sector === 'skyspire' && (type === 'phys' || (src && (src.type === 'gatling' || src.type === 'rail'))) && e.type !== 'boss' && Math.random() < 0.20) {
    e.dead = true; e.hp = 0;
    burst(e.x, e.y, 16, '#818cf8', 120, 0.5, 3, true);
    addText(e.x, e.y - 15, 'VOID DROP!', '#818cf8', 13);
    G.score += e.reward * 10; G.gold += e.reward; G.kills++;
    return a;
  }
  if (G && G.sector === 'cryovault' && (e.stunT > 0 || e.freezeT > 0) && (type === 'phys' || type === 'kinetic')) {
    a *= 1.20;
  }

  // 28.0 Exclusive Sector Unique Monster Combat Traits
  if (e.type === 'slag_forger' && type === 'plasma' && opts.noReaction) a *= 0.25;
  if (e.type === 'cryo_wraith' && type === 'cryo') { e.slowT = 0; e.slowAmt = 0; e.freezeT = 0; e.stunT = 0; }
  if (e.type === 'magma_elemental') {
    if (type === 'cryo') a *= 1.45;
    else if (type === 'plasma') { e.speedBoostT = Math.max(e.speedBoostT || 0, 2.5); e.speedBoost = 1.40; }
  }
  if (e.type === 'permafrost_titan' && e.brittleT > 0) a *= 1.60;
  if (e.type === 'mirror_sentinel' && !opts.crit && !opts.isPrismBounce && (!e.mirrorCd || e.mirrorCd <= 0)) {
    e.mirrorCd = 3.0;
    e.maxShield = Math.max(e.maxShield || 0, 120);
    e.shield = Math.min(e.maxShield, (e.shield || 0) + 45);
    a *= 0.25;
  }
  if (e.type === 'rift_conduit' && src && typeof src === 'object' && Math.hypot((src.x || 0) - e.x, (src.y || 0) - e.y) > 220 && Math.random() < 0.20) {
    if (typeof addText === 'function') addText(e.x, e.y - 16, 'RIFT EVADE', '#c084fc', 11);
    return 0;
  }
  if (e.type === 'briar_behemoth' && (type === 'plasma' || type === 'cryo')) {
    e.scorchedT = Math.max(e.scorchedT || 0, 3.5);
  }
  if (e.type === 'void_stalker' && !(e.stunT > 0)) {
    e.stalkHits = (e.stalkHits || 0) + 1;
    if (e.stalkHits >= 4 && (!e.blinkCd || e.blinkCd <= 0)) {
      e.stalkHits = 0;
      e.blinkCd = 2.5;
      if (typeof e.d === 'number' && e.d >= 0) e.d += 38;
      else e.x += 38;
      if (typeof addText === 'function') addText(e.x, e.y - 18, 'VOID BLINK', '#818cf8', 11);
    }
  }
  if (e.type === 'obsidian_warden') {
    if (e.lastAdaptedElem === type && !opts.isPrismBounce && (e.shred || 0) < 0.15) a *= 0.65;
    else e.lastAdaptedElem = type;
  }

  // Commander Skill: Market Liquidation (100% crit chance)
  if (G && G.liquidationT > 0) opts.crit = true;

  // Named Titan Boss: Goliath Excavator rear weak point
  if (e.titanId === 'goliath' && opts.fromAngle !== undefined) {
    const diff = Math.abs(angDiff(opts.fromAngle, e.ang));
    if (diff < Math.PI * 0.45) {
      a *= 2.0;
      opts.crit = true;
      burst(e.x, e.y, 10, '#f59e0b', 140, 0.4, 3.5, true);
      addText(e.x, e.y - e.r - 28, 'REAR WEAK POINT x2!', '#f59e0b', 15);
    }
  }

  // Modular Chip: Executioner Nanites
  if (src && src.chips && src.chips.includes('executioner_nanites') && e.type !== 'boss') {
    if ((e.hp / e.maxHp) <= 0.30 && Math.random() < 0.08) {
      a = e.hp + 999;
      burst(e.x, e.y, 14, '#f43f5e', 140, 0.4, 3, true);
      addText(e.x, e.y - e.r - 18, 'NANITE EXECUTE!', '#f43f5e', 14);
    }
  }

  // Adaptive Threat: Kinetic Deflector (-50% physical damage)
  if (e.threat === 'deflector' && type === 'phys') {
    a *= 0.5;
    burst(e.x, e.y, 3, '#94a3b8', 45, 0.2, 2, false);
    if (Math.random() < 0.2) addText(e.x, e.y - e.r - 18, 'DEFLECT -50%', '#94a3b8', 11);
  }

  // 10.0 Enigma Boss Polarity Mechanics
  if (e.type === 'boss' && G && G.enigmaPolarity && typeof ENIGMA_BOSS_CONFIG !== 'undefined') {
    const curPol = ENIGMA_BOSS_CONFIG[G.enigmaPolarity];
    if (curPol) {
      if (type === curPol.absorbs) {
        e.hp = Math.min(e.maxHp, e.hp + a * 1.5);
        burst(e.x, e.y, 8, '#22c55e', 80, 0.3, 2.5, false);
        addText(e.x, e.y - e.r - 20, '+' + Math.round(a * 1.5) + ' ABSORBED!', '#22c55e', 14);
        return 0;
      } else if (type === curPol.vulnerable) {
        a *= 2.0;
        opts.crit = true;
        burst(e.x, e.y, 10, curPol.color, 110, 0.4, 3, true);
        addText(e.x, e.y - e.r - 20, 'VULNERABILITY 200%!', curPol.color, 14);
      }
    }
  }

  // 10.0 Crucible Gambits: Thermodynamic Meltdown
  if (G && G.activeGambit === 'meltdown') {
    opts.crit = true;
    a *= 1.5;
  }

  // 10.0 Crucible Gambits: Void Tithe (Megastructure 4x damage)
  if (G && G.activeGambit === 'void_tithe' && src && src.type && (src.type === 'ion_uplink' || src.type === 'drone_carrier' || src.type === 'tectonic_siphon')) {
    a *= 4.0;
  }

  // 10.0 Pandora Relics: The Glass Monolith
  if (G && G.pandoraRelics && G.pandoraRelics.glass_monolith) {
    a *= 1.80;
  }

  // 11.0 Rule Bending Relics: Quantum Power Reroute
  if (G && G.ruleRelics && G.ruleRelics.quantum_reroute) {
    const pStatus = (typeof getGridPowerStatus === 'function') ? getGridPowerStatus() : { used: 0, capacity: 60 };
    const bonus = 1 + ((pStatus.capacity || 60) / 10) * 0.15;
    a *= bonus;
  }

  // 11.0 Chimera Tower Prefixes
  if (src && src.chimeraPrefix) {
    if (src.chimeraPrefix === 'glacial') {
      if (e.slowT > 0) a *= 1.20;
      e.slowT = Math.max(e.slowT || 0, 2.5);
      e.slowAmt = Math.max(e.slowAmt || 0, 0.35);
      burst(e.x, e.y, 6, '#38bdf8', 60, 0.25, 2, false);
    } else if (src.chimeraPrefix === 'thermobaric') {
      a *= 1.25;
      burst(e.x, e.y, 12, '#f97316', 80, 0.35, 3, false);
    } else if (src.chimeraPrefix === 'singularity') {
      if (Math.random() < 0.20 && G.enemies) {
        burst(e.x, e.y, 14, '#a855f7', 90, 0.4, 3, true);
        for (const o of G.enemies) {
          if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 90) {
            o.x = (o.x + e.x) / 2; o.y = (o.y + e.y) / 2;
          }
        }
      }
    } else if (src.chimeraPrefix === 'vanguard') {
      a *= 1.20;
    } else if (src.chimeraPrefix === 'hyper_thermal') {
      a *= 1.15;
    }
  }

  // 11.0 Chimera Tower Suffixes
  if (src && src.chimeraSuffix) {
    if (src.chimeraSuffix === 'of_execution' && e.maxHp && (e.hp / e.maxHp <= 0.30)) {
      a *= 2.20;
      opts.crit = true;
      addText(e.x, e.y - e.r - 20, 'EXECUTION 220%!', '#c084fc', 13);
    } else if (src.chimeraSuffix === 'of_midas') {
      src.midasHitCount = (src.midasHitCount || 0) + 1;
      if (src.midasHitCount >= 4) {
        src.midasHitCount = 0;
        G.gold = (G.gold || 0) + 3;
        addText(e.x, e.y - e.r - 16, '+3G', '#eab308', 11);
      }
    } else if (src.chimeraSuffix === 'of_superconductor' && !opts.isChain && G.enemies) {
      let chainCount = 0;
      for (const o of G.enemies) {
        if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 100) {
          chainCount++;
          addFx('tracer', e.x, e.y, o.x, o.y, 0.1, '#818cf8', 2);
          dealDamage(o, Math.round(a * 0.5), 'energy', src, { isChain: true });
          if (chainCount >= 3) break;
        }
      }
    }
  }

  // 11.0 Adaptive Nemesis Genome Trait Defenses
  if (G && G.nemesisGenome) {
    if (G.nemesisGenome === 'kinetic_dissipation') {
      if (type === 'phys') {
        a *= 0.40; // -60% ballistic
        burst(e.x, e.y, 5, '#94a3b8', 50, 0.25, 2, false);
      } else if (type === 'energy' || type === 'plasma') {
        a *= 2.50; // +150% energy vulnerability
        burst(e.x, e.y, 8, '#c084fc', 80, 0.3, 2.5, true);
      }
    } else if (G.nemesisGenome === 'cryo_metabolic') {
      if (type === 'cryo') {
        e.slowT = 0; e.slowAmt = 0;
        e.speedBoostT = 3.0; e.speedBoost = 1.5;
        addText(e.x, e.y - e.r - 18, 'CRYO SURGE +50% SPD!', '#38bdf8', 12);
        return 0;
      }
    }
  }

  // 6.0 Chrono-Horror Void Immunity (Physical damage phased into void)
  if (e.isParadoxHorror && type === 'phys') {
    burst(e.x, e.y, 4, '#c084fc', 60, 0.25, 2, false);
    addText(e.x, e.y - e.r - 16, 'VOID IMMUNE', '#c084fc', 11);
    return 0;
  }

  // 6.0 Modular Chip: Forbidden Singularity Core
  if (src && src.chips && src.chips.includes('quantum_singularity_chip') && e.type !== 'boss') {
    if (Math.random() < 0.20) {
      a += e.maxHp * 0.40;
      burst(e.x, e.y, 16, '#c084fc', 120, 0.4, 3.5, true);
      addRing(e.x, e.y, 6, 50, 0.4, '#c084fc', 3);
      addText(e.x, e.y - e.r - 20, 'SINGULARITY COLLAPSE!', '#c084fc', 13);
    }
  }

  // 7.0 Exotic Relic: Tungsten Ricochet Core
  if (hasRelic('tungsten_ricochet') && src && !opts.isRicochet && G.enemies.length > 1) {
    let ricCount = 0;
    for (const o of G.enemies) {
      if (o.dead || o === e) continue;
      if (Math.hypot(o.x - e.x, o.y - e.y) <= 130) {
        ricCount++;
        addFx('tracer', e.x, e.y, o.x, o.y, 0.12, '#38bdf8', 2);
        burst(o.x, o.y, 4, '#38bdf8', 80, 0.25, 2, true);
        dealDamage(o, a * 0.70, type, src, { isRicochet: true, noReaction: true });
        if (ricCount >= 2) break;
      }
    }
  }

  // Champion Affix: Anti-Projectile Dome
  const inDome = e.affix === 'dome' || G.enemies.some(o => !o.dead && o.affix === 'dome' && (o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= 40 * 40);
  if (inDome && (type === 'phys' || (src && src.type === 'rail'))) {
    a *= 0.6;
    burst(e.x, e.y, 3, '#38bdf8', 50, 0.25, 2, true);
  }

  // Elemental Combos & Reactions (Fase 1)
  let reactionTriggered = false;
  if (!opts.noReaction && !opts.isReaction) {
    // 1. Thermal Shockwave (Cryo + Plasma)
    if (type === 'plasma' && (e.slowT > 0 || e.stunT > 0)) {
      reactionTriggered = true;
      e.slowT = 0; e.slowAmt = 0; e.stunT = 0;
      a *= 2.5;
      if (e.armor > 0) e.shred = Math.min(e.armor, e.shred + e.armor * 0.5);
      addRing(e.x, e.y, 8, 75, 0.45, '#38bdf8', 4);
      burst(e.x, e.y, 16, '#38bdf8', 120, 0.5, 3.5, true);
      addText(e.x, e.y - e.r - 26, 'THERMAL SHOCK', '#38bdf8', 14);
      Sfx.play('shockwave');
      for (const o of G.enemies) {
        if (o.dead || o === e) continue;
        if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= (75 + o.r) ** 2) {
          dealDamage(o, a * 0.4, 'plasma', src, { isReaction: true, noReaction: true });
        }
      }
      // 25.0 Thermobaric Piston Impulse on extreme temperature clash
      if (!opts.isImpulse && typeof triggerThermobaricImpulse === 'function') {
        const shockChain = appendChainStep(opts.chain, 'thermal_shock');
        triggerThermobaricImpulse(e.x, e.y, src, shockChain);
      }
      if (G && G.entropy && G.entropy.directive && G.entropy.directive.id === 'directive_thermal_shock') {
        G.entropy.directive.progress = (G.entropy.directive.progress || 0) + 1;
        if (G.entropy.directive.progress >= G.entropy.directive.targetCount) {
          resolveDirectiveReward();
        }
      }
    }

    // 25.0 Reverse Thermal Clash (Cryo hitting active Thermite burn -> Steam Expansion Piston)
    if (type === 'cryo' && e.thermiteT > 0 && !opts.isImpulse && typeof triggerThermobaricImpulse === 'function') {
      reactionTriggered = true;
      e.thermiteT = 0;
      const steamChain = appendChainStep(opts.chain, 'cryo_steam_piston');
      triggerThermobaricImpulse(e.x, e.y, src, steamChain);
    }

    // 2. Electrolytic Detonation (Acid + Tesla)
    if ((type === 'energy' || (src && src.type === 'tesla')) && e.acidT > 0) {
      reactionTriggered = true;
      e.acidT = 0;
      addRing(e.x, e.y, 6, 65, 0.4, '#a3e635', 3);
      burst(e.x, e.y, 10, '#a3e635', 100, 0.4, 2.5, false);
      addText(e.x, e.y - e.r - 26, 'ELECTROLYTIC', '#a3e635', 14);
      Sfx.play('reaction');
      for (const o of G.enemies) {
        if (o.dead || o === e || !(o.acidT > 0)) continue;
        o.acidT = 0;
        addBolt(e.x, e.y, o.x, o.y, '#a3e635');
        burst(o.x, o.y, 6, '#a3e635', 90, 0.35, 2.5, false);
        addText(o.x, o.y - o.r - 16, 'CONDUCTED', '#a3e635', 12);
        dealDamage(o, a * 1.15, 'energy', src, { isReaction: true, noReaction: true });
      }
    }

    // 3. Thermite Incineration (Bleed + Radiation/Plasma)
    if ((type === 'plasma' || (src && src.type === 'plasma')) && e.bleedT > 0) {
      reactionTriggered = true;
      e.bleedT = 0;
      e.thermiteT = 3.0;
      e.thermiteDps = Math.max(e.thermiteDps || 0, e.maxHp * 0.035, 24);
      burst(e.x, e.y, 14, '#f97316', 130, 0.5, 3.5, false);
      addText(e.x, e.y - e.r - 26, 'THERMITE BURN', '#f97316', 14);
      Sfx.play('reaction');
    }

    // 4. Superconductor Surge (Cryo + Tesla)
    if (src && src.type === 'tesla' && (e.slowT > 0 || e.stunT > 0)) {
      reactionTriggered = true;
      a *= 2.0;
      opts.crit = true;
      if (e.type !== 'boss') e.stunT = Math.max(e.stunT * 2, 1.2);
      else e.stunT = Math.max(e.stunT, 0.4);
      addRing(e.x, e.y, 8, 55, 0.4, '#fde047', 4);
      burst(e.x, e.y, 10, '#fef08a', 120, 0.4, 3, true);
      addText(e.x, e.y - e.r - 28, 'SUPERCONDUCTOR', '#fde047', 14);
      Sfx.play('reaction');
    }
  }

  // Commander Doctrine: Quantum Architect (+40% reaction damage)
  if (reactionTriggered && G && G.doctrine === 'architect') {
    a *= 1.40;
  }

  // Modular Chip: Feedback Chrono (Reactions reduce cooldowns by 0.5s)
  if (reactionTriggered && src && src.chips && src.chips.includes('feedback_chrono')) {
    for (const k in G.skills) {
      if (G.skills[k] && G.skills[k].cd > 0) {
        G.skills[k].cd = Math.max(0, G.skills[k].cd - 0.5);
      }
    }
    burst(src.x, src.y, 6, '#34d399', 60, 0.3, 2, true);
  }

  // Commander Doctrine: Siege Vanguard (Shrapnel Cascade on physical crits)
  if (G && G.doctrine === 'vanguard' && type === 'phys' && opts.crit && !opts.noShrapnel && src && (src.type === 'gatling' || src.type === 'rail')) {
    burst(e.x, e.y, 8, '#f59e0b', 110, 0.35, 2.5, true);
    for (const o of G.enemies) {
      if (o.dead || o === e) continue;
      if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= 48 * 48) {
        dealDamage(o, a * 0.35, 'phys', src, { noShrapnel: true, noReaction: true });
      }
    }
  }
  // 23.0 Phoenix Protocol: Scarred Bastion Crit Damage Bonus (+25%)
  if (opts.crit && G && G.phoenix && G.phoenix.scarredBastion) {
    a *= (1.0 + (typeof PHOENIX_CONFIG !== 'undefined' ? PHOENIX_CONFIG.standoff.scarredCritBonus : 0.25));
  }
  // 32.0 Targeting Pincer Inversion (First x Last/Strong) & Range-Rim Sweet Spot
  if (typeof processTargetingPincer === 'function' && src && !opts.isReaction && !opts.isSupernova) {
    a = processTargetingPincer(e, src, a, opts);
  }
  if (typeof checkPerimeterSweetSpot === 'function' && src && !opts.isReaction && !opts.isSupernova) {
    a = checkPerimeterSweetSpot(e, src, a, opts);
  }
  // 33.0 Grid Surplus Overvolted Bolt & Continuum Syndicate Counter-Cracks
  if (typeof applyGridOvervoltOnHit === 'function' && src && !opts.isReaction && !opts.isSupernova) {
    a = applyGridOvervoltOnHit(e, src, a, type, opts);
  }
  // 34.0 Cross-Road Pinch Aperture, Aero-Shear Drag & Sub-Armor Hollow Fracture
  if (typeof processPinchApertureHit === 'function' && src && !opts.isReaction && !opts.isSupernova && !opts.isSnapEcho) {
    a = processPinchApertureHit(e, src, a, type, opts);
  }
  if (typeof processAeroShearDrag === 'function' && !opts.isReaction && !opts.isSupernova) {
    a = processAeroShearDrag(e, src, a, type, opts);
  }
  if (typeof applySubArmorFracture === 'function' && !opts.isReaction && !opts.isSupernova) {
    a = applySubArmorFracture(e, src, a, type, opts);
  }
  // 35.0 Spotter-Apex Tier Ladder (T0 -> T2) & Bastion Leech Counter
  if (typeof processTierLadderHit === 'function' && src && !opts.isReaction && !opts.isSupernova) {
    a = processTierLadderHit(e, src, a, opts);
  }
  // 36.0 Branch Polarity Dipole (A x B), Exposed Ambush & Crowd Density Compression
  if (typeof processBranchDipoleHit === 'function' && src && !opts.isReaction && !opts.isSupernova && !opts.isDipoleSplash) {
    a = processBranchDipoleHit(e, src, a, type, opts);
  }
  if (typeof processStealthAmbush === 'function' && src && !opts.isReaction && !opts.isSupernova) {
    a = processStealthAmbush(e, src, a, opts);
  }
  if (typeof processCrowdCompression === 'function' && src && !opts.isReaction && !opts.isSupernova && !opts.isCrowdShock) {
    processCrowdCompression(e, src, a, type, opts);
  }
  // 37.0 Universal Rear-Arc Flank Weakpoint & Grid Frequency Resonance
  if (typeof processFlankWeakpoint === 'function') {
    a = processFlankWeakpoint(e, src, a, type, opts);
  }
  if (typeof applyGridFreqResonance === 'function' && src && !opts.isReaction && !opts.isSupernova) {
    a = applyGridFreqResonance(e, src, a, type, opts);
  }
  // 38.0 Track-Lock Tunneling, Whip-Snap Switch, 5th-Shot Cadence Modifiers & Conjunction Saboteur AI
  if (typeof processConjunctionHit === 'function' && !opts.isSupernova) {
    a = processConjunctionHit(e, src, a, type, opts);
  }
  // 39.0 Thermoelectric Sovereign: Flash Vent Shot, Chrono-Rift Amp & Sovereign AI Counters
  if (typeof processSovereignHit === 'function' && !opts.isSupernova) {
    a = processSovereignHit(e, src, a, type, opts);
  }
  // 40.0 Aether Conductor: Weather/Soil Catalysis, Pheromone Flares, Orbital Precision & Aether AI Counters
  if (typeof processAetherHit === 'function' && !opts.isSupernova) {
    a = processAetherHit(e, src, a, type, opts);
  }
  // 41.0 Continuum Warden: Zero-G Ballistics, Cloud/Fold/Parry Synergy & Warden AI Counters
  if (typeof processWardenHit === 'function' && !opts.isSupernova) {
    a = processWardenHit(e, src, a, type, opts);
  }
  // 31.0 Aegis Barrier Crit Mitigation vs Tri-Lattice +18% Crit Amplification
  if (e.aegisBarrierT > 0 && opts.crit) {
    opts.crit = false;
    a *= 0.65;
    if (typeof addText === 'function' && Math.random() < 0.35) addText(e.x, e.y - 22, 'AEGIS BARRIER!', '#818cf8', 11);
  } else if (!opts.crit && !(e.isResonanceLeech) && !(e.aegisBarrierT > 0) && typeof isPointInTriLattice === 'function' && isPointInTriLattice(e.x, e.y)) {
    const lCrit = (typeof getResonanceCfg === 'function') ? getResonanceCfg().lattice.critBonus : 0.18;
    if (Math.random() < (lCrit || 0.18)) {
      opts.crit = true;
      a *= 1.5;
      opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [type], 'tri_lattice') : ['tri_lattice'];
    }
  }
  e.flash = 1;
  let toHp = a;
  let brokenShieldAmt = 0;
  if (e.shield > 0) {
    if (a <= e.shield) { e.shield -= a; toHp = 0; }
    else { brokenShieldAmt = e.shield; toHp = a - e.shield; e.shield = 0; e.shieldT = 0; burst(e.x, e.y, 8, '#67e8f9', 90, 0.4, 2.5, true); }
  }
  if (brokenShieldAmt > 0 && !opts.isSupernova && typeof triggerShieldOverloadSupernova === 'function') {
    triggerShieldOverloadSupernova(e, brokenShieldAmt, src, opts);
  }
  e.hp -= toHp;
  e.lastDmgType = type;

  // 28.0 Chronos Time-Skipper emergency self-rewind once below 35% HP
  if (e.type === 'paradox_skipper' && !e.timeRewound && e.hp > 0 && (e.hp / (e.maxHp || 1)) < 0.35 && !(e.stunT > 0)) {
    e.timeRewound = true;
    e.hp = Math.min(e.maxHp, e.hp + Math.round(e.maxHp * 0.25));
    if (typeof burst === 'function') burst(e.x, e.y, 10, '#f472b6', 90, 0.35, 2.5, true);
    if (typeof addText === 'function') addText(e.x, e.y - 20, '↺ TIME REWIND!', '#f472b6', 12);
  }

  // 24.0 Biosphere Thermodynamics Footprint Tracking
  if (G && G.biosphere && typeof BIOSPHERE_CONFIG !== 'undefined') {
    const bcfg = BIOSPHERE_CONFIG.thermodynamics;
    if (type === 'plasma') G.biosphere.footprint += toHp * bcfg.heatPerPlasmaDmg;
    else if (type === 'cryo') G.biosphere.footprint -= toHp * bcfg.coolPerCryoDmg;
    else if (type === 'phys') G.biosphere.footprint += toHp * bcfg.chemPerPhysDmg;
  }
  // 24.0 Geomorphic Node Proximity Reactions
  if (G && G.biosphere && G.biosphere.geomorphicNodes) {
    for (const node of G.biosphere.geomorphicNodes) {
      if (Math.hypot(e.x - node.x, e.y - node.y) <= (node.r || 35) + 20) {
        if (typeof triggerGeomorphicReaction === 'function') {
          triggerGeomorphicReaction(node.id, type);
        }
      }
    }
  }

  // 15.0 Cinematic Titan Finisher Detection (HP <= 15% on Boss or Nemesis)
  if (!e.dead && e.hp > 0 && (e.type === 'boss' || e.isNemesis || e.name === 'Abyssal Apex Juggernaut') && (e.hp / e.maxHp) <= 0.15) {
    if (!G.finisherPrompt || G.finisherPrompt.boss !== e) {
      G.finisherPrompt = { boss: e, x: e.x, y: e.y, t: 3.5 };
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('target');
      if (typeof addText === 'function') addText(e.x, e.y - 30, '★ EXECUTE READY [F]! ★', '#f43f5e', 16);
    }
  }
  // Champion Affix: Phase-Shifter teleport on heavy impact
  if (e.affix === 'phase_shifter' && a >= 80 && (!e.phaseCd || e.phaseCd <= 0) && e.hp > 0) {
    e.phaseCd = 3.5;
    burst(e.x, e.y, 12, '#a855f7', 120, 0.4, 3, true);
    const pLen = e.pathId === 1 ? PLEN_BREACH : PLEN;
    e.d = Math.min(pLen - 15, e.d + 70);
    burst(e.x, e.y, 14, '#c084fc', 140, 0.45, 3.5, true);
    addText(e.x, e.y - e.r - 24, 'PHASE SHIFT', '#c084fc', 14);
    Sfx.play('reaction');
  }
  if (src && src.type === 'gatling' && hasPerk('depleted_uranium')) { e.bleedT = 2.5; e.bleedDps = 15; }
  if (src && src.type === 'tesla' && hasPerk('superconductor')) { e.brittle = Math.max(e.brittle, 0.25); e.brittleT = 2.5; }
  if (opts.crit) {
    addText(e.x, e.y - e.r - 14, 'CRIT ' + Math.round(a), '#fde047', 17);
    // 5.0 Tactical Matrix Protocol: Critical Cascade (25% chance of secondary explosion)
    if (hasMatrixProtocol('critical_cascade') && !opts.isCascade && Math.random() < 0.25) {
      burst(e.x, e.y, 12, '#fbbf24', 110, 0.4, 3, true);
      addRing(e.x, e.y, 6, 60, 0.35, '#fde047', 3);
      addText(e.x, e.y - e.r - 26, 'CRIT CASCADE!', '#fbbf24', 13);
      let hits = 0;
      for (const o of G.enemies) {
        if (o.dead || o === e) continue;
        if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= 75 * 75) {
          dealDamage(o, a * 0.45, type, src, { isCascade: true, noReaction: true });
          hits++;
          if (hits >= 2) break;
        }
      }
    }
  }
  else e.dmgAcc += a;
  if (src && typeof src === 'object' && typeof src.dmg === 'number') src.dmg += a;
  // 26.0 Apply Crossfire Pinning slow after damage reactions so heavy phys hits don't self-consume it
  if (cfPinRes && cfPinRes.pinSlow && e.hp > 0) {
    const cfCfg = getTopoCfg().crossfire;
    e.slowAmt = Math.max(e.slowAmt || 0, cfCfg.pinSlowAmt || 0.35);
    e.slowT = Math.max(e.slowT || 0, cfCfg.pinSlowDur || 1.0);
  }
  // 25.0 Emergent Chain Novelty Discovery Evaluation
  if (opts && opts.chain && opts.chain.length >= 2 && !opts.isNoveltyEvaluated && typeof evaluateEmergentNovelty === 'function') {
    evaluateEmergentNovelty(opts.chain, e.x, e.y);
  }
  e._lastChain = opts && opts.chain ? opts.chain.slice() : null;
  // 29.0 Apply Electro-Magnetic Polarity Tether on living targets after damage & reactions resolve
  if (e.hp > 0 && !e.dead && typeof processPolarityTether === 'function' && (!opts || (!opts.noPolarity && !opts.isReaction && !opts.isGridSpillover && !opts.isCorpseChain && !opts.isDebrisShot && !opts.noShrapnel))) {
    processPolarityTether(e, type, src, opts);
  }
  // 30.0 Phase Beacon Activation (Crit on >=2 debuffs) & 4-Status Critical Contagion Meltdown
  if (e.hp > 0 && !e.dead && opts && opts.crit && !opts.isBeacon && typeof triggerPhaseBeacon === 'function') {
    triggerPhaseBeacon(e, src, opts);
  }
  if (e.hp > 0 && !e.dead && typeof checkStatusCriticalMeltdown === 'function' && (!opts || (!opts.isMeltdown && !opts.isReaction && !opts.isGridSpillover))) {
    checkStatusCriticalMeltdown(e, src, opts);
  }
  if (e.hp > 0 && !e.dead && typeof triggerCornerSkid === 'function' && (!opts || !opts.isSkid)) {
    triggerCornerSkid(e, src, opts);
  }
  Sfx.play('hit');
  if (e.hp <= 0) killEnemy(e, src);
  return a;
}
function killEnemy(e, src) {
  if (e.dead) return;
  e.dead = true;

  // 13.0 Visceral Resonance: Dynamic Multi-Kill Rampage Combos
  if (G) {
    G.killStreak = (G.killStreak || 0) + 1;
    G.killStreakTimer = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.combos) ? VISCERAL_CONFIG.combos.streakWindow : 1.1;
    const tiers = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.combos) ? VISCERAL_CONFIG.combos.tiers : [
      { count: 5, label: 'DECIMATION!', color: '#fbbf24', shake: 3.5, bonusBounty: 0 },
      { count: 10, label: 'ANNIHILATION!', color: '#f97316', shake: 6.0, bonusBounty: 0.10 },
      { count: 20, label: 'APEX GODLIKE RAMPAGE!', color: '#c084fc', shake: 10.0, bonusBounty: 0.20 }
    ];
    for (const tier of tiers) {
      if (G.killStreak === tier.count) {
        if (typeof shake === 'function') shake(tier.shake);
        const bonusGold = tier.count === 5 ? 25 : tier.count === 10 ? 60 : 150;
        G.gold = (G.gold || 0) + bonusGold;
        addText(e.x, e.y - 35, tier.label + ' +' + bonusGold + 'G', tier.color, 16);
        G.banner = {
          text: '★ ' + tier.label + ' (' + tier.count + 'x COMBO) ★',
          color: tier.color,
          sub: '+' + bonusGold + ' GOLD RAMPAGE BOUNTY AWARDED',
          t: 2.2
        };
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('levelup');
        if (tier.count === 10 && typeof triggerMechVoiceLine === 'function') triggerMechVoiceLine('pacified');
        break;
      }
    }
  }

  // 18.0 Predator Velocity Rolling Kill Tracker
  if (G) {
    G.killCountThisSec = (G.killCountThisSec || 0) + 1;
  }

  // 22.0 Epoch Horizon: Scavenger Salvage Drops & Ether Void Tracking
  if (G && G.epoch) {
    const scrapMult = (typeof EPOCH_CONFIG !== 'undefined' && EPOCH_CONFIG.epochs[G.epoch.current]) ? EPOCH_CONFIG.epochs[G.epoch.current].salvageMultiplier || 1.0 : 1.0;
    const scrapAmount = Math.max(1, Math.round(5 * scrapMult));
    G.epoch.salvage = (G.epoch.salvage || 0) + scrapAmount;
    if (e.isEtherVoid) {
      G.epoch.etherEnemiesKilled = (G.epoch.etherEnemiesKilled || 0) + 1;
    }
  }

  // 23.0 Phoenix Protocol: Standoff Kill Tracking & Grudge Nemesis Bounty
  if (G && G.phoenix && G.phoenix.ghostStandoff) {
    G.phoenix.standoffKills = (G.phoenix.standoffKills || 0) + 1;
    const reqKills = (typeof PHOENIX_CONFIG !== 'undefined' && PHOENIX_CONFIG.standoff) ? PHOENIX_CONFIG.standoff.requiredKills : 15;
    if (e.type === 'boss' || e.isElite || e.isNemesis || G.phoenix.standoffKills >= reqKills) {
      resolvePhoenixRebirth(true);
    }
  }

  // 23.0 Phoenix Protocol: Grudge Nemesis Revenge Vendetta Bounty
  if (G && G.grudgeNemesis && (e.type === G.grudgeNemesis.type || e.isGrudge)) {
    const bountyG = G.grudgeNemesis.bountyGold || 500;
    const bountyC = G.grudgeNemesis.bountyCores || 15;
    G.gold = (G.gold || 0) + bountyG;
    if (typeof addCores === 'function') addCores(bountyC);
    if (typeof Sfx !== 'undefined' && Sfx.play) {
      Sfx.play('victory');
      Sfx.play('levelup');
    }
    const sW = typeof W !== 'undefined' ? W : 960;
    if (typeof addText === 'function') addText(sW / 2, 70, '★ VENDETTA TRIUMPH: +' + bountyG + 'G / +' + bountyC + ' CORES! ★', '#10b981', 18);
    G.grudgeNemesis = null;
    if (typeof Store !== 'undefined') Store.set('nb_grudgeNemesis', null);
  }

  // 13.0 Visceral Resonance: Overkill Kinetic Shatter & Arc Discharge
  const overkill = Math.max(0, -e.hp);
  // 26.0 Overkill Signal Relay to Nearest Neighboring Towers
  if (typeof triggerOverkillSignalRelay === 'function') {
    triggerOverkillSignalRelay(e, overkill, src, e._lastChain || ['kill']);
  }
  // 29.0 Wave-Collision Paradox Catalyst Jackpot Reward (skills reset + +2 Cores + Barricade heal on >=2-step chain kill)
  if (e.isParadoxCatalyst && G && G.symbiosis) {
    const scfg = (typeof getSymbiosisCfg === 'function') ? getSymbiosisCfg().syndicate : { catalystRewardCores: 2 };
    const hasChainKill = !!(e._lastChain && e._lastChain.length >= 2) || (G.symbiosis.cascadeTier >= 2);
    if (hasChainKill) {
      if (typeof addCores === 'function') addCores(scfg.catalystRewardCores || 2);
      if (G.skills) {
        for (const sk in G.skills) {
          if (G.skills[sk] && typeof G.skills[sk].cd === 'number') G.skills[sk].cd = 0;
        }
      }
      if (G.barricades) {
        for (const bar of G.barricades) {
          if (bar && bar.hp > 0) bar.hp = Math.min(bar.maxHp || 350, bar.hp + Math.round((bar.maxHp || 350) * 0.5));
        }
      }
      if (typeof burst === 'function') burst(e.x, e.y, 26, '#fde047', 160, 0.55, 4, true);
      if (typeof addText === 'function') addText(e.x, e.y - 32, '★ CATALYST JACKPOT: SKILLS RESET & +2 CORES! ★', '#fde047', 15);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('victory');
    }
  }
  const dmgType = e.lastDmgType || 'phys';
  if (dmgType === 'phys' || dmgType === 'kinetic') {
    if (typeof spawnOverkillDebris === 'function') {
      spawnOverkillDebris(e.x, e.y, e.color || '#94a3b8', overkill);
    }
    if (overkill > 15 && typeof shake === 'function') {
      shake(Math.min(5.0, 1.2 + overkill * 0.02));
    }
  } else if (dmgType === 'energy' || dmgType === 'plasma' || dmgType === 'tesla' || dmgType === 'laser') {
    const arcThresh = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.overkill) ? VISCERAL_CONFIG.overkill.arcDischargeThreshold : 25;
    const arcRatio = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.overkill) ? VISCERAL_CONFIG.overkill.arcDischargeRatio : 0.70;
    const arcRange = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.overkill) ? VISCERAL_CONFIG.overkill.arcRange : 130;
    if (overkill >= arcThresh && G && G.enemies) {
      let discharged = 0;
      for (const target of G.enemies) {
        if (!target.dead && target !== e && Math.hypot(target.x - e.x, target.y - e.y) <= arcRange) {
          const arcDmg = Math.round(overkill * arcRatio);
          dealDamage(target, arcDmg, 'energy', src, { isArc: true });
          if (typeof addBolt === 'function') addBolt(e.x, e.y, target.x, target.y, '#06b6d4', 2.5);
          discharged++;
          if (discharged >= 2) break;
        }
      }
      if (discharged > 0 && typeof addText === 'function') {
        addText(e.x, e.y - 20, 'ARC DISCHARGE x' + discharged, '#06b6d4', 12);
      }
    }
  }

  const adrenalineMult = (G && G.adrenalineHeat && typeof ADRENALINE_GAMBLE_CONFIG !== 'undefined' && ADRENALINE_GAMBLE_CONFIG.bountyMults[G.adrenalineHeat - 1]) || 1.0;
  const streakMult = ((G && G.callStreak && G.callStreak > 1) ? (1 + (G.callStreak - 1) * 0.4) : 1) * adrenalineMult;
  const scoreStreakMult = ((G && G.callStreak && G.callStreak > 1) ? (1 + (G.callStreak - 1) * 0.5) : 1) * adrenalineMult;
  const isBloodPact = G && G.cursedProtocols && G.cursedProtocols.includes('blood_pact');
  const bloodMult = isBloodPact ? 3.0 : 1.0;
  const isBlind = G && G.activeGambit === 'blind_perimeter';
  const blindMult = isBlind ? 2.0 : 1.0;
  const predatorGoldMult = (G && G.predatorScaling && G.predatorScaling.apexRetribution) ? 2.0 : 1.0;
  const predatorScoreMult = (G && G.predatorScaling && G.predatorScaling.apexRetribution) ? 3.0 : 1.0;
  const baseReward = e.reward !== undefined ? e.reward : (e.bounty || 0);
  const finalReward = Math.round(baseReward * streakMult * bloodMult * blindMult * predatorGoldMult);
  const finalScore = Math.round(baseReward * 10 * scoreStreakMult * predatorScoreMult);

  // 12.0 Tactical Profiler & Chokepoint Tracking
  if (G && G.tacticalProfile) {
    G.tacticalProfile.totalKills = (G.tacticalProfile.totalKills || 0) + 1;
    const isChoke = (G.barricades && G.barricades.some(b => Math.hypot(b.x - e.x, b.y - e.y) < 140)) ||
      (G.destructibleCrags && G.destructibleCrags.some(c => Math.hypot(c.x - e.x, c.y - e.y) < 140));
    if (isChoke) G.tacticalProfile.chokepointKills = (G.tacticalProfile.chokepointKills || 0) + 1;
  }

  // 12.0 Volatile Acid Carapace On-Death Explosion
  if (G && G.activeHiveMutations && G.activeHiveMutations.volatileAcid && (e.type === 'brute' || e.type === 'carrier' || e.type === 'boss')) {
    burst(e.x, e.y, 18, '#84cc16', 110, 0.55, 3.5, true);
    addText(e.x, e.y - 14, 'ACID BURST!', '#84cc16', 13);
    if (G.barricades) {
      for (const bar of G.barricades) {
        if (Math.hypot(bar.x - e.x, bar.y - e.y) < 95) bar.hp = Math.max(0, bar.hp - 45);
      }
    }
    for (const t of G.towers) {
      if (Math.hypot(t.x - e.x, t.y - e.y) < 85) t.empT = Math.max(t.empT || 0, 2.5);
    }
  }

  // 12.0 Syndicate War Bond Cut (25% Bounty)
  let rewardToGive = finalReward;
  if (G && G.syndicateDebt && G.syndicateDebt.balance > 0 && finalReward > 0) {
    const cut = Math.min(G.syndicateDebt.balance, Math.ceil(finalReward * 0.25));
    G.syndicateDebt.balance -= cut;
    rewardToGive -= cut;
    if (Math.random() < 0.25) addText(e.x, e.y - 24, 'BOND -' + cut + 'G', '#fbbf24', 11);
  }

  const isMidas = G && G.pandoraRelics && G.pandoraRelics.midas_transmutation;
  if (isMidas && typeof spawnMidasCoin === 'function') {
    spawnMidasCoin(e.x, e.y, rewardToGive * 2);
  } else if (G && G.paradigmShift && G.paradigmShift.active === 'inverted_entropy') {
    if (!G.paradigmShift.wisps) G.paradigmShift.wisps = [];
    G.paradigmShift.wisps.push({ x: e.x, y: e.y, val: Math.max(5, rewardToGive), speed: 45, r: 8 });
    if (typeof addText === 'function') addText(e.x, e.y - 14, 'PLASMA WISP SPAWNED!', '#06b6d4', 12);
  } else {
    G.gold += rewardToGive;
  }
  G.score += finalScore; G.kills++;
  if (src && typeof src === 'object' && typeof src.kills === 'number') {
    src.kills++;
    if (typeof checkTowerVeteranMilestone === 'function') checkTowerVeteranMilestone(src);
  }
  if (e.ambushExposedT > 0 && G.arbitrage) {
    const abGold = (typeof getArbitrageCfg === 'function') ? (getArbitrageCfg().ambush.bountyGold || 8) : 8;
    G.gold += abGold;
    if (typeof addText === 'function') addText(e.x, e.y - 26, '+' + abGold + 'G AMBUSH INTEL', '#38bdf8', 11);
  }
  if (typeof evaluateSurgicalKill === 'function') {
    evaluateSurgicalKill(e, src);
  }
  if (G && typeof G.citadelCd === 'number' && G.citadelCd > 0) {
    const cCool = (typeof getConjunctionCfg === 'function') ? (getConjunctionCfg().cadence.citadelKillCool || 0.20) : 0.20;
    G.citadelCd = Math.max(0, G.citadelCd - cCool);
  }

  // 16.0 The Adaptive Entropy Matrix: Tracking & Heist Resolution
  if (G && G.entropy) {
    G.entropy.waveKillsTotal = (G.entropy.waveKillsTotal || 0) + 1;
    if (src === 'mech' || (src && src.isMech)) {
      G.entropy.waveMechKills = (G.entropy.waveMechKills || 0) + 1;
    }
    if (e.wasPrismatic) {
      G.gold += 35;
      if (typeof addCores === 'function') addCores(1);
      addText(e.x, e.y - 45, '+1 CORE (PRISMATIC)', '#38bdf8', 13);
    }
    if (e.type === 'siphon_rig') {
      if (typeof resolveSyndicateHeistBounty === 'function') {
        resolveSyndicateHeistBounty(e);
      }
    }
    G.entropy.tvmScore = Math.min(100, (G.entropy.tvmScore || 50) + 0.6);
  }

  // 17.0 The Chrono-Tactical Singularity: Aberrations, Corpses & Nemesis Tracking
  if (e.isAberration) {
    G.gold += (typeof PARADOX_CONFIG !== 'undefined' ? PARADOX_CONFIG.aberrationRewardGold : 50);
    if (typeof addCores === 'function') addCores(typeof PARADOX_CONFIG !== 'undefined' ? PARADOX_CONFIG.aberrationRewardCores : 2);
    G.score += (typeof PARADOX_CONFIG !== 'undefined' ? PARADOX_CONFIG.aberrationTvmScore : 2500);
    if (typeof addText === 'function') addText(e.x, e.y - 35, '★ TIMELINE STABILIZED! +50G +2 CORES ★', '#38bdf8', 15);
    if (typeof burst === 'function') burst(e.x, e.y, 30, '#38bdf8', 160, 0.6, 4, true);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('victory');
  }

  if (G && G.nemesis) {
    G.nemesis.totalTrackedKills = (G.nemesis.totalTrackedKills || 0) + 1;
    if (e.x < W * 0.45) G.nemesis.frontlineKills = (G.nemesis.frontlineKills || 0) + 1;
    if (src === 'mech' || (src && src.isMech) || (src && src.isSuperweapon) || G.overloadT > 0) {
      G.nemesis.superweaponKills = (G.nemesis.superweaponKills || 0) + 1;
    }
    G.nemesis.aggressionIndex = G.nemesis.totalTrackedKills > 0 ? (G.nemesis.frontlineKills / G.nemesis.totalTrackedKills) : 0.5;
    G.nemesis.overkillReliance = G.nemesis.totalTrackedKills > 0 ? (G.nemesis.superweaponKills / G.nemesis.totalTrackedKills) : 0;
  }

  // Passive Paradox Engine charging on kills
  if (G && G.paradox && !G.paradox.active) {
    G.paradox.charge = Math.min(100, (G.paradox.charge || 0) + 1.2);
  }

  // 15.0 Ancient Cyber-Engram On-Kill Affixes
  if (src && src.engramSuffix === 'supernova') {
    const overkill = Math.max(15, -e.hp);
    const boomDmg = Math.round(overkill * 3.5);
    burst(e.x, e.y, 25, '#f97316', 160, 0.5, 3.5, true);
    addText(e.x, e.y - 20, 'SUPERNOVA: ' + boomDmg, '#f97316', 15);
    for (const other of (G.enemies || [])) {
      if (other !== e && !other.dead && Math.hypot(other.x - e.x, other.y - e.y) <= 90) {
        dealDamage(other, boomDmg, 'plasma', src);
      }
    }
  }
  if (src && src.engramPrefix === 'vampiric') {
    if (G.logistics) G.logistics.kinetic = Math.min(G.logistics.maxKinetic || 1000, (G.logistics.kinetic || 0) + 15);
    addText(e.x, e.y - 15, '+15 AMMO (VAMPIRIC)', '#f43f5e', 11);
  }
  if (src && src.engramSuffix === 'dreadnought') {
    src.dreadnoughtKills = (src.dreadnoughtKills || 0) + 1;
  }

  // 15.0 Boss & Nemesis Ancient Cyber-Engram Drops
  if ((e.type === 'boss' || e.isNemesis || e.name === 'Abyssal Apex Juggernaut') && typeof CYBER_ENGRAMS_DATABASE !== 'undefined') {
    const pKeys = Object.keys(CYBER_ENGRAMS_DATABASE.prefixes);
    const sKeys = Object.keys(CYBER_ENGRAMS_DATABASE.suffixes);
    const pId = pKeys[Math.floor(Math.random() * pKeys.length)];
    const sId = sKeys[Math.floor(Math.random() * sKeys.length)];
    const eng = {
      id: 'engram_' + (++eid),
      prefix: pId,
      suffix: sId,
      name: CYBER_ENGRAMS_DATABASE.prefixes[pId].name + ' ' + CYBER_ENGRAMS_DATABASE.suffixes[sId].name.replace('...of the ', '').replace('...of ', ''),
      color: CYBER_ENGRAMS_DATABASE.prefixes[pId].color,
      tier: 'Mythic'
    };
    if (!G.cyberEngramsInventory) G.cyberEngramsInventory = [];
    G.cyberEngramsInventory.push(eng);
    addText(e.x, e.y - 35, '★ MYTHIC CYBER-ENGRAM DROPPED! ★', '#c084fc', 16);
    burst(e.x, e.y, 30, '#c084fc', 160, 0.6, 4, true);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('vault_open');
  }

  // 14.0 Frankenstein Foundry: Overkill Dynamo Munitions Refund
  if (src && src.cpu === 'overkill_dynamo') {
    const overkill = Math.max(0, -e.hp);
    const refund = Math.round(overkill * 0.50);
    if (refund > 0 && G && G.logistics) {
      G.logistics.kinetic = Math.min(G.logistics.maxKinetic || 1000, (G.logistics.kinetic || 0) + refund);
      if (Math.random() < 0.35) addText(e.x, e.y - 20, '+' + refund + ' AMMO REFUND', '#38bdf8', 11);
    }
  }

  // 14.0 Chemical Alchemy: Bio Gas Pod Chance on Heavy/Acid deaths
  if ((e.type === 'brute' || e.type === 'carrier' || e.acidT > 0) && Math.random() < 0.35) {
    if (typeof spawnBioGasCloud === 'function') spawnBioGasCloud(e.x, e.y);
  }

  // 11.0 Chimera Suffix: of_fission
  if (src && src.chimeraSuffix === 'of_fission' && G.enemies) {
    burst(e.x, e.y, 16, '#e11d48', 100, 0.45, 3, true);
    for (const o of G.enemies) {
      if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 80) {
        dealDamage(o, 90, 'plasma', src, { isFission: true });
      }
    }
  }

  // 8.0 Strategic Hivemind: Record Pheromone Death Heatmap
  if (typeof recordPheromoneDeath === 'function') {
    recordPheromoneDeath(e.x, e.y);
  }

  // 8.0 Dark Tech Curios: Blood-Forge Kills Tracking
  if (G && G.bloodForgeTimer > 0) {
    G.bloodForgeKills = (G.bloodForgeKills || 0) + 1;
  }

  // 8.0 Biochemical Gene-Splicing: Healer Leeching Life Siphon
  if (G && G.geneSplices && G.geneSplices.healer_leech) {
    G.leechKillCount = (G.leechKillCount || 0) + 1;
    if (G.leechKillCount % 25 === 0 && G.lives < 20) {
      G.lives++;
      addText(e.x, e.y - 30, '+1 LIFE (BIO-LEECH)', '#34d399', 14);
      burst(e.x, e.y, 10, '#34d399', 100, 0.4, 3, true);
    }
  }

  // 8.0 Void Alchemy: Singularity Core of Agony Pull
  if (G && G.darkCurios && G.darkCurios.includes('singularity_agony')) {
    addRing(e.x, e.y, 4, 85, 0.4, '#a855f7', 3);
    for (const o of G.enemies) {
      if (o.dead || o === e) continue;
      const dist = Math.hypot(o.x - e.x, o.y - e.y);
      if (dist <= 85 && dist > 5) {
        o.x += ((e.x - o.x) / dist) * 18;
        o.y += ((e.y - o.y) / dist) * 18;
        dealDamage(o, 20, 'energy', null);
      }
    }
  }

  // 7.0 Dreadnought Gauge Charge from Kills
  if (typeof chargeDreadnought === 'function') {
    chargeDreadnought(typeof DREADNOUGHT_CONFIG !== 'undefined' ? DREADNOUGHT_CONFIG.chargePerKill : 0.8);
  }

  // 7.0 Exotic Relic: Nanite Bio-Catalyst
  if (typeof hasRelic === 'function' && hasRelic('nanite_catalyst')) {
    G.gold += 4;
    burst(e.x, e.y, 6, '#10b981', 75, 0.3, 2, true);
    addText(e.x, e.y - 12, '+4G CATALYST', '#10b981', 11);
    if (G.towers) {
      for (const t of G.towers) {
        if (Math.hypot(t.x - e.x, t.y - e.y) <= 120) {
          t.catalystBoostT = 3.0;
        }
      }
    }
  }

  // 5.0 Biomass Creep Drop on Brute/Healer/Carrier kills
  if ((e.type === 'brute' || e.type === 'healer' || e.type === 'carrier') && Math.random() < (typeof BIOMASS_CONFIG !== 'undefined' ? BIOMASS_CONFIG.sporeDropChance : 0.55)) {
    addBiomassCreep(Math.floor(e.x / TILE), Math.floor(e.y / TILE));
  }

  // 5.0 Tactical Protocol Points (TPP) Earning
  if (e.affix) {
    G.tpp = (G.tpp || 0) + 1;
    burst(e.x, e.y, 8, '#818cf8', 90, 0.4, 2.5, true);
    addText(e.x, e.y - e.r - 20, '+1 TPP', '#818cf8', 13);
    G.uiDirty = true;
  }
  if (e.type === 'boss') {
    G.tpp = (G.tpp || 0) + 2;
    addText(e.x, e.y - 70, '+2 TPP', '#818cf8', 16);
    G.uiDirty = true;
    if (hasMatrixProtocol('contraband_scavenger')) {
      addCores(10);
      addText(e.x, e.y - 90, '+10 CORES (SCAVENGER)', '#38bdf8', 14);
    }
  }

  // Cursed Protocol: Glass Singularity penalty on kill
  if (G && G.cursedProtocols && G.cursedProtocols.includes('glass_singularity')) {
    burst(e.x, e.y, 14, '#a855f7', 120, 0.4, 3, true);
    for (const t of G.towers) {
      if ((t.x - e.x) ** 2 + (t.y - e.y) ** 2 <= 85 * 85) {
        t.empT = Math.max(t.empT || 0, 2.0);
        addText(t.x, t.y - 18, 'GLASS EMP', '#a855f7', 11);
      }
    }
  }

  // Reactive Hive Counter-Trait: Spore Mortar Retaliation
  if (e.counterTrait === 'spore_mortar' && G && G.towers && G.towers.length > 0) {
    const nearestT = G.towers.find(t => Math.hypot(t.x - e.x, t.y - e.y) <= 140);
    if (nearestT) {
      nearestT.empT = Math.max(nearestT.empT || 0, 2.5);
      if (typeof addBiomassCreep === 'function') addBiomassCreep(nearestT.c, nearestT.r);
      addFx('tracer', e.x, e.y, nearestT.x, nearestT.y, 0.35, '#84cc16', 3.0);
      burst(nearestT.x, nearestT.y, 14, '#84cc16', 90, 0.45, 3, false);
      shake(5);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('spore_burst');
      addText(nearestT.x, nearestT.y - 20, 'SPORE CORROSION', '#84cc16', 13);
    }
  }
  const col = e.type === 'scout' ? '#a3e635' : e.type === 'brute' ? '#94a3b8' : e.type === 'swarm' ? '#fb7185' : e.type === 'healer' ? '#6ee7b7' : e.type === 'stealth' ? '#38bdf8' : e.type === 'carrier' ? '#34d399' : e.type === 'breacher' ? '#fbbf24' : '#c084fc';
  if (e.type === 'boss') {
    burst(e.x, e.y, 70, col, 260, 1.1, 5, false); burst(e.x, e.y, 40, '#fff', 200, 0.7, 3, true);
    addRing(e.x, e.y, 10, 130, 0.7, '#c084fc', 5); shake(12); Sfx.play('boom');
    addText(e.x, e.y - 30, '+' + e.reward, '#fbbf24', 22);
    addCores(10);
    addText(e.x, e.y - 56, '+10 NANITE CORES', '#38bdf8', 16);
  } else {
    burst(e.x, e.y, e.type === 'swarm' ? 6 : 14, col, 130, 0.5, e.type === 'brute' || e.type === 'carrier' ? 4 : 3, e.type === 'swarm');
    if (e.type !== 'swarm') addText(e.x, e.y - e.r - 6, '+' + e.reward, '#fbbf24', 13);
    Sfx.play('kill');
  }

  // 6.0 Corpse Persistence & 17.0 Corpse Crushing / Siphoning
  if (e.type === 'slag_forger' && typeof addSoilTile === 'function') {
    addSoilTile(Math.floor(e.x / TILE), Math.floor(e.y / TILE), 'thermal_ash', 14.0);
  }
  if (e.type === 'spore_bloater' && G && G.hazards) {
    G.hazards.push({ type: 'spore_cloud', x: e.x, y: e.y, r: 75, life: 3.5, max: 3.5, dps: 20, src: null });
    if (G.enemies) {
      for (const ally of G.enemies) {
        if (!ally.dead && ally !== e && Math.hypot(ally.x - e.x, ally.y - e.y) <= 95) {
          ally.hp = Math.min(ally.maxHp, ally.hp + Math.round(ally.maxHp * 0.25));
        }
      }
    }
  }
  // 31.0 Tri-Lattice Kill Temporal Snap, HVT Bounty & Overkill Ragdoll Missile Corpse Displacement
  if (typeof triggerLatticeKillSnap === 'function') triggerLatticeKillSnap(e.x, e.y, src, e._lastChain);
  if (e.hvtTimer > 0 && typeof claimChronoHvt === 'function') claimChronoHvt(e, e._lastChain);
  if (e.telemetryMarkT > 0 && typeof claimTelemetryMark === 'function') claimTelemetryMark(e, e._lastChain);
  if (typeof evaluateSpreadKillBonus === 'function') evaluateSpreadKillBonus(e.x, e.y, e._lastChain);
  if (typeof checkPerimeterVengeanceOnKill === 'function') checkPerimeterVengeanceOnKill(e.x, e.y);
  let corpseX = e.x, corpseY = e.y;
  const ragOk = Math.max(0, -(e.hp || 0));
  if (typeof launchOverkillRagdoll === 'function') {
    const ragRes = launchOverkillRagdoll(e, ragOk, src, e._lastChain);
    if (ragRes && typeof ragRes.x === 'number') { corpseX = ragRes.x; corpseY = ragRes.y; }
  }
  if (e.type !== 'swarm' && G && G.corpses) {
    if (G.corpses.length < 16) {
      const baseCorpseDur = (typeof SINGULARITY_CONFIG !== 'undefined' ? SINGULARITY_CONFIG.corpseDuration : 8.0);
      const corpseDur = baseCorpseDur + ((G && G.sector === 'necropolis') ? 4.0 : 0);
      G.corpses.push({
        id: Math.random(),
        type: e.type,
        kind: e.type,
        x: corpseX,
        y: corpseY,
        r: e.r || 14,
        maxHp: e.maxHp || e.hpMax || 300,
        hp: e.maxHp || e.hpMax || 300,
        life: corpseDur,
        maxLife: corpseDur,
        crushed: false
      });
    }
  }

  // 9.0 Nemesis Commander Retribution Bounty
  if (e.isNemesis) {
    G.gold += 100;
    addCores(35);
    if (typeof addChip === 'function') {
      addChip('nemesis_neural_core', 1);
    }
    addText(e.x, e.y - 45, '+100G NEMESIS BOUNTY!', '#fbbf24', 18);
    addText(e.x, e.y - 70, '+35 CORES & NEMESIS CORE CHIP!', '#38bdf8', 15);
    burst(e.x, e.y, 45, '#a855f7', 200, 0.8, 5, true);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('vault_open');
    if (G.nemesisRoster) {
      G.nemesisRoster = G.nemesisRoster.filter(n => n.id !== e.nemesisId);
      if (typeof SAVE !== 'undefined') SAVE.nemesisRoster = G.nemesisRoster;
    }
  }

  // 9.0 Acidic Sinkhole Accumulation (15+ Brute/Healer deaths)
  if ((e.type === 'brute' || e.type === 'healer') && G && G.acidDeathTally) {
    const tk = Math.floor(e.x / TILE) + '_' + Math.floor(e.y / TILE);
    G.acidDeathTally[tk] = (G.acidDeathTally[tk] || 0) + 1;
    if (G.acidDeathTally[tk] >= 15 && typeof addSoilTile === 'function') {
      addSoilTile(Math.floor(e.x / TILE), Math.floor(e.y / TILE), 'acid_sinkhole', 25.0);
      G.acidDeathTally[tk] = 0;
    }
  }

  // Modular Chip: Vampiric Siphon (+1 Gold every 8 kills)
  if (src && src.chips && src.chips.includes('vampiric_siphon')) {
    src.vampKills = (src.vampKills || 0) + 1;
    if (src.vampKills % 8 === 0) {
      G.gold += 1;
      burst(src.x, src.y, 4, '#fbbf24', 50, 0.25, 2, true);
      addText(src.x, src.y - 18, '+1G SIPHON', '#fbbf24', 12);
    }
  }

  // Titan Boss: Chrono-Weaver Time Dilation Field (minions leave revival echoes)
  if (e.type !== 'boss' && !e.isChronoClone) {
    const cw = G.enemies.find(o => !o.dead && o.titanId === 'chronoweaver');
    if (cw && Math.hypot(e.x - cw.x, e.y - cw.y) <= 110) {
      G.hazards.push({
        type: 'chrono_echo',
        x: e.x, y: e.y, enemyType: e.type, d: e.d, pathId: e.pathId || 0,
        timer: 3.5, life: 3.5, max: 3.5
      });
      addText(e.x, e.y - e.r - 20, 'TEMPORAL ECHO', '#38bdf8', 12);
    }
  }
  // Champion Affix: Avenger trigger on nearby allies
  for (const o of G.enemies) {
    if (o.dead || o === e || o.affix !== 'avenger') continue;
    if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= 120 * 120) {
      if ((o.avengerStacks || 0) < 5) {
        o.avengerStacks = (o.avengerStacks || 0) + 1;
        o.speed *= 1.15;
        o.armor = Math.min(0.85, o.armor + 0.10);
        burst(o.x, o.y, 8, '#f97316', 90, 0.4, 3, false);
        addText(o.x, o.y - o.r - 22, 'AVENGE x' + o.avengerStacks, '#f97316', 13);
        Sfx.play('reaction');
      }
    }
  }
  // Special Event Mutator: Nanite Plague (spawns micro-swarms on death)
  if (G.mutator && G.mutator.id === 'nanite_plague' && e.type !== 'swarm' && !e.isMicroSpawn && typeof spawnEnemy === 'function') {
    for (let k = 0; k < 2; k++) {
      spawnEnemy('swarm', G.wave, null, null, e.pathId || 0);
      const m = G.enemies[G.enemies.length - 1];
      if (m) {
        m.isMicroSpawn = true;
        m.d = Math.max(0, e.d - rand(10, 25));
        m.x = e.x + rand(-10, 10);
        m.y = e.y + rand(-10, 10);
        m.hp = Math.round(m.hp * 0.7);
        m.maxHp = m.hp;
      }
    }
    burst(e.x, e.y, 8, '#c084fc', 80, 0.4, 2.5, false);
  }

  // Perk: Cryo Shatter
  if (hasPerk('cryo_shatter') && (e.slowT > 0 || e.stunT > 0)) {
    burst(e.x, e.y, 16, '#93c5fd', 150, 0.5, 3.5, false);
    Sfx.play('shatter');
    for (const o of G.enemies) {
      if (o.dead || o === e) continue;
      if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= 75 * 75) dealDamage(o, 28, 'energy', null);
    }
  }
  // Perk: Chain Reaction on Plasma kill
  if (hasPerk('chain_reaction') && src && src.type === 'plasma') {
    burst(e.x, e.y, 14, '#fdba74', 120, 0.4, 3, true);
    addRing(e.x, e.y, 6, 50, 0.35, '#fb923c', 2);
    for (const o of G.enemies) {
      if (o.dead || o === e) continue;
      if ((o.x - e.x) ** 2 + (o.y - e.y) ** 2 <= 55 * 55) dealDamage(o, 35, 'plasma', src);
    }
  }
  // EMP Breacher detonation
  if (e.type === 'breacher') {
    burst(e.x, e.y, 24, '#facc15', 180, 0.6, 4, true);
    addRing(e.x, e.y, 8, 90, 0.5, '#fef08a', 4);
    shake(3.5); Sfx.play('emp');
    let bestT = null, bestD = 170 * 170;
    for (const t of G.towers) {
      const d = (t.x - e.x) ** 2 + (t.y - e.y) ** 2;
      if (d < bestD) { bestD = d; bestT = t; }
    }
    if (bestT) {
      bestT.empT = 3.5;
      addText(bestT.x, bestT.y - 20, 'EMP STUN', '#facc15', 13);
    }
  }
  G.uiDirty = G.sel ? true : G.uiDirty;
}

/* ============================================================
   BASTION TD 8.0: MASTERCLASS AAA/INDIE SYSTEMS STATE ENGINE
   ============================================================ */

function canPlaceMegastructure(col, row, type) {
  if (!G || !MEGASTRUCTURE_CONFIG || !MEGASTRUCTURE_CONFIG[type]) return false;
  const conf = MEGASTRUCTURE_CONFIG[type];
  if (col < 0 || row < 0 || col + 1 >= COLS || row + 1 >= ROWS) return false;
  for (let r = row; r <= row + 1; r++) {
    for (let c = col; c <= col + 1; c++) {
      if (pathTile[r][c] || G.grid[r][c]) return false;
      if (G.fuelCells && G.fuelCells.some(fc => !fc.dead && fc.c === c && fc.row === r)) return false;
    }
  }
  return G.gold >= conf.cost;
}

function placeMegastructure(col, row, type) {
  if (!canPlaceMegastructure(col, row, type)) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return null;
  }
  const conf = MEGASTRUCTURE_CONFIG[type];
  G.gold -= conf.cost;
  const ms = {
    id: 'mega_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    type,
    name: conf.name,
    color: conf.color,
    c: col,
    r: row,
    x: (col + 1) * TILE,
    y: (row + 1) * TILE,
    w: 2 * TILE,
    h: 2 * TILE,
    timer: 0,
    kills: 0,
    dmg: 0,
    active: true,
    maxDurability: conf.maxDurability || 3,
    durability: conf.maxDurability || 3,
    isBroken: false,
    drones: type === 'drone_carrier' ? [] : null
  };

  if (type === 'drone_carrier') {
    for (let i = 0; i < (conf.interceptorCount || 4); i++) {
      ms.drones.push({ type: 'interceptor', angle: (i * Math.PI * 2) / 4, dist: 38, cd: 0 });
    }
    for (let i = 0; i < (conf.repairBotCount || 2); i++) {
      ms.drones.push({ type: 'repair', angle: (i * Math.PI * 2) / 2 + Math.PI / 4, dist: 24, cd: 0 });
    }
  }

  for (let r = row; r <= row + 1; r++) {
    for (let c = col; c <= col + 1; c++) {
      G.grid[r][c] = ms;
    }
  }
  G.megastructures.push(ms);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('megastructure_build');
  shake(8);
  burst(ms.x, ms.y, 35, conf.color, 160, 0.7, 4, true);
  addRing(ms.x, ms.y, 10, 80, 0.5, conf.color, 4);
  addText(ms.x, ms.y - 30, conf.name.toUpperCase(), conf.color, 14);
  G.uiDirty = true;
  return ms;
}

function updateMegastructures(dt) {
  if (!G || !G.megastructures || G.megastructures.length === 0) return;
  for (const ms of G.megastructures) {
    if (ms.isBroken || !ms.active || (ms.durability !== undefined && ms.durability <= 0)) {
      ms.isBroken = true;
      ms.active = false;
      if (Math.random() < 0.04 && typeof burst === 'function') {
        const sx = ms.x + (Math.random() - 0.5) * 44;
        const sy = ms.y + (Math.random() - 0.5) * 44;
        burst(sx, sy, 2, '#ef4444', 35, 0.25, 2, false);
      }
      continue;
    }
    if (ms.overclockT > 0) {
      ms.overclockT = Math.max(0, ms.overclockT - dt);
    }
    const speedMult = ms.overclockT > 0 ? 1.5 : 1.0;
    const effDt = dt * speedMult;
    ms.timer += effDt;
    const conf = MEGASTRUCTURE_CONFIG[ms.type];
    if (!conf) continue;

    if (ms.type === 'ion_uplink') {
      let target = null;
      const prio = ms.prio || 'strongest';
      const live = G.enemies.filter(e => !e.dead);
      if (live.length > 0) {
        if (prio === 'strongest') {
          let maxHp = -1;
          for (const e of live) { if (e.hp > maxHp) { maxHp = e.hp; target = e; } }
        } else if (prio === 'weakest') {
          let minHp = Infinity;
          for (const e of live) { if (e.hp < minHp) { minHp = e.hp; target = e; } }
        } else if (prio === 'last') {
          let minProg = Infinity;
          for (const e of live) { if (e.d < minProg) { minProg = e.d; target = e; } }
        } else {
          // 'first'
          let maxProg = -1;
          for (const e of live) { if (e.d > maxProg) { maxProg = e.d; target = e; } }
        }
      }
      if (target) {
        ms.targetX = target.x;
        ms.targetY = target.y;
        if (G.logistics && G.logistics.plasma !== undefined) {
          G.logistics.plasma = Math.max(0, G.logistics.plasma - 0.2 * effDt);
        }
        const beamR = conf.beamRadius || 65;
        for (const e of G.enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - ms.targetX, e.y - ms.targetY) <= beamR + (e.r || 12)) {
            dealDamage(e, conf.dps * effDt, 'energy', ms);
            ms.dmg += conf.dps * effDt;
          }
        }
        if (Math.floor(ms.timer * 4) !== Math.floor((ms.timer - effDt) * 4)) {
          if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('ion_beam');
        }
      } else {
        ms.targetX = null;
        ms.targetY = null;
      }
    } else if (ms.type === 'drone_carrier') {
      if (ms.drones) {
        for (const d of ms.drones) {
          d.angle += effDt * 1.8;
          d.x = ms.x + Math.cos(d.angle) * d.dist;
          d.y = ms.y + Math.sin(d.angle) * d.dist;
          d.cd = Math.max(0, d.cd - effDt);

          if (d.type === 'interceptor' && d.cd <= 0) {
            let nearest = null, nearDist = 180;
            for (const e of G.enemies) {
              if (e.dead) continue;
              const dst = Math.hypot(e.x - d.x, e.y - d.y);
              if (dst < nearDist) { nearDist = dst; nearest = e; }
            }
            if (nearest) {
              d.cd = 1 / (conf.droneRate || 2.2);
              dealDamage(nearest, conf.droneDmg || 28, 'phys', ms);
              addFx('tracer', d.x, d.y, nearest.x, nearest.y, 0.15, '#10b981', 1.5);
              burst(nearest.x, nearest.y, 3, '#10b981', 40, 0.2, 1.5, false);
            }
          } else if (d.type === 'repair') {
            for (const t of G.towers) {
              if (Math.hypot(t.x - ms.x, t.y - ms.y) <= 120) {
                t.heat = Math.max(0, (t.heat || 0) - 30 * effDt);
              }
            }
          }
        }
      }
    } else if (ms.type === 'tectonic_siphon') {
      const pInt = conf.pulseInterval || 3.0;
      if (ms.timer >= pInt) {
        ms.timer -= pInt;
        const qRad = conf.quakeRadius || 180;
        shake(7);
        addRing(ms.x, ms.y, 10, qRad, 0.6, '#f59e0b', 4);
        burst(ms.x, ms.y, 25, '#f59e0b', 140, 0.5, 3.5, true);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');

        for (const e of G.enemies) {
          if (e.dead) continue;
          if (Math.hypot(e.x - ms.x, e.y - ms.y) <= qRad + (e.r || 12)) {
            if (e.type !== 'boss' && e.hp <= e.maxHp * 0.25) {
              addText(e.x, e.y - e.r - 12, 'CHASM SWALLOWED', '#ef4444', 12);
              burst(e.x, e.y, 16, '#ef4444', 110, 0.45, 3, true);
              killEnemy(e, ms);
            } else {
              dealDamage(e, conf.quakeDmg || 250, 'phys', ms);
              e.slowT = Math.max(e.slowT || 0, 2.0);
              e.slowVal = 0.5;
            }
          }
        }
      }
    }
  }
}

function setupBossMultiParts(bossEnemy) {
  if (!bossEnemy || bossEnemy.parts) return;
  bossEnemy.parts = {
    carapace: { hp: 800, maxHp: 800, broken: false },
    mortar_pod: { hp: 500, maxHp: 500, broken: false, timer: 0 },
    joints: { hp: 650, maxHp: 650, broken: false },
    core: { hp: 1200, maxHp: 1200, broken: false, exposed: false }
  };
  bossEnemy.activeTargetPart = 'carapace';
  G.activeBossTitan = bossEnemy;
}

function damageBossPart(bossEnemy, partKey, amount, type, src) {
  if (!bossEnemy || !bossEnemy.parts || !bossEnemy.parts[partKey]) return;
  const p = bossEnemy.parts[partKey];
  if (p.broken) return;
  p.hp = Math.max(0, p.hp - amount);
  if (p.hp <= 0) {
    p.broken = true;
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('titan_break');
    burst(bossEnemy.x, bossEnemy.y, 25, '#f43f5e', 160, 0.6, 4, true);
    shake(8);
    const breakMsg = (MULTI_PART_TITAN_CONFIG && MULTI_PART_TITAN_CONFIG.parts[partKey]) ? MULTI_PART_TITAN_CONFIG.parts[partKey].breakText : 'PART DESTROYED!';
    addText(bossEnemy.x, bossEnemy.y - (bossEnemy.r || 24) - 25, breakMsg, '#f43f5e', 14);

    if (partKey === 'carapace') {
      bossEnemy.parts.core.exposed = true;
    } else if (partKey === 'joints') {
      bossEnemy.staggerT = 6.0;
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('titan_stagger');
      G.grapplePrompt = { boss: bossEnemy, timer: 6.0 };
      addText(bossEnemy.x, bossEnemy.y - (bossEnemy.r || 24) - 45, 'TITAN STAGGERED! PRESS [E] TO GRAPPLE!', '#fbbf24', 16);
    }
  }
}

function mechGrappleStrike(bossEnemy) {
  if (!bossEnemy || bossEnemy.staggerT <= 0 || !G || !G.mech || !G.mech.active) return false;
  bossEnemy.staggerT = 0;
  G.grapplePrompt = null;
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('mech_grapple');
  shake(15);
  addFx('tracer', G.mech.x, G.mech.y, bossEnemy.x, bossEnemy.y, 0.45, '#38bdf8', 4.0);
  burst(bossEnemy.x, bossEnemy.y, 50, '#38bdf8', 220, 0.9, 5, true);
  addRing(bossEnemy.x, bossEnemy.y, 10, 100, 0.6, '#38bdf8', 5);
  const dmg = 2400;
  dealDamage(bossEnemy, dmg, 'energy', G.mech);
  addText(bossEnemy.x, bossEnemy.y - 50, 'MECH TITAN CLEAVE! 2400 DMG', '#38bdf8', 18);
  return true;
}

function routeLogistics(c1, r1, c2, r2, type) {
  if (!G || !LOGISTICS_CONFIG || !LOGISTICS_CONFIG.types[type]) return false;
  const conf = LOGISTICS_CONFIG.types[type];
  if (G.gold < conf.cost) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.gold -= conf.cost;
  const conduit = {
    id: 'conduit_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    c1, r1, c2, r2,
    type,
    color: conf.color,
    name: conf.name,
    active: true
  };
  G.logisticsConduits.push(conduit);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('click');
  G.uiDirty = true;
  return conduit;
}

function updateLogistics(dt) {
  if (!G || !G.logisticsConduits || G.logisticsConduits.length === 0) return;
  for (const c of G.logisticsConduits) {
    const t1 = G.grid[c.r1] && G.grid[c.r1][c.c1];
    const t2 = G.grid[c.r2] && G.grid[c.r2][c.c2];
    [t1, t2].forEach(t => {
      if (t && t.type && TD[t.type]) {
        if (c.type === 'kinetic_belt') {
          t.kineticAmmoBuff = true;
        } else if (c.type === 'cryo_pipe') {
          t.heat = 0;
          t.cryoCooling = true;
        } else if (c.type === 'plasma_pipe') {
          t.plasmaExplosiveBuff = true;
        }
      }
    });
  }
}

function recordPheromoneDeath(x, y) {
  if (!G || !G.pheromoneMap) return;
  const col = Math.floor(x / TILE), row = Math.floor(y / TILE);
  const key = col + '_' + row;
  G.pheromoneMap[key] = (G.pheromoneMap[key] || 0) + 1.0;
}

function updatePheromones(dt) {
  if (!G || !G.pheromoneMap) return;
  for (const k in G.pheromoneMap) {
    G.pheromoneMap[k] = Math.max(0, G.pheromoneMap[k] - dt * 0.15);
    if (G.pheromoneMap[k] <= 0.05) delete G.pheromoneMap[k];
  }
}

function applyGeneSplice(spliceId) {
  if (!G || !GENE_SPLICING_CONFIG || !GENE_SPLICING_CONFIG[spliceId]) return false;
  const conf = GENE_SPLICING_CONFIG[spliceId];
  if (!SAVE || (SAVE.cores || 0) < conf.cost) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  SAVE.cores -= conf.cost;
  if (typeof saveGame === 'function') saveGame();
  G.geneSplices = G.geneSplices || {};
  G.geneSplices[spliceId] = true;
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('gene_splice');
  if (spliceId === 'brute_chitin' && G.towers) {
    for (const t of G.towers) {
      t.bioShield = 120;
    }
  }
  G.uiDirty = true;
  return true;
}

function applyDarkCurio(curioId) {
  if (!G || !DARK_TECH_CURIOS || !DARK_TECH_CURIOS[curioId]) return false;
  G.darkCurios = G.darkCurios || [];
  if (G.darkCurios.includes(curioId)) return false;
  G.darkCurios.push(curioId);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('vault_open');
  if (curioId === 'blood_forge') {
    G.bloodForgeTimer = 15.0;
    G.bloodForgeKills = 0;
  }
  G.uiDirty = true;
  return true;
}

/* ============================================================
   BASTION TD 9.0: LIVING ECOSYSTEM & NEMESIS NETWORK FUNCTIONS
   ============================================================ */

function addSoilTile(c, r, type, duration) {
  if (!G) return null;
  G.soilTiles = G.soilTiles || {};
  const cfg = typeof ECOSYSTEM_CONFIG !== 'undefined' && ECOSYSTEM_CONFIG.soil && ECOSYSTEM_CONFIG.soil[type];
  const maxLife = duration || (cfg ? cfg.duration : 15.0);
  const key = c + '_' + r;
  const tile = {
    key,
    type,
    c,
    r,
    x: c * TILE + TILE / 2,
    y: r * TILE + TILE / 2,
    life: maxLife,
    maxLife,
    dps: (cfg && cfg.dps) || 0,
    speedMult: (cfg && cfg.speedMult) || 1.0
  };
  G.soilTiles[key] = tile;
  if (type === 'thermal_ash') {
    burst(tile.x, tile.y, 8, '#f97316', 70, 0.4, 3, false);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('soil_burn');
  } else if (type === 'frost_slick') {
    burst(tile.x, tile.y, 8, '#38bdf8', 60, 0.4, 2.5, false);
  } else if (type === 'acid_sinkhole') {
    burst(tile.x, tile.y, 12, '#84cc16', 80, 0.5, 3.5, false);
  }
  G.uiDirty = true;
  return tile;
}

function setWeather(weatherType) {
  if (!G || !ECOSYSTEM_CONFIG.weather[weatherType]) return;
  G.currentWeather = weatherType;
  G.weatherTimer = 0;
  G.ionSquallTimer = 0;
  const w = ECOSYSTEM_CONFIG.weather[weatherType];
  addText(W / 2, 70, 'ATMOSPHERE: ' + w.name.toUpperCase(), w.color, 16);
  if (weatherType === 'ion_squall') {
    shake(8);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('weather_ion');
  }
  G.uiDirty = true;
}

function updateEcology(dt) {
  if (!G) return;
  // 1. Update Soil Tiles
  if (G.soilTiles) {
    const soilDt = (G.sector === 'verdigris') ? (dt / 1.30) : dt;
    for (const k in G.soilTiles) {
      const st = G.soilTiles[k];
      st.life -= soilDt;
      if (st.life <= 0) {
        delete G.soilTiles[k];
      }
    }
  }

  // 2. Update Weather Atmosphere
  G.weatherTimer = (G.weatherTimer || 0) + dt;
  if (G.currentWeather === 'ion_squall') {
    G.ionSquallTimer = (G.ionSquallTimer || 0) + dt;
    if (G.ionSquallTimer >= 3.5) {
      G.ionSquallTimer = 0;
      // Strike lightning at random target
      if (G.enemies && G.enemies.length > 0 && (Math.random() < 0.65 || (!G.towers || G.towers.length === 0))) {
        const target = G.enemies[Math.floor(Math.random() * G.enemies.length)];
        if (target && !target.dead) {
          dealDamage(target, 150, 'energy', null, { noReaction: true });
          target.stunT = Math.max(target.stunT || 0, 1.5);
          addFx('tracer', target.x, -20, target.x, target.y, 0.25, '#818cf8', 4);
          burst(target.x, target.y, 16, '#818cf8', 120, 0.4, 3, true);
          shake(6);
          if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('weather_ion');
          addText(target.x, target.y - 20, 'ION STRIKE!', '#818cf8', 13);
        }
      } else if (G.towers && G.towers.length > 0 && Math.random() < 0.5) {
        // Strike tower: instant overcharge metal towers
        const t = G.towers[Math.floor(Math.random() * G.towers.length)];
        if (t && (t.type === 'gatling' || t.type === 'tesla' || t.type === 'rail')) {
          t.ionOverchargeT = 4.0;
          burst(t.x, t.y, 14, '#38bdf8', 90, 0.4, 3, true);
          addText(t.x, t.y - 18, 'ION OVERCHARGE (+100%)', '#38bdf8', 12);
          if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overcharge');
        }
      } else if (G.mech && G.mech.active) {
        G.mech.battery = 100;
        burst(G.mech.x, G.mech.y, 16, '#38bdf8', 120, 0.45, 3.5, true);
        addText(G.mech.x, G.mech.y - 28, 'MECH BATTERY FULL!', '#38bdf8', 14);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('weather_ion');
      } else if (G.enemies && G.enemies.length > 0) {
        const target = G.enemies[0];
        if (target && !target.dead) {
          dealDamage(target, 150, 'energy', null, { noReaction: true });
          target.stunT = Math.max(target.stunT || 0, 1.5);
          burst(target.x, target.y, 16, '#818cf8', 120, 0.4, 3, true);
        }
      }
    }
  }

  // 3. Update Rockslides
  if (G.rockslides) {
    for (let i = G.rockslides.length - 1; i >= 0; i--) {
      const rs = G.rockslides[i];
      rs.life -= dt;
      if (rs.life <= 0 || rs.cleared) {
        G.rockslides.splice(i, 1);
        burst(rs.x, rs.y, 16, '#78716c', 90, 0.4, 3, false);
        addText(rs.x, rs.y - 15, 'ROAD CLEARED', '#a8a29e', 12);
      }
    }
  }
}

function updateProfiler(dt) {
  if (!G || !G.profilerStats) return;
  const s = G.profilerStats;
  const total = s.choke + s.sniper + s.elemental + s.mech;
  if (total < 300) return;

  // Calculate dominant playstyle vector
  let dominant = 'choke_heavy';
  let maxVal = s.choke;
  if (s.sniper > maxVal) { dominant = 'sniper_long_range'; maxVal = s.sniper; }
  if (s.elemental > maxVal) { dominant = 'elemental_spam'; maxVal = s.elemental; }
  if (s.mech > maxVal) { dominant = 'mech_brawler'; maxVal = s.mech; }

  G.dominantPlaystyle = dominant;

  // Adaptability score scaling based on strategy complexity
  let activeVectors = 0;
  if (s.choke > total * 0.15) activeVectors++;
  if (s.sniper > total * 0.15) activeVectors++;
  if (s.elemental > total * 0.15) activeVectors++;
  if (s.mech > total * 0.15) activeVectors++;

  G.adaptabilityScore = Math.min(3.0, 1.0 + activeVectors * 0.4);
}

function damageCrag(crag, amount) {
  if (!crag || crag.collapsed) return;
  crag.hp = Math.max(0, crag.hp - amount);
  burst(crag.x, crag.y, 6, '#78716c', 60, 0.3, 2, false);
  if (crag.hp <= 0) {
    triggerRockslide(crag);
  }
}

function triggerRockslide(crag) {
  if (!crag || crag.collapsed) return;
  crag.collapsed = true;
  crag.hp = 0;
  shake(14);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('rockslide');

  const rx = crag.roadC * TILE + TILE / 2;
  const ry = crag.roadR * TILE + TILE / 2;
  burst(rx, ry, 35, '#78716c', 160, 0.7, 4.5, true);
  burst(rx, ry, 20, '#d6d3d1', 120, 0.5, 3, false);
  addText(rx, ry - 25, 'ROCKSLIDE AVALANCHE!', '#f59e0b', 16);

  // Spawn rockslide blockade on road tile
  G.rockslides = G.rockslides || [];
  const rs = {
    id: 'rockslide_' + Date.now(),
    c: crag.roadC,
    r: crag.roadR,
    x: rx,
    y: ry,
    life: DESTRUCTIBLE_TERRAIN_CONFIG.rockslideDuration,
    maxLife: DESTRUCTIBLE_TERRAIN_CONFIG.rockslideDuration,
    hp: 300,
    maxHp: 300,
    cleared: false
  };
  G.rockslides.push(rs);

  // Crush enemies on this road tile
  if (G.enemies) {
    for (const e of G.enemies) {
      if (e.dead) continue;
      if (Math.hypot(e.x - rx, e.y - ry) <= 45) {
        dealDamage(e, DESTRUCTIBLE_TERRAIN_CONFIG.rockslideDamage, 'phys', null, { noReaction: true });
        e.stunT = Math.max(e.stunT || 0, 2.5);
        addText(e.x, e.y - e.r - 18, 'CRUSHED!', '#f59e0b', 13);
      }
    }
  }
  G.uiDirty = true;
  return rs;
}

function placeBarricade(c, r) {
  if (!G) return false;
  const cost = DESTRUCTIBLE_TERRAIN_CONFIG.barricadeCost;
  if (G.gold < cost) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.gold -= cost;
  G.barricades = G.barricades || [];
  const barHp = (G.sector === 'fracture') ? Math.round(DESTRUCTIBLE_TERRAIN_CONFIG.barricadeHp * 1.5) : DESTRUCTIBLE_TERRAIN_CONFIG.barricadeHp;
  const bar = {
    id: 'barricade_' + Date.now(),
    c, r,
    x: c * TILE + TILE / 2,
    y: r * TILE + TILE / 2,
    hp: barHp,
    maxHp: barHp
  };
  G.barricades.push(bar);
  burst(bar.x, bar.y, 14, '#94a3b8', 90, 0.4, 3, false);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('place');
  addText(bar.x, bar.y - 18, 'BARRICADE DEPLOYED', '#38bdf8', 12);
  G.uiDirty = true;
  return bar;
}

function feedGorger(e, corpse) {
  if (!e || e.dead || !corpse) return;
  e.corpsesEaten = (e.corpsesEaten || 0) + 1;
  burst(corpse.x, corpse.y, 12, '#f43f5e', 80, 0.4, 3, true);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('gorger_feed');
  addText(e.x, e.y - e.r - 16, 'DEVOUR (' + e.corpsesEaten + '/3)', '#f43f5e', 12);

  if (e.corpsesEaten >= ECO_MUTATION_CONFIG.gorger.eatThreshold) {
    // Instant Metamorphosis into Alpha Gorgon Apex
    e.type = 'alpha_gorgon';
    e.maxHp = Math.round(e.maxHp * ECO_MUTATION_CONFIG.alpha_gorgon.hpMult);
    e.hp = e.dispHp = e.maxHp;
    e.armor = ECO_MUTATION_CONFIG.alpha_gorgon.armor;
    e.r = Math.round(e.r * ECO_MUTATION_CONFIG.alpha_gorgon.rMult);
    e.reward = Math.round(e.reward * ECO_MUTATION_CONFIG.alpha_gorgon.bountyMult);
    shake(12);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('alpha_roar');
    burst(e.x, e.y, 40, '#831843', 180, 0.7, 4.5, true);
    addRing(e.x, e.y, 10, 95, 0.6, '#ec4899', 4);
    addText(e.x, e.y - e.r - 28, 'METAMORPHOSIS: ALPHA GORGON!', '#d946ef', 16);
  }
}

function recordNemesisEscape(e) {
  if (!e || (!e.type && !e.isElite)) return;
  G.nemesisRoster = G.nemesisRoster || [];

  // Determine hardest hit damage type
  let counterType = 'phys';
  if (G.damageTrack) {
    let maxDmg = G.damageTrack.phys || 0;
    if ((G.damageTrack.energy || 0) > maxDmg) { counterType = 'energy'; maxDmg = G.damageTrack.energy; }
    if ((G.damageTrack.cryo || 0) > maxDmg) { counterType = 'cryo'; maxDmg = G.damageTrack.cryo; }
    if ((G.damageTrack.plasma || 0) > maxDmg) { counterType = 'plasma'; maxDmg = G.damageTrack.plasma; }
  }

  const titles = {
    phys: "Vor'gath, The Rail-Shatterer",
    energy: "Volt-Reaper, The Superconductor",
    cryo: "Kryos-Tek, The Glacier-Borne",
    plasma: "Ignis-Vor, The Asbestos Fiend"
  };

  const title = titles[counterType] || "Vor'gath, The Untouchable";
  const entry = {
    id: 'nemesis_' + Date.now(),
    title,
    counterType,
    waveOrigin: (G && G.wave) || 1,
    baseHp: Math.round((e.maxHp || 1000) * 1.3),
    enemyType: e.type || 'boss'
  };

  // Avoid duplicates
  if (!G.nemesisRoster.some(n => n.title === entry.title)) {
    G.nemesisRoster.push(entry);
    if (typeof SAVE !== 'undefined') {
      SAVE.nemesisRoster = G.nemesisRoster;
      Store.set('nb_nemesis', SAVE.nemesisRoster);
    }
  }
  return entry;
}

function spawnNemesisCommander(nemesisData) {
  if (!G) return null;
  const nd = nemesisData || (G.nemesisRoster && G.nemesisRoster[0]);
  if (!nd) return null;

  spawnEnemy('boss', G.wave);
  const boss = G.enemies[G.enemies.length - 1];
  if (boss) {
    boss.isNemesis = true;
    boss.nemesisId = nd.id;
    boss.nemesisTitle = nd.title;
    boss.counterType = nd.counterType;
    boss.hp = boss.maxHp = boss.dispHp = Math.max(boss.maxHp, nd.baseHp || 2400);
    boss.reward += 100;
    shake(16);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boss');
    addRing(boss.x, boss.y, 14, 140, 0.8, '#a855f7', 6);
    addText(boss.x, boss.y - 35, 'NEMESIS INVADER: ' + nd.title.toUpperCase(), '#a855f7', 16);
  }
  return boss;
}

/* ============================================================
   BASTION TD 10.0: THE CRUCIBLE OF ASCENDANCY - GAMEPLAY SYSTEMS
   ============================================================ */

function trackPlayerAction() {
  if (!G) return;
  G.playerActions = (G.playerActions || 0) + 1;
}

function updateSkillProfiler(dt) {
  if (!G || G.state !== 'active') return;
  G.apmTimer = (G.apmTimer || 0) + dt;
  if (G.apmTimer >= 2.0) {
    const apm = ((G.playerActions || 0) / G.apmTimer) * 60;
    G.playerActions = 0;
    G.apmTimer = 0;
    let avgDist = 300;
    if (G.enemies && G.enemies.length > 0) {
      const sumDist = G.enemies.reduce((acc, e) => acc + (e.d || 0), 0);
      avgDist = sumDist / G.enemies.length;
    }
    const goldBuffer = Math.min(2.0, (G.gold || 0) / 400);
    const speedPenalty = Math.max(0.5, 2.0 - (avgDist / 250));
    const apmFactor = Math.min(2.0, Math.max(0.5, apm / 35));
    const streakFactor = Math.min(1.5, 1 + ((G.wave || 1) - (G.leakedThisWave || 0) * 2) * 0.05);

    G.cer = Math.round((apmFactor * 0.3 + speedPenalty * 0.3 + goldBuffer * 0.2 + streakFactor * 0.2) * 100) / 100;
  }
}

function activateGambit(gambitId) {
  if (!G || typeof CRUCIBLE_GAMBITS === 'undefined' || !CRUCIBLE_GAMBITS[gambitId]) return false;
  const sW = typeof W !== 'undefined' ? W : 960;
  if (G.activeGambit === gambitId) {
    G.activeGambit = null;
    addText(sW / 2, 85, 'CRUCIBLE GAMBIT CLEARED', '#94a3b8', 14);
  } else {
    G.activeGambit = gambitId;
    const gDef = CRUCIBLE_GAMBITS[gambitId];
    addText(sW / 2, 85, 'GAMBIT ACTIVATED: ' + gDef.name.toUpperCase(), gDef.color, 16);
    burst(sW / 2, 85, 25, gDef.color, 120, 0.5, 3.5, true);
    shake(6);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overcharge');
  }
  G.uiDirty = true;
  return true;
}

function canPlacePrism(col, row) {
  if (!G || col < 0 || row < 0 || col >= COLS || row >= ROWS) return false;
  if (pathTile[row][col] || G.grid[row][col]) return false;
  if (G.fuelCells && G.fuelCells.some(fc => !fc.dead && fc.c === col && fc.row === row)) return false;
  const cost = (typeof PHOTON_PRISM_CONFIG !== 'undefined' ? PHOTON_PRISM_CONFIG.cost : 60);
  return G.gold >= cost;
}

function placePrism(col, row) {
  if (!canPlacePrism(col, row)) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return null;
  }
  const conf = typeof PHOTON_PRISM_CONFIG !== 'undefined' ? PHOTON_PRISM_CONFIG : { cost: 60, color: '#38bdf8', glowColor: '#818cf8' };
  G.gold -= conf.cost;
  const prism = {
    id: 'prism_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5),
    type: 'photon_prism',
    name: conf.name || 'Photon Reflection Prism',
    c: col,
    r: row,
    x: col * TILE + TILE / 2,
    y: row * TILE + TILE / 2,
    angle: 0,
    angleIndex: 0,
    color: conf.color || '#38bdf8',
    glowColor: conf.glowColor || '#818cf8',
    hp: 150,
    maxHp: 150,
    active: true
  };
  G.grid[row][col] = prism;
  G.prisms = G.prisms || [];
  G.prisms.push(prism);
  trackPlayerAction();
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('place');
  burst(prism.x, prism.y, 20, prism.color, 100, 0.4, 3, false);
  addRing(prism.x, prism.y, 8, 45, 0.4, prism.glowColor, 3);
  addText(prism.x, prism.y - 20, 'PRISM ALIGNED', prism.color, 12);
  checkSingularityPens();
  G.uiDirty = true;
  return prism;
}

function rotatePrism(prism) {
  if (!prism || prism.type !== 'photon_prism') return;
  prism.angleIndex = ((prism.angleIndex || 0) + 1) % 4;
  prism.angle = prism.angleIndex * (Math.PI / 2);
  trackPlayerAction();
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('click');
  burst(prism.x, prism.y, 12, prism.color, 60, 0.3, 2, false);
  addRing(prism.x, prism.y, 6, 32, 0.3, prism.glowColor, 2);
  checkSingularityPens();
  G.uiDirty = true;
}

function checkSingularityPens() {
  if (!G || !G.prisms || G.prisms.length < 3) {
    G.singularityPens = [];
    return;
  }
  const maxD = (typeof PHOTON_PRISM_CONFIG !== 'undefined' && PHOTON_PRISM_CONFIG.maxLinkDistance) || 320;
  const pens = [];
  const p = G.prisms;
  for (let i = 0; i < p.length - 2; i++) {
    for (let j = i + 1; j < p.length - 1; j++) {
      for (let k = j + 1; k < p.length; k++) {
        const d1 = Math.hypot(p[i].x - p[j].x, p[i].y - p[j].y);
        const d2 = Math.hypot(p[j].x - p[k].x, p[j].y - p[k].y);
        const d3 = Math.hypot(p[k].x - p[i].x, p[k].y - p[i].y);
        if (d1 <= maxD && d2 <= maxD && d3 <= maxD) {
          pens.push({
            p1: p[i], p2: p[j], p3: p[k],
            prisms: [p[i], p[j], p[k]],
            cx: (p[i].x + p[j].x + p[k].x) / 3,
            cy: (p[i].y + p[j].y + p[k].y) / 3
          });
        }
      }
    }
  }
  G.singularityPens = pens;
  if (pens.length > 0 && typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('fusion');
}

function isPointInTriangle(pt, v1, v2, v3) {
  const d1 = (pt.x - v2.x) * (v1.y - v2.y) - (v1.x - v2.x) * (pt.y - v2.y);
  const d2 = (pt.x - v3.x) * (v2.y - v3.y) - (v2.x - v3.x) * (pt.y - v3.y);
  const d3 = (pt.x - v1.x) * (v3.y - v1.y) - (v3.x - v1.x) * (pt.y - v1.y);
  const hasNeg = (d1 < 0) || (d2 < 0) || (d3 < 0);
  const hasPos = (d1 > 0) || (d2 > 0) || (d3 > 0);
  return !(hasNeg && hasPos);
}

function updatePrisms(dt) {
  if (!G || !G.prisms || G.prisms.length === 0) return;
  if (G.singularityPens && G.singularityPens.length > 0 && G.enemies) {
    for (const pen of G.singularityPens) {
      for (const e of G.enemies) {
        if (e.dead) continue;
        if (isPointInTriangle(e, pen.p1, pen.p2, pen.p3)) {
          e.slowT = Math.max(e.slowT || 0, 1.0);
          e.slowAmt = Math.max(e.slowAmt || 0, 0.60);
          if (e.armor && e.armor > 0) {
            e.armor = Math.max(0, e.armor - 5 * dt);
          }
          if (Math.random() < 0.08) {
            addFx('tracer', pen.cx, pen.cy, e.x, e.y, 0.1, '#818cf8', 1.5);
          }
        }
      }
    }
  }
}

function updateEnigmaBoss(dt) {
  if (!G || !G.enemies) return;
  const boss = G.enemies.find(e => !e.dead && e.type === 'boss');
  if (!boss) return;

  const sW = typeof W !== 'undefined' ? W : 960;
  G.enigmaTimer = (G.enigmaTimer || 0) + dt;
  if (G.enigmaTimer >= 8.0) {
    G.enigmaTimer = 0;
    const pols = ['thermal', 'cryo', 'conductive'];
    const curIdx = pols.indexOf(G.enigmaPolarity || 'thermal');
    G.enigmaPolarity = pols[(curIdx + 1) % pols.length];
    const polConf = (typeof ENIGMA_BOSS_CONFIG !== 'undefined' && ENIGMA_BOSS_CONFIG[G.enigmaPolarity]) ? ENIGMA_BOSS_CONFIG[G.enigmaPolarity] : { color: '#f97316', name: 'Thermal' };
    shake(6);
    burst(boss.x, boss.y, 30, polConf.color, 140, 0.6, 4, true);
    addRing(boss.x, boss.y, 15, 80, 0.5, polConf.color, 4);
    addText(boss.x, boss.y - 45, 'POLARITY SHIFT: ' + polConf.name.toUpperCase(), polConf.color, 15);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('emp');
    G.uiDirty = true;
  }

  if (boss.hp <= boss.maxHp * 0.30 && !boss.devastatorActive && !boss.devastatorDefeated) {
    boss.devastatorActive = true;
    G.devastatorTimer = 12.0;
    shake(10);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('dreadnought_horn');
    addText(sW / 2, 75, 'CITADEL DEVASTATOR INITIATED! DESTROY CATALYST PYLONS!', '#ef4444', 18);
    G.catalystPylons = [
      { id: 'pylon_1', x: boss.x - 70, y: boss.y - 50, hp: 180, maxHp: 180, color: '#f43f5e' },
      { id: 'pylon_2', x: boss.x + 70, y: boss.y - 50, hp: 180, maxHp: 180, color: '#38bdf8' },
      { id: 'pylon_3', x: boss.x, y: boss.y + 60, hp: 180, maxHp: 180, color: '#fbbf24' }
    ];
  }

  if (boss.devastatorActive && G.devastatorTimer > 0) {
    G.devastatorTimer -= dt;
    const livePylons = (G.catalystPylons || []).filter(p => p.hp > 0);
    if (livePylons.length === 0) {
      boss.devastatorActive = false;
      boss.devastatorDefeated = true;
      G.devastatorTimer = 0;
      boss.stunT = 6.0;
      shake(12);
      burst(boss.x, boss.y, 40, '#34d399', 180, 0.8, 5, true);
      addText(boss.x, boss.y - 45, 'CITADEL DEVASTATOR SEVERED! BOSS STAGGERED!', '#34d399', 16);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('titan_break');
    } else if (G.devastatorTimer <= 0) {
      G.lives = Math.max(1, G.lives - 10);
      shake(15);
      const bX = typeof BASE_PT !== 'undefined' ? BASE_PT.x : 850;
      const bY = typeof BASE_PT !== 'undefined' ? BASE_PT.y : 300;
      burst(bX, bY, 50, '#ef4444', 200, 1.0, 6, true);
      addText(sW / 2, 85, 'CITADEL DEVASTATOR IMPACT! -10 LIVES!', '#ef4444', 20);
      boss.devastatorActive = false;
      boss.devastatorDefeated = true;
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('orbital_impact');
    }
  }
}

function damageCatalystPylon(pylonId, dmg) {
  if (!G || !G.catalystPylons) return;
  const p = G.catalystPylons.find(py => py.id === pylonId);
  if (!p || p.hp <= 0) return;
  p.hp = Math.max(0, p.hp - dmg);
  burst(p.x, p.y, 6, p.color, 60, 0.3, 2, false);
  if (p.hp <= 0) {
    burst(p.x, p.y, 25, p.color, 120, 0.6, 3.5, true);
    addText(p.x, p.y - 20, 'PYLON DESTROYED!', '#34d399', 13);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shatter');
  }
}

function triggerBulletTime() {
  if (!G || G.state !== 'active') return false;
  if ((G.bulletTimeCd || 0) > 0) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  const sW = typeof W !== 'undefined' ? W : 960;
  const sH = typeof H !== 'undefined' ? H : 540;
  G.bulletTimeT = 4.0;
  G.bulletTimeCd = 45.0;
  G.bulletTimePainted = [];
  trackPlayerAction();
  shake(5);
  addRing(sW / 2, sH / 2, 20, 300, 0.6, '#38bdf8', 4);
  addText(sW / 2, 85, 'BULLET-TIME MATRIX ACTIVE [PAINT TARGETS]', '#38bdf8', 18);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('time_rewind');
  G.uiDirty = true;
  return true;
}

function paintBulletTimeTarget(x, y) {
  if (!G || (G.bulletTimeT || 0) <= 0 || !G.enemies) return false;
  let target = null, nearDist = 36;
  for (const e of G.enemies) {
    if (e.dead) continue;
    const dst = Math.hypot(e.x - x, e.y - y);
    if (dst < nearDist) { nearDist = dst; target = e; }
  }
  if (target && !G.bulletTimePainted.includes(target)) {
    G.bulletTimePainted.push(target);
    trackPlayerAction();
    burst(target.x, target.y, 10, '#38bdf8', 70, 0.3, 2.5, false);
    addText(target.x, target.y - 20, 'MARKED [' + G.bulletTimePainted.length + '/5]', '#38bdf8', 12);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('click');

    if (G.bulletTimePainted.length >= 5) {
      shake(12);
      for (const t of G.bulletTimePainted) {
        if (!t.dead) {
          dealDamage(t, 1500, 'energy', null);
          burst(t.x, t.y, 25, '#38bdf8', 140, 0.5, 4, true);
        }
      }
      const sW = typeof W !== 'undefined' ? W : 960;
      addText(sW / 2, 75, 'ORBITAL EXECUTION CLEAVE! (1500 TRUE DMG)', '#38bdf8', 20);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('orbital_impact');
      G.bulletTimePainted = [];
    }
    return true;
  }
  return false;
}

function triggerRhythmOverclock(tower, timingQuality) {
  if (!tower) return;
  trackPlayerAction();
  if (timingQuality === 'perfect') {
    tower.overclockT = 20;
    tower.heat = 0;
    tower.rhythmSync = true;
    burst(tower.x, tower.y, 30, '#fbbf24', 150, 0.6, 4, true);
    addRing(tower.x, tower.y, 10, 75, 0.5, '#fbbf24', 4);
    addText(tower.x, tower.y - 28, 'PERFECT SYNCHRONIZATION! (+100% SPD / 0 HEAT)', '#fbbf24', 14);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overcharge');
  } else if (timingQuality === 'miss') {
    tower.stunT = 3.0;
    burst(tower.x, tower.y, 20, '#ef4444', 100, 0.5, 3, false);
    addText(tower.x, tower.y - 25, 'THERMAL BACKFIRE! (STUNNED 3s)', '#ef4444', 13);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
  } else {
    tower.overclockT = 15;
    burst(tower.x, tower.y, 20, '#f59e0b', 120, 0.5, 3.5, false);
    addText(tower.x, tower.y - 25, 'OVERCLOCKED (+50% SPD)', '#f59e0b', 13);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overcharge');
  }
  G.uiDirty = true;
}

function applyPandoraRelic(relicId) {
  if (!G || typeof PANDORA_RELICS === 'undefined' || !PANDORA_RELICS[relicId]) return false;
  G.pandoraRelics = G.pandoraRelics || {};
  G.pandoraRelics[relicId] = true;
  const r = PANDORA_RELICS[relicId];
  const sW = typeof W !== 'undefined' ? W : 960;
  const sH = typeof H !== 'undefined' ? H : 540;
  burst(sW / 2, sH / 2, 35, r.color, 160, 0.7, 4, true);
  addText(sW / 2, 85, 'PANDORA RELIC BOUND: ' + r.name.toUpperCase(), r.color, 16);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('vault_open');
  G.uiDirty = true;
  return true;
}

function spawnMidasCoin(x, y, goldVal) {
  if (!G) return;
  G.midasCoins = G.midasCoins || [];
  G.midasCoins.push({
    x, y, gold: goldVal || 10,
    life: 3.5, maxLife: 3.5,
    r: 12
  });
}

function collectMidasCoin(coin) {
  if (!G || !coin || !G.midasCoins) return;
  const idx = G.midasCoins.indexOf(coin);
  if (idx !== -1) {
    G.midasCoins.splice(idx, 1);
    G.gold += coin.gold;
    burst(coin.x, coin.y, 10, '#fbbf24', 60, 0.3, 2, false);
    addText(coin.x, coin.y - 15, '+' + coin.gold + 'G', '#fbbf24', 12);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('coin');
    G.uiDirty = true;
  }
}

function updateMidasCoins(dt) {
  if (!G || !G.midasCoins || G.midasCoins.length === 0) return;
  for (let i = G.midasCoins.length - 1; i >= 0; i--) {
    const c = G.midasCoins[i];
    c.life -= dt;
    if (c.life <= 0) {
      G.midasCoins.splice(i, 1);
      burst(c.x, c.y, 10, '#94a3b8', 50, 0.3, 2, false);
      addText(c.x, c.y - 12, 'COIN EXPIRED', '#94a3b8', 10);
    }
  }
}

/* ============================================================
   BASTION TD 11.0: THE INFINITE CHRONICLES - SYSTEMS ENGINE
   ============================================================ */

function generateChimeraDraft() {
  const pKeys = (typeof CHIMERA_PREFIXES !== 'undefined') ? Object.keys(CHIMERA_PREFIXES) : ['glacial', 'thermobaric', 'singularity'];
  const sKeys = (typeof CHIMERA_SUFFIXES !== 'undefined') ? Object.keys(CHIMERA_SUFFIXES) : ['of_ricochet', 'of_execution', 'of_fission'];
  const choices = [];
  for (let i = 0; i < 3; i++) {
    const pKey = pKeys[(Math.floor(Math.random() * pKeys.length) + i) % pKeys.length];
    const sKey = sKeys[(Math.floor(Math.random() * sKeys.length) + i) % sKeys.length];
    choices.push({
      id: 'draft_' + i + '_' + pKey + '_' + sKey,
      prefix: CHIMERA_PREFIXES[pKey] || { id: pKey, name: pKey, color: '#38bdf8' },
      suffix: CHIMERA_SUFFIXES[sKey] || { id: sKey, name: sKey, color: '#fbbf24' }
    });
  }
  return choices;
}

function applyChimeraAffix(tower, prefixId, suffixId) {
  if (!tower) return false;
  tower.chimeraPrefix = prefixId;
  tower.chimeraSuffix = suffixId;
  const p = (typeof CHIMERA_PREFIXES !== 'undefined' && CHIMERA_PREFIXES[prefixId]) || { name: prefixId, color: '#38bdf8' };
  const s = (typeof CHIMERA_SUFFIXES !== 'undefined' && CHIMERA_SUFFIXES[suffixId]) || { name: suffixId, color: '#fbbf24' };
  const baseName = (TD[tower.type] && TD[tower.type].name) || 'Tower';
  tower.chimeraName = p.name + ' ' + baseName + ' ' + s.name;
  burst(tower.x, tower.y, 25, p.color, 120, 0.5, 3.5, true);
  addRing(tower.x, tower.y, 10, 60, 0.45, s.color, 4);
  addText(tower.x, tower.y - 28, 'CHIMERA INFUSION: ' + tower.chimeraName.toUpperCase(), p.color, 14);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('upgrade');
  G.uiDirty = true;
  return true;
}

function applyRuleBendingRelic(relicId) {
  if (!G || typeof RULE_BENDING_RELICS === 'undefined' || !RULE_BENDING_RELICS[relicId]) return false;
  G.ruleRelics = G.ruleRelics || {};
  G.ruleRelics[relicId] = true;
  const r = RULE_BENDING_RELICS[relicId];
  const sW = typeof W !== 'undefined' ? W : 960;
  burst(sW / 2, 90, 30, r.color, 150, 0.6, 4, true);
  addText(sW / 2, 85, '★ PRISMATIC RELIC BOUND: ' + r.name.toUpperCase() + ' ★', r.color, 16);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('vault_open');
  G.uiDirty = true;
  return true;
}

function evolveNemesisGenome() {
  if (!G || !G.damageTrack || typeof NEMESIS_GENOME_TRAITS === 'undefined') return;
  const dtTrack = G.damageTrack;
  const phys = dtTrack.phys || 0;
  const cryo = dtTrack.cryo || 0;
  const energy = (dtTrack.energy || 0) + (dtTrack.plasma || 0);
  const total = phys + cryo + energy;
  if (total < 100) return;

  let selected = 'kinetic_dissipation';
  if (cryo / total >= 0.40) {
    selected = 'cryo_metabolic';
  } else if (energy / total >= 0.50) {
    selected = 'resonance_stealth';
  } else if (phys / total >= 0.55) {
    selected = 'kinetic_dissipation';
  } else {
    selected = 'swarm_fission';
  }

  G.nemesisGenome = selected;
  const trait = NEMESIS_GENOME_TRAITS[selected];
  const sW = typeof W !== 'undefined' ? W : 960;
  shake(8);
  burst(sW / 2, 95, 25, trait.color, 140, 0.6, 3.5, true);
  addText(sW / 2, 90, '★ NEMESIS HIVE ADAPTED: ' + trait.name.toUpperCase() + ' ★', trait.color, 16);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('alpha_roar');
  G.uiDirty = true;
}

function triggerDynamicPathMorph(type) {
  if (!G || G.dynamicPathMorphed) return false;
  G.dynamicPathMorphed = true;
  const morphType = type || 'bio_excavation';
  const sW = typeof W !== 'undefined' ? W : 960;
  const sH = typeof H !== 'undefined' ? H : 540;
  shake(12);

  if (morphType === 'bio_excavation') {
    if (G.destructibleCrags && G.destructibleCrags.length > 0) {
      const crag = G.destructibleCrags[0];
      crag.collapsed = true;
      if (typeof triggerRockslide === 'function') triggerRockslide(crag);
    }
    burst(sW / 2, sH / 2, 35, '#84cc16', 180, 0.7, 4, true);
    addText(sW / 2, 85, '⚠️ SECTOR ENTROPY: BIO-EXCAVATION CREATED NEW DETOUR!', '#84cc16', 16);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('rockslide');
  } else {
    burst(sW / 2, sH / 2, 35, '#f97316', 180, 0.7, 4, true);
    addText(sW / 2, 85, '⚠️ TECTONIC SUBDUCTION: ROAD MELTED INTO LAVA!', '#f97316', 16);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('soil_burn');
  }
  G.uiDirty = true;
  return true;
}

function triggerChaosIncursion(incursionId) {
  if (!G || G.chaosIncursion || typeof CHAOS_INCURSIONS === 'undefined') return false;
  const inc = CHAOS_INCURSIONS[incursionId] || CHAOS_INCURSIONS.smuggler_heist;
  G.chaosIncursion = inc.id;
  G.chaosTimer = inc.duration || 15.0;
  const sW = typeof W !== 'undefined' ? W : 960;
  shake(10);
  burst(sW / 2, 80, 30, inc.color, 160, 0.7, 4, true);
  addText(sW / 2, 80, '⚡ CHAOS INCURSION DETECTED: ' + inc.name.toUpperCase(), inc.color, 16);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('syndicate_drop');
  G.uiDirty = true;
  return true;
}

function resolveChaosIncursion(success) {
  if (!G || !G.chaosIncursion || typeof CHAOS_INCURSIONS === 'undefined') return;
  const inc = CHAOS_INCURSIONS[G.chaosIncursion];
  const sW = typeof W !== 'undefined' ? W : 960;
  if (success && inc) {
    if (inc.rewardGold) G.gold = (G.gold || 0) + inc.rewardGold;
    if (inc.rewardCores && typeof addCores === 'function') addCores(inc.rewardCores);
    burst(sW / 2, 90, 30, '#fbbf24', 160, 0.6, 4, true);
    addText(sW / 2, 90, '★ INCURSION NEUTRALIZED! +' + (inc.rewardGold || 150) + 'G REWARD! ★', '#fbbf24', 16);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('victory');
  } else {
    addText(sW / 2, 90, 'INCURSION TIMED OUT / ESCAPED', '#94a3b8', 14);
  }
  G.chaosIncursion = null;
  G.chaosTimer = 0;
  G.uiDirty = true;
}

function toggleQuantumHeatModifier(modId) {
  if (!G || typeof QUANTUM_HEAT_MODIFIERS === 'undefined' || !QUANTUM_HEAT_MODIFIERS[modId]) return;
  G.activeHeatModifiers = G.activeHeatModifiers || [];
  const idx = G.activeHeatModifiers.indexOf(modId);
  if (idx !== -1) {
    G.activeHeatModifiers.splice(idx, 1);
  } else {
    G.activeHeatModifiers.push(modId);
  }
  G.currentHeat = G.activeHeatModifiers.reduce((acc, k) => acc + (QUANTUM_HEAT_MODIFIERS[k].heat || 0), 0);
  G.uiDirty = true;
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('click');
}

function startExpeditionNode(nodeId) {
  if (!G || !G.expedition || !G.expedition.nodes) return false;
  const node = G.expedition.nodes.find(n => n.id === nodeId);
  if (!node || (!node.active && !node.cleared)) return false;
  G.expedition.currentNodeId = nodeId;
  G.expedition.history = G.expedition.history || [];
  G.expedition.history.push(nodeId);

  // Load sector corresponding to this node
  if (node.sectorId && typeof loadSector === 'function') {
    loadSector(node.sectorId);
  }

  // Node specific setup
  if (node.type === 'elite') {
    G.activeGambit = 'meltdown';
  } else if (node.type === 'rest_depot') {
    if (G.megastructures) {
      for (const ms of G.megastructures) {
        ms.durability = ms.maxDurability || 3;
        ms.isBroken = false;
        ms.active = true;
      }
    }
    G.lives = Math.min(25, (G.lives || 20) + 5);
  }

  G.uiDirty = true;
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('upgrade');
  return true;
}

function completeExpeditionNode() {
  if (!G || !G.expedition || !G.expedition.currentNodeId) return;
  const node = G.expedition.nodes.find(n => n.id === G.expedition.currentNodeId);
  if (node) {
    node.cleared = true;
    node.active = false;
    if (node.connections) {
      for (const nextId of node.connections) {
        const nextNode = G.expedition.nodes.find(n => n.id === nextId);
        if (nextNode) nextNode.active = true;
      }
    }
  }
  G.chimeraDraft = generateChimeraDraft();
  G.uiDirty = true;
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('victory');
}

function updateInfiniteChronicles(dt) {
  if (!G || G.state !== 'active') return;
  if (G.chaosTimer > 0) {
    G.chaosTimer -= dt;
    if (G.chaosTimer <= 0) {
      resolveChaosIncursion(false);
    }
  }
}

/* ============================================================
   BASTION TD 13.0: VISCERAL RESONANCE & KINETIC TRANSCENDENCE
   ============================================================ */

function triggerCitadelAegis() {
  if (!G || G.aegisTriggeredThisMatch) return;
  G.aegisTriggeredThisMatch = true;
  const cfg = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.aegis) ? VISCERAL_CONFIG.aegis : {
    bulletTimeDuration: 3.0,
    bulletTimeScale: 0.35,
    overchargeDuration: 10.0,
    repulsorPushTiles: 3
  };
  G.aegisLockdownT = cfg.bulletTimeDuration;
  G.aegisOverchargeT = cfg.overchargeDuration;

  // Repulsor Shockwave pushing all active hostiles 3 tiles back
  const pushDist = (cfg.repulsorPushTiles || 3) * TILE;
  for (const enemy of (G.enemies || [])) {
    if (enemy && !enemy.dead && !enemy.isImmune) {
      enemy.d = Math.max(0, enemy.d - pushDist);
      if (typeof posAt === 'function') {
        const p = posAt(enemy.d, enemy.seg, enemy.pathId);
        enemy.x = p.x; enemy.y = p.y;
      }
    }
  }

  // Visual shockwave & sound
  if (typeof shake === 'function') shake(18);
  if (typeof addRing === 'function' && typeof BASE_PT !== 'undefined') {
    addRing(BASE_PT.x, BASE_PT.y, 20, 320, 0.8, '#06b6d4', 6);
    addRing(BASE_PT.x, BASE_PT.y, 40, 500, 1.2, '#38bdf8', 4);
    burst(BASE_PT.x, BASE_PT.y, 35, '#38bdf8', 250, 0.9, 4, true);
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('nuke');
  G.banner = {
    text: '★ CITADEL AEGIS PROTOCOL: REPULSOR BURST! ★',
    color: '#38bdf8',
    sub: 'BULLET-TIME ACTIVE · OVERCHARGED WEAPONS GRID ONLINE (10s)',
    t: 3.5
  };
  triggerMechVoiceLine('aegis');
}

function checkCitadelAegis() {
  if (!G || G.aegisTriggeredThisMatch || G.lives <= 0) return;
  const thresh = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.aegis && VISCERAL_CONFIG.aegis.triggerLifeThreshold) ? VISCERAL_CONFIG.aegis.triggerLifeThreshold : 2;
  if (G.lives <= thresh) {
    triggerCitadelAegis();
  }
}

function triggerTitanParry() {
  if (!G || !G.incomingMortars || G.incomingMortars.length === 0) return false;
  const mx = (G.mech && G.mech.x) ? G.mech.x : (typeof BASE_PT !== 'undefined' ? BASE_PT.x : 850);
  const my = (G.mech && G.mech.y) ? G.mech.y : (typeof BASE_PT !== 'undefined' ? BASE_PT.y : 300);
  const parryDist = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.parry && VISCERAL_CONFIG.parry.distancePx) ? VISCERAL_CONFIG.parry.distancePx : 75;

  let parried = false;
  for (const m of G.incomingMortars) {
    if (m.reflected) continue;
    const dist = Math.hypot(m.x - mx, m.y - my);
    if (dist <= parryDist) {
      m.reflected = true;
      m.progress = 0;
      m.sx = m.x; m.sy = m.y;
      m.tx = (m.src && !m.src.dead) ? m.src.x : (m.originX || (mx - 320));
      m.ty = (m.src && !m.src.dead) ? m.src.y : (m.originY || my);
      m.speed = 1.6;
      m.damage *= ((typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.parry && VISCERAL_CONFIG.parry.reflectedDamageMultiplier) ? VISCERAL_CONFIG.parry.reflectedDamageMultiplier : 3.5);
      parried = true;
      break;
    }
  }

  if (parried) {
    G.hitStopT = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.parry && VISCERAL_CONFIG.parry.hitStopDuration) ? VISCERAL_CONFIG.parry.hitStopDuration : 0.12;
    if (typeof shake === 'function') shake(8.0);
    if (typeof addRing === 'function') addRing(mx, my, 15, 90, 0.35, '#38bdf8', 4);
    if (typeof burst === 'function') burst(mx, my, 20, '#38bdf8', 180, 0.45, 3.5, true);
    if (typeof addText === 'function') addText(mx, my - 25, '★ CRITICAL PARRY! 350% DAMAGE ★', '#38bdf8', 16);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('nuke');
    triggerMechVoiceLine('parry');
    return true;
  }
  return false;
}

function spawnHostileMortar(sx, sy, tx, ty, src) {
  if (!G) return null;
  G.incomingMortars = G.incomingMortars || [];
  const m = {
    id: ++eid,
    sx: sx,
    sy: sy,
    tx: tx,
    ty: ty,
    originX: sx,
    originY: sy,
    x: sx,
    y: sy,
    progress: 0,
    speed: 0.65,
    radius: 45,
    damage: 240,
    reflected: false,
    src: src
  };
  G.incomingMortars.push(m);
  return m;
}

function detonateMortar(m) {
  if (m.reflected) {
    if (typeof shake === 'function') shake(10.0);
    burst(m.tx, m.ty, 25, '#38bdf8', 160, 0.6, 4, true);
    addRing(m.tx, m.ty, 20, 110, 0.4, '#38bdf8', 3);
    addText(m.tx, m.ty - 20, 'PARRIED BLAST! ' + Math.round(m.damage), '#38bdf8', 18);
    for (const e of (G.enemies || [])) {
      if (!e.dead && Math.hypot(e.x - m.tx, e.y - m.ty) <= (m.radius || 50) * 1.5) {
        dealDamage(e, m.damage, 'plasma', null);
        e.staggerT = 2.5;
      }
    }
    if (m.isHeraldReflect && G) {
      const cfg30 = (typeof getAlchemicalCfg === 'function') ? getAlchemicalCfg().weavers : { heraldJackpotCores: 2 };
      for (const foe of (G.enemies || [])) {
        if (!foe.dead && foe.shield > 0) { foe.shield = 0; foe.shieldT = 0; }
      }
      if (typeof addCores === 'function') addCores(cfg30.heraldJackpotCores || 2);
      if (typeof addText === 'function') addText(m.tx, m.ty - 38, '★ HERALD COUNTER-BATTERY: ALL SHIELDS SHATTERED & +2 CORES! ★', '#fde047', 15);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('victory');
    }
  } else {
    if (typeof shake === 'function') shake(8.0);
    burst(m.tx, m.ty, 20, '#f97316', 130, 0.5, 3.5, true);
    addRing(m.tx, m.ty, 15, 80, 0.4, '#ea580c', 3);
    if (m.suppressSiphon && G.towers) {
      for (const tw of G.towers) {
        if (Math.hypot(tw.x - m.tx, tw.y - m.ty) <= 75) {
          tw.siphonSuppressedT = 6.0;
          if (typeof addText === 'function') addText(tw.x, tw.y - 20, 'SIPHON JAMMED!', '#f59e0b', 11);
        }
      }
    }
    if (G.mech && G.mech.active && Math.hypot(G.mech.x - m.tx, G.mech.y - m.ty) <= (m.radius || 45)) {
      G.mech.hp = Math.max(0, G.mech.hp - 120);
      addText(G.mech.x, G.mech.y - 20, '-120 MECH HP', '#ef4444', 14);
    }
    if (G.moltenSlags) {
      G.moltenSlags.push({
        id: ++eid,
        x: m.tx,
        y: m.ty,
        r: 38,
        life: 8.0,
        maxLife: 8.0
      });
    }
  }
}

function spawnOverkillDebris(x, y, color, overkill) {
  if (!G || !G.debris) return;
  const count = Math.min(6, Math.max(3, Math.floor(overkill / 20) + 3));
  for (let i = 0; i < count; i++) {
    if (G.debris.length >= 32) {
      G.debris.shift();
    }
    const angle = Math.random() * Math.PI * 2;
    const speed = 70 + Math.random() * 140;
    G.debris.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      baseY: y,
      floorY: y + 20 + Math.random() * 25,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      gy: 280,
      restitution: 0.55,
      angle: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 12,
      size: 3 + Math.random() * 4,
      color: color || '#94a3b8',
      life: 1.8,
      maxLife: 1.8
    });
  }
}

function triggerChronosSpear(tx, ty) {
  if (!G) return false;
  if (G.chronosSpearAvailable === false) {
    if (typeof addText === 'function') addText(tx, ty - 20, 'ORBITAL SPEAR RECHARGING!', '#ef4444', 13);
    return false;
  }
  G.chronosSpearAvailable = false;
  G.chronosSpearActive = {
    tx: tx,
    ty: ty,
    t: 0,
    state: 'targeting',
    maxT: (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.chronosSpear && VISCERAL_CONFIG.chronosSpear.laserWarmup) ? VISCERAL_CONFIG.chronosSpear.laserWarmup : 1.0
  };
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('target');
  if (typeof addText === 'function') addText(tx, ty - 30, '⚡ CHRONOS SPEAR TARGET LOCKED ⚡', '#38bdf8', 15);
  G.banner = {
    text: '⚡ CHRONOS TUNGSTEN SPEAR INCOMING ⚡',
    color: '#38bdf8',
    sub: 'HYPERSONIC KINETIC ORBITAL IMPACT DETECTED',
    t: 2.5
  };
  return true;
}

function executeChronosSpearImpact(sp) {
  const tx = sp.tx, ty = sp.ty;
  const cfg = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.chronosSpear) ? VISCERAL_CONFIG.chronosSpear : { hpDamagePct: 0.70, shake: 22.0, chasmRadius: 110 };
  if (typeof shake === 'function') shake(cfg.shake || 22.0);
  if (typeof burst === 'function') {
    burst(tx, ty, 45, '#38bdf8', 280, 0.8, 5, true);
    burst(tx, ty, 30, '#f59e0b', 200, 0.7, 4, true);
  }
  if (typeof addRing === 'function') {
    addRing(tx, ty, 20, 240, 0.7, '#38bdf8', 6);
    addRing(tx, ty, 40, 360, 1.1, '#67e8f9', 4);
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('nuke');

  let primaryTarget = null;
  let highestHp = 0;
  for (const e of (G.enemies || [])) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - tx, e.y - ty);
    if (d <= (cfg.chasmRadius || 110)) {
      if (e.maxHp > highestHp) {
        highestHp = e.maxHp;
        primaryTarget = e;
      }
    }
  }

  if (primaryTarget) {
    const bigDmg = Math.round(primaryTarget.maxHp * (cfg.hpDamagePct || 0.70));
    dealDamage(primaryTarget, bigDmg, 'phys', null, { isSpear: true });
    if (typeof addText === 'function') addText(primaryTarget.x, primaryTarget.y - 25, 'ORBITAL OBLITERATION: ' + bigDmg, '#38bdf8', 18);
  }

  for (const e of (G.enemies || [])) {
    if (e.dead) continue;
    if (Math.hypot(e.x - tx, e.y - ty) <= (cfg.chasmRadius || 110)) {
      dealDamage(e, 800, 'plasma', null);
      e.staggerT = 3.0;
    }
  }
}

function updateChronosChasm(sp, dt) {
  const tx = sp.tx, ty = sp.ty;
  const rad = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.chronosSpear && VISCERAL_CONFIG.chronosSpear.chasmRadius) ? VISCERAL_CONFIG.chronosSpear.chasmRadius : 110;
  for (const e of (G.enemies || [])) {
    if (e.dead) continue;
    const dist = Math.hypot(e.x - tx, e.y - ty);
    if (dist <= rad && dist > 10) {
      const pullForce = (1 - dist / rad) * 120 * dt;
      const angle = Math.atan2(ty - e.y, tx - e.x);
      e.x += Math.cos(angle) * pullForce;
      e.y += Math.sin(angle) * pullForce;
      dealDamage(e, 90 * dt, 'energy', null, { isChasm: true });
    }
  }
}

function setMechCompanionMode(mode) {
  if (!G) return 'bulwark';
  const validModes = ['bulwark', 'hunter', 'sentry'];
  if (!mode || !validModes.includes(mode)) {
    const idx = validModes.indexOf(G.mechCompanionMode || 'bulwark');
    mode = validModes[(idx + 1) % validModes.length];
  }
  G.mechCompanionMode = mode;
  if (typeof addText === 'function' && G.mech) {
    addText(G.mech.x, G.mech.y - 30, 'DOCTRINE: ' + mode.toUpperCase(), '#38bdf8', 14);
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('click');
  triggerMechVoiceLine('engage');
  G.uiDirty = true;
  return mode;
}

function triggerMechVoiceLine(key) {
  if (!G) return;
  const lines = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.mechRadio && VISCERAL_CONFIG.mechRadio.voiceLines) ? VISCERAL_CONFIG.mechRadio.voiceLines : null;
  if (!lines || !lines[key]) return;
  G.mechRadioMessage = {
    text: lines[key],
    t: 3.5,
    key: key,
    color: key === 'critical' ? '#ef4444' : key === 'parry' ? '#38bdf8' : '#fbbf24'
  };
}

function updateMechAutonomousBehavior(dt) {
  const m = G.mech;
  if (!m || m.active || m.isDocked) return;
  const mode = G.mechCompanionMode || 'bulwark';

  let target = null;
  if (mode === 'hunter') {
    let maxHp = 0;
    for (const e of (G.enemies || [])) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - m.x, e.y - m.y);
      if (d <= 320 && e.hp > maxHp) {
        maxHp = e.hp;
        target = e;
      }
    }
  } else if (mode === 'sentry') {
    let minDist = 260;
    for (const e of (G.enemies || [])) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - m.x, e.y - m.y);
      if (d < minDist && (e.type === 'runner' || e.type === 'swarmer' || e.type === 'splitter' || d < 180)) {
        minDist = d;
        target = e;
      }
    }
  } else {
    let minDist = 200;
    for (const e of (G.enemies || [])) {
      if (e.dead) continue;
      const d = Math.hypot(e.x - m.x, e.y - m.y);
      if (d < minDist) {
        minDist = d;
        target = e;
      }
    }
    for (const t of (G.towers || [])) {
      if (Math.hypot(t.x - m.x, t.y - m.y) <= 140) {
        t.mechBulwarkBuff = 0.5;
      }
    }
  }

  if (target) {
    m.facing = Math.atan2(target.y - m.y, target.x - m.x);
    const d = Math.hypot(target.x - m.x, target.y - m.y);
    if (d > 70 && mode === 'hunter') {
      m.x += Math.cos(m.facing) * 90 * dt;
      m.y += Math.sin(m.facing) * 90 * dt;
    }
    if (d <= 80 && m.bladeCd <= 0) {
      m.bladeCd = 1.4;
      m.swingT = 1.0;
      dealDamage(target, 360, 'phys', m);
      burst(target.x, target.y, 8, '#38bdf8', 90, 0.3, 2.5, false);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('hit');
    } else if (m.vulcanCd <= 0) {
      m.vulcanCd = 0.14;
      dealDamage(target, 28, 'phys', m);
      addFx('tracer', m.x, m.y, target.x, target.y, 0.08, '#fbbf24', 2);
    }
  }
}

function updateVisceralSystems(dt) {
  if (!G) return;

  // 1. Kill streak timer decay
  if (G.killStreakTimer > 0) {
    G.killStreakTimer -= dt;
    if (G.killStreakTimer <= 0) {
      G.killStreak = 0;
    }
  }

  // 2. Recent elements decay & Harmonic Cadence timer
  if (G.recentElements) {
    for (const k in G.recentElements) {
      if (G.recentElements[k] > 0) {
        G.recentElements[k] = Math.max(0, G.recentElements[k] - dt);
      }
    }
  }
  if (G.harmonicCadenceT > 0) {
    G.harmonicCadenceT = Math.max(0, G.harmonicCadenceT - dt);
  }

  // 3. Citadel Aegis Protocol Overcharge timer
  if (G.aegisOverchargeT > 0) {
    G.aegisOverchargeT = Math.max(0, G.aegisOverchargeT - dt);
  }

  // 4. Debris physics
  if (G.debris && G.debris.length > 0) {
    for (let i = G.debris.length - 1; i >= 0; i--) {
      const d = G.debris[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.vy += (d.gy || 280) * dt;
      d.angle = (d.angle || 0) + (d.vrot || 4) * dt;
      d.life -= dt;
      const floor = d.floorY || (d.baseY + 30);
      if (d.y > floor) {
        d.y = floor;
        d.vy = -d.vy * (d.restitution || 0.55);
        d.vx *= 0.72;
        if (Math.abs(d.vy) < 12) { d.vy = 0; d.vx *= 0.85; }
      }
      if (d.life <= 0) {
        G.debris.splice(i, 1);
      }
    }
  }

  // 5. Molten Slags decay
  if (G.moltenSlags && G.moltenSlags.length > 0) {
    for (let i = G.moltenSlags.length - 1; i >= 0; i--) {
      const s = G.moltenSlags[i];
      s.life -= dt;
      if (s.life <= 0) {
        G.moltenSlags.splice(i, 1);
      }
    }
  }

  // 6. Incoming Mortars
  if (G.incomingMortars && G.incomingMortars.length > 0) {
    for (let i = G.incomingMortars.length - 1; i >= 0; i--) {
      const m = G.incomingMortars[i];
      m.progress += dt * m.speed;
      m.x = lerp(m.sx, m.tx, m.progress);
      const arcH = Math.sin(Math.min(1, m.progress) * Math.PI) * 70;
      m.y = lerp(m.sy, m.ty, m.progress) - arcH;
      if (m.progress >= 1.0) {
        detonateMortar(m);
        G.incomingMortars.splice(i, 1);
      }
    }
  }

  // 7. Chronos Spear update
  if (G.chronosSpearActive) {
    const sp = G.chronosSpearActive;
    sp.t += dt;
    if (sp.state === 'targeting') {
      if (sp.t >= sp.maxT) {
        executeChronosSpearImpact(sp);
        sp.state = 'chasm';
        sp.t = 0;
        sp.maxT = (typeof VISCERAL_CONFIG !== 'undefined' && VISCERAL_CONFIG.chronosSpear && VISCERAL_CONFIG.chronosSpear.gravityChasmDuration) ? VISCERAL_CONFIG.chronosSpear.gravityChasmDuration : 8.0;
      }
    } else if (sp.state === 'chasm') {
      updateChronosChasm(sp, dt);
      if (sp.t >= sp.maxT) {
        G.chronosSpearActive = null;
      }
    }
  }

  // 8. Autonomous Titan Mech AI Companion Behavior
  if (G.mech && !G.mech.active && !G.mech.isDocked) {
    updateMechAutonomousBehavior(dt);
  }

  // 9. Mech Radio Comms Message decay
  if (G.mechRadioMessage) {
    G.mechRadioMessage.t -= dt;
    if (G.mechRadioMessage.t <= 0) {
      G.mechRadioMessage = null;
    }
  }

  // 10. 14.0 The Omni-Resonance Matrix Updates
  if (typeof updateHyperEvolutionSystems === 'function') {
    updateHyperEvolutionSystems(dt);
  }
}

/* ============================================================
   BASTION TD 14.0: THE OMNI-RESONANCE MATRIX STATE ENGINE
   ============================================================ */

function craftCustomTower(chassisId, payloadId, cpuId, col, row) {
  if (!G) return null;
  const cfg = typeof FRANKENSTEIN_FOUNDRY_CONFIG !== 'undefined' ? FRANKENSTEIN_FOUNDRY_CONFIG : null;
  if (!cfg || !cfg.chassis[chassisId] || !cfg.payloads[payloadId] || !cfg.cpus[cpuId]) return null;
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return null;
  if (pathTile[row][col] || G.grid[row][col]) return null;

  const ch = cfg.chassis[chassisId];
  const pl = cfg.payloads[payloadId];
  const cpu = cfg.cpus[cpuId];
  const totalCost = ch.cost + 75;

  if (G.gold < totalCost) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return null;
  }

  G.gold -= totalCost;
  const tower = {
    id: ++eid,
    type: 'custom',
    isCustom: true,
    chassis: chassisId,
    payload: payloadId,
    cpu: cpuId,
    c: col,
    r: row,
    row: row,
    x: col * TILE + TILE / 2,
    y: row * TILE + TILE / 2,
    anchorX: col * TILE + TILE / 2,
    anchorY: row * TILE + TILE / 2,
    orbitAngle: 0,
    hp: ch.hp,
    maxHp: ch.hp,
    range: pl.range * (ch.rangeMult || 1.0),
    rate: pl.rate,
    shotsFired: 0,
    kills: 0,
    dmg: 0,
    heat: 0,
    tier: 1,
    recoilRamp: 0,
    overchargeT: 0,
    empT: 0,
    color: pl.color || ch.color
  };

  G.towers.push(tower);
  G.grid[row][col] = tower;
  G.customChassis.push(tower);

  if (typeof burst === 'function') burst(tower.x, tower.y, 20, tower.color, 140, 0.5, 3.5, true);
  if (typeof addRing === 'function') addRing(tower.x, tower.y, 10, 80, 0.4, tower.color, 3);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('fusion');
  if (typeof addText === 'function') addText(tower.x, tower.y - 25, 'FRANKENSTEIN WEAPON CRAFTED!', tower.color, 14);

  G.banner = {
    text: '★ CUSTOM FRANKENSTEIN WEAPON ASSEMBLED ★',
    color: tower.color,
    sub: ch.name + ' · ' + pl.name + ' · ' + cpu.name,
    t: 2.8
  };
  G.uiDirty = true;
  return tower;
}

function titanLiftTower() {
  if (!G || !G.mech) return false;
  if (G.carriedTower) return false;
  const mx = G.mech.x, my = G.mech.y;
  const liftRange = (typeof TITAN_EXOSUIT_CONFIG !== 'undefined' && TITAN_EXOSUIT_CONFIG.liftRange) ? TITAN_EXOSUIT_CONFIG.liftRange : 60;

  let nearest = null, minDist = liftRange;
  for (const t of (G.towers || [])) {
    if (t.isCarried) continue;
    const d = Math.hypot(t.x - mx, t.y - my);
    if (d <= minDist) {
      minDist = d;
      nearest = t;
    }
  }

  if (nearest) {
    if (nearest.row !== undefined && nearest.c !== undefined && G.grid[nearest.row] && G.grid[nearest.row][nearest.c] === nearest) {
      G.grid[nearest.row][nearest.c] = null;
    }
    nearest.isCarried = true;
    G.carriedTower = nearest;
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('mech_grapple');
    if (typeof addText === 'function') addText(mx, my - 35, '★ TOWER LIFTED! [E] TO DEPLOY ★', '#38bdf8', 15);
    if (typeof burst === 'function') burst(mx, my, 12, '#38bdf8', 80, 0.35, 2.5, true);
    G.uiDirty = true;
    return true;
  }
  return false;
}

function titanDeployTower(col, row) {
  if (!G || !G.carriedTower) return false;
  if (col < 0 || row < 0 || col >= COLS || row >= ROWS) return false;
  if (pathTile[row][col] || G.grid[row][col]) {
    if (typeof addText === 'function' && G.mech) addText(G.mech.x, G.mech.y - 25, 'CANNOT DEPLOY HERE!', '#ef4444', 13);
    return false;
  }

  const t = G.carriedTower;
  t.c = col;
  t.r = row;
  t.row = row;
  t.x = col * TILE + TILE / 2;
  t.y = row * TILE + TILE / 2;
  if (t.isCustom) {
    t.anchorX = t.x;
    t.anchorY = t.y;
  }
  t.isCarried = false;
  G.grid[row][col] = t;
  G.carriedTower = null;

  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('place');
  if (typeof burst === 'function') burst(t.x, t.y, 16, '#38bdf8', 90, 0.4, 3, true);
  if (typeof addText === 'function') addText(t.x, t.y - 25, 'TOWER DEPLOYED!', '#38bdf8', 14);
  G.uiDirty = true;
  return true;
}

function titanToggleLift() {
  if (!G || !G.mech) return false;
  if (G.carriedTower) {
    const col = Math.floor(G.mech.x / TILE);
    const row = Math.floor(G.mech.y / TILE);
    if (row >= 0 && row < ROWS && col >= 0 && col < COLS && !pathTile[row][col] && !G.grid[row][col]) {
      return titanDeployTower(col, row);
    }
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        const nr = row + dr, nc = col + dc;
        if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS && !pathTile[nr][nc] && !G.grid[nr][nc]) {
          return titanDeployTower(nc, nr);
        }
      }
    }
    return false;
  } else {
    return titanLiftTower();
  }
}

function tetherTowerOvercharge(targetTower) {
  if (!G || !G.mech || !targetTower) return false;
  const cfg = typeof TITAN_EXOSUIT_CONFIG !== 'undefined' ? TITAN_EXOSUIT_CONFIG : { overchargeTetherCost: 25, overchargeTetherDuration: 8.0 };
  if (G.mech.battery < (cfg.overchargeTetherCost || 25)) {
    if (typeof addText === 'function') addText(G.mech.x, G.mech.y - 25, 'NEED 25% BATTERY!', '#ef4444', 13);
    return false;
  }
  G.mech.battery -= (cfg.overchargeTetherCost || 25);
  targetTower.tetherOverchargeT = cfg.overchargeTetherDuration || 8.0;
  G.tetherActive = {
    tower: targetTower,
    t: cfg.overchargeTetherDuration || 8.0
  };
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overload');
  if (typeof addText === 'function') addText(targetTower.x, targetTower.y - 30, '★ HYPER-FLUX TETHER (2.5x SPD) ★', '#38bdf8', 15);
  if (typeof burst === 'function') burst(targetTower.x, targetTower.y, 20, '#38bdf8', 120, 0.45, 3.5, true);
  return true;
}

function setTitanExosuit(type) {
  if (!G || !G.mech) return 'vanguard';
  const cfg = (typeof TITAN_EXOSUIT_CONFIG !== 'undefined' && TITAN_EXOSUIT_CONFIG.archetypes) ? TITAN_EXOSUIT_CONFIG.archetypes : null;
  const valid = ['vanguard', 'phantom', 'archon'];
  if (!type || !valid.includes(type)) {
    const curIdx = valid.indexOf(G.exosuitType || 'vanguard');
    type = valid[(curIdx + 1) % valid.length];
  }
  G.exosuitType = type;
  if (cfg && cfg[type]) {
    const arch = cfg[type];
    G.mech.maxHp = arch.hp;
    G.mech.hp = Math.min(G.mech.hp, arch.hp);
    G.mech.speed = arch.speed;
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('upgrade');
  if (typeof addText === 'function') addText(G.mech.x, G.mech.y - 30, 'EXOSUIT: ' + type.toUpperCase(), '#c084fc', 15);
  G.uiDirty = true;
  return type;
}

function spawnSteamCloud(x, y) {
  if (!G) return;
  G.steamClouds = G.steamClouds || [];
  if (G.steamClouds.length >= 12) G.steamClouds.shift();
  G.steamClouds.push({
    id: ++eid,
    x: x,
    y: y,
    r: 65,
    life: 6.0,
    maxLife: 6.0
  });
  if (typeof burst === 'function') burst(x, y, 16, '#93c5fd', 90, 0.4, 2.5, false);
}

function spawnBioGasCloud(x, y) {
  if (!G) return;
  G.bioGasClouds = G.bioGasClouds || [];
  if (G.bioGasClouds.length >= 12) G.bioGasClouds.shift();
  G.bioGasClouds.push({
    id: ++eid,
    x: x,
    y: y,
    r: 70,
    life: 8.0,
    maxLife: 8.0
  });
  if (typeof burst === 'function') burst(x, y, 16, '#84cc16', 90, 0.4, 2.5, false);
}

function detonateThermobaricBioGas(gas) {
  if (!G) return;
  const tx = gas.x, ty = gas.y;
  const cfg = typeof ALCHEMY_MATRIX_CONFIG !== 'undefined' ? ALCHEMY_MATRIX_CONFIG.bioGas : { thermobaricDmg: 450, thermobaricRadius: 110 };
  if (typeof shake === 'function') shake(12.0);
  if (typeof burst === 'function') {
    burst(tx, ty, 35, '#84cc16', 220, 0.7, 4.5, true);
    burst(tx, ty, 25, '#f97316', 170, 0.6, 3.5, true);
  }
  if (typeof addRing === 'function') addRing(tx, ty, 15, 140, 0.5, '#a3e635', 5);
  if (typeof addText === 'function') addText(tx, ty - 25, 'THERMOBARIC BIO-DETONATION: ' + cfg.thermobaricDmg, '#84cc16', 16);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');

  for (const e of (G.enemies || [])) {
    if (!e.dead && Math.hypot(e.x - tx, e.y - ty) <= cfg.thermobaricRadius) {
      dealDamage(e, cfg.thermobaricDmg, 'plasma', null);
      e.staggerT = 2.0;
    }
  }

  if (G.bioGasClouds) {
    const idx = G.bioGasClouds.indexOf(gas);
    if (idx !== -1) G.bioGasClouds.splice(idx, 1);
  }
}

function tradeBourse(commodity, action, amount) {
  if (!G || !G.bourseCommodities || !G.bourseHoldings) return false;
  amount = Math.max(1, Math.floor(amount || 10));
  const price = G.bourseCommodities[commodity] || 1.0;

  if (action === 'buy') {
    const cost = Math.round(price * amount);
    if (G.gold < cost) {
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
      return false;
    }
    G.gold -= cost;
    G.bourseHoldings[commodity] = (G.bourseHoldings[commodity] || 0) + amount;
    G.bourseCommodities[commodity] = Math.min(25.0, price * 1.05);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('coin');
  } else if (action === 'sell') {
    const current = G.bourseHoldings[commodity] || 0;
    if (current < amount) return false;
    const revenue = Math.round(price * amount);
    G.bourseHoldings[commodity] -= amount;
    G.gold += revenue;
    G.bourseCommodities[commodity] = Math.max(0.4, price * 0.95);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('coin');
  }
  G.uiDirty = true;
  return true;
}

function acceptVoidBargain(bargainId) {
  if (!G || !G.voidBargainsActive) return false;
  if (G.voidBargainsActive.includes(bargainId)) return false;
  const cfg = typeof QUANTUM_BOURSE_CONFIG !== 'undefined' ? QUANTUM_BOURSE_CONFIG.voidBargains[bargainId] : null;
  if (!cfg) return false;

  G.voidBargainsActive.push(bargainId);
  if (bargainId === 'chronos_bankruptcy') {
    G.gold += cfg.instantGold || 2000;
    G.chronosBankruptcyWaves = cfg.waveDuration || 3;
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('vault_open');
  if (typeof shake === 'function') shake(10);
  G.banner = {
    text: '☠ VOID BARGAIN SEALED: ' + cfg.name.toUpperCase() + ' ☠',
    color: '#c084fc',
    sub: cfg.desc,
    t: 3.5
  };
  G.uiDirty = true;
  return true;
}

function updateHyperEvolutionSystems(dt) {
  if (!G) return;

  // 1. Carried tower position sync with Mech
  if (G.carriedTower && G.mech) {
    G.carriedTower.x = G.mech.x;
    G.carriedTower.y = G.mech.y - 14;
    if (typeof updateTower === 'function') {
      updateTower(G.carriedTower, dt);
    }
  }

  // 2. Custom Chassis Movement & Orbits
  if (G.customChassis && G.customChassis.length > 0) {
    for (const t of G.customChassis) {
      if (t.isCarried) continue;
      if (t.chassis === 'hex_hover_drone') {
        t.orbitAngle = (t.orbitAngle || 0) + dt * 1.5;
        t.x = (t.anchorX || t.x) + Math.cos(t.orbitAngle) * 35;
        t.y = (t.anchorY || t.y) + Math.sin(t.orbitAngle) * 35;
      } else if (t.chassis === 'pneumatic_biped') {
        t.stepTimer = (t.stepTimer || 0) + dt;
        if (t.stepTimer >= 3.0) {
          t.stepTimer = 0;
          t.x += (Math.random() - 0.5) * 8;
          t.y += (Math.random() - 0.5) * 8;
        }
      }
      if (t.cpu === 'recoil_accelerator') {
        if (t.firing) {
          t.recoilRamp = Math.min(0.80, (t.recoilRamp || 0) + dt * 0.10);
        } else {
          t.recoilRamp = Math.max(0, (t.recoilRamp || 0) - dt * 0.25);
        }
      }
    }
  }

  // 3. Overcharge Tether decay
  if (G.tetherActive) {
    G.tetherActive.t -= dt;
    if (G.tetherActive.t <= 0) {
      if (G.tetherActive.tower) G.tetherActive.tower.tetherOverchargeT = 0;
      G.tetherActive = null;
    }
  }

  // 4. Steam Clouds decay (Zero-G extends life by +50% and expands radius)
  if (G.steamClouds && G.steamClouds.length > 0) {
    for (let i = G.steamClouds.length - 1; i >= 0; i--) {
      const s = G.steamClouds[i];
      s.life -= (typeof applyZeroGravityCloudStep === 'function') ? applyZeroGravityCloudStep(s, dt) : dt;
      if (s.life <= 0) G.steamClouds.splice(i, 1);
    }
  }

  // 5. Bio Gas Clouds decay (Zero-G extends life by +50% and expands radius)
  if (G.bioGasClouds && G.bioGasClouds.length > 0) {
    for (let i = G.bioGasClouds.length - 1; i >= 0; i--) {
      const g = G.bioGasClouds[i];
      g.life -= (typeof applyZeroGravityCloudStep === 'function') ? applyZeroGravityCloudStep(g, dt) : dt;
      if (g.life <= 0) G.bioGasClouds.splice(i, 1);
    }
  }

  // 6. Void Bargains (The Blood Conduit life drain timer)
  if (G.voidBargainsActive && G.voidBargainsActive.includes('blood_conduit') && G.state === 'active') {
    G.bloodConduitTimer = (G.bloodConduitTimer || 0) + dt;
    if (G.bloodConduitTimer >= 45.0) {
      G.bloodConduitTimer = 0;
      if (G.lives > 1) {
        G.lives -= 1;
        if (typeof addText === 'function') addText(BASE_PT ? BASE_PT.x : 850, (BASE_PT ? BASE_PT.y : 300) - 30, '-1 LIFE (BLOOD CONDUIT)', '#ef4444', 14);
        if (typeof burst === 'function') burst(BASE_PT ? BASE_PT.x : 850, BASE_PT ? BASE_PT.y : 300, 15, '#ef4444', 100, 0.4, 3, false);
      }
    }
  }

  // 7. Real-time Hivemind Cannibalism Feeding
  if (G.corpses && G.corpses.length > 0 && G.enemies && G.enemies.length > 0) {
    for (const c of G.corpses) {
      if (c.consumed) continue;
      for (const e of G.enemies) {
        if (!e.dead && (e.type === 'swarm' || e.type === 'runner')) {
          if (Math.hypot(e.x - c.x, e.y - c.y) <= 45) {
            e.biomassFeeds = (e.biomassFeeds || 0) + 1;
            c.consumed = true;
            if (typeof burst === 'function') burst(e.x, e.y, 8, '#ec4899', 60, 0.3, 2, false);
            if (typeof addText === 'function') addText(e.x, e.y - 15, 'BIO-CONSUMED!', '#ec4899', 11);
            if (e.biomassFeeds >= 3) {
              e.type = 'juggernaut';
              e.name = 'Abyssal Apex Juggernaut';
              e.color = '#831843';
              e.r = 24;
              e.hp = Math.round(e.maxHp * 4.5);
              e.maxHp = e.hp;
              e.armor = 0.65;
              e.speed = 38;
              if (typeof shake === 'function') shake(8.0);
              if (typeof burst === 'function') burst(e.x, e.y, 25, '#831843', 150, 0.6, 4, true);
              if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('alpha_roar');
              if (typeof addText === 'function') addText(e.x, e.y - 30, '★ APEX METAMORPHOSIS! ★', '#f43f5e', 16);
            }
            break;
          }
        }
      }
    }
  }

  // 8. 15.0 Apex Ascendant Core Systems
  if (typeof updateApexAscendantSystems === 'function') {
    updateApexAscendantSystems(dt);
  }
}

/* ============================================================
   BASTION TD 15.0: APEX ASCENDANT STATE ENGINE
   ============================================================ */

function dropChronoAnchor(x, y) {
  if (!G) return false;
  const cfg = typeof CHRONO_NEXUS_CONFIG !== 'undefined' ? CHRONO_NEXUS_CONFIG : { anchorDuration: 12.0 };
  const ax = x !== undefined ? x : ((G.mouse && G.mouse.in) ? G.mouse.x : W / 2);
  const ay = y !== undefined ? y : ((G.mouse && G.mouse.in) ? G.mouse.y : H / 2);
  G.chronoAnchor = {
    x: ax,
    y: ay,
    t: cfg.anchorDuration,
    maxT: cfg.anchorDuration,
    events: [],
    startGold: G.gold,
    startLives: G.lives,
    active: true
  };
  if (typeof shake === 'function') shake(8.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('time_rewind');
  if (typeof addRing === 'function') addRing(W / 2, H / 2, 20, Math.max(W, H), 0.7, '#06b6d4', 4);
  if (typeof addText === 'function') addText(W / 2, 75, '★ CHRONO-ANCHOR RECORDING (12s) ★', '#06b6d4', 18);
  G.banner = {
    text: '⌛ CHRONO-ANCHOR DEPLOYED ⌛',
    color: '#06b6d4',
    sub: 'All attacks & movements recorded into Temporal Ring Buffer. Trigger again to Reverberate!',
    t: 2.8
  };
  G.uiDirty = true;
  return true;
}

function triggerChronoReverberation() {
  if (!G || !G.chronoAnchor) return false;
  const cfg = typeof CHRONO_NEXUS_CONFIG !== 'undefined' ? CHRONO_NEXUS_CONFIG : { echoDmgRatio: 0.75 };
  const events = G.chronoAnchor.events || [];
  G.chronoAnchor = null;

  if (typeof shake === 'function') shake(16.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('reaction');
  if (typeof addRing === 'function') addRing(W / 2, H / 2, 30, Math.max(W, H), 0.8, '#38bdf8', 6);
  if (typeof addText === 'function') addText(W / 2, 75, '★ CHRONO-REVERBERATION ECHO WAVE! ★', '#38bdf8', 22);

  if (!G.temporalEchoes) G.temporalEchoes = [];
  let replayedCount = 0;
  for (const ev of events) {
    G.temporalEchoes.push({
      x: ev.x,
      y: ev.y,
      tx: ev.tx,
      ty: ev.ty,
      life: 0.8,
      dmg: Math.round(ev.dmg * (cfg.echoDmgRatio || 0.75)),
      color: '#38bdf8'
    });
    replayedCount++;
    if (replayedCount >= 25) break;
  }

  for (const echo of G.temporalEchoes) {
    if (typeof burst === 'function') burst(echo.tx, echo.ty, 8, '#38bdf8', 90, 0.35, 2.5, true);
    for (const e of (G.enemies || [])) {
      if (!e.dead && Math.hypot(e.x - echo.tx, e.y - echo.ty) <= 45) {
        dealDamage(e, echo.dmg, 'energy', null, { isEcho: true });
      }
    }
  }

  G.banner = {
    text: '⚡ TIMELINE SPLINTERED: PARALLEL ECHOES RE-ENACTED! ⚡',
    color: '#38bdf8',
    sub: 'Ghost echoes deal 75% parallel burst damage across recorded killzones!',
    t: 3.0
  };
  G.uiDirty = true;
  return true;
}

function recordChronoEvent(x, y, tx, ty, dmg) {
  if (!G || !G.chronoAnchor || !G.chronoAnchor.active) return;
  if (!G.chronoAnchor.events) G.chronoAnchor.events = [];
  if (G.chronoAnchor.events.length < 80) {
    G.chronoAnchor.events.push({ x, y, tx, ty, dmg });
  }
}

function createGeomorphicFissure(x1, y1, x2, y2) {
  if (!G) return false;
  const cfg = typeof GEOMORPHIC_CONFIG !== 'undefined' ? GEOMORPHIC_CONFIG : { fissureDuration: 25.0, fissureDps: 140 };
  if (!G.geomorphicFissures) G.geomorphicFissures = [];
  const fissure = {
    x1, y1, x2, y2,
    life: cfg.fissureDuration,
    maxLife: cfg.fissureDuration,
    dps: cfg.fissureDps
  };
  G.geomorphicFissures.push(fissure);
  if (typeof shake === 'function') shake(10.0);
  if (typeof burst === 'function') {
    burst((x1 + x2) / 2, (y1 + y2) / 2, 25, '#f97316', 140, 0.5, 3.5, true);
    burst((x1 + x2) / 2, (y1 + y2) / 2, 18, '#ef4444', 110, 0.45, 3, true);
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('soil_burn');
  if (typeof addText === 'function') addText((x1 + x2) / 2, (y1 + y2) / 2 - 20, 'TECTONIC MAGMA FISSURE!', '#f97316', 15);
  G.uiDirty = true;
  return fissure;
}

function deployZeroGravityField(x, y) {
  if (!G) return false;
  const cfg = typeof GEOMORPHIC_CONFIG !== 'undefined' ? GEOMORPHIC_CONFIG : { zeroGravityDuration: 8.0, zeroGravityRadius: 75 };
  if (!G.zeroGravityFields) G.zeroGravityFields = [];
  const zg = {
    x, y,
    r: cfg.zeroGravityRadius,
    life: cfg.zeroGravityDuration,
    maxLife: cfg.zeroGravityDuration
  };
  G.zeroGravityFields.push(zg);
  if (typeof addRing === 'function') addRing(x, y, 10, cfg.zeroGravityRadius, 0.5, '#38bdf8', 4);
  if (typeof burst === 'function') burst(x, y, 15, '#38bdf8', 90, 0.4, 2.5, true);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('freeze');
  if (typeof addText === 'function') addText(x, y - 25, 'ZERO-GRAVITY CONTAINMENT FIELD!', '#38bdf8', 14);
  G.uiDirty = true;
  return zg;
}

function socketCyberEngram(tower, engramId) {
  if (!G || !tower) return false;
  if (!G.cyberEngramsInventory || G.cyberEngramsInventory.length === 0) return false;
  const idx = G.cyberEngramsInventory.findIndex(e => e.id === engramId);
  if (idx === -1) return false;
  const eng = G.cyberEngramsInventory[idx];
  tower.cyberEngram = eng;
  tower.engramPrefix = eng.prefix;
  tower.engramSuffix = eng.suffix;
  tower.engramName = eng.name;
  tower.engramColor = eng.color;
  G.cyberEngramsInventory.splice(idx, 1);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('upgrade');
  if (typeof burst === 'function') burst(tower.x, tower.y, 18, eng.color, 110, 0.45, 3, true);
  if (typeof addText === 'function') addText(tower.x, tower.y - 25, 'ENGRAM SYNTHESIZED: ' + eng.name, eng.color, 13);
  G.uiDirty = true;
  return true;
}

function triggerTitanFinisher(boss) {
  if (!G || !boss || boss.dead) return false;
  if ((boss.hp / boss.maxHp) > 0.15) return false;

  G.hitStopT = 0.25;
  if (typeof shake === 'function') shake(24.0);
  if (typeof burst === 'function') {
    burst(boss.x, boss.y, 40, '#f43f5e', 200, 0.7, 5, true);
    burst(boss.x, boss.y, 30, '#fbbf24', 160, 0.6, 4, true);
  }
  if (typeof addRing === 'function') addRing(boss.x, boss.y, 20, 150, 0.6, '#f43f5e', 5);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('mech_blade');
    Sfx.play('alpha_roar');
  }

  dealDamage(boss, boss.hp + 9999, 'phys', G.mech || null);
  G.finisherPrompt = null;
  G.gold += 350;
  if (typeof addCores === 'function') addCores(3);
  if (typeof addText === 'function') addText(W / 2, 90, '★ TITAN MECH BRUTAL EXECUTION! (+350G, +3 CORES) ★', '#f43f5e', 20);

  G.banner = {
    text: '☠ TITAN APEX EXECUTION COMPLETED ☠',
    color: '#f43f5e',
    sub: 'Power matrix obliterated! +350 Gold, +3 Nanite Cores & guaranteed Mythic Engram awarded.',
    t: 3.5
  };
  G.uiDirty = true;
  return true;
}

function updateDNTMProfiler(dt) {
  if (!G || G.state !== 'active') return;
  if (!G.dntm) {
    G.dntm = { timer: 0, killboxScore: 0, dominantElement: 'phys', elementBias: { phys: 0, plasma: 0, cryo: 0, energy: 0 }, mechActiveTime: 0, totalWaveTime: 0, activeCounters: [] };
  }

  G.dntm.timer = (G.dntm.timer || 0) + dt;
  G.dntm.totalWaveTime = (G.dntm.totalWaveTime || 0) + dt;
  if (G.mech && G.mech.active) {
    G.dntm.mechActiveTime = (G.dntm.mechActiveTime || 0) + dt;
  }

  if (G.dntm.timer >= 4.0) {
    G.dntm.timer = 0;
    // 1. Evaluate Killbox Density
    let maxCluster = 0;
    for (const t1 of (G.towers || [])) {
      let cluster = 0;
      for (const t2 of (G.towers || [])) {
        if (Math.hypot(t1.x - t2.x, t1.y - t2.y) <= 3.2 * TILE) cluster++;
      }
      if (cluster > maxCluster) maxCluster = cluster;
    }
    G.dntm.killboxScore = maxCluster;

    // 2. Evaluate Element Monopoly
    const eb = G.dntm.elementBias || { phys: 0, plasma: 0, cryo: 0, energy: 0 };
    const totalElemDmg = eb.phys + eb.plasma + eb.cryo + eb.energy;
    if (totalElemDmg > 500) {
      let dominant = 'phys', maxVal = eb.phys;
      for (const k in eb) {
        if (eb[k] > maxVal) { maxVal = eb[k]; dominant = k; }
      }
      if (maxVal / totalElemDmg >= 0.60) {
        G.dntm.dominantElement = dominant;
      }
    }

    // Spawn Dynamic Counter Hostiles if conditions met
    if (G.dntm.killboxScore >= 6 && (!G.dntm.lastSapperWave || G.dntm.lastSapperWave !== G.wave)) {
      G.dntm.lastSapperWave = G.wave;
      const sapper = {
        id: ++eid,
        type: 'seismic_sapper',
        name: 'Seismic Sapper',
        color: '#b45309',
        hp: 650,
        maxHp: 650,
        armor: 0.40,
        speed: 48,
        r: 16,
        d: 20,
        pathId: 0,
        x: 0, y: 0,
        dead: false,
        subterranean: true,
        eruptTimer: 6.0
      };
      if (typeof getPointOnPath === 'function') {
        const pt = getPointOnPath(0, 20);
        sapper.x = pt.x; sapper.y = pt.y;
      }
      if (!G.enemies) G.enemies = [];
      G.enemies.push(sapper);
      if (typeof addText === 'function') addText(sapper.x, sapper.y - 20, '⚠️ SEISMIC SAPPER INBOUND!', '#b45309', 14);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('dreadnought_horn');
    }
  }
}

function updateApexAscendantSystems(dt) {
  if (!G) return;

  // 1. Chrono-Anchor Recording & Countdown
  if (G.chronoAnchor && G.chronoAnchor.active) {
    G.chronoAnchor.t -= dt;
    if (G.chronoAnchor.t <= 0) {
      triggerChronoReverberation();
    }
  }

  // 2. Temporal Echoes Decay
  if (G.temporalEchoes && G.temporalEchoes.length > 0) {
    for (let i = G.temporalEchoes.length - 1; i >= 0; i--) {
      const echo = G.temporalEchoes[i];
      echo.life -= dt;
      if (echo.life <= 0) G.temporalEchoes.splice(i, 1);
    }
  }

  // 3. Geomorphic Magma Fissures Update & Burn
  if (G.geomorphicFissures && G.geomorphicFissures.length > 0) {
    for (let i = G.geomorphicFissures.length - 1; i >= 0; i--) {
      const fis = G.geomorphicFissures[i];
      fis.life -= dt;
      if (fis.life <= 0) {
        G.geomorphicFissures.splice(i, 1);
        continue;
      }
      for (const e of (G.enemies || [])) {
        if (!e.dead) {
          const midX = (fis.x1 + fis.x2) / 2, midY = (fis.y1 + fis.y2) / 2;
          const dist = Math.hypot(e.x - midX, e.y - midY);
          if (dist <= 65) {
            dealDamage(e, fis.dps * dt, 'plasma', null);
            e.slowAmt = Math.max(e.slowAmt || 0, 0.40);
            e.slowT = 0.5;
          }
        }
      }
    }
  }

  // 4. Zero-Gravity Juggle Fields Update
  if (G.zeroGravityFields && G.zeroGravityFields.length > 0) {
    for (let i = G.zeroGravityFields.length - 1; i >= 0; i--) {
      const zg = G.zeroGravityFields[i];
      zg.life -= dt;
      if (zg.life <= 0) {
        G.zeroGravityFields.splice(i, 1);
        continue;
      }
      for (const e of (G.enemies || [])) {
        if (!e.dead && Math.hypot(e.x - zg.x, e.y - zg.y) <= zg.r) {
          e.slowAmt = Math.max(e.slowAmt || 0, 0.85);
          e.slowT = 0.5;
          e.inZeroGravity = true;
        }
      }
    }
  }

  // 5. Finisher Prompt Timeout
  if (G.finisherPrompt) {
    G.finisherPrompt.t -= dt;
    if (G.finisherPrompt.t <= 0 || G.finisherPrompt.boss.dead) {
      G.finisherPrompt = null;
    }
  }

  // 6. DNTM Tactical Profiler Update
  updateDNTMProfiler(dt);

  // 7. 16.0 Adaptive Entropy Matrix Systems Update
  updateAdaptiveEntropySystems(dt);
}

/* ============================================================
   BASTION TD 16.0: ADAPTIVE ENTROPY MATRIX STATE ENGINE
   ============================================================ */

function triggerPrismaticDetonation(e, baseDmg) {
  if (!e || e.dead) return baseDmg;
  e.wasPrismatic = true;
  const cfg = typeof ENTROPY_CONFIG !== 'undefined' ? ENTROPY_CONFIG : { prismaticDamageMult: 3.0 };
  const mult = cfg.prismaticDamageMult || 3.0;
  const finalDmg = Math.round(baseDmg * mult);

  if (typeof shake === 'function') shake(10.0);
  if (typeof addRing === 'function') {
    addRing(e.x, e.y, 15, 120, 0.6, '#ec4899', 5);
    addRing(e.x, e.y, 10, 80, 0.5, '#38bdf8', 4);
    addRing(e.x, e.y, 5, 50, 0.4, '#fbbf24', 3);
  }
  if (typeof burst === 'function') {
    burst(e.x, e.y, 30, '#ec4899', 180, 0.6, 4, true);
    burst(e.x, e.y, 20, '#38bdf8', 140, 0.5, 3, true);
  }
  if (typeof addText === 'function') {
    addText(e.x, e.y - 30, '★ PRISMATIC DETONATION! (3.0x TRUE DMG) ★', '#ec4899', 17);
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('reaction');

  if (G && G.entropy && G.entropy.directive && G.entropy.directive.id === 'directive_prismatic') {
    G.entropy.directive.progress = (G.entropy.directive.progress || 0) + 1;
    if (G.entropy.directive.progress >= G.entropy.directive.targetCount) {
      resolveDirectiveReward();
    }
  }
  return finalDmg;
}

function triggerThermalShockShatter(e, baseDmg, type) {
  if (!e || e.dead) return baseDmg;
  e.thermalShockCd = 2.0;
  e.slowT = 0; e.slowAmt = 0;

  const cfg = typeof ENTROPY_CONFIG !== 'undefined' ? ENTROPY_CONFIG : { thermalShockPct: 0.40 };
  const shatterBonus = Math.round(e.maxHp * (cfg.thermalShockPct || 0.40));
  const finalDmg = baseDmg + shatterBonus;

  if (typeof shake === 'function') shake(8.0);
  if (typeof burst === 'function') {
    burst(e.x, e.y, 25, '#38bdf8', 160, 0.5, 4, true);
    burst(e.x, e.y, 15, '#fff', 120, 0.4, 2.5, false);
  }
  if (typeof addRing === 'function') addRing(e.x, e.y, 10, 90, 0.5, '#38bdf8', 4);
  if (typeof addText === 'function') {
    addText(e.x, e.y - 32, '❄️💥 THERMAL SHOCK SHATTER (+' + shatterBonus + ')!', '#38bdf8', 16);
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shatter');

  for (const other of (G.enemies || [])) {
    if (other !== e && !other.dead && Math.hypot(other.x - e.x, other.y - e.y) <= 85) {
      dealDamage(other, Math.round(shatterBonus * 0.35), 'phys', null, { noReaction: true });
    }
  }

  if (G && G.entropy && G.entropy.directive && G.entropy.directive.id === 'directive_thermal_shock') {
    G.entropy.directive.progress = (G.entropy.directive.progress || 0) + 1;
    if (G.entropy.directive.progress >= G.entropy.directive.targetCount) {
      resolveDirectiveReward();
    }
  }
  return finalDmg;
}

function triggerKineticBreakout(e) {
  if (!e || e.dead) return;
  e.continuousCcT = 0;
  e.slowT = 0; e.slowAmt = 0; e.stunT = 0;
  e.rageImmune = 5.0;
  e.speedBoostT = 5.0;

  if (typeof shake === 'function') shake(10.0);
  if (typeof burst === 'function') burst(e.x, e.y, 25, '#f43f5e', 150, 0.6, 4, true);
  if (typeof addRing === 'function') addRing(e.x, e.y, 15, 110, 0.5, '#f43f5e', 4);
  if (typeof addText === 'function') {
    addText(e.x, e.y - 25, '⚡ KINETIC RAGE BREAKOUT (IMMUNE)!', '#f43f5e', 15);
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('alpha_roar');

  if (G && G.mech && G.mech.active) {
    const dm = Math.hypot(G.mech.x - e.x, G.mech.y - e.y);
    if (dm <= 100) {
      const ang = Math.atan2(G.mech.y - e.y, G.mech.x - e.x);
      G.mech.x += Math.cos(ang) * 45;
      G.mech.y += Math.sin(ang) * 45;
    }
  }
}

function triggerFlankBreach() {
  if (!G || !G.entropy) return false;
  if (G.entropy.flankBreachActiveT > 0 || G.entropy.flankBreachWarningT > 0) return false;
  G.entropy.flankBreachWarningT = 5.0;
  if (typeof shake === 'function') shake(12.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('dreadnought_horn');
  G.banner = {
    text: '⚠️ SEISMIC ANOMALY: TECTONIC BURROWERS INBOUND! ⚠️',
    color: '#f97316',
    sub: 'Choke point bypassed in 5 seconds! Reposition Mech or deploy Barricades!',
    t: 4.0
  };
  G.uiDirty = true;
  return true;
}

function spawnSyndicateHeistRig() {
  if (!G || !G.entropy) return false;
  if (G.entropy.siphonRig) return false;

  const rig = {
    id: ++eid,
    type: 'siphon_rig',
    name: 'Syndicate Siphon Rig',
    x: W - 140,
    y: 90,
    r: 28,
    hp: 1200,
    maxHp: 1200,
    armor: 0.35,
    dead: false,
    siphonedGold: 0,
    color: '#c084fc'
  };
  G.entropy.siphonRig = rig;
  if (!G.enemies) G.enemies = [];
  G.enemies.push(rig);

  if (typeof shake === 'function') shake(14.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('vault_open');
  G.banner = {
    text: '🚨 SYNDICATE HEIST EXTRACTION DETECTED! 🚨',
    color: '#c084fc',
    sub: 'Siphon Rig deployed at outpost! Draining 25G/sec. Intercept for +150% Heist Bounty!',
    t: 4.5
  };
  G.uiDirty = true;
  return true;
}

function resolveSyndicateHeistBounty(rig) {
  if (!G || !rig) return false;
  const stolen = rig.siphonedGold || 0;
  const cfg = typeof ENTROPY_CONFIG !== 'undefined' ? ENTROPY_CONFIG : { heistBountyMult: 1.50 };
  const bonus = Math.round(stolen * (cfg.heistBountyMult || 1.50)) + 300;
  const totalPayout = stolen + bonus;

  G.gold = (G.gold || 0) + totalPayout;
  if (typeof addCores === 'function') addCores(3);

  if (typeof shake === 'function') shake(18.0);
  if (typeof burst === 'function') {
    burst(rig.x, rig.y, 40, '#fbbf24', 220, 0.7, 5, true);
    burst(rig.x, rig.y, 30, '#c084fc', 180, 0.6, 4, true);
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('victory');

  G.banner = {
    text: '💰 CARTEL HEIST INTERCEPTED! (+' + totalPayout + 'G) 💰',
    color: '#fbbf24',
    sub: 'Recovered 100% stolen funds + 150% Heist Dividend & +3 Nanite Cores awarded!',
    t: 4.0
  };
  if (G.entropy) G.entropy.siphonRig = null;
  G.uiDirty = true;
  return true;
}

function generateHighCommandDirective() {
  if (!G || !G.entropy || typeof TACTICAL_DIRECTIVES === 'undefined') return;
  const list = TACTICAL_DIRECTIVES;
  const item = list[Math.floor(Math.random() * list.length)];
  G.entropy.directive = {
    id: item.id,
    title: item.title,
    desc: item.desc,
    targetCount: item.targetCount,
    progress: 0,
    rewardGold: item.rewardGold,
    rewardCores: item.rewardCores,
    active: true
  };
  G.banner = {
    text: '🎖️ HIGH COMMAND DIRECTIVE ISSUED 🎖️',
    color: '#38bdf8',
    sub: item.title + ': ' + item.desc + ' (+' + item.rewardGold + 'G, +' + item.rewardCores + ' Cores)',
    t: 4.5
  };
  G.uiDirty = true;
}

function resolveDirectiveReward() {
  if (!G || !G.entropy || !G.entropy.directive) return;
  const d = G.entropy.directive;
  G.gold = (G.gold || 0) + (d.rewardGold || 500);
  if (typeof addCores === 'function') addCores(d.rewardCores || 3);
  G.entropy.directivesCompleted = (G.entropy.directivesCompleted || 0) + 1;

  if (typeof shake === 'function') shake(12.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('levelup');
  G.banner = {
    text: '★ DIRECTIVE COMPLETED: ' + d.title + ' ★',
    color: '#4ade80',
    sub: 'Mission accomplished! +' + d.rewardGold + ' Gold & +' + d.rewardCores + ' Nanite Cores claimed!',
    t: 4.0
  };
  G.entropy.directive = null;
  G.uiDirty = true;
}

function updateEntropyProfiler(dt) {
  if (!G || G.state !== 'active') return;
  if (!G.entropy) {
    G.entropy = { timer: 0, hhi: 0, shannonH: 1.0, tsi: 0, mechKillPct: 0, tvmScore: 65, tvmRank: 'B', activeMutations: [] };
  }

  G.entropy.timer = (G.entropy.timer || 0) + dt;
  if (G.entropy.timer >= 3.5) {
    G.entropy.timer = 0;

    // 1. Compute Spatial HHI (Clustering)
    const towers = G.towers || [];
    let maxCluster = 0;
    if (towers.length > 0) {
      for (const t1 of towers) {
        let cluster = 0;
        for (const t2 of towers) {
          if (Math.hypot(t1.x - t2.x, t1.y - t2.y) <= 3.2 * TILE) cluster++;
        }
        if (cluster > maxCluster) maxCluster = cluster;
      }
      G.entropy.hhi = maxCluster / towers.length;
      G.entropy.clusterOverheated = maxCluster >= 6;
      if (G.entropy.hhi >= 0.65 && towers.length >= 6) {
        G.entropy.killboxConsecutiveWaves = (G.entropy.killboxConsecutiveWaves || 0) + 1;
        if (G.entropy.killboxConsecutiveWaves >= 1 && G.entropy.flankBreachActiveT <= 0 && G.entropy.flankBreachWarningT <= 0) {
          triggerFlankBreach();
        }
      } else {
        G.entropy.killboxConsecutiveWaves = 0;
      }
    }

    // 2. Compute Shannon Diversity Index (H')
    const eb = (G.dntm && G.dntm.elementBias) || { phys: 100, plasma: 100, cryo: 100, energy: 100 };
    const totalElemDmg = Math.max(1, eb.phys + eb.plasma + eb.cryo + eb.energy);
    let shannon = 0;
    let dominantElem = 'phys', maxElemVal = 0;
    for (const k in eb) {
      const p = Math.max(0.01, eb[k] / totalElemDmg);
      shannon -= p * Math.log(p);
      if (eb[k] > maxElemVal) { maxElemVal = eb[k]; dominantElem = k; }
    }
    G.entropy.shannonH = shannon;
    if (maxElemVal / totalElemDmg >= 0.60 && totalElemDmg > 600) {
      if (!G.entropy.activeMutations.includes(dominantElem)) {
        G.entropy.activeMutations = [dominantElem];
        const mut = (typeof PHENOTYPIC_MUTATIONS !== 'undefined' && PHENOTYPIC_MUTATIONS[dominantElem]) || null;
        if (mut && typeof addText === 'function') {
          addText(W / 2, 80, '⚠️ SWARM MUTATION: ' + mut.name.toUpperCase(), mut.color, 15);
        }
      }
    } else {
      G.entropy.activeMutations = [];
    }

    // 3. Compute Treasury Stagnation Index (TSI)
    let investedInTowers = 0;
    for (const t of towers) investedInTowers += (t.invested || 100);
    const netWorth = Math.max(1, G.gold + investedInTowers);
    G.entropy.tsi = G.gold / netWorth;
    if (G.entropy.tsi >= 0.70 && G.gold >= 2000 && !G.entropy.siphonRig && G.wave >= 4) {
      spawnSyndicateHeistRig();
    }

    // 4. Compute Mech Kill Ratio
    const waveTotal = G.entropy.waveKillsTotal || 0;
    const mechKills = G.entropy.waveMechKills || 0;
    G.entropy.mechKillPct = waveTotal > 0 ? (mechKills / waveTotal) : 0;

    // 5. Compute TVM Score & Rank
    let tvmRaw = (shannon / 1.38) * 50 + (1 - Math.min(1, G.entropy.hhi)) * 30 + ((G.killStreak || 0) > 3 ? 20 : 10);
    tvmRaw = clamp(Math.round(tvmRaw), 20, 100);
    G.entropy.tvmScore = Math.round((G.entropy.tvmScore * 0.7) + (tvmRaw * 0.3));

    const score = G.entropy.tvmScore;
    let rank = 'D';
    if (score >= 97) rank = 'SSS';
    else if (score >= 92) rank = 'SS';
    else if (score >= 85) rank = 'S';
    else if (score >= 75) rank = 'A';
    else if (score >= 60) rank = 'B';
    else if (score >= 40) rank = 'C';
    G.entropy.tvmRank = rank;
  }
}

function updateAdaptiveEntropySystems(dt) {
  if (!G || !G.entropy) return;

  // 1. Flank Breach Timers
  if (G.entropy.flankBreachWarningT > 0) {
    G.entropy.flankBreachWarningT -= dt;
    if (G.entropy.flankBreachWarningT <= 0) {
      G.entropy.flankBreachActiveT = (typeof ENTROPY_CONFIG !== 'undefined' ? ENTROPY_CONFIG.flankDuration : 28.0);
      G.banner = {
        text: '🚨 FLANK PERIMETER BREACHED! 🚨',
        color: '#f43f5e',
        sub: 'Burrower tunnel active for 28 seconds! Swarm bypassing main choke point!',
        t: 3.5
      };
      if (typeof shake === 'function') shake(16.0);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');
    }
  }
  if (G.entropy.flankBreachActiveT > 0) {
    G.entropy.flankBreachActiveT -= dt;
  }

  // 2. Syndicate Siphon Rig Drain
  if (G.entropy.siphonRig && !G.entropy.siphonRig.dead) {
    const rig = G.entropy.siphonRig;
    const drain = (typeof ENTROPY_CONFIG !== 'undefined' ? ENTROPY_CONFIG.siphonRate : 25) * dt;
    if (G.gold > 0) {
      const actualDrain = Math.min(G.gold, drain);
      G.gold -= actualDrain;
      rig.siphonedGold = (rig.siphonedGold || 0) + actualDrain;
    }
  }

  // 3. High Command Directives: Periodic Wave Trigger
  if (G.wave > 0 && G.wave % 4 === 0 && !G.entropy.directive && (!G.entropy.lastDirectiveWave || G.entropy.lastDirectiveWave !== G.wave)) {
    G.entropy.lastDirectiveWave = G.wave;
    generateHighCommandDirective();
  }

  // 4. Entropy Profiler Evaluation
  updateEntropyProfiler(dt);

  // 5. 17.0 The Chrono-Tactical Singularity & Neural Swarm Ecosystem
  updateSingularityNexusSystems(dt);
}

/* ============================================================
   17.0 THE CHRONO-TACTICAL SINGULARITY & NEURAL SWARM SYSTEMS
   ============================================================ */

function spawnHostileArtillery(sourceEnemy, targetTower, damage) {
  if (!G) return null;
  if (!G.hostileProjectiles) G.hostileProjectiles = [];
  const sx = sourceEnemy ? sourceEnemy.x : 0;
  const sy = sourceEnemy ? sourceEnemy.y : 0;
  const tx = targetTower ? targetTower.x : (BASE_PT ? BASE_PT.x : W / 2);
  const ty = targetTower ? targetTower.y : (BASE_PT ? BASE_PT.y : H / 2);
  const proj = {
    id: Math.random(),
    sx, sy, x: sx, y: sy,
    tx, ty,
    progress: 0,
    speed: 0.85,
    life: 1.5,
    maxLife: 1.5,
    damage: damage || 140,
    sourceEnemy: sourceEnemy || null,
    targetTower: targetTower || null,
    parryWindow: false,
    deflected: false
  };
  G.hostileProjectiles.push(proj);
  return proj;
}

function triggerKineticParry(proj) {
  if (!G) return false;
  if (!proj) {
    if (G.hostileProjectiles && G.hostileProjectiles.length > 0) {
      proj = G.hostileProjectiles.find(p => p.parryWindow && !p.deflected);
      if (!proj) {
        const m = G.mech;
        if (m) proj = G.hostileProjectiles.find(p => !p.deflected && Math.hypot(p.x - m.x, p.y - m.y) <= 100);
      }
    }
  }
  if (!proj || proj.deflected) return false;

  proj.deflected = true;
  proj.sx = proj.x;
  proj.sy = proj.y;
  if (proj.sourceEnemy && !proj.sourceEnemy.dead) {
    proj.tx = proj.sourceEnemy.x;
    proj.ty = proj.sourceEnemy.y;
  } else if (G.enemies && G.enemies.length > 0) {
    const f = G.enemies.find(e => !e.dead) || G.enemies[0];
    proj.tx = f.x;
    proj.ty = f.y;
  }
  proj.progress = 0;
  proj.speed = 1.6;

  // Mech Battery Recharge +25%
  if (G.mech) {
    G.mech.battery = Math.min(100, (G.mech.battery || 0) + 25);
  }

  // Time Dilation Bullet-Time
  G.timeDilation = (typeof SINGULARITY_CONFIG !== 'undefined' ? SINGULARITY_CONFIG.timeDilation : 0.35);

  // Paradox Charge +10%
  if (G.paradox) {
    G.paradox.charge = Math.min(100, (G.paradox.charge || 0) + 10);
  }

  // Screen shake & Audio
  if (typeof shake === 'function') shake(14.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('mech_blade');
    Sfx.play('shockwave');
  }

  if (typeof addRing === 'function') addRing(proj.x, proj.y, 10, 85, 0.5, '#38bdf8', 4);
  if (typeof burst === 'function') burst(proj.x, proj.y, 22, '#fbbf24', 150, 0.5, 3.5, true);
  if (typeof addText === 'function') addText(proj.x, proj.y - 32, '★ PERFECT DEFLECTION! +300% CRIT ★', '#38bdf8', 16);
  return true;
}

function triggerCorpseCrush(corpse, idx) {
  if (!G || !corpse || corpse.crushed) return false;
  corpse.crushed = true;
  const pct = (typeof SINGULARITY_CONFIG !== 'undefined' ? SINGULARITY_CONFIG.corpseShrapnelPct : 0.20);
  const shrapnelDmg = Math.round((corpse.maxHp || 300) * pct);

  if (G.enemies) {
    for (const foe of G.enemies) {
      if (!foe.dead && Math.hypot(foe.x - corpse.x, foe.y - corpse.y) <= 85) {
        dealDamage(foe, shrapnelDmg, 'phys', 'mech', { crit: true });
      }
    }
  }

  if (typeof shake === 'function') shake(8.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('boom');
    Sfx.play('corpse_reclaim');
  }
  if (typeof burst === 'function') burst(corpse.x, corpse.y, 25, '#f43f5e', 140, 0.6, 3.5, true);
  if (typeof addText === 'function') addText(corpse.x, corpse.y - 25, 'CORPSE CRUNCH! ' + shrapnelDmg + ' DMG', '#f43f5e', 14);

  if (G.corpses) {
    if (idx !== undefined && G.corpses[idx] === corpse) G.corpses.splice(idx, 1);
    else {
      const i = G.corpses.indexOf(corpse);
      if (i !== -1) G.corpses.splice(i, 1);
    }
  }
  return true;
}

function triggerCorpseSiphon(corpse, idx) {
  if (!G || !corpse) return false;
  const goldVal = Math.round(18 + Math.random() * 18);
  G.gold = (G.gold || 0) + goldVal;
  if (typeof addCores === 'function') addCores(1);
  if (G.paradox) G.paradox.charge = Math.min(100, (G.paradox.charge || 0) + 5);

  if (!G.lootParticles) G.lootParticles = [];
  for (let i = 0; i < 6; i++) {
    G.lootParticles.push({
      x: corpse.x + (Math.random() - 0.5) * 16,
      y: corpse.y + (Math.random() - 0.5) * 16,
      tx: 70, ty: 25,
      life: 0.8,
      maxLife: 0.8,
      val: Math.round(goldVal / 6),
      color: '#38bdf8'
    });
  }

  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('coin');
    Sfx.play('matrix_unlock');
  }
  if (typeof burst === 'function') burst(corpse.x, corpse.y, 20, '#38bdf8', 120, 0.5, 3, true);
  if (typeof addText === 'function') addText(corpse.x, corpse.y - 25, '+QUANTUM SHARD & CORE!', '#38bdf8', 14);

  if (G.corpses) {
    if (idx !== undefined && G.corpses[idx] === corpse) G.corpses.splice(idx, 1);
    else {
      const i = G.corpses.indexOf(corpse);
      if (i !== -1) G.corpses.splice(i, 1);
    }
  }
  return true;
}

function triggerHarmonicOverdrive(tower) {
  if (!G || !tower) return false;
  const now = G.time || 0;
  const win = (typeof SINGULARITY_CONFIG !== 'undefined' ? SINGULARITY_CONFIG.harmonicChainWindow : 1.2);

  if (now - (G.lastOverdriveTime || 0) <= win) {
    G.harmonicOverdriveChain = (G.harmonicOverdriveChain || 0) + 1;
    if (!G.harmonicChainTowers) G.harmonicChainTowers = [];
    if (!G.harmonicChainTowers.includes(tower)) G.harmonicChainTowers.push(tower);
  } else {
    G.harmonicOverdriveChain = 1;
    G.harmonicChainTowers = [tower];
  }
  G.lastOverdriveTime = now;
  tower.overdriveT = 8.0;

  if (G.harmonicOverdriveChain >= 3) {
    const chained = G.harmonicChainTowers.slice(-3);
    for (const t of chained) {
      t.harmonicBuff = 8.0;
      t.overdriveT = 8.0;
      if (typeof addText === 'function') addText(t.x, t.y - 25, 'HARMONIC RESONANCE!', '#38bdf8', 13);
    }
    if (!G.harmonicBeams) G.harmonicBeams = [];
    G.harmonicBeams.push({
      t1: chained[0], t2: chained[1], t3: chained[2],
      life: 8.0, maxLife: 8.0
    });
    if (G.paradox) G.paradox.charge = Math.min(100, (G.paradox.charge || 0) + 15);
    if (typeof shake === 'function') shake(10.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) {
      Sfx.play('overcharge');
      Sfx.play('laser_beam');
    }
    G.banner = {
      text: '★ 3-CHAIN HARMONIC RESONANCE! ★',
      color: '#38bdf8',
      sub: '+40% FIRE RATE · +25% RANGE · PIERCING ROUNDS ACTIVE (8s)',
      t: 3.0
    };
  }
  return true;
}

function updateNemesisAI(dt) {
  if (!G || !G.nemesis) return;
  const nem = G.nemesis;

  // 1. Spatial Vulnerability: Rear Defense Density Ratio
  let rearCost = 0, totalCost = 0;
  if (G.towers) {
    for (const t of G.towers) {
      const cost = t.invested || 100;
      totalCost += cost;
      if (t.c >= 10 || t.x >= W * 0.65) rearCost += cost;
    }
  }
  nem.spatialVuln = totalCost > 0 ? (rearCost / totalCost) : 0;

  // 2. Dominant Element Tracking
  let bestElem = 'phys', maxVal = 0;
  if (G.damageTrack) {
    for (const k in G.damageTrack) {
      if (G.damageTrack[k] > maxVal) { maxVal = G.damageTrack[k]; bestElem = k; }
    }
  }
  nem.dominantElement = bestElem;

  // 3. Tactic Prediction & Counter-Measure Hint
  if (nem.spatialVuln >= 0.35) {
    nem.predictedTactic = 'Phase Burrower subterranean strike on rear defenses.';
    nem.counterMeasureHint = 'Deploy physical or frontline interceptors to guard rear Railguns.';
  } else if (nem.overkillReliance >= 0.45) {
    nem.predictedTactic = 'Decoy Bait Swarm to bleed high-cooldown skills.';
    nem.counterMeasureHint = 'Hold Nuke/Orbital Strike until genuine swarm arrives.';
  } else {
    nem.predictedTactic = 'Adaptive Dispersion Cocoon absorbing ' + bestElem.toUpperCase() + '.';
    nem.counterMeasureHint = 'Diversify grid with complementary kinetic or cryogenic towers.';
  }
}

function recordParadoxSnapshot() {
  if (!G || !G.paradox) return;
  const p = G.paradox;
  const snapshot = {
    time: G.time || 0,
    lives: G.lives || 25,
    gold: G.gold || 0,
    mech: G.mech ? { x: G.mech.x, y: G.mech.y, facing: G.mech.facing, active: G.mech.active, swinging: G.mech.swingT > 0 } : null,
    towers: (G.towers || []).map(t => ({ x: t.x, y: t.y, type: t.type, rate: t.rate, firing: t.flashT > 0 }))
  };
  p.historyBuffer.push(snapshot);
  if (p.historyBuffer.length > 150) p.historyBuffer.shift();
}

function triggerParadoxCollapse() {
  if (!G || !G.paradox) return false;
  const p = G.paradox;
  if (p.active) return false;
  if (p.charge < 100 && G.lives > 0) return false;

  p.active = true;
  p.timer = (typeof PARADOX_CONFIG !== 'undefined' ? PARADOX_CONFIG.duration : 15.0);
  p.charge = 0;

  // 15-Second Timeline Rewind: Restore Core Lives
  G.lives = Math.max(12, G.lives);

  // Rewind enemy progression along path
  if (G.enemies) {
    for (const foe of G.enemies) {
      if (!foe.dead) foe.d = Math.max(0, foe.d - (foe.speed || 60) * 12);
    }
  }

  // Instantiate Ghost Entities for 2x Firepower Playback
  p.ghostEntities = [
    {
      type: 'ghost_mech',
      x: G.mech ? G.mech.x : BASE_PT.x,
      y: G.mech ? G.mech.y : BASE_PT.y,
      facing: 0,
      active: true,
      fireCd: 0.15
    }
  ];

  // Spawn Temporal Aberrations (Only vulnerable to live timeline player)
  for (let i = 0; i < 3; i++) {
    spawnEnemy('temporal_aberration', G.wave);
    const ab = G.enemies[G.enemies.length - 1];
    if (ab) {
      ab.isAberration = true;
      ab.d = Math.max(0, 50 + i * 35);
    }
  }

  if (typeof shake === 'function') shake(18.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('time_rewind');

  G.banner = {
    text: '⏳ TEMPORAL PARADOX COLLAPSE! ⏳',
    color: '#38bdf8',
    sub: '15S TIMELINE REWOUND · GHOST FLEET DEPLOYED · 2X FIREPOWER ENGAGED',
    t: 4.0
  };
  return true;
}

function updateParadoxContinuum(dt) {
  if (!G || !G.paradox) return;
  const p = G.paradox;

  // Rolling History Buffer Recording (every 0.1s)
  p.snapshotTimer = (p.snapshotTimer || 0) + dt;
  if (p.snapshotTimer >= 0.1) {
    p.snapshotTimer = 0;
    recordParadoxSnapshot();
  }

  // Active Paradox Ghost Fleet Playback
  if (p.active) {
    p.timer -= dt;
    if (p.ghostEntities && p.ghostEntities.length > 0) {
      for (const ge of p.ghostEntities) {
        if (ge.type === 'ghost_mech') {
          // Ghost Mech tracks nearby hostiles and fires phantom bursts
          ge.fireCd = (ge.fireCd || 0.15) - dt;
          if (ge.fireCd <= 0 && G.enemies && G.enemies.length > 0) {
            ge.fireCd = 0.20;
            const target = G.enemies.find(e => !e.dead && Math.hypot(e.x - ge.x, e.y - ge.y) <= 180);
            if (target) {
              dealDamage(target, 75, 'energy', 'ghost_mech', { isGhost: true });
              if (typeof addBolt === 'function') addBolt(ge.x, ge.y, target.x, target.y, '#38bdf8', 2.0);
            }
          }
        }
      }
    }
    if (p.timer <= 0) {
      p.active = false;
      p.ghostEntities = [];
      if (typeof addText === 'function') addText(W / 2, H / 2, 'PARADOX STABILIZED', '#38bdf8', 18);
    }
  }

  // Emergency Death-Defying Protocol
  if (G.lives <= 0 && p.charge >= 100) {
    triggerParadoxCollapse();
  }
}

function updateSingularityNexusSystems(dt) {
  if (!G) return;

  // 1. Time Dilation Decay
  if (G.timeDilation > 0) {
    G.timeDilation = Math.max(0, G.timeDilation - dt);
  }

  // 2. Hostile Artillery Projectiles (with 41.0 Zero-G Suspension & Counter-Battery Parry Echo)
  if (G.hostileProjectiles && G.hostileProjectiles.length > 0) {
    const zgMult = (typeof getWardenCfg === 'function') ? (getWardenCfg().cloudAlchemy.zeroGShellSpeedMult || 0.35) : 0.35;
    const leechRad = (typeof getWardenCfg === 'function') ? (getWardenCfg().wardenAI.leechRadius || 120) : 120;
    for (let i = G.hostileProjectiles.length - 1; i >= 0; i--) {
      const proj = G.hostileProjectiles[i];
      const inZeroG = !proj.deflected && G.zeroGravityFields && G.zeroGravityFields.some(zg => zg && Math.hypot(proj.x - zg.x, proj.y - zg.y) <= (zg.r || 75));
      const leechNull = inZeroG && G.enemies && G.enemies.some(e => !e.dead && e.isGravityLeech && !e.leechCracked && Math.hypot(e.x - proj.x, e.y - proj.y) <= leechRad);
      const effSpeedMult = (inZeroG && !leechNull) ? zgMult : 1.0;
      if (inZeroG && !leechNull && !proj._zeroGSuspended) {
        proj._zeroGSuspended = true;
        if (G.warden) { G.warden.zeroGSuspensions++; G.warden.motifFreq.zerog++; }
      }
      proj.progress += dt * proj.speed * effSpeedMult;

      // Ballistic parabolic trajectory
      const t = clamp(proj.progress, 0, 1);
      proj.x = proj.sx + (proj.tx - proj.sx) * t;
      proj.y = proj.sy + (proj.ty - proj.sy) * t - Math.sin(t * Math.PI) * 65;

      // Parry Window (extended while suspended in Zero-G)
      proj.parryWindow = !proj.deflected && ((inZeroG && !leechNull) || (t >= 0.70 && t <= 0.98));

      if (t >= 1.0) {
        if (proj.deflected) {
          // 300% Crit True Damage on enemy cluster
          const critDmg = Math.round(proj.damage * 3.0);
          if (G.enemies) {
            for (const foe of G.enemies) {
              if (!foe.dead && Math.hypot(foe.x - proj.tx, foe.y - proj.ty) <= 80) {
                if (foe.isFoldAnchor && !foe.anchorCracked && typeof crackFoldAnchor === 'function') crackFoldAnchor(foe);
                dealDamage(foe, critDmg, 'true', 'mech', { crit: true, isParryEcho: true, isReaction: true, chain: ['parry_echo'] });
              }
            }
          }
          if (typeof processDeflectedImpact === 'function') processDeflectedImpact(proj, critDmg);
          if (typeof shake === 'function') shake(10.0);
          if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');
          if (typeof burst === 'function') burst(proj.tx, proj.ty, 25, '#38bdf8', 160, 0.6, 4, true);
          if (typeof addText === 'function') addText(proj.tx, proj.ty - 25, 'DEFLECTION BLAST! ' + critDmg, '#38bdf8', 16);
        } else {
          // Hits target tower
          if (proj.targetTower) {
            proj.targetTower.empT = Math.max(proj.targetTower.empT || 0, 2.5);
            if (typeof burst === 'function') burst(proj.targetTower.x, proj.targetTower.y, 14, '#ef4444', 90, 0.4, 2.5, false);
            if (typeof addText === 'function') addText(proj.targetTower.x, proj.targetTower.y - 18, 'DISRUPTED', '#ef4444', 12);
          }
          if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');
        }
        G.hostileProjectiles.splice(i, 1);
      }
    }
  }

  // 3. Magnetized Loot Particles
  if (G.lootParticles && G.lootParticles.length > 0) {
    for (let i = G.lootParticles.length - 1; i >= 0; i--) {
      const lp = G.lootParticles[i];
      lp.life -= dt;
      const speed = 400 * dt;
      const dx = lp.tx - lp.x, dy = lp.ty - lp.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 15 || lp.life <= 0) {
        G.gold = (G.gold || 0) + lp.val;
        G.lootParticles.splice(i, 1);
      } else {
        lp.x += (dx / dist) * speed;
        lp.y += (dy / dist) * speed;
      }
    }
  }

  // 4. Harmonic Beams & Towers Buff Decay
  if (G.harmonicBeams && G.harmonicBeams.length > 0) {
    for (let i = G.harmonicBeams.length - 1; i >= 0; i--) {
      G.harmonicBeams[i].life -= dt;
      if (G.harmonicBeams[i].life <= 0) G.harmonicBeams.splice(i, 1);
    }
  }
  if (G.towers) {
    for (const t of G.towers) {
      if (t.harmonicBuff > 0) t.harmonicBuff = Math.max(0, t.harmonicBuff - dt);
    }
  }

  // 5. Update Nemesis AI & Paradox Continuum
  updateNemesisAI(dt);
  updateParadoxContinuum(dt);

  // 6. 18.0 The Cataclysmic Convergence & Dynamic Escalation Protocols
  updateCataclysmSystems(dt);
  updateOmegaCrisisSystems(dt);
  updatePredatorScalingSystems(dt);

  // 7. 19.0 The Omni-Synthesis Crucible & Evolutionary Phylogeny
  updateOmniSynthesisSystems(dt);
  updatePhylogenyDirector(dt);
  updateParadigmShiftSystems(dt);

  // 8. 20.0 The Transcendent Architecture & Non-Euclidean Crucible
  updateBastion20Systems(dt);
}

/* ============================================================
   18.0 THE CATACLYSMIC CONVERGENCE & CRISIS ESCALATION PROTOCOLS
   ============================================================ */

function triggerCataclysmEvent(type) {
  if (!G) return false;
  if (!G.cataclysm) {
    G.cataclysm = {
      activeType: null, timer: 0, maxDuration: 20.0,
      fissures: [], blizzardActive: false, ionSurgeActive: false
    };
  }
  const sW = typeof W !== 'undefined' ? W : 960;
  const sH = typeof H !== 'undefined' ? H : 600;
  const cfg = typeof CATACLYSM_CONFIG !== 'undefined' ? CATACLYSM_CONFIG : {
    duration: 20.0, magmaDamagePct: 0.08, magmaArmorShred: 1.0,
    blizzardBallisticRatePenalty: 0.40, blizzardShatterRadius: 110, blizzardShatterDamageMult: 2.50,
    ionSurgePowerSupply: 150, ionSurgeRateMult: 2.0
  };

  G.cataclysm.activeType = type;
  G.cataclysm.timer = cfg.duration;
  G.cataclysm.maxDuration = cfg.duration;

  if (type === 'magma_fissure') {
    G.cataclysm.fissures = [
      { x1: 80, y1: 180, x2: sW - 80, y2: 240, warningT: 6.0, activeT: 14.0 },
      { x1: 280, y1: 60, x2: 440, y2: sH - 60, warningT: 6.0, activeT: 14.0 }
    ];
    if (typeof shake === 'function') shake(14.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('rockslide');
    if (typeof addText === 'function') addText(sW / 2, 70, 'TECTONIC MAGMA FISSURES OPENING!', '#ef4444', 18);
    G.banner = { text: 'PLANETARY CATACLYSM: MAGMA FISSURES!', sub: 'Ground splitting along fault lines! Relocate/reinforce towers in 6s!', t: 0, max: 4.5, color: '#ef4444' };
  } else if (type === 'flash_blizzard') {
    G.cataclysm.blizzardActive = true;
    if (typeof shake === 'function') shake(8.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('freeze');
    if (typeof addText === 'function') addText(sW / 2, 70, 'SUB-ZERO FLASH BLIZZARD (-80°C)!', '#38bdf8', 18);
    G.banner = { text: 'PLANETARY CATACLYSM: FLASH BLIZZARD!', sub: 'Ballistics dampened (-40%), Cryo permanently freezes & heavy strikes SHATTER!', t: 0, max: 4.5, color: '#38bdf8' };
  } else if (type === 'ion_surge') {
    G.cataclysm.ionSurgeActive = true;
    if (typeof shake === 'function') shake(10.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overload');
    if (typeof addText === 'function') addText(sW / 2, 70, 'ION SURGE CASCADE (+150 MW SURPLUS)!', '#22d3ee', 18);
    G.banner = { text: 'PLANETARY CATACLYSM: ION SURGE CASCADE!', sub: '+150 MW grid surplus! Energy towers fire 2x faster with zero ammo burn!', t: 0, max: 4.5, color: '#22d3ee' };
  }
  return true;
}

function triggerBlizzardShatter(e, damage) {
  if (!G || !e) return damage;
  const cfg = typeof CATACLYSM_CONFIG !== 'undefined' ? CATACLYSM_CONFIG : {
    blizzardShatterRadius: 110, blizzardShatterDamageMult: 2.50
  };
  const shatterDmg = Math.round(damage * cfg.blizzardShatterDamageMult);
  const radius = cfg.blizzardShatterRadius;

  if (typeof burst === 'function') burst(e.x, e.y, 24, '#38bdf8', 150, 0.5, 3.5, true);
  if (typeof addRing === 'function') addRing(e.x, e.y, 8, radius, 0.45, '#38bdf8', 4);
  if (typeof addText === 'function') addText(e.x, e.y - 25, 'CRYO SHRAPNEL SHATTER! ' + shatterDmg, '#38bdf8', 15);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shatter');

  if (G.enemies) {
    for (const other of G.enemies) {
      if (other !== e && !other.dead && Math.hypot(other.x - e.x, other.y - e.y) <= radius) {
        dealDamage(other, shatterDmg, 'cryo', 'blizzard_shatter', { isShatter: true });
      }
    }
  }
  return shatterDmg;
}

function triggerOmegaCrisis(type) {
  if (!G) return false;
  if (!G.omegaCrisis) {
    G.omegaCrisis = {
      active: false, type: null, timer: 0, maxTimer: 25.0,
      entity: null, valves: null, triumphT: 0, reactorBuffT: 0
    };
  }
  const sW = typeof W !== 'undefined' ? W : 960;
  const sH = typeof H !== 'undefined' ? H : 600;
  const cfg = typeof OMEGA_CRISIS_CONFIG !== 'undefined' ? OMEGA_CRISIS_CONFIG : {
    harvesterDuration: 25.0, harvesterHp: 3500, harvesterRewardGold: 500, harvesterRewardCores: 10,
    sporeQueenDuration: 14.0, sporeQueenHp: 2000, sporeQueenRewardGold: 350,
    reactorMeltdownDuration: 18.0, reactorValveCount: 3, reactorBuffDuration: 15.0, reactorBuffDmgMult: 2.0
  };

  G.omegaCrisis.active = true;
  G.omegaCrisis.type = type;

  if (type === 'rogue_harvester') {
    G.omegaCrisis.timer = cfg.harvesterDuration;
    G.omegaCrisis.maxTimer = cfg.harvesterDuration;
    G.omegaCrisis.entity = {
      type: 'rogue_harvester',
      x: sW / 2, y: sH * 0.35,
      hp: cfg.harvesterHp, maxHp: cfg.harvesterHp,
      r: 32, empTimer: 4.0
    };
    if (typeof shake === 'function') shake(12.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boss');
    G.banner = { text: 'CLASS-OMEGA CRISIS: ROGUE HARVESTER!', sub: 'Heavy rogue core dropped! 25s to destroy before catastrophic failure!', t: 0, max: 4.5, color: '#f59e0b' };
  } else if (type === 'spore_queen') {
    G.omegaCrisis.timer = cfg.sporeQueenDuration;
    G.omegaCrisis.maxTimer = cfg.sporeQueenDuration;
    let bestTower = null;
    if (G.towers && G.towers.length > 0) {
      bestTower = G.towers.reduce((maxT, t) => (t.invested || t.cost || 0) > (maxT.invested || maxT.cost || 0) ? t : maxT, G.towers[0]);
    }
    G.omegaCrisis.entity = {
      type: 'spore_queen',
      x: sW * 0.72, y: sH * 0.38,
      hp: cfg.sporeQueenHp, maxHp: cfg.sporeQueenHp,
      r: 28, tetheredTower: bestTower,
      tetherSevered: false
    };
    if (bestTower) bestTower.corrupted = true;
    if (typeof shake === 'function') shake(10.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('harpoon_tether');
    G.banner = { text: 'CLASS-OMEGA CRISIS: NEURAL SPORE QUEEN!', sub: 'Mind-control tether active! Sever with Titan Mech blade strike in 14s!', t: 0, max: 4.5, color: '#c084fc' };
  } else if (type === 'reactor_meltdown') {
    G.omegaCrisis.timer = cfg.reactorMeltdownDuration;
    G.omegaCrisis.maxTimer = cfg.reactorMeltdownDuration;
    G.omegaCrisis.valves = [
      { id: 1, x: 200, y: 160, r: 24, purged: false },
      { id: 2, x: 760, y: 220, r: 24, purged: false },
      { id: 3, x: 480, y: 440, r: 24, purged: false }
    ];
    if (typeof shake === 'function') shake(14.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('emp');
    G.banner = { text: 'CLASS-OMEGA CRISIS: SUB-REACTOR MELTDOWN!', sub: 'Thermal runaway! Stomp all 3 emergency purge valves with Titan Mech in 18s!', t: 0, max: 4.5, color: '#ef4444' };
  }
  return true;
}

function purgeReactorValve(valveId) {
  if (!G || !G.omegaCrisis || !G.omegaCrisis.active || G.omegaCrisis.type !== 'reactor_meltdown' || !G.omegaCrisis.valves) return false;
  const valve = G.omegaCrisis.valves.find(v => v.id === valveId);
  if (!valve || valve.purged) return false;

  valve.purged = true;
  if (typeof burst === 'function') burst(valve.x, valve.y, 25, '#38bdf8', 130, 0.5, 3.5, true);
  if (typeof addRing === 'function') addRing(valve.x, valve.y, 8, 55, 0.4, '#38bdf8', 4);
  if (typeof addText === 'function') addText(valve.x, valve.y - 25, 'VALVE #' + valveId + ' PURGED!', '#38bdf8', 15);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('steam_purge');

  const allPurged = G.omegaCrisis.valves.every(v => v.purged);
  if (allPurged) {
    resolveOmegaCrisis(true);
  }
  return true;
}

function severQueenTether() {
  if (!G || !G.omegaCrisis || !G.omegaCrisis.active || G.omegaCrisis.type !== 'spore_queen' || !G.omegaCrisis.entity) return false;
  const q = G.omegaCrisis.entity;
  if (q.tetherSevered) return false;

  q.tetherSevered = true;
  if (q.tetheredTower) q.tetheredTower.corrupted = false;
  if (typeof burst === 'function') burst(q.x, q.y, 25, '#c084fc', 150, 0.5, 4, true);
  if (typeof addText === 'function') addText(q.x, q.y - 30, 'TETHER SEVERED!', '#c084fc', 16);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('strike');

  resolveOmegaCrisis(true);
  return true;
}

function resolveOmegaCrisis(success) {
  if (!G || !G.omegaCrisis || !G.omegaCrisis.active) return false;
  const sW = typeof W !== 'undefined' ? W : 960;
  const sH = typeof H !== 'undefined' ? H : 600;
  const type = G.omegaCrisis.type;
  const cfg = typeof OMEGA_CRISIS_CONFIG !== 'undefined' ? OMEGA_CRISIS_CONFIG : {
    harvesterRewardGold: 500, harvesterRewardCores: 10,
    sporeQueenRewardGold: 350, reactorBuffDuration: 15.0
  };

  if (success) {
    if (type === 'rogue_harvester') {
      if (G.enemies) {
        for (const e of G.enemies) {
          if (!e.dead && e.type !== 'boss') {
            e.hp = 0;
            e.dead = true;
            if (typeof burst === 'function') burst(e.x, e.y, 10, '#f59e0b', 90, 0.35, 2, false);
          }
        }
      }
      G.gold = (G.gold || 0) + cfg.harvesterRewardGold;
      G.naniteCores = (G.naniteCores || 0) + cfg.harvesterRewardCores;
      if (typeof addText === 'function') addText(sW / 2, sH / 2, 'HARVESTER CRUSHED! +' + cfg.harvesterRewardGold + 'G +' + cfg.harvesterRewardCores + ' CORES', '#fbbf24', 18);
    } else if (type === 'spore_queen') {
      G.gold = (G.gold || 0) + cfg.sporeQueenRewardGold;
      if (typeof CYBER_ENGRAMS_DATABASE !== 'undefined') {
        const pKeys = Object.keys(CYBER_ENGRAMS_DATABASE.prefixes);
        const sKeys = Object.keys(CYBER_ENGRAMS_DATABASE.suffixes);
        const pId = pKeys[Math.floor(Math.random() * pKeys.length)];
        const sId = sKeys[Math.floor(Math.random() * sKeys.length)];
        const eng = {
          id: 'engram_' + (++eid),
          prefix: pId,
          suffix: sId,
          name: CYBER_ENGRAMS_DATABASE.prefixes[pId].name + ' ' + CYBER_ENGRAMS_DATABASE.suffixes[sId].name.replace('...of the ', '').replace('...of ', ''),
          color: CYBER_ENGRAMS_DATABASE.prefixes[pId].color,
          tier: 'Mythic'
        };
        if (!G.cyberEngramsInventory) G.cyberEngramsInventory = [];
        G.cyberEngramsInventory.push(eng);
        if (typeof addText === 'function') addText(sW / 2, sH / 2, 'SPORE QUEEN NEUTRALIZED! MYTHIC ENGRAM ACQUIRED', '#c084fc', 18);
      }
    } else if (type === 'reactor_meltdown') {
      G.omegaCrisis.reactorBuffT = cfg.reactorBuffDuration;
      if (typeof addText === 'function') addText(sW / 2, sH / 2, 'REACTOR PURGE SUCCESS! +100% TOWER DAMAGE OVERDRIVE!', '#10b981', 18);
    }
    triggerCrisisTriumph();
  } else {
    if (type === 'rogue_harvester') {
      G.lives = Math.max(1, Math.floor((G.lives || 20) * 0.5));
      if (G.towers && G.towers.length > 0) {
        for (let i = 0; i < Math.min(3, G.towers.length); i++) {
          G.towers[i].empT = 5.0;
        }
      }
    } else if (type === 'spore_queen') {
      G.lives = Math.max(1, (G.lives || 20) - 5);
    } else if (type === 'reactor_meltdown') {
      G.lives = Math.max(1, (G.lives || 20) - 5);
    }
    if (typeof shake === 'function') shake(16.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('gameover');
    G.banner = { text: 'CLASS-OMEGA CRISIS FAILED!', sub: 'Defensive integrity compromised! Severe losses suffered!', t: 0, max: 4.0, color: '#ef4444' };
  }

  G.omegaCrisis.active = false;
  G.omegaCrisis.entity = null;
  G.omegaCrisis.valves = null;
  return true;
}

function triggerCrisisTriumph() {
  if (!G) return;
  if (!G.omegaCrisis) G.omegaCrisis = {};
  const sW = typeof W !== 'undefined' ? W : 960;
  const sH = typeof H !== 'undefined' ? H : 600;
  G.omegaCrisis.triumphT = 2.5;
  G.timeDilation = 2.5;

  if (typeof shake === 'function') shake(10.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('victory');

  if (G.nemesis) {
    G.nemesis.tvmScore = (G.nemesis.tvmScore || 0) + 3000;
  }

  if (!G.lootParticles) G.lootParticles = [];
  const cx = sW / 2, cy = sH / 2;
  const targetX = (G.mech && G.mech.active) ? G.mech.x : cx;
  const targetY = (G.mech && G.mech.active) ? G.mech.y : cy;
  for (let i = 0; i < 15; i++) {
    const ang = Math.random() * TAU;
    const dist = 30 + Math.random() * 80;
    G.lootParticles.push({
      x: cx + Math.cos(ang) * dist,
      y: cy + Math.sin(ang) * dist,
      tx: targetX,
      ty: targetY,
      val: 10,
      life: 1.5 + Math.random() * 0.8
    });
  }

  G.banner = { text: '★ CRISIS TRIUMPH OVERDRIVE! ★', sub: 'Tactical Mastery Achieved! TVM SSS Omni-Strategist Boost!', t: 0, max: 3.5, color: '#fbbf24' };
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const l2 = (x2 - x1) ** 2 + (y2 - y1) ** 2;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / l2;
  t = clamp(t, 0, 1);
  return Math.hypot(px - (x1 + t * (x2 - x1)), py - (y1 + t * (y2 - y1)));
}

function updateCataclysmSystems(dt) {
  if (!G || !G.cataclysm) return;
  const c = G.cataclysm;
  const sW = typeof W !== 'undefined' ? W : 960;
  if (c.timer > 0) {
    c.timer -= dt;

    if (c.activeType === 'magma_fissure' && c.fissures && c.fissures.length > 0) {
      const cfg = typeof CATACLYSM_CONFIG !== 'undefined' ? CATACLYSM_CONFIG : { magmaDamagePct: 0.08, magmaArmorShred: 1.0 };
      for (const f of c.fissures) {
        if (f.warningT > 0) {
          f.warningT = Math.max(0, f.warningT - dt);
        } else if (f.activeT > 0) {
          f.activeT = Math.max(0, f.activeT - dt);
          if (G.enemies) {
            for (const e of G.enemies) {
              if (e.dead) continue;
              const dist = distToSegment(e.x, e.y, f.x1, f.y1, f.x2, f.y2);
              if (dist <= 35) {
                e.shred = cfg.magmaArmorShred;
                const dmg = (e.maxHp * cfg.magmaDamagePct) * dt;
                dealDamage(e, dmg, 'true', 'magma_fissure', { noReaction: true });
                if (Math.random() < 0.2 && typeof burst === 'function') burst(e.x, e.y, 2, '#ea580c', 40, 0.25, 2, false);
              }
            }
          }
          if (G.towers) {
            for (const t of G.towers) {
              const dist = distToSegment(t.x, t.y, f.x1, f.y1, f.x2, f.y2);
              if (dist <= 40 && (!t.tier || t.tier < 1)) {
                t.empT = Math.max(t.empT || 0, 1.0);
              }
            }
          }
        }
      }
    }

    if (c.timer <= 0) {
      c.activeType = null;
      c.blizzardActive = false;
      c.ionSurgeActive = false;
      c.fissures = [];
      if (typeof addText === 'function') addText(sW / 2, 70, 'PLANETARY CATACLYSM SUBSIDED', '#94a3b8', 16);
    }
  }
}

function updateOmegaCrisisSystems(dt) {
  if (!G || !G.omegaCrisis) return;
  const oc = G.omegaCrisis;

  if (oc.reactorBuffT > 0) oc.reactorBuffT = Math.max(0, oc.reactorBuffT - dt);
  if (oc.triumphT > 0) oc.triumphT = Math.max(0, oc.triumphT - dt);

  if (oc.active) {
    oc.timer -= dt;

    if (oc.type === 'rogue_harvester' && oc.entity) {
      oc.entity.empTimer = (oc.entity.empTimer || 4.0) - dt;
      if (oc.entity.empTimer <= 0) {
        oc.entity.empTimer = 5.0;
        if (typeof addRing === 'function') addRing(oc.entity.x, oc.entity.y, 10, 160, 0.5, '#ef4444', 4);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('emp');
        if (G.towers) {
          for (const t of G.towers) {
            if (Math.hypot(t.x - oc.entity.x, t.y - oc.entity.y) <= 160) {
              t.empT = Math.max(t.empT || 0, 2.0);
            }
          }
        }
      }
      if (oc.entity.hp <= 0) {
        resolveOmegaCrisis(true);
        return;
      }
    }

    if (oc.type === 'spore_queen' && oc.entity) {
      if (oc.entity.hp <= 0) {
        resolveOmegaCrisis(true);
        return;
      }
    }

    if (oc.timer <= 0) {
      resolveOmegaCrisis(false);
    }
  }
}

function updatePredatorScalingSystems(dt) {
  if (!G || !G.predatorScaling) return;
  const ps = G.predatorScaling;
  const cfg = typeof PREDATOR_SCALING_CONFIG !== 'undefined' ? PREDATOR_SCALING_CONFIG : { velocityThreshold: 2.2 };

  // Live rolling kills/s update
  G.killSecTimer = (G.killSecTimer || 0) + dt;
  if (G.killSecTimer >= 1.0) {
    G.recentKillsPerSec = G.killCountThisSec !== undefined ? G.killCountThisSec : 0;
    G.killCountThisSec = 0;
    G.killSecTimer = 0;
  }

  if (G.state !== 'active' || !G.wave || G.wave < 3) {
    if (G.recentKillsPerSec === undefined) G.recentKillsPerSec = 0;
    ps.velocity = 1.0;
    return;
  }

  const killsPerSec = G.recentKillsPerSec !== undefined ? G.recentKillsPerSec : 0;
  const killVelocity = killsPerSec / 1.5;
  const liveRatio = Math.max(0.1, (G.lives || 20) / 20);
  const goldFactor = 1 + (G.gold || 0) / 1000;
  ps.velocity = parseFloat((killVelocity * liveRatio * goldFactor).toFixed(2));

  if (ps.velocity >= cfg.velocityThreshold && !ps.apexRetribution) {
    ps.apexRetribution = true;
    if (typeof shake === 'function') shake(15.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('alpha_roar');
    G.banner = {
      text: 'PREDATOR SCALING: APEX RETRIBUTION!',
      sub: 'Tactical Velocity ≥ 2.2! Nemesis Dread-Colossus & Kamikaze Raptors deployed! 2x Gold/3x Score!',
      t: 0, max: 5.0, color: '#f43f5e'
    };
    if (typeof spawnEnemy === 'function') {
      spawnEnemy('nemesis_dread_colossus', G.wave || 1);
      spawnEnemy('kamikaze_raptor', G.wave || 1);
      spawnEnemy('kamikaze_raptor', G.wave || 1);
      spawnEnemy('kamikaze_raptor', G.wave || 1);
    }
  }
}

/* ============================================================
   19.0 THE OMNI-SYNTHESIS CRUCIBLE & EVOLUTIONARY PHYLOGENY PROTOCOLS
   ============================================================ */

function triggerBoseEinsteinSingularity(x, y) {
  if (!G) return false;
  if (!G.omniSynthesis) G.omniSynthesis = { cyclones: [], singularities: [], tachyonBeams: [], magmaGeysers: [] };
  const cfg = typeof OMNI_SYNTHESIS_CONFIG !== 'undefined' ? OMNI_SYNTHESIS_CONFIG : { boseEinsteinRadius: 140, boseEinsteinDmgMult: 3.50 };

  G.omniSynthesis.singularities.push({ x, y, r: cfg.boseEinsteinRadius, life: 0.8, maxLife: 0.8 });

  if (typeof shake === 'function') shake(16.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('reaction');
    Sfx.play('shockwave');
  }
  if (typeof addRing === 'function') addRing(x, y, 16, cfg.boseEinsteinRadius, 0.6, '#38bdf8', 6);
  if (typeof burst === 'function') burst(x, y, 40, '#e0f2fe', 220, 0.7, 4.5, true);
  if (typeof addText === 'function') addText(x, y - 35, '★ BOSE-EINSTEIN SINGULARITY! ★', '#38bdf8', 18);

  if (G.enemies) {
    for (const foe of G.enemies) {
      if (foe.dead) continue;
      const d = Math.hypot(foe.x - x, foe.y - y);
      if (d <= cfg.boseEinsteinRadius) {
        foe.x = x + (foe.x - x) * 0.2;
        foe.y = y + (foe.y - y) * 0.2;
        const baseDmg = Math.round(100 * cfg.boseEinsteinDmgMult);
        dealDamage(foe, baseDmg, 'true', 'bose_einstein', { noReaction: true });
        foe.freezeT = Math.max(foe.freezeT || 0, 4.0);
      }
    }
  }
  return true;
}

function triggerThermobaricCyclone(x, y) {
  if (!G) return false;
  if (!G.omniSynthesis) G.omniSynthesis = { cyclones: [], singularities: [], tachyonBeams: [], magmaGeysers: [] };
  const cfg = typeof OMNI_SYNTHESIS_CONFIG !== 'undefined' ? OMNI_SYNTHESIS_CONFIG : { thermobaricDuration: 6.0, thermobaricDps: 120, thermobaricRadius: 95 };

  G.omniSynthesis.cyclones.push({
    x, y, r: cfg.thermobaricRadius, life: cfg.thermobaricDuration, maxLife: cfg.thermobaricDuration, dps: cfg.thermobaricDps
  });

  if (typeof shake === 'function') shake(10.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('reaction');
    Sfx.play('soil_burn');
  }
  if (typeof addRing === 'function') addRing(x, y, 10, cfg.thermobaricRadius, 0.5, '#ea580c', 4);
  if (typeof burst === 'function') burst(x, y, 30, '#ea580c', 160, 0.6, 4, true);
  if (typeof addText === 'function') addText(x, y - 28, 'THERMOBARIC CYCLONE (120 DPS)!', '#ea580c', 16);
  return true;
}

function triggerTachyonWeb(x, y, srcTower) {
  if (!G || !G.towers) return false;
  const cfg = typeof OMNI_SYNTHESIS_CONFIG !== 'undefined' ? OMNI_SYNTHESIS_CONFIG : { tachyonRicochetMax: 6, tachyonDmgMult: 1.80 };
  const nearby = G.towers.filter(t => t !== srcTower && Math.hypot(t.x - x, t.y - y) <= 240).slice(0, cfg.tachyonRicochetMax);
  if (nearby.length === 0) return false;

  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('laser_beam');
  if (typeof addText === 'function') addText(x, y - 25, 'TACHYON RICOCHET WEB x' + nearby.length, '#22d3ee', 15);

  for (const t of nearby) {
    if (typeof addFx === 'function') addFx('tracer', x, y, t.x, t.y, 0.35, '#22d3ee', 3.5);
    if (typeof burst === 'function') burst(t.x, t.y, 10, '#22d3ee', 80, 0.3, 2.5, false);

    if (G.enemies) {
      for (const foe of G.enemies) {
        if (!foe.dead && Math.hypot(foe.x - t.x, foe.y - t.y) <= 130) {
          dealDamage(foe, Math.round(75 * cfg.tachyonDmgMult), 'energy', srcTower, { noReaction: true });
          if (typeof addFx === 'function') addFx('tracer', t.x, t.y, foe.x, foe.y, 0.25, '#38bdf8', 2.5);
          break;
        }
      }
    }
  }
  return true;
}

function triggerMagmaGeyser(x, y) {
  if (!G) return false;
  if (!G.omniSynthesis) G.omniSynthesis = { cyclones: [], singularities: [], tachyonBeams: [], magmaGeysers: [] };
  const cfg = typeof OMNI_SYNTHESIS_CONFIG !== 'undefined' ? OMNI_SYNTHESIS_CONFIG : { magmaGeyserDuration: 5.0, magmaGeyserDps: 45, magmaGeyserSlow: 0.50 };

  G.omniSynthesis.magmaGeysers.push({
    x, y, r: 85, life: cfg.magmaGeyserDuration, maxLife: cfg.magmaGeyserDuration, dps: cfg.magmaGeyserDps, slow: cfg.magmaGeyserSlow
  });

  if (typeof shake === 'function') shake(12.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('rockslide');
    Sfx.play('shockwave');
  }
  if (typeof burst === 'function') burst(x, y, 28, '#f59e0b', 160, 0.55, 4, true);
  if (typeof addText === 'function') addText(x, y - 25, 'MAGMA GEYSER INJECTION!', '#f59e0b', 16);
  return true;
}

function socketSubCore(tower, slotIndex, moduleId) {
  if (!tower || slotIndex < 0 || slotIndex > 2 || !moduleId) return false;
  if (!tower.subCores) tower.subCores = [null, null, null];
  tower.subCores[slotIndex] = moduleId;

  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('upgrade');
    Sfx.play('neural_link');
  }
  if (typeof burst === 'function') burst(tower.x, tower.y, 16, '#38bdf8', 90, 0.4, 2.5, true);
  if (typeof addText === 'function') addText(tower.x, tower.y - 25, 'SUB-CORE: ' + moduleId.toUpperCase(), '#38bdf8', 13);
  if (G) G.uiDirty = true;
  return true;
}

function createFluxConduit(t1, t2) {
  if (!G || !t1 || !t2 || t1 === t2) return null;
  const dist = Math.hypot(t1.x - t2.x, t1.y - t2.y);
  if (dist > 180) return null;
  if (!G.fluxConduits) G.fluxConduits = [];

  let pairType = 'hybrid_resonance';
  const types = [t1.type, t2.type];
  if (types.includes('gatling') && types.includes('cryo')) pairType = 'gatling_cryo';
  else if (types.includes('rail') && types.includes('tesla')) pairType = 'rail_tesla';
  else if (types.includes('plasma') && types.includes('relay')) pairType = 'plasma_relay';

  const conduit = {
    id: 'flux_' + (++eid),
    t1,
    t2,
    type: pairType,
    disabledT: 0
  };
  G.fluxConduits.push(conduit);

  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('laser_beam');
    Sfx.play('neural_link');
  }
  if (typeof burst === 'function') burst((t1.x + t2.x) / 2, (t1.y + t2.y) / 2, 14, '#22d3ee', 80, 0.35, 2, true);
  if (typeof addText === 'function') addText((t1.x + t2.x) / 2, (t1.y + t2.y) / 2 - 15, 'FLUX CONDUIT: ' + pairType.toUpperCase(), '#22d3ee', 13);
  return conduit;
}

function removeFluxConduit(conduitId) {
  if (!G || !G.fluxConduits) return false;
  const idx = G.fluxConduits.findIndex(fc => fc.id === conduitId);
  if (idx === -1) return false;
  G.fluxConduits.splice(idx, 1);
  return true;
}

function activateParadigmShift(id) {
  if (!G) return false;
  const cfg = typeof PARADIGM_SHIFT_CONFIG !== 'undefined' ? PARADIGM_SHIFT_CONFIG[id] : null;
  if (!cfg) return false;
  if (!G.paradigmShift) G.paradigmShift = { active: null, wisps: [], runawayTimer: 0, mirrorTowers: false };

  G.paradigmShift.active = id;
  if (id === 'quantum_duplication') G.paradigmShift.mirrorTowers = true;

  if (typeof shake === 'function') shake(12.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overload');
  G.banner = {
    text: 'PARADIGM SHIFT: ' + cfg.name.toUpperCase(),
    sub: 'Reality Modulated! Extreme Risk & Power Activated!',
    t: 0, max: 4.5, color: '#f43f5e'
  };
  return true;
}

function speciateTaxa(mutationId) {
  if (!G) return;
  if (!G.phylogeny) G.phylogeny = { activeMutations: [] };
  if (!G.phylogeny.activeMutations.includes(mutationId)) {
    G.phylogeny.activeMutations.push(mutationId);
    if (typeof shake === 'function') shake(10.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('alpha_roar');
    const sW = typeof W !== 'undefined' ? W : 960;
    if (typeof addText === 'function') addText(sW / 2, 80, 'MUTATION SPECIATION: ' + mutationId.toUpperCase(), '#ef4444', 16);
    G.banner = {
      text: 'PHYLOGENY SPECIATION: ' + mutationId.toUpperCase(),
      sub: 'The Swarm has mutated a direct counter to your build!',
      t: 0, max: 4.0, color: '#ef4444'
    };
    if (typeof spawnEnemy === 'function') {
      spawnEnemy(mutationId, G.wave || 1);
      spawnEnemy(mutationId, G.wave || 1);
    }
  }
}

function updateOmniSynthesisSystems(dt) {
  if (!G || !G.omniSynthesis) return;
  const os = G.omniSynthesis;

  if (os.cyclones && os.cyclones.length > 0) {
    for (let i = os.cyclones.length - 1; i >= 0; i--) {
      const cy = os.cyclones[i];
      cy.life -= dt;
      if (G.enemies) {
        for (const foe of G.enemies) {
          if (!foe.dead && Math.hypot(foe.x - cy.x, foe.y - cy.y) <= cy.r) {
            dealDamage(foe, cy.dps * dt, 'true', 'thermobaric_cyclone', { noReaction: true });
            foe.noRegen = true;
          }
        }
      }
      if (cy.life <= 0) os.cyclones.splice(i, 1);
    }
  }

  if (os.singularities && os.singularities.length > 0) {
    for (let i = os.singularities.length - 1; i >= 0; i--) {
      os.singularities[i].life -= dt;
      if (os.singularities[i].life <= 0) os.singularities.splice(i, 1);
    }
  }

  if (os.magmaGeysers && os.magmaGeysers.length > 0) {
    for (let i = os.magmaGeysers.length - 1; i >= 0; i--) {
      const mg = os.magmaGeysers[i];
      mg.life -= dt;
      if (G.enemies) {
        for (const foe of G.enemies) {
          if (!foe.dead && Math.hypot(foe.x - mg.x, foe.y - mg.y) <= mg.r) {
            dealDamage(foe, mg.dps * dt, 'plasma', 'magma_geyser', { noReaction: true });
            foe.slowT = Math.max(foe.slowT || 0, 1.0);
            foe.slowAmt = Math.max(foe.slowAmt || 0, mg.slow);
          }
        }
      }
      if (mg.life <= 0) os.magmaGeysers.splice(i, 1);
    }
  }

  if (G.fluxConduits && G.fluxConduits.length > 0) {
    for (const fc of G.fluxConduits) {
      if (fc.disabledT > 0) fc.disabledT = Math.max(0, fc.disabledT - dt);
    }
  }
}

function updatePhylogenyDirector(dt) {
  if (!G || !G.phylogeny) return;
  const dtTrack = G.damageTrack || {};
  const total = (dtTrack.phys || 0) + (dtTrack.cryo || 0) + (dtTrack.energy || 0) + (dtTrack.plasma || 0) + 1;
  const pKin = (dtTrack.phys || 0) / total;
  const pCryo = (dtTrack.cryo || 0) / total;
  const pElec = ((dtTrack.energy || 0) + (dtTrack.plasma || 0)) / total;
  G.phylogeny.profile = { kin: pKin, cryo: pCryo, elec: pElec };

  if (G.state === 'active' && G.wave >= 4 && G.wave % 2 === 0 && G.phylogeny.lastEvalWave !== G.wave) {
    G.phylogeny.lastEvalWave = G.wave;
    if (pKin >= 0.40) {
      speciateTaxa('chitin_phase_carapace');
    } else if (pCryo >= 0.30) {
      speciateTaxa('thermophilic_devourer');
    } else if (pElec >= 0.35) {
      speciateTaxa('faraday_behemoth');
    } else if (G.fluxConduits && G.fluxConduits.length >= 2) {
      speciateTaxa('resonance_weaver');
    }
  }
}

function updateParadigmShiftSystems(dt) {
  if (!G || !G.paradigmShift || !G.paradigmShift.active) return;
  const ps = G.paradigmShift;
  const basePoint = (typeof BASE_PT !== 'undefined') ? BASE_PT : { x: 750, y: 300 };

  if (ps.active === 'inverted_entropy' && ps.wisps && ps.wisps.length > 0) {
    for (let i = ps.wisps.length - 1; i >= 0; i--) {
      const w = ps.wisps[i];
      const dx = basePoint.x - w.x, dy = basePoint.y - w.y;
      const dist = Math.hypot(dx, dy);
      if (dist <= 25) {
        G.lives = Math.max(0, G.lives - 1);
        ps.wisps.splice(i, 1);
        if (typeof shake === 'function') shake(5.0);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('leak');
      } else {
        w.x += (dx / dist) * (w.speed || 45) * dt;
        w.y += (dy / dist) * (w.speed || 45) * dt;
      }
    }
  }

  if (ps.active === 'reactor_runaway') {
    ps.runawayTimer = (ps.runawayTimer || 0) + dt;
    if (ps.runawayTimer >= 15.0) {
      ps.runawayTimer = 0;
      if (G.towers && G.towers.length > 0) {
        for (let k = 0; k < Math.min(2, G.towers.length); k++) {
          const t = G.towers[k];
          t.empT = Math.max(t.empT || 0, 4.0);
          if (typeof burst === 'function') burst(t.x, t.y, 14, '#ef4444', 90, 0.4, 2.5, false);
          if (typeof addText === 'function') addText(t.x, t.y - 18, 'REACTOR SURGE!', '#ef4444', 12);
        }
        if (typeof shake === 'function') shake(8.0);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('emp');
      }
    }
  }
}

/* ============================================================
   20.0 THE TRANSCENDENT ARCHITECTURE & NON-EUCLIDEAN CRUCIBLE
   ============================================================ */

function createSpatialFold(x1, y1, x2, y2) {
  if (!G) return null;
  if (!G.spatialFolds) G.spatialFolds = [];
  const cfg = typeof SPACE_FOLD_CONFIG !== 'undefined' ? SPACE_FOLD_CONFIG : { foldDuration: 12.0, maxStress: 100 };
  const fold = {
    id: 'fold_' + (++eid),
    ptA: { x: x1, y: y1 },
    ptB: { x: x2, y: y2 },
    stress: 0,
    maxStress: cfg.maxStress,
    life: cfg.foldDuration,
    maxLife: cfg.foldDuration,
    active: true
  };
  G.spatialFolds.push(fold);

  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('neural_link');
    Sfx.play('laser_beam');
  }
  if (typeof burst === 'function') {
    burst(x1, y1, 16, '#38bdf8', 90, 0.4, 2.5, true);
    burst(x2, y2, 16, '#38bdf8', 90, 0.4, 2.5, true);
  }
  if (typeof addText === 'function') {
    addText(x1, y1 - 20, 'FOLD ANCHOR ALPHA', '#38bdf8', 12);
    addText(x2, y2 - 20, 'FOLD ANCHOR OMEGA', '#38bdf8', 12);
  }
  if (G) G.uiDirty = true;
  return fold;
}

function updateSpatialFolds(dt) {
  if (!G || !G.spatialFolds || G.spatialFolds.length === 0) return;
  const cfg = typeof SPACE_FOLD_CONFIG !== 'undefined' ? SPACE_FOLD_CONFIG : { decayRate: 4.0 };
  for (let i = G.spatialFolds.length - 1; i >= 0; i--) {
    const f = G.spatialFolds[i];
    f.life -= dt;
    f.stress = Math.max(0, f.stress - cfg.decayRate * dt);
    if (f.life <= 0 || !f.active) {
      G.spatialFolds.splice(i, 1);
    }
  }
}

function triggerAbyssalTear(fold) {
  if (!fold) return;
  fold.active = false;
  if (typeof shake === 'function') shake(16.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('boom');
    Sfx.play('emp');
  }
  if (typeof burst === 'function') {
    burst(fold.ptA.x, fold.ptA.y, 25, '#c084fc', 140, 0.5, 3.5, true);
    burst(fold.ptB.x, fold.ptB.y, 25, '#c084fc', 140, 0.5, 3.5, true);
  }
  if (typeof addText === 'function') addText(fold.ptA.x, fold.ptA.y - 30, '★ ABYSSAL TEAR RIFT! ★', '#c084fc', 16);
  if (G && G.enemies) {
    for (const foe of G.enemies) {
      if (!foe || foe.dead) continue;
      if (Math.hypot(foe.x - fold.ptA.x, foe.y - fold.ptA.y) <= 120 || Math.hypot(foe.x - fold.ptB.x, foe.y - fold.ptB.y) <= 120) {
        if (foe.isGravityLeech && !foe.leechCracked && typeof crackGravityLeech === 'function') crackGravityLeech(foe);
        dealDamage(foe, 180, 'energy', null, { isReaction: true, noReaction: true, chain: ['portal_sling'] });
      }
    }
  }

  if (typeof spawnEnemy === 'function') {
    const p1 = spawnEnemy('void_phantom', G.wave || 1);
    if (p1) { p1.x = fold.ptA.x; p1.y = fold.ptA.y; }
    const p2 = spawnEnemy('void_phantom', G.wave || 1);
    if (p2) { p2.x = fold.ptB.x; p2.y = fold.ptB.y; }
  }
}

function stabilizeSpatialFold(fold, amount) {
  if (!fold) return false;
  const amt = amount || (typeof SPACE_FOLD_CONFIG !== 'undefined' ? SPACE_FOLD_CONFIG.stabilizeAmount : 30);
  fold.stress = Math.max(0, fold.stress - amt);
  if (typeof burst === 'function') burst(fold.ptA.x, fold.ptA.y, 12, '#38bdf8', 70, 0.3, 2, false);
  if (typeof addText === 'function') addText(fold.ptA.x, fold.ptA.y - 20, 'FOLD STABILIZED -' + amt, '#38bdf8', 12);
  return true;
}

function updateEpigeneticEvolution(dt) {
  if (!G || !G.epigeneticSwarm) return;
  const es = G.epigeneticSwarm;
  es.evalTimer = (es.evalTimer || 0) + dt;

  if (G.state === 'active' && es.evalTimer >= 3.0) {
    es.evalTimer = 0;
    const dv = es.damageVector || {};
    const total = (dv.phys || 0) + (dv.cryo || 0) + (dv.energy || 0) + (dv.plasma || 0) + 1;
    const pCryo = (dv.cryo || 0) / total;
    const pElec = ((dv.energy || 0) + (dv.plasma || 0)) / total;
    const pKin = (dv.phys || 0) / total;

    const thresh = typeof EPIGENETIC_SWARM_CONFIG !== 'undefined' ? EPIGENETIC_SWARM_CONFIG.mutationThreshold : 0.55;

    if (pCryo >= thresh && !es.activeMutations.includes('anti_cryo')) {
      es.activeMutations.push('anti_cryo');
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('alpha_roar');
      const sW = typeof W !== 'undefined' ? W : 960;
      if (typeof addText === 'function') addText(sW / 2, 90, 'GENOME MUTATION: CRYO-SUBLIMATION!', '#06b6d4', 15);
    } else if (pElec >= thresh && !es.activeMutations.includes('faraday')) {
      es.activeMutations.push('faraday');
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('alpha_roar');
      const sW = typeof W !== 'undefined' ? W : 960;
      if (typeof addText === 'function') addText(sW / 2, 90, 'GENOME MUTATION: FARADAY ABSORBER!', '#38bdf8', 15);
    } else if (pKin >= thresh && !es.activeMutations.includes('chitin')) {
      es.activeMutations.push('chitin');
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('alpha_roar');
      const sW = typeof W !== 'undefined' ? W : 960;
      if (typeof addText === 'function') addText(sW / 2, 90, 'GENOME MUTATION: CHITIN HARDENING!', '#94a3b8', 15);
    }
  }
}

function applyEpigeneticMutagen(mutagenId) {
  if (!G || !G.epigeneticSwarm) return false;
  const cost = 25;
  if ((G.gold || 0) < cost) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.gold -= cost;
  const es = G.epigeneticSwarm;
  if (mutagenId) {
    const idx = es.activeMutations.indexOf(mutagenId);
    if (idx !== -1) es.activeMutations.splice(idx, 1);
  } else {
    es.activeMutations = [];
    es.damageVector = { phys: 0, cryo: 0, energy: 0, plasma: 0 };
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('reaction');
  const sW = typeof W !== 'undefined' ? W : 960, sH = typeof H !== 'undefined' ? H : 600;
  if (typeof burst === 'function') burst(sW / 2, sH / 2, 20, '#10b981', 120, 0.4, 3, true);
  if (typeof addText === 'function') addText(sW / 2, sH / 2 - 25, 'MUTAGEN PURGE: GENE POOL RESET!', '#10b981', 16);
  if (G) G.uiDirty = true;
  return true;
}

function triggerCoreMeltdown(t) {
  if (!G || !t) return;
  const cfg = typeof OVERCLOCK_CONFIG !== 'undefined' ? OVERCLOCK_CONFIG : { nukeDamage: 10000, nukeRadius: 250, craterDuration: 20.0 };
  if (typeof shake === 'function') shake(20.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('boom');
    Sfx.play('nuke');
  }
  if (typeof addRing === 'function') addRing(t.x, t.y, 20, cfg.nukeRadius, 0.8, '#a855f7', 8);
  if (typeof burst === 'function') burst(t.x, t.y, 50, '#c084fc', 260, 0.8, 5.0, true);
  if (typeof addText === 'function') addText(t.x, t.y - 30, '☢ SUPERCRITICAL DETONATION (10,000 TRUE DMG)!', '#a855f7', 18);

  if (G.enemies) {
    for (const foe of G.enemies) {
      if (!foe.dead && Math.hypot(foe.x - t.x, foe.y - t.y) <= cfg.nukeRadius) {
        dealDamage(foe, cfg.nukeDamage, 'true', 'supercritical_meltdown', { noReaction: true });
      }
    }
  }

  // Create crater on map
  if (!G.craters) G.craters = [];
  G.craters.push({
    x: t.x, y: t.y, c: t.c, r: t.r, duration: cfg.craterDuration, maxDuration: cfg.craterDuration
  });

  // Destroy tower permanently
  const idx = G.towers.indexOf(t);
  if (idx !== -1) G.towers.splice(idx, 1);
  G.uiDirty = true;
}

function updateCraters(dt) {
  if (!G || !G.craters || G.craters.length === 0) return;
  for (let i = G.craters.length - 1; i >= 0; i--) {
    const c = G.craters[i];
    c.duration -= dt;
    if (c.duration <= 0) G.craters.splice(i, 1);
  }
}

function recordParadoxCoopSnapshot() {
  if (!G) return;
  if (!G.paradoxCoop) G.paradoxCoop = { active: false, snapshots: [], ghostFleet: [], ghostT: 0, entropicFriction: 0, snapshotTimer: 0 };
  const pc = G.paradoxCoop;

  const snap = {
    t: Date.now(),
    lives: G.lives,
    enemies: (G.enemies || []).map(e => ({ id: e.id, x: e.x, y: e.y, hp: e.hp })),
    towers: (G.towers || []).map(t => ({ id: t.id, x: t.x, y: t.y, type: t.type, tier: t.tier })),
    mech: G.mech ? { x: G.mech.x, y: G.mech.y, stance: G.mech.stance } : null
  };
  pc.snapshots.push(snap);

  if (pc.snapshots.length > 25) pc.snapshots.shift();
}

function triggerParadoxCoop() {
  if (!G) return false;
  if (!G.paradoxCoop) G.paradoxCoop = { active: false, snapshots: [], ghostFleet: [], ghostT: 0, entropicFriction: 0, snapshotTimer: 0 };
  const pc = G.paradoxCoop;
  if (pc.snapshots.length === 0) recordParadoxCoopSnapshot();

  const oldest = pc.snapshots[0];
  if (!oldest) return false;

  G.lives = Math.max(G.lives, oldest.lives);

  if (G.enemies && oldest.enemies) {
    for (const snapFoe of oldest.enemies) {
      const liveFoe = G.enemies.find(e => e.id === snapFoe.id);
      if (liveFoe && !liveFoe.dead) {
        liveFoe.x = snapFoe.x;
        liveFoe.y = snapFoe.y;
      }
    }
  }

  pc.active = true;
  pc.ghostT = (typeof PARADOX_COOP_CONFIG !== 'undefined' ? PARADOX_COOP_CONFIG.ghostDuration : 12.0);
  pc.ghostFleet = (oldest.towers || []).map(t => ({
    x: t.x, y: t.y, type: t.type, cd: 0
  }));

  if (oldest.mech) {
    pc.ghostMech = { x: oldest.mech.x, y: oldest.mech.y, cd: 0 };
  }

  pc.entropicFriction = (pc.entropicFriction || 0) + 25;

  if (typeof shake === 'function') shake(14.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('time_rewind');
    Sfx.play('laser_beam');
  }
  const sW = typeof W !== 'undefined' ? W : 960, sH = typeof H !== 'undefined' ? H : 600;
  if (typeof addText === 'function') addText(sW / 2, sH / 2 - 30, '★ CHRONOS GHOST FLEET CONVERGENCE! ★', '#22d3ee', 18);

  if (pc.entropicFriction >= (typeof PARADOX_COOP_CONFIG !== 'undefined' ? PARADOX_COOP_CONFIG.maxFriction : 100)) {
    pc.entropicFriction = 0;
    if (typeof spawnEnemy === 'function') {
      const wraith = spawnEnemy('causal_wraith', G.wave || 1);
      if (wraith) { wraith.x = sW / 2; wraith.y = sH / 2; }
    }
  }
  if (G) G.uiDirty = true;
  return true;
}

function updateParadoxCoop(dt) {
  if (!G || !G.paradoxCoop) return;
  const pc = G.paradoxCoop;

  pc.snapshotTimer = (pc.snapshotTimer || 0) + dt;
  if (pc.snapshotTimer >= 0.5) {
    pc.snapshotTimer = 0;
    recordParadoxCoopSnapshot();
  }

  if (!pc.active) return;
  pc.ghostT -= dt;

  if (pc.ghostFleet && pc.ghostFleet.length > 0 && G.enemies) {
    for (const gt of pc.ghostFleet) {
      gt.cd -= dt;
      if (gt.cd <= 0) {
        gt.cd = 0.8;
        let target = null, minDist = 180;
        for (const foe of G.enemies) {
          if (!foe.dead) {
            const d = Math.hypot(foe.x - gt.x, foe.y - gt.y);
            if (d <= minDist) { minDist = d; target = foe; }
          }
        }
        if (target) {
          dealDamage(target, 45, 'energy', 'ghost_fleet', { noReaction: true });
          if (typeof addFx === 'function') addFx('tracer', gt.x, gt.y, target.x, target.y, 0.25, '#22d3ee', 2.5);
        }
      }
    }
  }

  if (pc.ghostT <= 0) {
    pc.active = false;
    pc.ghostFleet = [];
    pc.ghostMech = null;
  }
}

function setMechStance(stance) {
  if (!G || !G.mech) return false;
  const cfg = typeof TITAN_STANCE_CONFIG !== 'undefined' ? TITAN_STANCE_CONFIG : { stances: ['siege_bastion', 'valkyrie_blade', 'matter_siphon'] };
  if (!cfg.stances.includes(stance)) return false;

  G.mech.stance = stance;
  if (stance === 'valkyrie_blade') {
    G.mech.speed = cfg.valkyrieSpeed || 240;
  } else if (stance === 'siege_bastion') {
    G.mech.speed = 0;
  } else {
    G.mech.speed = 120;
  }

  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('neural_link');
  if (typeof burst === 'function') burst(G.mech.x, G.mech.y, 14, '#38bdf8', 90, 0.4, 2.5, true);
  if (typeof addText === 'function') addText(G.mech.x, G.mech.y - 28, 'STANCE: ' + stance.toUpperCase(), '#38bdf8', 14);
  if (G) G.uiDirty = true;
  return true;
}

function mechParry() {
  if (!G || !G.mech) return false;
  const cfg = typeof TITAN_STANCE_CONFIG !== 'undefined' ? TITAN_STANCE_CONFIG : { parryWindow: 0.35, bulletTimeDuration: 1.5 };
  G.mech.parryWindowT = cfg.parryWindow;

  let deflectedAny = false;

  if (G.hostileProjectiles && G.hostileProjectiles.length > 0) {
    for (const proj of G.hostileProjectiles) {
      if (!proj.deflected && Math.hypot(proj.x - G.mech.x, proj.y - G.mech.y) <= 120) {
        proj.deflected = true;
        deflectedAny = true;
      }
    }
  }

  if (G.enemies) {
    for (const foe of G.enemies) {
      if (!foe.dead && Math.hypot(foe.x - G.mech.x, foe.y - G.mech.y) <= 90) {
        dealDamage(foe, 250, 'true', 'titan_mech', { isParry: true, noReaction: true });
        deflectedAny = true;
      }
    }
  }

  if (deflectedAny) {
    if (G && G.maestro && G.maestro.phase === 'miracle' && G.maestro.miracleAvailable) {
      if (typeof triggerMiracleClutch === 'function') triggerMiracleClutch();
    }
    if (typeof shake === 'function') shake(15.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) {
      Sfx.play('titan_break');
      Sfx.play('shockwave');
    }
    if (typeof triggerBulletTime === 'function') triggerBulletTime(cfg.bulletTimeDuration);
    if (typeof burst === 'function') burst(G.mech.x, G.mech.y, 25, '#fbbf24', 160, 0.6, 4, true);
    if (typeof addText === 'function') addText(G.mech.x, G.mech.y - 30, '★ KINETIC PARRY REFLECTION! ★', '#fbbf24', 16);
  } else {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('hit');
  }
  return deflectedAny;
}

function mechExecuteFinisher(enemy) {
  if (!G || !G.mech || !enemy || enemy.dead) return false;
  const cfg = typeof TITAN_STANCE_CONFIG !== 'undefined' ? TITAN_STANCE_CONFIG : { finisherThreshold: 0.20 };
  const threshHp = (enemy.maxHp || 1000) * cfg.finisherThreshold;
  if (enemy.hp > threshHp) return false;

  enemy.hp = 0;
  if (typeof killEnemy === 'function') killEnemy(enemy);

  if (G && G.maestro && G.maestro.phase === 'miracle' && G.maestro.miracleAvailable) {
    if (typeof triggerMiracleClutch === 'function') triggerMiracleClutch();
  }

  G.gold = (G.gold || 0) + 100;
  if (typeof shake === 'function') shake(16.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('strike');
    Sfx.play('coin');
  }
  if (typeof burst === 'function') burst(enemy.x, enemy.y, 30, '#ef4444', 180, 0.6, 4.5, true);
  if (typeof addText === 'function') addText(enemy.x, enemy.y - 30, '★ TITAN EXECUTION FINISHER (+100G)! ★', '#ef4444', 17);
  return true;
}

function updateTitanStanceSystems(dt) {
  if (!G || !G.mech) return;
  const m = G.mech;
  if (m.parryWindowT > 0) m.parryWindowT = Math.max(0, m.parryWindowT - dt);

  if (m.stance === 'matter_siphon' && G.towers) {
    for (const t of G.towers) {
      if ((t.heat || 0) > 0 && Math.hypot(t.x - m.x, t.y - m.y) <= 120) {
        t.heat = Math.max(0, t.heat - dt * 25);
        if (Math.random() < 0.15 && typeof burst === 'function') {
          burst(t.x, t.y, 1, '#38bdf8', 30, 0.2, 1.5, false);
        }
      }
    }
  }
}

function updateBastion20Systems(dt) {
  updateSpatialFolds(dt);
  updateEpigeneticEvolution(dt);
  updateParadoxCoop(dt);
  updateTitanStanceSystems(dt);
  updateCraters(dt);
  // 21.0 The Maestro Dynamic Pacing Director Systems
  updateMaestroDirector(dt);
  // 22.0 The Epoch Horizon & Macro-Scale Metamorphosis Systems
  updateEpochSystems(dt);
  // 23.0 The Phoenix Protocol & Causal Failure Systems
  updatePhoenixSystems(dt);
  // 24.0 The Living Biosphere & Dynamic Commodity Crucible Systems
  updateBiosphereSystems(dt);
  // 25.0 The Unified Emergent Crucible Systems
  updateEmergentSystems(dt);
  // 26.0 The Topological Crucible & Living Matter Alchemy Systems
  updateTopologicalSystems(dt);
  // 27.0 The Resonant Ricochet & Acoustic Topology Systems
  updateHarmonicSystems(dt);
  // 29.0 The Chrono-Flux & Phase Symbiosis Systems
  updateSymbiosisSystems(dt);
  // 30.0 The Alchemical Airburst & Phase Contagion Systems
  updateAlchemicalSystems(dt);
  // 31.0 The Resonance Field & Kinetic Domino Systems
  updateResonanceDominoSystems(dt);
  // 32.0 The Vector Intersection & Kinetic Shear Systems
  updateHorizonSystems(dt);
  // 33.0 The Kinetic Impulse & Grid Flux Systems
  updateContinuumSystems(dt);
  // 34.0 The Cross-Road Aperture & Structural Fracture Systems
  updateAxiomSystems(dt);
  // 35.0 The Parasitic Inversion & Tier-Ladder Resonance Systems
  updateEclipseSystems(dt);
  // 36.0 The Branch Dipole, Relay Quench & Crowd Compression Systems
  updateArbitrageSystems(dt);
  // 37.0 The Ballistic Interception, Rear-Arc Flank & Harmonic Frequency Systems
  updateVindicatorSystems(dt);
  // 38.0 The Hazard Conjunction, Target Whip-Snap & Logistics Cadence Systems
  updateConjunctionSystems(dt);
  // 39.0 The Thermoelectric Seebeck, Prismatic Optical Cavity & Faraday Anomaly Systems
  updateSovereignSystems(dt);
  // 40.0 The Atmospheric Catalysis, Lattice Choreographer & Pheromone Conduit Systems
  updateAetherSystems(dt);
  // 41.0 The Zero-G Fluid Alchemy, Portal Vector Sling & Parry Echo Systems
  updateWardenSystems(dt);
}

/* ============================================================
   21.0 THE MAESTRO DYNAMIC PACING DIRECTOR & TENSION ENGINE
   ============================================================ */

function calculatePlayerTension() {
  if (!G) return 0;
  const cfg = typeof MAESTRO_DIRECTOR_CONFIG !== 'undefined' ? MAESTRO_DIRECTOR_CONFIG.weights : { lives: 35, proximity: 35, heat: 15, mech: 15 };

  // 1. Lives Deficit
  const maxLives = 20;
  const liveDeficit = clamp(1.0 - (G.lives || 0) / maxLives, 0, 1.0);
  const livesScore = liveDeficit * cfg.lives;

  // 2. Proximity: closest live enemy to base
  let proxRatio = 0;
  const plen = typeof PLEN !== 'undefined' ? PLEN : 1000;
  if (G.enemies && G.enemies.length > 0) {
    for (const foe of G.enemies) {
      if (!foe.dead && foe.d) {
        const ratio = clamp(foe.d / plen, 0, 1);
        if (ratio > proxRatio) proxRatio = ratio;
      }
    }
  }
  const proxScore = (proxRatio ** 2) * cfg.proximity;

  // 3. Tower Heat
  let hotTowers = 0;
  if (G.towers && G.towers.length > 0) {
    for (const t of G.towers) {
      if ((t.heat || 0) >= 70 || t.isSupercritical || t.isAmmoDepleted) hotTowers++;
    }
    hotTowers = hotTowers / G.towers.length;
  }
  const heatScore = hotTowers * cfg.heat;

  // 4. Mech Battery Deficit
  let mechScore = 0;
  if (G.mech && G.mech.active) {
    const battDeficit = clamp(1.0 - (G.mech.battery || 0) / 100, 0, 1.0);
    mechScore = battDeficit * cfg.mech;
  }

  const totalTension = clamp(Math.round(livesScore + proxScore + heatScore + mechScore), 0, 100);
  if (G.maestro) G.maestro.tension = totalTension;
  return totalTension;
}

function calculatePlayerProficiency() {
  if (!G) return 1.0;
  const streak = G.killStreak || 0;
  const streakBonus = clamp(streak / 20, 0, 1.0);
  const clutches = G.maestro ? G.maestro.totalClutches || 0 : 0;
  const clutchBonus = Math.min(1.0, clutches * 0.2);

  const baseProf = 1.0 + streakBonus * 0.8 + clutchBonus * 0.5;
  const prof = clamp(Number(baseProf.toFixed(2)), 0.5, 3.0);
  if (G.maestro) G.maestro.skillScore = prof;
  return prof;
}

function transitionMaestroPhase(newPhase) {
  if (!G || !G.maestro) return false;
  const m = G.maestro;
  if (m.phase === newPhase) return false;
  m.phase = newPhase;

  if (newPhase === 'buildup') {
    m.phaseTimer = (typeof MAESTRO_DIRECTOR_CONFIG !== 'undefined' ? MAESTRO_DIRECTOR_CONFIG.thresholds.buildupDuration : 10.0);
    const sW = typeof W !== 'undefined' ? W : 960;
    if (typeof addText === 'function') addText(sW / 2, 70, 'DIRECTOR: TACTICAL BUILDUP', '#38bdf8', 14);
  } else if (newPhase === 'crescendo') {
    m.phaseTimer = 20.0;
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overload');
    if (typeof shake === 'function') shake(8.0);
    const sW = typeof W !== 'undefined' ? W : 960;
    if (typeof addText === 'function') addText(sW / 2, 70, '⚡ DIRECTOR CRESCENDO: PEAK SURGE! ⚡', '#f43f5e', 16);
    G.banner = {
      text: 'DIRECTOR: CRESCENDO CLIMAX',
      sub: 'The Maestro accelerates enemy assault vectors!',
      t: 0, max: 3.5, color: '#f43f5e'
    };
  } else if (newPhase === 'miracle') {
    m.phaseTimer = 6.0;
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('time_rewind');
    if (typeof shake === 'function') shake(12.0);
    const sW = typeof W !== 'undefined' ? W : 960;
    if (typeof addText === 'function') addText(sW / 2, 70, '★ MIRACLE CLUTCH WINDOW OPEN! ★', '#fbbf24', 18);
    G.banner = {
      text: '★ MIRACLE CLUTCH WINDOW ★',
      sub: 'Near-death state detected! Land a parry or attack to reverse destiny!',
      t: 0, max: 4.0, color: '#fbbf24'
    };
  } else if (newPhase === 'respite') {
    m.phaseTimer = (typeof MAESTRO_DIRECTOR_CONFIG !== 'undefined' ? MAESTRO_DIRECTOR_CONFIG.thresholds.respiteDuration : 12.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('victory');
    const sW = typeof W !== 'undefined' ? W : 960, sH = typeof H !== 'undefined' ? H : 600;
    if (typeof burst === 'function') burst(sW / 2, sH / 2, 35, '#10b981', 180, 0.7, 4.0, true);
    if (typeof addText === 'function') addText(sW / 2, 70, '★ GOLDEN RESPITE: RESTRUCTURE & REAP! ★', '#10b981', 16);
    G.banner = {
      text: '★ GOLDEN RESPITE ★',
      sub: 'Tension resolved! Towers cool 2x faster, harvest Golden Drones!',
      t: 0, max: 4.0, color: '#10b981'
    };

    if (typeof spawnEnemy === 'function') {
      for (let k = 0; k < 4; k++) {
        const drone = spawnEnemy('golden_drone', G.wave || 1);
        if (drone) {
          drone.d = Math.max(0, 40 + k * 80);
          drone.reward = 85;
        }
      }
    }

    if (G.towers) {
      for (const t of G.towers) {
        if (typeof coolTower === 'function') coolTower(t, 60);
      }
    }
  }
  if (G) G.uiDirty = true;
  return true;
}

function triggerMiracleClutch() {
  if (!G || !G.maestro) return false;
  const m = G.maestro;
  m.miracleAvailable = false;
  m.totalClutches = (m.totalClutches || 0) + 1;

  if (typeof triggerBulletTime === 'function') triggerBulletTime(2.5);
  if (typeof shake === 'function') shake(18.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('shockwave');
    Sfx.play('time_rewind');
    Sfx.play('coin');
  }

  if (G.mech) {
    G.mech.battery = 100;
    G.mech.hp = Math.min(G.mech.maxHp || 1200, (G.mech.hp || 800) + 400);
  }

  if (G.enemies) {
    for (const foe of G.enemies) {
      if (!foe.dead) {
        foe.d = Math.max(0, (foe.d || 0) - 100);
        dealDamage(foe, 200, 'true', 'miracle_clutch', { noReaction: true });
        foe.stunT = Math.max(foe.stunT || 0, 2.0);
      }
    }
  }

  G.gold = (G.gold || 0) + 150;
  if (typeof addCores === 'function') addCores(5);

  const sW = typeof W !== 'undefined' ? W : 960, sH = typeof H !== 'undefined' ? H : 600;
  if (typeof burst === 'function') burst(sW / 2, sH / 2, 40, '#fbbf24', 220, 0.8, 5.0, true);
  if (typeof addText === 'function') addText(sW / 2, sH / 2 - 35, '★ MIRACLE CLUTCH DEFLECTION (+150G / +5 CORES)! ★', '#fbbf24', 18);

  transitionMaestroPhase('respite');
  return true;
}

function offerDirectorGambit(gambitId) {
  if (!G || !G.maestro) return null;
  const cfg = typeof MAESTRO_DIRECTOR_CONFIG !== 'undefined' ? MAESTRO_DIRECTOR_CONFIG.gambits[gambitId] : null;
  if (!cfg) return null;
  G.maestro.offeredGambit = cfg;
  return cfg;
}

function acceptDirectorGambit(gambitId) {
  if (!G || !G.maestro) return false;
  const cfg = typeof MAESTRO_DIRECTOR_CONFIG !== 'undefined' ? MAESTRO_DIRECTOR_CONFIG.gambits[gambitId] : null;
  if (!cfg) return false;

  G.maestro.activeGambit = {
    id: cfg.id,
    name: cfg.name,
    timer: cfg.duration,
    maxTimer: cfg.duration,
    rewardGold: cfg.rewardGold,
    rewardCores: cfg.rewardCores,
    startLives: G.lives
  };
  G.maestro.offeredGambit = null;

  if (cfg.id === 'crucible_surge') {
    if (G.enemies) {
      for (const foe of G.enemies) foe.speedBoostT = cfg.duration;
    }
  } else if (cfg.id === 'silent_arsenal') {
    if (G.towers && G.towers.length > 0) {
      let bestTower = G.towers[0];
      for (const t of G.towers) {
        if ((t.tier || 0) > (bestTower.tier || 0)) bestTower = t;
      }
      bestTower.silentArsenalLocked = true;
      G.maestro.activeGambit.lockedTower = bestTower;
    }
  } else if (cfg.id === 'titan_duel') {
    if (typeof spawnEnemy === 'function') {
      const dop = spawnEnemy('doppelganger', G.wave || 1);
      if (dop) {
        const sW = typeof W !== 'undefined' ? W : 960, sH = typeof H !== 'undefined' ? H : 600;
        dop.x = sW / 2; dop.y = sH / 2;
        G.maestro.activeGambit.doppel = dop;
      }
    }
  }

  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overload');
  const sW = typeof W !== 'undefined' ? W : 960;
  if (typeof addText === 'function') addText(sW / 2, 95, 'GAMBIT ACCEPTED: ' + cfg.name.toUpperCase(), '#f59e0b', 15);
  if (G) G.uiDirty = true;
  return true;
}

function resolveDirectorGambit(success) {
  if (!G || !G.maestro || !G.maestro.activeGambit) return false;
  const ag = G.maestro.activeGambit;

  if (ag.lockedTower) {
    ag.lockedTower.silentArsenalLocked = false;
  }

  if (success) {
    G.gold = (G.gold || 0) + (ag.rewardGold || 400);
    if (typeof addCores === 'function') addCores(ag.rewardCores || 10);
    if (typeof Sfx !== 'undefined' && Sfx.play) {
      Sfx.play('victory');
      Sfx.play('coin');
    }
    const sW = typeof W !== 'undefined' ? W : 960;
    if (typeof addText === 'function') addText(sW / 2, 95, '★ GAMBIT TRIUMPH: +' + ag.rewardGold + 'G / +' + ag.rewardCores + ' CORES! ★', '#10b981', 16);
  } else {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    const sW = typeof W !== 'undefined' ? W : 960;
    if (typeof addText === 'function') addText(sW / 2, 95, 'GAMBIT FAILED!', '#ef4444', 15);
  }

  G.maestro.activeGambit = null;
  if (G) G.uiDirty = true;
  return success;
}

function updateMaestroDirector(dt) {
  if (!G || !G.maestro) return;
  const m = G.maestro;

  calculatePlayerTension();
  calculatePlayerProficiency();

  // Active Gambit timer
  if (m.activeGambit) {
    m.activeGambit.timer -= dt;
    if (m.activeGambit.id === 'titan_duel') {
      if (m.activeGambit.doppel && m.activeGambit.doppel.dead) {
        resolveDirectorGambit(true);
      } else if (m.activeGambit.timer <= 0) {
        resolveDirectorGambit(false);
      }
    } else if (m.activeGambit.id === 'fragile_perfection') {
      if (G.lives < m.activeGambit.startLives) {
        G.lives = 0;
        if (typeof endGame === 'function') endGame(false);
      } else if (m.activeGambit.timer <= 0) {
        resolveDirectorGambit(true);
      }
    } else {
      if (m.activeGambit.timer <= 0) {
        const success = (G.lives >= (m.activeGambit.startLives || G.lives));
        resolveDirectorGambit(success);
      }
    }
  }

  // Phase state machine updates
  if (m.phase === 'buildup') {
    m.phaseTimer -= dt;
    if (m.phaseTimer <= 0) {
      transitionMaestroPhase('crescendo');
    }
  } else if (m.phase === 'crescendo') {
    m.phaseTimer -= dt;
    if (m.tension >= (typeof MAESTRO_DIRECTOR_CONFIG !== 'undefined' ? MAESTRO_DIRECTOR_CONFIG.thresholds.panic : 85)) {
      if (m.miracleAvailable) {
        transitionMaestroPhase('miracle');
      }
    } else if (m.phaseTimer <= 0 || (G.enemies && G.enemies.every(e => e.dead))) {
      transitionMaestroPhase('respite');
    }
  } else if (m.phase === 'miracle') {
    m.phaseTimer -= dt;
    if (G.lives <= 0 && m.miracleAvailable) {
      G.lives = 4;
      triggerMiracleClutch();
    } else if (m.phaseTimer <= 0) {
      transitionMaestroPhase('crescendo');
    }
  } else if (m.phase === 'respite') {
    m.phaseTimer -= dt;
    if (m.phaseTimer <= 0) {
      transitionMaestroPhase('buildup');
    }
  }
}

/* ============================================================
   22.0 THE EPOCH HORIZON & MACRO-SCALE METAMORPHOSIS SYSTEMS
   ============================================================ */

function calculatePlayerPowerVector() {
  if (!G) return 1.0;
  const dpsEst = G.towers ? G.towers.reduce((acc, t) => acc + (t.damage || 20) * (t.rate || 1), 0) : 100;
  const gridEff = (G.fluxConduits ? G.fluxConduits.length : 0) * 15;
  const netWorth = (G.gold || 0) + (G.towers ? G.towers.reduce((acc, t) => acc + (t.totalCost || 100), 0) : 0);
  const omegaPower = (dpsEst / 400) * (1 + gridEff / 100) * (1 + netWorth / 3000);
  const clampedOmega = Number(clamp(omegaPower, 0.5, 10.0).toFixed(2));
  if (G.epoch) G.epoch.powerVector = clampedOmega;
  return clampedOmega;
}

function checkEpochProgression() {
  if (!G || !G.epoch) return;
  const ep = G.epoch.current;
  const w = G.wave || 1;
  const nw = (G.gold || 0) + (G.towers ? G.towers.reduce((acc, t) => acc + (t.totalCost || 100), 0) : 0);

  if (ep === 1) {
    if (w >= 9 || (G.towers && G.towers.length >= 6 && nw >= 1200)) {
      advanceEpoch(2);
    }
  } else if (ep === 2) {
    if (w >= 19 || (nw >= 4500 && G.towers && G.towers.filter(t => (t.tier || 0) >= 2).length >= 4)) {
      advanceEpoch(3);
    }
  }
}

function advanceEpoch(newEpoch) {
  if (!G || !G.epoch || G.epoch.current >= newEpoch) return false;
  G.epoch.current = newEpoch;
  const cfg = typeof EPOCH_CONFIG !== 'undefined' ? EPOCH_CONFIG.epochs[newEpoch] : null;
  const name = cfg ? cfg.name : ('EPOCH ' + newEpoch);
  const subtitle = cfg ? cfg.subtitle : '';
  const col = cfg ? cfg.color : '#38bdf8';

  if (typeof shake === 'function') shake(16.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('victory');
    Sfx.play('levelup');
  }

  const sW = typeof W !== 'undefined' ? W : 960, sH = typeof H !== 'undefined' ? H : 600;
  if (typeof burst === 'function') burst(sW / 2, sH / 2, 45, col, 240, 0.8, 5.0, true);
  if (typeof addText === 'function') addText(sW / 2, 75, '★ EPOCH ADVANCEMENT: ' + name.toUpperCase() + ' ★', col, 18);

  G.banner = {
    text: '★ ' + name.toUpperCase() + ' ★',
    sub: subtitle,
    t: 0, max: 4.5, color: col
  };

  if (newEpoch === 2) {
    if (G.mech) {
      G.epoch.combatSkiffs = [
        { x: G.mech.x - 30, y: G.mech.y - 30, cd: 0, r: 10 },
        { x: G.mech.x + 30, y: G.mech.y - 30, cd: 0.4, r: 10 }
      ];
    }
  } else if (newEpoch === 3) {
    G.epoch.orbitalCooldown = 0;
    G.epoch.ascendantActive = true;
  }

  if (G) G.uiDirty = true;
  return true;
}

function craftScavengerTrap(type, x, y) {
  if (!G || !G.epoch) return false;
  const cfg = typeof EPOCH_CONFIG !== 'undefined' ? EPOCH_CONFIG.epochs[1] : null;
  const cost = cfg && cfg.craftCosts[type] ? cfg.craftCosts[type] : 20;

  if ((G.epoch.salvage || 0) < cost) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.epoch.salvage -= cost;

  if (type === 'nanite_mine') {
    G.hazards = G.hazards || [];
    G.hazards.push({
      type: 'mine',
      x, y,
      hp: 1,
      damage: 180,
      radius: 45
    });
    if (typeof burst === 'function') burst(x, y, 10, '#f59e0b', 60, 0.3, 2, false);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('place');
    if (typeof addText === 'function') addText(x, y - 16, 'NANITE MINE ARMED', '#f59e0b', 12);
  } else if (type === 'scrap_barricade') {
    G.barricades = G.barricades || [];
    G.barricades.push({
      id: 'barricade_scrap_' + Date.now(),
      x, y,
      hp: 250,
      maxHp: 250
    });
    if (typeof burst === 'function') burst(x, y, 12, '#94a3b8', 70, 0.3, 2.5, false);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('place');
    if (typeof addText === 'function') addText(x, y - 16, 'SCRAP BARRICADE', '#94a3b8', 12);
  }
  if (G) G.uiDirty = true;
  return true;
}

function triggerTectonicChasm(x1, y1, x2, y2) {
  if (!G || !G.epoch) return false;
  const cfg = typeof EPOCH_CONFIG !== 'undefined' ? EPOCH_CONFIG.epochs[2] : null;
  const cost = cfg ? cfg.chasmCost : 150;
  if ((G.gold || 0) < cost) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.gold -= cost;

  G.epoch.chasms = G.epoch.chasms || [];
  const chasm = {
    id: 'chasm_' + Date.now(),
    x1, y1, x2, y2,
    life: cfg ? cfg.chasmDuration : 14.0,
    maxLife: cfg ? cfg.chasmDuration : 14.0
  };
  G.epoch.chasms.push(chasm);

  if (typeof shake === 'function') shake(12.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('rockslide');
    Sfx.play('boom');
  }
  const midX = (x1 + x2) / 2, midY = (y1 + y2) / 2;
  if (typeof burst === 'function') burst(midX, midY, 25, '#f97316', 140, 0.5, 3.5, true);
  if (typeof addText === 'function') addText(midX, midY - 20, 'TECTONIC CHASM FRACTURE!', '#f97316', 15);
  if (G) G.uiDirty = true;
  return chasm;
}

function fireOrbitalIonLance(targetX, targetY) {
  if (!G || !G.epoch) return false;
  const cfg = typeof EPOCH_CONFIG !== 'undefined' ? EPOCH_CONFIG.epochs[3] : null;
  if (G.epoch.orbitalCooldown > 0) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.epoch.orbitalCooldown = cfg ? cfg.orbitalLanceCooldown : 25.0;

  G.epoch.orbitalBeams = G.epoch.orbitalBeams || [];
  const beam = {
    x: targetX,
    y: targetY,
    width: cfg ? cfg.orbitalLanceWidth : 60,
    life: 1.5,
    maxLife: 1.5
  };
  G.epoch.orbitalBeams.push(beam);

  if (typeof shake === 'function') shake(18.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('ion_beam');
    Sfx.play('orbital_impact');
  }

  const dmg = cfg ? cfg.orbitalLanceDamage : 1200;
  if (G.enemies) {
    for (const foe of G.enemies) {
      if (!foe.dead && Math.abs(foe.x - targetX) <= (beam.width / 2 + (foe.r || 15))) {
        dealDamage(foe, dmg, 'true', 'orbital_lance', { noReaction: true });
        foe.stunT = Math.max(foe.stunT || 0, 2.5);
      }
    }
  }

  if (typeof addRing === 'function') addRing(targetX, targetY, 15, 120, 0.7, '#c084fc', 5);
  if (typeof burst === 'function') burst(targetX, targetY, 35, '#a855f7', 180, 0.6, 4.0, true);
  if (typeof addText === 'function') addText(targetX, 40, '★ PLANETARY ION LANCE PURGE! ★', '#c084fc', 18);
  if (G) G.uiDirty = true;
  return true;
}

function activateChronosSingularity() {
  if (!G || !G.epoch) return false;
  const cfg = typeof EPOCH_CONFIG !== 'undefined' ? EPOCH_CONFIG.epochs[3] : null;
  const dur = cfg ? cfg.chronosSingularityDuration : 8.0;

  G.epoch.chronosSingularityActive = true;
  G.epoch.chronosTimer = dur;

  if (G.enemies) {
    for (const foe of G.enemies) {
      if (!foe.dead) {
        foe.stunT = Math.max(foe.stunT || 0, dur);
        foe.slowT = Math.max(foe.slowT || 0, dur);
        foe.slowAmt = 0.95;
      }
    }
  }

  if (typeof shake === 'function') shake(14.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('time_rewind');
    Sfx.play('matrix_unlock');
  }
  const sW = typeof W !== 'undefined' ? W : 960, sH = typeof H !== 'undefined' ? H : 600;
  if (typeof addRing === 'function') addRing(sW / 2, sH / 2, 20, 250, 0.9, '#38bdf8', 6);
  if (typeof addText === 'function') addText(sW / 2, 85, '★ CHRONOS SINGULARITY: 8s GLOBAL STASIS! ★', '#38bdf8', 18);
  if (G) G.uiDirty = true;
  return true;
}

function updateNemesisOvermind(dt) {
  if (!G || !G.epoch) return;
  G.epoch.overmindEvalTimer = (G.epoch.overmindEvalTimer || 0) + dt;
  if (G.epoch.overmindEvalTimer < 4.0) return;
  G.epoch.overmindEvalTimer = 0;

  calculatePlayerPowerVector();
  const power = G.epoch.powerVector || 1.0;
  const cfg = typeof EPOCH_CONFIG !== 'undefined' ? EPOCH_CONFIG.nemesisOvermind : null;

  if (G.epoch.current === 2 && power >= (cfg ? cfg.powerThresholds.epoch2Ramp : 1.5)) {
    if (typeof spawnEnemy === 'function' && G.enemies && G.enemies.filter(e => e.isSlimeWeaver && !e.dead).length < 2) {
      spawnEnemy('slime_weaver', G.wave || 9);
      if (typeof addText === 'function') addText(typeof W !== 'undefined' ? W / 2 : 480, 110, '⚠️ OVERMIND: CORROSIVE SLIME WEAVER DETECTED!', '#22c55e', 14);
    }
  } else if (G.epoch.current === 3 && power >= (cfg ? cfg.powerThresholds.epoch3Ramp : 2.5)) {
    if (typeof spawnEnemy === 'function' && G.enemies && G.enemies.filter(e => e.isEtherVoid && !e.dead).length < 3) {
      spawnEnemy('rift_breacher', G.wave || 19);
      if (typeof addText === 'function') addText(typeof W !== 'undefined' ? W / 2 : 480, 110, '⚠️ OVERMIND: DIMENSIONAL RIFT BREACHER INVASION!', '#a855f7', 14);
    }
  }
}

function updateEpochSystems(dt) {
  if (!G || !G.epoch) return;
  const ep = G.epoch;

  checkEpochProgression();
  updateNemesisOvermind(dt);

  // Orbital Lance Cooldown
  if (ep.orbitalCooldown > 0) {
    ep.orbitalCooldown = Math.max(0, ep.orbitalCooldown - dt);
  }

  // Chronos Singularity
  if (ep.chronosSingularityActive) {
    ep.chronosTimer -= dt;
    if (ep.chronosTimer <= 0) {
      ep.chronosSingularityActive = false;
    }
  }

  // Update Chasms
  if (ep.chasms && ep.chasms.length > 0) {
    for (let i = ep.chasms.length - 1; i >= 0; i--) {
      const ch = ep.chasms[i];
      ch.life -= dt;
      if (G.enemies) {
        for (const foe of G.enemies) {
          if (!foe.dead && typeof distToSegment === 'function') {
            const d = distToSegment(foe.x, foe.y, ch.x1, ch.y1, ch.x2, ch.y2);
            if (d <= 25) {
              dealDamage(foe, 60 * dt, 'true', 'chasm', { noReaction: true });
              foe.slowT = Math.max(foe.slowT || 0, 1.0);
              foe.slowAmt = 0.5;
            }
          }
        }
      }
      if (ch.life <= 0) {
        ep.chasms.splice(i, 1);
      }
    }
  }

  // Update Orbital Beams
  if (ep.orbitalBeams && ep.orbitalBeams.length > 0) {
    for (let i = ep.orbitalBeams.length - 1; i >= 0; i--) {
      const b = ep.orbitalBeams[i];
      b.life -= dt;
      if (b.life <= 0) ep.orbitalBeams.splice(i, 1);
    }
  }

  // Update Combat Skiffs
  if (ep.combatSkiffs && ep.combatSkiffs.length > 0 && G.mech) {
    for (let i = 0; i < ep.combatSkiffs.length; i++) {
      const sk = ep.combatSkiffs[i];
      const ang = (G.time || 0) * 2.5 + (i * Math.PI);
      sk.x = G.mech.x + Math.cos(ang) * 45;
      sk.y = G.mech.y + Math.sin(ang) * 45;
      sk.cd -= dt;
      if (sk.cd <= 0 && G.enemies && G.enemies.length > 0) {
        let bestTar = null, bestDist = 140 * 140;
        for (const foe of G.enemies) {
          if (foe.dead) continue;
          const d2 = (foe.x - sk.x) ** 2 + (foe.y - sk.y) ** 2;
          if (d2 <= bestDist) { bestDist = d2; bestTar = foe; }
        }
        if (bestTar) {
          sk.cd = 0.8;
          dealDamage(bestTar, 40, 'energy', 'skiff', { noReaction: true });
          if (typeof addFx === 'function') addFx('laser', sk.x, sk.y, bestTar.x, bestTar.y, 0.1, '#38bdf8', 1.5);
          if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('gatling');
        }
      }
    }
  }
}

/* ============================================================
   23.0 THE PHOENIX PROTOCOL & CAUSAL FAILURE METAMORPHOSIS
   ============================================================ */

function triggerPhoenixDoomsday() {
  if (!G || !G.phoenix || G.phoenix.standoffTriggered) return false;
  const cfg = typeof PHOENIX_CONFIG !== 'undefined' ? PHOENIX_CONFIG.standoff : { duration: 10.0, requiredKills: 15, singularityBossDamagePct: 0.40 };

  G.phoenix.ghostStandoff = true;
  G.phoenix.standoffTimer = cfg.duration;
  G.phoenix.standoffKills = 0;
  G.phoenix.standoffTriggered = true;

  if (typeof shake === 'function') shake(20.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('nuke');
    Sfx.play('shockwave');
    Sfx.play('time_rewind');
  }

  // Singularity Overload Wave: wipes non-bosses, chunks bosses
  if (G.enemies && G.enemies.length > 0) {
    const sBossDmg = cfg.singularityBossDamagePct || 0.40;
    for (const foe of G.enemies) {
      if (foe.dead) continue;
      if (foe.type === 'boss' || foe.isElite || foe.isNemesis) {
        dealDamage(foe, foe.maxHp * sBossDmg, 'true', 'doomsday_wave', { noReaction: true });
        foe.stunT = Math.max(foe.stunT || 0, 2.5);
      } else {
        killEnemy(foe);
      }
    }
  }

  // Titan Mech Berserk Phantom Overdrive
  if (G.mech) {
    G.mech.battery = 100;
    G.mech.hp = G.mech.maxHp || 1200;
    G.mech.speed = (G.mech.speed || 120) * (cfg.mechSpeedMultiplier || 1.6);
    G.mech.berserkT = cfg.duration;
  }

  const sW = typeof W !== 'undefined' ? W : 960, sH = typeof H !== 'undefined' ? H : 600;
  if (typeof burst === 'function') burst(sW / 2, sH / 2, 50, '#f59e0b', 260, 0.9, 5.0, true);
  if (typeof addRing === 'function') addRing(sW / 2, sH / 2, 20, 300, 1.0, '#ef4444', 6);
  if (typeof addText === 'function') addText(sW / 2, 85, '★ PHOENIX PROTOCOL: GHOST STANDOFF! ★', '#f59e0b', 20);

  G.banner = {
    text: '★ PHOENIX PROTOCOL: GHOST STANDOFF ★',
    sub: '10 SECONDS! KILL 15 CREEPS OR 1 ELITE/BOSS TO DEFY DEFEAT!',
    t: 0, max: 4.5, color: '#f59e0b'
  };

  if (G) G.uiDirty = true;
  return true;
}

function resolvePhoenixRebirth(success) {
  if (!G || !G.phoenix || !G.phoenix.ghostStandoff) return false;
  G.phoenix.ghostStandoff = false;
  G.phoenix.standoffTriggered = true;

  if (success) {
    G.phoenix.scarredBastion = true;
    G.lives = 1;

    if (typeof shake === 'function') shake(16.0);
    if (typeof Sfx !== 'undefined' && Sfx.play) {
      Sfx.play('victory');
      Sfx.play('levelup');
    }

    const sW = typeof W !== 'undefined' ? W : 960, sH = typeof H !== 'undefined' ? H : 600;
    if (typeof burst === 'function') burst(sW / 2, sH / 2, 40, '#10b981', 220, 0.8, 4.5, true);
    if (typeof addText === 'function') addText(sW / 2, 85, '★ SCARRED REBIRTH: DEFEAT DEFIED (+25% CRIT)! ★', '#10b981', 18);

    G.banner = {
      text: '★ SCARRED REBIRTH ★',
      sub: 'Base restored with 1 Life! +25% Critical Damage permanent!',
      t: 0, max: 4.0, color: '#10b981'
    };
    if (G) G.uiDirty = true;
    return true;
  } else {
    generateBlackboxForensics();
    if (typeof endGame === 'function') endGame(false);
    return false;
  }
}

function generateBlackboxForensics() {
  if (!G || !G.phoenix) return null;
  const cfg = typeof PHOENIX_CONFIG !== 'undefined' ? PHOENIX_CONFIG.blackbox : { baseEDMMultiplier: 10, overheatEDMBonus: 25, overkillEDMRatio: 0.05 };

  let hotTowers = 0;
  if (G.towers) {
    for (const t of G.towers) {
      if ((t.heat || 0) >= 70 || t.isSupercritical || t.isAmmoDepleted) hotTowers++;
    }
  }

  let rootCause = 'Perimeter Breach: Rapid enemy influx overwhelmed front-line defensive choke points.';
  if (hotTowers >= 2) {
    rootCause = 'Thermal Starvation: High heat accumulation caused defensive grid paralysis at critical moments.';
  } else if (G.damageTrack && G.damageTrack.phys > 0) {
    const totalDmg = (G.damageTrack.phys || 0) + (G.damageTrack.energy || 0) + (G.damageTrack.plasma || 0) + (G.damageTrack.cryo || 0);
    if (totalDmg > 0 && (G.damageTrack.phys / totalDmg) >= 0.65) {
      rootCause = 'Tactical Monoculture: Excessive physical damage reliance triggered reactive hardened chitin.';
    }
  }

  const vulnerability = 'Forensic telemetry reveals killer hostile species is -80% vulnerable to Cryo + Railgun shock combinations.';

  const edmEarned = Math.round((G.wave || 1) * cfg.baseEDMMultiplier + hotTowers * cfg.overheatEDMBonus + Math.floor((G.score || 0) * cfg.overkillEDMRatio));
  if (typeof SAVE !== 'undefined') {
    SAVE.edm = (SAVE.edm || 0) + edmEarned;
    if (typeof Store !== 'undefined') Store.set('nb_edm', SAVE.edm);
  }

  // Causal Monolith: save best tower
  if (G.towers && G.towers.length > 0) {
    let bestT = G.towers[0];
    for (const t of G.towers) {
      if ((t.totalCost || t.cost || 0) > (bestT.totalCost || bestT.cost || 0)) bestT = t;
    }
    const tName = (typeof TD !== 'undefined' && TD[bestT.type]) ? TD[bestT.type].name : bestT.type;
    const monolith = {
      c: bestT.c, r: bestT.r, x: bestT.x, y: bestT.y,
      type: bestT.type, tier: bestT.tier || 1, name: tName
    };
    if (typeof SAVE !== 'undefined') {
      SAVE.causalMonolith = monolith;
      if (typeof Store !== 'undefined') Store.set('nb_causalMonolith', monolith);
    }
  }

  // Causal Battlefield Scar
  const bPt = (typeof BASE_PT !== 'undefined') ? BASE_PT : { x: 800, y: 300 };
  if (typeof SAVE !== 'undefined') {
    SAVE.causalScars = SAVE.causalScars || [];
    SAVE.causalScars.push({ x: bPt.x, y: bPt.y, r: 40 });
    if (typeof Store !== 'undefined') Store.set('nb_causalScars', SAVE.causalScars);
  }

  // Record Grudge Nemesis
  const lastFoe = (G.enemies && G.enemies.find(e => !e.dead)) || { type: 'brute' };
  const fName = (typeof ED !== 'undefined' && ED[lastFoe.type]) ? ED[lastFoe.type].name : lastFoe.type;
  const grudge = {
    type: lastFoe.type,
    title: fName + ' the Conqueror',
    wave: G.wave || 1,
    bountyGold: (typeof PHOENIX_CONFIG !== 'undefined' ? PHOENIX_CONFIG.grudge.defaultBountyGold : 500),
    bountyCores: (typeof PHOENIX_CONFIG !== 'undefined' ? PHOENIX_CONFIG.grudge.defaultBountyCores : 15)
  };
  if (typeof SAVE !== 'undefined') {
    SAVE.grudgeNemesis = grudge;
    if (typeof Store !== 'undefined') Store.set('nb_grudgeNemesis', grudge);
  }

  const forensics = {
    rootCause,
    vulnerability,
    edmEarned,
    totalEdm: (typeof SAVE !== 'undefined' ? SAVE.edm : edmEarned)
  };

  G.phoenix.blackboxData = forensics;
  G.phoenix.blackboxActive = true;
  return forensics;
}

function restoreCausalMonolith() {
  if (!G || !G.causalMonolith || G.causalMonolith.restored) return false;
  const m = G.causalMonolith;
  const baseCost = (typeof TD !== 'undefined' && TD[m.type]) ? TD[m.type].cost : 100;
  const discount = (typeof PHOENIX_CONFIG !== 'undefined') ? PHOENIX_CONFIG.causalHeritage.monolithDiscount : 0.50;
  const cost = Math.round(baseCost * discount);

  if ((G.gold || 0) < cost) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }

  G.gold -= cost;
  m.restored = true;

  if (typeof placeTower === 'function') {
    const t = placeTower(m.c, m.r, m.type);
    if (t) {
      t.tier = m.tier || 1;
      t.awakenedGhostMemory = true;
      t.range *= (1.0 + ((typeof PHOENIX_CONFIG !== 'undefined') ? PHOENIX_CONFIG.causalHeritage.monolithRangeBonus : 0.20));
      t.isAmmoDepleted = false;
      if (typeof burst === 'function') burst(t.x, t.y, 20, '#38bdf8', 120, 0.5, 3.5, true);
      if (typeof addText === 'function') addText(t.x, t.y - 25, '★ AWAKENED GHOST MEMORY! ★', '#38bdf8', 15);
      if (typeof Sfx !== 'undefined' && Sfx.play) {
        Sfx.play('place');
        Sfx.play('levelup');
      }
    }
  }

  if (typeof SAVE !== 'undefined') {
    SAVE.causalMonolith = null;
    if (typeof Store !== 'undefined') Store.set('nb_causalMonolith', null);
  }

  if (G) G.uiDirty = true;
  return true;
}

function updatePhoenixSystems(dt) {
  if (!G || !G.phoenix) return;
  const p = G.phoenix;

  // Standoff countdown
  if (p.ghostStandoff) {
    p.standoffTimer -= dt;
    if (G.mech) {
      G.mech.battery = 100;
      if (G.mech.berserkT > 0) G.mech.berserkT = Math.max(0, G.mech.berserkT - dt);
    }
    if (p.standoffTimer <= 0) {
      resolvePhoenixRebirth(false);
    }
  }

  // Causal Scars: burning magma environmental damage
  if (G.causalScars && G.causalScars.length > 0 && G.enemies) {
    for (const s of G.causalScars) {
      for (const foe of G.enemies) {
        if (!foe.dead && Math.hypot(foe.x - s.x, foe.y - s.y) <= (s.r || 35)) {
          dealDamage(foe, 45 * dt, 'plasma', null, { noReaction: true });
        }
      }
    }
  }
}

/* ============================================================
   24.0 THE LIVING BIOSPHERE & DYNAMIC COMMODITY CRUCIBLE
   ============================================================ */

function updateBiosphereSystems(dt) {
  if (!G || !G.biosphere) return;
  const bio = G.biosphere;
  const cfg = typeof BIOSPHERE_CONFIG !== 'undefined' ? BIOSPHERE_CONFIG : null;
  const thCfg = cfg ? cfg.thermodynamics : { superheatThreshold: 100, glacialThreshold: -100, harmonyMin: -35, harmonyMax: 35, scrubberRate: 15.0 };

  // 1. Scrubber Terraforming & Natural Dissipation
  if (bio.scrubbers && bio.scrubbers.length > 0) {
    for (const sc of bio.scrubbers) {
      if (bio.footprint > 0) {
        bio.footprint = Math.max(0, bio.footprint - thCfg.scrubberRate * dt);
      } else if (bio.footprint < 0) {
        bio.footprint = Math.min(0, bio.footprint + thCfg.scrubberRate * dt);
      }
      sc.bioFuelTimer = (sc.bioFuelTimer || 0) + dt;
      if (sc.bioFuelTimer >= 5.0) {
        sc.bioFuelTimer = 0;
        G.gold = (G.gold || 0) + 15;
        if (typeof addText === 'function') addText(sc.x, sc.y - 20, '+15G Bio-Fuel', '#10b981', 12);
      }
    }
  } else {
    // Gentle natural atmospheric decay
    if (bio.footprint > 0) bio.footprint = Math.max(0, bio.footprint - 0.8 * dt);
    else if (bio.footprint < 0) bio.footprint = Math.min(0, bio.footprint + 0.8 * dt);
  }

  // 2. Thermodynamic State Machine
  if (bio.footprint >= thCfg.superheatThreshold) {
    bio.state = 'superheat';
    bio.inHarmony = false;
    // Overheated biome penalty: towers accumulate heat faster
    if (G.towers) {
      for (const t of G.towers) {
        if (typeof t.heat === 'number' && t.heat > 0) {
          t.heat = Math.min(100, t.heat + 2.5 * dt);
        }
      }
    }
  } else if (bio.footprint <= thCfg.glacialThreshold) {
    bio.state = 'glacial';
    bio.inHarmony = false;
    // Glacial permafrost bonus/hazard: creeps slide faster
    if (G.enemies) {
      for (const foe of G.enemies) {
        if (!foe.dead) {
          foe.speedMult = Math.max(foe.speedMult || 1.0, 1.4);
        }
      }
    }
  } else if (bio.footprint >= thCfg.harmonyMin && bio.footprint <= thCfg.harmonyMax) {
    bio.state = 'harmony';
    bio.inHarmony = true;
    bio.harmonyScore = 1.0 - Math.abs(bio.footprint) / Math.max(1, thCfg.harmonyMax);
    // Symbiotic Super-Bloom: spawn friendly broodlings
    bio.broodlingTimer = (bio.broodlingTimer || 0) + dt;
    const bInt = (cfg && cfg.harmony) ? cfg.harmony.broodlingInterval : 14.0;
    if (bio.broodlingTimer >= bInt && bio.symbioticBroodlings.length < 4) {
      bio.broodlingTimer = 0;
      spawnSymbioticBroodling();
    }
  } else {
    bio.state = 'equilibrium';
    bio.inHarmony = false;
    bio.harmonyScore = 0.5;
  }

  // 3. Update Geomorphic Nodes
  if (bio.geomorphicNodes) {
    for (const node of bio.geomorphicNodes) {
      if (node.type === 'oil_vent') {
        if (node.state === 'ignited') {
          node.stateTimer -= dt;
          if (G.enemies) {
            for (const foe of G.enemies) {
              if (!foe.dead && Math.hypot(foe.x - node.x, foe.y - node.y) <= (node.r || 35)) {
                dealDamage(foe, 120 * dt, 'plasma', null, { noReaction: true });
              }
            }
          }
          if (node.stateTimer <= 0) node.state = 'idle';
        } else if (node.state === 'frozen') {
          node.stateTimer -= dt;
          if (G.enemies) {
            for (const foe of G.enemies) {
              if (!foe.dead && Math.hypot(foe.x - node.x, foe.y - node.y) <= (node.r || 35)) {
                foe.slowT = Math.max(foe.slowT || 0, 1.5);
                foe.slowAmt = 0.6;
              }
            }
          }
          if (node.stateTimer <= 0) node.state = 'idle';
        }
      } else if (node.type === 'spore_grove') {
        if (G.enemies) {
          for (const foe of G.enemies) {
            if (!foe.dead && Math.hypot(foe.x - node.x, foe.y - node.y) <= (node.r || 40)) {
              dealDamage(foe, 30 * dt, 'true', null, { noReaction: true });
            }
          }
        }
      }
    }
  }

  // 4. Update Symbiotic Broodlings (Friendly Allies)
  if (bio.symbioticBroodlings && bio.symbioticBroodlings.length > 0) {
    for (let i = bio.symbioticBroodlings.length - 1; i >= 0; i--) {
      const br = bio.symbioticBroodlings[i];
      br.life -= dt;
      // Seek closest hostile
      let target = null, minDist = 220;
      if (G.enemies) {
        for (const foe of G.enemies) {
          if (!foe.dead) {
            const d = Math.hypot(foe.x - br.x, foe.y - br.y);
            if (d < minDist) { minDist = d; target = foe; }
          }
        }
      }
      if (target) {
        const angle = Math.atan2(target.y - br.y, target.x - br.x);
        br.x += Math.cos(angle) * br.speed * dt;
        br.y += Math.sin(angle) * br.speed * dt;
        if (minDist <= 25) {
          dealDamage(target, br.dps * dt, 'true', 'broodling', { noReaction: true });
        }
      }
      if (br.life <= 0 || br.hp <= 0) {
        bio.symbioticBroodlings.splice(i, 1);
      }
    }
  }

  // 5. Update Sensor Flares
  if (bio.sensorFlares && bio.sensorFlares.length > 0) {
    for (let i = bio.sensorFlares.length - 1; i >= 0; i--) {
      const fl = bio.sensorFlares[i];
      fl.t -= dt;
      if (fl.t <= 0) bio.sensorFlares.splice(i, 1);
    }
  }

  // 6. Planetary Immune Retribution Tracking
  const playerKdr = (G.enemiesKilled || 0) / Math.max(1, G.leakedThisWave || 1);
  const monopolyPenalty = (G.bourse && G.bourse.embargoActive) ? 20 : 0;
  bio.immuneIndex = clamp((playerKdr * 0.8) + (Math.abs(bio.footprint) * 0.35) + monopolyPenalty, 0, 100);

  if (bio.immuneIndex >= 85 && !bio.sporeFogActive) {
    bio.sporeFogActive = true;
    bio.sporeFogTimer = 20.0;
    if (typeof addText === 'function') {
      const sW = typeof W !== 'undefined' ? W : 960;
      addText(sW / 2, 95, '⚠️ BIOSPHERE IMMUNE RESPONSE: SPORE ECLIPSE FOG!', '#10b981', 16);
    }
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('spore_burst');
  }

  if (bio.sporeFogActive) {
    bio.sporeFogTimer -= dt;
    if (bio.sporeFogTimer <= 0) bio.sporeFogActive = false;
  }

  if (bio.immuneIndex >= 100 && bio.rootWalkersSpawned < 1) {
    bio.rootWalkersSpawned++;
    spawnBioTitanRootWalker();
  }

  // 7. Dynamic Commodity Bourse Price Fluctuations
  if (G.bourse) {
    const b = G.bourse;
    if (b.embargoActive) {
      b.embargoTimer -= dt;
      if (b.embargoTimer <= 0) b.embargoActive = false;
    }
    // Periodic subtle price drift towards balance or consumption
    for (const k in b.prices) {
      const cons = (b.consumptionThisWave && b.consumptionThisWave[k]) || 0;
      const targetPrice = 50 + (cons * 1.5);
      b.prices[k] = clamp(lerp(b.prices[k], targetPrice, 0.05 * dt), 15, 250);
    }
  }
}

function spawnSymbioticBroodling() {
  if (!G || !G.biosphere) return;
  const cfg = typeof BIOSPHERE_CONFIG !== 'undefined' ? BIOSPHERE_CONFIG.harmony : { broodlingHp: 350, broodlingDps: 60 };
  const bPt = typeof BASE_PT !== 'undefined' ? BASE_PT : { x: 800, y: 300 };
  const broodling = {
    x: bPt.x - 30 + rand(-15, 15),
    y: bPt.y + rand(-15, 15),
    hp: cfg.broodlingHp || 350,
    maxHp: cfg.broodlingHp || 350,
    dps: cfg.broodlingDps || 60,
    speed: 90,
    life: 25.0
  };
  G.biosphere.symbioticBroodlings.push(broodling);
  if (typeof burst === 'function') burst(broodling.x, broodling.y, 15, '#10b981', 80, 0.4, 2.5, true);
  if (typeof addText === 'function') addText(broodling.x, broodling.y - 15, '★ SYMBIOTIC BROODLING! ★', '#10b981', 13);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('gene_splice');
}

function spawnBioTitanRootWalker() {
  if (!G || !G.enemies) return;
  const rootWalker = {
    type: 'root_walker',
    name: 'Gaia Colossal Root-Walker',
    hp: 7500,
    maxHp: 7500,
    speed: 0.45,
    r: 28,
    bounty: 400,
    armor: 45,
    color: '#059669',
    isBoss: true,
    isRootWalker: true,
    d: 0,
    x: (typeof PATH !== 'undefined' && PATH[0]) ? PATH[0].x : 0,
    y: (typeof PATH !== 'undefined' && PATH[0]) ? PATH[0].y : 300,
    dead: false,
    slowT: 0,
    stunT: 0
  };
  G.enemies.push(rootWalker);
  if (typeof shake === 'function') shake(16.0);
  if (typeof Sfx !== 'undefined' && Sfx.play) {
    Sfx.play('boss');
    Sfx.play('rockslide');
  }
  const sW = typeof W !== 'undefined' ? W : 960;
  if (typeof addText === 'function') addText(sW / 2, 85, '★ CATACLYSMIC IMMUNE AWAKENING: BIO-TITAN ROOT-WALKER! ★', '#059669', 18);
}

function executeCommodityTrade(commodityId, action, amount) {
  if (!G || !G.bourse) return false;
  const b = G.bourse;
  if (b.embargoActive && (action === 'buy' || action === 'futures')) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    if (typeof addText === 'function') addText(typeof W !== 'undefined' ? W / 2 : 480, 95, 'SYNDICATE EMBARGO ACTIVE! TRADING BLOCKED!', '#f43f5e', 14);
    return false;
  }
  const price = b.prices[commodityId] || 50;
  amount = amount || 10;

  if (action === 'buy') {
    const totalCost = Math.round(price * amount);
    if ((G.gold || 0) < totalCost) {
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
      return false;
    }
    G.gold -= totalCost;
    b.holdings[commodityId] = (b.holdings[commodityId] || 0) + amount;
    b.prices[commodityId] = clamp(b.prices[commodityId] * 1.15, 15, 250);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('coin');
    G.uiDirty = true;
    return true;
  } else if (action === 'sell') {
    const currentHolding = b.holdings[commodityId] || 0;
    if (currentHolding < amount) amount = currentHolding;
    if (amount <= 0) return false;
    const totalRevenue = Math.round(price * amount);
    G.gold = (G.gold || 0) + totalRevenue;
    b.holdings[commodityId] -= amount;
    b.prices[commodityId] = clamp(b.prices[commodityId] * 0.88, 15, 250);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('coin');
    G.uiDirty = true;
    return true;
  } else if (action === 'futures') {
    const marginCost = Math.round(price * amount * 0.5); // 50% margin
    if ((G.gold || 0) < marginCost) {
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
      return false;
    }
    G.gold -= marginCost;
    b.futures.push({
      commodityId,
      buyPrice: price,
      units: amount,
      margin: marginCost,
      waveTarget: (G.wave || 1) + 1
    });
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('upgrade');
    G.uiDirty = true;
    return true;
  }
  return false;
}

function triggerGeomorphicReaction(nodeId, element) {
  if (!G || !G.biosphere || !G.biosphere.geomorphicNodes) return false;
  const node = G.biosphere.geomorphicNodes.find(n => n.id === nodeId);
  if (!node) return false;

  if (node.type === 'oil_vent') {
    if (element === 'plasma' || element === 'laser') {
      if (node.state !== 'ignited') {
        node.state = 'ignited';
        node.stateTimer = 12.0;
        if (typeof burst === 'function') burst(node.x, node.y, 25, '#f97316', 140, 0.6, 4.0, true);
        if (typeof addText === 'function') addText(node.x, node.y - 25, '🔥 HELLFIRE WALL IGNITED! 🔥', '#f97316', 15);
        if (typeof Sfx !== 'undefined' && Sfx.play) { Sfx.play('boom'); Sfx.play('plasma'); }
        return true;
      }
    } else if (element === 'cryo') {
      if (node.state !== 'frozen') {
        node.state = 'frozen';
        node.stateTimer = 10.0;
        if (typeof burst === 'function') burst(node.x, node.y, 20, '#38bdf8', 120, 0.5, 3.5, true);
        if (typeof addText === 'function') addText(node.x, node.y - 25, '❄️ FROST SLICK FROZEN! ❄️', '#38bdf8', 15);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('freeze');
        return true;
      }
    }
  } else if (node.type === 'magnetic_lodestone') {
    if (element === 'rail' || element === 'phys') {
      node.charges = (node.charges || 0) + 1;
      if (node.charges >= 10) {
        node.charges = 0;
        // EMP Overload discharge
        if (G.enemies) {
          for (const foe of G.enemies) {
            if (!foe.dead && Math.hypot(foe.x - node.x, foe.y - node.y) <= 160) {
              dealDamage(foe, 150, 'energy', null, { noReaction: true });
              foe.stunT = Math.max(foe.stunT || 0, 3.0);
            }
          }
        }
        if (typeof burst === 'function') burst(node.x, node.y, 30, '#818cf8', 160, 0.6, 4.0, true);
        if (typeof addText === 'function') addText(node.x, node.y - 25, '⚡ MAGNETIC EMP DISCHARGE! ⚡', '#818cf8', 15);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('emp');
        return true;
      }
    }
  }
  return false;
}

function fireSensorFlare(x, y) {
  if (!G || !G.biosphere) return false;
  const cfg = typeof BIOSPHERE_CONFIG !== 'undefined' ? BIOSPHERE_CONFIG.retribution : { flareRadius: 160, flareDuration: 12.0 };
  const flare = {
    x: x,
    y: y,
    r: cfg.flareRadius || 160,
    t: cfg.flareDuration || 12.0
  };
  G.biosphere.sensorFlares.push(flare);
  if (typeof burst === 'function') burst(x, y, 20, '#fef08a', 140, 0.5, 3.5, true);
  if (typeof addText === 'function') addText(x, y - 20, '★ SENSOR FLARE ILLUMINATED ★', '#fef08a', 14);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('target');
  return true;
}

function deployBioScrubber(c, r) {
  if (!G || !G.biosphere) return false;
  const cost = 120;
  if ((G.gold || 0) < cost) {
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('error');
    return false;
  }
  G.gold -= cost;
  const tileSz = typeof TILE !== 'undefined' ? TILE : 60;
  G.biosphere.scrubbers.push({
    c, r,
    x: c * tileSz + tileSz / 2,
    y: r * tileSz + tileSz / 2,
    bioFuelTimer: 0
  });
  if (typeof burst === 'function') burst(c * tileSz + tileSz / 2, r * tileSz + tileSz / 2, 15, '#10b981', 90, 0.4, 2.5, true);
  if (typeof addText === 'function') addText(c * tileSz + tileSz / 2, r * tileSz + tileSz / 2 - 20, '★ BIO-SCRUBBER ONLINE! ★', '#10b981', 14);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('place');
  G.uiDirty = true;
  return true;
}

function settleBiosphereWave() {
  if (!G || !G.bourse) return;
  const b = G.bourse;
  const bio = G.biosphere;

  // 1. Settle Futures Contracts
  if (b.futures && b.futures.length > 0) {
    let totalProfit = 0;
    for (let i = b.futures.length - 1; i >= 0; i--) {
      const f = b.futures[i];
      if ((G.wave || 1) >= f.waveTarget) {
        const curPrice = b.prices[f.commodityId] || 50;
        const diff = (curPrice - f.buyPrice) * f.units;
        const payout = Math.max(0, f.margin + diff);
        G.gold = (G.gold || 0) + Math.round(payout);
        totalProfit += diff;
        b.futures.splice(i, 1);
      }
    }
    if (totalProfit !== 0) {
      if (typeof SAVE !== 'undefined') {
        SAVE.futuresProfit = (SAVE.futuresProfit || 0) + totalProfit;
        if (typeof Store !== 'undefined') Store.set('nb_futuresProfit', SAVE.futuresProfit);
      }
      const sW = typeof W !== 'undefined' ? W : 960;
      if (typeof addText === 'function') {
        addText(sW / 2, 140, 'FUTURES SETTLED: ' + (totalProfit >= 0 ? '+' : '') + Math.round(totalProfit) + 'G', totalProfit >= 0 ? '#34d399' : '#f87171', 16);
      }
    }
  }

  // 2. Symbiotic Super-Bloom Harmony Bonus (+100% Gold & Cores)
  if (bio && bio.inHarmony) {
    const sW = typeof W !== 'undefined' ? W : 960;
    const bonusGold = Math.round(40 + (G.wave || 1) * 8);
    G.gold = (G.gold || 0) + bonusGold;
    if (typeof addCores === 'function') addCores(2);
    if (typeof addText === 'function') {
      addText(sW / 2, 165, '★ SYMBIOTIC HARMONY SUPER-BLOOM: +' + bonusGold + 'G & +2 CORES! ★', '#10b981', 16);
    }
    if (typeof burst === 'function') burst(sW / 2, 165, 30, '#10b981', 160, 0.6, 4.0, true);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('victory');
  }

  // 3. Reset per-wave consumption
  if (b.consumptionThisWave) {
    b.consumptionThisWave = { titanium: 0, promethium: 0, cryo_polymer: 0, nanofluid: 0 };
  }
}

function recordBiosphereEndGame(won) {
  if (typeof SAVE === 'undefined') return;
  if (won) {
    SAVE.ecoMastery = (SAVE.ecoMastery || 0) + 1;
    SAVE.marketReputation = Math.min(200, (SAVE.marketReputation || 100) + 10);
  } else {
    SAVE.marketReputation = Math.max(20, (SAVE.marketReputation || 100) - 5);
  }
  if (typeof Store !== 'undefined') {
    Store.set('nb_ecoMastery', SAVE.ecoMastery);
    Store.set('nb_marketReputation', SAVE.marketReputation);
  }
}

/* ============================================================
   25.0 THE UNIFIED EMERGENT CRUCIBLE (3-AXIOM PHYSICS & MIRROR ARCHITECT)
   Clean universal rules producing emergent chain reactions without UI bloat.
   ============================================================ */

function getEmergentCfg() {
  return (typeof EMERGENT_CRUCIBLE_CONFIG !== 'undefined') ? EMERGENT_CRUCIBLE_CONFIG : {
    maxChainDepth: 6,
    novelty: { minChainLength: 2, freshMultiplier: 1.5, staleThreshold: 5, staleMultiplier: 0.25, baseDiscoveryGold: 22, rareCoreMinLength: 4 },
    mediumCoupling: {
      slingshotSpeedMult: 1.65, slingshotSplashBonus: 1.35, slingshotDmgMult: 1.30,
      conduitIonizeMult: 1.25, conduitArcRadius: 85, cryoInfuseMult: 1.25,
      cryoRefractAngle: 0.42, cryoRefractRange: 145, cryoRefractDmgShare: 0.55,
      steamCoolingAmount: 18, steamScaldDps: 45, exhaustHeatThreshold: 75, exhaustRadius: 78
    },
    surfaceCircuit: { maxTiles: 16, conductiveSoilTypes: ['frost_slick', 'acid_sinkhole'], conductiveHazardTypes: ['radiation', 'frostfire'], damageShare: 0.65 },
    kineticBowling: { impulsePerDeltaT: 32, collisionRadius: 28, damagePerMassSpeed: 18, frostSlideBonus: 1.5 },
    unitMass: { swarm: 0.4, scout: 0.8, stealth: 0.7, healer: 1.1, breacher: 1.2, brute: 3.0, carrier: 3.5, boss: 8.0, galvanic_siphon: 2.2, mirror_husk: 1.8, anchor_behemoth: 5.0 },
    mirrorArchitect: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockChains: 3, empBacklashDur: 2.5, hijackTriggerCount: 2 }
  };
}

function getUnitMass(e) {
  if (!e) return 1.0;
  if (typeof e.mass === 'number') return e.mass;
  const map = getEmergentCfg().unitMass || {};
  return map[e.type] || 1.0;
}

/**
 * Builds a bounded immutable chain trace while suppressing immediate self-loops.
 */
function appendChainStep(chain, step) {
  const maxD = getEmergentCfg().maxChainDepth || 6;
  const arr = Array.isArray(chain) ? [...chain] : [];
  if (arr.length >= maxD) return arr;
  if (arr.length > 0 && arr[arr.length - 1] === step) return arr;
  arr.push(step);
  return arr;
}

function segsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
  const ccw = (p1x, p1y, p2x, p2y, p3x, p3y) => (p3y - p1y) * (p2x - p1x) > (p2y - p1y) * (p3x - p1x);
  return (ccw(ax, ay, cx, cy, dx, dy) !== ccw(bx, by, cx, cy, dx, dy)) &&
    (ccw(ax, ay, bx, by, cx, cy) !== ccw(ax, ay, bx, by, dx, dy));
}

function classifyEmergentMotif(chain) {
  if (!Array.isArray(chain)) return null;
  if (chain.includes('surface_circuit') || chain.includes('conduit_ionize')) return 'circuit';
  if (chain.includes('cryo_refract')) return 'refract';
  if (chain.includes('thermobaric_piston') || chain.includes('kinetic_bowling') || chain.includes('thermal_shock') || chain.includes('cryo_steam_piston')) return 'kinetic';
  return null;
}

/**
 * Scores chain uniqueness: rewards novel physics chains and decays stale repetitions.
 */
function evaluateEmergentNovelty(chainTrace, x, y) {
  if (!G || !G.emergent || !Array.isArray(chainTrace)) return null;
  const cfg = getEmergentCfg().novelty;
  // Compact duplicate adjacent labels
  const clean = [];
  for (const s of chainTrace) {
    if (clean[clean.length - 1] !== s) clean.push(s);
  }
  if (clean.length < (cfg.minChainLength || 2)) return null;

  const em = G.emergent;
  const sig = clean.join('->');
  const prevTotalForSig = em.discoveredChains[sig] || 0;
  const isNew = prevTotalForSig === 0;

  em.discoveredChains[sig] = prevTotalForSig + 1;
  if (isNew) em.uniqueCount = (em.uniqueCount || 0) + 1;
  em.totalChains = (em.totalChains || 0) + 1;

  // Sliding window anti-stagnation check across last 12 chains
  em.recentSignatures.push(sig);
  if (em.recentSignatures.length > 12) em.recentSignatures.shift();
  let recentCount = 0;
  for (const r of em.recentSignatures) {
    if (r === sig) recentCount++;
  }

  let freshness = 1.0;
  let status = 'CHAIN';
  if (isNew) {
    freshness = cfg.freshMultiplier || 1.5;
    status = 'DISCOVERY';
  } else if (recentCount >= (cfg.staleThreshold || 5)) {
    freshness = cfg.staleMultiplier || 0.25;
    status = 'STALE';
  }

  const lenMult = 1 + 0.35 * (clean.length - 1);
  const rareBonus = clean.length >= (cfg.rareCoreMinLength || 4) ? 1.5 : 1.0;
  const wcMult = (G.symbiosis && G.symbiosis.waveCollisionActive && typeof getSymbiosisCfg === 'function')
    ? (getSymbiosisCfg().waveCollision.bountyMult || 2.0) : 1.0;
  let bountyGold = Math.max(2, Math.round((cfg.baseDiscoveryGold || 22) * (clean.length - 1) * freshness * rareBonus * wcMult));

  G.gold = (G.gold || 0) + bountyGold;
  em.totalBonusGold = (em.totalBonusGold || 0) + bountyGold;

  if (isNew && clean.length >= (cfg.rareCoreMinLength || 4) && typeof addCores === 'function') {
    addCores(1);
  }

  // Track motif frequencies for Mirror Architect AI
  const motif = classifyEmergentMotif(clean);
  if (motif && em.signatureFreq) {
    em.signatureFreq[motif] = (em.signatureFreq[motif] || 0) + 1;
  }

  // 26.0 & 27.0 Cross-Axiom Masterwork & Grand Apex Discovery Tracking
  let isCrossAxiomMw = false;
  let isGrandApexMw = false;
  if (G.topology) {
    const tags25 = ['cryo_infuse', 'steam_vent', 'gravity_slingshot', 'cryo_refract', 'surface_circuit', 'thermobaric_piston', 'kinetic_bowling', 'conduit_ionize', 'cryo_plasma_boom', 'thermal_shock', 'cryo_steam_piston'];
    const tags26 = ['crossfire_pin', 'overkill_relay', 'grid_spillover', 'corpse_detonation', 'ice_tomb', 'voltaic_corpse', 'barricade_nova'];
    const tags27 = ['prism_bounce', 'tri_pen_resonance', 'debris_barrage', 'crater_echo', 'chord_volley'];
    const tags29 = ['flux_slipstream', 'polarity_tether', 'relay_imprint', 'relay_mech_imprint', 'hazard_echo', 'cascade_omega', 'wave_collision'];
    const tags30 = ['cryo_airburst', 'mortar_mirror', 'heat_siphon', 'phase_beacon', 'status_contagion', 'phase_rift'];
    const tags31 = ['tri_lattice', 'wall_resonance', 'shield_supernova', 'overkill_ragdoll', 'hvt_bounty', 'solar_burnout'];
    const tags32 = ['phase_knot', 'corner_skid', 'targeting_pincer', 'sweet_spot_rim', 'leyline_ripple', 'precision_blessing'];
    const tags33 = ['shell_cascade', 'bumper_domino', 'grid_overvolt', 'salvage_inherit', 'salvage_nova', 'telemetry_mark'];
    const tags34 = ['pinch_aperture', 'aero_shear', 'hollow_shred', 'treasury_capacitor', 'combat_stimulus', 'skill_amp'];
    const tags35 = ['septic_heal', 'shield_circuit', 'tier_ladder', 'bastion_vengeance', 'multi_front'];
    const tags36 = ['branch_dipole', 'ambush_crit', 'relay_quench', 'crowd_compression', 'veteran_surge'];
    const tags37 = ['sky_shear', 'rear_flank', 'freq_lock', 'rubble_echo', 'surgical_kill'];
    const tags38 = ['hazard_fusion', 'sympathetic_mine', 'track_lock', 'whip_snap', 'logistics_cadence'];
    const tags39 = ['seebeck_bridge', 'flash_vent', 'prism_cavity', 'anomaly_harvest', 'faraday_capture'];
    const tags40 = ['weather_catalysis', 'soil_alchemy', 'lattice_pluck', 'phase_swap', 'pheromone_flare', 'barricade_conduit', 'orbital_precision'];
    const tags41 = ['cloud_catalysis', 'ionized_steam', 'zero_g_ballistics', 'portal_sling', 'conduit_sync', 'parry_echo', 'temporal_replay'];
    const has25 = clean.some(s => tags25.includes(s));
    const has26 = clean.some(s => tags26.includes(s));
    const has27 = clean.some(s => tags27.includes(s));
    const has29 = clean.some(s => tags29.includes(s));
    const has30 = clean.some(s => tags30.includes(s));
    const has31 = clean.some(s => tags31.includes(s));
    const has32 = clean.some(s => tags32.includes(s));
    const has33 = clean.some(s => tags33.includes(s));
    const has34 = clean.some(s => tags34.includes(s));
    const has35 = clean.some(s => tags35.includes(s));
    const has36 = clean.some(s => tags36.includes(s));
    const has37 = clean.some(s => tags37.includes(s));
    const has38 = clean.some(s => tags38.includes(s));
    const has39 = clean.some(s => tags39.includes(s));
    const has40 = clean.some(s => tags40.includes(s));
    const has41 = clean.some(s => tags41.includes(s));
    if (clean.includes('crossfire_pin')) G.topology.motifFreq.crossfire = (G.topology.motifFreq.crossfire || 0) + 1;
    if (clean.includes('overkill_relay')) G.topology.motifFreq.overkill = (G.topology.motifFreq.overkill || 0) + 1;
    if (clean.includes('corpse_detonation') || clean.includes('ice_tomb') || clean.includes('voltaic_corpse') || clean.includes('barricade_nova')) {
      G.topology.motifFreq.corpse = (G.topology.motifFreq.corpse || 0) + 1;
    }
    if (G.harmonic && G.harmonic.motifFreq) {
      if (clean.includes('prism_bounce') || clean.includes('tri_pen_resonance')) G.harmonic.motifFreq.prism = (G.harmonic.motifFreq.prism || 0) + 1;
      if (clean.includes('chord_volley')) G.harmonic.motifFreq.chord = (G.harmonic.motifFreq.chord || 0) + 1;
      if (clean.includes('debris_barrage') || clean.includes('crater_echo')) G.harmonic.motifFreq.debris = (G.harmonic.motifFreq.debris || 0) + 1;
    }
    const eraCount = (has25 ? 1 : 0) + (has26 ? 1 : 0) + (has27 ? 1 : 0) + (has29 ? 1 : 0) + (has30 ? 1 : 0) + (has31 ? 1 : 0) + (has32 ? 1 : 0) + (has33 ? 1 : 0) + (has34 ? 1 : 0) + (has35 ? 1 : 0) + (has36 ? 1 : 0) + (has37 ? 1 : 0) + (has38 ? 1 : 0) + (has39 ? 1 : 0) + (has40 ? 1 : 0) + (has41 ? 1 : 0);
    if (typeof maybeSpawnPhaseRift === 'function') {
      const activeEras = [];
      if (has25) activeEras.push('25');
      if (has26) activeEras.push('26');
      if (has27) activeEras.push('27');
      if (has29) activeEras.push('29');
      if (has30) activeEras.push('30');
      if (has31) activeEras.push('31');
      if (has32) activeEras.push('32');
      if (has33) activeEras.push('33');
      if (has34) activeEras.push('34');
      if (has35) activeEras.push('35');
      if (has36) activeEras.push('36');
      if (has37) activeEras.push('37');
      if (has38) activeEras.push('38');
      if (has39) activeEras.push('39');
      if (has40) activeEras.push('40');
      if (has41) activeEras.push('41');
      maybeSpawnPhaseRift(activeEras, x, y);
    }
    if (has25 && has26) {
      // Citadel climate bonus on Cross-Axiom discoveries
    }
    if (eraCount >= 2) {
      const mwSig = clean.join('->');
      const isNewMw = !G.topology.discoveredMasterworks[mwSig];
      if (isNewMw) {
        const mwBonus = (G.sector === 'citadel') ? 42 : 35;
        G.topology.discoveredMasterworks[mwSig] = 1;
        G.topology.crossAxiomCount = (G.topology.crossAxiomCount || 0) + 1;
        G.gold = (G.gold || 0) + mwBonus;
        em.totalBonusGold = (em.totalBonusGold || 0) + mwBonus;
        if (typeof addCores === 'function') addCores(1);
        bountyGold += mwBonus;
        isCrossAxiomMw = true;
      } else {
        G.topology.discoveredMasterworks[mwSig]++;
      }
      if (eraCount >= 3 && G.harmonic) {
        const isNewApex = !G.harmonic.discoveredApex[mwSig];
        if (isNewApex) {
          G.harmonic.discoveredApex[mwSig] = 1;
          G.harmonic.apexMasterworkCount = (G.harmonic.apexMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + 50;
          em.totalBonusGold = (em.totalBonusGold || 0) + 50;
          bountyGold += 50;
          isGrandApexMw = true;
        } else {
          G.harmonic.discoveredApex[mwSig]++;
        }
      }
      if (eraCount >= 4 && G.symbiosis) {
        if (!G.symbiosis.discoveredSymbiosis[mwSig]) {
          G.symbiosis.discoveredSymbiosis[mwSig] = 1;
          G.symbiosis.singularityMasterworkCount = (G.symbiosis.singularityMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + 75;
          em.totalBonusGold = (em.totalBonusGold || 0) + 75;
          bountyGold += 75;
          if (typeof addCores === 'function') addCores(1);
        } else {
          G.symbiosis.discoveredSymbiosis[mwSig]++;
        }
      }
      if (eraCount >= 5 && G.alchemical) {
        if (!G.alchemical.discoveredPenta[mwSig]) {
          G.alchemical.discoveredPenta[mwSig] = 1;
          G.alchemical.pentaMasterworkCount = (G.alchemical.pentaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + 100;
          em.totalBonusGold = (em.totalBonusGold || 0) + 100;
          bountyGold += 100;
          if (typeof addCores === 'function') addCores(1);
        } else {
          G.alchemical.discoveredPenta[mwSig]++;
        }
      }
      if (eraCount >= 6 && G.resonanceDomino) {
        if (!G.resonanceDomino.discoveredHexa[mwSig]) {
          G.resonanceDomino.discoveredHexa[mwSig] = 1;
          G.resonanceDomino.hexaMasterworkCount = (G.resonanceDomino.hexaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + 150;
          em.totalBonusGold = (em.totalBonusGold || 0) + 150;
          bountyGold += 150;
          if (typeof addCores === 'function') addCores(2);
        } else {
          G.resonanceDomino.discoveredHexa[mwSig]++;
        }
      }
      if (eraCount >= 7 && G.horizon) {
        if (!G.horizon.discoveredHepta[mwSig]) {
          G.horizon.discoveredHepta[mwSig] = 1;
          G.horizon.heptaMasterworkCount = (G.horizon.heptaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + 200;
          em.totalBonusGold = (em.totalBonusGold || 0) + 200;
          bountyGold += 200;
          if (typeof addCores === 'function') addCores(3);
        } else {
          G.horizon.discoveredHepta[mwSig]++;
        }
      }
      if (eraCount >= 8 && G.continuum) {
        if (!G.continuum.discoveredOcta[mwSig]) {
          G.continuum.discoveredOcta[mwSig] = 1;
          G.continuum.octaMasterworkCount = (G.continuum.octaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + 250;
          em.totalBonusGold = (em.totalBonusGold || 0) + 250;
          bountyGold += 250;
          if (typeof addCores === 'function') addCores(4);
          if (G.barricades) {
            for (const bar of G.barricades) {
              if (bar && bar.hp > 0) bar.capCharge = bar.maxCap || 120;
            }
          }
          if (typeof addText === 'function') addText(x || 480, (y || 300) - 34, '★ OCTA-ERA CONTINUUM MASTERWORK! +250G +4 CORES ★', '#22d3ee', 16);
        } else {
          G.continuum.discoveredOcta[mwSig]++;
        }
      }
      if (eraCount >= 9 && G.axiom) {
        if (!G.axiom.discoveredNona[mwSig]) {
          G.axiom.discoveredNona[mwSig] = 1;
          G.axiom.nonaMasterworkCount = (G.axiom.nonaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + 300;
          em.totalBonusGold = (em.totalBonusGold || 0) + 300;
          bountyGold += 300;
          if (typeof addCores === 'function') addCores(5);
          if ((G.lives || 0) < 20) G.lives = Math.min(20, (G.lives || 0) + 1);
          if (typeof addText === 'function') addText(x || 480, (y || 300) - 42, '★ NONA-ERA SINGULARITY MASTERWORK! +300G +5 CORES +1 LIFE ★', '#a855f7', 16);
        } else {
          G.axiom.discoveredNona[mwSig]++;
        }
      }
      if (eraCount >= 10 && G.eclipse) {
        if (!G.eclipse.discoveredDeca[mwSig]) {
          G.eclipse.discoveredDeca[mwSig] = 1;
          G.eclipse.decaMasterworkCount = (G.eclipse.decaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + 400;
          em.totalBonusGold = (em.totalBonusGold || 0) + 400;
          bountyGold += 400;
          if (typeof addCores === 'function') addCores(6);
          if ((G.lives || 0) < 20) G.lives = Math.min(20, (G.lives || 0) + 2);
          if (typeof addText === 'function') addText(x || 480, (y || 300) - 52, '★ DECA-ERA GRAND CONVERGENCE! +400G +6 CORES +2 LIVES ★', '#fde047', 17);
        } else {
          G.eclipse.discoveredDeca[mwSig]++;
        }
      }
      if (eraCount >= 11 && G.arbitrage) {
        if (!G.arbitrage.discoveredUndeca[mwSig]) {
          G.arbitrage.discoveredUndeca[mwSig] = 1;
          G.arbitrage.undecaMasterworkCount = (G.arbitrage.undecaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + 500;
          em.totalBonusGold = (em.totalBonusGold || 0) + 500;
          bountyGold += 500;
          if (typeof addCores === 'function') addCores(8);
          if (G.towers) {
            for (const tw of G.towers) {
              if (tw) { tw.heat = 0; if (tw.type === 'relay') tw.shutdownT = 0; }
            }
          }
          if (typeof addText === 'function') addText(x || 480, (y || 300) - 60, '★ UNDECA-ERA ARBITRAGE SINGULARITY! +500G +8 CORES ★', '#38bdf8', 17);
        } else {
          G.arbitrage.discoveredUndeca[mwSig]++;
        }
      }
      if (eraCount >= 12 && G.vindicator) {
        if (!G.vindicator.discoveredDuodeca[mwSig]) {
          const mCfg = getVindicatorCfg().masterwork;
          const mGold = mCfg.rewardGold || 600;
          const mCores = mCfg.rewardCores || 10;
          G.vindicator.discoveredDuodeca[mwSig] = 1;
          G.vindicator.duodecaMasterworkCount = (G.vindicator.duodecaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + mGold;
          em.totalBonusGold = (em.totalBonusGold || 0) + mGold;
          bountyGold += mGold;
          if (typeof addCores === 'function') addCores(mCores);
          G.gridFreq = 50.0;
          if (G.barricades) {
            for (const bar of G.barricades) {
              if (bar && bar.hp > 0) {
                bar.capCharge = bar.maxCap || 120;
                bar.shield = bar.maxShield || 150;
              }
            }
          }
          if (typeof addText === 'function') addText(x || 480, (y || 300) - 70, '★ DUODECA-ERA OMEGA CONVERGENCE! +' + mGold + 'G +' + mCores + ' CORES ★', '#22d3ee', 18);
        } else {
          G.vindicator.discoveredDuodeca[mwSig]++;
        }
      }
      if (eraCount >= 13 && G.conjunction) {
        if (!G.conjunction.discoveredTrideca[mwSig]) {
          const tCfg = getConjunctionCfg().masterwork;
          const tGold = tCfg.rewardGold || 750;
          const tCores = tCfg.rewardCores || 12;
          const tAmmo = tCfg.refillAmmo || 60;
          G.conjunction.discoveredTrideca[mwSig] = 1;
          G.conjunction.tridecaMasterworkCount = (G.conjunction.tridecaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + tGold;
          em.totalBonusGold = (em.totalBonusGold || 0) + tGold;
          bountyGold += tGold;
          if (typeof addCores === 'function') addCores(tCores);
          if (G.logistics) {
            G.logistics.kinetic = Math.min(G.logistics.maxKinetic || 1000, (G.logistics.kinetic || 0) + tAmmo);
            G.logistics.plasma = Math.min(G.logistics.maxPlasma || 150, (G.logistics.plasma || 0) + tAmmo);
            G.logistics.cryo = Math.min(G.logistics.maxCryo || 80, (G.logistics.cryo || 0) + tAmmo);
          }
          if (typeof G.lives === 'number' && G.lives > 0) {
            G.lives = Math.min(tCfg.maxLivesCap || 20, G.lives + (tCfg.healLives || 2));
          }
          G.hazards = G.hazards || [];
          const sec = (typeof MAP_SECTORS !== 'undefined' && G.sector && MAP_SECTORS[G.sector]) ? MAP_SECTORS[G.sector] : (typeof MAP_SECTORS !== 'undefined' ? MAP_SECTORS.foundry : null);
          if (sec && sec.leylines) {
            for (const key of Object.keys(sec.leylines)) {
              const ly = sec.leylines[key];
              if (!ly) continue;
              const lx = ly.c * TILE + TILE / 2, lyPos = ly.r * TILE + TILE / 2;
              G.hazards.push({ type: 'caltrops', x: lx, y: lyPos, r: 44, life: 12, max: 12, dps: 28, src: null });
              G.hazards.push({ type: 'mine', x: lx + 12, y: lyPos, r: 22, life: 25, max: 25, src: null });
            }
          }
          if (typeof addText === 'function') addText(x || 480, (y || 300) - 80, '★ TRIDECA-ERA OMEGA SINGULARITY! +' + tGold + 'G +' + tCores + ' CORES ★', '#f97316', 19);
        } else {
          G.conjunction.discoveredTrideca[mwSig]++;
        }
      }
      if (eraCount >= 14 && G.sovereign) {
        if (!G.sovereign.discoveredTetradeca[mwSig]) {
          const sCfg = getSovereignCfg().masterwork;
          const sGold = sCfg.rewardGold || 900;
          const sCores = sCfg.rewardCores || 15;
          G.sovereign.discoveredTetradeca[mwSig] = 1;
          G.sovereign.tetradecaMasterworkCount = (G.sovereign.tetradecaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + sGold;
          em.totalBonusGold = (em.totalBonusGold || 0) + sGold;
          bountyGold += sGold;
          if (typeof addCores === 'function') addCores(sCores);
          G.aegisOverchargeT = Math.max(G.aegisOverchargeT || 0, sCfg.aegisDur || 3.5);
          if (G.mech) G.mech.battery = sCfg.mechBatteryFull || 100;
          if (G.towers) {
            for (const tw of G.towers) {
              if (tw && typeof tw.heat === 'number') tw.heat = Math.max(0, tw.heat - 40);
            }
          }
          if (typeof addText === 'function') addText(x || 480, (y || 300) - 92, '★ TETRADECA-ERA SOVEREIGN APEX! +' + sGold + 'G +' + sCores + ' CORES ★', '#fbbf24', 20);
        } else {
          G.sovereign.discoveredTetradeca[mwSig]++;
        }
      }
      if (eraCount >= 15 && G.aether) {
        if (!G.aether.discoveredPentadeca[mwSig]) {
          const aCfg = getAetherCfg().masterwork;
          const aGold = aCfg.rewardGold || 1200;
          const aCores = aCfg.rewardCores || 18;
          G.aether.discoveredPentadeca[mwSig] = 1;
          G.aether.pentadecaMasterworkCount = (G.aether.pentadecaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + aGold;
          em.totalBonusGold = (em.totalBonusGold || 0) + aGold;
          bountyGold += aGold;
          if (typeof addCores === 'function') addCores(aCores);
          G.aether.choirT = Math.max(G.aether.choirT || 0, aCfg.choirDur || 4.0);
          if (G.logistics) {
            G.logistics.kinetic = G.logistics.maxKinetic || 1000;
            G.logistics.plasma = G.logistics.maxPlasma || 150;
            G.logistics.cryo = G.logistics.maxCryo || 80;
          }
          if (G.barricades) {
            for (const bar of G.barricades) {
              if (bar) bar.hp = bar.maxHp || 300;
            }
          }
          // Pinpoint Free Orbital Kinetic Rod on densest enemy or (x, y)
          let rx = typeof x === 'number' ? x : 480, ry = typeof y === 'number' ? y : 300;
          if (G.enemies && G.enemies.length > 0) {
            let bestE = null, bestScore = -1;
            for (const cand of G.enemies) {
              if (!cand || cand.dead) continue;
              const cnt = G.enemies.filter(o => o && !o.dead && Math.hypot(o.x - cand.x, o.y - cand.y) <= (aCfg.pinpointRodRadius || 140)).length;
              if (cnt > bestScore) { bestScore = cnt; bestE = cand; }
            }
            if (bestE) { rx = bestE.x; ry = bestE.y; }
          }
          const rodR = aCfg.pinpointRodRadius || 140;
          const rodDmg = aCfg.pinpointRodDmg || 720;
          if (typeof addRing === 'function') addRing(rx, ry, 12, rodR, 0.75, '#f59e0b', 6);
          if (typeof burst === 'function') burst(rx, ry, 42, '#f97316', 220, 0.85, 4.5, true);
          if (G.enemies) {
            for (const foe of G.enemies) {
              if (foe && !foe.dead && Math.hypot(foe.x - rx, foe.y - ry) <= rodR + (foe.r || 12)) {
                dealDamage(foe, rodDmg, 'plasma', null, { isOrbital: true, isReaction: true, isNoveltyEvaluated: true, chain: appendChainStep(clean, 'orbital_precision') });
                foe.stunT = Math.max(foe.stunT || 0, 2.0);
              }
            }
          }
          if (G.dreadnought) {
            G.dreadnought.craters = G.dreadnought.craters || [];
            G.dreadnought.craters.push({ x: rx, y: ry, r: rodR * 0.75, life: 12.0, maxLife: 12.0, dps: 55 });
          }
          if (typeof addText === 'function') addText(rx, ry - 98, '★ PENTADECA-ERA ZENITH CHOIR! +' + aGold + 'G +' + aCores + ' CORES ★', '#67e8f9', 20);
        } else {
          G.aether.discoveredPentadeca[mwSig]++;
        }
      }
      if (eraCount >= 16 && G.warden) {
        if (!G.warden.discoveredHexadeca[mwSig]) {
          const wCfg = getWardenCfg().masterwork;
          const wGold = wCfg.rewardGold || 1600;
          const wCores = wCfg.rewardCores || 24;
          G.warden.discoveredHexadeca[mwSig] = 1;
          G.warden.hexadecaMasterworkCount = (G.warden.hexadecaMasterworkCount || 0) + 1;
          G.gold = (G.gold || 0) + wGold;
          em.totalBonusGold = (em.totalBonusGold || 0) + wGold;
          bountyGold += wGold;
          if (typeof addCores === 'function') addCores(wCores);
          G.aegisOverchargeT = Math.max(G.aegisOverchargeT || 0, wCfg.overdriveDur || 5.0);
          G.warden.echoOverdriveT = Math.max(G.warden.echoOverdriveT || 0, wCfg.overdriveDur || 5.0);
          if (G.mech) G.mech.battery = wCfg.mechBatteryFull || 100;
          if (typeof G.gridFreq === 'number') G.gridFreq = Math.min(51.0, G.gridFreq + (wCfg.gridBoostHz || 0.8));

          let cx = typeof x === 'number' ? x : 480, cy = typeof y === 'number' ? y : 300;
          if (G.enemies && G.enemies.length > 0) {
            let best = null, bestCnt = -1;
            for (const cand of G.enemies) {
              if (!cand || cand.dead) continue;
              const cnt = G.enemies.filter(o => o && !o.dead && Math.hypot(o.x - cand.x, o.y - cand.y) <= 120).length;
              if (cnt > bestCnt) { bestCnt = cnt; best = cand; }
            }
            if (best) { cx = best.x; cy = best.y; }
          }
          if (typeof deployZeroGravityField === 'function') deployZeroGravityField(cx, cy);
          if (typeof spawnBioGasCloud === 'function') { spawnBioGasCloud(cx - 35, cy); spawnBioGasCloud(cx + 35, cy); }
          if (typeof spawnSteamCloud === 'function') { spawnSteamCloud(cx, cy - 30); spawnSteamCloud(cx, cy + 30); }
          G.reclaimedMinions = G.reclaimedMinions || [];
          G.reclaimedMinions.push({ type: 'drone_hive', x: cx - 40, y: cy + 20, hp: 200, life: 18.0, droneCd: 0.4 });
          G.reclaimedMinions.push({ type: 'shield_emitter', x: cx + 40, y: cy + 20, hp: 200, life: 18.0, pulseCd: 0.6 });
          if (typeof addText === 'function') addText(cx, cy - 108, '★ HEXADECA-ERA CONTINUUM APEX! +' + wGold + 'G +' + wCores + ' CORES ★', '#a3e635', 20);
        } else {
          G.warden.discoveredHexadeca[mwSig]++;
        }
      }
    }
  }

  // Persistent Codex-free discovery tally
  if (typeof SAVE !== 'undefined') {
    SAVE.emergentDiscoveries = SAVE.emergentDiscoveries || {};
    SAVE.emergentDiscoveries[sig] = (SAVE.emergentDiscoveries[sig] || 0) + 1;
    if ((isNew || isCrossAxiomMw || isGrandApexMw) && typeof Store !== 'undefined') Store.set('nb_emergentDiscoveries', SAVE.emergentDiscoveries);
  }

  const px = typeof x === 'number' ? x : (typeof W !== 'undefined' ? W / 2 : 480);
  const py = typeof y === 'number' ? y : (typeof H !== 'undefined' ? H / 2 : 300);
  const labelSteps = clean.map(s => s.toUpperCase().replace(/_/g, ' ')).join(' -> ');

  em.activeBanner = {
    text: (isGrandApexMw ? '★ GRAND APEX MASTERWORK! ' : (isCrossAxiomMw ? '★ CROSS-AXIOM MASTERWORK! ' : (isNew ? '★ NEW EMERGENT DISCOVERY! ' : status === 'STALE' ? 'REPEAT PATTERN (DIMINISHED): ' : '⚡ EMERGENT CHAIN: '))) + clean.length + '-STEP',
    sub: labelSteps + ' (+' + bountyGold + 'G)',
    color: (isGrandApexMw || isCrossAxiomMw || isNew) ? '#fde047' : (status === 'STALE' ? '#94a3b8' : '#38bdf8'),
    t: 0,
    max: 3.0
  };

  if (typeof addText === 'function') {
    const tag = isNew ? '★ ' + clean.length + '-CHAIN DISCOVERY +' + bountyGold + 'G!' : (status === 'STALE' ? clean.length + '-CHAIN (STALE +' + bountyGold + 'G)' : '⚡ ' + clean.length + '-CHAIN +' + bountyGold + 'G');
    addText(px, py - 24, tag, em.activeBanner.color, isNew ? 15 : 13);
  }
  if (isNew && typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('matrix_unlock');
  const cascadeTier = (typeof advanceCascadeFrenzy === 'function') ? advanceCascadeFrenzy(clean, px, py) : 0;
  return { sig, isNew, freshness, bountyGold, multiplier: lenMult * freshness, cascadeTier };
}

/**
 * Evaluates Mirror Architect counter-hijack threats based on dominant player motifs.
 */
function analyzeMirrorArchitectThreats(waveNum) {
  if (!G || !G.emergent) return [];
  const cfg = getEmergentCfg().mirrorArchitect;
  const w = waveNum || G.wave || 1;
  const unlocked = (w >= (cfg.unlockWave || 5)) || (w >= (cfg.earlyUnlockWave || 3) && (G.emergent.totalChains || 0) >= (cfg.earlyUnlockChains || 3));
  if (!unlocked) {
    G.emergent.hijackThreats = [];
    return [];
  }

  const freq = G.emergent.signatureFreq || {};
  const thresh = cfg.hijackTriggerCount || 2;
  const out = [];
  if ((freq.circuit || 0) >= thresh) out.push('galvanic_siphon');
  if ((freq.refract || 0) >= thresh) out.push('mirror_husk');
  if ((freq.kinetic || 0) >= thresh) out.push('anchor_behemoth');
  G.emergent.hijackThreats = out;
  return out;
}

/**
 * AXIOM 1: In-Flight Medium Coupling.
 * Transforms beams/projectiles dynamically when intersecting relays, cryo zones, or gravity wells.
 */
function applyMediumCoupling(actor, x1, y1, x2, y2, elemType) {
  if (!G || !actor) return actor;
  const cfg = getEmergentCfg().mediumCoupling;
  const segDistFn = typeof distToSeg === 'function' ? distToSeg : ((px, py, ax, ay) => Math.hypot(px - ax, py - ay));
  actor.chain = Array.isArray(actor.chain) ? actor.chain : [elemType || 'shot'];

  // 1. Cross Relay / Resonance / Flux Conduits -> Ionized Conduit Shot
  if (!actor._coupledConduit && (elemType === 'phys' || elemType === 'rail' || elemType === 'gatling')) {
    let crossed = false;
    if (G.resonanceLines && G.resonanceLines.length > 0) {
      for (const l of G.resonanceLines) {
        if (segsIntersect(x1, y1, x2, y2, l.x1, l.y1, l.x2, l.y2)) { crossed = true; break; }
      }
    }
    if (!crossed && G.fluxConduits && G.fluxConduits.length > 0) {
      for (const fc of G.fluxConduits) {
        if (!fc.disabledT && fc.t1 && fc.t2 && segsIntersect(x1, y1, x2, y2, fc.t1.x, fc.t1.y, fc.t2.x, fc.t2.y)) {
          crossed = true; break;
        }
      }
    }
    if (crossed) {
      actor._coupledConduit = true;
      actor.ionized = true;
      actor.dmg = (actor.dmg || 0) * (cfg.conduitIonizeMult || 1.25);
      actor.chain = appendChainStep(actor.chain, 'conduit_ionize');
      if (G.emergent && G.emergent.circuitArcs) {
        const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        G.emergent.circuitArcs.push({ x1, y1, x2: mx, y2: my, life: 0.35, color: '#38bdf8' });
      }
      if (typeof burst === 'function') burst((x1 + x2) / 2, (y1 + y2) / 2, 6, '#38bdf8', 80, 0.25, 2, true);
    }
  }

  // 2. Cross Cryo Aura or Frost Slick -> Cryo-Plasma Infusion (or Cryo cooling hot towers)
  if (!actor._coupledCryo && (elemType === 'plasma' || elemType === 'mortar')) {
    let touchedCryo = false;
    if (G.towers) {
      for (const t of G.towers) {
        if (t.type === 'cryo' || t.type === 'fusion_zero') {
          const rPx = (typeof getTierData === 'function' ? getTierData(t).range : 2.5) * (typeof TILE !== 'undefined' ? TILE : 60);
          if (segDistFn(t.x, t.y, x1, y1, x2, y2) <= rPx) { touchedCryo = true; break; }
        }
      }
    }
    if (!touchedCryo && G.soilTiles) {
      const tileSz = typeof TILE !== 'undefined' ? TILE : 60;
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const sk = Math.floor(mx / tileSz) + '_' + Math.floor(my / tileSz);
      const ek = Math.floor(x2 / tileSz) + '_' + Math.floor(y2 / tileSz);
      if ((G.soilTiles[sk] && G.soilTiles[sk].type === 'frost_slick') || (G.soilTiles[ek] && G.soilTiles[ek].type === 'frost_slick')) {
        touchedCryo = true;
      }
    }
    if (touchedCryo) {
      actor._coupledCryo = true;
      actor.cryoInfused = true;
      actor.dmg = (actor.dmg || 0) * (cfg.cryoInfuseMult || 1.25);
      actor.chain = appendChainStep(actor.chain, 'cryo_infuse');
      if (typeof burst === 'function') burst((x1 + x2) / 2, (y1 + y2) / 2, 8, '#67e8f9', 90, 0.3, 2.5, true);
    }
  } else if (!actor._coupledSteam && elemType === 'cryo' && G.towers) {
    // Cryo touching hot tower vents superheated steam, cooling the tower and scalding enemies
    for (const t of G.towers) {
      if ((t.heat || 0) >= (cfg.exhaustHeatThreshold || 75) && segDistFn(t.x, t.y, x1, y1, x2, y2) <= 45) {
        actor._coupledSteam = true;
        t.heat = Math.max(0, t.heat - (cfg.steamCoolingAmount || 18));
        actor.chain = appendChainStep(actor.chain, 'steam_vent');
        if (typeof burst === 'function') burst(t.x, t.y, 12, '#e2e8f0', 110, 0.4, 3, true);
        if (typeof addText === 'function') addText(t.x, t.y - 22, 'STEAM COOLING VENT!', '#bae6fd', 12);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('steam_purge');
        break;
      }
    }
  }

  // 3. Cross Singularity / Chrono-Rift / Zero-G Field -> Gravitational Slingshot
  if (!actor._coupledGravity) {
    let gravCenter = null;
    if (G.hazards) {
      const sing = G.hazards.find(h => h.type === 'singularity' && segDistFn(h.x, h.y, x1, y1, x2, y2) <= (h.r || 65));
      if (sing) gravCenter = sing;
    }
    if (!gravCenter && G.anomalies) {
      const rift = G.anomalies.find(a => a.type === 'chrono_rift' && segDistFn(a.x, a.y, x1, y1, x2, y2) <= (a.r || 55));
      if (rift) gravCenter = rift;
    }
    if (!gravCenter && G.zeroGravityFields && G.zeroGravityFields.length > 0) {
      const zg = G.zeroGravityFields.find(f => segDistFn(f.x, f.y, x1, y1, x2, y2) <= (f.r || 75));
      if (zg) gravCenter = zg;
    }
    if (gravCenter) {
      actor._coupledGravity = true;
      actor.slingshot = true;
      actor.speedMult = (actor.speedMult || 1.0) * (cfg.slingshotSpeedMult || 1.65);
      if (typeof actor.splash === 'number') actor.splash *= (cfg.slingshotSplashBonus || 1.35);
      actor.dmg = (actor.dmg || 0) * (cfg.slingshotDmgMult || 1.30);
      actor.chain = appendChainStep(actor.chain, 'gravity_slingshot');
      if (typeof addRing === 'function') addRing(gravCenter.x, gravCenter.y, 8, 55, 0.35, '#a855f7', 3);
      if (typeof addText === 'function') addText(gravCenter.x, gravCenter.y - 24, 'GRAVITY SLINGSHOT!', '#c084fc', 12);
    }
  }
  return actor;
}

/**
 * AXIOM 1b: Frozen Targets & Prisms act as Crystal Refractors for linear beams/rails.
 */
function triggerFrozenCrystalRefraction(target, baseDmg, angle, src, chainTrace) {
  if (!G || !G.enemies || !target || target.dead) return 0;
  if (!(target.stunT > 0 || target.freezeT > 0 || target.frozenTomb)) return 0;
  if (target.isMirrorHusk && !target.mirrorCracked) return 0; // Uncracked mirror hijacks instead of refracting cleanly

  const cfg = getEmergentCfg();
  const nextChain = appendChainStep(chainTrace, 'cryo_refract');
  if (nextChain.length > (cfg.maxChainDepth || 6)) return 0;

  const spread = cfg.mediumCoupling.cryoRefractAngle || 0.42;
  const rLen = cfg.mediumCoupling.cryoRefractRange || 145;
  const rDmg = baseDmg * (cfg.mediumCoupling.cryoRefractDmgShare || 0.55) * ((G && G.sector === 'solaris') ? 1.15 : 1.0);
  let totalHits = 0;

  for (const sign of [-1, 1]) {
    const ra = angle + sign * spread;
    const dx = Math.cos(ra), dy = Math.sin(ra);
    const ex = target.x + dx * rLen, ey = target.y + dy * rLen;
    if (typeof addFx === 'function') addFx('rail', target.x, target.y, ex, ey, 0.25, '#67e8f9', 4);
    if (G.emergent && G.emergent.refractBeams) {
      G.emergent.refractBeams.push({ x1: target.x, y1: target.y, x2: ex, y2: ey, life: 0.32 });
    }
    for (const foe of G.enemies) {
      if (foe.dead || foe === target) continue;
      const rx = foe.x - target.x, ry = foe.y - target.y, proj = rx * dx + ry * dy;
      if (proj > 0 && proj <= rLen && Math.abs(rx * dy - ry * dx) <= (foe.r || 12) + 8) {
        dealDamage(foe, rDmg, 'energy', src, { crit: true, isRefract: true, chain: nextChain });
        totalHits++;
      }
    }
  }

  if (typeof burst === 'function') burst(target.x, target.y, 8, '#67e8f9', 100, 0.35, 2.5, true);
  if (totalHits > 0 && typeof addText === 'function') {
    addText(target.x, target.y - (target.r || 14) - 22, 'CRYSTAL REFRACT x' + totalHits, '#67e8f9', 13);
  }
  return totalHits;
}

/**
 * AXIOM 2: Conductive Surface Circuitry.
 * Propagates electricity across connected wet/frost/acid/oil road tiles unless hijacked by Galvanic Siphon.
 */
function propagateSurfaceCircuit(startX, startY, baseDmg, src, chainTrace) {
  if (!G) return false;
  const tileSz = typeof TILE !== 'undefined' ? TILE : 60;
  const cols = typeof COLS !== 'undefined' ? COLS : 16;
  const rows = typeof ROWS !== 'undefined' ? ROWS : 10;
  const cfg = getEmergentCfg();
  const cCfg = cfg.surfaceCircuit;

  const isTileConductive = (c, r) => {
    if (c < 0 || r < 0 || c >= cols || r >= rows) return false;
    const sk = c + '_' + r;
    if (G.soilTiles && G.soilTiles[sk] && cCfg.conductiveSoilTypes.includes(G.soilTiles[sk].type)) return true;
    const cx = c * tileSz + tileSz / 2, cy = r * tileSz + tileSz / 2;
    if (G.hazards && G.hazards.some(h => cCfg.conductiveHazardTypes.includes(h.type) && Math.hypot(h.x - cx, h.y - cy) <= (h.r || 35) + 18)) return true;
    if (G.biosphere && G.biosphere.geomorphicNodes) {
      if (G.biosphere.geomorphicNodes.some(n => (n.type === 'oil_vent' || n.type === 'spore_grove') && Math.hypot(n.x - cx, n.y - cy) <= (n.r || 35) + 18)) return true;
    }
    return false;
  };

  const sc = Math.floor(startX / tileSz), sr = Math.floor(startY / tileSz);
  const seedQueue = [];
  if (isTileConductive(sc, sr)) seedQueue.push([sc, sr]);
  else {
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (isTileConductive(sc + dc, sr + dr)) { seedQueue.push([sc + dc, sr + dr]); break; }
    }
  }
  if (seedQueue.length === 0) return false;

  // Bounded BFS over contiguous conductive surface tiles
  const visited = new Set();
  const circuitTiles = [];
  const maxT = cCfg.maxTiles || 16;
  while (seedQueue.length > 0 && circuitTiles.length < maxT) {
    const [cc, cr] = seedQueue.shift();
    const key = cc + '_' + cr;
    if (visited.has(key)) continue;
    visited.add(key);
    circuitTiles.push({ c: cc, r: cr, x: cc * tileSz + tileSz / 2, y: cr * tileSz + tileSz / 2 });
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nc = cc + dc, nr = cr + dr;
      if (!visited.has(nc + '_' + nr) && isTileConductive(nc, nr)) {
        seedQueue.push([nc, nr]);
      }
    }
  }

  if (circuitTiles.length === 0) return false;

  // Gather enemies standing anywhere on the electrified surface network
  const touchedFoes = [];
  if (G.enemies) {
    for (const foe of G.enemies) {
      if (foe.dead) continue;
      const fc = Math.floor(foe.x / tileSz), fr = Math.floor(foe.y / tileSz);
      if (visited.has(fc + '_' + fr)) touchedFoes.push(foe);
    }
  }

  // Mirror Architect Hijack check: Galvanic Siphon steals the entire circuit!
  const siphon = touchedFoes.find(f => f.isSiphon);
  if (siphon) {
    if (src && typeof src === 'object') {
      const empDur = cfg.mirrorArchitect.empBacklashDur || 2.5;
      src.empT = Math.max(src.empT || 0, empDur);
      if (typeof addBolt === 'function') addBolt(siphon.x, siphon.y, src.x, src.y, '#f43f5e');
      if (typeof addText === 'function') addText(src.x, src.y - 22, 'EMP BACKLASH!', '#f43f5e', 12);
    }
    for (const ally of touchedFoes) {
      ally.maxShield = Math.max(ally.maxShield || 0, Math.round((ally.maxHp || 300) * 0.35));
      ally.shield = Math.min(ally.maxShield, (ally.shield || 0) + 75);
    }
    if (typeof burst === 'function') burst(siphon.x, siphon.y, 18, '#38bdf8', 130, 0.5, 3.5, true);
    if (typeof addText === 'function') addText(siphon.x, siphon.y - 24, '⚡ CIRCUIT HIJACKED!', '#f43f5e', 14);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('emp');
    if (G.emergent && G.emergent.signatureFreq) G.emergent.signatureFreq.circuit = (G.emergent.signatureFreq.circuit || 0) + 1;
    return false;
  }

  const nextChain = appendChainStep(chainTrace, 'surface_circuit');
  const shockDmg = baseDmg * (cCfg.damageShare || 0.65);

  for (let i = 1; i < circuitTiles.length; i++) {
    const a = circuitTiles[i - 1], b = circuitTiles[i];
    if (G.emergent && G.emergent.circuitArcs) {
      G.emergent.circuitArcs.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, life: 0.35, color: '#22d3ee' });
    }
    if (typeof addBolt === 'function') addBolt(a.x, a.y, b.x, b.y, '#22d3ee');
  }

  for (const foe of touchedFoes) {
    dealDamage(foe, shockDmg, 'energy', src, { isReaction: true, isSurfaceCircuit: true, chain: nextChain });
  }
  if (touchedFoes.length > 0 && typeof addText === 'function') {
    addText(startX, startY - 30, '⚡ CIRCUIT x' + circuitTiles.length + ' TILES!', '#22d3ee', 13);
  } else if (nextChain.length >= 2) {
    evaluateEmergentNovelty(nextChain, startX, startY);
  }
  return true;
}

/**
 * AXIOM 2b: Thermobaric Expansion Piston & Kinetic Bowling Collisions.
 */
function triggerThermobaricImpulse(x, y, src, chainTrace) {
  if (!G || !G.enemies) return 0;
  const cfg = getEmergentCfg();
  const baseImpulse = cfg.kineticBowling.impulsePerDeltaT || 32;
  const nextChain = appendChainStep(chainTrace, 'thermobaric_piston');
  if (nextChain.length > (cfg.maxChainDepth || 6)) return 0;

  let knocked = 0;
  const tileSz = typeof TILE !== 'undefined' ? TILE : 60;
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (Math.hypot(e.x - x, e.y - y) <= 90) {
      if (e.isAnchor) {
        if (typeof addText === 'function') addText(e.x, e.y - (e.r || 18) - 18, '⚓ ANCHORED!', '#f59e0b', 12);
        continue;
      }
      const ek = Math.floor(e.x / tileSz) + '_' + Math.floor(e.y / tileSz);
      const onIce = G.soilTiles && G.soilTiles[ek] && G.soilTiles[ek].type === 'frost_slick';
      const impulse = baseImpulse * (onIce ? (cfg.kineticBowling.frostSlideBonus || 1.5) : 1.0);
      resolveKineticCollision(e, impulse, src, nextChain);
      knocked++;
    }
  }
  if (knocked > 0) {
    if (typeof addRing === 'function') addRing(x, y, 8, 95, 0.45, '#fde047', 4);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shockwave');
    if (typeof triggerSingularityPenResonance === 'function') triggerSingularityPenResonance(x, y, 90, src, nextChain);
  }
  return knocked;
}

function resolveKineticCollision(propelledEnemy, impulseD, src, chainTrace) {
  if (!G || !propelledEnemy || propelledEnemy.dead) return 0;
  if (propelledEnemy.isAnchor) return 0;

  const cfg = getEmergentCfg();
  const kbCfg = cfg.kineticBowling;
  const hasPathD = typeof propelledEnemy.d === 'number' && propelledEnemy.d > 0;
  const oldD = hasPathD ? propelledEnemy.d : 0;
  const newD = hasPathD ? Math.max(0, oldD - impulseD) : 0;
  if (hasPathD) {
    propelledEnemy.d = newD;
    // Update visual coordinates immediately only when enemy is actively traversing path
    if (typeof posAt === 'function') {
      const p = posAt(newD, propelledEnemy.seg || 0, propelledEnemy.pathId || 0);
      propelledEnemy.seg = p.seg;
      propelledEnemy.x = p.x - Math.sin(p.ang) * (propelledEnemy.off || 0);
      propelledEnemy.y = p.y + Math.cos(p.ang) * (propelledEnemy.off || 0);
    }
  }

  if (!G.enemies || G.enemies.length <= 1) return 0;
  const mass = getUnitMass(propelledEnemy);
  const colDmg = Math.round(mass * (impulseD / 20) * (kbCfg.damagePerMassSpeed || 18));
  const span = kbCfg.collisionRadius || 28;
  const bowlChain = appendChainStep(chainTrace, 'kinetic_bowling');
  let struck = 0;

  for (const o of G.enemies) {
    if (o.dead || o === propelledEnemy) continue;
    let collided = false;
    if (hasPathD && typeof o.d === 'number') {
      if ((o.pathId || 0) === (propelledEnemy.pathId || 0)) {
        const od = o.d || 0;
        if (od >= newD - span && od <= oldD + 10) collided = true;
      }
    } else if (Math.hypot(o.x - propelledEnemy.x, o.y - propelledEnemy.y) <= impulseD + span) {
      collided = true;
    }
    if (collided) {
      struck++;
      if (!o.isAnchor) {
        if (hasPathD && typeof o.d === 'number') o.d = Math.max(0, (o.d || 0) - impulseD * 0.45);
        if (o.shield > 0) o.shield = Math.max(0, o.shield - colDmg);
      }
      if (G.emergent && G.emergent.bowlingImpacts) {
        G.emergent.bowlingImpacts.push({ x: o.x, y: o.y, life: 0.35 });
      }
      dealDamage(o, colDmg, 'phys', src, { crit: mass >= 2.5, isKineticBowling: true, isReaction: true, chain: bowlChain });
    }
  }

  if (struck > 0) {
    if (typeof burst === 'function') burst(propelledEnemy.x, propelledEnemy.y, 12, '#fbbf24', 120, 0.35, 3, true);
    if (typeof addText === 'function') addText(propelledEnemy.x, propelledEnemy.y - 26, '🎳 BOWLING x' + struck + '!', '#fbbf24', 14);
  }
  if (typeof resolveKineticBumperCollision === 'function' && impulseD >= 15) {
    resolveKineticBumperCollision(propelledEnemy, impulseD, bowlChain, 0);
  }
  return struck;
}

/**
 * AXIOM 2c: Hot tower radiant exhaust ignites adjacent oil vents or vaporizes frost into scalding steam.
 */
function processTowerRadiantExhaust(t, dt) {
  if (!G || !t) return;
  const cfg = getEmergentCfg().mediumCoupling;
  if ((t.heat || 0) < (cfg.exhaustHeatThreshold || 75)) return;

  t._exhaustCd = (t._exhaustCd || 0) - dt;
  if (t._exhaustCd > 0) return;
  t._exhaustCd = 1.25;

  const rad = cfg.exhaustRadius || 78;
  // Auto-ignite idle nearby oil vents
  if (G.biosphere && G.biosphere.geomorphicNodes && typeof triggerGeomorphicReaction === 'function') {
    for (const node of G.biosphere.geomorphicNodes) {
      if (node.type === 'oil_vent' && node.state === 'idle' && Math.hypot(node.x - t.x, node.y - t.y) <= rad) {
        if (triggerGeomorphicReaction(node.id, 'plasma')) {
          evaluateEmergentNovelty([t.type, 'radiant_exhaust', 'oil_ignition'], node.x, node.y);
          return;
        }
      }
    }
  }
  // Vaporize adjacent frost_slick tile into steam burst + cool tower
  if (G.soilTiles) {
    const tileSz = typeof TILE !== 'undefined' ? TILE : 60;
    for (const key in G.soilTiles) {
      const tile = G.soilTiles[key];
      if (tile && tile.type === 'frost_slick') {
        const tx = tile.c * tileSz + tileSz / 2, ty = tile.r * tileSz + tileSz / 2;
        if (Math.hypot(tx - t.x, ty - t.y) <= rad) {
          delete G.soilTiles[key];
          t.heat = Math.max(0, t.heat - 12);
          if (typeof burst === 'function') burst(tx, ty, 12, '#e2e8f0', 90, 0.4, 3, false);
          if (typeof addText === 'function') addText(tx, ty - 18, 'EXHAUST STEAM!', '#bae6fd', 12);
          if (G.enemies) {
            for (const foe of G.enemies) {
              if (!foe.dead && Math.hypot(foe.x - tx, foe.y - ty) <= 65) {
                dealDamage(foe, cfg.steamScaldDps || 45, 'energy', t, { isReaction: true, chain: [t.type, 'radiant_exhaust', 'steam_scald'] });
              }
            }
          }
          break;
        }
      }
    }
  }
}

function updateEmergentSystems(dt) {
  if (!G || !G.emergent) return;
  const em = G.emergent;

  if (em.activeBanner) {
    em.activeBanner.t += dt;
    if (em.activeBanner.t >= em.activeBanner.max) em.activeBanner = null;
  }

  const decayList = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decayList(em.circuitArcs);
  decayList(em.refractBeams);
  decayList(em.bowlingImpacts);

  // AXIOM 1: Hostile mortar deflection when passing through active Singularities or Chrono-Rifts
  if (G.incomingMortars && G.incomingMortars.length > 0 && G.enemies && G.enemies.length > 0) {
    for (const m of G.incomingMortars) {
      if (m.reflected) continue;
      const hitWell = (G.hazards && G.hazards.some(h => h.type === 'singularity' && Math.hypot(h.x - m.x, h.y - m.y) <= (h.r || 65))) ||
        (G.anomalies && G.anomalies.some(a => a.type === 'chrono_rift' && Math.hypot(a.x - m.x, a.y - m.y) <= (a.r || 55)));
      if (hitWell) {
        m.reflected = true;
        const foe = G.enemies.find(e => !e.dead);
        if (foe) {
          m.tx = foe.x; m.ty = foe.y;
          dealDamage(foe, 140, 'plasma', 'singularity_deflect', { crit: true, chain: ['hostile_mortar', 'gravity_slingshot'] });
          if (typeof burst === 'function') burst(m.x, m.y, 12, '#a855f7', 120, 0.4, 3, true);
        }
      }
    }
  }
}

/* ============================================================
   26.0 THE TOPOLOGICAL CRUCIBLE & LIVING MATTER ALCHEMY
   Geometric Crossfire, Overkill Relay, Corpse/Barricade Matter & Counter-Ecology
   ============================================================ */

function getTopoCfg() {
  return (typeof TOPOLOGICAL_ALCHEMY_CONFIG !== 'undefined') ? TOPOLOGICAL_ALCHEMY_CONFIG : {
    crossfire: { windowSec: 1.8, minAngleRad: 2.094, dmgMult: 1.35, armorShred: 0.25, pinSlowAmt: 0.35, pinSlowDur: 1.0 },
    overkillRelay: { minOverkill: 20, radiusTiles: 2.2, cooldownCutPct: 0.55, maxNeighbors: 2, martyrAbsorbRadius: 95 },
    gridSpillover: { loadThreshold: 0.85, interval: 1.6, radiusTiles: 1.5, dmg: 38 },
    corpseAlchemy: { chainRadius: 85, shrapnelDmgRatio: 0.45, maxChainExplosions: 4, iceTombDuration: 5.0, iceTombMinRadius: 12, iceTombBlockRadius: 34, voltaicRepairAmount: 40, voltaicChargeCut: 0.30 },
    barricadeCapacitor: { maxCharge: 120, chargePerHitRatio: 1.2, nearbyCdBoost: 0.20, novaRadius: 110, novaDmg: 160 },
    ecology: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockCrossAxioms: 2, triggerCount: 2 }
  };
}

/**
 * AXIOM 1: Geometric Crossfire Pinning.
 * Hits arriving >=120 deg apart within 1.8s armor-shred, slow-pin, and amplify damage (+35%).
 */
function processCrossfirePinning(e, src, dmg, opts) {
  if (!G || !e || e.dead) return { dmg, splitTriggered: false };
  const cfg = getTopoCfg().crossfire;
  const now = G.time || 0;
  let ang = (opts && typeof opts.fromAngle === 'number') ? opts.fromAngle : null;
  if (ang === null && src && typeof src === 'object' && typeof src.x === 'number' && typeof src.y === 'number') {
    const dx = e.x - src.x, dy = e.y - src.y;
    if (dx !== 0 || dy !== 0) ang = Math.atan2(dy, dx);
  }
  if (ang === null || !Number.isFinite(ang)) return { dmg, splitTriggered: false };

  let splitTriggered = false;
  let nextDmg = dmg;
  if (typeof e._lastHitAngle === 'number' && typeof e._lastHitTime === 'number' && (now - e._lastHitTime) <= cfg.windowSec && (!src || src !== e._lastHitSrc || (opts && opts.isPrismBounce))) {
    let diff = Math.abs((ang - e._lastHitAngle) % (Math.PI * 2));
    if (diff > Math.PI) diff = Math.PI * 2 - diff;
    if (diff >= cfg.minAngleRad && (!e._splitIFrameT || e._splitIFrameT <= 0)) {
      // Phase-Splitter Ecology Counter: Mitosis Split when caught in a geometric crossfire!
      if (e.isSplitter && !e.hasSplit && typeof spawnEnemy === 'function' && G.enemies) {
        e.hasSplit = true;
        e._splitIFrameT = 0.6;
        const splitHp = Math.max(40, Math.round(e.hp * 0.6));
        e.hp = splitHp;
        e.maxHp = Math.max(e.maxHp, splitHp);
        spawnEnemy('phase_splitter', G.wave || 1, null, null, e.pathId || 0);
        const twin = G.enemies[G.enemies.length - 1];
        if (twin) {
          twin.hasSplit = true;
          twin._splitIFrameT = 0.6;
          twin.hp = splitHp;
          twin.maxHp = splitHp;
          twin.dispHp = splitHp;
          twin.d = Math.max(0, (e.d || 0) - 20);
          twin.seg = e.seg || 0;
          twin.off = -(e.off || 10);
          if (typeof e.d === 'number' && e.d > 0 && typeof posAt === 'function') {
            const tp = posAt(twin.d, twin.seg, twin.pathId || 0);
            twin.x = tp.x - Math.sin(tp.ang) * twin.off;
            twin.y = tp.y + Math.cos(tp.ang) * twin.off;
          } else {
            twin.x = e.x - Math.cos(ang) * 18;
            twin.y = e.y - Math.sin(ang) * 18;
          }
        }
        if (typeof burst === 'function') burst(e.x, e.y, 16, '#c084fc', 110, 0.45, 3, true);
        if (typeof addText === 'function') addText(e.x, e.y - (e.r || 15) - 22, '❖ PHASE MITOSIS!', '#c084fc', 13);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('reaction');
        if (G.topology && G.topology.motifFreq) G.topology.motifFreq.crossfire = (G.topology.motifFreq.crossfire || 0) + 1;
        splitTriggered = true;
      } else {
        nextDmg = dmg * (cfg.dmgMult || 1.35);
        if (e.armor > 0) e.shred = Math.min(e.armor, (e.shred || 0) + (cfg.armorShred || 0.25));
        if (opts) opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [], 'crossfire_pin') : ['crossfire_pin'];

        if (G.topology) {
          G.topology.crossfireCount = (G.topology.crossfireCount || 0) + 1;
          G.topology.motifFreq.crossfire = (G.topology.motifFreq.crossfire || 0) + 1;
          if (G.topology.crossfireArcs) {
            G.topology.crossfireArcs.push({ x: e.x, y: e.y, a1: e._lastHitAngle, a2: ang, life: 0.45 });
          }
        }
        if (typeof burst === 'function') burst(e.x, e.y, 8, '#fbbf24', 95, 0.3, 2.5, true);
        if (typeof addText === 'function') addText(e.x, e.y - (e.r || 14) - 18, '⌖ CROSSFIRE PIN!', '#fbbf24', 12);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shatter');
        e._lastHitAngle = ang;
        e._lastHitTime = now;
        e._lastHitSrc = src;
        return { dmg: nextDmg, splitTriggered: false, pinSlow: true };
      }
    }
  }

  e._lastHitAngle = ang;
  e._lastHitTime = now;
  e._lastHitSrc = src;
  return { dmg: nextDmg, splitTriggered, pinSlow: false };
}

/**
 * AXIOM 2: Overkill Signal Relay.
 * Excess lethal damage (>= 20) relays a 55% cooldown reset pulse to up to 2 nearest neighboring towers.
 * Blocked/absorbed if a Martyr Dampener exists nearby.
 */
function triggerOverkillSignalRelay(e, overkill, src, chainTrace) {
  if (!G || !e || !G.towers || G.towers.length === 0) return 0;
  const cfg = getTopoCfg().overkillRelay;
  if (overkill < (cfg.minOverkill || 20)) return 0;

  // Martyr Dampener Counter Check
  const absorbR = cfg.martyrAbsorbRadius || 95;
  let martyr = e.isMartyr ? e : null;
  if (!martyr && G.enemies) {
    martyr = G.enemies.find(f => !f.dead && f !== e && f.isMartyr && Math.hypot(f.x - e.x, f.y - e.y) <= absorbR);
  }
  if (martyr) {
    const shieldBoost = Math.max(25, Math.min(250, Math.round(overkill * 1.4)));
    if (martyr !== e) {
      martyr.maxShield = Math.max(martyr.maxShield || 0, shieldBoost);
      martyr.shield = Math.min(martyr.maxShield, (martyr.shield || 0) + shieldBoost);
    }
    if (G.enemies) {
      for (const ally of G.enemies) {
        if (!ally.dead && ally !== e && Math.hypot(ally.x - martyr.x, ally.y - martyr.y) <= 85) {
          ally.maxShield = Math.max(ally.maxShield || 0, 50);
          ally.shield = Math.min(ally.maxShield, (ally.shield || 0) + 35);
        }
      }
    }
    if (typeof burst === 'function') burst(martyr.x, martyr.y, 12, '#f43f5e', 110, 0.4, 3, true);
    if (typeof addText === 'function') addText(martyr.x, martyr.y - (martyr.r || 12) - 20, '🛡 OVERKILL ABSORBED!', '#f43f5e', 12);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shield');
    if (G.topology && G.topology.motifFreq) G.topology.motifFreq.overkill = (G.topology.motifFreq.overkill || 0) + 1;
    return 0;
  }

  const tileSz = typeof TILE !== 'undefined' ? TILE : 60;
  const maxR = (cfg.radiusTiles || 2.2) * tileSz;
  const candidates = [];
  for (const t of G.towers) {
    if (t === src || (t.empT && t.empT > 0) || (t.meltdownT && t.meltdownT > 0)) continue;
    const dist = Math.hypot(t.x - e.x, t.y - e.y);
    if (dist <= maxR) {
      candidates.push({ t, dist, onCd: (t.cd || 0) > 0 ? 1 : 0 });
    }
  }
  if (candidates.length === 0) return 0;

  // Prefer towers actively waiting on cooldown, then strictly nearest Euclidean distance
  candidates.sort((a, b) => (b.onCd - a.onCd) || (a.dist - b.dist));
  const limit = Math.min(cfg.maxNeighbors || 2, candidates.length);
  const cutPct = cfg.cooldownCutPct || 0.55;
  const nextChain = (typeof appendChainStep === 'function') ? appendChainStep(chainTrace, 'overkill_relay') : ['overkill_relay'];
  let relayed = 0;

  for (let i = 0; i < limit; i++) {
    const t = candidates[i].t;
    t.cd = Math.max(0, (t.cd || 0) * (1 - cutPct));
    relayed++;
    if (G.topology && G.topology.relayPulses) {
      G.topology.relayPulses.push({ x1: e.x, y1: e.y, x2: t.x, y2: t.y, life: 0.45, color: '#22d3ee' });
    }
    if (typeof addBolt === 'function') addBolt(e.x, e.y, t.x, t.y, '#22d3ee');
    if (typeof addText === 'function') addText(t.x, t.y - 22, '⚡ RELAY -55% CD', '#22d3ee', 11);
  }

  if (relayed > 0) {
    if (G.topology) {
      G.topology.relayCount = (G.topology.relayCount || 0) + 1;
      G.topology.motifFreq.overkill = (G.topology.motifFreq.overkill || 0) + 1;
    }
    if (nextChain.length >= 2 && typeof evaluateEmergentNovelty === 'function') {
      evaluateEmergentNovelty(nextChain, e.x, e.y);
    }
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overcharge');
  }
  return relayed;
}

/**
 * AXIOM 1b: Grid High-Load Spillover Arcs (>= 85% Grid Load).
 * Discharges spare electromagnetic voltage from active towers into nearby enemies.
 */
function processGridSpillover(dt) {
  if (!G || !G.topology || !G.towers || !G.enemies || G.enemies.length === 0) return 0;
  const cfg = getTopoCfg().gridSpillover;
  const pStatus = (typeof getGridPowerStatus === 'function') ? getGridPowerStatus() : { used: 0, capacity: 60 };
  const load = (pStatus.used || 0) / Math.max(1, pStatus.capacity || 60);
  if (load < (cfg.loadThreshold || 0.85)) {
    G.topology.spilloverT = 0;
    return 0;
  }

  G.topology.spilloverT = (G.topology.spilloverT || 0) + dt;
  if (G.topology.spilloverT < (cfg.interval || 1.6)) return 0;
  G.topology.spilloverT = 0;

  const tileSz = typeof TILE !== 'undefined' ? TILE : 60;
  const rPx = (cfg.radiusTiles || 1.5) * tileSz;
  const dmg = Math.round((cfg.dmg || 38) * ((G && G.sector === 'pulsar') ? 1.30 : 1.0));
  let zapped = 0;

  for (const t of G.towers) {
    if ((t.empT && t.empT > 0) || (t.meltdownT && t.meltdownT > 0)) continue;
    let best = null, bd = rPx * rPx;
    for (const foe of G.enemies) {
      if (foe.dead) continue;
      const d2 = (foe.x - t.x) ** 2 + (foe.y - t.y) ** 2;
      if (d2 <= bd) { bd = d2; best = foe; }
    }
    if (best) {
      zapped++;
      if (G.topology.relayPulses) {
        G.topology.relayPulses.push({ x1: t.x, y1: t.y, x2: best.x, y2: best.y, life: 0.35, color: '#38bdf8' });
      }
      if (typeof addBolt === 'function') addBolt(t.x, t.y, best.x, best.y, '#38bdf8');
      dealDamage(best, dmg, 'energy', t, { isReaction: true, isGridSpillover: true, chain: ['grid_spillover'] });
    }
  }
  if (zapped > 0) {
    G.topology.spilloverCount = (G.topology.spilloverCount || 0) + zapped;
  }
  return zapped;
}

/**
 * AXIOM 3a: Corpse Matter Alchemy.
 * Plasma detonates corpses (bone-shrapnel), Cryo freezes large corpses (Ice-Tomb prism roadblock),
 * and Tesla harvests voltaic charge to heal barricades, charge capacitors & recharge Mech battery.
 */
function transmuteCorpseMatter(x, y, elemType, baseDmg, src, chainTrace, radiusOverride) {
  if (!G || !G.corpses || G.corpses.length === 0) return 0;
  const cfg = getTopoCfg().corpseAlchemy;
  const chainR = Math.max(cfg.chainRadius || 85, radiusOverride || 0);
  const nextBase = chainTrace || [elemType];
  let processed = 0;

  // Guard maximum explosive chain recursion
  const explDepth = nextBase.filter(s => s === 'corpse_detonation').length;
  if ((elemType === 'plasma' || elemType === 'fire' || elemType === 'thermite') && explDepth >= (cfg.maxChainExplosions || 4)) {
    return 0;
  }

  for (let i = G.corpses.length - 1; i >= 0; i--) {
    const cp = G.corpses[i];
    if (!cp || cp.crushed || cp.detonated) continue;
    const dist = Math.hypot(cp.x - x, cp.y - y);
    if (dist > chainR + (cp.r || 12)) continue;

    if (elemType === 'plasma' || elemType === 'fire' || elemType === 'thermite') {
      cp.detonated = true;
      G.corpses.splice(i, 1);
      processed++;
      const blastR = Math.round((cfg.chainRadius || 85) * ((G && G.sector === 'necropolis') ? 1.20 : 1.0));
      const shrapDmg = Math.min(600, Math.max(40, Math.round((baseDmg || 100) * (cfg.shrapnelDmgRatio || 0.45) + (cp.maxHp || 300) * 0.12)));
      const nextChain = (typeof appendChainStep === 'function') ? appendChainStep(nextBase, 'corpse_detonation') : [...nextBase, 'corpse_detonation'];

      if (typeof addRing === 'function') addRing(cp.x, cp.y, 8, blastR, 0.4, '#f97316', 3.5);
      if (typeof burst === 'function') burst(cp.x, cp.y, 16, '#fb923c', 150, 0.45, 3.2, true);
      if (typeof addText === 'function') addText(cp.x, cp.y - 20, '☠ CORPSE SHRAPNEL!', '#fb923c', 13);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('boom');

      if (G.enemies) {
        for (const foe of G.enemies) {
          if (foe.dead) continue;
          if (Math.hypot(foe.x - cp.x, foe.y - cp.y) <= blastR + (foe.r || 12)) {
            const ang = Math.atan2(foe.y - cp.y, foe.x - cp.x);
            dealDamage(foe, shrapDmg, 'phys', src, { isReaction: true, isCorpseChain: true, fromAngle: ang, chain: nextChain });
          }
        }
      }
      if (nextChain.length >= 2 && typeof evaluateEmergentNovelty === 'function') {
        evaluateEmergentNovelty(nextChain, cp.x, cp.y);
      }
      if (G.topology) {
        G.topology.corpseAlchemyCount = (G.topology.corpseAlchemyCount || 0) + 1;
        G.topology.motifFreq.corpse = (G.topology.motifFreq.corpse || 0) + 1;
      }
      // Chain explosion to adjacent corpses (respecting maxChainExplosions cap)
      transmuteCorpseMatter(cp.x, cp.y, 'plasma', shrapDmg, src, nextChain, blastR);
    } else if (elemType === 'cryo' || elemType === 'freeze') {
      if ((cp.r || 14) >= (cfg.iceTombMinRadius || 12) && !cp.frozenTomb) {
        cp.frozenTomb = true;
        const dur = (cfg.iceTombDuration || 5.0) * ((G && G.sector === 'cryovault') ? 1.35 : 1.0);
        cp.freezeT = dur;
        cp.stunT = dur;
        cp.life = Math.max(cp.life || 0, dur);
        cp.maxLife = Math.max(cp.maxLife || dur, dur);
        processed++;
        const nextChain = (typeof appendChainStep === 'function') ? appendChainStep(nextBase, 'ice_tomb') : [...nextBase, 'ice_tomb'];
        if (typeof addRing === 'function') addRing(cp.x, cp.y, 6, 36, 0.5, '#67e8f9', 3);
        if (typeof burst === 'function') burst(cp.x, cp.y, 12, '#e0f2fe', 90, 0.4, 2.5, true);
        if (typeof addText === 'function') addText(cp.x, cp.y - 20, '❄ ICE-TOMB PRISM!', '#67e8f9', 12);
        if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('freeze');
        if (nextChain.length >= 2 && typeof evaluateEmergentNovelty === 'function') {
          evaluateEmergentNovelty(nextChain, cp.x, cp.y);
        }
        if (G.topology) {
          G.topology.corpseAlchemyCount = (G.topology.corpseAlchemyCount || 0) + 1;
          G.topology.motifFreq.corpse = (G.topology.motifFreq.corpse || 0) + 1;
        }
      }
    } else if (elemType === 'energy' || elemType === 'tesla' || elemType === 'voltaic') {
      cp.crushed = true;
      G.corpses.splice(i, 1);
      processed++;
      const nextChain = (typeof appendChainStep === 'function') ? appendChainStep(nextBase, 'voltaic_corpse') : [...nextBase, 'voltaic_corpse'];
      const repAmt = cfg.voltaicRepairAmount || 40;
      const cdCut = cfg.voltaicChargeCut || 0.30;

      if (G.barricades) {
        for (const bar of G.barricades) {
          if (Math.hypot(bar.x - cp.x, bar.y - cp.y) <= 150) {
            bar.hp = Math.min(bar.maxHp || 300, (bar.hp || 0) + repAmt);
            chargeBarricadeCapacitor(bar, repAmt * 0.75, 'voltaic');
            if (typeof addBolt === 'function') addBolt(cp.x, cp.y, bar.x, bar.y, '#fde047');
          }
        }
      }
      if (G.towers) {
        for (const t of G.towers) {
          if (Math.hypot(t.x - cp.x, t.y - cp.y) <= 135) {
            t.cd = Math.max(0, (t.cd || 0) * (1 - cdCut));
            if (typeof addBolt === 'function') addBolt(cp.x, cp.y, t.x, t.y, '#22d3ee');
          }
        }
      }
      if (G.mech && G.mech.battery !== undefined && Math.hypot((G.mech.x || 0) - cp.x, (G.mech.y || 0) - cp.y) <= 180) {
        G.mech.battery = Math.min(100, (G.mech.battery || 0) + 12);
      }
      if (typeof burst === 'function') burst(cp.x, cp.y, 12, '#fde047', 110, 0.4, 2.8, true);
      if (typeof addText === 'function') addText(cp.x, cp.y - 20, '⚡ BIO-VOLTAIC SURGE!', '#fde047', 12);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('overcharge');
      if (nextChain.length >= 2 && typeof evaluateEmergentNovelty === 'function') {
        evaluateEmergentNovelty(nextChain, cp.x, cp.y);
      }
      if (G.topology) {
        G.topology.corpseAlchemyCount = (G.topology.corpseAlchemyCount || 0) + 1;
        G.topology.motifFreq.corpse = (G.topology.motifFreq.corpse || 0) + 1;
      }
    }
  }
  return processed;
}

/**
 * AXIOM 3b: Barricade Capacitors — Absorb Siege Impacts & Unleash Revenge Kinetic Nova.
 */
function chargeBarricadeCapacitor(bar, rawAmount, elemTag) {
  if (!bar) return 0;
  const cfg = getTopoCfg().barricadeCapacitor;
  const maxC = cfg.maxCharge || 120;
  bar.capCharge = Math.min(maxC, (bar.capCharge || 0) + Math.max(0, rawAmount));
  if (elemTag) bar.lastCapElem = elemTag;
  return bar.capCharge;
}

function detonateBarricadeNova(bar) {
  if (!G || !bar || (bar.capCharge || 0) <= 0) return 0;
  const cfg = getTopoCfg().barricadeCapacitor;
  const chargeRatio = Math.max(0.4, (bar.capCharge || 0) / 100);
  const dmg = Math.round((cfg.novaDmg || 160) * chargeRatio);
  const radius = cfg.novaRadius || 110;
  const chain = ['barricade_nova'];

  if (typeof addRing === 'function') addRing(bar.x, bar.y, 10, radius, 0.5, '#f59e0b', 4);
  if (typeof burst === 'function') burst(bar.x, bar.y, 24, '#38bdf8', 170, 0.55, 3.5, true);
  if (typeof addText === 'function') addText(bar.x, bar.y - 24, '⚡ CAPACITOR NOVA!', '#fde047', 14);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shockwave');

  let hits = 0;
  if (G.enemies) {
    for (const foe of G.enemies) {
      if (foe.dead) continue;
      if (Math.hypot(foe.x - bar.x, foe.y - bar.y) <= radius + (foe.r || 12)) {
        hits++;
        dealDamage(foe, dmg, 'energy', null, { isReaction: true, isImpulse: true, chain });
        if (!foe.dead && typeof resolveKineticCollision === 'function') {
          resolveKineticCollision(foe, 34 * Math.min(1.5, chargeRatio), null, chain);
        }
      }
    }
  }
  if (typeof triggerSingularityPenResonance === 'function') {
    triggerSingularityPenResonance(bar.x, bar.y, dmg, null, chain);
  }
  if (typeof magnetizeDebrisFromShockwave === 'function') {
    magnetizeDebrisFromShockwave(bar.x, bar.y, null, chain);
  }
  if (typeof evaluateEmergentNovelty === 'function') {
    evaluateEmergentNovelty(['barricade_nova', 'kinetic_bowling'], bar.x, bar.y);
  }
  if (G.topology) {
    G.topology.barricadeNovaCount = (G.topology.barricadeNovaCount || 0) + 1;
    G.topology.motifFreq.corpse = (G.topology.motifFreq.corpse || 0) + 1;
  }
  return hits;
}

/**
 * Symbiotic Predator Ecology: Asymmetric Counter-Spawns targeting overused 26.0 tactics.
 */
function analyzeSymbioticEcology(wave) {
  if (!G || !G.topology) return [];
  const cfg = getTopoCfg().ecology;
  const unlocked = (wave >= (cfg.unlockWave || 5)) ||
    (wave >= (cfg.earlyUnlockWave || 3) && (G.topology.crossAxiomCount || 0) >= (cfg.earlyUnlockCrossAxioms || 2));
  if (!unlocked) {
    G.topology.ecologyThreats = [];
    return [];
  }

  const freq = G.topology.motifFreq || {};
  const trig = cfg.triggerCount || 2;
  const cap = Math.min(4, 1 + Math.floor(wave / 4));
  const picks = [];
  const activeNames = [];

  if ((freq.corpse || 0) >= trig) {
    picks.push('corpse_scavenger');
    activeNames.push('SCAVENGER');
  }
  if ((freq.crossfire || 0) >= trig) {
    picks.push('phase_splitter');
    activeNames.push('SPLITTER');
  }
  if ((freq.overkill || 0) >= trig) {
    picks.push('martyr_dampener');
    activeNames.push('MARTYR');
  }

  G.topology.ecologyThreats = activeNames;
  if (picks.length === 0) return [];
  const res = [];
  for (let i = 0; i < cap; i++) {
    res.push(picks[i % picks.length]);
  }
  return res;
}

/**
 * Per-frame updater for 26.0 Topological Crucible systems.
 */
function updateTopologicalSystems(dt) {
  if (!G || !G.topology) return;
  const topo = G.topology;
  const cfg = getTopoCfg();
  const tileSz = typeof TILE !== 'undefined' ? TILE : 60;

  // Decay Frozen Ice-Tomb timers on corpses & enemy split immunity windows
  if (G.corpses) {
    for (const cp of G.corpses) {
      if (cp.frozenTomb && cp.freezeT > 0) {
        cp.freezeT = Math.max(0, cp.freezeT - dt);
        cp.stunT = cp.freezeT;
        if (cp.freezeT <= 0) cp.frozenTomb = false;
      }
    }
  }
  if (G.enemies) {
    for (const foe of G.enemies) {
      if (foe._splitIFrameT > 0) foe._splitIFrameT = Math.max(0, foe._splitIFrameT - dt);
    }
  }

  // Barricade Capacitor aura boosts neighboring towers' cooldown recovery (+ Verdigris healing)
  if (G.barricades && G.barricades.length > 0 && G.sector === 'verdigris') {
    for (const bar of G.barricades) {
      if (bar.hp > 0 && bar.hp < bar.maxHp) bar.hp = Math.min(bar.maxHp, bar.hp + 15 * dt);
    }
  }
  if (G.barricades && G.barricades.length > 0 && G.towers && G.towers.length > 0) {
    const boostR = 2.0 * tileSz;
    const boostRate = cfg.barricadeCapacitor.nearbyCdBoost || 0.20;
    const maxC = cfg.barricadeCapacitor.maxCharge || 120;
    for (const t of G.towers) {
      if ((t.cd || 0) <= 0 || (t.empT && t.empT > 0)) continue;
      let maxFrac = 0;
      for (const bar of G.barricades) {
        if ((bar.capCharge || 0) >= 15 && Math.hypot(bar.x - t.x, bar.y - t.y) <= boostR) {
          maxFrac = Math.max(maxFrac, Math.min(1, bar.capCharge / maxC));
        }
      }
      if (maxFrac > 0) {
        t.cd = Math.max(0, t.cd - dt * boostRate * maxFrac);
      }
    }
  }

  // Grid High-Load Spillover Arcs
  if (G.state === 'active') {
    processGridSpillover(dt);
  }

  // Decay ephemeral VFX arcs
  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(topo.crossfireArcs);
  decay(topo.relayPulses);
}

/* ============================================================
   27.0 THE RESONANT RICOCHET & ACOUSTIC TOPOLOGY
   Photon Prism Ricochet, Debris Magnetization, Crater Echo & Synchronous Chords
   ============================================================ */

function getHarmonicCfg() {
  return (typeof HARMONIC_RICOCHET_CONFIG !== 'undefined') ? HARMONIC_RICOCHET_CONFIG : {
    prismBounce: { hitRadius: 28, maxBounces: 3, beamRange: 460, dmgMult: 1.30, critAfterBounce: 2, plasmaSplitSpeedMult: 1.45, plasmaSplitDmgRatio: 0.45 },
    singularityResonance: { edgeHitWidth: 26, dmgShare: 0.50 },
    debrisMagnet: { triggerRadius: 100, seekRadius: 165, dmgPerPiece: 45, shieldShredBonus: 0.50, impulse: 14, maxPiecesPerBlast: 6 },
    craterEcho: { matchRadius: 72, splashRadiusBonus: 0.35, debrisSpawnCount: 3 },
    chordVolley: { windowSec: 0.18, radius: 80, shieldShatterMult: 0.40, revealDur: 4.0, pullPx: 16 },
    choir: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2, jammerRadius: 95, jammerCdJitter: 0.35, nullBlinkPx: 50, slagVacuumRadius: 140, slagArmorGain: 0.08, slagShieldGain: 45 }
  };
}

/**
 * AXIOM 1A: Directional Photon Prism Optical Ricochet.
 * Deflects linear beams/rays cleanly along prism.angle up to maxBounces (3),
 * enabling single-tower behind-the-back Crossfire Pins and Ice-Tomb Refractions.
 */
function resolvePrismBounce(startX, startY, angle, len, baseDmg, elemType, src, chainTrace, crit) {
  if (!G || !G.prisms || G.prisms.length === 0) return 0;
  const cfg = getHarmonicCfg().prismBounce;
  const hitR = cfg.hitRadius || 28;
  const maxB = (cfg.maxBounces || 3) + ((G && G.sector === 'solaris') ? 1 : 0);
  const beamRange = cfg.beamRange || 460;
  const visited = new Set();

  const findNextPrism = (ox, oy, ang, maxLen, minProj) => {
    const dx = Math.cos(ang), dy = Math.sin(ang);
    let best = null, bestProj = Infinity;
    for (const pr of G.prisms) {
      if (!pr || visited.has(pr)) continue;
      const rx = pr.x - ox, ry = pr.y - oy;
      const proj = rx * dx + ry * dy;
      if (proj < minProj || proj > maxLen) continue;
      const perp = Math.abs(rx * dy - ry * dx);
      if (perp <= hitR && proj < bestProj) {
        bestProj = proj;
        best = pr;
      }
    }
    return best;
  };

  let hitPr = findNextPrism(startX, startY, angle, len, 10);
  if (!hitPr) return 0;

  let curDmg = baseDmg;
  let curChain = chainTrace || ['rail'];
  let totalHits = 0;

  for (let b = 1; b <= maxB && hitPr; b++) {
    visited.add(hitPr);
    curDmg *= (cfg.dmgMult || 1.30);
    curChain = (typeof appendChainStep === 'function') ? appendChainStep(curChain, 'prism_bounce') : [...curChain, 'prism_bounce'];

    const bAng = typeof hitPr.angle === 'number' ? hitPr.angle : 0;
    const bdx = Math.cos(bAng), bdy = Math.sin(bAng);
    const nextPr = findNextPrism(hitPr.x, hitPr.y, bAng, beamRange, 18);
    const segLen = nextPr ? Math.hypot(nextPr.x - hitPr.x, nextPr.y - hitPr.y) : beamRange;
    const ex = hitPr.x + bdx * segLen, ey = hitPr.y + bdy * segLen;
    const isCrit = crit || (b >= (cfg.critAfterBounce || 2));

    if (typeof addFx === 'function') addFx('rail', hitPr.x, hitPr.y, ex, ey, 0.34, b >= 2 ? '#fde047' : '#c084fc', 5);
    if (typeof burst === 'function') burst(hitPr.x, hitPr.y, 10, '#c084fc', 110, 0.35, 2.5, true);
    if (typeof addText === 'function') addText(hitPr.x, hitPr.y - 22, '◆ RICOCHET x' + b, '#c084fc', 12);
    if (G.harmonic && G.harmonic.prismBeams) {
      G.harmonic.prismBeams.push({ x1: hitPr.x, y1: hitPr.y, x2: ex, y2: ey, life: 0.42, bounce: b });
    }
    if (G.harmonic) {
      G.harmonic.prismBounceCount = (G.harmonic.prismBounceCount || 0) + 1;
      G.harmonic.motifFreq.prism = (G.harmonic.motifFreq.prism || 0) + 1;
    }

    if (G.enemies) {
      for (const foe of G.enemies) {
        if (foe.dead) continue;
        const rx = foe.x - hitPr.x, ry = foe.y - hitPr.y;
        const proj = rx * bdx + ry * bdy;
        if (proj >= 0 && proj <= segLen && Math.abs(rx * bdy - ry * bdx) <= (foe.r || 12) + 9) {
          totalHits++;
          dealDamage(foe, curDmg, elemType || 'energy', src, {
            crit: isCrit, fromAngle: bAng, isPrismBounce: true, chain: curChain
          });
          if (!foe.dead && (foe.stunT > 0 || foe.freezeT > 0) && typeof triggerFrozenCrystalRefraction === 'function') {
            triggerFrozenCrystalRefraction(foe, curDmg, bAng, src, curChain);
          }
        }
      }
    }

    // Cross-Axiom Bridge: Bounced beam piercing an Ice-Tomb Prism refracts along the reflected vector!
    if (G.corpses && typeof triggerFrozenCrystalRefraction === 'function') {
      for (const cp of G.corpses) {
        if (!cp || !cp.frozenTomb) continue;
        const rx = cp.x - hitPr.x, ry = cp.y - hitPr.y;
        const proj = rx * bdx + ry * bdy;
        if (proj >= 0 && proj <= segLen && Math.abs(rx * bdy - ry * bdx) <= (cp.r || 14) + 8) {
          const tombChain = (typeof appendChainStep === 'function') ? appendChainStep(curChain, 'ice_tomb') : [...curChain, 'ice_tomb'];
          triggerFrozenCrystalRefraction(cp, curDmg, bAng, src, tombChain);
        }
      }
    }

    hitPr = nextPr;
  }

  if (typeof activatePrismCavities === 'function') {
    for (const vp of visited) activatePrismCavities(vp, src);
  }
  if (totalHits > 0 && curChain.length >= 2 && typeof evaluateEmergentNovelty === 'function') {
    evaluateEmergentNovelty(curChain, startX, startY);
  }
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('rail');
  return visited.size;
}

/**
 * AXIOM 1B: Singularity Pen Perimeter Resonance.
 * Explosions detonating inside a 3-Prism Singularity Pen triangle echo across all 3 vertices.
 */
function triggerSingularityPenResonance(x, y, baseDmg, src, chainTrace) {
  if (!G || !G.singularityPens || G.singularityPens.length === 0) return 0;
  if (chainTrace && chainTrace.includes('tri_pen_resonance')) return 0;
  const cfg = getHarmonicCfg().singularityResonance;
  const edgeW = cfg.edgeHitWidth || 26;
  const rDmg = Math.max(25, Math.round((baseDmg || 100) * (cfg.dmgShare || 0.50)));
  const nextChain = (typeof appendChainStep === 'function') ? appendChainStep(chainTrace || ['plasma'], 'tri_pen_resonance') : ['plasma', 'tri_pen_resonance'];
  let hitPens = 0;

  for (const pen of G.singularityPens) {
    if (!pen || !pen.p1 || !pen.p2 || !pen.p3) continue;
    if (typeof isPointInTriangle === 'function' && !isPointInTriangle({ x, y }, pen.p1, pen.p2, pen.p3)) continue;
    hitPens++;
    const edges = [[pen.p1, pen.p2], [pen.p2, pen.p3], [pen.p3, pen.p1]];
    const damaged = new Set();
    for (const [a, b] of edges) {
      if (typeof addFx === 'function') addFx('rail', a.x, a.y, b.x, b.y, 0.38, '#38bdf8', 4.5);
      if (G.harmonic && G.harmonic.prismBeams) {
        G.harmonic.prismBeams.push({ x1: a.x, y1: a.y, x2: b.x, y2: b.y, life: 0.45, bounce: 2 });
      }
      if (G.enemies && typeof distToSeg === 'function') {
        for (const foe of G.enemies) {
          if (foe.dead || damaged.has(foe)) continue;
          if (distToSeg(foe.x, foe.y, a.x, a.y, b.x, b.y) <= edgeW + (foe.r || 12)) {
            damaged.add(foe);
            dealDamage(foe, rDmg, 'energy', src, { crit: true, isReaction: true, isNoveltyEvaluated: true, chain: nextChain });
          }
        }
      }
    }
    if (typeof addText === 'function') addText(pen.cx, pen.cy - 18, '△ TRI-PEN RESONANCE!', '#38bdf8', 14);
  }
  if (hitPens > 0) {
    if (G.harmonic) {
      G.harmonic.triPenCount = (G.harmonic.triPenCount || 0) + hitPens;
      G.harmonic.motifFreq.prism = (G.harmonic.motifFreq.prism || 0) + 1;
    }
    if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(nextChain, x, y);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('fusion');
  }
  return hitPens;
}

/**
 * AXIOM 2A: Shockwave Debris Magnetization.
 * Turns idle Overkill Debris near explosions or Chords into high-velocity kinetic projectiles.
 */
function magnetizeDebrisFromShockwave(x, y, src, chainTrace) {
  if (!G || !G.debris || G.debris.length === 0 || !G.enemies || G.enemies.length === 0) return 0;
  const cfg = getHarmonicCfg().debrisMagnet;
  const trigR = cfg.triggerRadius || 100;
  const seekR = (cfg.seekRadius || 165) * ((G && G.sector === 'magnetar') ? 1.35 : 1.0);
  const dmg = cfg.dmgPerPiece || 45;
  const maxPieces = cfg.maxPiecesPerBlast || 6;
  const nextChain = (typeof appendChainStep === 'function') ? appendChainStep(chainTrace || ['blast'], 'debris_barrage') : ['blast', 'debris_barrage'];
  let fired = 0;

  for (let i = G.debris.length - 1; i >= 0 && fired < maxPieces; i--) {
    const d = G.debris[i];
    if (!d) continue;
    if (Math.hypot(d.x - x, d.y - y) > trigR) continue;
    let target = null, bd = seekR * seekR;
    for (const foe of G.enemies) {
      if (foe.dead) continue;
      const dist2 = (foe.x - d.x) ** 2 + (foe.y - d.y) ** 2;
      if (dist2 <= bd) { bd = dist2; target = foe; }
    }
    if (!target) continue;
    G.debris.splice(i, 1);
    fired++;
    const ang = Math.atan2(target.y - d.y, target.x - d.x);
    if (target.shield > 0) {
      target.shield = Math.max(0, target.shield - Math.round(dmg * (cfg.shieldShredBonus || 0.50)));
    }
    if (G.harmonic && G.harmonic.debrisStreaks) {
      G.harmonic.debrisStreaks.push({ x1: d.x, y1: d.y, x2: target.x, y2: target.y, life: 0.30, color: d.color || '#f59e0b' });
    }
    if (typeof addFx === 'function') addFx('tracer', d.x, d.y, target.x, target.y, 0.14, '#f59e0b', 2.5);
    dealDamage(target, dmg, 'phys', src, { isReaction: true, isDebrisShot: true, isImpulse: true, isNoveltyEvaluated: true, fromAngle: ang, chain: nextChain });
    if (!target.dead && typeof resolveKineticCollision === 'function') {
      resolveKineticCollision(target, cfg.impulse || 14, src, nextChain);
    }
  }

  if (fired > 0) {
    if (G.harmonic) {
      G.harmonic.debrisShotCount = (G.harmonic.debrisShotCount || 0) + fired;
      G.harmonic.motifFreq.debris = (G.harmonic.motifFreq.debris || 0) + 1;
    }
    if (typeof addText === 'function') addText(x, y - 22, '⚙ DEBRIS BARRAGE x' + fired, '#f59e0b', 12);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shatter');
    if (nextChain.length >= 2 && typeof evaluateEmergentNovelty === 'function') {
      evaluateEmergentNovelty(nextChain, x, y);
    }
  }
  return fired;
}

/**
 * AXIOM 2B: Concave Crater & Tectonic Chasm Shaped-Charge Amplification.
 */
function amplifyCraterExplosion(x, y, baseRadius) {
  if (!G) return { radius: baseRadius, amplified: false, chainTag: null };
  const cfg = getHarmonicCfg().craterEcho;
  const matchR = cfg.matchRadius || 72;
  const nearCrater = (G.craters && G.craters.some(c => Math.hypot(c.x - x, c.y - y) <= matchR)) ||
    (G.tectonicChasms && G.tectonicChasms.some(tc => Math.hypot(tc.x - x, tc.y - y) <= (tc.r || 45) + matchR * 0.5));
  if (!nearCrater) return { radius: baseRadius, amplified: false, chainTag: null };

  if (typeof spawnOverkillDebris === 'function') {
    spawnOverkillDebris(x, y, '#fb923c', 10);
  }
  if (G.harmonic) {
    G.harmonic.craterEchoCount = (G.harmonic.craterEchoCount || 0) + 1;
    G.harmonic.motifFreq.debris = (G.harmonic.motifFreq.debris || 0) + 1;
  }
  if (typeof addText === 'function') addText(x, y - 30, '◈ CRATER SHAPED-CHARGE!', '#fb923c', 13);
  return {
    radius: Math.round((baseRadius || 60) * (1 + (cfg.splashRadiusBonus || 0.35))),
    amplified: true,
    chainTag: 'crater_echo'
  };
}

/**
 * AXIOM 3: Synchronous Harmonic Chord Volley.
 * When >= 2 distinct tower archetypes hit the same enemy within 0.18s, strips stealth/burrows,
 * shatters shields (+40%), and clusters micro-units toward the epicenter.
 */
function processSynchronousChord(e, src, dmg, opts) {
  if (!G || !e || e.dead || !src || typeof src !== 'object' || !src.type) return dmg;
  const cfg = getHarmonicCfg().chordVolley;
  const now = typeof G.time === 'number' ? G.time : 0;
  const arch = src.type;

  if (e._lastChordHit && typeof e._lastChordHit.time === 'number' && e._lastChordHit.arch !== arch && (now - e._lastChordHit.time) <= (cfg.windowSec || 0.18)) {
    const choirCfg = getHarmonicCfg().choir;
    const jammer = e.isJammer ? e : (G.enemies ? G.enemies.find(f => !f.dead && f !== e && f.isJammer && Math.hypot(f.x - e.x, f.y - e.y) <= (choirCfg.jammerRadius || 95)) : null);
    if (jammer) {
      src.cd = (src.cd || 0) + (choirCfg.jammerCdJitter || 0.35);
      e._lastChordHit = null;
      if (G.harmonic && G.harmonic.motifFreq) G.harmonic.motifFreq.chord = (G.harmonic.motifFreq.chord || 0) + 1;
      if (typeof burst === 'function') burst(jammer.x, jammer.y, 10, '#f43f5e', 95, 0.35, 2.5, true);
      if (typeof addText === 'function') addText(e.x, e.y - (e.r || 14) - 24, '∿ CHORD JAMMED!', '#f43f5e', 12);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('emp');
      return dmg;
    }

    const chordR = cfg.radius || 80;
    const pullPx = cfg.pullPx || 16;
    if (e.shield > 0) {
      e.shield = Math.max(0, e.shield - Math.round(dmg * (cfg.shieldShatterMult || 0.40)));
    }
    if (G.enemies) {
      for (const foe of G.enemies) {
        if (foe.dead) continue;
        const dFoe = Math.hypot(foe.x - e.x, foe.y - e.y);
        if (dFoe <= chordR) {
          foe.revealT = Math.max(foe.revealT || 0, cfg.revealDur || 4.0);
          foe.burrowed = false;
          foe.subterranean = false;
          if (foe !== e && dFoe > 4 && !foe.isAnchor && foe.type !== 'boss' && (foe.mass || 1) < 3.0) {
            if (typeof foe.d === 'number' && typeof e.d === 'number' && (foe.pathId || 0) === (e.pathId || 0)) {
              const stepD = Math.min(pullPx, Math.abs(e.d - foe.d));
              foe.d += (e.d > foe.d ? stepD : -stepD);
              if (typeof posAt === 'function' && foe.d > 0) {
                const np = posAt(foe.d, foe.seg || 0, foe.pathId || 0);
                foe.seg = np.seg;
                foe.x = np.x - Math.sin(np.ang) * (foe.off || 0);
                foe.y = np.y + Math.cos(np.ang) * (foe.off || 0);
              }
            } else {
              foe.x += ((e.x - foe.x) / dFoe) * Math.min(pullPx, dFoe);
              foe.y += ((e.y - foe.y) / dFoe) * Math.min(pullPx, dFoe);
            }
          }
        }
      }
    }

    if (opts) opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [arch], 'chord_volley') : [arch, 'chord_volley'];
    if (G.harmonic) {
      G.harmonic.chordCount = (G.harmonic.chordCount || 0) + 1;
      G.harmonic.motifFreq.chord = (G.harmonic.motifFreq.chord || 0) + 1;
      if (G.harmonic.chordRings) {
        G.harmonic.chordRings.push({ x: e.x, y: e.y, r: 8, maxR: chordR, life: 0.42, maxLife: 0.42 });
      }
    }
    if (typeof burst === 'function') burst(e.x, e.y, 12, '#22d3ee', 110, 0.4, 2.8, true);
    if (typeof addText === 'function') addText(e.x, e.y - (e.r || 14) - 26, '♪ HARMONIC CHORD!', '#22d3ee', 13);
    if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('fusion');

    magnetizeDebrisFromShockwave(e.x, e.y, src, opts ? opts.chain : ['chord_volley']);
    e._lastChordHit = null;
    return dmg;
  }

  e._lastChordHit = { arch, time: now, src };
  return dmg;
}

/**
 * The Dissonance Choir AI: Deploys counter-predators if Prism, Chord, or Debris motifs dominate.
 */
function analyzeDissonanceChoir(wave) {
  if (!G || !G.harmonic) return [];
  const cfg = getHarmonicCfg().choir;
  const masterworks = ((G.topology && G.topology.crossAxiomCount) || 0) + (G.harmonic.apexMasterworkCount || 0);
  const unlocked = (wave >= (cfg.unlockWave || 5)) ||
    (wave >= (cfg.earlyUnlockWave || 3) && masterworks >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.harmonic.choirThreats = [];
    return [];
  }

  const freq = G.harmonic.motifFreq || {};
  const trig = cfg.triggerCount || 2;
  const cap = Math.min(4, 1 + Math.floor(wave / 4));
  const picks = [];
  const names = [];

  if ((freq.prism || 0) >= trig) { picks.push('null_prism_walker'); names.push('NULLIFIER'); }
  if ((freq.chord || 0) >= trig) { picks.push('resonance_jammer'); names.push('JAMMER'); }
  if ((freq.debris || 0) >= trig) { picks.push('slag_magnet_juggernaut'); names.push('SLAG-JUGG'); }

  G.harmonic.choirThreats = names;
  if (picks.length === 0) return [];
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

/**
 * Per-frame updater for 27.0 Resonant Ricochet & Slag-Magnet Juggernaut vacuum.
 */
function updateHarmonicSystems(dt) {
  if (!G || !G.harmonic) return;
  const h = G.harmonic;
  const cfg = getHarmonicCfg().choir;

  // Slag-Magnet Juggernauts vacuum idle debris off the path into Slag Armor
  if (G.enemies && G.enemies.length > 0 && G.debris && G.debris.length > 0) {
    const vacR = cfg.slagVacuumRadius || 140;
    const armorGain = cfg.slagArmorGain || 0.08;
    const shieldGain = cfg.slagShieldGain || 45;
    for (const e of G.enemies) {
      if (e.dead || !e.isSlagMagnet) continue;
      let absorbed = 0;
      for (let i = G.debris.length - 1; i >= 0 && absorbed < 2; i--) {
        const d = G.debris[i];
        if (Math.hypot(d.x - e.x, d.y - e.y) <= vacR) {
          G.debris.splice(i, 1);
          absorbed++;
          e.armor = Math.min(0.85, (e.armor || 0.40) + armorGain);
          e.maxShield = Math.max(e.maxShield || 0, (e.maxShield || 0) + shieldGain);
          e.shield = Math.min(e.maxShield, (e.shield || 0) + shieldGain);
          if (h.debrisStreaks) h.debrisStreaks.push({ x1: d.x, y1: d.y, x2: e.x, y2: e.y, life: 0.35, color: '#f43f5e' });
        }
      }
      if (absorbed > 0 && typeof addText === 'function') {
        addText(e.x, e.y - (e.r || 20) - 20, '⚙ SLAG ARMOR +' + absorbed, '#f43f5e', 12);
      }
    }
  }

  const decayArr = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decayArr(h.prismBeams);
  decayArr(h.chordRings);
  decayArr(h.debrisStreaks);
}

/* ============================================================
   29.0 THE CHRONO-FLUX & PHASE SYMBIOSIS ENGINE FUNCTIONS
   ============================================================ */

function getSymbiosisCfg() {
  return (typeof CHRONO_SYMBIOSIS_CONFIG !== 'undefined') ? CHRONO_SYMBIOSIS_CONFIG : {
    slipstream: { duration: 2.6, maxActive: 14, width: 28, projVelMult: 1.40, dmgBoostMult: 1.15, pierceBonus: 1, dragRatio: 0.20, leechSpeedMult: 2.0 },
    polarity: { poleDuration: 2.4, snapRadius: 115, snapCooldown: 0.9, midSlamDmg: 95, pullRatio: 0.42, repulsorJumpPx: 42 },
    relayImprint: { duration: 4.5, radiusTiles: 2.2, mechBuffDuration: 6.0, mechVulcanBonus: 14, mechBladeBonus: 120 },
    cascade: { windowSec: 4.0, maxTier: 5, frenzyRateBoost: 0.12, overclockCdCut: 0.25, mechBatteryGain: 15, omegaGoldBonus: 45 },
    waveCollision: { duration: 16.0, bountyMult: 2.0 },
    syndicate: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2, shieldGain: 80, catalystRewardCores: 2 }
  };
}

function pointToSegDist29(px, py, x1, y1, x2, y2) {
  const vx = x2 - x1, vy = y2 - y1;
  const lenSq = vx * vx + vy * vy;
  if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1);
  const t = clamp(((px - x1) * vx + (py - y1) * vy) / lenSq, 0, 1);
  return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
}

function recordFluxSlipstream(x1, y1, x2, y2, color) {
  if (!G || !G.symbiosis) return null;
  const cfg = getSymbiosisCfg().slipstream;
  const list = G.symbiosis.slipstreams || (G.symbiosis.slipstreams = []);
  const ss = { x1, y1, x2, y2, life: cfg.duration || 2.6, maxLife: cfg.duration || 2.6, color: color || '#38bdf8' };
  list.push(ss);
  if (list.length > (cfg.maxActive || 14)) list.shift();
  return ss;
}

function isInFluxSlipstream(px, py) {
  if (!G || !G.symbiosis || !G.symbiosis.slipstreams) return false;
  const w = getSymbiosisCfg().slipstream.width || 28;
  for (const ss of G.symbiosis.slipstreams) {
    if (ss && ss.life > 0 && pointToSegDist29(px, py, ss.x1, ss.y1, ss.x2, ss.y2) <= w) return true;
  }
  return false;
}

function checkSlipstreamBoost(actorObj, x1, y1, x2, y2) {
  if (!actorObj || !G || !G.symbiosis || !G.symbiosis.slipstreams || G.symbiosis.slipstreams.length === 0) return actorObj;
  const cfg = getSymbiosisCfg().slipstream;
  const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5;
  if (isInFluxSlipstream(mx, my) || isInFluxSlipstream(x1, y1) || isInFluxSlipstream(x2, y2)) {
    actorObj.slipstreamBoosted = true;
    actorObj.speedMult = (actorObj.speedMult || 1) * (cfg.projVelMult || 1.40);
    actorObj.dmg = Math.round((actorObj.dmg || 0) * (cfg.dmgBoostMult || 1.15));
    actorObj.pierceBonus = (actorObj.pierceBonus || 0) + (cfg.pierceBonus || 1);
    actorObj.chain = (typeof appendChainStep === 'function') ? appendChainStep(actorObj.chain || [], 'flux_slipstream') : ['flux_slipstream'];
    G.symbiosis.slipstreamBoostCount = (G.symbiosis.slipstreamBoostCount || 0) + 1;
    G.symbiosis.motifFreq.slipstream = (G.symbiosis.motifFreq.slipstream || 0) + 1;
  }
  return actorObj;
}

function processPolarityTether(e, type, src, opts) {
  if (!G || !G.symbiosis || !e || e.dead) return null;
  const cfg = getSymbiosisCfg().polarity;
  let newPole = null;
  if (type === 'plasma' || (src && src.type === 'plasma') || e.thermiteT > 0) newPole = 'pos';
  else if (type === 'cryo' || type === 'energy' || (src && (src.type === 'cryo' || src.type === 'tesla'))) newPole = 'neg';
  if (!newPole) return null;

  const now = G.time || 0;
  e.pole = newPole;
  e.poleT = cfg.poleDuration || 2.4;
  if (now - (e.lastPolaritySnapT || -9) < (cfg.snapCooldown || 0.9)) return null;

  const rMax = cfg.snapRadius || 115;

  // Quantum Syndicate: Flux Anchor reverses Polarity into an Explosive Repulsor Push!
  if (e.isFluxAnchor && G.enemies) {
    e.lastPolaritySnapT = now;
    const jump = cfg.repulsorJumpPx || 42;
    let pushed = 0;
    for (const o of G.enemies) {
      if (o.dead || o === e || Math.hypot(o.x - e.x, o.y - e.y) > rMax) continue;
      if (typeof o.d === 'number') {
        const pLen = o.pathId === 1 && typeof PLEN_BREACH !== 'undefined' ? PLEN_BREACH : (typeof PLEN !== 'undefined' ? PLEN : 9999);
        o.d = Math.min(pLen - 12, o.d + jump);
      }
      pushed++;
      G.symbiosis.tetherArcs.push({ x1: e.x, y1: e.y, x2: o.x, y2: o.y, mx: o.x, my: o.y, life: 0.45, maxLife: 0.45, inverted: true });
    }
    if (pushed > 0 && typeof addText === 'function') addText(e.x, e.y - 26, 'FLUX REPULSOR!', '#fb7185', 13);
    return { inverted: true, pushed };
  }

  // Seek closest opposite-pole living target
  let partner = null, bestDist = rMax + 1;
  const opp = newPole === 'pos' ? 'neg' : 'pos';
  if (G.enemies) {
    for (const o of G.enemies) {
      if (o.dead || o === e || o.pole !== opp || !(o.poleT > 0) || o.isFluxAnchor) continue;
      if (now - (o.lastPolaritySnapT || -9) < (cfg.snapCooldown || 0.9)) continue;
      const d = Math.hypot(o.x - e.x, o.y - e.y);
      if (d <= rMax && d < bestDist) {
        bestDist = d;
        partner = o;
      }
    }
  }
  if (!partner) return null;

  e.pole = null; e.poleT = 0;
  partner.pole = null; partner.poleT = 0;
  e.lastPolaritySnapT = now;
  partner.lastPolaritySnapT = now;

  const mx = (e.x + partner.x) * 0.5;
  const my = (e.y + partner.y) * 0.5;
  const pull = cfg.pullRatio || 0.42;

  if (typeof e.d === 'number' && typeof partner.d === 'number' && e.pathId === partner.pathId && !e.isAnchor && !partner.isAnchor) {
    const midD = (e.d + partner.d) * 0.5;
    e.d += (midD - e.d) * pull;
    partner.d += (midD - partner.d) * pull;
  }
  e.x += (mx - e.x) * pull; e.y += (my - e.y) * pull;
  partner.x += (mx - partner.x) * pull; partner.y += (my - partner.y) * pull;

  G.symbiosis.polaritySnapCount = (G.symbiosis.polaritySnapCount || 0) + 1;
  G.symbiosis.motifFreq.polarity = (G.symbiosis.motifFreq.polarity || 0) + 1;
  G.symbiosis.tetherArcs.push({ x1: e.x, y1: e.y, x2: partner.x, y2: partner.y, mx, my, life: 0.48, maxLife: 0.48, inverted: false });

  if (typeof burst === 'function') burst(mx, my, 14, '#c084fc', 110, 0.38, 3, true);
  if (typeof addRing === 'function') addRing(mx, my, 6, 48, 0.35, '#a855f7', 2.5);
  if (typeof addText === 'function') addText(mx, my - 22, '⚡ POLARITY SNAP!', '#e879f9', 13);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('shockwave');

  let chain = (opts && opts.chain) ? opts.chain.slice() : [newPole === 'pos' ? 'plasma' : 'cryo'];
  chain = (typeof appendChainStep === 'function') ? appendChainStep(chain, 'polarity_tether') : chain.concat(['polarity_tether']);

  // Interlock with 25.0 Kinetic Bowling & 27.0 Crater Echo & 29.0 Hazard Reverberation
  if (typeof amplifyCraterExplosion === 'function') {
    const amp = amplifyCraterExplosion(mx, my, 50);
    if (amp && amp.amplified && amp.chainTag) chain = appendChainStep(chain, amp.chainTag);
  }
  if (typeof triggerHazardReverberation === 'function') {
    const hazRes = triggerHazardReverberation(mx, my, chain);
    if (hazRes && hazRes.chain) chain = hazRes.chain;
  }
  if (typeof resolveKineticCollision === 'function' && !e.isAnchor) {
    resolveKineticCollision(e, 14, chain);
  }

  const slamDmg = cfg.midSlamDmg || 95;
  dealDamage(e, slamDmg, 'phys', src, { noPolarity: true, isReaction: true, isNoveltyEvaluated: true, chain });
  dealDamage(partner, slamDmg, 'phys', src, { noPolarity: true, isReaction: true, isNoveltyEvaluated: true, chain });

  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(chain, mx, my);
  return { partner, mx, my, chain };
}

function imprintRelayElement(x, y, elemType, src) {
  if (!G || !G.symbiosis || !G.towers || !elemType) return null;
  const cfg = getSymbiosisCfg().relayImprint;
  const rPx = (cfg.radiusTiles || 2.2) * (typeof TILE !== 'undefined' ? TILE : 56);
  let touched = null;
  for (const tw of G.towers) {
    if (!tw || tw.type !== 'relay' || tw.empT > 0) continue;
    if (Math.hypot(tw.x - x, tw.y - y) <= rPx) {
      if (tw.imprintedElem !== elemType) {
        G.symbiosis.relayImprintCount = (G.symbiosis.relayImprintCount || 0) + 1;
        G.symbiosis.motifFreq.relay = (G.symbiosis.motifFreq.relay || 0) + 1;
      }
      tw.imprintedElem = elemType;
      tw.imprintT = cfg.duration || 4.5;
      touched = tw;
    }
  }
  return touched;
}

function triggerHazardReverberation(x, y, chain) {
  if (!G || !G.fuelCells || !G.symbiosis) return null;
  for (const fc of G.fuelCells) {
    if (!fc || fc.dead || fc.reverberated) continue;
    if (Math.hypot((fc.x || 0) - x, (fc.y || 0) - y) <= 68) {
      fc.reverberated = true;
      G.symbiosis.hazardEchoCount = (G.symbiosis.hazardEchoCount || 0) + 1;
      const nextChain = (typeof appendChainStep === 'function') ? appendChainStep(chain || ['emergent'], 'hazard_echo') : ['hazard_echo'];
      if (typeof addRing === 'function') addRing(fc.x, fc.y, 8, 95, 0.4, fc.color || '#f97316', 3.5);
      if (typeof burst === 'function') burst(fc.x, fc.y, 16, fc.color || '#f97316', 140, 0.4, 3, true);
      if (typeof addText === 'function') addText(fc.x, fc.y - 24, '★ HAZARD ECHO! ★', fc.color || '#fbbf24', 13);
      if (G.enemies) {
        for (const foe of G.enemies) {
          if (!foe.dead && Math.hypot(foe.x - fc.x, foe.y - fc.y) <= 95 + (foe.r || 12)) {
            dealDamage(foe, 110, fc.type === 'cryo_tank' ? 'cryo' : 'plasma', null, { noPolarity: true, isReaction: true, isNoveltyEvaluated: true, chain: nextChain });
          }
        }
      }
      return { fc, chain: nextChain };
    }
  }
  return null;
}

function advanceCascadeFrenzy(chainClean, x, y) {
  if (!G || !G.symbiosis) return 0;
  const sy = G.symbiosis;
  const cfg = getSymbiosisCfg().cascade;
  sy.cascadeCount = (sy.cascadeCount || 0) + 1;
  sy.cascadeTimer = cfg.windowSec || 4.0;

  let nextTier = 1;
  if (sy.cascadeCount >= 8) nextTier = 5;
  else if (sy.cascadeCount >= 5) nextTier = 4;
  else if (sy.cascadeCount >= 3) nextTier = 3;
  else if (sy.cascadeCount >= 2) nextTier = 2;

  const prevTier = sy.cascadeTier || 0;
  sy.cascadeTier = nextTier;
  if (nextTier > (sy.maxCascadeReached || 0)) sy.maxCascadeReached = nextTier;

  if (nextTier > prevTier) {
    if (nextTier === 3 && G.towers) {
      for (const tw of G.towers) {
        if (tw.cd > 0) tw.cd *= (1 - (cfg.overclockCdCut || 0.25));
      }
      if (G.mech) G.mech.battery = Math.min(100, (G.mech.battery || 0) + (cfg.mechBatteryGain || 15));
      if (typeof addText === 'function') addText(x || 480, (y || 250) - 36, '⚡ CASCADE x3 OVERCLOCK!', '#38bdf8', 14);
    } else if (nextTier === 5) {
      const wcMult = sy.waveCollisionActive ? (getSymbiosisCfg().waveCollision.bountyMult || 2.0) : 1.0;
      const bonusG = Math.round((cfg.omegaGoldBonus || 45) * wcMult);
      G.gold = (G.gold || 0) + bonusG;
      sy.cascadeGoldEarned = (sy.cascadeGoldEarned || 0) + bonusG;
      if (!sy.omegaCoreAwardedThisWave && typeof addCores === 'function') {
        sy.omegaCoreAwardedThisWave = true;
        addCores(1);
      }
      if (typeof addText === 'function') addText(x || 480, (y || 250) - 40, '★ OMEGA CASCADE x5 +' + bonusG + 'G! ★', '#fde047', 15);
      if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('streak');
    }
  }
  return sy.cascadeTier;
}

function analyzeQuantumSyndicate(wave) {
  if (!G || !G.symbiosis) return [];
  const cfg = getSymbiosisCfg().syndicate;
  const masterworks = ((G.topology && G.topology.crossAxiomCount) || 0) + ((G.harmonic && G.harmonic.apexMasterworkCount) || 0);
  const unlocked = (wave >= (cfg.unlockWave || 5)) ||
    (wave >= (cfg.earlyUnlockWave || 3) && masterworks >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.symbiosis.syndicateThreats = [];
    return [];
  }

  const freq = G.symbiosis.motifFreq || {};
  const trig = cfg.triggerCount || 2;
  const cap = Math.min(4, 1 + Math.floor(wave / 4));
  const picks = [];
  const names = [];

  if ((freq.polarity || 0) >= trig) { picks.push('flux_anchor'); names.push('FLUX-ANCHOR'); }
  if ((freq.slipstream || 0) >= trig || (freq.relay || 0) >= trig) { picks.push('echo_leech'); names.push('ECHO-LEECH'); }

  G.symbiosis.syndicateThreats = names;
  if (picks.length === 0) return [];
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateSymbiosisSystems(dt) {
  if (!G || !G.symbiosis) return;
  const sy = G.symbiosis;
  const cfg = getSymbiosisCfg();

  // Decay Cascade Timer
  if (sy.cascadeTimer > 0) {
    sy.cascadeTimer -= dt;
    if (sy.cascadeTimer <= 0) {
      sy.cascadeTimer = 0;
      sy.cascadeTier = 0;
      sy.cascadeCount = 0;
    }
  }

  // Decay Wave Collision Timer
  if (sy.waveCollisionT > 0) {
    sy.waveCollisionT -= dt;
    if (sy.waveCollisionT <= 0) {
      sy.waveCollisionT = 0;
      sy.waveCollisionActive = false;
    }
  }

  // Decay Relay Imprints & Let Echo-Leech Siphon Nearby Imprints into Barriers
  const radPx = (cfg.relayImprint.radiusTiles || 2.2) * (typeof TILE !== 'undefined' ? TILE : 56);
  if (G.towers) {
    for (const tw of G.towers) {
      if (tw && tw.imprintT > 0) {
        tw.imprintT -= dt;
        if (tw.imprintT <= 0) { tw.imprintT = 0; tw.imprintedElem = null; }
      }
      if (tw && tw.type === 'relay' && tw.imprintedElem && G.enemies) {
        for (const e of G.enemies) {
          if (e.dead || !e.isEchoLeech || e.immuneElem) continue;
          if (Math.hypot(e.x - tw.x, e.y - tw.y) <= radPx) {
            e.immuneElem = tw.imprintedElem;
            tw.imprintedElem = null;
            tw.imprintT = 0;
            e.maxShield = Math.max(e.maxShield || 0, cfg.syndicate.shieldGain || 80);
            e.shield = Math.min(e.maxShield, (e.shield || 0) + (cfg.syndicate.shieldGain || 80));
            if (typeof addText === 'function') addText(e.x, e.y - 24, 'RELAY SIPHONED!', '#38bdf8', 12);
            break;
          }
        }
      }
    }
  }

  const decayList = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decayList(sy.slipstreams);
  decayList(sy.tetherArcs);
}

/* ============================================================
   30.0 THE ALCHEMICAL AIRBURST & PHASE CONTAGION ENGINE FUNCTIONS
   ============================================================ */

function getAlchemicalCfg() {
  return (typeof ALCHEMICAL_AIRBURST_CONFIG !== 'undefined') ? ALCHEMICAL_AIRBURST_CONFIG : {
    airburst: { fragCount: 3, fragSpreadRad: 0.36, fragDmgRatio: 0.42, fragDistPx: 145 },
    heatSiphon: { radiusTiles: 1.8, minTowerHeat: 55, steamDuration: 3.5, steamShredBonus: 0.18 },
    beacon: { duration: 2.5, homingRadiusTiles: 3.5, minDebuffs: 2, bonusDmgMult: 1.18 },
    contagion: { minStatuses: 4, radiusPx: 95, spreadCount: 3, implosionDmg: 120, cdCutSec: 1.0, cooldownSec: 1.8 },
    phaseRift: { duration: 8.0, radiusPx: 36, triggerEraCount: 3, dupDmgRatio: 0.45 },
    weavers: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2, absorberRadius: 100, absorberHeal: 95, hijackBlinkPx: 85, heraldMortarCd: 6.5, heraldJackpotCores: 2 }
  };
}

function isInSteamPocket(px, py) {
  if (!G || !G.alchemical || !G.alchemical.steamPockets) return false;
  for (const sp of G.alchemical.steamPockets) {
    if (sp && sp.life > 0 && Math.hypot(px - sp.x, py - sp.y) <= (sp.r || 48)) return true;
  }
  return false;
}

function countEnemyStatuses(e) {
  if (!e) return 0;
  let cnt = 0;
  if (e.slowT > 0 || e.freezeT > 0 || e.stunT > 0) cnt++;
  if (e.shred > 0) cnt++;
  if (e.thermiteT > 0 || e.bleedT > 0) cnt++;
  if (e.brittleT > 0) cnt++;
  if (e.acidT > 0) cnt++;
  if (e.pole) cnt++;
  return cnt;
}

function triggerAirburstSplits(cx, cy, radiusPx, triggerType, src) {
  if (!G || !G.proj || !G.alchemical || G.proj.length === 0) return 0;
  const cfg = getAlchemicalCfg().airburst;
  const count = cfg.fragCount || 3;
  const spread = cfg.fragSpreadRad || 0.36;
  const ratio = cfg.fragDmgRatio || 0.42;
  const fDist = cfg.fragDistPx || 145;
  let splits = 0;

  for (let i = G.proj.length - 1; i >= 0; i--) {
    const p = G.proj[i];
    if (!p || p.isAirburstFrag || p.type === 'singularity_orb' || p.isPrismFragment) continue;
    if (Math.hypot((p.x || 0) - cx, (p.y || 0) - cy) <= radiusPx) {
      const baseAng = Math.atan2((p.ty || p.y) - p.y, (p.tx || p.x) - p.x);
      const baseChain = (typeof appendChainStep === 'function') ? appendChainStep(p.chain || ['plasma'], 'cryo_airburst') : ['plasma', 'cryo_airburst'];
      G.proj.splice(i, 1);
      for (let k = 0; k < count; k++) {
        const ang = baseAng + (k - (count - 1) / 2) * spread;
        G.proj.push({
          x: p.x, y: p.y,
          tx: p.x + Math.cos(ang) * fDist,
          ty: p.y + Math.sin(ang) * fDist,
          dmg: Math.max(8, Math.round((p.dmg || 45) * ratio)),
          splash: Math.max(28, (p.splash || 55) * 0.65),
          shred: (p.shred || 0.15) + 0.08,
          src: p.src || src,
          trail: 0,
          cryoInfused: true,
          isAirburstFrag: true,
          speedMult: (p.speedMult || 1.0) * 1.25,
          chain: baseChain.slice()
        });
      }
      splits++;
      G.alchemical.airburstCount = (G.alchemical.airburstCount || 0) + 1;
      if (typeof burst === 'function') burst(p.x, p.y, 12, '#67e8f9', 110, 0.35, 3, true);
      if (typeof addText === 'function') addText(p.x, p.y - 18, '❄ CRYO-SHRAPNEL AIRBURST!', '#67e8f9', 13);
      if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(baseChain, p.x, p.y);
    }
  }
  return splits;
}

function reflectMortarsFromShockwave(cx, cy, radiusPx, src) {
  if (!G || !G.incomingMortars || !G.alchemical || G.incomingMortars.length === 0) return 0;
  let reflected = 0;
  for (const m of G.incomingMortars) {
    if (!m || m.reflected) continue;
    if (Math.hypot((m.x || 0) - cx, (m.y || 0) - cy) <= (radiusPx || 65) + 28) {
      m.reflected = true;
      if (m.isHeraldMortar) m.isHeraldReflect = true;
      let targetX = m.originX || (cx + 120), targetY = m.originY || cy;
      if (G.enemies && G.enemies.length > 0) {
        const foe = G.enemies.find(e => !e.dead);
        if (foe) { targetX = foe.x; targetY = foe.y; }
      }
      m.sx = m.x; m.sy = m.y;
      m.tx = targetX; m.ty = targetY;
      m.progress = 0;
      m.speed = 1.35;
      m.damage = Math.round((m.damage || 200) * 2.0);
      reflected++;
      G.alchemical.mortarMirrorCount = (G.alchemical.mortarMirrorCount || 0) + 1;
      if (typeof addText === 'function') addText(m.x, m.y - 20, '🛡 KINETIC MORTAR MIRROR 2x!', '#38bdf8', 13);
      if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty([src && src.type ? src.type : 'blast', 'mortar_mirror'], m.x, m.y);
    }
  }
  return reflected;
}

function processCryoHeatSiphon(cryoTower) {
  if (!G || !G.towers || !G.alchemical || !cryoTower) return null;
  const cfg = getAlchemicalCfg().heatSiphon;
  const radPx = (cfg.radiusTiles || 1.8) * (typeof TILE !== 'undefined' ? TILE : 56);
  const minH = cfg.minTowerHeat || 55;
  let siphoned = null;

  for (const tw of G.towers) {
    if (!tw || tw === cryoTower || tw.type === 'relay' || tw.type === 'cryo') continue;
    if ((tw.siphonSuppressedT || 0) > 0) continue;
    if ((tw.heat || 0) >= minH && Math.hypot(tw.x - cryoTower.x, tw.y - cryoTower.y) <= radPx) {
      tw.heat = Math.round(tw.heat * 0.5);
      cryoTower.cd = (cryoTower.cd || 0) * 0.85;
      const sx = (cryoTower.x + tw.x) * 0.5;
      const sy = (cryoTower.y + tw.y) * 0.5;
      G.alchemical.steamPockets.push({ x: sx, y: sy, r: 52, life: cfg.steamDuration || 3.5, maxLife: cfg.steamDuration || 3.5 });
      G.alchemical.siphonCount = (G.alchemical.siphonCount || 0) + 1;
      G.alchemical.motifFreq.siphon = (G.alchemical.motifFreq.siphon || 0) + 1;
      siphoned = tw;
      if (typeof burst === 'function') burst(sx, sy, 10, '#e0f2fe', 90, 0.35, 2.5, true);
      if (typeof addText === 'function') addText(sx, sy - 18, '♨ HEAT SIPHON STEAM!', '#7dd3fc', 12);
      if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['cryo', tw.type || 'tower', 'heat_siphon'], sx, sy);
      break;
    }
  }
  return siphoned;
}

function triggerPhaseBeacon(e, src, opts) {
  if (!G || !G.alchemical || !e || e.dead) return false;
  const cfg = getAlchemicalCfg().beacon;
  if (countEnemyStatuses(e) < (cfg.minDebuffs || 2)) return false;
  if (e.beaconT > 0.5) return false;

  e.beaconT = cfg.duration || 2.5;
  G.alchemical.beaconCount = (G.alchemical.beaconCount || 0) + 1;
  G.alchemical.motifFreq.beacon = (G.alchemical.motifFreq.beacon || 0) + 1;
  if (typeof addText === 'function') addText(e.x, e.y - 26, '✦ PHASE BEACON LOCK!', '#fbbf24', 12);
  if (typeof evaluateEmergentNovelty === 'function') {
    const ch = (opts && opts.chain) ? appendChainStep(opts.chain, 'phase_beacon') : [src && src.type ? src.type : 'crit', 'phase_beacon'];
    evaluateEmergentNovelty(ch, e.x, e.y);
  }
  return true;
}

function checkStatusCriticalMeltdown(e, src, opts) {
  if (!G || !G.alchemical || !e || e.dead || e.isNullAbsorber) return null;
  const cfg = getAlchemicalCfg().contagion;
  const now = G.time || 0;
  if (now - (e.lastMeltdownT || -9) < (cfg.cooldownSec || 1.8)) return null;
  if (countEnemyStatuses(e) < (cfg.minStatuses || 4)) return null;

  e.lastMeltdownT = now;
  // Consume 2 volatile states for controlled Domino Contagion pacing
  if (e.thermiteT > 0) e.thermiteT = 0;
  else if (e.acidT > 0) e.acidT = 0;
  if (e.brittleT > 0) e.brittleT = 0;
  else if (e.slowT > 0) e.slowT *= 0.5;

  const rad = cfg.radiusPx || 95;
  const dmg = cfg.implosionDmg || 120;
  G.alchemical.contagionCount = (G.alchemical.contagionCount || 0) + 1;
  G.alchemical.motifFreq.contagion = (G.alchemical.motifFreq.contagion || 0) + 1;
  G.alchemical.contagionRings.push({ x: e.x, y: e.y, r: rad, life: 0.45, maxLife: 0.45 });

  if (typeof addRing === 'function') addRing(e.x, e.y, 10, rad, 0.45, '#c084fc', 4);
  if (typeof burst === 'function') burst(e.x, e.y, 20, '#c084fc', 150, 0.45, 3.5, true);
  if (typeof addText === 'function') addText(e.x, e.y - 30, '☢ STATUS MELTDOWN CONTAGION!', '#e879f9', 14);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('reaction');

  if (G.skills) {
    for (const sk in G.skills) {
      if (G.skills[sk] && G.skills[sk].cd > 0) G.skills[sk].cd = Math.max(0, G.skills[sk].cd - (cfg.cdCutSec || 1.0));
    }
  }

  const baseChain = (opts && opts.chain) ? appendChainStep(opts.chain, 'status_contagion') : ['meltdown', 'status_contagion'];
  let infected = 0;
  if (G.enemies) {
    for (const foe of G.enemies) {
      if (foe.dead || foe === e || foe.isNullAbsorber) continue;
      if (Math.hypot(foe.x - e.x, foe.y - e.y) <= rad) {
        if (infected < (cfg.spreadCount || 3)) {
          foe.slowAmt = Math.max(foe.slowAmt || 0, 0.35);
          foe.slowT = Math.max(foe.slowT || 0, 2.2);
          foe.brittle = Math.max(foe.brittle || 0, 0.25);
          foe.brittleT = Math.max(foe.brittleT || 0, 2.5);
          infected++;
        }
        dealDamage(foe, dmg, 'energy', src, { isMeltdown: true, isNoveltyEvaluated: true, chain: baseChain });
      }
    }
  }
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(baseChain, e.x, e.y);
  return { infected, chain: baseChain };
}

function maybeSpawnPhaseRift(eraTags, x, y) {
  if (!G || !G.alchemical || !Array.isArray(eraTags) || eraTags.length === 0) return null;
  const al = G.alchemical;
  const cfg = getAlchemicalCfg().phaseRift;
  for (const tag of eraTags) {
    if (al.recentEraTags[al.recentEraTags.length - 1] !== tag) al.recentEraTags.push(tag);
  }
  if (al.recentEraTags.length > 6) al.recentEraTags.splice(0, al.recentEraTags.length - 6);
  const uniq = new Set(al.recentEraTags.slice(-3));
  if (uniq.size >= (cfg.triggerEraCount || 3)) {
    al.recentEraTags = [];
    const rx = typeof x === 'number' ? x : 480;
    const ry = typeof y === 'number' ? y : 260;
    const rift = { x: rx, y: ry, r: cfg.radiusPx || 36, life: cfg.duration || 8.0, maxLife: cfg.duration || 8.0 };
    al.phaseRifts.push(rift);
    al.riftSpawnCount = (al.riftSpawnCount || 0) + 1;
    if (typeof addRing === 'function') addRing(rx, ry, 8, rift.r, 0.5, '#f472b6', 3);
    if (typeof addText === 'function') addText(rx, ry - 24, '✦ PHASE RIFT OPENED!', '#f472b6', 13);
    return rift;
  }
  return null;
}

function checkPhaseRiftDuplicate(x1, y1, x2, y2, baseDmg, type, src, chain) {
  if (!G || !G.alchemical || !G.alchemical.phaseRifts || G.alchemical.phaseRifts.length === 0) return false;
  const cfg = getAlchemicalCfg().phaseRift;
  for (const rf of G.alchemical.phaseRifts) {
    if (!rf || rf.life <= 0) continue;
    const dist = (typeof pointToSegDist29 === 'function') ? pointToSegDist29(rf.x, rf.y, x1, y1, x2, y2) : Math.hypot(rf.x - x1, rf.y - y1);
    if (dist <= (rf.r || 36)) {
      const target = G.enemies ? G.enemies.find(e => !e.dead && Math.hypot(e.x - rf.x, e.y - rf.y) <= 180) : null;
      if (target) {
        const dupChain = (typeof appendChainStep === 'function') ? appendChainStep(chain || [type], 'phase_rift') : [type, 'phase_rift'];
        if (typeof addFx === 'function') addFx('tracer', rf.x, rf.y, target.x, target.y, 0.14, '#f472b6', 2.8);
        dealDamage(target, Math.max(12, Math.round(baseDmg * (cfg.dupDmgRatio || 0.45))), type, src, { isReaction: true, chain: dupChain });
        return true;
      }
    }
  }
  return false;
}

function analyzeEntropyWeavers(wave) {
  if (!G || !G.alchemical) return [];
  const cfg = getAlchemicalCfg().weavers;
  const masterworks = ((G.topology && G.topology.crossAxiomCount) || 0) + ((G.harmonic && G.harmonic.apexMasterworkCount) || 0) + ((G.symbiosis && G.symbiosis.singularityMasterworkCount) || 0);
  const unlocked = (wave >= (cfg.unlockWave || 5)) ||
    (wave >= (cfg.earlyUnlockWave || 3) && masterworks >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.alchemical.weaverThreats = [];
    return [];
  }

  const freq = G.alchemical.motifFreq || {};
  const trig = cfg.triggerCount || 2;
  const cap = Math.min(4, 1 + Math.floor(wave / 4));
  const picks = [];
  const names = [];

  if ((freq.contagion || 0) >= trig) { picks.push('null_absorber'); names.push('ABSORBER'); }
  if ((freq.beacon || 0) >= trig) { picks.push('blink_hijacker'); names.push('HIJACKER'); }
  if ((freq.siphon || 0) >= trig) { picks.push('swarm_herald'); names.push('HERALD'); }

  G.alchemical.weaverThreats = names;
  if (picks.length === 0) return [];
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateAlchemicalSystems(dt) {
  if (!G || !G.alchemical) return;
  const al = G.alchemical;
  const cfg = getAlchemicalCfg().weavers;

  // Null Catalyst Sponge drains nearby debuffs to heal itself and armor up
  if (G.enemies && G.enemies.length > 0) {
    const absR = cfg.absorberRadius || 100;
    for (const e of G.enemies) {
      if (e.dead || !e.isNullAbsorber) continue;
      e.absCd = (e.absCd !== undefined ? e.absCd : 1.2) - dt;
      if (e.absCd <= 0) {
        e.absCd = 2.0;
        let drained = 0;
        for (const o of G.enemies) {
          if (o.dead || o === e || Math.hypot(o.x - e.x, o.y - e.y) > absR) continue;
          if (o.slowT > 0 || o.brittleT > 0 || o.thermiteT > 0 || o.acidT > 0) {
            o.slowT = 0; o.brittleT = 0; o.thermiteT = 0; o.acidT = 0;
            drained++;
          }
        }
        if (drained > 0) {
          e.hp = Math.min(e.maxHp, e.hp + drained * (cfg.absorberHeal || 95));
          e.armor = Math.min(0.85, (e.armor || 0.35) + 0.06 * drained);
          if (typeof addText === 'function') addText(e.x, e.y - 24, 'CATALYST SPONGE +' + drained, '#a855f7', 12);
        }
      }
    }
  }

  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(al.steamPockets);
  decay(al.phaseRifts);
  decay(al.beaconArcs);
  decay(al.contagionRings);
}

/* ============================================================
   31.0 THE RESONANCE FIELD & KINETIC DOMINO ENGINE FUNCTIONS
   ============================================================ */

function getResonanceCfg() {
  return (typeof RESONANCE_DOMINO_CONFIG !== 'undefined') ? RESONANCE_DOMINO_CONFIG : {
    lattice: { maxEdgeTiles: 3.0, critBonus: 0.18, snapSlowAmt: 0.55, snapDur: 0.50, leechSpeedBoost: 1.45 },
    wallResonance: { pushPx: 35, capChargeGain: 15, barHitRadiusPx: 62 },
    shieldSupernova: { radiusPx: 80, dmgRatio: 0.65, cdCutRatio: 0.20, towerRadiusTiles: 2.2, martyrRadiusPx: 100, martyrBarrierDur: 3.0 },
    ragdoll: { minOverkillRatio: 0.45, launchPx: 110, hitWidthPx: 26, stunDur: 0.75, baseDmg: 110, juggHeal: 120 },
    hvt: { intervalSec: 13.5, durationSec: 6.0, bonusGold: 35, rewardCores: 1 },
    solarGamble: { minHeat: 95, dmgMult: 2.5, zoneRadiusPx: 110 },
    brood: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2 }
  };
}

function rebuildTriLattices() {
  if (!G || !G.resonanceDomino || !G.towers) return [];
  const cfg = getResonanceCfg().lattice;
  const maxD = (cfg.maxEdgeTiles || 3.0) * (typeof TILE !== 'undefined' ? TILE : 56);
  const tws = G.towers;
  const out = [];
  for (let i = 0; i < tws.length && out.length < 6; i++) {
    for (let j = i + 1; j < tws.length && out.length < 6; j++) {
      if (tws[i].type === tws[j].type || Math.hypot(tws[i].x - tws[j].x, tws[i].y - tws[j].y) > maxD) continue;
      for (let k = j + 1; k < tws.length && out.length < 6; k++) {
        const t3 = tws[k];
        if (t3.type === tws[i].type || t3.type === tws[j].type) continue;
        if (Math.hypot(tws[i].x - t3.x, tws[i].y - t3.y) <= maxD && Math.hypot(tws[j].x - t3.x, tws[j].y - t3.y) <= maxD) {
          out.push({
            p1: { x: tws[i].x, y: tws[i].y },
            p2: { x: tws[j].x, y: tws[j].y },
            p3: { x: t3.x, y: t3.y },
            cx: (tws[i].x + tws[j].x + t3.x) / 3,
            cy: (tws[i].y + tws[j].y + t3.y) / 3
          });
        }
      }
    }
  }
  G.resonanceDomino.lattices = out;
  return out;
}

function isPointInTriLattice(px, py) {
  if (!G || !G.resonanceDomino || !G.resonanceDomino.lattices || G.resonanceDomino.lattices.length === 0) return null;
  for (const lat of G.resonanceDomino.lattices) {
    if (typeof isPointInTriangle === 'function' && isPointInTriangle({ x: px, y: py }, lat.p1, lat.p2, lat.p3)) return lat;
    if (typeof pointInTriangle === 'function' && pointInTriangle(px, py, lat.p1.x, lat.p1.y, lat.p2.x, lat.p2.y, lat.p3.x, lat.p3.y)) return lat;
  }
  return null;
}

function triggerLatticeKillSnap(x, y, src, chain) {
  const lat = isPointInTriLattice(x, y);
  if (!lat || !G || !G.resonanceDomino) return 0;
  const cfg = getResonanceCfg().lattice;
  G.resonanceDomino.latticeCount = (G.resonanceDomino.latticeCount || 0) + 1;
  G.resonanceDomino.motifFreq.lattice = (G.resonanceDomino.motifFreq.lattice || 0) + 1;

  let snapped = 0;
  if (G.enemies) {
    for (const o of G.enemies) {
      if (o.dead || o.isResonanceLeech) continue;
      if (isPointInTriLattice(o.x, o.y) === lat) {
        o.slowAmt = Math.max(o.slowAmt || 0, cfg.snapSlowAmt || 0.55);
        o.slowT = Math.max(o.slowT || 0, cfg.snapDur || 0.50);
        snapped++;
      }
    }
  }
  if (snapped > 0 && typeof addText === 'function') addText(x, y - 24, '△ TEMPORAL SNAP!', '#22d3ee', 12);
  if (typeof evaluateEmergentNovelty === 'function') {
    const ch = (typeof appendChainStep === 'function') ? appendChainStep(chain || [src && src.type ? src.type : 'kill'], 'tri_lattice') : ['kill', 'tri_lattice'];
    evaluateEmergentNovelty(ch, x, y);
  }
  return snapped;
}

function triggerWallResonancePulse(x, y, chain) {
  if (!G || !G.barricades || !G.resonanceDomino || G.barricades.length === 0) return null;
  const cfg = getResonanceCfg().wallResonance;
  const hitR = cfg.barHitRadiusPx || 62;
  let barHit = null;

  for (const bar of G.barricades) {
    if (!bar || bar.hp <= 0) continue;
    if (Math.hypot((bar.x || 0) - x, (bar.y || 0) - y) <= hitR) {
      barHit = bar;
      bar.capCharge = Math.min(bar.maxCap || 120, (bar.capCharge || 0) + (cfg.capChargeGain || 15));
      G.resonanceDomino.wallPulseCount = (G.resonanceDomino.wallPulseCount || 0) + 1;
      G.resonanceDomino.wallPulses.push({ x: bar.x, y: bar.y, r: 78, life: 0.4, maxLife: 0.4 });

      if (G.enemies) {
        for (const e of G.enemies) {
          if (e.dead || e.isAnchor) continue;
          if (Math.hypot(e.x - bar.x, e.y - bar.y) <= 78) {
            if (typeof e.d === 'number') e.d = Math.max(0, e.d - (cfg.pushPx || 35));
            else e.x -= (cfg.pushPx || 35);
            if (typeof resolveKineticBumperCollision === 'function') {
              resolveKineticBumperCollision(e, cfg.pushPx || 35, chain, 0);
            }
            if (e.isGravityJugg) {
              e.armor = Math.max(0, (e.armor || 0.55) - 0.60);
              if (typeof addText === 'function') addText(e.x, e.y - 26, 'GRAVITY SHATTERED!', '#fde047', 13);
            }
          }
        }
      }
      if (typeof addRing === 'function') addRing(bar.x, bar.y, 8, 78, 0.4, '#fbbf24', 3.5);
      if (typeof addText === 'function') addText(bar.x, bar.y - 24, '🧱 WALL RESONANCE!', '#fbbf24', 13);
      if (typeof evaluateEmergentNovelty === 'function') {
        const ch = (typeof appendChainStep === 'function') ? appendChainStep(chain || ['plasma'], 'wall_resonance') : ['plasma', 'wall_resonance'];
        evaluateEmergentNovelty(ch, bar.x, bar.y);
      }
      break;
    }
  }
  return barHit;
}

function triggerShieldOverloadSupernova(e, brokenShield, src, opts) {
  if (!G || !G.resonanceDomino || !e) return null;
  const cfg = getResonanceCfg().shieldSupernova;
  G.resonanceDomino.supernovaCount = (G.resonanceDomino.supernovaCount || 0) + 1;
  G.resonanceDomino.motifFreq.supernova = (G.resonanceDomino.motifFreq.supernova || 0) + 1;
  G.resonanceDomino.supernovaRings.push({ x: e.x, y: e.y, r: cfg.radiusPx || 80, life: 0.45, maxLife: 0.45 });

  if (typeof addRing === 'function') addRing(e.x, e.y, 10, cfg.radiusPx || 80, 0.45, '#38bdf8', 3.5);
  if (typeof addText === 'function') addText(e.x, e.y - 28, '💥 SHIELD SUPERNOVA!', '#38bdf8', 14);

  // Parasite Brood Counter: EMP Capacitor Drone absorbs supernova into crit-immune barrier
  if (G.enemies) {
    const martyr = G.enemies.find(m => !m.dead && m.isShieldMartyr && Math.hypot(m.x - e.x, m.y - e.y) <= (cfg.martyrRadiusPx || 100));
    if (martyr) {
      martyr.aegisBarrierT = cfg.martyrBarrierDur || 3.0;
      if (typeof addText === 'function') addText(martyr.x, martyr.y - 24, 'MARTYR AEGIS!', '#fbbf24', 12);
      return { absorbed: true, martyr };
    }
    const sDmg = Math.max(18, Math.round(brokenShield * (cfg.dmgRatio || 0.65)));
    for (const o of G.enemies) {
      if (o.dead || o === e) continue;
      if (Math.hypot(o.x - e.x, o.y - e.y) <= (cfg.radiusPx || 80)) {
        dealDamage(o, sDmg, 'energy', src, { isSupernova: true, isReaction: true, isNoveltyEvaluated: true });
      }
    }
  }

  if (G.towers) {
    const tRad = (cfg.towerRadiusTiles || 2.2) * (typeof TILE !== 'undefined' ? TILE : 56);
    for (const tw of G.towers) {
      if (tw.cd > 0 && Math.hypot(tw.x - e.x, tw.y - e.y) <= tRad) {
        tw.cd *= (1 - (cfg.cdCutRatio || 0.20));
      }
    }
  }

  const ch = (opts && opts.chain) ? appendChainStep(opts.chain, 'shield_supernova') : ['emp', 'shield_supernova'];
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(ch, e.x, e.y);
  return { shattered: brokenShield, chain: ch };
}

function launchOverkillRagdoll(e, overkill, src, chain) {
  if (!G || !G.resonanceDomino || !e || e.type === 'boss') return null;
  const cfg = getResonanceCfg().ragdoll;
  if (overkill < (e.maxHp || 100) * (cfg.minOverkillRatio || 0.45)) return null;

  const launchDist = cfg.launchPx || 110;
  let landX = e.x - launchDist, landY = e.y;
  if (typeof e.d === 'number' && typeof posAt === 'function') {
    const targetD = Math.max(0, e.d - launchDist);
    const pt = posAt(targetD, e.seg || 0, e.pathId || 0);
    if (pt) { landX = pt.x; landY = pt.y; }
  }

  G.resonanceDomino.ragdollCount = (G.resonanceDomino.ragdollCount || 0) + 1;
  G.resonanceDomino.motifFreq.ragdoll = (G.resonanceDomino.motifFreq.ragdoll || 0) + 1;
  G.resonanceDomino.ragdollTrails.push({ x1: e.x, y1: e.y, x2: landX, y2: landY, life: 0.45, maxLife: 0.45 });
  if (typeof addText === 'function') addText(landX, landY - 22, '☄ OVERKILL RAGDOLL!', '#fb7185', 13);

  const ch = (typeof appendChainStep === 'function') ? appendChainStep(chain || ['overkill'], 'overkill_ragdoll') : ['overkill', 'overkill_ragdoll'];

  if (G.enemies) {
    // Check Parasite Brood Gravity Juggernaut catch
    const jugg = G.enemies.find(j => !j.dead && j.isGravityJugg && Math.hypot(j.x - landX, j.y - landY) <= 56);
    if (jugg && (jugg.armor || 0.55) > 0.25) {
      jugg.hp = Math.min(jugg.maxHp, jugg.hp + (cfg.juggHeal || 120));
      if (typeof addText === 'function') addText(jugg.x, jugg.y - 24, 'CATCH +120 HP!', '#818cf8', 12);
    } else {
      for (const foe of G.enemies) {
        if (foe.dead || foe === e) continue;
        const dSeg = (typeof pointToSegDist29 === 'function') ? pointToSegDist29(foe.x, foe.y, e.x, e.y, landX, landY) : Math.hypot(foe.x - landX, foe.y - landY);
        if (dSeg <= (cfg.hitWidthPx || 26) + (foe.r || 12)) {
          if (foe.type !== 'boss') foe.stunT = Math.max(foe.stunT || 0, cfg.stunDur || 0.75);
          dealDamage(foe, cfg.baseDmg || 110, 'phys', src, { isReaction: true, isNoveltyEvaluated: true, chain: ch });
        }
      }
    }
  }
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(ch, landX, landY);
  return { x: landX, y: landY, chain: ch };
}

function spawnChronoHvtMark() {
  if (!G || !G.enemies || !G.resonanceDomino || G.enemies.length === 0) return null;
  const cfg = getResonanceCfg().hvt;
  const cand = G.enemies.find(e => !e.dead && !(e.hvtTimer > 0) && (e.hp || 0) >= 60);
  if (!cand) return null;
  cand.hvtTimer = cfg.durationSec || 6.0;
  if (typeof addText === 'function') addText(cand.x, cand.y - 26, '⏳ HVT BOUNTY MARK!', '#fde047', 13);
  return cand;
}

function claimChronoHvt(e, chain) {
  if (!G || !G.resonanceDomino || !e || !(e.hvtTimer > 0)) return false;
  const cfg = getResonanceCfg().hvt;
  const hasChain = (chain && chain.length >= 2) || (G.symbiosis && G.symbiosis.cascadeTier >= 1);
  if (!hasChain) return false;

  e.hvtTimer = 0;
  G.resonanceDomino.hvtClaimedCount = (G.resonanceDomino.hvtClaimedCount || 0) + 1;
  G.gold = (G.gold || 0) + (cfg.bonusGold || 35);
  if (typeof addCores === 'function') addCores(cfg.rewardCores || 1);
  if (typeof advanceCascadeFrenzy === 'function') advanceCascadeFrenzy(['hvt_bounty'], e.x, e.y);
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(appendChainStep(chain || ['kill'], 'hvt_bounty'), e.x, e.y);
  if (typeof addText === 'function') addText(e.x, e.y - 34, '★ HVT CLAIMED +' + (cfg.bonusGold || 35) + 'G +1 CORE! ★', '#fde047', 14);
  if (typeof Sfx !== 'undefined' && Sfx.play) Sfx.play('coin');
  return true;
}

function checkSolarFlareBurnout(t, target, baseDmg) {
  if (!G || !G.resonanceDomino || !t || !target) return false;
  const cfg = getResonanceCfg().solarGamble;
  if ((t.heat || 0) < (cfg.minHeat || 95)) return false;

  const rad = cfg.zoneRadiusPx || 110;
  const nearRift = G.alchemical && G.alchemical.phaseRifts && G.alchemical.phaseRifts.some(rf => rf.life > 0 && Math.hypot(rf.x - t.x, rf.y - t.y) <= rad);
  const nearSlip = G.symbiosis && G.symbiosis.slipstreams && G.symbiosis.slipstreams.some(ss => ss.life > 0 && ((typeof pointToSegDist29 === 'function' ? pointToSegDist29(t.x, t.y, ss.x1, ss.y1, ss.x2, ss.y2) : 999) <= rad));
  if (!nearRift && !nearSlip) return false;

  t.heat = 40;
  G.resonanceDomino.solarFlareCount = (G.resonanceDomino.solarFlareCount || 0) + 1;
  const burstDmg = Math.max(45, Math.round((baseDmg || 50) * (cfg.dmgMult || 2.5)));
  if (typeof addFx === 'function') addFx('rail', t.x, t.y, target.x, target.y, 0.25, '#f97316', 5);
  if (typeof burst === 'function') burst(target.x, target.y, 16, '#fb923c', 130, 0.4, 3, true);
  if (typeof addText === 'function') addText(t.x, t.y - 26, '☀ SOLAR FLARE VOLLEY 2.5x!', '#fb923c', 13);
  dealDamage(target, burstDmg, 'plasma', t, { isReaction: true, chain: [t.type || 'tower', 'solar_burnout'] });
  return true;
}

function analyzeResonanceBrood(wave) {
  if (!G || !G.resonanceDomino) return [];
  const cfg = getResonanceCfg().brood;
  const masterworks = ((G.topology && G.topology.crossAxiomCount) || 0) + ((G.harmonic && G.harmonic.apexMasterworkCount) || 0) + ((G.symbiosis && G.symbiosis.singularityMasterworkCount) || 0) + ((G.alchemical && G.alchemical.pentaMasterworkCount) || 0);
  const unlocked = (wave >= (cfg.unlockWave || 5)) ||
    (wave >= (cfg.earlyUnlockWave || 3) && masterworks >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.resonanceDomino.broodThreats = [];
    return [];
  }

  const freq = G.resonanceDomino.motifFreq || {};
  const trig = cfg.triggerCount || 2;
  const cap = Math.min(4, 1 + Math.floor(wave / 4));
  const picks = [];
  const names = [];

  if ((freq.lattice || 0) >= trig) { picks.push('resonance_leech'); names.push('DISRUPTOR'); }
  if ((freq.supernova || 0) >= trig) { picks.push('shield_martyr'); names.push('MARTYR-DRONE'); }
  if ((freq.ragdoll || 0) >= trig) { picks.push('gravity_juggernaut'); names.push('GRAV-JUGG'); }

  G.resonanceDomino.broodThreats = names;
  if (picks.length === 0) return [];
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateResonanceDominoSystems(dt) {
  if (!G || !G.resonanceDomino) return;
  const rd = G.resonanceDomino;
  const cfg = getResonanceCfg();

  if (G.state === 'active' && G.enemies && G.enemies.length > 0) {
    rd.hvtTimerCd = (rd.hvtTimerCd !== undefined ? rd.hvtTimerCd : 8.0) - dt;
    if (rd.hvtTimerCd <= 0) {
      rd.hvtTimerCd = cfg.hvt.intervalSec || 13.5;
      spawnChronoHvtMark();
    }
  }

  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(rd.wallPulses);
  decay(rd.supernovaRings);
  decay(rd.ragdollTrails);
}

/* ============================================================
   32.0 THE VECTOR INTERSECTION & KINETIC SHEAR ENGINE FUNCTIONS
   ============================================================ */

function getHorizonCfg() {
  return (typeof HORIZON_VANGUARD_CONFIG !== 'undefined') ? HORIZON_VANGUARD_CONFIG : {
    cornerSkid: { stunDur: 0.90, armorShred: 0.25, cooldownSec: 2.5, pushOffPx: 14, gyroSpeedBoost: 1.40 },
    phaseKnot: { rayWindowSec: 0.50, durationSec: 3.0, pullRadiusPx: 70, siphonRadiusPx: 85, siphonShieldGain: 85, siphonEmpDur: 1.5 },
    pincer: { windowSec: 2.0, exposeMult: 1.28, bleedDur: 2.8, bleedDps: 22, revealDur: 3.5 },
    sweetSpot: { minRangeRatio: 0.80, maxRangeRatio: 1.10, dmgMult: 1.30 },
    leylineRipple: { shotsInterval: 8, radiusTiles: 3.0, buffDur: 4.0, speedBoost: 1.25, nullRadiusPx: 150 },
    precision: { cdCutRatio: 0.35, bonusGold: 25 },
    vanguard: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2, sovereignCores: 2 }
  };
}

function segmentIntersect2D(x1, y1, x2, y2, x3, y3, x4, y4) {
  const denom = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  if (Math.abs(denom) < 1e-6) return null;
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / denom;
  const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / denom;
  if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
    return { x: x1 + t * (x2 - x1), y: y1 + t * (y2 - y1) };
  }
  return null;
}

function registerRayAndCheckKnot(x1, y1, x2, y2, src) {
  if (!G || !G.horizon) return null;
  const hz = G.horizon;
  const cfg = getHorizonCfg().phaseKnot;
  const now = G.time || 0;
  const srcId = src && src.id !== undefined ? src.id : (src && src.type ? src.type : Math.random());
  const curRay = { x1, y1, x2, y2, time: now, srcId };

  let spawnedKnot = null;
  for (let i = hz.recentRays.length - 1; i >= 0; i--) {
    const prev = hz.recentRays[i];
    if (now - prev.time > (cfg.rayWindowSec || 0.50)) continue;
    if (prev.srcId === srcId) continue;
    const pt = segmentIntersect2D(x1, y1, x2, y2, prev.x1, prev.y1, prev.x2, prev.y2);
    if (pt) {
      // Vanguard Counter: Laser-Node Devourer siphons Phase Knot into Shield + EMP backlash
      if (G.enemies) {
        const siphoner = G.enemies.find(e => !e.dead && e.isKnotSiphon && Math.hypot(e.x - pt.x, e.y - pt.y) <= (cfg.siphonRadiusPx || 85));
        if (siphoner) {
          const sg = cfg.siphonShieldGain || 85;
          siphoner.maxShield = Math.max(siphoner.maxShield || 0, sg);
          siphoner.shield = Math.min(siphoner.maxShield, (siphoner.shield || 0) + sg);
          if (src && typeof src === 'object') src.empT = Math.max(src.empT || 0, cfg.siphonEmpDur || 1.5);
          if (typeof addText === 'function') addText(siphoner.x, siphoner.y - 26, 'KNOT SIPHONED!', '#e879f9', 13);
          return { siphoned: true, siphoner };
        }
      }
      spawnedKnot = { x: pt.x, y: pt.y, life: cfg.durationSec || 3.0, maxLife: cfg.durationSec || 3.0 };
      hz.phaseKnots.push(spawnedKnot);
      hz.phaseKnotCount = (hz.phaseKnotCount || 0) + 1;
      hz.motifFreq.knot = (hz.motifFreq.knot || 0) + 1;
      hz.triggeredThisWave = true;

      if (G.enemies) {
        for (const foe of G.enemies) {
          if (foe.dead || foe.isAnchor) continue;
          const dist = Math.hypot(foe.x - pt.x, foe.y - pt.y);
          if (dist <= (cfg.pullRadiusPx || 70) && dist > 4) {
            foe.x += ((pt.x - foe.x) / dist) * Math.min(20, dist * 0.45);
            foe.y += ((pt.y - foe.y) / dist) * Math.min(20, dist * 0.45);
            if (foe.isGyroStabilizer) foe.stunT = Math.max(foe.stunT || 0, 0.8);
          }
        }
      }
      if (typeof addRing === 'function') addRing(pt.x, pt.y, 6, 48, 0.4, '#e879f9', 3);
      if (typeof addText === 'function') addText(pt.x, pt.y - 24, '✕ CROSS-RAY PHASE KNOT!', '#e879f9', 13);
      if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty([src && src.type ? src.type : 'rail', 'phase_knot'], pt.x, pt.y);
      break;
    }
  }

  hz.recentRays.push(curRay);
  if (hz.recentRays.length > 16) hz.recentRays.shift();
  return spawnedKnot;
}

function triggerCornerSkid(e, src, opts) {
  if (!G || !G.horizon || !e || e.dead || !e.isTurningCorner || e.isGyroStabilizer) return false;
  if ((e.skidCd || 0) > 0) return false;
  if (!((e.slowT > 0) || (opts && (opts.isImpulse || opts.isReaction)))) return false;

  const cfg = getHorizonCfg().cornerSkid;
  e.skidCd = cfg.cooldownSec || 2.5;
  if (e.type !== 'boss') e.stunT = Math.max(e.stunT || 0, cfg.stunDur || 0.90);
  e.shred = Math.min(e.armor || 0, (e.shred || 0) + (cfg.armorShred || 0.25));
  e.off = (e.off || 0) + (Math.random() < 0.5 ? -(cfg.pushOffPx || 14) : (cfg.pushOffPx || 14));
  if (typeof resolveKineticBumperCollision === 'function') {
    resolveKineticBumperCollision(e, 18, opts && opts.chain, 0);
  }

  G.horizon.cornerSkidCount = (G.horizon.cornerSkidCount || 0) + 1;
  G.horizon.motifFreq.skid = (G.horizon.motifFreq.skid || 0) + 1;
  G.horizon.triggeredThisWave = true;

  if (typeof burst === 'function') burst(e.x, e.y, 10, '#38bdf8', 95, 0.35, 2.5, true);
  if (typeof addText === 'function') addText(e.x, e.y - 24, '↺ CORNER SKID!', '#38bdf8', 13);
  if (typeof evaluateEmergentNovelty === 'function') {
    const ch = (opts && opts.chain) ? appendChainStep(opts.chain, 'corner_skid') : [src && src.type ? src.type : 'cryo', 'corner_skid'];
    evaluateEmergentNovelty(ch, e.x, e.y);
  }
  return true;
}

function processTargetingPincer(e, src, a, opts) {
  if (!G || !G.horizon || !e || !src || !src.prio) return a;
  const cfg = getHorizonCfg().pincer;
  const now = G.time || 0;
  const prio = src.prio;
  const prev = e.lastPincerTag;
  const validPair = (prev === 'first' && (prio === 'last' || prio === 'strong')) ||
    ((prev === 'last' || prev === 'strong') && prio === 'first');

  if (validPair && (now - (typeof e.lastPincerTime === 'number' ? e.lastPincerTime : -9)) <= (cfg.windowSec || 2.0)) {
    e.lastPincerTag = null;
    a *= (cfg.exposeMult || 1.28);
    e.revealT = Math.max(e.revealT || 0, cfg.revealDur || 3.5);
    e.burrowed = false;
    e.bleedT = Math.max(e.bleedT || 0, cfg.bleedDur || 2.8);
    e.bleedDps = Math.max(e.bleedDps || 0, cfg.bleedDps || 22);

    G.horizon.pincerCount = (G.horizon.pincerCount || 0) + 1;
    G.horizon.motifFreq.pincer = (G.horizon.motifFreq.pincer || 0) + 1;
    G.horizon.triggeredThisWave = true;

    if (e.isNullSovereign && !e.sovereignCracked) {
      e.sovereignCracked = true;
      e.armor = Math.max(0, (e.armor || 0.58) - 0.35);
      if (typeof addCores === 'function') addCores(getHorizonCfg().vanguard.sovereignCores || 2);
      if (typeof addText === 'function') addText(e.x, e.y - 34, '★ SOVEREIGN PINCER CRACKED +2 CORES! ★', '#fde047', 14);
    } else if (e.isDominoBulwark && !e.bulwarkCracked) {
      e.bulwarkCracked = true;
      e.armor = Math.max(0, (e.armor || 0.52) - 0.40);
      if (typeof addText === 'function') addText(e.x, e.y - 32, '⚔ BULWARK PINCER CRACKED (-40% ARMOR)!', '#818cf8', 13);
    } else if (typeof addText === 'function') {
      addText(e.x, e.y - 24, '⚔ TARGETING PINCER!', '#f59e0b', 12);
    }
    if (opts) opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [src.type || 'tower'], 'targeting_pincer') : ['targeting_pincer'];
    return a;
  }

  e.lastPincerTag = prio;
  e.lastPincerTime = now;
  return a;
}

function checkPerimeterSweetSpot(e, src, a, opts) {
  if (!G || !G.horizon || !e || !src || typeof src.x !== 'number') return a;
  if (src.type !== 'rail' && src.type !== 'plasma') return a;
  if (e.isMirrorHusk && !e.mirrorCracked && src.type === 'rail') return a;
  const cfg = getHorizonCfg().sweetSpot;
  const tSize = typeof TILE !== 'undefined' ? TILE : 56;
  const st = (typeof getTierData === 'function') ? getTierData(src) : { range: 4 };
  const rangePx = (st.range || 4) * tSize;
  const dist = Math.hypot((e.x || 0) - src.x, (e.y || 0) - src.y);

  if (dist >= rangePx * (cfg.minRangeRatio || 0.80) && dist <= rangePx * (cfg.maxRangeRatio || 1.10)) {
    a *= (cfg.dmgMult || 1.30);
    if (opts) {
      opts.crit = true;
      opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [src.type], 'sweet_spot_rim') : [src.type, 'sweet_spot_rim'];
    }
    G.horizon.sweetSpotCount = (G.horizon.sweetSpotCount || 0) + 1;
    G.horizon.triggeredThisWave = true;

    if (e.isNullSovereign && !e.sovereignCracked) {
      e.sovereignCracked = true;
      e.armor = Math.max(0, (e.armor || 0.58) - 0.35);
      if (typeof addCores === 'function') addCores(getHorizonCfg().vanguard.sovereignCores || 2);
      if (typeof addText === 'function') addText(e.x, e.y - 34, '★ SOVEREIGN RIM SNIPED +2 CORES! ★', '#fde047', 14);
    } else if (typeof addText === 'function') {
      addText(e.x, e.y - 26, '🎯 SWEET-SPOT RIM 1.3x!', '#fbbf24', 12);
    }
  }
  return a;
}

function pulseLeylineRipple(t) {
  if (!G || !G.horizon || !t || !t.leyline || !t.leyline.id) return false;
  const cfg = getHorizonCfg().leylineRipple;
  t.leylineShots = (t.leylineShots || 0) + 1;
  if (t.leylineShots % (cfg.shotsInterval || 8) !== 0) return false;

  // Null Sovereign suppresses nearby Leyline Ripples
  if (G.enemies && G.enemies.some(e => !e.dead && e.isNullSovereign && !e.sovereignCracked && Math.hypot(e.x - t.x, e.y - t.y) <= (cfg.nullRadiusPx || 150))) {
    if (typeof addText === 'function') addText(t.x, t.y - 20, 'LEYLINE NULLIFIED!', '#f59e0b', 11);
    return false;
  }

  const radPx = (cfg.radiusTiles || 3.0) * (typeof TILE !== 'undefined' ? TILE : 56);
  G.horizon.leylineRipples.push({ x: t.x, y: t.y, r: radPx, type: t.leyline.id, color: t.leyline.color || '#38bdf8', life: 0.65, maxLife: 0.65 });
  G.horizon.leylineRippleCount = (G.horizon.leylineRippleCount || 0) + 1;
  G.horizon.triggeredThisWave = true;

  if (G.towers) {
    for (const o of G.towers) {
      if (o && o !== t && Math.hypot(o.x - t.x, o.y - t.y) <= radPx) {
        o.leylineRippleBuff = t.leyline.id;
        o.leylineRippleT = cfg.buffDur || 4.0;
      }
    }
  }
  if (typeof addText === 'function') addText(t.x, t.y - 24, '◎ LEYLINE RIPPLE!', t.leyline.color || '#38bdf8', 12);
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty([t.type || 'tower', 'leyline_ripple'], t.x, t.y);
  return true;
}

function triggerPrecisionWaveBlessing() {
  if (!G || !G.horizon || !G.horizon.triggeredThisWave) return false;
  const cfg = getHorizonCfg().precision;
  G.horizon.triggeredThisWave = false;
  G.horizon.precisionBlessings = (G.horizon.precisionBlessings || 0) + 1;
  G.gold = (G.gold || 0) + (cfg.bonusGold || 25);

  if (G.skills) {
    for (const sk in G.skills) {
      if (G.skills[sk] && G.skills[sk].cd > 0) {
        G.skills[sk].cd = Math.max(0, G.skills[sk].cd * (1 - (cfg.cdCutRatio || 0.35)));
      }
    }
  }
  const sW = typeof W !== 'undefined' ? W : 960;
  if (typeof addText === 'function') addText(sW / 2, 186, '★ PRECISION OVERDRIVE BLESSING: +' + (cfg.bonusGold || 25) + 'G & -35% SKILL CD! ★', '#38bdf8', 14);
  return true;
}

function analyzeHorizonVanguard(wave) {
  if (!G || !G.horizon) return [];
  const cfg = getHorizonCfg().vanguard;
  const masterworks = ((G.topology && G.topology.crossAxiomCount) || 0) + ((G.harmonic && G.harmonic.apexMasterworkCount) || 0) +
    ((G.symbiosis && G.symbiosis.singularityMasterworkCount) || 0) + ((G.alchemical && G.alchemical.pentaMasterworkCount) || 0) +
    ((G.resonanceDomino && G.resonanceDomino.hexaMasterworkCount) || 0);
  const unlocked = (wave >= (cfg.unlockWave || 5)) ||
    (wave >= (cfg.earlyUnlockWave || 3) && masterworks >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.horizon.vanguardThreats = [];
    return [];
  }

  const freq = G.horizon.motifFreq || {};
  const trig = cfg.triggerCount || 2;
  const cap = Math.min(4, 1 + Math.floor(wave / 4));
  const picks = [];
  const names = [];

  if ((freq.skid || 0) >= trig) { picks.push('gyro_stabilizer'); names.push('GYRO'); }
  if ((freq.knot || 0) >= trig) { picks.push('knot_siphon'); names.push('KNOT-SIPH'); }
  if ((freq.pincer || 0) >= trig) { picks.push('null_sovereign'); names.push('SOVEREIGN'); }

  G.horizon.vanguardThreats = names;
  if (picks.length === 0) return [];
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateHorizonSystems(dt) {
  if (!G || !G.horizon) return;
  const hz = G.horizon;
  const cfg = getHorizonCfg();
  const now = G.time || 0;

  // Prune expired rays outside intersection window
  for (let i = hz.recentRays.length - 1; i >= 0; i--) {
    if (now - hz.recentRays[i].time > (cfg.phaseKnot.rayWindowSec || 0.50)) hz.recentRays.splice(i, 1);
  }

  // Gentle pull from active Phase Knots on nearby enemies
  if (hz.phaseKnots.length > 0 && G.enemies && G.enemies.length > 0) {
    const pullR = cfg.phaseKnot.pullRadiusPx || 70;
    for (const kn of hz.phaseKnots) {
      for (const e of G.enemies) {
        if (e.dead || e.isAnchor) continue;
        const dist = Math.hypot(e.x - kn.x, e.y - kn.y);
        if (dist <= pullR && dist > 6) {
          e.x += ((kn.x - e.x) / dist) * Math.min(18 * dt, dist * 0.25);
          e.y += ((kn.y - e.y) / dist) * Math.min(18 * dt, dist * 0.25);
        }
      }
    }
  }

  // Decay tower Leyline Ripple buffs
  if (G.towers) {
    for (const tw of G.towers) {
      if (tw && tw.leylineRippleT > 0) {
        tw.leylineRippleT = Math.max(0, tw.leylineRippleT - dt);
        if (tw.leylineRippleT <= 0) tw.leylineRippleBuff = null;
      }
    }
  }

  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(hz.phaseKnots);
  decay(hz.leylineRipples);
}

/* ============================================================
   33.0 THE KINETIC IMPULSE & GRID FLUX ENGINE
   ============================================================ */

function getContinuumCfg() {
  return (typeof CONTINUUM_RELAY_CONFIG !== 'undefined') ? CONTINUUM_RELAY_CONFIG : {
    shellCascade: { gatlingMag: 18, railMag: 4, dropRadiusTiles: 2.4, hitRadiusPx: 55, pushPx: 18, thermiteDur: 2.0, thermiteDps: 18, hazardBonusDmg: 65, caltropsExtendSec: 2.5, scavengerRadiusTiles: 2.2, scavengerShieldGain: 75, scavengerSlowSec: 0.35, scavengerBounty: 20 },
    bumperDomino: { minPushPx: 15, collideRadiusPx: 28, maxBounces: 4, stunDur: 0.45, baseDmg: 35, brittleDur: 3.0, brittleAmp: 0.35, bulwarkPulseRadius: 75 },
    gridSurplus: { minSurplusMw: 20, baseIntervalSec: 4.0, parasiteIntervalSec: 8.5, dmgMult: 1.35, shieldDrain: 80, heatCool: 15, parasiteBounty: 35 },
    salvageScrap: { minShotsFired: 5, durationSec: 12.0, inheritRadiusTiles: 2.0, buffDur: 10.0, buffSpeedMult: 1.45, novaRadiusPx: 110, novaDmg: 120, novaEmpDur: 1.8 },
    telemetryCall: { minCallStreak: 2, markDur: 5.0, cdCutRatio: 0.25 },
    syndicate: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2 }
  };
}

function ejectReloadCanister(t) {
  if (!G || !G.continuum || !t) return null;
  const cfg = getContinuumCfg().shellCascade;
  const magCap = t.type === 'gatling' ? (cfg.gatlingMag || 18) : (t.type === 'rail' ? (cfg.railMag || 4) : 0);
  if (magCap <= 0) return null;

  t.magShots = (t.magShots || 0) + 1;
  if (t.magShots < magCap) return null;
  t.magShots = 0;

  const tileSz = typeof TILE !== 'undefined' ? TILE : 56;
  const maxDropR = (cfg.dropRadiusTiles || 2.4) * tileSz;

  // Continuum Syndicate AI Counter: Mag Scavenger Drone devours shell canister
  if (G.enemies) {
    const scavR = (cfg.scavengerRadiusTiles || 2.2) * tileSz;
    const scav = G.enemies.find(e => !e.dead && e.isMagScavenger && !e.scavengerCracked && Math.hypot(e.x - t.x, e.y - t.y) <= scavR);
    if (scav) {
      const addSh = cfg.scavengerShieldGain || 75;
      scav.maxShield = Math.max(scav.maxShield || 0, addSh * 2);
      scav.shield = Math.min(scav.maxShield, (scav.shield || 0) + addSh);
      t.cd = (t.cd || 0) + (cfg.scavengerSlowSec || 0.35);
      if (typeof burst === 'function') burst(scav.x, scav.y, 8, '#fbbf24', 75, 0.3, 2.2, true);
      if (typeof addText === 'function') addText(scav.x, scav.y - 24, '⚙ MAG SIPHON!', '#fbbf24', 11);
      return { siphoned: true, scavenger: scav };
    }
  }

  // Pick drop coordinates: nearest target enemy, hazard, or forward road tile within dropRadius
  let dx = t.x + Math.cos(t.angle || 0) * Math.min(85, maxDropR * 0.75);
  let dy = t.y + Math.sin(t.angle || 0) * Math.min(85, maxDropR * 0.75);
  if (t.target && !t.target.dead && Math.hypot(t.target.x - t.x, t.target.y - t.y) <= maxDropR) {
    dx = t.target.x; dy = t.target.y;
  } else if (G.hazards && G.hazards.length > 0) {
    const hzTarget = G.hazards.find(h => (h.type === 'caltrops' || h.type === 'frostfire' || h.type === 'mine') && Math.hypot(h.x - t.x, h.y - t.y) <= maxDropR);
    if (hzTarget) { dx = hzTarget.x; dy = hzTarget.y; }
  }

  const con = G.continuum;
  con.shellCount = (con.shellCount || 0) + 1;
  con.motifFreq.shell = (con.motifFreq.shell || 0) + 1;
  con.shellDrops.push({ x1: t.x, y1: t.y, x: dx, y: dy, life: 0.75, maxLife: 0.75 });
  if (con.shellDrops.length > 20) con.shellDrops.shift();

  const hitR = cfg.hitRadiusPx || 55;
  let ignites = 0;

  // Detonate / extend tactical hazards & Phase Knots at canister drop
  if (G.hazards) {
    for (const h of G.hazards) {
      if (h.life > 0 && Math.hypot(h.x - dx, h.y - dy) <= hitR) {
        if (h.type === 'caltrops') {
          h.life += (cfg.caltropsExtendSec || 2.5);
          h.max = Math.max(h.max || h.life, h.life);
          ignites++;
        } else if (h.type === 'frostfire' || h.type === 'radiation') {
          ignites++;
        }
      }
    }
  }
  if (G.emergent && G.emergent.vents) {
    for (const v of G.emergent.vents) {
      if (v.type === 'oil' && Math.hypot(v.x - dx, v.y - dy) <= hitR + 15) {
        v.state = 'ignited';
        ignites++;
      }
    }
  }
  propagateSurfaceCircuit(e.x, e.y, Math.round(a * 0.4), src, appendChainStep(opts && opts.chain || [], 'grid_overvolt'));
}
if (opts) opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [src.type || 'tower'], 'grid_overvolt') : ['grid_overvolt'];
if (typeof addText === 'function') addText(e.x, e.y - 22, '⚡ OVERVOLT BOLT!', '#22d3ee', 12);
if (typeof evaluateEmergentNovelty === 'function' && opts && opts.chain) evaluateEmergentNovelty(opts.chain, e.x, e.y);
return a;
}

function dropSalvageScrap(t) {
  if (!G || !G.continuum || !t) return null;
  const cfg = getContinuumCfg().salvageScrap;
  if ((t.tier || 0) < 1 && (t.shotsFired || 0) < (cfg.minShotsFired || 5)) return null;

  const scrap = {
    x: t.x, y: t.y, c: t.c, r: t.r,
    life: cfg.durationSec || 12.0,
    maxLife: cfg.durationSec || 12.0,
    type: t.type
  };
  G.continuum.salvageScraps.push(scrap);
  if (G.continuum.salvageScraps.length > 12) G.continuum.salvageScraps.shift();
  G.continuum.motifFreq.salvage = (G.continuum.motifFreq.salvage || 0) + 1;
  if (typeof addText === 'function') addText(t.x, t.y - 22, '⚙ SALVAGE CAPACITOR', '#fbbf24', 11);
  return scrap;
}

function inheritSalvageScrap(t) {
  if (!G || !G.continuum || !t || !G.continuum.salvageScraps || G.continuum.salvageScraps.length === 0) return false;
  const cfg = getContinuumCfg().salvageScrap;
  const tileSz = typeof TILE !== 'undefined' ? TILE : 56;
  const radPx = (cfg.inheritRadiusTiles || 2.0) * tileSz;

  const idx = G.continuum.salvageScraps.findIndex(s => Math.hypot((s.x || 0) - t.x, (s.y || 0) - t.y) <= radPx);
  if (idx === -1) return false;

  const scr = G.continuum.salvageScraps.splice(idx, 1)[0];
  t.legacyTuningT = cfg.buffDur || 10.0;
  G.continuum.salvageInheritCount = (G.continuum.salvageInheritCount || 0) + 1;
  G.continuum.motifFreq.salvage = (G.continuum.motifFreq.salvage || 0) + 1;

  if (typeof addBolt === 'function') addBolt(scr.x, scr.y, t.x, t.y, '#fbbf24');
  if (typeof addText === 'function') addText(t.x, t.y - 28, '★ LEGACY TUNING (+45% SPD)!', '#fbbf24', 13);
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty([scr.type || 'scrap', t.type, 'salvage_inherit'], t.x, t.y);
  return true;
}

function detonateSalvageScrapsAt(x, y, radiusPx) {
  if (!G || !G.continuum || !G.continuum.salvageScraps || G.continuum.salvageScraps.length === 0) return 0;
  const cfg = getContinuumCfg().salvageScrap;
  const hitR = radiusPx || 70;
  let detonated = 0;

  for (let i = G.continuum.salvageScraps.length - 1; i >= 0; i--) {
    const scr = G.continuum.salvageScraps[i];
    if (Math.hypot((scr.x || 0) - x, (scr.y || 0) - y) <= hitR) {
      G.continuum.salvageScraps.splice(i, 1);
      detonated++;
      G.continuum.salvageNovaCount = (G.continuum.salvageNovaCount || 0) + 1;
      G.continuum.motifFreq.salvage = (G.continuum.motifFreq.salvage || 0) + 1;

      const novaR = cfg.novaRadiusPx || 110;
      if (typeof addRing === 'function') addRing(scr.x, scr.y, 10, novaR, 0.45, '#22d3ee', 3.5);
      if (typeof addText === 'function') addText(scr.x, scr.y - 26, '💥 SALVAGE EMP NOVA!', '#22d3ee', 14);
      if (G.enemies) {
        for (const e of G.enemies) {
          if (e.dead || Math.hypot(e.x - scr.x, e.y - scr.y) > novaR) continue;
          if (e.type !== 'boss') e.stunT = Math.max(e.stunT || 0, cfg.novaEmpDur || 1.8);
          e.shield = 0;
          if (e.isMagScavenger && !e.scavengerCracked) {
            e.scavengerCracked = true;
            G.gold = (G.gold || 0) + (getContinuumCfg().shellCascade.scavengerBounty || 20);
          }
          dealDamage(e, cfg.novaDmg || 120, 'energy', null, { isReaction: true, isSupernova: true, noReaction: true });
        }
      }
      if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty([scr.type || 'scrap', 'salvage_nova'], scr.x, scr.y);
    }
  }
  return detonated;
}

function spawnTelemetrySurgeMark() {
  if (!G || !G.enemies || G.enemies.length === 0) return null;
  const cfg = getContinuumCfg().telemetryCall;
  if ((G.callStreak || 0) < (cfg.minCallStreak || 2)) return null;

  let lead = null;
  for (const e of G.enemies) {
    if (!e.dead && typeof e.x === 'number' && typeof e.y === 'number' && (!lead || (e.d || 0) > (lead.d || 0))) lead = e;
  }
  if (!lead) return null;
  lead.telemetryMarkT = cfg.markDur || 5.0;
  if (typeof addRing === 'function') addRing(lead.x, lead.y, 8, (lead.r || 14) + 24, 0.4, '#38bdf8', 3);
  if (typeof addText === 'function') addText(lead.x, lead.y - 28, '⌖ TELEMETRY SURGE MARK!', '#38bdf8', 13);
  return lead;
}

function claimTelemetryMark(e, chain) {
  if (!G || !G.continuum || !e) return false;
  const cfg = getContinuumCfg().telemetryCall;
  e.telemetryMarkT = 0;
  G.continuum.telemetryClaimCount = (G.continuum.telemetryClaimCount || 0) + 1;
  if (G.skills) {
    for (const k in G.skills) {
      if (G.skills[k] && G.skills[k].cd > 0) {
        G.skills[k].cd = Math.max(0, G.skills[k].cd * (1 - (cfg.cdCutRatio || 0.25)));
      }
    }
  }
  if (typeof addText === 'function') addText(e.x, e.y - 30, '★ TELEMETRY CLAIMED (-25% SKILL CD)!', '#38bdf8', 13);
  if (typeof evaluateEmergentNovelty === 'function') {
    evaluateEmergentNovelty(appendChainStep(chain || ['call_wave'], 'telemetry_mark'), e.x, e.y);
  }
  return true;
}

function analyzeContinuumSyndicate(wave) {
  if (!G || !G.continuum) return [];
  const cfg = getContinuumCfg().syndicate;
  const masterworks = ((G.topology && G.topology.crossAxiomCount) || 0) + ((G.harmonic && G.harmonic.apexMasterworkCount) || 0) +
    ((G.symbiosis && G.symbiosis.singularityMasterworkCount) || 0) + ((G.alchemical && G.alchemical.pentaMasterworkCount) || 0) +
    ((G.resonanceDomino && G.resonanceDomino.hexaMasterworkCount) || 0) + ((G.horizon && G.horizon.heptaMasterworkCount) || 0);
  const unlocked = (wave >= (cfg.unlockWave || 5)) ||
    (wave >= (cfg.earlyUnlockWave || 3) && masterworks >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.continuum.syndicateThreats = [];
    return [];
  }

  const freq = G.continuum.motifFreq || {};
  const trig = cfg.triggerCount || 2;
  const cap = Math.min(4, 1 + Math.floor(wave / 4));
  const picks = [];
  const names = [];

  if ((freq.shell || 0) >= trig) { picks.push('mag_scavenger'); names.push('MAG-SCAV'); }
  if ((freq.domino || 0) >= trig) { picks.push('domino_bulwark'); names.push('BULWARK'); }
  if ((freq.surplus || 0) >= trig) { picks.push('grid_parasite'); names.push('GRID-SIPH'); }

  G.continuum.syndicateThreats = names;
  if (picks.length === 0) return [];
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateContinuumSystems(dt) {
  if (!G || !G.continuum) return;
  const con = G.continuum;
  const cfg = getContinuumCfg();

  // 2A Grid Power Surplus Capacitor Surge
  if (typeof getGridPowerStatus === 'function' && G.towers && G.towers.length > 0 && G.enemies && G.enemies.length > 0) {
    const gp = getGridPowerStatus();
    const surplus = (gp.capacity || 60) - (gp.used || 0);
    const hasParasite = G.enemies.some(e => !e.dead && e.isGridParasite);
    const interval = hasParasite ? (cfg.gridSurplus.parasiteIntervalSec || 8.5) : (cfg.gridSurplus.baseIntervalSec || 4.0);
    if (surplus >= (cfg.gridSurplus.minSurplusMw || 20)) {
      con.surplusCd = (typeof con.surplusCd === 'number' ? con.surplusCd : interval) - dt;
      if (con.surplusCd <= 0) {
        con.surplusCd = interval;
        const armed = G.towers.find(tw => tw.type !== 'relay' && !tw.overvoltedReady && (tw.heat >= 45 || tw.tier >= 0));
        if (armed) {
          armed.overvoltedReady = true;
          if (typeof burst === 'function') burst(armed.x, armed.y, 8, '#22d3ee', 80, 0.3, 2, true);
        }
      }
    }
  }

  // Decay tower Legacy Tuning buffs
  if (G.towers) {
    for (const tw of G.towers) {
      if (tw && tw.legacyTuningT > 0) tw.legacyTuningT = Math.max(0, tw.legacyTuningT - dt);
    }
  }

  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(con.shellDrops);
  decay(con.salvageScraps);
  decay(con.dominoArcs);
  decay(con.surplusBolts);
}

/* ============================================================
   34.0 THE CROSS-ROAD APERTURE & STRUCTURAL FRACTURE ENGINE
   ============================================================ */

function getAxiomCfg() {
  return (typeof AXIOM_APERTURE_CONFIG !== 'undefined') ? AXIOM_APERTURE_CONFIG : {
    aperture: { maxPairDistTiles: 2.6, nodeRadiusPx: 42, slowAcidBoost: 0.35, snapEveryHits: 4, snapDmgRatio: 0.50, jammerDisableSec: 4.0, jammerShieldGain: 90, jammerBounty: 25 },
    aeroShear: { minSpeedPx: 95, dmgBonus: 0.25, ashDurSec: 4.0, inertiaShred: 0.15 },
    subArmor: { maxNegShred: 0.40, shardCritDmg: 40, shardRadiusPx: 75, capacitorShieldGain: 160 },
    treasury: { tierStepGold: 150, tierCdBonus: 0.15, maxCdBonus: 0.45, spendThreshold: 200, stimulusDur: 6.0, stimulusSpeedMult: 1.25, raiderStealGold: 20, raiderBounty: 45 },
    skillAmp: { radiusMult: 1.30, detectRadiusPx: 85 },
    syndicate: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2 }
  };
}

function rebuildPinchApertures() {
  if (!G || !G.axiom) return [];
  const cfg = getAxiomCfg().aperture;
  const tileSz = typeof TILE !== 'undefined' ? TILE : 56;
  const maxDist = (cfg.maxPairDistTiles || 2.6) * tileSz;
  const nodes = [];
  const towers = G.towers || [];

  for (let i = 0; i < towers.length; i++) {
    for (let j = i + 1; j < towers.length; j++) {
      const t1 = towers[i], t2 = towers[j];
      if (!t1 || !t2) continue;
      const dist = Math.hypot((t2.x || 0) - (t1.x || 0), (t2.y || 0) - (t1.y || 0));
      if (dist > maxDist || dist < tileSz * 0.8) continue;

      let crossesRoad = false;
      for (const k of [0.25, 0.4, 0.5, 0.6, 0.75]) {
        const sx = t1.x + (t2.x - t1.x) * k;
        const sy = t1.y + (t2.y - t1.y) * k;
        const sc = Math.floor(sx / tileSz), sr = Math.floor(sy / tileSz);
        if (typeof pathTile !== 'undefined' && pathTile[sr] && pathTile[sr][sc]) {
          crossesRoad = true;
          break;
        }
      }
      if (!crossesRoad) continue;
      nodes.push({
        t1, t2,
        x: (t1.x + t2.x) * 0.5,
        y: (t1.y + t2.y) * 0.5,
        hitCount: 0,
        disabledT: 0
      });
    }
  }
  G.axiom.pinchNodes = nodes;
  return nodes;
}

function processPinchApertureHit(e, src, a, type, opts) {
  if (!G || !G.axiom || !e || !src || !G.axiom.pinchNodes || G.axiom.pinchNodes.length === 0) return a;
  const cfg = getAxiomCfg().aperture;
  const nodeR = cfg.nodeRadiusPx || 42;
  const node = G.axiom.pinchNodes.find(n => (n.disabledT <= 0) && (n.t1 === src || n.t2 === src) && Math.hypot((e.x || 0) - n.x, (e.y || 0) - n.y) <= nodeR + (e.r || 12));
  if (!node) return a;

  if (opts) opts.inPinch = true;
  if (e.slowT > 0) e.slowT += (cfg.slowAcidBoost || 0.35);
  if (e.acidT > 0) e.acidT += (cfg.slowAcidBoost || 0.35);

  // Apex Breaker Counter: Corridor Jammer scrambles Pinch Node on contact
  if (e.isCorridorJammer && !e.jammerCracked) {
    node.disabledT = cfg.jammerDisableSec || 4.0;
    if (G.enemies) {
      for (const ally of G.enemies) {
        if (!ally.dead && Math.hypot(ally.x - e.x, ally.y - e.y) <= 90) {
          ally.maxShield = Math.max(ally.maxShield || 0, cfg.jammerShieldGain || 90);
          ally.shield = Math.min(ally.maxShield, (ally.shield || 0) + (cfg.jammerShieldGain || 90));
        }
      }
    }
    if (typeof addText === 'function') addText(e.x, e.y - 26, '⛔ CORRIDOR SCRAMBLED!', '#a855f7', 12);
    return a;
  }

  node.hitCount = (node.hitCount || 0) + 1;
  const every = cfg.snapEveryHits || 4;
  if (node.hitCount >= every) {
    node.hitCount = 0;
    const partner = (node.t1 === src) ? node.t2 : node.t1;
    if (partner && !(partner.empT > 0)) {
      const ax = G.axiom;
      ax.pinchSnapCount = (ax.pinchSnapCount || 0) + 1;
      ax.motifFreq.aperture = (ax.motifFreq.aperture || 0) + 1;
      ax.snapArcs.push({ x1: partner.x, y1: partner.y, x2: e.x, y2: e.y, life: 0.35, maxLife: 0.35 });
      if (ax.snapArcs.length > 16) ax.snapArcs.shift();

      const snapDmg = Math.max(12, Math.round(a * (cfg.snapDmgRatio || 0.50)));
      const ch = (typeof appendChainStep === 'function') ? appendChainStep(opts && opts.chain || [src.type || 'tower'], 'pinch_aperture') : ['pinch_aperture'];
      if (opts) opts.chain = ch;
      dealDamage(e, snapDmg, type === 'cryo' ? 'cryo' : 'energy', partner, { isSnapEcho: true, isReaction: true, crit: true, chain: ch });

      if (e.isStimulusRaider && !e.raiderCracked) {
        e.raiderCracked = true;
        G.gold = (G.gold || 0) + (getAxiomCfg().treasury.raiderBounty || 45);
        if (typeof addText === 'function') addText(e.x, e.y - 30, '★ RAIDER PINCHED +45G! ★', '#fbbf24', 13);
      } else if (typeof addText === 'function') {
        addText(e.x, e.y - 24, '⫘ PINCH SNAP-ECHO!', '#e879f9', 12);
      }
      if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(ch, e.x, e.y);
    }
  }
  return a;
}

function processAeroShearDrag(e, src, a, type, opts) {
  if (!G || !G.axiom || !e) return a;
  const cfg = getAxiomCfg().aeroShear;
  const slowedFactor = (e.slowT > 0) ? (1 - (e.slowAmt || 0.35)) : 1;
  const effSpeed = (typeof e.curSpeed === 'number' ? e.curSpeed : (e.speed || 0)) * slowedFactor;
  const highSpeed = (e.speedBoostT > 0) || e.isGyroStabilizer || effSpeed >= (cfg.minSpeedPx || 95);
  if (!highSpeed) return a;

  const validSource = (src && typeof src.x === 'number') || (opts && (opts.inPinch || opts.isBeam));
  if (!validSource || (type !== 'energy' && type !== 'plasma' && !(opts && opts.inPinch))) return a;

  a *= (1 + (cfg.dmgBonus || 0.25));
  if (e.slowT > 0 && e.armor > 0) {
    e.shred = Math.min(e.armor, (e.shred || 0) + (cfg.inertiaShred || 0.15));
  }

  // Counterplay vs Void Capacitor: Aero-Shear high-velocity strike shatters crystal barrier
  if (e.isVoidCapacitor && !e.voidCracked && e.shield > 0) {
    e.voidCracked = true;
    e.shield = 0;
    if (e.type !== 'boss') e.stunT = Math.max(e.stunT || 0, 1.4);
    if (typeof addText === 'function') addText(e.x, e.y - 28, '⚡ AERO-SHATTER CRYSTAL!', '#38bdf8', 13);
  }

  const tileSz = typeof TILE !== 'undefined' ? TILE : 56;
  if (typeof addSoilTile === 'function') {
    addSoilTile(Math.floor(e.x / tileSz), Math.floor(e.y / tileSz), 'thermal_ash', cfg.ashDurSec || 4.0);
  }
  const ax = G.axiom;
  ax.aeroShearCount = (ax.aeroShearCount || 0) + 1;
  ax.motifFreq.shear = (ax.motifFreq.shear || 0) + 1;
  ax.shearTrails.push({ x: e.x, y: e.y, r: (e.r || 14) + 10, life: 0.45, maxLife: 0.45 });
  if (ax.shearTrails.length > 18) ax.shearTrails.shift();

  if (opts) opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || ['energy'], 'aero_shear') : ['aero_shear'];
  if (typeof evaluateEmergentNovelty === 'function' && opts && opts.chain) evaluateEmergentNovelty(opts.chain, e.x, e.y);
  return a;
}

function addArmorShredWithOverflow(e, shredGain) {
  if (!e || !(shredGain > 0)) return 0;
  const maxNeg = (typeof getAxiomCfg === 'function') ? (getAxiomCfg().subArmor.maxNegShred || 0.40) : 0.40;
  const curArmor = e.armor || 0;
  const curShred = e.shred || 0;
  const nextTotal = curShred + shredGain;
  if (nextTotal <= curArmor) {
    e.shred = nextTotal;
    return 0;
  }
  const overflow = nextTotal - Math.max(curArmor, curShred);
  e.shred = Math.max(curArmor, curShred);
  if (e.isVoidCapacitor && !e.voidCracked) {
    const shGain = (typeof getAxiomCfg === 'function') ? (getAxiomCfg().subArmor.capacitorShieldGain || 160) : 160;
    e.maxShield = Math.max(e.maxShield || 0, shGain);
    e.shield = Math.min(e.maxShield, (e.shield || 0) + Math.round(shGain * 0.5));
    if (typeof addText === 'function') addText(e.x, e.y - 24, '⛨ CAPACITOR ABSORB!', '#38bdf8', 12);
    return 0;
  }
  e.surplusShred = Math.min(maxNeg, (e.surplusShred || 0) + overflow);
  return e.surplusShred;
}

function applySubArmorFracture(e, src, a, type, opts) {
  if (!G || !G.axiom || !e) return a;
  const cfg = getAxiomCfg().subArmor;
  // Accumulate over-shred when enemy armor is already broken or target suffers acid/brittle/thermite hollowing
  if (e.shred > (e.armor || 0)) {
    addArmorShredWithOverflow(e, e.shred - (e.armor || 0));
  } else if (((e.armor || 0) <= (e.shred || 0) + 0.01) && (e.acidT > 0 || e.brittleT > 0 || e.thermiteT > 0)) {
    addArmorShredWithOverflow(e, 0.12);
  }

  if (!(e.surplusShred > 0)) return a;

  const amp = Math.min(cfg.maxNegShred || 0.40, e.surplusShred);
  a *= (1 + amp);
  const ax = G.axiom;
  ax.hollowFractureCount = (ax.hollowFractureCount || 0) + 1;
  ax.motifFreq.hollow = (ax.motifFreq.hollow || 0) + 1;

  // Jammer counterplay: Structural Hollowing breaks Corridor Jammer
  if (e.isCorridorJammer && !e.jammerCracked) {
    e.jammerCracked = true;
    e.shield = 0;
    G.gold = (G.gold || 0) + (getAxiomCfg().aperture.jammerBounty || 25);
    if (typeof addText === 'function') addText(e.x, e.y - 28, '❖ JAMMER HOLLOWED +25G!', '#a855f7', 13);
  }

  // On critical hits, splash Fragile Shards to 1 neighbor behind/near
  if (opts && opts.crit && G.enemies && G.enemies.length > 1) {
    const sRad = cfg.shardRadiusPx || 75;
    const neighbor = G.enemies.find(o => !o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= sRad);
    if (neighbor) {
      ax.shardSplashes.push({ x1: e.x, y1: e.y, x2: neighbor.x, y2: neighbor.y, life: 0.30, maxLife: 0.30 });
      if (ax.shardSplashes.length > 16) ax.shardSplashes.shift();
      dealDamage(neighbor, cfg.shardCritDmg || 40, 'phys', null, { isReaction: true, noReaction: true });
    }
  }
  if (opts) opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || ['phys'], 'hollow_shred') : ['hollow_shred'];
  if (typeof evaluateEmergentNovelty === 'function' && opts && opts.chain) evaluateEmergentNovelty(opts.chain, e.x, e.y);
  return a;
}

function recordMidwaveSpend(goldSpent) {
  if (!G || !G.axiom || G.state !== 'active' || !(goldSpent > 0)) return false;
  const cfg = getAxiomCfg().treasury;
  const ax = G.axiom;
  ax.midwaveSpend = (ax.midwaveSpend || 0) + goldSpent;
  ax.motifFreq.treasury = (ax.motifFreq.treasury || 0) + 1;
  if (ax.midwaveSpend >= (cfg.spendThreshold || 200)) {
    ax.midwaveSpend = 0;
    ax.stimulusT = cfg.stimulusDur || 6.0;
    ax.stimulusSurgeCount = (ax.stimulusSurgeCount || 0) + 1;
    const sW = typeof W !== 'undefined' ? W : 960;
    if (typeof addText === 'function') addText(sW / 2, 165, '★ COMBAT STIMULUS REQUISITION (+25% ATK SPD 6s)! ★', '#22c55e', 14);
    if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['economy', 'combat_stimulus'], sW / 2, 200);
    return true;
  }
  return false;
}

function amplifySkillAtPos(x, y, baseRadius, skillTag) {
  const cfg = getAxiomCfg().skillAmp;
  if (!G) return { amplified: false, mult: 1.0, radius: baseRadius || 50 };
  const detR = cfg.detectRadiusPx || 85;
  const inPinch = G.axiom && G.axiom.pinchNodes && G.axiom.pinchNodes.some(n => n.disabledT <= 0 && Math.hypot(n.x - x, n.y - y) <= detR);
  const inScrap = G.continuum && G.continuum.salvageScraps && G.continuum.salvageScraps.some(s => Math.hypot(s.x - x, s.y - y) <= detR);
  if (!inPinch && !inScrap) return { amplified: false, mult: 1.0, radius: baseRadius || 50 };

  const mult = cfg.radiusMult || 1.30;
  if (G.axiom) G.axiom.skillAmpCount = (G.axiom.skillAmpCount || 0) + 1;
  if (typeof addRing === 'function') addRing(x, y, 10, (baseRadius || 60) * mult, 0.45, '#a855f7', 3);
  if (typeof addText === 'function') addText(x, y - 34, '✦ SKILL APERTURE AMP (+30%)!', '#c084fc', 13);
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty([skillTag || 'skill', inPinch ? 'pinch_aperture' : 'salvage_inherit', 'skill_amp'], x, y);
  return { amplified: true, mult, radius: (baseRadius || 50) * mult };
}

function analyzeApexBreakerAI(wave) {
  if (!G || !G.axiom) return [];
  const cfg = getAxiomCfg().syndicate;
  const masterworks = ((G.topology && G.topology.crossAxiomCount) || 0) + ((G.harmonic && G.harmonic.apexMasterworkCount) || 0) +
    ((G.symbiosis && G.symbiosis.singularityMasterworkCount) || 0) + ((G.alchemical && G.alchemical.pentaMasterworkCount) || 0) +
    ((G.resonanceDomino && G.resonanceDomino.hexaMasterworkCount) || 0) + ((G.horizon && G.horizon.heptaMasterworkCount) || 0) +
    ((G.continuum && G.continuum.octaMasterworkCount) || 0);
  const unlocked = (wave >= (cfg.unlockWave || 5)) ||
    (wave >= (cfg.earlyUnlockWave || 3) && masterworks >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.axiom.breakerThreats = [];
    return [];
  }

  const freq = G.axiom.motifFreq || {};
  const trig = cfg.triggerCount || 2;
  const cap = Math.min(4, 1 + Math.floor(wave / 4));
  const picks = [];
  const names = [];

  if ((freq.aperture || 0) >= trig) { picks.push('corridor_jammer'); names.push('JAMMER'); }
  if ((freq.hollow || 0) >= trig) { picks.push('void_capacitor'); names.push('VOID-CAP'); }
  if ((freq.treasury || 0) >= trig || (G.gold || 0) >= 400) { picks.push('stimulus_raider'); names.push('RAIDER'); }

  G.axiom.breakerThreats = names;
  if (picks.length === 0) return [];
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateAxiomSystems(dt) {
  if (!G || !G.axiom) return;
  const ax = G.axiom;
  const cfg = getAxiomCfg();

  if (ax.stimulusT > 0) ax.stimulusT = Math.max(0, ax.stimulusT - dt);

  // Treasury Gold Capacitor accelerates skill cooldown regeneration during active wave
  if (G.state === 'active' && G.skills) {
    const steps = Math.floor((G.gold || 0) / (cfg.treasury.tierStepGold || 150));
    const bonusRatio = Math.min(cfg.treasury.maxCdBonus || 0.45, steps * (cfg.treasury.tierCdBonus || 0.15));
    if (bonusRatio > 0) {
      let ticked = false;
      for (const k in G.skills) {
        if (G.skills[k] && G.skills[k].cd > 0) {
          G.skills[k].cd = Math.max(0, G.skills[k].cd - dt * bonusRatio);
          ticked = true;
        }
      }
      if (ticked) {
        ax.treasurySurgeTicks = (ax.treasurySurgeTicks || 0) + 1;
        ax.motifFreq.treasury = (ax.motifFreq.treasury || 0) + 1;
      }
    }
  }

  // Stimulus Raider gold heist when striking road barricades
  if (G.enemies && G.barricades && G.barricades.length > 0) {
    for (const e of G.enemies) {
      if (e.dead || !e.isStimulusRaider || e.stealCd > 0) continue;
      const barHit = G.barricades.find(b => b && b.hp > 0 && Math.hypot((b.x || 0) - e.x, (b.y || 0) - e.y) <= 34);
      if (barHit) {
        e.stealCd = 4.0;
        const stolen = Math.min(G.gold || 0, cfg.treasury.raiderStealGold || 20);
        if (stolen > 0) {
          G.gold -= stolen;
          if (typeof addText === 'function') addText(e.x, e.y - 24, '-' + stolen + 'G HEIST!', '#fbbf24', 12);
        }
      }
    }
  }

  if (ax.pinchNodes && ax.pinchNodes.length > 0) {
    for (const pn of ax.pinchNodes) {
      if (pn.disabledT > 0) pn.disabledT = Math.max(0, pn.disabledT - dt);
    }
  }

  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(ax.snapArcs);
  decay(ax.shearTrails);
  decay(ax.shardSplashes);
}

/* ============================================================
   35.0 THE PARASITIC INVERSION & TIER-LADDER RESONANCE ENGINE
   ============================================================ */

function getEclipseCfg() {
  return (typeof ECLIPSE_INVERSION_CONFIG !== 'undefined') ? ECLIPSE_INVERSION_CONFIG : {
    septicHeal: { dmgMult: 1.80, acidDur: 2.0, purifierRadiusPx: 105, purifierBounty: 28 },
    shieldCircuit: { dmgRatio: 0.55, empStunDur: 0.80, circuitRadiusPx: 85, jammerBounty: 30 },
    tierLadder: { maxDistTiles: 2.5, spotDurSec: 3.0, apexDmgMult: 1.22, critBonusMult: 0.35, jammerRadiusPx: 120, jammerDisableSec: 4.5 },
    vengeance: { baseRadiusTiles: 3.2, rampageRadiusTiles: 3.8, pushPx: 45, stunDur: 1.2, rampageDur: 5.0, rampageSpeedMult: 1.35, leechShieldGain: 200, leechBounty: 45 },
    dispersion: { minDistPx: 180, streakTarget: 4, bonusGold: 15, cdCutSec: 1.5 },
    inquisitorate: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2 }
  };
}

function purifyEnemiesAround(healer) {
  if (!G || !G.enemies || !healer) return 0;
  const cfg = getEclipseCfg().septicHeal;
  const rad = cfg.purifierRadiusPx || 105;
  const pur = G.enemies.find(p => !p.dead && p.isPlaguePurifier && !p.purifierCracked && Math.hypot(p.x - healer.x, p.y - healer.y) <= rad);
  if (!pur) return 0;

  let cleansed = 0;
  for (const o of G.enemies) {
    if (o.dead || Math.hypot(o.x - pur.x, o.y - pur.y) > rad) continue;
    if (o.acidT > 0 || o.thermiteT > 0 || o.surplusShred > 0) {
      o.acidT = 0; o.thermiteT = 0; o.surplusShred = 0;
      cleansed++;
    }
  }
  if (cleansed > 0 && typeof addText === 'function') addText(pur.x, pur.y - 24, '✚ PLAGUE PURIFIED!', '#4ade80', 11);
  return cleansed;
}

function invertEnemyHealPulse(healer, target, healAmt) {
  if (!G || !G.eclipse || !healer || !target || target.dead) return false;
  if (!((target.acidT > 0) || (target.thermiteT > 0) || (target.surplusShred > 0))) return false;

  const cfg = getEclipseCfg().septicHeal;
  const dmg = Math.max(12, Math.round((healAmt || 20) * (cfg.dmgMult || 1.80)));
  const ec = G.eclipse;
  ec.septicCount = (ec.septicCount || 0) + 1;
  ec.motifFreq.septic = (ec.motifFreq.septic || 0) + 1;
  ec.septicArcs.push({ x1: healer.x, y1: healer.y, x2: target.x, y2: target.y, life: 0.45, maxLife: 0.45 });
  if (ec.septicArcs.length > 16) ec.septicArcs.shift();

  healer.acidT = Math.max(healer.acidT || 0, cfg.acidDur || 2.0);
  if (typeof dealDamage === 'function') {
    dealDamage(target, dmg, 'plasma', null, { isReaction: true, noReaction: true, chain: ['healer', 'septic_heal'] });
  }
  if (typeof addText === 'function') addText(target.x, target.y - 22, '☣ SEPTIC REVERSAL!', '#a3e635', 12);
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['healer', 'septic_heal'], target.x, target.y);
  return true;
}

function hijackCarrierShieldPulse(carrier, target, shieldGain) {
  if (!G || !G.eclipse || !carrier || !target || target.dead) return false;
  const cfg = getEclipseCfg().shieldCircuit;
  const nearCirc = G.emergent && G.emergent.surfaceConductors && G.emergent.surfaceConductors.some(sc => Math.hypot((sc.x || 0) - target.x, (sc.y || 0) - target.y) <= (cfg.circuitRadiusPx || 85));
  const nearKnot = G.horizon && G.horizon.phaseKnots && G.horizon.phaseKnots.some(kn => Math.hypot((kn.x || 0) - target.x, (kn.y || 0) - target.y) <= (cfg.circuitRadiusPx || 85));
  if (!((target.brittleT > 0) || nearCirc || nearKnot)) return false;

  const empDmg = Math.max(18, Math.round((shieldGain || 40) * (cfg.dmgRatio || 0.55)));
  const stun = cfg.empStunDur || 0.80;
  const ec = G.eclipse;
  ec.shortCircuitCount = (ec.shortCircuitCount || 0) + 1;
  ec.motifFreq.short = (ec.motifFreq.short || 0) + 1;
  ec.shortCircuitArcs.push({ x1: carrier.x, y1: carrier.y, x2: target.x, y2: target.y, life: 0.40, maxLife: 0.40 });
  if (ec.shortCircuitArcs.length > 16) ec.shortCircuitArcs.shift();

  if (target.type !== 'boss') target.stunT = Math.max(target.stunT || 0, stun);
  if (carrier.type !== 'boss') carrier.stunT = Math.max(carrier.stunT || 0, stun * 0.6);

  if (target.isLadderJammer && !target.ladderJammerCracked) {
    target.ladderJammerCracked = true;
    target.shield = 0;
    G.gold = (G.gold || 0) + (cfg.jammerBounty || 30);
    if (typeof addText === 'function') addText(target.x, target.y - 28, '⚡ JAMMER SHORT-CIRCUIT +30G!', '#f43f5e', 13);
  }
  if (typeof dealDamage === 'function') {
    dealDamage(target, empDmg, 'energy', null, { isReaction: true, isSupernova: true, noReaction: true, chain: ['carrier', 'shield_circuit'] });
    dealDamage(carrier, Math.round(empDmg * 0.65), 'energy', null, { isReaction: true, isSupernova: true, noReaction: true });
  }
  if (typeof addText === 'function') addText(target.x, target.y - 22, '⚡ SHIELD SHORT-CIRCUIT!', '#38bdf8', 12);
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['carrier', 'shield_circuit'], target.x, target.y);
  return true;
}

function rebuildTierLadders() {
  if (!G || !G.eclipse) return [];
  const cfg = getEclipseCfg().tierLadder;
  const tileSz = typeof TILE !== 'undefined' ? TILE : 56;
  const maxD = (cfg.maxDistTiles || 2.5) * tileSz;
  const links = [];
  const towers = G.towers || [];

  for (const spotter of towers) {
    if (!spotter || (spotter.tier || 0) !== 0) continue;
    for (const apex of towers) {
      if (!apex || apex === spotter || (apex.tier || 0) < 2) continue;
      if (Math.hypot((apex.x || 0) - (spotter.x || 0), (apex.y || 0) - (spotter.y || 0)) <= maxD) {
        links.push({ spotter, apex });
      }
    }
  }
  G.eclipse.ladders = links;
  return links;
}

function processTierLadderHit(e, src, a, opts) {
  if (!G || !G.eclipse || !e || !src) return a;
  if (!G.eclipse.ladders || G.eclipse.ladders.length === 0) return a;
  const cfg = getEclipseCfg().tierLadder;
  const ec = G.eclipse;

  if (e.isLadderJammer && !e.ladderJammerCracked && G.enemies) {
    ec.ladderDisabledT = Math.max(ec.ladderDisabledT || 0, cfg.jammerDisableSec || 4.5);
    if (typeof addText === 'function') addText(e.x, e.y - 24, '⛔ TIER LADDER JAMMED!', '#f43f5e', 11);
    return a;
  }
  if ((ec.ladderDisabledT || 0) > 0) return a;

  // T0 Spotter marks enemy
  if ((src.tier || 0) === 0 && ec.ladders.some(l => l.spotter === src)) {
    e.apexSpotT = cfg.spotDurSec || 3.0;
    ec.ladderSpotCount = (ec.ladderSpotCount || 0) + 1;
    ec.motifFreq.ladder = (ec.motifFreq.ladder || 0) + 1;
    return a;
  }

  // T2 Apex consumes/amplifies Spotter Lock
  if ((src.tier || 0) >= 2 && (e.apexSpotT || 0) > 0 && ec.ladders.some(l => l.apex === src)) {
    a *= (cfg.apexDmgMult || 1.22);
    if (opts) {
      opts.crit = true;
      a *= (1 + (cfg.critBonusMult || 0.35));
      opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [src.type || 'tower'], 'tier_ladder') : ['tier_ladder'];
    }
    if (e.isPlaguePurifier && !e.purifierCracked) {
      e.purifierCracked = true;
      e.shield = 0;
      G.gold = (G.gold || 0) + (getEclipseCfg().septicHeal.purifierBounty || 28);
      if (typeof addText === 'function') addText(e.x, e.y - 30, '★ PURIFIER CRACKED +28G! ★', '#4ade80', 13);
    } else if (e.isCrowdSplitter && !e.splitterCracked) {
      e.splitterCracked = true;
      e.shield = 0;
      G.gold = (G.gold || 0) + (typeof getArbitrageCfg === 'function' ? (getArbitrageCfg().crowd.splitterBounty || 40) : 40);
      if (typeof addText === 'function') addText(e.x, e.y - 30, '★ SPLITTER CRACKED +40G! ★', '#38bdf8', 13);
    } else if (typeof addText === 'function') {
      addText(e.x, e.y - 26, '▲ APEX TIER LOCK!', '#fde047', 12);
    }
    if (typeof evaluateEmergentNovelty === 'function' && opts && opts.chain) evaluateEmergentNovelty(opts.chain, e.x, e.y);
  }
  return a;
}

function triggerBastionVengeance(bx, by, fromLeak) {
  if (!G || !G.eclipse) return false;
  const cfg = getEclipseCfg().vengeance;
  const ec = G.eclipse;
  const basePt = typeof BASE_PT !== 'undefined' ? BASE_PT : { x: bx || 800, y: by || 300 };
  const px = typeof bx === 'number' ? bx : basePt.x;
  const py = typeof by === 'number' ? by : basePt.y;

  ec.vengeanceCount = (ec.vengeanceCount || 0) + 1;
  ec.motifFreq.vengeance = (ec.motifFreq.vengeance || 0) + 1;
  ec.rampageT = cfg.rampageDur || 5.0;
  ec.vengeanceRings.push({ x: px, y: py, r: 170, life: 0.55, maxLife: 0.55 });
  if (ec.vengeanceRings.length > 8) ec.vengeanceRings.shift();

  if (G.enemies) {
    // Check Bastion Leech counter near perimeter
    const leech = G.enemies.find(l => !l.dead && l.isBastionLeech && Math.hypot(l.x - px, l.y - py) <= 220);
    if (leech) {
      const shG = cfg.leechShieldGain || 200;
      leech.maxShield = Math.max(leech.maxShield || 0, shG);
      leech.shield = Math.min(leech.maxShield, (leech.shield || 0) + shG);
      if (typeof addText === 'function') addText(leech.x, leech.y - 26, '⛨ BASTION LEECH ABSORB!', '#f59e0b', 12);
      return false;
    }

    const pushPx = cfg.pushPx || 45;
    for (const e of G.enemies) {
      if (e.dead || e.isAnchor) continue;
      if (e.type !== 'boss') e.stunT = Math.max(e.stunT || 0, cfg.stunDur || 1.2);
      if (typeof e.d === 'number' && e.d > 0) e.d = Math.max(0, e.d - pushPx);
      else e.x -= pushPx;
      if (typeof resolveKineticBumperCollision === 'function') {
        resolveKineticBumperCollision(e, pushPx, ['bastion_vengeance'], 0);
      }
    }
  }
  if (typeof addText === 'function') addText(px - 30, py - 36, fromLeak ? '★ CITADEL VENGEANCE PULSE! ★' : '★ PERIMETER AEGIS RAMPAGE! ★', '#f43f5e', 14);
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['citadel', 'bastion_vengeance'], px, py);
  return true;
}

function checkPerimeterVengeanceOnKill(kx, ky) {
  if (!G || !G.eclipse || (G.lives || 20) >= 20) return false;
  const basePt = typeof BASE_PT !== 'undefined' ? BASE_PT : null;
  if (!basePt || typeof kx !== 'number') return false;
  const radPx = (getEclipseCfg().vengeance.baseRadiusTiles || 3.2) * (typeof TILE !== 'undefined' ? TILE : 56);
  if (Math.hypot(kx - basePt.x, ky - basePt.y) <= radPx) {
    return triggerBastionVengeance(basePt.x, basePt.y, false);
  }
  return false;
}

function evaluateSpreadKillBonus(kx, ky, chain) {
  if (!G || !G.eclipse || typeof kx !== 'number' || typeof ky !== 'number') return false;
  const cfg = getEclipseCfg().dispersion;
  const ec = G.eclipse;
  if (typeof ec.lastKillX === 'number' && typeof ec.lastKillY === 'number') {
    const dist = Math.hypot(kx - ec.lastKillX, ky - ec.lastKillY);
    if (dist >= (cfg.minDistPx || 180)) {
      ec.dispersionStreak = (ec.dispersionStreak || 0) + 1;
    } else {
      ec.dispersionStreak = 0;
    }
  }
  ec.lastKillX = kx;
  ec.lastKillY = ky;

  if (ec.dispersionStreak >= (cfg.streakTarget || 4)) {
    ec.dispersionStreak = 0;
    ec.dispersionCount = (ec.dispersionCount || 0) + 1;
    G.gold = (G.gold || 0) + (cfg.bonusGold || 15);
    if (G.skills) {
      for (const k in G.skills) {
        if (G.skills[k] && G.skills[k].cd > 0) G.skills[k].cd = Math.max(0, G.skills[k].cd - (cfg.cdCutSec || 1.5));
      }
    }
    if (typeof addText === 'function') addText(kx, ky - 26, '✦ MULTI-FRONT CONVERGENCE +' + (cfg.bonusGold || 15) + 'G! ✦', '#38bdf8', 13);
    if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(appendChainStep(chain || ['kill'], 'multi_front'), kx, ky);
    return true;
  }
  return false;
}

function analyzeEclipseInquisitorate(wave) {
  if (!G || !G.eclipse) return [];
  const cfg = getEclipseCfg().inquisitorate;
  const masterworks = ((G.topology && G.topology.crossAxiomCount) || 0) + ((G.harmonic && G.harmonic.apexMasterworkCount) || 0) +
    ((G.symbiosis && G.symbiosis.singularityMasterworkCount) || 0) + ((G.alchemical && G.alchemical.pentaMasterworkCount) || 0) +
    ((G.resonanceDomino && G.resonanceDomino.hexaMasterworkCount) || 0) + ((G.horizon && G.horizon.heptaMasterworkCount) || 0) +
    ((G.continuum && G.continuum.octaMasterworkCount) || 0) + ((G.axiom && G.axiom.nonaMasterworkCount) || 0);
  const unlocked = (wave >= (cfg.unlockWave || 5)) ||
    (wave >= (cfg.earlyUnlockWave || 3) && masterworks >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.eclipse.inquisitorThreats = [];
    return [];
  }

  const freq = G.eclipse.motifFreq || {};
  const trig = cfg.triggerCount || 2;
  const cap = Math.min(4, 1 + Math.floor(wave / 4));
  const picks = [];
  const names = [];

  if ((freq.septic || 0) >= trig) { picks.push('plague_purifier'); names.push('PURIFIER'); }
  if ((freq.ladder || 0) >= trig) { picks.push('ladder_jammer'); names.push('L-JAMMER'); }
  if ((freq.vengeance || 0) >= trig || (G.lives || 20) < 16) { picks.push('bastion_leech'); names.push('LEECH'); }

  G.eclipse.inquisitorThreats = names;
  if (picks.length === 0) return [];
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateEclipseSystems(dt) {
  if (!G || !G.eclipse) return;
  const ec = G.eclipse;
  if (ec.rampageT > 0) ec.rampageT = Math.max(0, ec.rampageT - dt);
  if (ec.ladderDisabledT > 0) ec.ladderDisabledT = Math.max(0, ec.ladderDisabledT - dt);

  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(ec.septicArcs);
  decay(ec.shortCircuitArcs);
  decay(ec.vengeanceRings);
}

/* ============================================================
   36.0 THE BRANCH DIPOLE, RELAY QUENCH & CROWD COMPRESSION ENGINE
   ============================================================ */

function getArbitrageCfg() {
  return (typeof PARADOX_ARBITRAGE_CONFIG !== 'undefined') ? PARADOX_ARBITRAGE_CONFIG : {
    dipole: { windowSec: 2.5, dmgMult: 1.28, armorShred: 0.18, stunDur: 1.0, blastRatio: 0.35, blastRadiusPx: 65, breakerRadiusPx: 115, breakerArmorGain: 45, breakerBounty: 32 },
    ambush: { exposeDurSec: 3.0, critBonusMult: 0.40, bountyGold: 8 },
    relayQuench: { radiusTiles: 2.6, shutdownCutSec: 1.5, vaporDmg: 40, vaporSlowDur: 1.5, heatCool: 25, leechExtendSec: 0.8, leechBounty: 35 },
    crowd: { minCount: 3, radiusPx: 48, baseDmg: 22, perUnitDmg: 8, shieldDrain: 35, splitterShieldGain: 110, splitterPushPx: 42, splitterBounty: 40 },
    veteran: { killsPerRank: 10, maxRanks: 5, speedPerRank: 0.06 },
    directorate: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2 }
  };
}

function processBranchDipoleHit(e, src, a, type, opts) {
  if (!G || !G.arbitrage || !e || !src || (src.branch !== 'A' && src.branch !== 'B')) return a;
  const cfg = getArbitrageCfg().dipole;
  const now = typeof G.time === 'number' ? G.time : 0;
  const prevB = e.dipoleBranch;
  const prevT = e.dipoleType;
  const prevTime = typeof e.dipoleTime === 'number' ? e.dipoleTime : -9;

  if ((prevB === 'A' || prevB === 'B') && prevB !== src.branch && prevT !== src.type && (now - prevTime) <= (cfg.windowSec || 2.5)) {
    e.dipoleBranch = null;
    e.dipoleType = null;

    // Paradox Arbitrage Counter: Dipole Breaker dampens convergence within radius
    const brk = (G.enemies || []).find(o => !o.dead && o.isDipoleBreaker && !o.dipoleCracked && Math.hypot((o.x || 0) - e.x, (o.y || 0) - e.y) <= (cfg.breakerRadiusPx || 115));
    if (brk) {
      brk.maxShield = Math.max(brk.maxShield || 0, cfg.breakerArmorGain || 45);
      brk.shield = Math.min(brk.maxShield, (brk.shield || 0) + (cfg.breakerArmorGain || 45));
      if (typeof addText === 'function') addText(brk.x, brk.y - 24, '⛨ DIPOLE ABSORBED!', '#c084fc', 12);
      return a * 0.85;
    }

    a *= (cfg.dmgMult || 1.28);
    if (typeof addArmorShredWithOverflow === 'function') {
      addArmorShredWithOverflow(e, cfg.armorShred || 0.18);
    } else if (e.armor > 0) {
      e.shred = Math.min(e.armor, (e.shred || 0) + (cfg.armorShred || 0.18));
    }

    if (src.type === 'cryo' || src.type === 'tesla' || prevT === 'cryo' || prevT === 'tesla') {
      if (e.type !== 'boss') e.stunT = Math.max(e.stunT || 0, cfg.stunDur || 1.0);
    } else if (G.enemies) {
      const blastR = cfg.blastRadiusPx || 65;
      const splashD = Math.max(10, Math.round(a * (cfg.blastRatio || 0.35)));
      for (const o of G.enemies) {
        if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= blastR) {
          dealDamage(o, splashD, 'phys', null, { isDipoleSplash: true, isReaction: true, noReaction: true });
        }
      }
    }

    const ar = G.arbitrage;
    ar.dipoleCount = (ar.dipoleCount || 0) + 1;
    ar.motifFreq.dipole = (ar.motifFreq.dipole || 0) + 1;
    if (typeof src.x === 'number') {
      ar.dipoleArcs.push({ x1: src.x, y1: src.y, x2: e.x, y2: e.y, life: 0.35, maxLife: 0.35 });
      if (ar.dipoleArcs.length > 16) ar.dipoleArcs.shift();
    }
    if (opts) opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [src.type || 'tower'], 'branch_dipole') : ['branch_dipole'];
    if (typeof addText === 'function') addText(e.x, e.y - 24, '⚛ BRANCH DIPOLE A×B!', '#c084fc', 12);
    if (typeof evaluateEmergentNovelty === 'function' && opts && opts.chain) evaluateEmergentNovelty(opts.chain, e.x, e.y);
    return a;
  }

  e.dipoleBranch = src.branch;
  e.dipoleType = src.type;
  e.dipoleTime = now;
  return a;
}

function processStealthAmbush(e, src, a, opts) {
  if (!G || !G.arbitrage || !e) return a;
  const cfg = getArbitrageCfg().ambush;

  if ((e.stealth || e.burrowed) && (e.revealT || 0) > 0 && !e.ambushConsumed) {
    e.ambushExposedT = Math.max(e.ambushExposedT || 0, cfg.exposeDurSec || 3.0);
    e.ambushConsumed = true;
    a *= (1 + (cfg.critBonusMult || 0.40));
    if (opts) {
      opts.crit = true;
      opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [src && src.type || 'tower'], 'ambush_crit') : ['ambush_crit'];
    }
    G.arbitrage.ambushCount = (G.arbitrage.ambushCount || 0) + 1;
    G.arbitrage.motifFreq.ambush = (G.arbitrage.motifFreq.ambush || 0) + 1;
    if (typeof addText === 'function') addText(e.x, e.y - 26, '👁 AMBUSH CRIT +40%!', '#38bdf8', 12);
    if (typeof evaluateEmergentNovelty === 'function' && opts && opts.chain) evaluateEmergentNovelty(opts.chain, e.x, e.y);
  }

  // Counterplay vs Dipole Breaker: Ambush Crit or Sub-Armor Hollowing cracks Dipole Breaker
  if (e.isDipoleBreaker && !e.dipoleCracked && ((opts && opts.crit && (e.ambushExposedT > 0 || e.surplusShred > 0)) || e.surplusShred >= 0.25)) {
    e.dipoleCracked = true;
    e.shield = 0;
    G.gold = (G.gold || 0) + (getArbitrageCfg().dipole.breakerBounty || 32);
    if (typeof addText === 'function') addText(e.x, e.y - 30, '★ DIPOLE BREAKER CRACKED +32G! ★', '#c084fc', 13);
  }
  return a;
}

function quenchOverheatedRelay(cx, cy, cryoSrc) {
  if (!G || !G.arbitrage || !G.towers) return 0;
  const cfg = getArbitrageCfg().relayQuench;
  const tileSz = typeof TILE !== 'undefined' ? TILE : 56;
  const radPx = (cfg.radiusTiles || 2.6) * tileSz;
  let quenched = 0;

  for (const tw of G.towers) {
    if (tw && tw.type === 'relay' && (tw.shutdownT || 0) > 0 && Math.hypot((tw.x || 0) - cx, (tw.y || 0) - cy) <= radPx) {
      tw.shutdownT = Math.max(0, tw.shutdownT - (cfg.shutdownCutSec || 1.5));
      quenched++;

      const ar = G.arbitrage;
      ar.quenchCount = (ar.quenchCount || 0) + 1;
      ar.motifFreq.quench = (ar.motifFreq.quench || 0) + 1;
      ar.quenchRings.push({ x: tw.x, y: tw.y, r: radPx * 0.75, life: 0.45, maxLife: 0.45 });
      if (ar.quenchRings.length > 10) ar.quenchRings.shift();

      // Cool surrounding towers & blast cold vapor
      for (const adj of G.towers) {
        if (adj && typeof adj.heat === 'number' && Math.hypot((adj.x || 0) - tw.x, (adj.y || 0) - tw.y) <= radPx) {
          adj.heat = Math.max(0, adj.heat - (cfg.heatCool || 25));
        }
      }
      if (G.enemies) {
        for (const foe of G.enemies) {
          if (!foe.dead && Math.hypot(foe.x - tw.x, foe.y - tw.y) <= radPx * 0.85) {
            foe.slowT = Math.max(foe.slowT || 0, cfg.vaporSlowDur || 1.5);
            foe.slowAmt = Math.max(foe.slowAmt || 0, 0.35);
            dealDamage(foe, cfg.vaporDmg || 40, 'cryo', cryoSrc || null, { isReaction: true, noReaction: true });
          }
        }
      }
      if (typeof addText === 'function') addText(tw.x, tw.y - 26, '❄ RELAY QUENCH (-1.5s)!', '#38bdf8', 12);
      if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['cryo', 'relay_quench'], tw.x, tw.y);
    }
  }
  return quenched;
}

function processCrowdCompression(e, src, a, type, opts) {
  if (!G || !G.arbitrage || !G.enemies || !e || !src || typeof src.x !== 'number') return 0;
  const okType = src.type === 'plasma' || src.type === 'rail' || src.type === 'tesla' || (src.type && src.type.startsWith('fusion_'));
  const isUpgraded = (src.tier >= 1) || (src.type && src.type.startsWith('fusion_'));
  if (!okType || !isUpgraded) return 0;

  const cfg = getArbitrageCfg().crowd;
  const rad = cfg.radiusPx || 48;
  const pack = G.enemies.filter(o => !o.dead && Math.hypot((o.x || 0) - e.x, (o.y || 0) - e.y) <= rad);
  if (pack.length < (cfg.minCount || 3)) return 0;

  const shockDmg = (cfg.baseDmg || 22) + (cfg.perUnitDmg || 8) * pack.length;
  const shDrain = cfg.shieldDrain || 35;
  const ar = G.arbitrage;
  ar.crowdCount = (ar.crowdCount || 0) + 1;
  ar.motifFreq.crowd = (ar.motifFreq.crowd || 0) + 1;
  ar.crowdRings.push({ x: e.x, y: e.y, r: rad, life: 0.40, maxLife: 0.40 });
  if (ar.crowdRings.length > 14) ar.crowdRings.shift();

  for (const o of pack) {
    if (o.dead) continue;
    o.shield = Math.max(0, (o.shield || 0) - shDrain);
    if (o.isQuenchLeech && !o.quenchCracked) {
      o.quenchCracked = true;
      if (o.type !== 'boss') o.stunT = Math.max(o.stunT || 0, 1.5);
      G.gold = (G.gold || 0) + (getArbitrageCfg().relayQuench.leechBounty || 35);
      if (typeof addText === 'function') addText(o.x, o.y - 28, '★ QUENCH LEECH SHATTERED +35G! ★', '#fb7185', 13);
    }
    dealDamage(o, shockDmg, 'energy', null, { isCrowdShock: true, isReaction: true, noReaction: true });
  }
  const ch = (typeof appendChainStep === 'function') ? appendChainStep(opts && opts.chain || [src.type], 'crowd_compression') : ['crowd_compression'];
  if (opts) opts.chain = ch;
  if (typeof addText === 'function') addText(e.x, e.y - 26, '🔊 CROWD SHOCK x' + pack.length + '!', '#38bdf8', 12);
  if (typeof triggerRubbleEcho === 'function') triggerRubbleEcho(e.x, e.y, src, ch);
  if (typeof triggerSympatheticDetonation === 'function') triggerSympatheticDetonation(e.x, e.y, null, null, rad, src);
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(ch, e.x, e.y);
  return pack.length;
}

function checkTowerVeteranMilestone(t) {
  if (!G || !G.arbitrage || !t || typeof t.kills !== 'number') return false;
  const cfg = getArbitrageCfg().veteran;
  const perRank = cfg.killsPerRank || 10;
  const targetRank = Math.min(cfg.maxRanks || 5, Math.floor(t.kills / perRank));
  if (targetRank <= (t.veteranRank || 0)) return false;

  t.veteranRank = targetRank;
  t.cd = 0;
  G.arbitrage.veteranCount = (G.arbitrage.veteranCount || 0) + 1;
  if (typeof addRing === 'function') addRing(t.x, t.y, 8, 48, 0.45, '#fde047', 3);
  if (typeof addText === 'function') addText(t.x, t.y - 26, '★ VETERAN RANK ' + targetRank + ' (+6% SPD)! ★', '#fde047', 12);
  if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty([t.type || 'tower', 'veteran_surge'], t.x, t.y);
  return true;
}

function analyzeParadoxArbitrage(wave) {
  if (!G || !G.arbitrage) return [];
  const cfg = getArbitrageCfg().directorate;
  const masterworks = ((G.topology && G.topology.crossAxiomCount) || 0) + ((G.harmonic && G.harmonic.apexMasterworkCount) || 0) +
    ((G.symbiosis && G.symbiosis.singularityMasterworkCount) || 0) + ((G.alchemical && G.alchemical.pentaMasterworkCount) || 0) +
    ((G.resonanceDomino && G.resonanceDomino.hexaMasterworkCount) || 0) + ((G.horizon && G.horizon.heptaMasterworkCount) || 0) +
    ((G.continuum && G.continuum.octaMasterworkCount) || 0) + ((G.axiom && G.axiom.nonaMasterworkCount) || 0) +
    ((G.eclipse && G.eclipse.decaMasterworkCount) || 0);
  const unlocked = (wave >= (cfg.unlockWave || 5)) ||
    (wave >= (cfg.earlyUnlockWave || 3) && masterworks >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.arbitrage.arbitrageThreats = [];
    return [];
  }

  const freq = G.arbitrage.motifFreq || {};
  const trig = cfg.triggerCount || 2;
  const cap = Math.min(4, 1 + Math.floor(wave / 4));
  const picks = [];
  const names = [];

  if ((freq.dipole || 0) >= trig) { picks.push('dipole_breaker'); names.push('DIPOLE-B'); }
  if ((freq.quench || 0) >= trig) { picks.push('quench_leech'); names.push('QUENCH-L'); }
  if ((freq.crowd || 0) >= trig) { picks.push('crowd_splitter'); names.push('SPLITTER'); }

  G.arbitrage.arbitrageThreats = names;
  if (picks.length === 0) return [];
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateArbitrageSystems(dt) {
  if (!G || !G.arbitrage) return;
  const ar = G.arbitrage;
  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(ar.dipoleArcs);
  decay(ar.quenchRings);
  decay(ar.crowdRings);
}

/* ============================================================
   BASTION TD 37.0: THE BALLISTIC INTERCEPTION, REAR-ARC FLANK
   & HARMONIC FREQUENCY ENGINE (RESONANCE VINDICATOR)
   ============================================================ */
function getVindicatorCfg() {
  if (typeof RESONANCE_VINDICATOR_CONFIG !== 'undefined') return RESONANCE_VINDICATOR_CONFIG;
  return {
    skyShear: { interceptDist: 28, splashMult: 1.45, dmgMult: 1.35, shieldStrip: 75, deflectorRadius: 120, deflectShield: 90, interceptorBounty: 34 },
    flank: { maxAngleRad: 0.96, armorBypass: 0.50, dmgMult: 1.25, surplusShred: 0.10, exposedDur: 3.5, turtleMult: 0.70, turtleBounty: 36 },
    freqResonance: { highThreshold: 49.5, lowThreshold: 49.2, energyCritBonus: 0.18, energyDmgMult: 1.12, kineticRateBonus: 0.28, cryoRestoreHz: 0.6, relayRestoreRate: 0.25, drainerHzPerSec: 0.5, drainerResetHz: 1.5, drainerBounty: 42 },
    rubbleEcho: { triggerRadius: 82, echoRadius: 78, dmg: 45, stunDur: 0.7, minInterval: 0.35 },
    surgical: { maxOverkillPct: 0.12, minTargetMaxHp: 100, bountyGold: 12, heatCool: 10 },
    masterwork: { minEraCount: 12, rewardGold: 600, rewardCores: 10 },
    vindicatorAI: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2 }
  };
}

function interceptPlasmaOrbWithRay(x1, y1, x2, y2, raySrc) {
  if (!G || !G.proj || G.proj.length === 0 || typeof distToSeg !== 'function') return 0;
  const cfg = getVindicatorCfg().skyShear;
  let hits = 0;
  for (let i = G.proj.length - 1; i >= 0; i--) {
    const p = G.proj[i];
    const isOrb = p && !p._intercepted && (p.type === 'singularity_orb' || p.type === 'plasma' || (!p.type && typeof p.splash === 'number'));
    if (!isOrb) continue;
    if (distToSeg(p.x, p.y, x1, y1, x2, y2) <= (cfg.interceptDist || 28)) {
      p._intercepted = true;
      G.proj.splice(i, 1);
      hits++;

      const deflector = (G.enemies || []).find(o => !o.dead && o.isBeamInterceptor && !o.interceptorCracked && Math.hypot(o.x - p.x, o.y - p.y) <= (cfg.deflectorRadius || 120));
      if (deflector) {
        let ally = deflector;
        let bestD = Infinity;
        for (const o of (G.enemies || [])) {
          if (o.dead || o === deflector) continue;
          const d = Math.hypot(o.x - deflector.x, o.y - deflector.y);
          if (d <= (cfg.deflectorRadius || 120) && d < bestD) { bestD = d; ally = o; }
        }
        const shAdd = cfg.deflectShield || 90;
        ally.shield = (ally.shield || 0) + shAdd;
        ally.maxShield = Math.max(ally.maxShield || 0, ally.shield);
        if (G.vindicator && G.vindicator.skyShearArcs) {
          G.vindicator.skyShearArcs.push({ x1: p.x, y1: p.y, x2: ally.x, y2: ally.y, life: 0.45, maxLife: 0.45, deflected: true, r: 42 });
          if (G.vindicator.skyShearArcs.length > 16) G.vindicator.skyShearArcs.shift();
        }
        if (typeof burst === 'function') burst(p.x, p.y, 10, '#22d3ee', 95, 0.35, 2.5, true);
        if (typeof addText === 'function') addText(ally.x, ally.y - 24, '+' + shAdd + ' SHIELD DEFLECTED', '#22d3ee', 12);
        continue;
      }

      p.splash = (p.splash || 55) * (cfg.splashMult || 1.45);
      p.dmg = (p.dmg || 80) * (cfg.dmgMult || 1.35);
      p.skyShear = true;
      p.chain = (typeof appendChainStep === 'function') ? appendChainStep(p.chain || ['plasma'], 'sky_shear') : ['plasma', 'sky_shear'];
      if (G.vindicator) {
        G.vindicator.skyShearCount = (G.vindicator.skyShearCount || 0) + 1;
        G.vindicator.motifFreq.intercept = (G.vindicator.motifFreq.intercept || 0) + 1;
        if (G.vindicator.skyShearArcs) {
          G.vindicator.skyShearArcs.push({ x1, y1, x2: p.x, y2: p.y, life: 0.45, maxLife: 0.45, deflected: false, r: p.splash });
          if (G.vindicator.skyShearArcs.length > 16) G.vindicator.skyShearArcs.shift();
        }
      }
      if (typeof addRing === 'function') addRing(p.x, p.y, 8, p.splash, 0.45, '#f43f5e', 4);
      if (typeof addText === 'function') addText(p.x, p.y - 24, '★ SKY-SHEAR INTERCEPT! ★', '#f43f5e', 14);
      if (typeof explode === 'function') explode(p);
      if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(p.chain, p.x, p.y);
    }
  }
  return hits;
}

function isRearFlankHit(e, opts) {
  if (!e || e.titanId || !opts || typeof opts.fromAngle !== 'number' || typeof e.ang !== 'number') return false;
  if (opts.isSupernova) return false;
  if (opts.isReaction && !opts.isSnapEcho && !opts.isDipoleBlast) return false;
  const maxRad = getVindicatorCfg().flank.maxAngleRad || 0.96;
  let diff = opts.fromAngle - e.ang;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return Math.abs(diff) <= maxRad;
}

function processFlankWeakpoint(e, src, a, type, opts) {
  if (!isRearFlankHit(e, opts)) return a;
  const cfg = getVindicatorCfg().flank;
  if (e.isRearTurtle && !e.turtleCracked) {
    if (opts) opts.crit = false;
    return a * (cfg.turtleMult || 0.70);
  }
  const remArmor = Math.max(0, (e.armor || 0) - (e.shred || 0));
  if (opts && !opts._flankArmorBypassed && type === 'phys' && remArmor > 0) {
    const bypass = cfg.armorBypass !== undefined ? cfg.armorBypass : 0.50;
    const oldMult = Math.max(0.05, 1 - remArmor);
    const newMult = Math.max(0.05, 1 - remArmor * (1 - bypass));
    a *= (newMult / oldMult);
    opts._flankArmorBypassed = true;
  }
  a *= (cfg.dmgMult || 1.25);
  e.exposedFlank = Math.max(e.exposedFlank || 0, cfg.exposedDur || 3.5);
  e.emergentTags = e.emergentTags || [];
  if (!e.emergentTags.includes('rear_flank')) e.emergentTags.push('rear_flank');
  if (opts) opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [type], 'rear_flank') : ['rear_flank'];
  if (remArmor <= 0.001 && typeof addArmorShredWithOverflow === 'function') {
    addArmorShredWithOverflow(e, cfg.surplusShred || 0.10, src);
  }
  if (G && G.vindicator) {
    G.vindicator.flankHits = (G.vindicator.flankHits || 0) + 1;
    G.vindicator.motifFreq.flank = (G.vindicator.motifFreq.flank || 0) + 1;
  }
  if (e.isBeamInterceptor && !e.interceptorCracked) {
    e.interceptorCracked = true;
    const bGold = getVindicatorCfg().skyShear.interceptorBounty || 34;
    if (G) G.gold = (G.gold || 0) + bGold;
    if (typeof addText === 'function') addText(e.x, e.y - 24, '+' + bGold + 'G INTERCEPTOR FLANKED', '#22d3ee', 12);
  }
  return a;
}

function applyGridFreqResonance(e, src, a, type, opts) {
  if (!G || !e) return a;
  const cfg = getVindicatorCfg();
  if (e.isBeamInterceptor && !e.interceptorCracked && e.ambushExposedT > 0) {
    e.interceptorCracked = true;
    const bGold = cfg.skyShear.interceptorBounty || 34;
    G.gold = (G.gold || 0) + bGold;
    if (typeof addText === 'function') addText(e.x, e.y - 24, '+' + bGold + 'G DRONE AMBUSHED', '#22d3ee', 12);
  }
  if (e.isRearTurtle && !e.turtleCracked && opts && (opts.isSkyShear || opts.isSnapEcho || (opts.chain && (opts.chain.includes('sky_shear') || opts.chain.includes('pinch_snap') || opts.chain.includes('pinch_aperture'))))) {
    e.turtleCracked = true;
    const tGold = cfg.flank.turtleBounty || 36;
    G.gold = (G.gold || 0) + tGold;
    if (typeof addText === 'function') addText(e.x, e.y - 24, '+' + tGold + 'G CARAPACE CRACKED', '#fbbf24', 12);
  }
  const hasRelay = !!(G.towers && G.towers.some(tw => tw && tw.type === 'relay' && !(tw.shutdownT > 0)));
  if (e.isFreqDrainer && !e.drainerCracked && type === 'cryo' && hasRelay) {
    e.drainerCracked = true;
    const fReset = cfg.freqResonance.drainerResetHz || 1.5;
    const fGold = cfg.freqResonance.drainerBounty || 42;
    G.gridFreq = Math.min(50.0, (typeof G.gridFreq === 'number' ? G.gridFreq : 48.0) + fReset);
    G.gold = (G.gold || 0) + fGold;
    if (typeof addText === 'function') addText(e.x, e.y - 24, '+' + fReset + 'Hz +' + fGold + 'G LEACH RESET', '#f472b6', 12);
  }
  if (typeof G.gridFreq !== 'number' || !src || typeof src.x !== 'number') return a;

  const fCfg = cfg.freqResonance;
  const isEnergyLike = type === 'energy' || type === 'plasma' || (src.type && (src.type === 'tesla' || src.type === 'plasma' || src.type === 'ion_uplink' || src.type === 'fusion_deathray'));
  const isTuned = (src.tier >= 1) || (src.type && src.type.startsWith('fusion_')) || src.type === 'ion_uplink' || (opts && opts.forceFreqCrit) || (G.vindicator && G.vindicator.freqSurgeT > 0) || hasRelay;
  if (G.gridFreq >= (fCfg.highThreshold || 49.5) && isEnergyLike && isTuned) {
    a *= (fCfg.energyDmgMult || 1.12);
    if (opts && !opts.crit && (opts.forceFreqCrit || Math.random() < (fCfg.energyCritBonus || 0.18))) {
      opts.crit = true;
      a *= 1.5;
    }
    e.emergentTags = e.emergentTags || [];
    if (!e.emergentTags.includes('freq_lock')) e.emergentTags.push('freq_lock');
    if (G.vindicator) {
      G.vindicator.freqLockHits = (G.vindicator.freqLockHits || 0) + 1;
      G.vindicator.motifFreq.freq = (G.vindicator.motifFreq.freq || 0) + 1;
      G.vindicator.freqSurgeT = Math.max(G.vindicator.freqSurgeT || 0, 0.45);
    }
  } else if (G.gridFreq < (fCfg.lowThreshold || 49.2) && src.type && (src.type === 'gatling' || src.type === 'rail')) {
    e.emergentTags = e.emergentTags || [];
    if (!e.emergentTags.includes('freq_lock')) e.emergentTags.push('freq_lock');
    if (G.vindicator) {
      G.vindicator.sagSurgeHits = (G.vindicator.sagSurgeHits || 0) + 1;
      G.vindicator.motifFreq.freq = (G.vindicator.motifFreq.freq || 0) + 1;
    }
  }
  return a;
}

function stabilizeGridFrequency(hzGain, src) {
  if (!G || typeof G.gridFreq !== 'number') return 50.0;
  const cfg = getVindicatorCfg().freqResonance;
  const gain = (typeof hzGain === 'number') ? hzGain : (cfg.cryoRestoreHz || 0.6);
  G.gridFreq = Math.max(45.0, Math.min(50.0, G.gridFreq + gain));
  if (G.vindicator) G.vindicator.freqSurgeT = Math.max(G.vindicator.freqSurgeT || 0, 0.40);
  if (src && src.type === 'cryo' && G.towers && G.towers.some(tw => tw && tw.type === 'relay' && !(tw.shutdownT > 0))) {
    for (const o of (G.enemies || [])) {
      if (!o.dead && o.isFreqDrainer && !o.drainerCracked && Math.hypot(o.x - src.x, o.y - src.y) <= 180) {
        o.drainerCracked = true;
        G.gridFreq = Math.min(50.0, G.gridFreq + (cfg.drainerResetHz || 1.5));
        G.gold = (G.gold || 0) + (cfg.drainerBounty || 42);
        if (typeof addText === 'function') addText(o.x, o.y - 24, '+' + (cfg.drainerResetHz || 1.5) + 'Hz +42G LEACH RESET', '#f472b6', 12);
      }
    }
  }
  return G.gridFreq;
}

function triggerRubbleEcho(ex, ey, src, chain) {
  if (!G || !G.destructibleCrags || G.destructibleCrags.length === 0 || !G.enemies) return 0;
  const cfg = getVindicatorCfg().rubbleEcho;
  let totalHit = 0;
  for (const crag of G.destructibleCrags) {
    if (!crag || crag._echoCd > 0) continue;
    if (Math.hypot((crag.x || 0) - ex, (crag.y || 0) - ey) <= (cfg.triggerRadius || 82)) {
      crag._echoCd = cfg.minInterval || 0.35;
      const echoCh = (typeof appendChainStep === 'function') ? appendChainStep(chain || ['plasma'], 'rubble_echo') : ['rubble_echo'];
      if (G.vindicator) {
        G.vindicator.rubbleEchoCount = (G.vindicator.rubbleEchoCount || 0) + 1;
        if (G.vindicator.rubbleEchoRings) {
          G.vindicator.rubbleEchoRings.push({ x: crag.x, y: crag.y, r: cfg.echoRadius || 78, life: 0.45, maxLife: 0.45 });
          if (G.vindicator.rubbleEchoRings.length > 14) G.vindicator.rubbleEchoRings.shift();
        }
      }
      if (typeof addRing === 'function') addRing(crag.x, crag.y, 10, cfg.echoRadius || 78, 0.42, '#d6d3d1', 3);
      if (typeof addText === 'function') addText(crag.x, crag.y - 20, '🪨 RUBBLE ECHO!', '#d6d3d1', 12);
      for (const o of G.enemies) {
        if (o.dead) continue;
        if (Math.hypot(o.x - crag.x, o.y - crag.y) <= (cfg.echoRadius || 78) + (o.r || 0)) {
          o.stunT = Math.max(o.stunT || 0, cfg.stunDur || 0.7);
          o.emergentTags = o.emergentTags || [];
          if (!o.emergentTags.includes('rubble_echo')) o.emergentTags.push('rubble_echo');
          dealDamage(o, cfg.dmg || 45, 'phys', src, { isReaction: true, isRubbleEcho: true, noReaction: true, chain: echoCh });
          totalHit++;
        }
      }
      if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(echoCh, crag.x, crag.y);
    }
  }
  return totalHit;
}

function evaluateSurgicalKill(e, src) {
  if (!G || !e || typeof e.maxHp !== 'number' || (e.hp || 0) > 0) return false;
  const cfg = getVindicatorCfg().surgical;
  if (e.maxHp < (cfg.minTargetMaxHp || 100) || !src || typeof src !== 'object') return false;
  const overkill = Math.max(0, -(e.hp || 0));
  if (overkill > e.maxHp * (cfg.maxOverkillPct || 0.12)) return false;

  const sGold = cfg.bountyGold || 12;
  G.gold = (G.gold || 0) + sGold;
  if (typeof src.heat === 'number') src.heat = Math.max(0, src.heat - (cfg.heatCool || 10));
  e.emergentTags = e.emergentTags || [];
  if (!e.emergentTags.includes('surgical_kill')) e.emergentTags.push('surgical_kill');
  if (G.vindicator) {
    G.vindicator.surgicalKills = (G.vindicator.surgicalKills || 0) + 1;
    G.vindicator.motifFreq.surgical = (G.vindicator.motifFreq.surgical || 0) + 1;
  }
  if (typeof addText === 'function') addText(e.x, e.y - 22, '✂ SURGICAL +' + sGold + 'G', '#34d399', 12);
  if (e.isFreqDrainer && !e.drainerCracked) {
    const fCfg = getVindicatorCfg().freqResonance;
    e.drainerCracked = true;
    G.gridFreq = Math.min(50.0, (typeof G.gridFreq === 'number' ? G.gridFreq : 48.0) + (fCfg.drainerResetHz || 1.5));
    G.gold = (G.gold || 0) + (fCfg.drainerBounty || 42);
    if (typeof addText === 'function') addText(e.x, e.y - 38, '+' + (fCfg.drainerResetHz || 1.5) + 'Hz +' + (fCfg.drainerBounty || 42) + 'G LEACH RESET', '#f472b6', 13);
  }
  if (e.isAmmoLeach && !e.leachCracked && typeof crackAmmoLeach === 'function') {
    crackAmmoLeach(e, 'SURGICAL KILL');
  }
  return true;
}

function analyzeResonanceVindicator(waveNum) {
  if (!G || !G.vindicator || !G.vindicator.motifFreq) return [];
  const cfg = getVindicatorCfg().vindicatorAI;
  const mwCount = (G.topology && G.topology.masterworkCount) || 0;
  const unlocked = waveNum >= (cfg.unlockWave || 5) || (waveNum >= (cfg.earlyUnlockWave || 3) && mwCount >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.vindicator.vindicatorThreats = [];
    return [];
  }
  const mf = G.vindicator.motifFreq;
  const trig = cfg.triggerCount || 2;
  const picks = [];
  if ((mf.intercept || 0) >= trig) picks.push('beam_interceptor');
  if ((mf.flank || 0) >= trig) picks.push('rear_turtle');
  if ((mf.freq || 0) >= trig || (mf.surgical || 0) >= trig + 1) picks.push('freq_drainer');
  G.vindicator.vindicatorThreats = picks.slice();
  if (picks.length === 0) return [];
  const cap = Math.min(3, Math.max(1, picks.length));
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateVindicatorSystems(dt) {
  if (!G || !G.vindicator) return;
  const v = G.vindicator;
  if (v.freqSurgeT > 0) v.freqSurgeT = Math.max(0, v.freqSurgeT - dt);
  if (G.towers && G.towers.some(tw => tw && tw.type === 'relay' && !(tw.shutdownT > 0)) && typeof G.gridFreq === 'number') {
    const rRate = (typeof getVindicatorCfg === 'function') ? (getVindicatorCfg().freqResonance.relayRestoreRate || 0.25) : 0.25;
    G.gridFreq = Math.min(50.0, G.gridFreq + rRate * dt);
  }
  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(v.skyShearArcs);
  decay(v.rubbleEchoRings);
  if (G.destructibleCrags) {
    for (const crag of G.destructibleCrags) {
      if (crag && crag._echoCd > 0) crag._echoCd = Math.max(0, crag._echoCd - dt);
    }
  }
}

/* ============================================================
   BASTION TD 38.0: THE HAZARD CONJUNCTION, TARGET WHIP-SNAP
   & LOGISTICS CADENCE ENGINE (CONJUNCTION SABOTEUR)
   ============================================================ */
function getConjunctionCfg() {
  if (typeof CONJUNCTION_SABOTEUR_CONFIG !== 'undefined') return CONJUNCTION_SABOTEUR_CONFIG;
  return {
    hazardFusion: { steamBoilDps: 55, steamBrittleBonus: 0.15, irradiatedShredMult: 2.2, irradiatedBleedDur: 2.5, mineFusionSplashMult: 1.65, singPullRate: 28, singDpsMult: 1.35, sympatheticDist: 32, mineSnipeRadiusMult: 1.45, mineSnipeBaseDmg: 150 },
    tracking: { minConsecutiveHits: 3, bonusPerStack: 0.12, maxStacks: 4, armorPiercePerStack: 0.15, whipAngleRad: 0.873, whipDmgMult: 1.35, whipArcMult: 0.45 },
    cadence: { shotPeriod: 5, barrageSplashMult: 1.45, barrageKnockbackPx: 16, rationRefundAmmo: 1, rationBarricadeHeal: 18, rationGold: 6, standardCaltropDur: 6.0, citadelKillCool: 0.20, citadelEmpCleanseRadius: 180 },
    masterwork: { minEraCount: 13, rewardGold: 750, rewardCores: 12, refillAmmo: 60, healLives: 2, maxLivesCap: 20 },
    saboteurAI: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2, sweeperRadius: 85, sweeperArmorBonus: 0.45, sweeperBurstDmg: 160, sweeperBounty: 38, jukeHitsTrigger: 3, jukeStepPx: 28, jukeBounty: 36, leachDrainAmmo: 2, leachRefundAllAmmo: 25, leachBounty: 44 }
  };
}

function recordConjunctionLink(x1, y1, x2, y2, color) {
  if (!G || !G.conjunction || !G.conjunction.fusionLinks) return;
  G.conjunction.fusionLinks.push({ x1, y1, x2, y2, color: color || '#38bdf8', life: 0.5, maxLife: 0.5 });
  if (G.conjunction.fusionLinks.length > 18) G.conjunction.fusionLinks.shift();
}

function resolveHazardConjunction(dt) {
  if (!G || !G.hazards || G.hazards.length < 2) return 0;
  const cfg = getConjunctionCfg().hazardFusion;
  const isThermal = t => t === 'radiation' || t === 'frostfire' || t === 'frost_magma';
  const isTrap = t => t === 'caltrops' || t === 'mine';
  const isChem = t => t === 'radiation' || t === 'spore_cloud' || t === 'frostfire';
  let reactions = 0;

  for (let i = 0; i < G.hazards.length; i++) {
    const h1 = G.hazards[i];
    if (!h1 || h1.life <= 0 || h1.type === 'drone' || h1.type === 'chrono_echo') continue;
    for (let j = i + 1; j < G.hazards.length; j++) {
      const h2 = G.hazards[j];
      if (!h2 || h2.life <= 0 || h2.type === 'drone' || h2.type === 'chrono_echo' || h1.type === h2.type) continue;
      const dist = Math.hypot((h1.x || 0) - (h2.x || 0), (h1.y || 0) - (h2.y || 0));
      if (dist > (h1.r || 35) + (h2.r || 35)) continue;

      // 1. Singularity vortex pulls overlapping hazards inward and concentrates DPS +35%
      if (h1.type === 'singularity' || h2.type === 'singularity') {
        const sing = h1.type === 'singularity' ? h1 : h2;
        const other = sing === h1 ? h2 : h1;
        if (dist > 4 && typeof dt === 'number' && dt > 0) {
          const pull = Math.min(dist, (cfg.singPullRate || 28) * dt);
          other.x += ((sing.x - other.x) / dist) * pull;
          other.y += ((sing.y - other.y) / dist) * pull;
        }
        if (!other._singAmp) {
          other._singAmp = true;
          other.dps = (other.dps || 20) * (cfg.singDpsMult || 1.35);
          reactions++;
          if (G.conjunction) {
            G.conjunction.hazardFusionCount++;
            G.conjunction.motifFreq.hazard++;
            recordConjunctionLink(sing.x, sing.y, other.x, other.y, '#818cf8');
          }
        }
        continue;
      }

      // 2. Radiation / Frostfire + Water Pool -> Steam Boil
      const thermalWater = (isThermal(h1.type) && h2.type === 'water_pool') || (isThermal(h2.type) && h1.type === 'water_pool');
      if (thermalWater && !h1._boilSpawned && !h2._boilSpawned && G.hazards.length < 28) {
        h1._boilSpawned = true;
        h2._boilSpawned = true;
        const mx = (h1.x + h2.x) * 0.5, my = (h1.y + h2.y) * 0.5;
        G.hazards.push({
          type: 'steam_boil', x: mx, y: my, r: 68, life: 5.5, max: 5.5,
          dps: cfg.steamBoilDps || 55, brittleBonus: cfg.steamBrittleBonus || 0.15, src: h1.src || h2.src
        });
        reactions++;
        if (G.conjunction) {
          G.conjunction.hazardFusionCount++;
          G.conjunction.motifFreq.hazard++;
          recordConjunctionLink(h1.x, h1.y, h2.x, h2.y, '#22d3ee');
        }
        if (typeof addRing === 'function') addRing(mx, my, 8, 68, 0.45, '#67e8f9', 3);
        if (typeof addText === 'function') addText(mx, my - 20, '♨ STEAM BOIL FUSION!', '#67e8f9', 13);
        if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty([h1.type, 'hazard_fusion'], mx, my);
        continue;
      }

      // 3. Caltrops / Mine + Radiation / Spore Cloud / Frostfire -> Irradiated Barbs / Volatile Chain Mine
      const trapChem = (isTrap(h1.type) && isChem(h2.type)) || (isTrap(h2.type) && isChem(h1.type));
      if (trapChem) {
        const trap = isTrap(h1.type) ? h1 : h2;
        const chem = trap === h1 ? h2 : h1;
        if (trap.type === 'caltrops' && !trap._irradiated) {
          trap._irradiated = true;
          trap.dps = (trap.dps || 20) * 1.5;
          trap.shredMult = cfg.irradiatedShredMult || 2.2;
          trap.bleedDur = cfg.irradiatedBleedDur || 2.5;
          reactions++;
          if (G.conjunction) {
            G.conjunction.hazardFusionCount++;
            G.conjunction.motifFreq.hazard++;
            recordConjunctionLink(trap.x, trap.y, chem.x, chem.y, '#a3e635');
          }
          if (typeof addText === 'function') addText(trap.x, trap.y - 16, '☢ IRRADIATED BARBS!', '#a3e635', 12);
          if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['caltrops', 'hazard_fusion'], trap.x, trap.y);
        } else if (trap.type === 'mine' && !trap._fusedMine) {
          trap._fusedMine = true;
          trap.life = 0;
          const mRad = 55 * (cfg.mineFusionSplashMult || 1.65);
          reactions++;
          if (G.conjunction) {
            G.conjunction.hazardFusionCount++;
            G.conjunction.motifFreq.hazard++;
            recordConjunctionLink(trap.x, trap.y, chem.x, chem.y, '#f97316');
          }
          if (typeof addRing === 'function') addRing(trap.x, trap.y, 10, mRad, 0.5, '#f97316', 4);
          if (typeof addText === 'function') addText(trap.x, trap.y - 22, '💥 VOLATILE MINE FUSION!', '#f97316', 14);
          for (const e of (G.enemies || [])) {
            if (e.dead) continue;
            if (Math.hypot(e.x - trap.x, e.y - trap.y) <= mRad + (e.r || 0)) {
              e.thermiteT = Math.max(e.thermiteT || 0, 3.0);
              e.thermiteDps = Math.max(e.thermiteDps || 0, 28);
              e.emergentTags = e.emergentTags || [];
              if (!e.emergentTags.includes('hazard_fusion')) e.emergentTags.push('hazard_fusion');
              dealDamage(e, (cfg.mineSnipeBaseDmg || 150) * 1.15, 'plasma', trap.src || chem.src, { isReaction: true, noReaction: true, chain: ['mine', 'hazard_fusion'] });
            }
          }
          if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['mine', 'hazard_fusion'], trap.x, trap.y);
        }
      }
    }
  }
  return reactions;
}

function crackAmmoLeach(e, reason) {
  if (!G || !e || !e.isAmmoLeach || e.leachCracked) return;
  const sCfg = getConjunctionCfg().saboteurAI;
  const rAmt = sCfg.leachRefundAllAmmo || 25;
  const goldB = sCfg.leachBounty || 44;
  e.leachCracked = true;
  e.shield = 0;
  if (G.logistics) {
    G.logistics.kinetic = Math.min(G.logistics.maxKinetic || 1000, (G.logistics.kinetic || 0) + rAmt);
    G.logistics.plasma = Math.min(G.logistics.maxPlasma || 150, (G.logistics.plasma || 0) + rAmt);
    G.logistics.cryo = Math.min(G.logistics.maxCryo || 80, (G.logistics.cryo || 0) + rAmt);
  }
  G.gold = (G.gold || 0) + goldB;
  if (typeof addText === 'function') addText(e.x, e.y - 28, '+' + rAmt + ' AMMO +' + goldB + 'G (' + reason + ')', '#a855f7', 13);
}

function crackSlagSweeper(e, src) {
  if (!G || !e || !e.isSlagSweeper || e.sweeperCracked) return;
  const sCfg = getConjunctionCfg().saboteurAI;
  const goldB = sCfg.sweeperBounty || 38;
  e.sweeperCracked = true;
  e.armor = Math.max(0.10, (e.armor || 0.25) - (sCfg.sweeperArmorBonus || 0.45));
  G.gold = (G.gold || 0) + goldB;
  if ((e.sweeperAbsorbed || 0) > 0) {
    const burstDmg = sCfg.sweeperBurstDmg || 160;
    if (typeof addRing === 'function') addRing(e.x, e.y, 10, 95, 0.45, '#f97316', 4);
    if (typeof addText === 'function') addText(e.x, e.y - 26, '💥 SLAG RUPTURE ' + burstDmg + ' +' + goldB + 'G!', '#f97316', 13);
    for (const o of (G.enemies || [])) {
      if (o.dead) continue;
      if (Math.hypot(o.x - e.x, o.y - e.y) <= 95 + (o.r || 0)) {
        dealDamage(o, burstDmg, 'energy', src, { isReaction: true, isSympatheticMine: true, noReaction: true });
      }
    }
  } else if (typeof addText === 'function') {
    addText(e.x, e.y - 24, '+' + goldB + 'G SWEEPER CRACKED!', '#f97316', 12);
  }
}

function crackJukeMirage(e) {
  if (!G || !e || !e.isJukeMirage || e.mirageCracked) return;
  const bGold = getConjunctionCfg().saboteurAI.jukeBounty || 36;
  e.mirageCracked = true;
  G.gold = (G.gold || 0) + bGold;
  if (typeof addText === 'function') addText(e.x, e.y - 24, '+' + bGold + 'G MIRAGE LOCKED!', '#38bdf8', 12);
}

function triggerSympatheticDetonation(x1, y1, x2, y2, radius, src) {
  if (!G || !G.hazards || G.hazards.length === 0) return 0;
  const cfg = getConjunctionCfg().hazardFusion;
  const pad = cfg.sympatheticDist || 32;
  const isRay = typeof x2 === 'number' && typeof y2 === 'number';
  let hits = 0;

  for (let i = G.hazards.length - 1; i >= 0; i--) {
    const h = G.hazards[i];
    if (!h || h.life <= 0 || h.type !== 'mine') continue;
    let inRange = false;
    if (isRay && typeof distToSeg === 'function') {
      inRange = distToSeg(h.x, h.y, x1, y1, x2, y2) <= pad;
    } else {
      inRange = Math.hypot((h.x || 0) - x1, (h.y || 0) - y1) <= (radius || 55) + pad;
    }
    if (!inRange) continue;

    h.life = 0;
    G.hazards.splice(i, 1);
    hits++;
    const blastR = 55 * (cfg.mineSnipeRadiusMult || 1.45);
    const dmg = (cfg.mineSnipeBaseDmg || 150) * (typeof hpScale === 'function' ? Math.max(1, hpScale(G.wave || 1) * 0.4) : 1);
    if (G.conjunction) {
      G.conjunction.mineSnipeCount++;
      G.conjunction.motifFreq.hazard++;
      if (src && typeof src.x === 'number') recordConjunctionLink(src.x, src.y, h.x, h.y, '#fbbf24');
    }
    if (typeof addRing === 'function') addRing(h.x, h.y, 10, blastR, 0.48, '#fbbf24', 4);
    if (typeof addText === 'function') addText(h.x, h.y - 22, '🎯 SYMPATHETIC SNIPE!', '#fbbf24', 14);
    for (const o of (G.enemies || [])) {
      if (o.dead) continue;
      if (Math.hypot(o.x - h.x, o.y - h.y) <= blastR + (o.r || 0)) {
        o.emergentTags = o.emergentTags || [];
        if (!o.emergentTags.includes('sympathetic_mine')) o.emergentTags.push('sympathetic_mine');
        if (o.isAmmoLeach && !o.leachCracked) crackAmmoLeach(o, 'MINE SNIPE');
        dealDamage(o, dmg, 'phys', src, { isSympatheticMine: true, isReaction: true, noReaction: true, chain: ['mine', 'sympathetic_mine'] });
      }
    }
    if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['mine', 'sympathetic_mine'], h.x, h.y);
  }
  return hits;
}

function previewTrackLockStacks(e, src, opts) {
  if (!e || e.id === undefined || !src || typeof src.x !== 'number') return 0;
  if (opts && (opts.isReaction || opts.isWhipArc || opts.isSupernova)) return 0;
  const cfg = getConjunctionCfg().tracking;
  const nextCount = (src._trackId === e.id) ? ((src._trackCount || 0) + 1) : 1;
  const minHit = cfg.minConsecutiveHits || 3;
  if (nextCount < minHit) return 0;
  return Math.min(cfg.maxStacks || 4, nextCount - minHit + 1);
}

function prepareTowerShotConjunction(t, target) {
  if (!t || !target) return;
  const shotAng = Math.atan2(target.y - t.y, target.x - t.x);
  const cfg = getConjunctionCfg().tracking;
  if (t._prevShotTargetId !== undefined && t._prevShotTargetId !== target.id && t._prevShotAng !== undefined) {
    let diff = shotAng - t._prevShotAng;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) >= (cfg.whipAngleRad || 0.873)) {
      t._whipSnapPending = {
        targetId: target.id,
        prevTarget: t._prevShotTarget,
        prevTargetId: t._prevShotTargetId
      };
    }
  }
  t._prevShotTargetId = target.id;
  t._prevShotTarget = target;
  t._prevShotAng = shotAng;
}

function processAmmoCadence(t, target) {
  if (!G || !t || !target) return false;
  const cfg = getConjunctionCfg().cadence;
  const period = cfg.shotPeriod || 5;
  if (!t.shotsFired || (t.shotsFired % period) !== 0) return false;

  const policy = (G.logistics && G.logistics.policy) || 'standard';
  if (G.conjunction) {
    G.conjunction.cadenceProcs++;
    G.conjunction.motifFreq.cadence++;
  }
  target.emergentTags = target.emergentTags || [];
  if (!target.emergentTags.includes('logistics_cadence')) target.emergentTags.push('logistics_cadence');

  if (policy === 'barrage') {
    t._barrageShotPending = target.id;
    if (typeof addText === 'function') addText(t.x, t.y - 22, '💥 5TH-SHOT BARRAGE!', '#f43f5e', 11);
  } else if (policy === 'ration') {
    t._rationCritPending = target.id;
    if (G.logistics) {
      const aKey = (typeof getTowerAmmoType === 'function' ? getTowerAmmoType(t.type) : null) || 'kinetic';
      const maxMap = { kinetic: G.logistics.maxKinetic || 1000, plasma: G.logistics.maxPlasma || 150, cryo: G.logistics.maxCryo || 80 };
      if (typeof G.logistics[aKey] === 'number') {
        G.logistics[aKey] = Math.min(maxMap[aKey] || 1000, G.logistics[aKey] + (cfg.rationRefundAmmo || 1));
      }
    }
    if (G.barricades && G.barricades.length > 0) {
      let bestBar = null, bd = Infinity;
      for (const b of G.barricades) {
        if (!b || b.hp <= 0) continue;
        const d = Math.hypot((b.x || 0) - t.x, (b.y || 0) - t.y);
        if (d < bd) { bd = d; bestBar = b; }
      }
      if (bestBar) bestBar.hp = Math.min(bestBar.maxHp || bestBar.hp + 18, bestBar.hp + (cfg.rationBarricadeHeal || 18));
    }
    G.gold = (G.gold || 0) + (cfg.rationGold || 6);
    if (typeof addText === 'function') addText(t.x, t.y - 22, '♻ RATION +1 AMMO +6G!', '#34d399', 11);
  } else {
    G.hazards = G.hazards || [];
    if (G.hazards.length < 30) {
      G.hazards.push({
        type: 'caltrops', x: target.x, y: target.y, r: 34,
        life: cfg.standardCaltropDur || 6.0, max: cfg.standardCaltropDur || 6.0, dps: 24, src: t
      });
    }
    if (typeof addText === 'function') addText(target.x, target.y - 18, '▲ FIELD CALTROPS!', '#fbbf24', 11);
  }
  return policy;
}

function processConjunctionHit(e, src, a, type, opts) {
  if (!G || !e) return a;
  const cfg = getConjunctionCfg();
  const isPureHit = !opts || (!opts.isReaction && !opts.isWhipArc);

  // Saboteur 3: ammo_leach shield siphons -2 ammo unless broken
  if (e.isAmmoLeach && !e.leachCracked && e.shield > 0 && G.logistics && isPureHit && !opts.isSympatheticMine) {
    const aKey = (typeof getTowerAmmoType === 'function' ? getTowerAmmoType(src && src.type) : null) || 'kinetic';
    if (typeof G.logistics[aKey] === 'number') {
      G.logistics[aKey] = Math.max(0, G.logistics[aKey] - (cfg.saboteurAI.leachDrainAmmo || 2));
    }
  }

  // Hazard Fusion status crack on juke_mirage
  if (e.isJukeMirage && !e.mirageCracked && e.emergentTags && e.emergentTags.includes('hazard_fusion')) {
    crackJukeMirage(e);
  }

  if (!src || typeof src.x !== 'number') return a;

  // 38.0 Ration 5th-shot Crit & Ammo Leach Crack
  if (src._rationCritPending === e.id && isPureHit) {
    src._rationCritPending = null;
    if (opts && !opts.crit) { opts.crit = true; a *= 1.5; }
    if (e.isAmmoLeach && !e.leachCracked) crackAmmoLeach(e, 'RATION CRIT');
  }

  // 38.0 Barrage 5th-shot Overpressure Knockback & Slag Sweeper Crack
  if (src._barrageShotPending === e.id && isPureHit) {
    src._barrageShotPending = null;
    a *= (cfg.cadence.barrageSplashMult || 1.45);
    const kb = cfg.cadence.barrageKnockbackPx || 16;
    for (const o of (G.enemies || [])) {
      if (o.dead) continue;
      if (Math.hypot(o.x - e.x, o.y - e.y) <= 52 + (o.r || 0)) {
        if (o.type !== 'boss' && typeof o.d === 'number') o.d = Math.max(0, o.d - kb);
        if (o.isSlagSweeper && !o.sweeperCracked) crackSlagSweeper(o, src);
      }
    }
  }

  // 38.0 Axiom 2B: Whip-Snap Discharge
  if (src._whipSnapPending && src._whipSnapPending.targetId === e.id && isPureHit) {
    const wInfo = src._whipSnapPending;
    src._whipSnapPending = null;
    a *= (cfg.tracking.whipDmgMult || 1.35);
    e.whipSnappedT = 2.0;
    e.emergentTags = e.emergentTags || [];
    if (!e.emergentTags.includes('whip_snap')) e.emergentTags.push('whip_snap');
    if (opts) opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [type], 'whip_snap') : ['whip_snap'];
    if (G.conjunction) {
      G.conjunction.whipSnapCount++;
      G.conjunction.motifFreq.whip++;
      if (wInfo.prevTarget) {
        G.conjunction.whipArcs.push({ x1: e.x, y1: e.y, x2: wInfo.prevTarget.x, y2: wInfo.prevTarget.y, life: 0.35, maxLife: 0.35 });
        if (G.conjunction.whipArcs.length > 14) G.conjunction.whipArcs.shift();
      }
    }
    if (e.isSlagSweeper && !e.sweeperCracked) crackSlagSweeper(e, src);
    if (e.isJukeMirage && !e.mirageCracked) crackJukeMirage(e);
    if (typeof addText === 'function') addText(e.x, e.y - 24, '⚡ WHIP-SNAP 1.35x!', '#38bdf8', 13);
    if (wInfo.prevTarget && !wInfo.prevTarget.dead) {
      dealDamage(wInfo.prevTarget, a * (cfg.tracking.whipArcMult || 0.45), type, src, { isWhipArc: true, isReaction: true, noReaction: true, chain: opts ? opts.chain : ['whip_snap'] });
    }
  }

  // 38.0 Axiom 2A: Track-Lock Tunneling
  if (e.id !== undefined && isPureHit) {
    if (src._trackId === e.id) src._trackCount = (src._trackCount || 0) + 1;
    else { src._trackId = e.id; src._trackCount = 1; }
    const minHit = cfg.tracking.minConsecutiveHits || 3;
    const stacks = (src._trackCount >= minHit) ? Math.min(cfg.tracking.maxStacks || 4, src._trackCount - minHit + 1) : 0;
    src._lockStacks = stacks;
    if (stacks > 0) {
      a *= (1 + (cfg.tracking.bonusPerStack || 0.12) * stacks);
      if (e.shield > 0) a *= (1 + (cfg.tracking.armorPiercePerStack || 0.15) * stacks * 0.5);
      e.emergentTags = e.emergentTags || [];
      if (!e.emergentTags.includes('track_lock')) e.emergentTags.push('track_lock');
      if (opts) opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [type], 'track_lock') : ['track_lock'];
      if (G.conjunction) {
        G.conjunction.trackLockHits++;
        G.conjunction.motifFreq.lock++;
      }
    }
    if (e.isJukeMirage && !e.mirageCracked) {
      if (e.lastLockTowerId === src.id) e.jukeLockHits = (e.jukeLockHits || 0) + 1;
      else { e.lastLockTowerId = src.id; e.jukeLockHits = 1; }
      if (e.jukeLockHits >= (cfg.saboteurAI.jukeHitsTrigger || 3)) {
        e.jukeLockHits = 0;
        src._trackCount = 0;
        src._lockStacks = 0;
        const jStep = cfg.saboteurAI.jukeStepPx || 28;
        if (typeof e.d === 'number') e.d += jStep;
        else e.x += jStep;
        if (typeof addText === 'function') addText(e.x, e.y - 26, '💨 PHASE JUKE! LOCK RESET', '#38bdf8', 12);
      }
    }
  }
  return a;
}

function analyzeConjunctionSaboteur(waveNum) {
  if (!G || !G.conjunction || !G.conjunction.motifFreq) return [];
  const cfg = getConjunctionCfg().saboteurAI;
  const mwCount = (G.topology && G.topology.masterworkCount) || 0;
  const unlocked = waveNum >= (cfg.unlockWave || 5) || (waveNum >= (cfg.earlyUnlockWave || 3) && mwCount >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.conjunction.saboteurThreats = [];
    return [];
  }
  const mf = G.conjunction.motifFreq;
  const trig = cfg.triggerCount || 2;
  const picks = [];
  if ((mf.hazard || 0) >= trig) picks.push('slag_sweeper');
  if ((mf.lock || 0) >= trig) picks.push('juke_mirage');
  if ((mf.whip || 0) >= trig || (mf.cadence || 0) >= trig + 1) picks.push('ammo_leach');
  G.conjunction.saboteurThreats = picks.slice();
  if (picks.length === 0) return [];
  const cap = Math.min(3, Math.max(1, picks.length));
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateConjunctionSystems(dt) {
  if (!G || !G.conjunction) return;
  const c = G.conjunction;
  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(c.fusionLinks);
  decay(c.whipArcs);
}

/* ============================================================
   BASTION TD 39.0: THE THERMOELECTRIC SEEBECK, PRISMATIC
   OPTICAL CAVITY & FARADAY ANOMALY ENGINE
   ============================================================ */
function getSovereignCfg() {
  if (typeof SOVEREIGN_THERMAL_CONFIG !== 'undefined') return SOVEREIGN_THERMAL_CONFIG;
  return {
    seebeck: { minHeatDiff: 40, heatTransferPerSec: 6.0, gridHzPerSec: 0.35, rateBonus: 0.22, arcRadiusPx: 75, arcDmg: 40, arcCd: 1.1 },
    flashVent: { minHeat: 85, coolAmt: 35, nextShotMult: 1.40 },
    prismOptics: { teslaPrismRadius: 95, bounceRangeMult: 1.60, bonusTargets: 2, shieldStrip: 45, flashSlowDur: 0.8, cavityMaxDistTiles: 4.5, cavityDur: 2.0, cavityDps: 75 },
    anomalyHarvest: { supplyGold: 65, supplyAmmo: 15, supplyCdRefund: 0.15, droneGold: 90, droneCores: 1, chronoDmgMult: 1.30, faradayOverchargeDur: 4.0, faradayGridHz: 1.2 },
    masterwork: { minEraCount: 14, rewardGold: 900, rewardCores: 15, aegisDur: 3.5, mechBatteryFull: 100 },
    sovereignAI: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2, siphonRadius: 110, siphonShieldPerSec: 50, siphonBounty: 38, nullifierBeamMult: 0.65, nullifierCavityFreeze: 2.0, nullifierBounty: 40, hijackerRadius: 120, hijackerSpeedBonus: 1.35, hijackerBounty: 46, hijackerCores: 1 }
  };
}

function crackSeebeckSiphon(e, src) {
  if (!G || !e || !e.isSeebeckSiphon || e.siphonCracked) return;
  const goldB = getSovereignCfg().sovereignAI.siphonBounty || 38;
  e.siphonCracked = true;
  e.shield = 0;
  G.gold = (G.gold || 0) + goldB;
  if (typeof addText === 'function') addText(e.x, e.y - 26, '+' + goldB + 'G SIPHON BROKEN!', '#38bdf8', 12);
}

function crackPrismNullifier(e) {
  if (!G || !e || !e.isPrismNullifier || e.nullifierCracked) return;
  const goldB = getSovereignCfg().sovereignAI.nullifierBounty || 40;
  e.nullifierCracked = true;
  G.gold = (G.gold || 0) + goldB;
  if (typeof addText === 'function') addText(e.x, e.y - 26, '+' + goldB + 'G FACETS SHATTERED!', '#c084fc', 12);
}

function crackAnomalyHijacker(e) {
  if (!G || !e || !e.isAnomalyHijacker || e.hijackerCracked) return;
  const sv = getSovereignCfg().sovereignAI;
  const goldB = sv.hijackerBounty || 46;
  const coresB = sv.hijackerCores || 1;
  e.hijackerCracked = true;
  e.stealth = false;
  G.gold = (G.gold || 0) + goldB;
  if (typeof addCores === 'function') addCores(coresB);
  if (typeof addText === 'function') addText(e.x, e.y - 26, '+' + goldB + 'G +' + coresB + 'C HIJACKER CAUGHT!', '#fbbf24', 13);
}

function processSeebeckGradient(dt) {
  if (!G || !G.towers || G.towers.length < 2) return 0;
  const cfg = getSovereignCfg().seebeck;
  const minDiff = cfg.minHeatDiff || 40;
  const sipRad = getSovereignCfg().sovereignAI.siphonRadius || 110;
  let activePairs = 0;

  for (const tw of G.towers) {
    if (!tw) continue;
    if (tw._seebeckBuffT > 0) tw._seebeckBuffT = Math.max(0, tw._seebeckBuffT - dt);
    if (tw._seebeckArcCd > 0) tw._seebeckArcCd = Math.max(0, tw._seebeckArcCd - dt);
    if (tw._ventCd > 0) tw._ventCd = Math.max(0, tw._ventCd - dt);
    if (tw._flashVentShotT > 0) tw._flashVentShotT = Math.max(0, tw._flashVentShotT - dt);
  }

  for (let i = 0; i < G.towers.length; i++) {
    const t1 = G.towers[i];
    if (!t1 || typeof t1.c !== 'number' || typeof t1.r !== 'number') continue;
    for (let j = i + 1; j < G.towers.length; j++) {
      const t2 = G.towers[j];
      if (!t2 || typeof t2.c !== 'number' || typeof t2.r !== 'number') continue;
      if (Math.abs(t1.c - t2.c) + Math.abs(t1.r - t2.r) !== 1) continue;
      if (Math.abs((t1.heat || 0) - (t2.heat || 0)) < minDiff) continue;

      const blockedBySiphon = G.enemies && G.enemies.some(e =>
        e && !e.dead && e.isSeebeckSiphon && !e.siphonCracked &&
        (Math.hypot(e.x - t1.x, e.y - t1.y) <= sipRad || Math.hypot(e.x - t2.x, e.y - t2.y) <= sipRad)
      );
      if (blockedBySiphon) continue;

      activePairs++;
      const hot = (t1.heat || 0) >= (t2.heat || 0) ? t1 : t2;
      const cold = hot === t1 ? t2 : t1;
      const shift = (cfg.heatTransferPerSec || 6.0) * dt;
      hot.heat = Math.max(0, (hot.heat || 0) - shift);
      cold.heat = Math.min(30, (cold.heat || 0) + shift * 0.25);
      if (typeof G.gridFreq === 'number') {
        G.gridFreq = Math.min(50.0, G.gridFreq + (cfg.gridHzPerSec || 0.35) * dt);
      }
      t1._seebeckBuffT = 0.25;
      t2._seebeckBuffT = 0.25;

      if (G.sovereign) {
        G.sovereign.seebeckPairs = Math.max(G.sovereign.seebeckPairs || 0, activePairs);
        if (G.sovereign.seebeckLinks) {
          G.sovereign.seebeckLinks.push({ x1: hot.x, y1: hot.y, x2: cold.x, y2: cold.y, life: 0.22, maxLife: 0.22 });
          if (G.sovereign.seebeckLinks.length > 16) G.sovereign.seebeckLinks.shift();
        }
      }

      if (G.enemies && !(hot._seebeckArcCd > 0)) {
        const mx = (t1.x + t2.x) * 0.5, my = (t1.y + t2.y) * 0.5;
        const arcR = cfg.arcRadiusPx || 75;
        const foe = G.enemies.find(e => e && !e.dead && Math.hypot(e.x - mx, e.y - my) <= arcR + (e.r || 12));
        if (foe) {
          hot._seebeckArcCd = cfg.arcCd || 1.1;
          foe.emergentTags = foe.emergentTags || [];
          if (!foe.emergentTags.includes('seebeck_bridge')) foe.emergentTags.push('seebeck_bridge');
          dealDamage(foe, cfg.arcDmg || 40, 'energy', hot, { isReaction: true, noReaction: true, chain: ['seebeck_bridge'] });
          if (G.sovereign) {
            G.sovereign.seebeckArcs++;
            G.sovereign.motifFreq.seebeck++;
          }
          if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['seebeck_bridge'], foe.x, foe.y);
        }
      }
    }
  }
  return activePairs;
}

function ventSupercriticalBurst(cx, cy, coolSrc, radiusPx) {
  if (!G || !G.towers) return 0;
  const cfg = getSovereignCfg().flashVent;
  const rad = radiusPx || ((typeof TILE !== 'undefined' ? TILE : 56) * 2.2);
  let vented = 0;

  for (const tw of G.towers) {
    if (!tw || tw.type === 'relay' || tw._ventCd > 0) continue;
    const isHot = (tw.heat || 0) >= (cfg.minHeat || 85) || tw.isSupercritical;
    if (!isHot) continue;
    if (Math.hypot((tw.x || 0) - cx, (tw.y || 0) - cy) > rad) continue;

    tw._ventCd = 1.5;
    tw.heat = Math.max(0, (tw.heat || 0) - (cfg.coolAmt || 35));
    if (tw.isSupercritical && tw.heat < 80) {
      tw.isSupercritical = false;
      tw.supercriticalT = 0;
    }
    tw._flashVentShotT = 4.0;
    vented++;

    if (G.sovereign) {
      G.sovereign.flashVents++;
      G.sovereign.motifFreq.vent++;
    }
    G.hazards = G.hazards || [];
    if (G.hazards.length < 30) {
      G.hazards.push({
        type: 'steam_boil', x: tw.x, y: tw.y, r: 58, life: 4.5, max: 4.5,
        dps: 48, brittleBonus: 0.15, src: tw
      });
    }
    if (G.enemies) {
      for (const e of G.enemies) {
        if (!e.dead && e.isSeebeckSiphon && !e.siphonCracked && Math.hypot(e.x - tw.x, e.y - tw.y) <= 130) {
          crackSeebeckSiphon(e, coolSrc || tw);
        }
      }
    }
    if (typeof addRing === 'function') addRing(tw.x, tw.y, 10, 65, 0.45, '#67e8f9', 3.5);
    if (typeof addText === 'function') addText(tw.x, tw.y - 24, '💨 FLASH VENT -35 HEAT!', '#67e8f9', 13);
    if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['cryo', 'flash_vent'], tw.x, tw.y);
  }
  return vented;
}

function activatePrismCavities(excitedPrism, src) {
  if (!G || !G.prisms || G.prisms.length < 2 || !excitedPrism) return 0;
  const cfg = getSovereignCfg().prismOptics;
  const tileSz = typeof TILE !== 'undefined' ? TILE : 56;
  const maxDist = (cfg.cavityMaxDistTiles || 4.5) * tileSz;
  let spawned = 0;

  G.sovereign = G.sovereign || { cavities: [], motifFreq: { seebeck: 0, cavity: 0, anomaly: 0, vent: 0 } };
  G.sovereign.cavities = G.sovereign.cavities || [];

  for (const other of G.prisms) {
    if (!other || other === excitedPrism) continue;
    const sameRow = (typeof excitedPrism.r === 'number' && typeof other.r === 'number') ? excitedPrism.r === other.r : Math.abs(excitedPrism.y - other.y) <= 18;
    const sameCol = (typeof excitedPrism.c === 'number' && typeof other.c === 'number') ? excitedPrism.c === other.c : Math.abs(excitedPrism.x - other.x) <= 18;
    if (!sameRow && !sameCol) continue;
    const dist = Math.hypot((other.x || 0) - (excitedPrism.x || 0), (other.y || 0) - (excitedPrism.y || 0));
    if (dist < tileSz * 0.8 || dist > maxDist) continue;

    const existing = G.sovereign.cavities.find(c => (c.p1 === excitedPrism && c.p2 === other) || (c.p1 === other && c.p2 === excitedPrism));
    if (existing) {
      existing.life = cfg.cavityDur || 2.0;
      existing.maxLife = cfg.cavityDur || 2.0;
      existing.src = src || existing.src;
    } else {
      G.sovereign.cavities.push({
        p1: excitedPrism, p2: other,
        x1: excitedPrism.x, y1: excitedPrism.y, x2: other.x, y2: other.y,
        life: cfg.cavityDur || 2.0, maxLife: cfg.cavityDur || 2.0,
        disabledT: 0, src
      });
    }
    spawned++;
    G.sovereign.cavityActivations = (G.sovereign.cavityActivations || 0) + 1;
    G.sovereign.motifFreq.cavity = (G.sovereign.motifFreq.cavity || 0) + 1;
    if (typeof addText === 'function') addText((excitedPrism.x + other.x) * 0.5, (excitedPrism.y + other.y) * 0.5 - 16, '◆ OPTICAL CAVITY!', '#38bdf8', 12);
    if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['prism_bounce', 'prism_cavity'], other.x, other.y);
  }
  return spawned;
}

function harvestAnomalyByFire(x1, y1, x2, y2, shooter) {
  if (!G || !G.anomalies || G.anomalies.length === 0) return 0;
  const cfg = getSovereignCfg().anomalyHarvest;
  const isSeg = typeof x2 === 'number' && typeof y2 === 'number';
  let harvested = 0;

  for (let i = G.anomalies.length - 1; i >= 0; i--) {
    const an = G.anomalies[i];
    if (!an || (an.type !== 'supply_drop' && an.type !== 'smuggler_drone')) continue;
    const hitR = (an.r || 18) + 18;
    const hit = (isSeg && typeof distToSeg === 'function')
      ? distToSeg(an.x, an.y, x1, y1, x2, y2) <= hitR
      : Math.hypot((an.x || 0) - x1, (an.y || 0) - y1) <= hitR;
    if (!hit) continue;

    G.anomalies.splice(i, 1);
    harvested++;
    if (G.sovereign) {
      G.sovereign.anomaliesHarvested = (G.sovereign.anomaliesHarvested || 0) + 1;
      G.sovereign.motifFreq.anomaly = (G.sovereign.motifFreq.anomaly || 0) + 1;
      if (shooter && typeof shooter.x === 'number' && G.sovereign.harvestBeams) {
        G.sovereign.harvestBeams.push({ x1: shooter.x, y1: shooter.y, x2: an.x, y2: an.y, life: 0.4, maxLife: 0.4 });
        if (G.sovereign.harvestBeams.length > 12) G.sovereign.harvestBeams.shift();
      }
    }
    if (an.type === 'supply_drop') {
      const sg = cfg.supplyGold || 65, sa = cfg.supplyAmmo || 15;
      G.gold = (G.gold || 0) + sg;
      if (G.logistics) {
        G.logistics.kinetic = Math.min(G.logistics.maxKinetic || 1000, (G.logistics.kinetic || 0) + sa);
        G.logistics.plasma = Math.min(G.logistics.maxPlasma || 150, (G.logistics.plasma || 0) + sa);
        G.logistics.cryo = Math.min(G.logistics.maxCryo || 80, (G.logistics.cryo || 0) + sa);
      }
      if (shooter && typeof shooter.cd === 'number') shooter.cd *= (1 - (cfg.supplyCdRefund || 0.15));
      if (typeof addText === 'function') addText(an.x, an.y - 24, '📦 +' + sg + 'G +' + sa + ' AMMO HARVESTED!', '#fbbf24', 13);
    } else {
      const dg = cfg.droneGold || 90, dc = cfg.droneCores || 1;
      G.gold = (G.gold || 0) + dg;
      if (typeof addCores === 'function') addCores(dc);
      if (shooter && typeof shooter.cd === 'number') shooter.cd = 0;
      if (typeof addText === 'function') addText(an.x, an.y - 24, '🛸 +' + dg + 'G +' + dc + ' CORE SNIPED!', '#c084fc', 13);
    }
    if (typeof evaluateEmergentNovelty === 'function') evaluateEmergentNovelty(['rail', 'anomaly_harvest'], an.x, an.y);
  }
  return harvested;
}

function processSovereignHit(e, src, a, type, opts) {
  if (!G || !e) return a;
  const cfg = getSovereignCfg();
  const isPureHit = !opts || !opts.isReaction;

  if (src && (src._flashVentShotT || 0) > 0 && isPureHit) {
    src._flashVentShotT = 0;
    a *= (cfg.flashVent.nextShotMult || 1.40);
    e.emergentTags = e.emergentTags || [];
    if (!e.emergentTags.includes('flash_vent')) e.emergentTags.push('flash_vent');
    if (opts) opts.chain = (typeof appendChainStep === 'function') ? appendChainStep(opts.chain || [type], 'flash_vent') : ['flash_vent'];
  }

  const inChronoRift = G.anomalies && G.anomalies.some(an => an && an.type === 'chrono_rift' && Math.hypot(e.x - an.x, e.y - an.y) <= (an.r || 55) + (e.r || 12));
  if (inChronoRift && isPureHit) {
    a *= (cfg.anomalyHarvest.chronoDmgMult || 1.30);
    if (src && typeof src._trackCount === 'number' && src._trackId === e.id) src._trackCount++;
    e.emergentTags = e.emergentTags || [];
    if (!e.emergentTags.includes('anomaly_harvest')) e.emergentTags.push('anomaly_harvest');
    if (e.isAnomalyHijacker && !e.hijackerCracked) crackAnomalyHijacker(e);
  }

  if (e.isPrismNullifier && !e.nullifierCracked) {
    const isStrongCounter = (opts && (opts.isSympatheticMine || opts.isWhipArc)) || (src && ((src.overchargeT || 0) > 0 || src._barrageShotPending));
    if (isStrongCounter) {
      crackPrismNullifier(e);
    } else if ((opts && opts.isPrismBounce) || (src && (src.type === 'rail' || src.type === 'tesla' || src.type === 'fusion_deathray'))) {
      a *= (cfg.sovereignAI.nullifierBeamMult || 0.65);
    }
  }

  if (e.isAnomalyHijacker && !e.hijackerCracked) {
    if ((e.whipSnappedT || 0) > 0 || (e.ambushExposedT || 0) > 0) crackAnomalyHijacker(e);
  }
  return a;
}

function analyzeThermoelectricSovereign(waveNum) {
  if (!G || !G.sovereign || !G.sovereign.motifFreq) return [];
  const cfg = getSovereignCfg().sovereignAI;
  const mwCount = (G.topology && G.topology.masterworkCount) || 0;
  const unlocked = waveNum >= (cfg.unlockWave || 5) || (waveNum >= (cfg.earlyUnlockWave || 3) && mwCount >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.sovereign.sovereignThreats = [];
    return [];
  }
  const mf = G.sovereign.motifFreq;
  const trig = cfg.triggerCount || 2;
  const picks = [];
  if ((mf.seebeck || 0) >= trig || (mf.vent || 0) >= trig) picks.push('seebeck_siphon');
  if ((mf.cavity || 0) >= trig) picks.push('prism_nullifier');
  if ((mf.anomaly || 0) >= trig) picks.push('anomaly_hijacker');
  G.sovereign.sovereignThreats = picks.slice();
  if (picks.length === 0) return [];
  const cap = Math.min(3, Math.max(1, picks.length));
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateSovereignSystems(dt) {
  if (!G || !G.sovereign) return;
  processSeebeckGradient(dt);
  const sv = G.sovereign;
  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(sv.seebeckLinks);
  decay(sv.harvestBeams);

  if (sv.cavities && sv.cavities.length > 0) {
    const dps = getSovereignCfg().prismOptics.cavityDps || 75;
    for (let i = sv.cavities.length - 1; i >= 0; i--) {
      const cav = sv.cavities[i];
      cav.life -= dt;
      if (cav.disabledT > 0) cav.disabledT = Math.max(0, cav.disabledT - dt);
      if (cav.life <= 0) { sv.cavities.splice(i, 1); continue; }
      if (!(cav.disabledT > 0) && G.enemies && typeof distToSeg === 'function') {
        for (const e of G.enemies) {
          if (e.dead) continue;
          if (distToSeg(e.x, e.y, cav.x1, cav.y1, cav.x2, cav.y2) <= (e.r || 14) + 12) {
            e.brittle = Math.max(e.brittle || 0, 0.25);
            e.brittleT = Math.max(e.brittleT || 0, 2.5);
            e.exposedFlank = Math.max(e.exposedFlank || 0, 2.5);
            e.emergentTags = e.emergentTags || [];
            if (!e.emergentTags.includes('prism_cavity')) e.emergentTags.push('prism_cavity');
            if (e.isSeebeckSiphon && !e.siphonCracked) crackSeebeckSiphon(e, cav.src);
            dealDamage(e, dps * dt, 'energy', cav.src || null, { isReaction: true, noReaction: true, chain: ['prism_cavity'] });
          }
        }
      }
    }
  }
}

/* ============================================================
   40.0 THE ATMOSPHERIC CATALYSIS, LATTICE CHOREOGRAPHER & PHEROMONE CONDUIT ENGINE
   ============================================================ */

function getAetherCfg() {
  if (typeof AETHER_CONDUCTOR_CONFIG !== 'undefined') return AETHER_CONDUCTOR_CONFIG;
  return {
    weatherAlchemy: { sporeIgnitionDmg: 120, sporeIgnitionRadius: 110, sporeClearDur: 4.0, ionConduitDmg: 45, ionConduitRadius: 140, ionShieldStrip: 35, causticDmg: 95, causticRadius: 95, causticBrittle: 0.25, quenchCoolAmt: 20, frostStunBonus: 0.8 },
    latticeChoreo: { pluckDistPx: 24, pluckDur: 1.5, pluckCd: 0.6, pluckDmg: 55, chordMarkDur: 3.0, pluckGridHz: 0.30, pluckDreadCharge: 5, swapKnockbackPx: 24, swapRushDur: 4.0, swapSpeedBonus: 0.35, swapCorridorPx: 42 },
    pheromoneConduit: { minPheromone: 2.0, flareDmg: 75, flareRadius: 85, maxHops: 4, flareDreadCharge: 5, barricadeLinkPx: 125, barricadeGridHz: 0.15, barricadeShieldHeal: 14, orbitalChordMult: 1.35 },
    masterwork: { minEraCount: 15, rewardGold: 1200, rewardCores: 18, pinpointRodDmg: 720, pinpointRodRadius: 140, choirDur: 4.0, choirSpeedBonus: 0.45 },
    aetherAI: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2, insulatorShieldPerSec: 45, insulatorStormMult: 0.65, insulatorBounty: 40, dampenerMuteDur: 2.5, dampenerSwapDodge: 0.30, dampenerBounty: 42, dampenerGridHz: 0.5, stalkerEatMin: 0.5, stalkerSpeedBonus: 1.40, stalkerSiegeMult: 2.5, stalkerBounty: 48, stalkerCores: 1 }
  };
}

function rewardAetherCrack(e, text, col, goldAmt, coreAmt) {
  if (!G || !e) return;
  G.gold = (G.gold || 0) + (goldAmt || 0);
  if (coreAmt > 0 && typeof addCores === 'function') addCores(coreAmt);
  if (typeof burst === 'function') burst(e.x, e.y, 16, col || '#38bdf8', 120, 0.45, 3, true);
  if (typeof addText === 'function') addText(e.x, e.y - 28, text, col || '#38bdf8', 13);
}

function crackStormInsulator(e) {
  if (!G || !e || !e.isStormInsulator || e.insulatorCracked) return;
  const bGold = getAetherCfg().aetherAI.insulatorBounty || 40;
  e.insulatorCracked = true;
  e.shield = 0;
  rewardAetherCrack(e, '+' + bGold + 'G INSULATOR SHATTERED!', '#22d3ee', bGold, 0);
}

function crackStringDampener(e) {
  if (!G || !e || !e.isStringDampener || e.dampenerCracked) return;
  const ai = getAetherCfg().aetherAI;
  const bGold = ai.dampenerBounty || 42;
  e.dampenerCracked = true;
  if (typeof G.gridFreq === 'number') G.gridFreq = Math.min(51.0, G.gridFreq + (ai.dampenerGridHz || 0.5));
  rewardAetherCrack(e, '+' + bGold + 'G +' + (ai.dampenerGridHz || 0.5) + 'Hz DAMPENER BROKEN!', '#a855f7', bGold, 0);
}

function crackScentStalker(e) {
  if (!G || !e || !e.isScentStalker || e.stalkerCracked) return;
  const ai = getAetherCfg().aetherAI;
  const bGold = ai.stalkerBounty || 48;
  const bCores = ai.stalkerCores || 1;
  e.stalkerCracked = true;
  e.speedBoostT = 0;
  rewardAetherCrack(e, '+' + bGold + 'G +' + bCores + 'C STALKER PURGED!', '#f97316', bGold, bCores);
}

function segOrient(ax, ay, bx, by, cx, cy) {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function segIntersectsOrClose(x1, y1, x2, y2, ax, ay, bx, by, maxDist) {
  const o1 = segOrient(x1, y1, x2, y2, ax, ay), o2 = segOrient(x1, y1, x2, y2, bx, by);
  const o3 = segOrient(ax, ay, bx, by, x1, y1), o4 = segOrient(ax, ay, bx, by, x2, y2);
  if (((o1 > 0 && o2 < 0) || (o1 < 0 && o2 > 0)) && ((o3 > 0 && o4 < 0) || (o3 < 0 && o4 > 0))) return true;
  if (typeof distToSeg !== 'function') return false;
  const md = maxDist || 24;
  return distToSeg(ax, ay, x1, y1, x2, y2) <= md || distToSeg(bx, by, x1, y1, x2, y2) <= md ||
    distToSeg(x1, y1, ax, ay, bx, by) <= md || distToSeg(x2, y2, ax, ay, bx, by) <= md;
}

function processWeatherCatalysis(x, y, elemType, src, opts) {
  if (!G || !G.aether || (opts && opts.isReaction)) return 0;
  const cfg = getAetherCfg().weatherAlchemy;
  const ac = G.aether;
  let procs = 0;

  // 1A-i: Spore Fog Flash-Ignition (plasma / thermite / rail / heavy energy ignites spore mist)
  const nearSporeHaz = G.hazards && G.hazards.some(h => h && h.type === 'spore_cloud' && Math.hypot((h.x || 0) - x, (h.y || 0) - y) <= 105);
  if ((G.currentWeather === 'spore_fog' || nearSporeHaz) && (elemType === 'plasma' || elemType === 'rail' || elemType === 'phys' || elemType === 'energy')) {
    const rad = cfg.sporeIgnitionRadius || 110;
    const dmg = cfg.sporeIgnitionDmg || 120;
    if (src) src.fogClearedT = Math.max(src.fogClearedT || 0, cfg.sporeClearDur || 4.0);
    ac.weatherCatalysis++;
    ac.motifFreq.weather++;
    ac.weatherRings.push({ x, y, r: rad, color: '#fb923c', life: 0.45, maxLife: 0.45 });
    if (typeof burst === 'function') burst(x, y, 18, '#f97316', 140, 0.45, 3, true);
    if (typeof addText === 'function') addText(x, y - 22, '☁ SPORE FLASH-IGNITION!', '#fb923c', 13);
    if (G.enemies) {
      const chain = (typeof appendChainStep === 'function') ? appendChainStep((opts && opts.chain) || [elemType], 'weather_catalysis') : ['weather_catalysis'];
      for (const foe of G.enemies) {
        if (!foe || foe.dead) continue;
        if (Math.hypot(foe.x - x, foe.y - y) <= rad + (foe.r || 12)) {
          foe.thermiteT = Math.max(foe.thermiteT || 0, 3.0);
          foe.emergentTags = foe.emergentTags || [];
          if (!foe.emergentTags.includes('weather_catalysis')) foe.emergentTags.push('weather_catalysis');
          if (foe.isStringDampener && !foe.dampenerCracked) crackStringDampener(foe);
          if (foe.isScentStalker && !foe.stalkerCracked) crackScentStalker(foe);
          dealDamage(foe, dmg, 'plasma', src || null, { isReaction: true, isWeatherCatalysis: true, chain });
        }
      }
    }
    procs++;
  }

  // 1A-ii: Ion Squall Wet Conduction (tesla / energy strikes frost_slick or water_pool -> chains 140px)
  const nearWetSoil = G.soilTiles && Object.values(G.soilTiles).some(st => st && st.type === 'frost_slick' && Math.hypot(st.x - x, st.y - y) <= 95);
  const nearWaterHaz = G.hazards && G.hazards.some(h => h && h.type === 'water_pool' && Math.hypot((h.x || 0) - x, (h.y || 0) - y) <= 95);
  if (G.currentWeather === 'ion_squall' && (elemType === 'energy' || elemType === 'tesla') && (nearWetSoil || nearWaterHaz)) {
    const rad = cfg.ionConduitRadius || 140;
    const dmg = cfg.ionConduitDmg || 45;
    const shStrip = cfg.ionShieldStrip || 35;
    ac.weatherCatalysis++;
    ac.motifFreq.weather++;
    ac.weatherRings.push({ x, y, r: rad, color: '#22d3ee', life: 0.40, maxLife: 0.40 });
    if (typeof addText === 'function') addText(x, y - 20, '⚡ STORM WET CONDUIT!', '#22d3ee', 12);
    if (G.enemies) {
      const chain = (typeof appendChainStep === 'function') ? appendChainStep((opts && opts.chain) || ['energy'], 'weather_catalysis') : ['weather_catalysis'];
      for (const foe of G.enemies) {
        if (!foe || foe.dead) continue;
        if (Math.hypot(foe.x - x, foe.y - y) <= rad + (foe.r || 12)) {
          if (foe.shield > 0) foe.shield = Math.max(0, foe.shield - shStrip);
          foe.emergentTags = foe.emergentTags || [];
          if (!foe.emergentTags.includes('weather_catalysis')) foe.emergentTags.push('weather_catalysis');
          if (typeof addBolt === 'function') addBolt(x, y, foe.x, foe.y, '#22d3ee');
          dealDamage(foe, dmg, 'energy', src || null, { isReaction: true, isWeatherCatalysis: true, chain });
        }
      }
    }
    procs++;
  }
  return procs;
}

function reactSoilTile(x, y, elemType, src, opts) {
  if (!G || !G.soilTiles || !G.aether || (opts && opts.isReaction)) return 0;
  const tileSz = typeof TILE !== 'undefined' ? TILE : 56;
  const key = Math.floor(x / tileSz) + '_' + Math.floor(y / tileSz);
  let soil = G.soilTiles[key];
  if (!soil && opts && opts.radiusPx) {
    soil = Object.values(G.soilTiles).find(st => st && Math.hypot((st.x || 0) - x, (st.y || 0) - y) <= opts.radiusPx);
  }
  if (!soil) return 0;
  const cfg = getAetherCfg().weatherAlchemy;
  const ac = G.aether;
  const chain = (typeof appendChainStep === 'function') ? appendChainStep((opts && opts.chain) || [elemType], 'soil_alchemy') : ['soil_alchemy'];

  if (soil.type === 'acid_sinkhole' && (elemType === 'plasma' || elemType === 'rail' || elemType === 'phys')) {
    const rad = cfg.causticRadius || 95, dmg = cfg.causticDmg || 95, brit = cfg.causticBrittle || 0.25;
    ac.soilAlchemy++; ac.motifFreq.weather++;
    ac.weatherRings.push({ x: soil.x, y: soil.y, r: rad, color: '#a3e635', life: 0.4, maxLife: 0.4 });
    if (typeof burst === 'function') burst(soil.x, soil.y, 16, '#a3e635', 130, 0.4, 3, true);
    if (typeof addText === 'function') addText(soil.x, soil.y - 20, '☣ CAUSTIC DETONATION!', '#a3e635', 12);
    if (G.enemies) {
      for (const foe of G.enemies) {
        if (foe && !foe.dead && Math.hypot(foe.x - soil.x, foe.y - soil.y) <= rad + (foe.r || 12)) {
          foe.brittle = Math.max(foe.brittle || 0, brit);
          foe.brittleT = Math.max(foe.brittleT || 0, 3.5);
          foe.emergentTags = foe.emergentTags || [];
          if (!foe.emergentTags.includes('soil_alchemy')) foe.emergentTags.push('soil_alchemy');
          if (foe.isStormInsulator && !foe.insulatorCracked) crackStormInsulator(foe);
          dealDamage(foe, dmg, 'plasma', src || null, { isReaction: true, chain });
        }
      }
    }
    return 1;
  }

  if (soil.type === 'thermal_ash' && elemType === 'cryo') {
    ac.soilAlchemy++; ac.motifFreq.weather++;
    ac.weatherRings.push({ x: soil.x, y: soil.y, r: 85, color: '#67e8f9', life: 0.45, maxLife: 0.45 });
    G.hazards = G.hazards || [];
    G.hazards.push({ type: 'steam_boil', x: soil.x, y: soil.y, r: 72, life: 4.5, max: 4.5, dps: 52, src: src || null });
    if (G.towers) {
      for (const tw of G.towers) {
        if (tw && typeof tw.heat === 'number' && Math.hypot(tw.x - soil.x, tw.y - soil.y) <= 125) {
          tw.heat = Math.max(0, tw.heat - (cfg.quenchCoolAmt || 20));
        }
      }
    }
    if (G.enemies) {
      for (const foe of G.enemies) {
        if (foe && !foe.dead && Math.hypot(foe.x - soil.x, foe.y - soil.y) <= 85) {
          foe.emergentTags = foe.emergentTags || [];
          if (!foe.emergentTags.includes('soil_alchemy')) foe.emergentTags.push('soil_alchemy');
          if (foe.isStormInsulator && !foe.insulatorCracked) crackStormInsulator(foe);
        }
      }
    }
    if (typeof addText === 'function') addText(soil.x, soil.y - 20, '♨ THERMAL QUENCH CLOUD!', '#67e8f9', 12);
    return 1;
  }

  if (soil.type === 'frost_slick' && (elemType === 'energy' || elemType === 'tesla')) {
    ac.soilAlchemy++; ac.motifFreq.weather++;
    ac.weatherRings.push({ x: soil.x, y: soil.y, r: 95, color: '#38bdf8', life: 0.4, maxLife: 0.4 });
    if (typeof addText === 'function') addText(soil.x, soil.y - 20, '⚡ SUPERCONDUCTING SLIDE!', '#38bdf8', 12);
    if (G.enemies) {
      for (const foe of G.enemies) {
        if (foe && !foe.dead && Math.hypot(foe.x - soil.x, foe.y - soil.y) <= 110) {
          if (foe.type !== 'boss') foe.stunT = Math.max(foe.stunT || 0, cfg.frostStunBonus || 0.8);
          foe.emergentTags = foe.emergentTags || [];
          if (!foe.emergentTags.includes('soil_alchemy')) foe.emergentTags.push('soil_alchemy');
          dealDamage(foe, 45, 'energy', src || null, { isReaction: true, chain });
        }
      }
    }
    return 1;
  }
  return 0;
}

function pluckHarmonicLattice(x1, y1, x2, y2, src, forceLattice) {
  if (!G || !G.aether || !G.harmonicLattices || G.harmonicLattices.length === 0) return 0;
  const cfg = getAetherCfg().latticeChoreo;
  const now = G.time || 0;
  const maxD = cfg.pluckDistPx || 24;
  let plucked = 0;

  for (const lat of G.harmonicLattices) {
    if (!lat || !lat.p1 || !lat.p2 || !lat.p3) continue;
    if ((lat.mutedT || 0) > 0) continue;
    if ((now - (lat._lastPluckT || -9)) < (cfg.pluckCd || 0.6)) continue;

    let hit = !!forceLattice;
    if (!hit) {
      hit = segIntersectsOrClose(x1, y1, x2, y2, lat.p1.x, lat.p1.y, lat.p2.x, lat.p2.y, maxD) ||
        segIntersectsOrClose(x1, y1, x2, y2, lat.p2.x, lat.p2.y, lat.p3.x, lat.p3.y, maxD) ||
        segIntersectsOrClose(x1, y1, x2, y2, lat.p3.x, lat.p3.y, lat.p1.x, lat.p1.y, maxD);
    }
    if (!hit) continue;

    lat._lastPluckT = now;
    lat.pluckT = cfg.pluckDur || 1.5;
    G.aether.latticePlucks++;
    G.aether.motifFreq.pluck++;
    plucked++;

    const col = lat.color || '#38bdf8';
    G.aether.pluckBeams.push(
      { x1: lat.p1.x, y1: lat.p1.y, x2: lat.p2.x, y2: lat.p2.y, color: col, life: 0.45, maxLife: 0.45 },
      { x1: lat.p2.x, y1: lat.p2.y, x2: lat.p3.x, y2: lat.p3.y, color: col, life: 0.45, maxLife: 0.45 },
      { x1: lat.p3.x, y1: lat.p3.y, x2: lat.p1.x, y2: lat.p1.y, color: col, life: 0.45, maxLife: 0.45 }
    );

    if (typeof G.gridFreq === 'number') G.gridFreq = Math.min(51.0, G.gridFreq + (cfg.pluckGridHz || 0.30));
    if (G.dreadnought) G.dreadnought.charge = Math.min(G.dreadnought.maxCharge || 100, (G.dreadnought.charge || 0) + (cfg.pluckDreadCharge || 5));

    const cx = (lat.p1.x + lat.p2.x + lat.p3.x) / 3, cy = (lat.p1.y + lat.p2.y + lat.p3.y) / 3;
    if (typeof addText === 'function') addText(cx, cy - 16, '♪ LATTICE CHORD PLUCK!', col, 12);

    if (G.enemies) {
      for (const e of G.enemies) {
        if (!e || e.dead) continue;
        const onEdge = typeof distToSeg === 'function' && (
          distToSeg(e.x, e.y, lat.p1.x, lat.p1.y, lat.p2.x, lat.p2.y) <= (e.r || 12) + 22 ||
          distToSeg(e.x, e.y, lat.p2.x, lat.p2.y, lat.p3.x, lat.p3.y) <= (e.r || 12) + 22 ||
          distToSeg(e.x, e.y, lat.p3.x, lat.p3.y, lat.p1.x, lat.p1.y) <= (e.r || 12) + 22
        );
        const inside = typeof pointInTriangle === 'function' && pointInTriangle(e.x, e.y, lat.p1.x, lat.p1.y, lat.p2.x, lat.p2.y, lat.p3.x, lat.p3.y);
        if (onEdge || inside) {
          e.chordMarkedT = Math.max(e.chordMarkedT || 0, cfg.chordMarkDur || 3.0);
          e.emergentTags = e.emergentTags || [];
          if (!e.emergentTags.includes('lattice_pluck')) e.emergentTags.push('lattice_pluck');
          if (e.isStormInsulator && !e.insulatorCracked) crackStormInsulator(e);
          dealDamage(e, cfg.pluckDmg || 55, 'energy', src || null, { isReaction: true, isPluck: true, chain: ['lattice_pluck'] });
        }
      }
    }
  }
  return plucked;
}

function triggerSwapMomentum(t1, t2) {
  if (!G || !G.aether || !t1 || !t2) return 0;
  const cfg = getAetherCfg().latticeChoreo;
  const rushDur = cfg.swapRushDur || 4.0;
  t1.cd = 0; t2.cd = 0;
  t1.swapRushT = Math.max(t1.swapRushT || 0, rushDur);
  t2.swapRushT = Math.max(t2.swapRushT || 0, rushDur);
  G.aether.swapMomentumCount++;
  G.aether.motifFreq.swap++;
  G.aether.swapWakes.push({ x1: t1.x, y1: t1.y, x2: t2.x, y2: t2.y, life: 0.55, maxLife: 0.55 });

  let hits = 0;
  const corrR = cfg.swapCorridorPx || 42;
  const kb = cfg.swapKnockbackPx || 24;
  if (G.enemies && typeof distToSeg === 'function') {
    for (const e of G.enemies) {
      if (!e || e.dead) continue;
      if (distToSeg(e.x, e.y, t1.x, t1.y, t2.x, t2.y) <= corrR + (e.r || 12)) {
        hits++;
        if (e.type !== 'boss') e.d = Math.max(0, (e.d || 0) - kb);
        e.stealth = false;
        e.revealT = Math.max(e.revealT || 0, 3.0);
        e.emergentTags = e.emergentTags || [];
        if (!e.emergentTags.includes('phase_swap')) e.emergentTags.push('phase_swap');
        if (e.isScentStalker && !e.stalkerCracked) crackScentStalker(e);
        dealDamage(e, 45, 'phys', t1, { isReaction: true, isSwapWake: true, chain: ['phase_swap'] });
      }
    }
  }
  pluckHarmonicLattice(t1.x, t1.y, t2.x, t2.y, t1, true);
  if (typeof addText === 'function') addText((t1.x + t2.x) * 0.5, (t1.y + t2.y) * 0.5 - 22, '⇄ PHASE-SWAP WAKE! +35% SPD', '#38bdf8', 13);
  return hits;
}

function triggerPheromoneFlare(x, y, src, opts) {
  if (!G || !G.aether || !G.pheromoneMap || (opts && opts.isFlare)) return 0;
  const cfg = getAetherCfg().pheromoneConduit;
  const tileSz = typeof TILE !== 'undefined' ? TILE : 56;
  const sc = Math.floor(x / tileSz), sr = Math.floor(y / tileSz);
  const minPh = cfg.minPheromone || 2.0;

  let seedKey = null;
  for (let dc = -1; dc <= 1 && !seedKey; dc++) {
    for (let dr = -1; dr <= 1 && !seedKey; dr++) {
      const k = (sc + dc) + '_' + (sr + dr);
      if ((G.pheromoneMap[k] || 0) >= minPh) seedKey = k;
    }
  }
  if (!seedKey) return 0;

  const queue = [seedKey], visited = new Set([seedKey]);
  const maxHops = cfg.maxHops || 4;
  const flaredTiles = [];
  while (queue.length > 0 && flaredTiles.length < maxHops) {
    const cur = queue.shift();
    flaredTiles.push(cur);
    G.pheromoneMap[cur] = Math.max(0, (G.pheromoneMap[cur] || 0) - 0.8);
    const [cc, cr] = cur.split('_').map(Number);
    for (let dc = -1; dc <= 1; dc++) {
      for (let dr = -1; dr <= 1; dr++) {
        if (dc === 0 && dr === 0) continue;
        const nk = (cc + dc) + '_' + (cr + dr);
        if (!visited.has(nk) && (G.pheromoneMap[nk] || 0) >= 1.2) {
          visited.add(nk);
          queue.push(nk);
          G.aether.flareLinks.push({
            x1: cc * tileSz + tileSz * 0.5, y1: cr * tileSz + tileSz * 0.5,
            x2: (cc + dc) * tileSz + tileSz * 0.5, y2: (cr + dr) * tileSz + tileSz * 0.5,
            life: 0.45, maxLife: 0.45
          });
        }
      }
    }
  }

  G.aether.pheromoneFlares += flaredTiles.length;
  G.aether.motifFreq.pheromone++;
  if (G.dreadnought) G.dreadnought.charge = Math.min(G.dreadnought.maxCharge || 100, (G.dreadnought.charge || 0) + (cfg.flareDreadCharge || 5));

  const dmg = cfg.flareDmg || 75, rad = cfg.flareRadius || 85;
  const chain = (typeof appendChainStep === 'function') ? appendChainStep((opts && opts.chain) || ['plasma'], 'pheromone_flare') : ['pheromone_flare'];
  for (const fk of flaredTiles) {
    const [fc, fr] = fk.split('_').map(Number);
    const fx = fc * tileSz + tileSz * 0.5, fy = fr * tileSz + tileSz * 0.5;
    if (typeof burst === 'function') burst(fx, fy, 12, '#fb923c', 110, 0.4, 2.5, true);
    if (G.enemies) {
      for (const foe of G.enemies) {
        if (foe && !foe.dead && Math.hypot(foe.x - fx, foe.y - fy) <= rad + (foe.r || 12)) {
          foe.emergentTags = foe.emergentTags || [];
          if (!foe.emergentTags.includes('pheromone_flare')) foe.emergentTags.push('pheromone_flare');
          if (foe.isStringDampener && !foe.dampenerCracked) crackStringDampener(foe);
          dealDamage(foe, dmg, 'plasma', src || null, { isReaction: true, isFlare: true, chain });
        }
      }
    }
  }
  if (typeof addText === 'function') addText(x, y - 24, '🔥 PHEROMONE FLARE x' + flaredTiles.length + '!', '#f97316', 13);
  return flaredTiles.length;
}

function processBarricadeConduitPulse(bar, dt) {
  if (!G || !G.aether || !bar || !G.towers) return false;
  bar._conduitCd = Math.max(0, (bar._conduitCd || 0) - (dt || 0));
  if (bar._conduitCd > 0) return false;
  const cfg = getAetherCfg().pheromoneConduit;
  const linkPx = cfg.barricadeLinkPx || 125;
  const conduitTw = G.towers.find(tw => tw && (tw.type === 'relay' || tw.type === 'tesla') && Math.hypot(tw.x - bar.x, tw.y - bar.y) <= linkPx);
  if (!conduitTw) return false;

  bar._conduitCd = 1.0;
  if (typeof G.gridFreq === 'number') G.gridFreq = Math.min(51.0, G.gridFreq + (cfg.barricadeGridHz || 0.15));
  bar.hp = Math.min(bar.maxHp || 300, (bar.hp || 0) + (cfg.barricadeShieldHeal || 14));
  G.aether.barricadeConduits++;
  G.aether.motifFreq.pheromone++;
  if (typeof addBolt === 'function') addBolt(conduitTw.x, conduitTw.y, bar.x, bar.y, '#38bdf8');
  return true;
}

function processAetherHit(e, src, a, type, opts) {
  if (!G || !e || !G.aether) return a;
  const cfg = getAetherCfg();
  const isOrb = !!(opts && opts.isOrbital);

  if (isOrb) {
    const marked = (e.chordMarkedT || 0) > 0 || (e.emergentTags && (e.emergentTags.includes('pheromone_flare') || e.emergentTags.includes('weather_catalysis')));
    if (marked) {
      a *= (cfg.pheromoneConduit.orbitalChordMult || 1.35);
      G.aether.orbitalPrecisionHits++;
      e.emergentTags = e.emergentTags || [];
      if (!e.emergentTags.includes('orbital_precision')) e.emergentTags.push('orbital_precision');
      if (e.isScentStalker && !e.stalkerCracked) crackScentStalker(e);
    }
  }

  if (e.isStormInsulator && !e.insulatorCracked) {
    if (!(opts && opts.isPluck) && (type === 'energy' || type === 'tesla' || (opts && opts.isWeatherCatalysis))) {
      a *= (cfg.aetherAI.insulatorStormMult || 0.65);
    }
  }

  if (e.isStringDampener && !e.dampenerCracked) {
    if ((opts && opts.isWhipArc) || (e.whipSnappedT || 0) > 0) {
      crackStringDampener(e);
    } else if (src && (src.swapRushT || 0) > 0 && Math.random() < (cfg.aetherAI.dampenerSwapDodge || 0.30)) {
      if (typeof addText === 'function') addText(e.x, e.y - 20, '♪ EVADED SWAP', '#a855f7', 11);
      return 0;
    }
  }

  return a;
}

function analyzeAetherConductor(waveNum) {
  if (!G || !G.aether || !G.aether.motifFreq) return [];
  const cfg = getAetherCfg().aetherAI;
  const mwCount = (G.topology && G.topology.masterworkCount) || 0;
  const unlocked = waveNum >= (cfg.unlockWave || 5) || (waveNum >= (cfg.earlyUnlockWave || 3) && mwCount >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.aether.aetherThreats = [];
    return [];
  }
  const mf = G.aether.motifFreq;
  const trig = cfg.triggerCount || 2;
  const picks = [];
  if ((mf.weather || 0) >= trig) picks.push('storm_insulator');
  if ((mf.pluck || 0) >= trig || (mf.swap || 0) >= trig) picks.push('string_dampener');
  if ((mf.pheromone || 0) >= trig) picks.push('scent_stalker');
  G.aether.aetherThreats = picks.slice();
  if (picks.length === 0) return [];
  const cap = Math.min(3, Math.max(1, picks.length));
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateAetherSystems(dt) {
  if (!G || !G.aether) return;
  const ac = G.aether;
  if (ac.choirT > 0) ac.choirT = Math.max(0, ac.choirT - dt);
  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(ac.swapWakes);
  decay(ac.pluckBeams);
  decay(ac.flareLinks);
  decay(ac.weatherRings);

  if (G.harmonicLattices) {
    for (const lat of G.harmonicLattices) {
      if (!lat) continue;
      if (lat.pluckT > 0) lat.pluckT = Math.max(0, lat.pluckT - dt);
      if (lat.mutedT > 0) lat.mutedT = Math.max(0, lat.mutedT - dt);
    }
  }
  if (G.enemies) {
    for (const e of G.enemies) {
      if (!e || e.dead) continue;
      if (e.chordMarkedT > 0) e.chordMarkedT = Math.max(0, e.chordMarkedT - dt);
    }
  }
}

/* ============================================================
   41.0 THE ZERO-G FLUID ALCHEMY, PORTAL VECTOR SLING & PARRY ECHO ENGINE
   ============================================================ */

function getWardenCfg() {
  if (typeof CONTINUUM_WARDEN_CONFIG !== 'undefined') return CONTINUUM_WARDEN_CONFIG;
  return {
    cloudAlchemy: { bioGasChainRadius: 140, ionizedSteamDmg: 65, ionizedSteamShieldStrip: 30, ionizedSteamGridHz: 0.25, fissureCoolAmt: 18, zeroGShellSpeedMult: 0.35, zeroGCloudLifeDiv: 1.5, zeroGCloudRadiusMult: 1.5, zeroGBallisticMult: 1.30, zeroGArmorPen: 0.15 },
    portalSling: { entryRadiusPx: 38, slingshotDmgMult: 1.45, stressPerShot: 8, conduitSyncRadiusPx: 125, minionRateBoost: 2.0, emitterBatteryHeal: 8, conduitSpeedBonus: 0.25, conduitHeatCool: 15 },
    parryEcho: { echoDelaySec: 1.0, echoDmgRatio: 0.50, echoRadiusPx: 80 },
    masterwork: { minEraCount: 16, rewardGold: 1600, rewardCores: 24, overdriveDur: 5.0, gridBoostHz: 0.8, mechBatteryFull: 100 },
    wardenAI: { unlockWave: 5, earlyUnlockWave: 3, earlyUnlockMasterworks: 2, triggerCount: 2, scrubberRadius: 115, scrubberHealPerSec: 60, scrubberPlasmaMult: 0.65, scrubberBurstDmg: 190, scrubberBounty: 44, anchorRadius: 110, anchorLifeDrainPerSec: 4.0, anchorBounty: 46, anchorParadoxCharge: 10, leechRadius: 120, leechShieldPerSec: 45, leechBounty: 52, leechCores: 1 }
  };
}

function rewardWardenCrack(e, text, col, goldAmt, coreAmt) {
  if (!G || !e) return;
  G.gold = (G.gold || 0) + (goldAmt || 0);
  if (coreAmt > 0 && typeof addCores === 'function') addCores(coreAmt);
  if (typeof burst === 'function') burst(e.x, e.y, 18, col || '#84cc16', 130, 0.45, 3, true);
  if (typeof addText === 'function') addText(e.x, e.y - 28, text, col || '#84cc16', 13);
}

function crackGasScrubber(e) {
  if (!G || !e || !e.isGasScrubber || e.scrubberCracked) return;
  const ai = getWardenCfg().wardenAI;
  e.scrubberCracked = true;
  if (G.enemies) {
    for (const foe of G.enemies) {
      if (foe && !foe.dead && Math.hypot(foe.x - e.x, foe.y - e.y) <= 105) {
        dealDamage(foe, ai.scrubberBurstDmg || 190, 'true', null, { isReaction: true, noReaction: true, chain: ['cloud_catalysis'] });
      }
    }
  }
  rewardWardenCrack(e, '+' + (ai.scrubberBounty || 44) + 'G SCRUBBER RUPTURED!', '#84cc16', ai.scrubberBounty || 44, 0);
}

function crackFoldAnchor(e) {
  if (!G || !e || !e.isFoldAnchor || e.anchorCracked) return;
  const ai = getWardenCfg().wardenAI;
  e.anchorCracked = true;
  if (G.paradox) G.paradox.charge = Math.min(100, (G.paradox.charge || 0) + (ai.anchorParadoxCharge || 10));
  rewardWardenCrack(e, '+' + (ai.anchorBounty || 46) + 'G +' + (ai.anchorParadoxCharge || 10) + '% PRDX!', '#c084fc', ai.anchorBounty || 46, 0);
}

function crackGravityLeech(e) {
  if (!G || !e || !e.isGravityLeech || e.leechCracked) return;
  const ai = getWardenCfg().wardenAI;
  e.leechCracked = true;
  e.shield = 0;
  rewardWardenCrack(e, '+' + (ai.leechBounty || 52) + 'G +' + (ai.leechCores || 1) + 'C LEECH CRUSHED!', '#38bdf8', ai.leechBounty || 52, ai.leechCores || 1);
}

function applyZeroGravityCloudStep(cloud, dt) {
  if (!G || !cloud || !G.zeroGravityFields || G.zeroGravityFields.length === 0) return dt;
  const cfg = getWardenCfg().cloudAlchemy;
  const inside = G.zeroGravityFields.some(zg => zg && Math.hypot((cloud.x || 0) - zg.x, (cloud.y || 0) - zg.y) <= (zg.r || 75) + (cloud.r || 65) * 0.45);
  if (!inside) return dt;
  if (!cloud._zeroGBoosted) {
    cloud._zeroGBoosted = true;
    cloud._baseR = cloud.r || 65;
    cloud.r = Math.round(cloud._baseR * (cfg.zeroGCloudRadiusMult || 1.5));
  }
  return dt / (cfg.zeroGCloudLifeDiv || 1.5);
}

function processCloudCatalysis(x, y, elemType, src, opts) {
  if (!G || !G.warden || (opts && opts.isCloudProc)) return 0;
  const cfg = getWardenCfg().cloudAlchemy;
  const wd = G.warden;
  let procs = 0;

  // 1A-i: Bio-Gas Thermobaric Chain Ignition
  if ((elemType === 'plasma' || elemType === 'rail' || elemType === 'hellfire' || elemType === 'energy' || elemType === 'tesla' || (opts && opts.isParryEcho)) && G.bioGasClouds && G.bioGasClouds.length > 0) {
    const seed = G.bioGasClouds.find(g => g && Math.hypot((g.x || 0) - x, (g.y || 0) - y) <= (g.r || 70) + 28);
    if (seed) {
      const chainR = cfg.bioGasChainRadius || 140;
      const toDetonate = [seed];
      const seen = new Set([seed]);
      const q = [seed];
      while (q.length > 0 && toDetonate.length < 6) {
        const cur = q.shift();
        for (const other of G.bioGasClouds) {
          if (!other || seen.has(other)) continue;
          if (Math.hypot((other.x || 0) - cur.x, (other.y || 0) - cur.y) <= chainR) {
            seen.add(other);
            q.push(other);
            toDetonate.push(other);
            wd.cloudLinks.push({ x1: cur.x, y1: cur.y, x2: other.x, y2: other.y, color: '#a3e635', life: 0.45, maxLife: 0.45 });
          }
        }
      }
      for (const gas of toDetonate) {
        if (G.enemies) {
          for (const foe of G.enemies) {
            if (!foe || foe.dead) continue;
            if (Math.hypot(foe.x - gas.x, foe.y - gas.y) <= 115) {
              foe.emergentTags = foe.emergentTags || [];
              if (!foe.emergentTags.includes('cloud_catalysis')) foe.emergentTags.push('cloud_catalysis');
              if (foe.isFoldAnchor && !foe.anchorCracked) crackFoldAnchor(foe);
              if (foe.isGravityLeech && !foe.leechCracked) crackGravityLeech(foe);
            }
          }
        }
        if (typeof detonateThermobaricBioGas === 'function') detonateThermobaricBioGas(gas);
        wd.cloudCatalysis++;
        wd.motifFreq.cloud++;
        procs++;
      }
    }
  }

  // 1A-ii: Ionized Steam Cloud (tesla / energy strikes steamCloud)
  if ((elemType === 'energy' || elemType === 'tesla') && G.steamClouds && G.steamClouds.length > 0) {
    for (const st of G.steamClouds) {
      if (!st || (st._ionCd || 0) > 0) continue;
      if (Math.hypot((st.x || 0) - x, (st.y || 0) - y) <= (st.r || 65) + 32) {
        st._ionCd = 0.8;
        wd.ionizedSteams++;
        wd.motifFreq.cloud++;
        if (typeof G.gridFreq === 'number') G.gridFreq = Math.min(51.0, G.gridFreq + (cfg.ionizedSteamGridHz || 0.25));
        wd.echoRings.push({ x: st.x, y: st.y, r: st.r || 65, color: '#67e8f9', life: 0.45, maxLife: 0.45 });
        if (typeof addText === 'function') addText(st.x, st.y - 22, '⚡ IONIZED STEAM VAPOR!', '#67e8f9', 12);
        if (G.enemies) {
          const chain = (typeof appendChainStep === 'function') ? appendChainStep((opts && opts.chain) || ['tesla'], 'ionized_steam') : ['ionized_steam'];
          for (const foe of G.enemies) {
            if (!foe || foe.dead) continue;
            if (Math.hypot(foe.x - st.x, foe.y - st.y) <= (st.r || 65) + (foe.r || 12)) {
              if (foe.shield > 0) foe.shield = Math.max(0, foe.shield - (cfg.ionizedSteamShieldStrip || 30));
              foe.emergentTags = foe.emergentTags || [];
              if (!foe.emergentTags.includes('ionized_steam')) foe.emergentTags.push('ionized_steam');
              if (foe.isGasScrubber && !foe.scrubberCracked) crackGasScrubber(foe);
              dealDamage(foe, cfg.ionizedSteamDmg || 65, 'energy', src || null, { isReaction: true, isCloudProc: true, chain });
            }
          }
        }
        procs++;
      }
    }
  }

  // 1A-iii: Magma-Cryo Steam Vent (cryo hits geomorphicFissures)
  if (elemType === 'cryo' && G.geomorphicFissures && G.geomorphicFissures.length > 0 && typeof distToSeg === 'function') {
    for (const fis of G.geomorphicFissures) {
      if (!fis || (fis._cryoVentCd || 0) > 0) continue;
      if (distToSeg(x, y, fis.x1, fis.y1, fis.x2, fis.y2) <= 95) {
        fis._cryoVentCd = 1.5;
        if (typeof spawnSteamCloud === 'function') spawnSteamCloud(x, y);
        if (G.towers) {
          for (const tw of G.towers) {
            if (tw && typeof tw.heat === 'number' && Math.hypot(tw.x - x, tw.y - y) <= 130) {
              tw.heat = Math.max(0, tw.heat - (cfg.fissureCoolAmt || 18));
            }
          }
        }
        wd.cloudCatalysis++;
        wd.motifFreq.cloud++;
        procs++;
      }
    }
  }
  return procs;
}

function pulseConduitsAt(x, y, src) {
  if (!G || !G.warden || !G.logisticsConduits || G.logisticsConduits.length === 0) return 0;
  const cfg = getWardenCfg().portalSling;
  const rad = cfg.conduitSyncRadiusPx || 125;
  const tileSz = typeof TILE !== 'undefined' ? TILE : 56;
  let count = 0;
  for (const con of G.logisticsConduits) {
    if (!con) continue;
    const x1 = con.c1 * tileSz + tileSz * 0.5, y1 = con.r1 * tileSz + tileSz * 0.5;
    const x2 = con.c2 * tileSz + tileSz * 0.5, y2 = con.r2 * tileSz + tileSz * 0.5;
    if (Math.hypot(x - x1, y - y1) <= rad || Math.hypot(x - x2, y - y2) <= rad ||
      (typeof distToSeg === 'function' && distToSeg(x, y, x1, y1, x2, y2) <= 45)) {
      const t1 = G.grid && G.grid[con.r1] && G.grid[con.r1][con.c1];
      const t2 = G.grid && G.grid[con.r2] && G.grid[con.r2][con.c2];
      [t1, t2].forEach(tw => {
        if (tw && tw.type) {
          tw.conduitRushT = Math.max(tw.conduitRushT || 0, 3.5);
          if (typeof tw.heat === 'number') tw.heat = Math.max(0, tw.heat - (cfg.conduitHeatCool || 15));
        }
      });
      G.warden.conduitSyncs++;
      count++;
    }
  }
  return count;
}

function slingShotThroughFolds(x1, y1, x2, y2, baseDmg, elemType, src, opts) {
  if (!G || !G.warden || !G.spatialFolds || G.spatialFolds.length === 0 || (opts && opts.isPortalSling)) return 0;
  const cfg = getWardenCfg().portalSling;
  const entryR = cfg.entryRadiusPx || 38;
  const mult = cfg.slingshotDmgMult || 1.45;
  const stressAdd = cfg.stressPerShot || 8;
  let procs = 0;

  for (const fold of G.spatialFolds) {
    if (!fold || !fold.active || !fold.ptA || !fold.ptB) continue;
    const nearA = (typeof distToSeg === 'function')
      ? distToSeg(fold.ptA.x, fold.ptA.y, x1, y1, x2, y2) <= entryR
      : Math.hypot(x2 - fold.ptA.x, y2 - fold.ptA.y) <= entryR;
    if (!nearA) continue;

    procs++;
    G.warden.portalSlings++;
    G.warden.motifFreq.fold++;
    const anchored = G.enemies && G.enemies.some(e => !e.dead && e.isFoldAnchor && !e.anchorCracked && Math.hypot(e.x - fold.ptA.x, e.y - fold.ptA.y) <= (getWardenCfg().wardenAI.anchorRadius || 110));
    if (!anchored) {
      fold.stress = (fold.stress || 0) + stressAdd;
    }

    const dmg = Math.round((baseDmg || 60) * mult);
    const outX = fold.ptB.x, outY = fold.ptB.y;
    G.warden.portalBeams.push({ x1: fold.ptA.x, y1: fold.ptA.y, x2: outX, y2: outY, life: 0.45, maxLife: 0.45 });
    if (typeof burst === 'function') burst(outX, outY, 12, '#c084fc', 120, 0.35, 2.5, true);
    if (typeof addText === 'function') addText(outX, outY - 22, '🌀 PORTAL SLING x' + mult.toFixed(2) + '!', '#c084fc', 12);

    const chain = (typeof appendChainStep === 'function') ? appendChainStep((opts && opts.chain) || [elemType || 'rail'], 'portal_sling') : ['portal_sling'];
    if (G.enemies) {
      for (const foe of G.enemies) {
        if (!foe || foe.dead) continue;
        if (Math.hypot(foe.x - outX, foe.y - outY) <= 105 + (foe.r || 12)) {
          foe.emergentTags = foe.emergentTags || [];
          if (!foe.emergentTags.includes('portal_sling')) foe.emergentTags.push('portal_sling');
          if (foe.isGasScrubber && !foe.scrubberCracked) crackGasScrubber(foe);
          dealDamage(foe, dmg, elemType || 'energy', src || null, { isReaction: true, isPortalSling: true, chain });
        }
      }
    }
    processCloudCatalysis(outX, outY, elemType || 'plasma', src, { isPortalSling: true, chain });
    if (typeof pluckHarmonicLattice === 'function') pluckHarmonicLattice(outX - 18, outY, outX + 18, outY, src);
    pulseConduitsAt(outX, outY, src);
    if (fold.stress >= (fold.maxStress || 100) && typeof triggerAbyssalTear === 'function') triggerAbyssalTear(fold);
  }
  return procs;
}

function processDeflectedImpact(proj, critDmg) {
  if (!G || !G.warden || !proj) return false;
  const cfg = getWardenCfg().parryEcho;
  const wd = G.warden;
  wd.parryEchoes++;
  wd.motifFreq.parry++;
  wd.echoRings.push({ x: proj.tx, y: proj.ty, r: cfg.echoRadiusPx || 80, color: '#38bdf8', life: 0.5, maxLife: 0.5 });

  processCloudCatalysis(proj.tx, proj.ty, 'plasma', null, { isParryEcho: true, chain: ['parry_echo'] });
  if (typeof pluckHarmonicLattice === 'function') pluckHarmonicLattice(proj.sx, proj.sy, proj.tx, proj.ty, null);

  wd.pendingEchoes.push({
    x: proj.tx, y: proj.ty,
    dmg: Math.round((critDmg || 300) * (cfg.echoDmgRatio || 0.50)),
    radius: cfg.echoRadiusPx || 80,
    delay: cfg.echoDelaySec || 1.0
  });
  G.temporalEchoes = G.temporalEchoes || [];
  G.temporalEchoes.push({ x: proj.sx, y: proj.sy, tx: proj.tx, ty: proj.ty, dmg: Math.round((critDmg || 300) * 0.5), life: 1.1, maxLife: 1.1 });
  return true;
}

function processWardenHit(e, src, a, type, opts) {
  if (!G || !e || !G.warden) return a;
  const cfg = getWardenCfg();

  // 1B: Hyper-Velocity Ballistics when projectile passes through a Zero-G field
  if (src && typeof src.x === 'number' && G.zeroGravityFields && G.zeroGravityFields.length > 0 && typeof distToSeg === 'function') {
    const throughZG = G.zeroGravityFields.some(zg => zg && distToSeg(zg.x, zg.y, src.x, src.y, e.x, e.y) <= (zg.r || 75));
    if (throughZG && !(opts && opts.isReaction)) {
      a *= (cfg.cloudAlchemy.zeroGBallisticMult || 1.30);
      if (e.armor > 0) e.shred = Math.min(e.armor, (e.shred || 0) + (cfg.cloudAlchemy.zeroGArmorPen || 0.15));
      e.emergentTags = e.emergentTags || [];
      if (!e.emergentTags.includes('zero_g_ballistics')) e.emergentTags.push('zero_g_ballistics');
      if (e.isGasScrubber && !e.scrubberCracked) crackGasScrubber(e);
    }
  }

  // Warden AI: gas_scrubber damps Plasma by -35% until cracked
  if (e.isGasScrubber && !e.scrubberCracked) {
    if (type === 'plasma' && !(opts && opts.isCloudProc)) {
      a *= (cfg.wardenAI.scrubberPlasmaMult || 0.65);
    }
  }

  // Warden AI: fold_anchor cracked by Lattice Pluck or Parry Echo
  if (e.isFoldAnchor && !e.anchorCracked) {
    if (opts && (opts.isPluck || opts.isParryEcho)) crackFoldAnchor(e);
  }

  // Warden AI: gravity_leech cracked by Temporal Echo Replay
  if (e.isGravityLeech && !e.leechCracked) {
    if (opts && opts.isTemporalReplay) crackGravityLeech(e);
  }
  return a;
}

function analyzeContinuumWarden(waveNum) {
  if (!G || !G.warden || !G.warden.motifFreq) return [];
  const cfg = getWardenCfg().wardenAI;
  const mwCount = (G.topology && G.topology.masterworkCount) || 0;
  const unlocked = waveNum >= (cfg.unlockWave || 5) || (waveNum >= (cfg.earlyUnlockWave || 3) && mwCount >= (cfg.earlyUnlockMasterworks || 2));
  if (!unlocked) {
    G.warden.wardenThreats = [];
    return [];
  }
  const mf = G.warden.motifFreq;
  const trig = cfg.triggerCount || 2;
  const picks = [];
  if ((mf.cloud || 0) >= trig) picks.push('gas_scrubber');
  if ((mf.fold || 0) >= trig) picks.push('fold_anchor');
  if ((mf.zerog || 0) >= trig || (mf.parry || 0) >= trig) picks.push('gravity_leech');
  G.warden.wardenThreats = picks.slice();
  if (picks.length === 0) return [];
  const cap = Math.min(3, Math.max(1, picks.length));
  const out = [];
  for (let i = 0; i < cap; i++) out.push(picks[i % picks.length]);
  return out;
}

function updateWardenSystems(dt) {
  if (!G || !G.warden) return;
  const wd = G.warden;
  if (wd.echoOverdriveT > 0) wd.echoOverdriveT = Math.max(0, wd.echoOverdriveT - dt);

  const decay = (arr) => {
    if (!arr || arr.length === 0) return;
    for (let i = arr.length - 1; i >= 0; i--) {
      arr[i].life -= dt;
      if (arr[i].life <= 0) arr.splice(i, 1);
    }
  };
  decay(wd.portalBeams);
  decay(wd.cloudLinks);
  decay(wd.echoRings);

  if (G.steamClouds) {
    for (const s of G.steamClouds) if (s && s._ionCd > 0) s._ionCd = Math.max(0, s._ionCd - dt);
  }
  if (G.geomorphicFissures) {
    for (const f of G.geomorphicFissures) if (f && f._cryoVentCd > 0) f._cryoVentCd = Math.max(0, f._cryoVentCd - dt);
  }
  if (G.towers) {
    for (const tw of G.towers) if (tw && tw.conduitRushT > 0) tw.conduitRushT = Math.max(0, tw.conduitRushT - dt);
  }

  // Process pending Temporal Echo Replay shots (from Counter-Battery Parry)
  if (wd.pendingEchoes && wd.pendingEchoes.length > 0) {
    for (let i = wd.pendingEchoes.length - 1; i >= 0; i--) {
      const pe = wd.pendingEchoes[i];
      pe.delay -= dt;
      if (pe.delay <= 0) {
        wd.pendingEchoes.splice(i, 1);
        wd.echoRings.push({ x: pe.x, y: pe.y, r: pe.radius || 80, color: '#a855f7', life: 0.45, maxLife: 0.45 });
        if (typeof addText === 'function') addText(pe.x, pe.y - 26, '↺ TEMPORAL ECHO REPLAY!', '#a855f7', 13);
        if (G.enemies) {
          for (const foe of G.enemies) {
            if (!foe || foe.dead) continue;
            if (Math.hypot(foe.x - pe.x, foe.y - pe.y) <= (pe.radius || 80) + (foe.r || 12)) {
              foe.emergentTags = foe.emergentTags || [];
              if (!foe.emergentTags.includes('temporal_replay')) foe.emergentTags.push('temporal_replay');
              if (foe.isGravityLeech && !foe.leechCracked) crackGravityLeech(foe);
              dealDamage(foe, pe.dmg, 'energy', null, { isReaction: true, isTemporalReplay: true, chain: ['parry_echo', 'temporal_replay'] });
            }
          }
        }
      }
    }
  }
}
