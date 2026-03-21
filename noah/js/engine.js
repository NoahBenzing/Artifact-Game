/**
 * NOAH — Enhanced Engine v2
 * Ponca City / Arkansas River / Kaw Lake system
 * Wildlife AI · Cinematic terrain rendering · Full environmental simulation
 */

import { ARTIFACT_TYPES, TERRAIN_TYPES, CULTURAL_PERIODS, VISIBILITY_FACTORS } from './data.js';

// ── SEEDED PRNG ───────────────────────────────────────────────────────────────
export class SeededRNG {
  constructor(seed) { this.seed = seed >>> 0; }
  next() {
    this.seed ^= this.seed << 13;
    this.seed ^= this.seed >> 17;
    this.seed ^= this.seed << 5;
    return (this.seed >>> 0) / 0xFFFFFFFF;
  }
  range(min, max) { return min + this.next() * (max - min); }
  int(min, max)   { return Math.floor(this.range(min, max + 1)); }
  pick(arr)       { return arr[Math.floor(this.next() * arr.length)]; }
  bool(p)         { return this.next() < p; }
}

// ── SURVEY GRID ───────────────────────────────────────────────────────────────
export class SurveyGrid {
  constructor(cols, rows) {
    this.cols = cols; this.rows = rows;
    this.cells = new Map();
  }
  cellId(c, r) { return `${String.fromCharCode(65 + c)}-${String(r + 1).padStart(2,'0')}`; }
  initCell(c, r) {
    const id = this.cellId(c, r);
    if (!this.cells.has(id)) {
      this.cells.set(id, { id, col:c, row:r, surveyed:false, pct:0, artifacts:[], discovered:[] });
    }
    return this.cells.get(id);
  }
  getCell(c, r) { return this.cells.get(this.cellId(c, r)); }
}

// ── TERRAIN GENERATOR (Ponca City / Kaw Lake system) ──────────────────────────
export class TerrainGenerator {
  constructor(seed) { this.rng = new SeededRNG(seed); }

  generate(cols, rows) {
    // Meandering river using Bézier-like noise
    const riverY = Math.floor(rows * 0.58);
    const meander = [];
    let phase = this.rng.range(0, Math.PI * 2);
    for (let c = 0; c < cols; c++) {
      phase += 0.28 + this.rng.range(-0.05, 0.05);
      meander[c] = riverY + Math.round(Math.sin(phase) * 2.5 + Math.cos(phase * 0.6) * 1.5);
    }

    // Elevation map (simplex-like noise via multiple sine layers)
    const elev = [];
    for (let r = 0; r < rows; r++) {
      elev[r] = [];
      for (let c = 0; c < cols; c++) {
        const nx = c / cols, ny = r / rows;
        elev[r][c] =
          Math.sin(nx * 3.7 + ny * 2.1) * 0.4 +
          Math.sin(nx * 7.2 - ny * 4.3) * 0.2 +
          Math.sin(nx * 1.1 + ny * 8.5) * 0.15 +
          Math.cos(nx * 5.5 - ny * 1.8) * 0.1;
      }
    }

    const terrain = [];
    for (let r = 0; r < rows; r++) {
      terrain[r] = [];
      for (let c = 0; c < cols; c++) {
        terrain[r][c] = this._classify(c, r, meander[c], elev[r][c], rows, cols);
      }
    }

    // Cutbank on outside bends
    for (let c = 2; c < cols - 2; c++) {
      if (meander[c] < meander[c-1] && meander[c] < meander[c+1]) {
        const r = meander[c] - 1;
        if (r >= 0) terrain[r][c] = 'cutbank';
      }
    }

    // Kaw Lake area (northwest)
    const lakeC = Math.floor(cols * 0.08), lakeR = Math.floor(rows * 0.15);
    for (let c = lakeC; c < lakeC + 5; c++) {
      for (let r = lakeR; r < lakeR + 5; r++) {
        if (r < rows && c < cols) terrain[r][c] = 'oxbow';
      }
    }

    // Osage Hills scrub (upper right) — Cross Timbers
    for (let c = Math.floor(cols * 0.65); c < cols; c++) {
      for (let r = 0; r < Math.floor(rows * 0.35); r++) {
        terrain[r][c] = 'cross_timbers';
      }
    }

    // Agricultural fields (wheat/soy) upper-center
    for (let c = Math.floor(cols * 0.3); c < Math.floor(cols * 0.65); c++) {
      for (let r = 0; r < Math.floor(rows * 0.28); r++) {
        terrain[r][c] = 'plowed_field';
      }
    }

    // Limestone/chert outcrop cluster
    const limC = Math.floor(cols * 0.45), limR = Math.floor(rows * 0.62);
    for (let c = limC; c < limC + 3; c++) {
      for (let r = limR; r < limR + 2; r++) {
        if (r < rows && c < cols) terrain[r][c] = 'limestone_outcrop';
      }
    }

    return { terrain, meander, riverY };
  }

