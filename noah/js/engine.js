/**
 * NOAH — Terrain & Artifact Generation Engine
 * Procedural generation informed by real Arkansas River geomorphology
 * and northern Oklahoma lithic source distributions.
 */

import { ARTIFACT_TYPES, TERRAIN_TYPES, CULTURAL_PERIODS, VISIBILITY_FACTORS } from './data.js';

// ── PRNG (seeded for reproducible surveys) ─────────────────────────────────────
export class SeededRNG {
  constructor(seed) {
    this.seed = seed;
  }
  next() {
    this.seed = (this.seed * 1664525 + 1013904223) & 0xFFFFFFFF;
    return (this.seed >>> 0) / 0xFFFFFFFF;
  }
  range(min, max) { return min + this.next() * (max - min); }
  pick(arr) { return arr[Math.floor(this.next() * arr.length)]; }
  bool(probability) { return this.next() < probability; }
}

// ── SURVEY GRID ───────────────────────────────────────────────────────────────
export class SurveyGrid {
  constructor(cols = 26, rows = 20) {
    this.cols = cols;
    this.rows = rows;
    this.cells = new Map();
  }

  cellId(col, row) {
    return `${String.fromCharCode(65 + col)}-${String(row + 1).padStart(2, '0')}`;
  }

  initCell(col, row) {
    const id = this.cellId(col, row);
    if (!this.cells.has(id)) {
      this.cells.set(id, {
        id,
        col, row,
        surveyed: false,
        surveyPercent: 0,
        terrain: null,
        artifacts: [],
        discovered: []
      });
    }
    return this.cells.get(id);
  }

  getCell(col, row) {
    return this.cells.get(this.cellId(col, row));
  }

  markSurveyed(col, row, pct = 1) {
    const cell = this.initCell(col, row);
    cell.surveyPercent = Math.min(1, cell.surveyPercent + pct);
    if (cell.surveyPercent >= 1) cell.surveyed = true;
    return cell;
  }
}

// ── TERRAIN GENERATOR ─────────────────────────────────────────────────────────
export class TerrainGenerator {
  constructor(seed) {
    this.rng = new SeededRNG(seed);
  }

  /**
   * Generate a terrain map for a survey area.
   * @param {number} cols - Grid columns
   * @param {number} rows - Grid rows
   * @returns {Array} 2D terrain array
   */
  generate(cols, rows) {
    const terrain = [];

    // River runs roughly west–east through middle third of map
    const riverY = Math.floor(rows * 0.55);
    const riverMeander = Array.from({ length: cols }, (_, i) =>
      riverY + Math.round(Math.sin(i * 0.4) * 2 + this.rng.range(-1, 1))
    );

    for (let row = 0; row < rows; row++) {
      terrain[row] = [];
      for (let col = 0; col < cols; col++) {
        const riverAt = riverMeander[col];
        const distFromRiver = Math.abs(row - riverAt);
        terrain[row][col] = this._classifyCell(row, riverAt, distFromRiver, cols, cols * 0.15);
      }
    }

    // Punch in a cutbank on the outside of a meander bend
    const bendCol = Math.floor(cols * 0.35);
    const bendRow = riverMeander[bendCol] - 1;
    if (bendRow >= 0) {
      terrain[bendRow][bendCol] = 'cutbank';
      terrain[bendRow][bendCol + 1] = 'cutbank';
    }

    // Agricultural field in upper area
    for (let col = Math.floor(cols * 0.6); col < cols - 2; col++) {
      for (let row = 0; row < Math.floor(rows * 0.3); row++) {
        terrain[row][col] = 'plowed_field';
      }
    }

    // Oxbow lake in lower-left
    const oxCol = Math.floor(cols * 0.1);
    const oxRow = Math.floor(rows * 0.75);
    for (let c = oxCol; c < oxCol + 4; c++) {
      for (let r = oxRow; r < oxRow + 3; r++) {
        if (r < rows && c < cols) terrain[r][c] = 'oxbow';
      }
    }

    return { terrain, riverMeander, riverY };
  }

  _classifyCell(row, riverAt, distFromRiver, cols, fieldStart) {
    if (distFromRiver === 0) return 'gravel_bar';
    if (distFromRiver === 1) return 'gravel_bar';
    if (distFromRiver <= 3) return 'low_terrace';
    if (distFromRiver <= 7) return 'high_terrace';
    return 'high_terrace';
  }
}

// ── ARTIFACT SPAWN ENGINE ──────────────────────────────────────────────────────
export class ArtifactSpawner {
  constructor(seed) {
    this.rng = new SeededRNG(seed + 9999);
  }

