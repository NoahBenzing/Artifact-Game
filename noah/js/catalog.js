/**
 * NOAH — Field Catalog System
 * Manages artifact records, catalog entries, and export.
 * Modeled after real archaeological catalog forms.
 */

// ── CATALOG STORE ─────────────────────────────────────────────────────────────
export class CatalogStore {
  constructor() {
    this.entries = [];
    this.nextId = 1;
    this.sessionStart = new Date();
  }

  /**
   * Generate a formatted find ID.
   * Format: NOAH-YYYYMMDD-NNNN
   */
  _generateId() {
    const date = new Date();
    const ymd = date.toISOString().slice(0, 10).replace(/-/g, '');
    const seq = String(this.nextId++).padStart(4, '0');
    return `NOAH-${ymd}-${seq}`;
  }

  /**
   * Create a new catalog entry from form data + artifact context.
   */
  addEntry(formData, artifactContext = {}) {
    const entry = {
      find_id: this._generateId(),
      timestamp: new Date().toISOString(),
      // Provenience
      gps_lat: formData.lat,
      gps_lon: formData.lon,
      grid_cell: formData.grid,
      site_description: formData.site,
      // Typology
      typology: formData.typology,
      cultural_attribution: formData.culture,
      // Material description
      material: formData.material,
      condition: formData.condition,
      patina: formData.patina,
      cortex_pct: formData.cortex,
      // Measurements (mm)
      length_mm: formData.length,
      width_mm: formData.width,
      thickness_mm: formData.thickness,
      // Documentation
      photographed: formData.photo,
      field_notes: formData.notes,
      // Curator feedback (populated after review)
      curator_review: null,
      // Raw artifact data (for simulation)
      _artifact: artifactContext
    };

    this.entries.push(entry);
    this._persist();
    return entry;
  }

  /**
   * Simulate curator review — provides feedback and corrections.
   * In a real implementation, this could be an LLM call.
   */
  generateCuratorFeedback(entry) {
    const feedback = [];
    const corrections = [];

    // Check measurements are present
    if (!entry.length_mm || !entry.width_mm || !entry.thickness_mm) {
      feedback.push('⚠ Complete metric measurements (L × W × T) are essential for comparative analysis. Please remeasure if possible.');
    } else {
      feedback.push('✓ Metric measurements recorded.');
    }

    // Check photography
    if (entry.photographed === 'No') {
      feedback.push('⚠ No photograph recorded. Photography with scale is strongly recommended for all diagnostic artifacts.');
    } else if (entry.photographed === 'Yes — without scale') {
      feedback.push('⚠ Photograph recorded without scale. For typological analysis, always include a metric scale bar in frame.');
    } else {
      feedback.push('✓ Photograph with scale recorded.');
    }

    // Check GPS
    if (!entry.gps_lat || !entry.gps_lon) {
      feedback.push('⚠ GPS coordinates incomplete. Provenience data is critical — without location, much interpretive value is lost.');
      corrections.push('Record GPS coordinates for every find.');
    } else {
      feedback.push('✓ GPS coordinates recorded.');
    }

    // Typology check (simple heuristics)
    if (entry.typology && entry._artifact) {
      const correctLabel = entry._artifact.label;
      if (entry.typology.toLowerCase().includes(correctLabel.toLowerCase().split(' ')[0].toLowerCase())) {
        feedback.push(`✓ Typological identification "${entry.typology}" is consistent with specimen characteristics.`);
      } else {
        feedback.push(`◌ Typological identification "${entry.typology}" — consider also comparing with ${correctLabel}. Verification against the regional typology guide is recommended.`);
      }
    }

    // Check field notes quality
    if (!entry.field_notes || entry.field_notes.length < 20) {
      feedback.push('⚠ Field notes are sparse. Good notes include: matrix description, associated materials, orientation of find, any clustering observations.');
      corrections.push('Expand field notes with context observations.');
    } else {
      feedback.push('✓ Field notes recorded.');
    }

    // Cultural attribution check
    if (entry.cultural_attribution === 'Unknown') {
      feedback.push('◌ Cultural attribution listed as Unknown — this is acceptable for non-diagnostic lithics. For diagnostic point types, consult the regional typology guide.');
    }

    // Ethical note
    feedback.push('✓ Surface documentation only — artifact left in place. Ethical survey protocol maintained.');

    return {
      date: new Date().toISOString(),
      reviewer: 'NOAH Catalog Review System',
      score: this._calculateScore(entry),
      feedback,
      corrections
    };
  }