  _classify(c, r, riverAt, elev, rows, cols) {
    const dist = Math.abs(r - riverAt);
    if (dist <= 1) return 'gravel_bar';
    if (dist <= 2) return this.rng.bool(0.4) ? 'gravel_bar' : 'low_terrace';
    if (dist <= 5) return 'low_terrace';
    if (dist <= 9) return 'high_terrace';
    return 'high_terrace';
  }
}

// ── ARTIFACT SPAWNER ──────────────────────────────────────────────────────────
export class ArtifactSpawner {
  constructor(seed) { this.rng = new SeededRNG(seed + 7777); }

  spawnForCell(terrainType, conditions = {}) {
    const def = TERRAIN_TYPES[terrainType];
    if (!def) return [];
    const count = Math.floor(this.rng.range(0, 6) * def.artifact_density);
    const arts = [];
    for (let i = 0; i < count; i++) {
      const a = this._generate(def, terrainType, conditions);
      if (a) arts.push(a);
    }
    return arts;
  }

  _generate(def, terrainType, conditions) {
    const periods = def.periods_favored?.includes('mixed')
      ? CULTURAL_PERIODS.map(p => p.id)
      : (def.periods_favored || CULTURAL_PERIODS.map(p => p.id));

    const pool = ARTIFACT_TYPES.filter(t =>
      !t.period || periods.includes(t.period)
    );
    if (!pool.length) return null;

    const total = pool.reduce((s, t) => s + t.rarity, 0);
    let rand = this.rng.next() * total;
    let sel = pool[pool.length - 1];
    for (const t of pool) { rand -= t.rarity; if (rand <= 0) { sel = t; break; } }

    const sr = sel.size_range;
    const length    = this.rng.range(sr.length[0],    sr.length[1]);
    const width     = this.rng.range(sr.width[0],     sr.width[1]);
    const thickness = this.rng.range(sr.thickness[0], sr.thickness[1]);

    return {
      id: `A${Date.now().toString(36)}${Math.floor(this.rng.next()*9999)}`,
      type: sel.id,
      label: sel.label,
      category: sel.category,
      period: sel.period,
      material: this.rng.pick(sel.materials),
      length:    Math.round(length    * 10) / 10,
      width:     Math.round(width     * 10) / 10,
      thickness: Math.round(thickness * 10) / 10,
      cortex:    Math.round(this._cortex(sel.category)),
      patina:    this._patina(terrainType),
      condition: this._condition(sel.category),
      xPct: this.rng.range(0.08, 0.92),
      yPct: this.rng.range(0.08, 0.92),
      discovered: false, photographed: false, cataloged: false,
      confidence_base: sel.confidence_base,
      visibility: 0  // set below
    };
  }

  _cortex(cat) {
    if (cat === 'debitage') return 0;
    return this.rng.range(0, 35);
  }
  _patina(terrain) {
    const map = {
      gravel_bar:       ['River polish','None','Light chalky'],
      high_terrace:     ['Heavy chalky white','Light chalky','Differential (one face)'],
      plowed_field:     ['Light chalky','None','Heat-altered (reddish)'],
      limestone_outcrop:['Heavy chalky white','Differential (one face)'],
      cross_timbers:    ['Light chalky','None']
    };
    return this.rng.pick(map[terrain] || ['None','Light chalky','River polish']);
  }
  _condition(cat) {
    if (cat === 'debitage') return this.rng.pick(['Debitage — primary flake','Debitage — secondary flake','Debitage — tertiary flake']);
    if (cat === 'core')    return 'Core';
    if (cat === 'preform') return 'Preform';
    const r = this.rng.next();
    if (r < 0.22) return 'Complete';
    if (r < 0.48) return 'Proximal fragment';
    if (r < 0.64) return 'Distal fragment';
    if (r < 0.80) return 'Medial fragment';
    return 'Broken base';
  }