  /**
   * Generate artifacts for a grid cell based on terrain and environmental factors.
   * Returns an array of artifact objects — some visible, most hidden until conditions improve.
   */
  spawnForCell(terrainType, conditions = {}) {
    const terrainDef = TERRAIN_TYPES[terrainType];
    if (!terrainDef) return [];

    const artifacts = [];
    const baseCount = Math.floor(
      this.rng.range(0, 6) * terrainDef.artifact_density
    );

    // Determine favored periods for this terrain
    const favoredPeriods = terrainDef.periods_favored.includes('mixed')
      ? CULTURAL_PERIODS.map(p => p.id)
      : terrainDef.periods_favored;

    for (let i = 0; i < baseCount; i++) {
      const artifact = this._generateArtifact(favoredPeriods, terrainType);
      if (artifact) {
        artifact.visibility = this._calculateVisibility(artifact, terrainType, conditions);
        artifacts.push(artifact);
      }
    }

    return artifacts;
  }

  _generateArtifact(favoredPeriods, terrainType) {
    // Weight artifact type selection by period and rarity
    const candidates = ARTIFACT_TYPES.filter(type => {
      if (!type.period) return true; // Non-diagnostic lithics always possible
      return favoredPeriods.includes(type.period);
    });

    // Weighted random selection (rarity = probability of appearing)
    const totalWeight = candidates.reduce((sum, t) => sum + t.rarity, 0);
    let rand = this.rng.next() * totalWeight;
    let selected = candidates[candidates.length - 1];
    for (const candidate of candidates) {
      rand -= candidate.rarity;
      if (rand <= 0) { selected = candidate; break; }
    }

    // Generate realistic measurements within type range
    const { size_range } = selected;
    const length = this.rng.range(size_range.length[0], size_range.length[1]);
    const width = this.rng.range(size_range.width[0], size_range.width[1]);
    const thickness = this.rng.range(size_range.thickness[0], size_range.thickness[1]);

    // Material selection
    const material = this.rng.pick(selected.materials);

    // Patina based on terrain (river vs upland)
    const patina = this._generatePatina(terrainType, this.rng);

    // Cortex percentage
    const cortex = selected.category === 'debitage'
      ? (selected.id === 'debitage_primary' ? this.rng.range(50, 100)
        : selected.id === 'debitage_secondary' ? this.rng.range(10, 50)
        : this.rng.range(0, 10))
      : this.rng.range(0, 30);

    // Grid position (percentage across cell)
    const xPct = this.rng.range(0.05, 0.95);
    const yPct = this.rng.range(0.05, 0.95);

    return {
      id: `artifact_${Date.now()}_${Math.floor(this.rng.next() * 10000)}`,
      type: selected.id,
      label: selected.label,
      category: selected.category,
      period: selected.period,
      material,
      length: Math.round(length * 10) / 10,
      width: Math.round(width * 10) / 10,
      thickness: Math.round(thickness * 10) / 10,
      cortex: Math.round(cortex),
      patina,
      condition: this._generateCondition(selected.category, this.rng),
      xPct, yPct,
      discovered: false,
      photographed: false,
      cataloged: false,
      confidence_base: selected.confidence_base
    };
  }

  _generatePatina(terrainType, rng) {
    if (terrainType === 'gravel_bar') {
      return rng.pick(['River polish', 'None', 'Light chalky']);
    }
    if (terrainType === 'high_terrace') {
      return rng.pick(['Heavy chalky white', 'Light chalky', 'Differential (one face)']);
    }
    if (terrainType === 'plowed_field') {
      return rng.pick(['Light chalky', 'None', 'Heat-altered (reddish)']);
    }
    return rng.pick(['None', 'Light chalky', 'River polish', 'Heavy chalky white']);
  }

  _generateCondition(category, rng) {
    if (category === 'debitage') {
      return rng.pick([
        'Debitage — primary flake',
        'Debitage — secondary flake',
        'Debitage — tertiary flake'
      ]);
    }
    if (category === 'core') return 'Core';
    if (category === 'preform') return 'Preform';
    // Projectile points — chance of being broken
    const r = rng.next();
    if (r < 0.25) return 'Complete';
    if (r < 0.50) return 'Proximal fragment';
    if (r < 0.65) return 'Distal fragment';
    if (r < 0.80) return 'Medial fragment';
    return 'Broken base';
  }

  /**
   * Calculate how visible an artifact is given current environmental conditions.
   * Returns a 0–1 value. Below 0.3 = not detectable. Above 0.7 = clearly visible.
   */
  _calculateVisibility(artifact, terrainType, conditions) {
    let vis = 0.1 + this.rng.range(0, 0.3); // Base noise

    // Size factor — larger is more visible
    const sizeFactor = Math.min(1, (artifact.length / 60));
    vis += sizeFactor * 0.25;

    // Patina contrast factor
    if (artifact.patina === 'River polish') vis += 0.15;
    if (artifact.patina === 'Heavy chalky white') vis += 0.20;
    if (artifact.patina === 'Heat-altered (reddish)') vis += 0.12;

    // Terrain base visibility
    const terrainDef = TERRAIN_TYPES[terrainType];
    if (terrainDef) {
      if (terrainDef.visibility === 'high') vis += 0.2;
      if (terrainDef.visibility === 'medium') vis += 0.1;
    }

    // Environmental condition modifiers
    const sunFactor = VISIBILITY_FACTORS[conditions.sun || 'sun_mid']?.modifier || 1.0;
    const moistFactor = VISIBILITY_FACTORS[conditions.moisture || 'dry_surface']?.modifier || 1.0;
    const vegFactor = VISIBILITY_FACTORS[conditions.vegetation || terrainType === 'plowed_field' ? 'bare_soil' : 'short_grass']?.modifier || 1.0;

    vis = vis * ((sunFactor + moistFactor + vegFactor) / 3);

    return Math.max(0, Math.min(1, vis));
  }
}