  _calculateScore(entry) {
    let score = 0;
    if (entry.gps_lat && entry.gps_lon) score += 25;
    if (entry.length_mm && entry.width_mm && entry.thickness_mm) score += 20;
    if (entry.photographed === 'Yes — with scale') score += 20;
    if (entry.field_notes && entry.field_notes.length > 30) score += 15;
    if (entry.typology) score += 10;
    if (entry.material !== 'Unknown chert') score += 5;
    if (entry.patina) score += 5;
    return score;
  }

  /**
   * Export full catalog as formatted JSON.
   */
  exportJSON() {
    const output = {
      catalog: 'NOAH Field Survey Catalog',
      session_start: this.sessionStart.toISOString(),
      export_date: new Date().toISOString(),
      total_entries: this.entries.length,
      entries: this.entries.map(e => ({
        find_id: e.find_id,
        timestamp: e.timestamp,
        provenience: {
          gps_lat: e.gps_lat,
          gps_lon: e.gps_lon,
          grid_cell: e.grid_cell,
          site_description: e.site_description
        },
        typology: e.typology,
        cultural_attribution: e.cultural_attribution,
        material: {
          type: e.material,
          condition: e.condition,
          patina: e.patina,
          cortex_pct: e.cortex_pct
        },
        measurements_mm: {
          length: e.length_mm,
          width: e.width_mm,
          thickness: e.thickness_mm
        },
        documentation: {
          photographed: e.photographed,
          field_notes: e.field_notes
        },
        curator_review: e.curator_review
      }))
    };
    return JSON.stringify(output, null, 2);
  }

  _persist() {
    try {
      // Store in-memory only (no localStorage in this environment)
      // In production: localStorage.setItem('noah_catalog', this.exportJSON());
    } catch(e) { /* silent */ }
  }
}