  calculateVisibility(artifact, terrainType, conditions) {
    let v = 0.08 + this.rng.range(0, 0.22);
    v += Math.min(1, artifact.length / 70) * 0.28;

    const patinaBonus = {
      'River polish': 0.18, 'Heavy chalky white': 0.22,
      'Heat-altered (reddish)': 0.14, 'Differential (one face)': 0.10
    };
    v += patinaBonus[artifact.patina] || 0;

    const td = TERRAIN_TYPES[terrainType];
    if (td?.visibility === 'high')   v += 0.22;
    if (td?.visibility === 'medium') v += 0.12;

    const sunMod  = VISIBILITY_FACTORS[conditions.sun || 'sun_mid']?.modifier || 1;
    const moistMod = VISIBILITY_FACTORS[conditions.moisture || 'dry_surface']?.modifier || 1;
    const vegMod   = VISIBILITY_FACTORS[conditions.vegetation || 'short_grass']?.modifier || 1;
    v = v * ((sunMod + moistMod + vegMod) / 3);

    return Math.max(0, Math.min(1, v));
  }
}

// ── WILDLIFE AI ───────────────────────────────────────────────────────────────
export const WILDLIFE = [
  {
    id: 'white_tail_deer',
    icon: '🦌',
    name: 'White-tailed Deer',
    behaviors: ['spooks into tree line', 'grazes near river terrace', 'crosses gravel bar', 'watches from scrub edge'],
    terrain_affinity: ['low_terrace', 'high_terrace', 'cross_timbers'],
    time_affinity: 'dawn_dusk',
    gameplay_effect: 'moves_to_open',
    description: 'A doe and two fawns move along the terrace edge. Their path leads toward an open flat with better visibility.'
  },
  {
    id: 'wild_turkey',
    icon: '🦃',
    name: 'Wild Turkey',
    behaviors: ['scratches through leaf litter', 'exposes bare soil patch', 'forages along field edge'],
    terrain_affinity: ['plowed_field', 'cross_timbers', 'high_terrace'],
    time_affinity: 'morning',
    gameplay_effect: 'exposes_soil',
    description: 'A flock of turkeys has been scratching the ground here — a patch of bare soil worth scanning carefully.'
  },
  {
    id: 'red_fox',
    icon: '🦊',
    name: 'Red Fox',
    behaviors: ['trots along field edge', 'investigates burrow in terrace face', 'pauses on gravel bar'],
    terrain_affinity: ['plowed_field', 'high_terrace', 'gravel_bar'],
    time_affinity: 'dawn_dusk',
    gameplay_effect: 'indicates_terrace',
    description: 'A fox trots along the terrace edge — old animal runs often follow the same elevated ground that humans preferred.'
  },
  {
    id: 'bald_eagle',
    icon: '🦅',
    name: 'Bald Eagle',
    behaviors: ['circles above Kaw Lake', 'perches on cottonwood snag', 'dives toward river'],
    terrain_affinity: ['gravel_bar', 'oxbow', 'low_terrace'],
    time_affinity: 'morning',
    gameplay_effect: 'indicates_water',
    description: 'An eagle circles low over the river bend — its focus suggests a gravel bar ahead, and gravel bars mean exposed lithics.'
  },
  {
    id: 'great_blue_heron',
    icon: '🪶',
    name: 'Great Blue Heron',
    behaviors: ['stands motionless in shallows', 'walks slowly along cutbank', 'lifts from oxbow'],
    terrain_affinity: ['gravel_bar', 'oxbow', 'cutbank'],
    time_affinity: 'any',
    gameplay_effect: 'indicates_water',
    description: 'A heron stands at the water\'s edge. The exposed gravel bar near it is worth a slow walk.'
  },
  {
    id: 'coyote',
    icon: '🐺',
    name: 'Coyote',
    behaviors: ['trots across field', 'howls from tree line', 'sniffs at terrace edge'],
    terrain_affinity: ['plowed_field', 'high_terrace', 'cross_timbers'],
    time_affinity: 'dawn_dusk',
    gameplay_effect: 'none',
    description: 'A coyote crosses the field at a trot, pausing to scent the wind. Common in these river bottoms at first light.'
  },
  {
    id: 'rattlesnake',
    icon: '🐍',
    name: 'Prairie Rattlesnake',
    behaviors: ['rattles from rock crevice', 'basks on limestone surface', 'slides into tall grass'],
    terrain_affinity: ['limestone_outcrop', 'high_terrace', 'cross_timbers'],
    time_affinity: 'midday',
    gameplay_effect: 'slows_movement',
    description: 'A rattle — slow down and scan the ground ahead carefully. Limestone outcrops are preferred basking sites.'
  },
  {
    id: 'painted_bunting',
    icon: '🐦',
    name: 'Painted Bunting',
    behaviors: ['flits through scrub edge', 'lands on thistle', 'calls from brush pile'],
    terrain_affinity: ['cross_timbers', 'high_terrace'],
    time_affinity: 'morning',
    gameplay_effect: 'none',
    description: 'A brilliant painted bunting perches at the brush edge. These open-country birds favor the ecotone between scrub and field.'
  }
];