// ── ENVIRONMENT SIMULATION ────────────────────────────────────────────────────
export class EnvironmentSim {
  constructor(seed) {
    this.rng = new SeededRNG(seed + 42);
    this.time = 7 * 60; // 7:00 AM in minutes
    this.season = 'spring';
    this.recentFlood = this.rng.bool(0.3);
    this.weather = this._generateWeather();
  }

  _generateWeather() {
    const weathers = [
      { label: 'Clear', moisture_mod: 1.0, sun_quality: 'sun_mid' },
      { label: 'Overcast', moisture_mod: 0.9, sun_quality: 'sun_high' },
      { label: 'After Rain', moisture_mod: 1.4, sun_quality: 'sun_mid' },
      { label: 'Foggy Morning', moisture_mod: 1.2, sun_quality: 'sun_low' }
    ];
    return this.rng.pick(weathers);
  }

  advanceTime(minutes) {
    this.time = (this.time + minutes) % (24 * 60);
  }

  get hour() { return Math.floor(this.time / 60); }
  get minute() { return this.time % 60; }

  get timeLabel() {
    const h = this.hour % 12 || 12;
    const m = String(this.minute).padStart(2, '0');
    const ampm = this.hour < 12 ? 'AM' : 'PM';
    return `${h}:${m} ${ampm}`;
  }

  get sunAngle() {
    const h = this.hour;
    if (h < 7 || h >= 19) return 'sun_low'; // Dawn/dusk
    if (h < 9 || h >= 17) return 'sun_low'; // Golden hour
    if (h < 11 || h >= 15) return 'sun_mid';
    return 'sun_high'; // Midday
  }

  get conditionsLabel() {
    const sun = {
      sun_low: 'Low Angle Light',
      sun_mid: 'Good Light',
      sun_high: 'Harsh Midday'
    }[this.sunAngle];
    return `${this.weather.label} · ${sun}`;
  }

  get visibilityConditions() {
    return {
      sun: this.sunAngle,
      moisture: this.weather.moisture_mod > 1.1 ? 'wet_surface' : 'dry_surface',
      vegetation: 'short_grass'
    };
  }
}

// ── IDENTIFICATION ASSISTANT ──────────────────────────────────────────────────
export class IDAssistant {
  constructor(playerSkillLevel = 0) {
    this.skillLevel = playerSkillLevel; // 0–1
  }

  /**
   * Generate identification suggestions for a found artifact.
   * Returns top 3 candidates with confidence scores and reasoning.
   * Skill level affects accuracy — low skill = lower confidence, more alternatives.
   */
  suggest(artifact) {
    const typeDef = ARTIFACT_TYPES.find(t => t.id === artifact.type);
    if (!typeDef) return [];

    const suggestions = [];

    // Correct identification (primary)
    const correctConf = typeDef.confidence_base * (0.5 + this.skillLevel * 0.5);
    suggestions.push({
      type: typeDef.label,
      confidence: Math.min(0.95, correctConf),
      reasoning: this._generateReasoning(typeDef, artifact, true),
      correct: true
    });

    // Add plausible alternatives based on category and period
    const alternatives = ARTIFACT_TYPES.filter(t =>
      t.id !== artifact.type &&
      t.category === typeDef.category &&
      t.rarity > 0.05
    ).slice(0, 2);

    for (const alt of alternatives) {
      const altConf = (1 - correctConf) * this.rng_spread(alt.rarity);
      if (altConf > 0.05) {
        suggestions.push({
          type: alt.label,
          confidence: Math.min(0.5, altConf),
          reasoning: this._generateReasoning(alt, artifact, false),
          correct: false
        });
      }
    }

    // Sort by confidence
    suggestions.sort((a, b) => b.confidence - a.confidence);
    return suggestions.slice(0, 3);
  }

  rng_spread(base) {
    return base * (0.5 + Math.random() * 0.5);
  }

  _generateReasoning(typeDef, artifact, correct) {
    if (!correct) {
      return `Size and material consistent. Typology uncertain without closer examination.`;
    }
    const reasons = [];
    if (artifact.length >= typeDef.size_range.length[0] && artifact.length <= typeDef.size_range.length[1]) {
      reasons.push(`Length (~${Math.round(artifact.length)}mm) in expected range`);
    }
    if (typeDef.diagnostics.length > 0) {
      reasons.push(typeDef.diagnostics[0]);
    }
    if (artifact.patina === 'River polish' && typeDef.period === 'paleoindian') {
      reasons.push('River transport consistent with terrace-derived Paleoindian material');
    }
    return reasons.slice(0, 2).join('. ') + '.';
  }
}