// ── SAMPLE CATALOG ENTRIES (pre-populated for reference/tutorial) ─────────────
export const SAMPLE_ENTRIES = [
  {
    find_id: 'NOAH-SAMPLE-0001',
    timestamp: '2026-03-15T07:42:18Z',
    provenience: {
      gps_lat: 36.7231,
      gps_lon: -97.0842,
      grid_cell: 'C-07',
      site_description: 'Low river terrace, approximately 4m above active Arkansas River channel. Recent flood exposure visible. Fine silt matrix over gravel C-horizon.'
    },
    typology: 'Dalton Point (heavily resharpened)',
    cultural_attribution: 'Early Archaic (8,000–5,000 BP)',
    material: {
      type: 'Kay County chert',
      condition: 'Proximal fragment',
      patina: 'Heavy chalky white',
      cortex_pct: 5
    },
    measurements_mm: {
      length: 52.3,
      width: 24.1,
      thickness: 7.8
    },
    documentation: {
      photographed: 'Yes — with scale',
      field_notes: 'Found in eroding terrace face exposure. Heavy white patina on both faces suggests significant age. Extensive resharpening evident — beveled left margin. Basal concavity and basal grinding confirm Dalton attribution. Base slightly auriculate. Associated secondary flakes (same material) within 50cm suggest possible activity area. Left in place. GPS marked.'
    },
    curator_review: {
      score: 95,
      reviewer: 'NOAH Catalog Review System',
      feedback: [
        '✓ GPS coordinates recorded.',
        '✓ Metric measurements recorded.',
        '✓ Photograph with scale recorded.',
        '✓ Typological identification "Dalton Point" is consistent with specimen characteristics.',
        '✓ Excellent field notes — matrix description, associated materials, and morphological observations all present.',
        '✓ Surface documentation only — artifact left in place. Ethical survey protocol maintained.'
      ],
      corrections: []
    }
  },
  {
    find_id: 'NOAH-SAMPLE-0002',
    timestamp: '2026-03-15T09:15:44Z',
    provenience: {
      gps_lat: 36.7198,
      gps_lon: -97.0791,
      grid_cell: 'E-09',
      site_description: 'Active gravel bar, inside bend of Arkansas River. Mixed cobble/gravel matrix. Post-flood exposure. Moderate vegetation on margins.'
    },
    typology: 'Kay Blade fragment — medial section',
    cultural_attribution: 'Late Archaic (3,000–2,000 BP)',
    material: {
      type: 'Kay County chert',
      condition: 'Medial fragment',
      patina: 'River polish',
      cortex_pct: 0
    },
    measurements_mm: {
      length: 38.7,
      width: 18.2,
      thickness: 4.1
    },
    documentation: {
      photographed: 'Yes — with scale',
      field_notes: 'Thin biface fragment, both faces fully worked. River polish on all surfaces consistent with water transport. Very thin cross-section (4.1mm) and parallel flaking suggest formal biface — possibly knife fragment. No cortex. Material is high-quality Kay County chert, fine-grained. Found face-down, partial edge shine visible from approximately 3m at low morning light. Orientation photographed before disturbance. Left in place.'
    },
    curator_review: {
      score: 98,
      reviewer: 'NOAH Catalog Review System',
      feedback: [
        '✓ GPS coordinates recorded.',
        '✓ Metric measurements recorded.',
        '✓ Photograph with scale recorded.',
        '✓ Excellent documentation of detection cue (edge shine at low light from 3m) — valuable for training data.',
        '✓ Orientation noted before disturbance — best practice.',
        '✓ Surface documentation only — artifact left in place. Ethical survey protocol maintained.'
      ],
      corrections: []
    }
  },
  {
    find_id: 'NOAH-SAMPLE-0003',
    timestamp: '2026-03-15T11:03:22Z',
    provenience: {
      gps_lat: 36.7315,
      gps_lon: -97.0934,
      grid_cell: 'B-04',
      site_description: 'Post-plow agricultural field, upper terrace. Dark loam A-horizon, approximately 25cm plow zone. Adjacent to historic farmstead.'
    },
    typology: 'Tertiary debitage flake — pressure reduction',
    cultural_attribution: 'Unknown',
    material: {
      type: 'Ogallala chert',
      condition: 'Debitage — tertiary flake',
      patina: 'Light chalky',
      cortex_pct: 0
    },
    measurements_mm: {
      length: 22.4,
      width: 18.9,
      thickness: 3.2
    },
    documentation: {
      photographed: 'Yes — with scale',
      field_notes: 'Small tertiary flake, no cortex, light patina. Parallel-oblique dorsal flake scars suggest late-stage biface reduction or point finishing. Possible pressure flake based on small platform and lip. Ogallala chert — tan-grey, slightly waxy. Part of loose scatter — 3 additional flakes same material within 4m radius (not cataloged individually). No diagnostic artifacts observed in scatter. Midday survey conditions — glare limiting visibility on damp soil.'
    },
    curator_review: {
      score: 85,
      reviewer: 'NOAH Catalog Review System',
      feedback: [
        '✓ GPS coordinates recorded.',
        '✓ Metric measurements recorded.',
        '✓ Photograph with scale recorded.',
        '◌ Cultural attribution listed as Unknown — this is acceptable for non-diagnostic lithics. For diagnostic point types, consult the regional typology guide.',
        '✓ Good observation of associated scatter — noting cluster without cataloging all pieces is appropriate for non-diagnostic debitage.',
        '⚠ Note on survey conditions (midday glare) is valuable — timing surveys for low-angle light improves detection rates significantly.',
        '✓ Surface documentation only — artifact left in place. Ethical survey protocol maintained.'
      ],
      corrections: []
    }
  }
];