export class WildlifeSystem {
  constructor(seed) {
    this.rng = new SeededRNG(seed + 3333);
    this.encounters = [];
    this.cooldown = 0;
    this.active = null;
    this.activeTimer = 0;
  }

  tick(terrainType, timeOfDay, dt = 1) {
    this.cooldown -= dt;
    if (this.active) {
      this.activeTimer -= dt;
      if (this.activeTimer <= 0) this.active = null;
    }
    if (this.cooldown > 0) return null;

    // Check for encounter
    if (this.rng.bool(0.015)) {
      const candidates = WILDLIFE.filter(w => {
        const terrainMatch = w.terrain_affinity.includes(terrainType);
        const timeMatch = w.time_affinity === 'any'
          || (w.time_affinity === 'dawn_dusk' && (timeOfDay < 9 || timeOfDay > 17))
          || (w.time_affinity === 'morning'   && timeOfDay < 12)
          || (w.time_affinity === 'midday'    && timeOfDay >= 10 && timeOfDay <= 15);
        return terrainMatch && timeMatch;
      });
      if (candidates.length > 0) {
        const enc = this.rng.pick(candidates);
        const behavior = this.rng.pick(enc.behaviors);
        this.active = { ...enc, behavior };
        this.activeTimer = 300; // frames
        this.cooldown = 240 + this.rng.range(0, 360);
        return this.active;
      }
    }
    return null;
  }

  getGameplayModifier(encounter) {
    if (!encounter) return {};
    return {
      moves_to_open:    { visibility_bonus: 0.15, message: 'Deer path leads to open ground' },
      exposes_soil:     { visibility_bonus: 0.25, spawn_boost: 1.3, message: 'Turkey-scratched bare patch — scan carefully' },
      indicates_water:  { draw_to_water: true, message: 'Follow the water — gravel bars ahead' },
      indicates_terrace:{ terrace_hint: true, message: 'Old animal run follows the high terrace' },
      slows_movement:   { movement_penalty: 0.5, message: 'Move slowly — watch where you step' }
    }[encounter.gameplay_effect] || {};
  }
}

// ── ENVIRONMENT SIM ───────────────────────────────────────────────────────────
export class EnvironmentSim {
  constructor(seed) {
    this.rng = new SeededRNG(seed + 42);
    this.time = 7 * 60 + 22; // 7:22 AM
    this.season = this.rng.pick(['spring','summer','fall','winter']);
    this.weather = this._weather();
    this.recentFlood = this.rng.bool(0.25);
    this.recentPlow  = this.rng.bool(0.35);
    this.recentBurn  = this.rng.bool(0.12);
    this._frameCount = 0;
  }

  _weather() {
    const options = [
      { label:'Clear',       icon:'☀',  moisture:'dry_surface',  sky:'#3a5a7a' },
      { label:'After Rain',  icon:'🌧',  moisture:'wet_surface',  sky:'#2a3a4a' },
      { label:'Overcast',    icon:'☁',  moisture:'dry_surface',  sky:'#2e3e4e' },
      { label:'Foggy Morn',  icon:'🌫',  moisture:'wet_surface',  sky:'#4a4a4a' },
    ];
    return this.rng.pick(options);
  }

  tick(dt = 0.5) {
    this.time = (this.time + dt) % (24 * 60);
    this._frameCount++;
  }

  get hour()  { return Math.floor(this.time / 60); }
  get minute(){ return Math.floor(this.time % 60); }
  get timeLabel() {
    const h = this.hour % 12 || 12, m = String(this.minute).padStart(2,'0');
    return `${h}:${m} ${this.hour < 12 ? 'AM' : 'PM'}`;
  }
  get sunAngle() {
    const h = this.hour;
    if (h < 7 || h >= 19) return 'sun_low';
    if (h < 9 || h >= 17) return 'sun_low';
    if (h < 11 || h >= 15) return 'sun_mid';
    return 'sun_high';
  }
  get sunAngleLabel() {
    return { sun_low:'Low Angle Light', sun_mid:'Good Light', sun_high:'Harsh Midday' }[this.sunAngle];
  }
  get lightQuality() {
    return { sun_low:'great', sun_mid:'good', sun_high:'poor' }[this.sunAngle];
  }
  get visibilityConditions() {
    let veg = 'short_grass';
    return { sun: this.sunAngle, moisture: this.weather.moisture, vegetation: veg };
  }
  // Sky color for canvas background blend
  get skyColor() {
    const h = this.hour;
    if (h < 6 || h >= 20)  return '#050810';
    if (h < 7 || h >= 19)  return '#3a1a08';
    if (h < 8 || h >= 18)  return '#7a3a18';
    if (h < 9 || h >= 17)  return '#4a6a8a';
    return '#3a5a7a';
  }
  // Ambient light color (used in terrain tinting)
  get ambientColor() {
    const h = this.hour;
    if (h < 7 || h >= 18)  return { r:180, g:100, b:50, a:0.3 };
    if (h < 9 || h >= 16)  return { r:220, g:160, b:90, a:0.15 };
    return { r:255, g:240, b:200, a:0.05 };
  }
}

// ── CINEMATIC TERRAIN RENDERER ─────────────────────────────────────────────────
export class TerrainRenderer {
  constructor(canvas, ctx) {
    this.canvas = canvas;
    this.ctx = ctx;
    this._textures = {};
    this._buildTextures();
  }

  _buildTextures() {
    // Offscreen texture canvases for each terrain type
    const types = ['gravel_bar','low_terrace','high_terrace','cutbank','plowed_field',
                   'oxbow','cross_timbers','limestone_outcrop'];
    for (const t of types) {
      const tc = document.createElement('canvas');
      tc.width = tc.height = 120;
      const tctx = tc.getContext('2d');
      this._drawTexture(tctx, t, 120, 120);
      this._textures[t] = tc;
    }
  }

  _drawTexture(ctx, type, w, h) {
    const rng = new SeededRNG(type.split('').reduce((a,c)=>a+c.charCodeAt(0),0));

    const configs = {
      gravel_bar:       { base:'#a09070', accent:'#b8a880', marks:'#888060', style:'dots' },
      low_terrace:      { base:'#4a5e34', accent:'#5a6e42', marks:'#3a4e28', style:'organic' },
      high_terrace:     { base:'#3a4e28', accent:'#4a5e34', marks:'#2a3e1c', style:'organic' },
      cutbank:          { base:'#7a5235', accent:'#9a6848', marks:'#5a3a22', style:'strata' },
      plowed_field:     { base:'#4a3020', accent:'#5a3e2a', marks:'#3a2215', style:'furrows' },
      oxbow:            { base:'#1e3a48', accent:'#2e5060', marks:'#3a7888', style:'water' },
      cross_timbers:    { base:'#2a3818', accent:'#384828', marks:'#1c2810', style:'foliage' },
      limestone_outcrop:{ base:'#909080', accent:'#a8a090', marks:'#c0b8a8', style:'rocky' }
    };

    const c = configs[type] || configs.high_terrace;
    ctx.fillStyle = c.base;
    ctx.fillRect(0, 0, w, h);

    switch(c.style) {
      case 'dots':
        for (let i = 0; i < 80; i++) {
          const x = rng.range(0, w), y = rng.range(0, h), r = rng.range(1, 4);
          ctx.fillStyle = rng.bool(0.5) ? c.accent : c.marks;
          ctx.globalAlpha = 0.6 + rng.next() * 0.4;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
        }
        break;
      case 'organic':
        for (let i = 0; i < 20; i++) {
          const x = rng.range(0, w), y = rng.range(0, h);
          const r = rng.range(4, 18);
          ctx.fillStyle = rng.bool(0.4) ? c.accent : c.marks;
          ctx.globalAlpha = 0.15 + rng.next() * 0.2;
          ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
        }
        break;
      case 'furrows':
        for (let y = 0; y < h; y += 8) {
          ctx.strokeStyle = c.marks;
          ctx.globalAlpha = 0.18;
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + rng.range(-2, 2)); ctx.stroke();
        }
        break;
      case 'strata':
        for (let i = 0; i < 6; i++) {
          const y = rng.range(0, h);
          ctx.strokeStyle = i % 2 === 0 ? c.accent : c.marks;
          ctx.globalAlpha = 0.25;
          ctx.lineWidth = rng.range(1, 4);
          ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
        }
        break;
      case 'water':
        for (let i = 0; i < 12; i++) {
          const y = rng.range(0, h);
          ctx.strokeStyle = c.marks;
          ctx.globalAlpha = 0.3;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(0, y);
          for (let x = 0; x < w; x += 8) {
            ctx.lineTo(x, y + Math.sin(x * 0.4 + i) * 2);
          }
          ctx.stroke();
        }
        break;
      case 'foliage':
        for (let i = 0; i < 30; i++) {
          const x = rng.range(0, w), y = rng.range(0, h);
          ctx.fillStyle = rng.bool(0.6) ? c.accent : c.marks;
          ctx.globalAlpha = 0.25;
          ctx.beginPath();
          ctx.ellipse(x, y, rng.range(3,10), rng.range(5,14), rng.range(0, Math.PI), 0, Math.PI*2);
          ctx.fill();
        }
        break;
      case 'rocky':
        for (let i = 0; i < 25; i++) {
          const x = rng.range(0, w), y = rng.range(0, h);
          const sides = rng.int(4, 7), r = rng.range(4, 14);
          ctx.fillStyle = c.marks;
          ctx.globalAlpha = 0.2;
          ctx.beginPath();
          for (let s = 0; s < sides; s++) {
            const a = (s / sides) * Math.PI * 2;
            const pr = r * (0.7 + rng.next() * 0.3);
            s === 0 ? ctx.moveTo(x + Math.cos(a)*pr, y + Math.sin(a)*pr)
                    : ctx.lineTo(x + Math.cos(a)*pr, y + Math.sin(a)*pr);
          }
          ctx.closePath(); ctx.fill();
        }
        break;
    }
    ctx.globalAlpha = 1;
  }

  /**
   * Draw the full terrain grid with cinematic effects.
   */
  drawTerrain(terrain, meander, cellW, cellH, cols, rows, env, surveyed, artifacts, player) {
    const ctx = this.ctx;
    const W = this.canvas.width, H = this.canvas.height;

    // Sky background gradient
    const skyGrad = ctx.createLinearGradient(0, 0, 0, H * 0.3);
    skyGrad.addColorStop(0, env.skyColor);
    skyGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, W, H * 0.3);

    // Draw terrain cells
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        this._drawCell(c, r, terrain[r][c], meander[c], cellW, cellH, env, surveyed, r, cols, rows);
      }
    }

    // River overlay
    this._drawRiver(meander, cellW, cellH, cols, rows, env);

    // Survey overlay
    this._drawSurveyOverlay(surveyed, cellW, cellH);

    // Artifact glints
    this._drawGlints(artifacts, cellW, cellH, env);

    // Player character
    this._drawPlayer(player, cellW, cellH, env);
  }

  _drawCell(c, r, type, riverAt, cw, ch, env, surveyed, row, cols, rows) {
    const ctx = this.ctx;
    const x = c * cw, y = r * ch;
    const isSurveyed = surveyed.has(`${c},${r}`);
    const tex = this._textures[type] || this._textures['high_terrace'];

    // Draw texture tile
    ctx.save();
    ctx.drawImage(tex, x, y, cw, ch);

    // Ambient light tint (time of day)
    const amb = env.ambientColor;
    ctx.fillStyle = `rgba(${amb.r},${amb.g},${amb.b},${amb.a})`;
    ctx.fillRect(x, y, cw, ch);

    // Distance darkening (horizon effect — top of map is farther away visually)
    const depthFade = (r / rows) * 0.0;
    if (depthFade > 0) {
      ctx.fillStyle = `rgba(0,0,0,${depthFade})`;
      ctx.fillRect(x, y, cw, ch);
    }

    // Surveyed cell highlight
    if (isSurveyed) {
      ctx.fillStyle = 'rgba(255,255,240,0.04)';
      ctx.fillRect(x, y, cw, ch);
    }

    // Grid lines (very subtle)
    ctx.strokeStyle = 'rgba(0,0,0,0.18)';
    ctx.lineWidth = 0.5;
    ctx.strokeRect(x + 0.25, y + 0.25, cw - 0.5, ch - 0.5);

    // Surveyed grid highlight
    if (isSurveyed) {
      ctx.strokeStyle = 'rgba(201,160,85,0.2)';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 1, y + 1, cw - 2, ch - 2);
    }

    // Grid cell label (subtle)
    ctx.font = `8px 'DM Mono', monospace`;
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(`${String.fromCharCode(65+c)}${r+1}`, x + 3, y + 3);

    ctx.restore();
  }

  _drawRiver(meander, cw, ch, cols, rows, env) {
    const ctx = this.ctx;
    ctx.save();
    // Draw river as a smooth path
    ctx.beginPath();
    for (let c = 0; c < cols; c++) {
      const x = c * cw + cw / 2;
      const y = meander[c] * ch + ch / 2;
      c === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
    }
    const t = Date.now() / 3000;
    const riverGrad = ctx.createLinearGradient(0, 0, cols * cw, 0);
    riverGrad.addColorStop(0,   `rgba(42,74,90,0.85)`);
    riverGrad.addColorStop(0.5, `rgba(74,122,144,0.9)`);
    riverGrad.addColorStop(1,   `rgba(42,74,90,0.85)`);
    ctx.strokeStyle = riverGrad;
    ctx.lineWidth = cw * 1.6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();

    // Shimmer highlights on river
    ctx.globalAlpha = 0.3 + 0.1 * Math.sin(t);
    ctx.strokeStyle = `rgba(106,154,170,0.5)`;
    ctx.lineWidth = cw * 0.3;
    ctx.stroke();
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  _drawSurveyOverlay(surveyed, cw, ch) {
    // Already handled in _drawCell
  }

  _drawGlints(artifacts, cw, ch, env) {
    const ctx = this.ctx;
    const t = Date.now();
    const sunBonus = env.sunAngle === 'sun_low' ? 1.5 : env.sunAngle === 'sun_mid' ? 1.0 : 0.55;

    for (const [key, arts] of artifacts.entries()) {
      const [col, row] = key.split(',').map(Number);
      for (const art of arts) {
        if (!art.discovered || art.cataloged) continue;
        const x = col * cw + art.xPct * cw;
        const y = row * ch + art.yPct * ch;
        const pulse = 0.5 + 0.5 * Math.sin(t / 700 + art.xPct * 10);

        ctx.save();

        // Outer glow ring
        ctx.globalAlpha = (0.12 + 0.08 * pulse) * sunBonus;
        const grad = ctx.createRadialGradient(x, y, 0, x, y, 18 + pulse * 4);
        grad.addColorStop(0,   'rgba(232,200,120,0.8)');
        grad.addColorStop(0.4, 'rgba(212,168,80,0.3)');
        grad.addColorStop(1,   'rgba(196,140,60,0)');
        ctx.fillStyle = grad;
        ctx.beginPath(); ctx.arc(x, y, 22, 0, Math.PI * 2); ctx.fill();

        // Expanding ring
        ctx.globalAlpha = (1 - pulse) * 0.35 * sunBonus;
        ctx.strokeStyle = 'rgba(232,200,120,0.9)';
        ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, y, 8 + pulse * 14, 0, Math.PI * 2); ctx.stroke();

        // Core glint dot
        ctx.globalAlpha = (0.6 + 0.4 * pulse) * sunBonus;
        ctx.fillStyle = `rgba(240,210,140,${0.8 + 0.2 * pulse})`;
        ctx.shadowColor = 'rgba(220,180,80,0.9)';
        ctx.shadowBlur = 8;
        ctx.beginPath(); ctx.arc(x, y, 2.5 + pulse * 1.5, 0, Math.PI * 2); ctx.fill();

        ctx.restore();
      }
    }
  }

  _drawPlayer(player, cw, ch, env) {
    const ctx = this.ctx;
    const x = player.col * cw + cw / 2;
    const y = player.row * ch + ch / 2;
    const t = Date.now() / 1000;

    ctx.save();

    // Survey radius (dashed circle)
    ctx.globalAlpha = 0.08 + 0.03 * Math.sin(t);
    ctx.strokeStyle = 'rgba(201,160,85,0.8)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.arc(x, y, cw * 1.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    // Ground shadow
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.beginPath();
    ctx.ellipse(x + 2, y + 12, 10, 4, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body glow
    ctx.globalAlpha = 0.15;
    const gGrad = ctx.createRadialGradient(x, y, 0, x, y, 20);
    gGrad.addColorStop(0, 'rgba(232,216,184,0.5)');
    gGrad.addColorStop(1, 'transparent');
    ctx.fillStyle = gGrad;
    ctx.beginPath(); ctx.arc(x, y, 20, 0, Math.PI * 2); ctx.fill();

    // Character — field surveyor silhouette
    ctx.globalAlpha = 1;

    // Hat (wide brim)
    ctx.fillStyle = '#5c3e26';
    ctx.beginPath();
    ctx.ellipse(x, y - 16, 11, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - 7, y - 22, 14, 8);
    ctx.beginPath();
    ctx.ellipse(x, y - 22, 6, 3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Body
    ctx.fillStyle = '#d8c0a0';
    ctx.fillRect(x - 5, y - 13, 10, 14);

    // Pack / vest detail
    ctx.fillStyle = '#8a6040';
    ctx.fillRect(x - 4, y - 12, 8, 6);

    // Legs
    ctx.fillStyle = '#6a8060';
    ctx.fillRect(x - 5, y + 1, 4, 10);
    ctx.fillRect(x + 1, y + 1, 4, 10);

    // Boots
    ctx.fillStyle = '#3a2810';
    ctx.fillRect(x - 6, y + 9, 5, 4);
    ctx.fillRect(x + 1, y + 9, 5, 4);

    // Hand lens animation
    const lensX = x + 8 + Math.sin(t * 0.8) * 2;
    const lensY = y - 4 + Math.cos(t * 0.8) * 1;
    ctx.strokeStyle = '#c09060';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(lensX, lensY, 5, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = '#a07848';
    ctx.beginPath();
    ctx.moveTo(x + 4, y - 2);
    ctx.lineTo(lensX - 3, lensY + 3);
    ctx.stroke();

    ctx.restore();
  }
}

// ── ID ASSISTANT ──────────────────────────────────────────────────────────────
export class IDAssistant {
  constructor(skillLevel = 0) { this.skillLevel = skillLevel; }

  suggest(artifact) {
    const def = ARTIFACT_TYPES.find(t => t.id === artifact.type);
    if (!def) return [];
    const results = [];

    // Primary (correct) suggestion
    const baseConf = def.confidence_base * (0.55 + this.skillLevel * 0.45);
    results.push({
      type: def.label,
      confidence: Math.min(0.96, baseConf),
      reasoning: this._reason(def, artifact, true),
      correct: true
    });

    // Alternatives
    const alts = ARTIFACT_TYPES
      .filter(t => t.id !== artifact.type && t.category === def.category && t.rarity > 0.04)
      .slice(0, 2);
    for (const alt of alts) {
      const altConf = (1 - baseConf) * (alt.rarity / 0.3) * (0.3 + Math.random() * 0.4);
      if (altConf > 0.04) {
        results.push({
          type: alt.label,
          confidence: Math.min(0.48, altConf),
          reasoning: this._reason(alt, artifact, false),
          correct: false
        });
      }
    }

    return results.sort((a, b) => b.confidence - a.confidence).slice(0, 3);
  }

  _reason(def, art, correct) {
    if (!correct) return 'Size and material consistent. Examine closely.';
    const r = [];
    if (def.diagnostics?.length) r.push(def.diagnostics[0]);
    if (art.length >= def.size_range.length[0] && art.length <= def.size_range.length[1]) {
      r.push(`Length ~${Math.round(art.length)}mm in expected range`);
    }
    if (art.patina === 'River polish') r.push('River polish consistent with fluvial transport');
    if (art.patina === 'Heavy chalky white') r.push('Heavy patina suggests significant age');
    return r.slice(0, 2).join('. ') + (r.length ? '.' : '');
  }
}
