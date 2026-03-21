/**
 * NOAH — Artifact Typology & Data Definitions
 * Based on northern Oklahoma / Arkansas River system archaeology.
 * Sources: Oklahoma Archaeological Survey, regional lithic typology guides.
 */

// ── CULTURAL PERIODS ──────────────────────────────────────────────────────────
export const CULTURAL_PERIODS = [
  {
    id: 'paleoindian',
    label: 'Paleoindian',
    range: '13,000–8,000 BP',
    description: 'First peoples of the region. Associated with megafaunal hunting, camp sites on high terraces, and distinctive fluted projectile points.',
    terrace_affinity: 'high', // Older, higher terraces
    probability_weight: 0.05  // Rare
  },
  {
    id: 'early_archaic',
    label: 'Early Archaic',
    range: '8,000–5,000 BP',
    description: 'Shift toward diversified foraging. Kirk Corner-Notched and Dalton points are diagnostic. Sites often on second terraces near water sources.',
    terrace_affinity: 'high',
    probability_weight: 0.12
  },
  {
    id: 'middle_archaic',
    label: 'Middle Archaic',
    range: '5,000–3,000 BP',
    description: 'Warm, dry climatic episode. Reduced site density. Stemmed points common.',
    terrace_affinity: 'mid',
    probability_weight: 0.15
  },
  {
    id: 'late_archaic',
    label: 'Late Archaic',
    range: '3,000–2,000 BP',
    description: 'Increased site frequency. Diverse notched and stemmed points. Evidence of increased territoriality.',
    terrace_affinity: 'mid',
    probability_weight: 0.20
  },
  {
    id: 'woodland',
    label: 'Woodland',
    range: '2,000–1,000 BP',
    description: 'Introduction of ceramics, mound building. Harahey knives and corner-notched points. Sites near river confluences.',
    terrace_affinity: 'low',
    probability_weight: 0.25
  },
  {
    id: 'late_prehistoric',
    label: 'Plains Village / Late Prehistoric',
    range: '1,000–500 BP',
    description: 'Sedentary villages, bison hunting, trade networks. Small triangular points (Scallorn, Perdiz). High site density in river valleys.',
    terrace_affinity: 'low',
    probability_weight: 0.23
  }
];

// ── ARTIFACT TYPES ─────────────────────────────────────────────────────────────
export const ARTIFACT_TYPES = [
  // ── PALEOINDIAN ──
  {
    id: 'clovis',
    label: 'Clovis Point',
    category: 'projectile_point',
    period: 'paleoindian',
    description: 'Large, lanceolate fluted point. The flute channel extends more than half the length of the base. One of the earliest well-documented point types in North America.',
    diagnostics: [
      'Distinctive flute channel on one or both faces',
      'Concave base with basal grinding',
      'Large (typically 60–130 mm length)',
      'Parallel to sub-parallel flaking'
    ],
    identification_tips: 'Look for the flute — a long thinning flake scar running from the base up the face. Base will feel smooth from grinding.',
    size_range: { length: [60, 130], width: [25, 45], thickness: [6, 12] },
    materials: ['Florence A chert', 'Kay County chert', 'Ogallala chert'],
    rarity: 0.02,
    confidence_base: 0.55 // Hard to ID confidently without training
  },
  {
    id: 'folsom',
    label: 'Folsom Point',
    category: 'projectile_point',
    period: 'paleoindian',
    description: 'Extremely thin, deeply fluted point. The flute extends nearly the full length. Associated with extinct Bison antiquus hunting on the southern plains.',
    diagnostics: [
      'Deep fluting on both faces — flute nearly full length',
      'Very thin relative to size (often < 5mm)',
      'Concave base with ears',
      'Highly refined pressure flaking'
    ],
    identification_tips: 'Folsom is impossibly thin for its size. If you can flex it without breaking, it is not Folsom. Ears (small projections on base corners) are diagnostic.',
    size_range: { length: [25, 55], width: [15, 28], thickness: [3, 5] },
    materials: ['Alibates flint', 'Florence A chert', 'Kay County chert'],
    rarity: 0.01,
    confidence_base: 0.45
  },
  // ── ARCHAIC ──
  {
    id: 'dalton',
    label: 'Dalton Point',
    category: 'projectile_point',
    period: 'early_archaic',
    description: 'Transitional Paleoindian–Archaic point. Often extensively resharpened, producing a serrated, beveled appearance. Common in Ozark border and Arkansas River drainages.',
    diagnostics: [
      'Concave base (auriculate when fresh)',
      'Often heavily resharpened — serrated, beveled edges',
      'Basal grinding present',
      'Lanceolate to slightly waisted outline'
    ],
    identification_tips: 'Daltons are often found as heavily worn tools, not just points. A resharpened Dalton may look like a knife or scraper — check the base for the original concavity and grinding.',
    size_range: { length: [35, 85], width: [18, 35], thickness: [5, 10] },
    materials: ['Kay County chert', 'Florence A chert', 'Novaculite'],
    rarity: 0.08,
    confidence_base: 0.70
  },
  {
    id: 'kirk_corner_notched',
    label: 'Kirk Corner-Notched',
    category: 'projectile_point',
    period: 'early_archaic',
    description: 'Early Archaic corner-notched point with serrated edges. Found widely in eastern Oklahoma and Arkansas River valley systems.',
    diagnostics: [
      'Deep corner notches forming a distinct stem',
      'Serrated blade edges',
      'Expanded blade relative to stem',
      'Base is typically straight to slightly convex'
    ],
    identification_tips: 'The corner notching should be deep and clean — not shallow side notches. Serrations are a key feature, though worn specimens lose them first.',
    size_range: { length: [30, 65], width: [18, 35], thickness: [5, 9] },
    materials: ['Kay County chert', 'Ogallala chert', 'Unknown chert'],
    rarity: 0.10,
    confidence_base: 0.65
  },
  {
    id: 'harahey',
    label: 'Harahey Knife',
    category: 'knife',
    period: 'late_archaic',
    description: 'Large, leaf-shaped biface used as a knife or multitool. Found in Woodland and Archaic contexts across the central plains.',
    diagnostics: [
      'Long, leaf-shaped outline',
      'Bifacially worked, often with invasive flaking',
      'No notching or stem',
      'Length typically 80–150mm'
    ],
    identification_tips: 'Harahey knives can be confused with large biface preforms. Look for a finished, symmetrical edge and thin cross-section — preforms are thicker and less refined.',
    size_range: { length: [80, 160], width: [35, 60], thickness: [7, 14] },
    materials: ['Ogallala chert', 'Kay County chert', 'Quartzite'],
    rarity: 0.06,
    confidence_base: 0.60
  },
  // ── WOODLAND ──
  {
    id: 'scottsbluff',
    label: 'Scottsbluff Point',
    category: 'projectile_point',
    period: 'woodland',
    description: 'Stemmed point with parallel-oblique flaking. Often found in river gravel contexts in northern Oklahoma.',
    diagnostics: [
      'Broad, parallel-sided stem',
      'Shoulder angles typically 45–90 degrees',
      'Parallel-oblique to sub-parallel flaking pattern',
      'Blade slightly expanding from shoulder'
    ],
    identification_tips: 'The parallel-oblique flaking is distinctive — look for diagonal flake scars that run consistently in one direction across the face.',
    size_range: { length: [45, 90], width: [22, 40], thickness: [6, 11] },
    materials: ['Florence A chert', 'Kay County chert', 'Ogallala chert'],
    rarity: 0.07,
    confidence_base: 0.65
  },
  {
    id: 'huffaker',
    label: 'Huffaker Point',
    category: 'projectile_point',
    period: 'woodland',
    description: 'Contracting-stemmed point associated with Woodland period occupations in the Arkansas River basin.',
    diagnostics: [
      'Distinctly contracting stem (stem narrows toward base)',
      'Straight to slightly excurvate blade edges',
      'Often shows bifacial thinning flakes',
      'Base is typically straight or slightly convex'
    ],
    identification_tips: 'The contracting stem is the key feature. Compare stem width at shoulder vs. at base — it should be noticeably narrower at the base.',
    size_range: { length: [30, 60], width: [18, 30], thickness: [5, 9] },
    materials: ['Kay County chert', 'Unknown chert'],
    rarity: 0.09,
    confidence_base: 0.68
  },
  {
    id: 'edgewood',
    label: 'Edgewood Point',
    category: 'projectile_point',
    period: 'woodland',
    description: 'Triangular corner-notched point. Common in Woodland contexts in northeastern Oklahoma.',
    diagnostics: [
      'Triangular blade outline',
      'Corner notching (not as deep as Kirk)',
      'Straight to slightly convex base',
      'Generally smaller than Kirk'
    ],
    identification_tips: 'Edgewood vs. Kirk — Edgewood is more triangular overall, with shallower notching and less serration. Period and context also matter.',
    size_range: { length: [25, 50], width: [15, 28], thickness: [4, 8] },
    materials: ['Kay County chert', 'Ogallala chert'],
    rarity: 0.09,
    confidence_base: 0.62
  },
  // ── LATE PREHISTORIC ──
  {
    id: 'scallorn',
    label: 'Scallorn Point',
    category: 'projectile_point',
    period: 'late_prehistoric',
    description: 'Small, thin corner-notched point — the classic "bird point" of the southern plains. Associated with bow-and-arrow technology.',
    diagnostics: [
      'Small size (< 35mm typically)',
      'Corner-notched with expanding stem',
      'Thin cross-section (2–4mm)',
      'Often made on tertiary flakes'
    ],
    identification_tips: 'Size and thinness together are diagnostic. If it is small AND thin, Scallorn is a strong candidate. They are often found in clusters near fire hearths.',
    size_range: { length: [15, 35], width: [12, 22], thickness: [2, 4] },
    materials: ['Kay County chert', 'Ogallala chert', 'Unknown chert'],
    rarity: 0.15, // Most common point type by volume
    confidence_base: 0.78
  },
  {
    id: 'perdiz',
    label: 'Perdiz Point',
    category: 'projectile_point',
    period: 'late_prehistoric',
    description: 'Small triangular point with an expanding, often barbed stem. Found in southern plains and Arkansas River valley Late Prehistoric contexts.',
    diagnostics: [
      'Triangular blade with expanding stem',
      'Barbs often present at shoulder',
      'Small to medium size',
      'Thin, well-made'
    ],
    identification_tips: 'Perdiz vs. Scallorn — Perdiz has a more strongly expanding stem and barbs. Scallorn is more uniformly notched.',
    size_range: { length: [18, 38], width: [12, 22], thickness: [2, 5] },
    materials: ['Kay County chert', 'Unknown chert'],
    rarity: 0.12,
    confidence_base: 0.72
  },
  // ── NON-DIAGNOSTIC LITHICS ──
  {
    id: 'preform',
    label: 'Biface Preform',
    category: 'preform',
    period: null, // Not period-diagnostic
    description: 'An incompletely reduced biface — a point or knife in the process of being made. Shows thinning but lacks final shaping.',
    diagnostics: [
      'Bifacially worked on all edges',
      'Thicker than finished point',
      'Irregular outline — not yet shaped to final form',
      'May show hinge or step fractures from failed thinning'
    ],
    identification_tips: 'Preforms are often thicker in cross-section than finished points and lack final edge shaping. Look for thick midrib and rough shoulder areas.',
    size_range: { length: [40, 120], width: [25, 55], thickness: [10, 25] },
    materials: ['Kay County chert', 'Ogallala chert', 'Florence A chert', 'Unknown chert'],
    rarity: 0.14,
    confidence_base: 0.80
  },
  {
    id: 'core',
    label: 'Lithic Core',
    category: 'core',
    period: null,
    description: 'A cobble or nodule from which flakes have been removed. Cores represent raw material reduction locations and can indicate proximity to tool-making activity areas.',
    diagnostics: [
      'Multiple flake removal scars from same platform',
      'Cobble or nodule form',
      'Often retains cortex on parts of surface',
      'Flake scars have consistent platform orientation'
    ],
    identification_tips: 'Look for multiple parallel or radial flake removal scars originating from a single platform edge. The platform is usually a flat, sharp edge formed by the first flake removal.',
    size_range: { length: [50, 200], width: [40, 160], thickness: [30, 120] },
    materials: ['Kay County chert', 'Ogallala chert', 'Unknown chert', 'Quartzite'],
    rarity: 0.18,
    confidence_base: 0.85
  },
  {
    id: 'debitage_primary',
    label: 'Primary Decortication Flake',
    category: 'debitage',
    period: null,
    description: 'The first flakes removed from a raw cobble. Characterized by cortex covering 50% or more of the dorsal surface. Indicates initial stage reduction.',
    diagnostics: [
      'Cortex > 50% of dorsal surface',
      'Rounded, water-worn or chalky cortex',
      'Single dorsal scar or none (first removal)',
      'Bulb of percussion visible on ventral face'
    ],
    identification_tips: 'The amount of cortex tells you where in the reduction sequence this came from. More cortex = earlier in the process, closer to raw material acquisition.',
    size_range: { length: [20, 80], width: [15, 65], thickness: [5, 20] },
    materials: ['Kay County chert', 'Ogallala chert', 'Unknown chert'],
    rarity: 0.25,
    confidence_base: 0.90
  },
  {
    id: 'debitage_secondary',
    label: 'Secondary Flake',
    category: 'debitage',
    period: null,
    description: 'Flakes with some cortex (10–50%) on the dorsal surface, indicating mid-stage reduction. Often found in quantity at tool-making activity areas.',
    diagnostics: [
      'Partial cortex (10–50%) on dorsal surface',
      'Multiple dorsal scars from earlier flake removals',
      'Visible bulb of percussion',
      'Lips may be present on platform'
    ],
    identification_tips: 'Secondary flakes are the most common find in tool-making areas (knapping stations). If you find one, look nearby for more — they cluster.',
    size_range: { length: [15, 60], width: [12, 50], thickness: [3, 15] },
    materials: ['Kay County chert', 'Ogallala chert', 'Unknown chert'],
    rarity: 0.30,
    confidence_base: 0.88
  },
  {
    id: 'debitage_tertiary',
    label: 'Tertiary Flake / Shatter',
    category: 'debitage',
    period: null,
    description: 'Late-stage reduction flakes with no cortex. Associated with fine tool shaping and edge maintenance. Smallest and most numerous category of debitage.',
    diagnostics: [
      'No cortex on dorsal surface',
      'Multiple overlapping dorsal scars',
      'Often small (< 30mm)',
      'May include pressure flakes from point finishing'
    ],
    identification_tips: 'Tertiary flakes with parallel-oblique scars may be from point finishing — look for the same material as point types found nearby.',
    size_range: { length: [5, 40], width: [5, 35], thickness: [1, 10] },
    materials: ['Kay County chert', 'Ogallala chert', 'Unknown chert', 'Florence A chert'],
    rarity: 0.35,
    confidence_base: 0.92
  }
];

// ── RAW MATERIALS ──────────────────────────────────────────────────────────────
export const MATERIALS = {
  'Kay County chert': {
    color_description: 'Light grey to cream, occasionally banded, sometimes with brown inclusions',
    source: 'Outcrop in Kay County, Oklahoma; transported via river systems',
    visual_clues: 'Often has a distinctive fine-grained, waxy texture when fresh. Heat-treated specimens shift to reddish-pink.',
    heat_treatment_color: 'Reddish to pinkish-tan',
    cortex_type: 'Thin, chalky white to tan (upland source); water-worn round cortex if river-transported'
  },
  'Ogallala chert': {
    color_description: 'Variable — grey, tan, cream, occasionally reddish; often silicified caliche',
    source: 'Widespread in Ogallala Formation outcrops across western and central Oklahoma',
    visual_clues: 'Often has a rough, chalky cortex. Interior can be very fine-grained and glassy.',
    heat_treatment_color: 'Reddish-orange to brick red',
    cortex_type: 'Thick, chalky, irregular — often nodular form'
  },
  'Florence A chert': {
    color_description: 'Dark grey to charcoal, occasionally blue-grey; high-quality knapping material',
    source: 'Florence Formation outcrops in north-central Oklahoma; widely traded',
    visual_clues: 'Very fine-grained, conchoidal fracture. Regarded as premium knapping material — presence may indicate trade or long-distance transport.',
    heat_treatment_color: 'Dark reddish-brown to maroon',
    cortex_type: 'Smooth, thin grey-tan cortex'
  },
  'Novaculite': {
    color_description: 'White to grey, very fine-grained, siliceous',
    source: 'Ouachita Mountains, Arkansas; trade item in Oklahoma contexts',
    visual_clues: 'Exceptionally fine grain — almost feels like ceramic. White color is distinctive. Presence strongly suggests trade contact with Ouachita region.',
    heat_treatment_color: 'Little change — already white/light',
    cortex_type: 'Smooth, very thin, white'
  },
  'Quartzite': {
    color_description: 'Grey, pink, buff, or reddish; grainy, non-glassy texture',
    source: 'River gravels; local outcrops; widely available',
    visual_clues: 'Grainy texture distinguishes from chert. Harder to work — artifacts often cruder. Common in expedient tools (choppers, hammerstones).',
    heat_treatment_color: 'No color change — not heat treated',
    cortex_type: 'Smooth, rounded river cobble cortex; rough if from outcrop'
  }
};

// ── VISIBILITY FACTORS ──────────────────────────────────────────────────────────
export const VISIBILITY_FACTORS = {
  // Sun angle effects
  sun_low: {
    label: 'Low-Angle Light (Dawn/Dusk)',
    modifier: 1.8,
    description: 'Low-angle sunlight produces edge shine on worked stone — the most reliable visual cue for finding artifacts on gravel bars.'
  },
  sun_mid: {
    label: 'Mid-Morning/Afternoon',
    modifier: 1.2,
    description: 'Good visibility. Edge shine still present on some orientations.'
  },
  sun_high: {
    label: 'Midday',
    modifier: 0.7,
    description: 'Harsh overhead light creates glare on wet surfaces and washes out the contrast needed to see artifacts.'
  },
  // Moisture
  wet_surface: {
    label: 'Wet Surface',
    modifier: 1.4,
    description: 'Moisture enhances color contrast and patina differentiation, making chert stand out from surrounding matrix.'
  },
  dry_surface: {
    label: 'Dry Surface',
    modifier: 1.0,
    description: 'Baseline visibility conditions.'
  },
  // Vegetation
  bare_soil: {
    label: 'Bare / Plowed Soil',
    modifier: 1.6,
    description: 'Maximum surface visibility. Post-plow surveys are among the most productive survey methods.'
  },
  short_grass: {
    label: 'Short Grass / Stubble',
    modifier: 1.1,
    description: 'Low vegetation allows good ground visibility with careful scanning.'
  },
  tall_grass: {
    label: 'Tall Grass',
    modifier: 0.4,
    description: 'Dense vegetation severely limits ground visibility. Transect spacing should be reduced.'
  },
  post_burn: {
    label: 'Post-Burn Field',
    modifier: 2.0,
    description: 'Burned fields offer exceptional visibility. Ash provides dark contrast. A historically common survey technique.'
  },
  gravel_bar: {
    label: 'Active Gravel Bar',
    modifier: 0.9,
    description: 'Natural "noise" from non-artifact chert cobbles requires careful discrimination. Edge shine and patina contrast are key.'
  }
};

// ── TERRAIN TYPES ──────────────────────────────────────────────────────────────
export const TERRAIN_TYPES = {
  high_terrace: {
    label: 'High River Terrace',
    description: 'Ancient floodplain, now elevated above active river. Deep soils. Highest probability for Paleoindian and early Archaic material.',
    periods_favored: ['paleoindian', 'early_archaic'],
    artifact_density: 0.4,
    visibility: 'low' // Deep soil, vegetation cover
  },
  low_terrace: {
    label: 'Low River Terrace',
    description: 'Recent to sub-recent floodplain. High site density for Woodland and Late Prehistoric. May flood periodically.',
    periods_favored: ['woodland', 'late_prehistoric', 'late_archaic'],
    artifact_density: 0.7,
    visibility: 'medium'
  },
  gravel_bar: {
    label: 'Active Gravel Bar',
    description: 'Dynamic deposition zone. Artifacts from multiple periods mixed by water transport. Edge shine is primary detection method.',
    periods_favored: ['mixed'],
    artifact_density: 0.5,
    visibility: 'medium'
  },
  cutbank: {
    label: 'Cutbank Exposure',
    description: 'Active erosion exposing cultural deposits. Can reveal stratified contexts. Seasonal and flood-driven. High find rate but fragile context.',
    periods_favored: ['mixed'],
    artifact_density: 0.8,
    visibility: 'high'
  },
  plowed_field: {
    label: 'Agricultural Field (Plowed)',
    description: 'Plowing brings artifacts to surface annually. High visibility post-plow. Mixed context (artifacts moved from original position).',
    periods_favored: ['late_prehistoric', 'woodland'],
    artifact_density: 0.6,
    visibility: 'high'
  },
  oxbow: {
    label: 'Oxbow / Former Channel',
    description: 'Abandoned river meander. Often silted. Can contain preserved organic material. Point bars of oxbows accumulate cultural material.',
    periods_favored: ['woodland', 'late_archaic'],
    artifact_density: 0.45,
    visibility: 'low'
  },
  cross_timbers: {
    label: 'Osage Hills / Cross Timbers Scrub',
    description: 'Blackjack oak and post oak uplands with rocky exposure. Seasonal burns dramatically increase visibility. Upland ridges favor older Archaic material. Dense scrub reduces detection radius significantly.',
    periods_favored: ['early_archaic', 'middle_archaic', 'late_archaic'],
    artifact_density: 0.25,
    visibility: 'low'
  },
  limestone_outcrop: {
    label: 'Limestone / Chert Outcrop',
    description: 'Natural chert source exposures near the Kaw Wildlife Management Area. High debitage density — raw material procurement sites. Chance of preforms and early-stage bifaces. Key to understanding local lithic economy.',
    periods_favored: ['mixed'],
    artifact_density: 0.55,
    visibility: 'medium'
  }
};

// ── ETHICAL GUIDELINES ──────────────────────────────────────────────────────────
export const ETHICS_PROMPTS = [
  {
    trigger: 'near_site',
    title: 'You Are Near a Recorded Site',
    body: 'This area may be within or adjacent to a recorded archaeological site. Surface survey is permissible, but any find must be documented in place and left undisturbed. Do not collect, do not dig.'
  },
  {
    trigger: 'dense_scatter',
    title: 'Dense Artifact Concentration Detected',
    body: 'A high density of surface finds may indicate a significant cultural deposit. Slow your pace, increase documentation frequency, and consider flagging this location for professional review. Such concentrations have the most to teach us when left in context.'
  },
  {
    trigger: 'tribal_land',
    title: 'Tribal Nation Territory',
    body: 'This area is within the historic territory of sovereign tribal nations including the Osage, Kaw, Ponca, Pawnee, Otoe-Missouria, and Wichita peoples. Cultural materials found here may be directly connected to living communities. Approach with respect. Report significant finds to the Oklahoma Historical Society and the relevant tribal Historic Preservation Office (THPO).'
  },
  {
    trigger: 'intact_deposit',
    title: 'Possible Intact Deposit',
    body: 'Stratified soil and clustered materials suggest an intact cultural deposit. This is exactly what archaeologists need to study human history. Do not disturb. Mark GPS coordinates and report to the Oklahoma Archaeological Survey.'
  }
];

// ── REAL-WORLD REFERENCES ───────────────────────────────────────────────────────
export const REFERENCES = [
  {
    section: 'State Archaeological Surveys',
    entries: [
      {
        title: 'Oklahoma Archaeological Survey (OAS)',
        organization: 'University of Oklahoma',
        description: 'Primary repository for site records, excavation reports, and typological data for Oklahoma. Contact for reporting significant finds.',
        url: 'https://oas.ou.edu',
        type: 'Agency'
      },
      {
        title: 'Arkansas Archaeological Survey (ARAS)',
        organization: 'University of Arkansas',
        description: 'Maintains site records and research publications for Arkansas River valley archaeology, including many lithic typology studies.',
        url: 'https://archaeology.uark.edu',
        type: 'Agency'
      },
      {
        title: 'Kansas Archaeological Survey',
        organization: 'University of Kansas',
        description: 'Relevant for northern Oklahoma point types that extend into the Kansas plains (Scallorn, Huffaker, Harahey).',
        url: 'https://www.kansasarchaeology.org',
        type: 'Agency'
      }
    ]
  },
  {
    section: 'Lithic Typology References',
    entries: [
      {
        title: 'Projectile Point Typology for the Plains and Southwest',
        organization: 'Thomas, D.H. (1981)',
        description: 'Foundational typological reference covering major point types found in the southern plains region, with morphometric data.',
        type: 'Publication'
      },
      {
        title: 'Oklahoma Chipped Stone Tools: A Guide for Identification',
        organization: 'Oklahoma Archaeological Survey',
        description: 'Regional guide focused specifically on Oklahoma lithic technology and raw material sources including Kay County and Ogallala cherts.',
        type: 'Guide'
      },
      {
        title: 'Dalton and Early Archaic Occupations of the Mid-South',
        organization: 'Morse, D.F. (1997)',
        description: 'Definitive reference on Dalton technology, typology, and regional distribution including Arkansas River valley specimens.',
        type: 'Publication'
      },
      {
        title: 'Southern Plains Villagers',
        organization: 'Drass, R.R. (1998)',
        description: 'Comprehensive treatment of Late Prehistoric period archaeology including Scallorn, Perdiz, and associated lithic assemblages in Oklahoma.',
        type: 'Publication'
      },
      {
        title: 'Clovis: On the Edge of a New Understanding',
        organization: 'Ashley M. Smallwood & Thomas A. Jennings (2015)',
        description: 'Current synthesis of Clovis archaeology including southern plains specimens. Essential for Paleoindian context.',
        type: 'Publication'
      }
    ]
  },
  {
    section: 'Regional Geology & Raw Materials',
    entries: [
      {
        title: 'Oklahoma Geological Survey — Geologic Map of Oklahoma',
        organization: 'Oklahoma Geological Survey',
        description: 'Primary source for bedrock geology, chert outcrop locations (Permian and Pennsylvanian formations), and regional stratigraphy.',
        url: 'https://www.ou.edu/ogs',
        type: 'Map / Database'
      },
      {
        title: 'Lithic Raw Material Procurement in Oklahoma: Chert Source Distributions',
        organization: 'Oklahoma Geological Survey Open-File Report',
        description: 'Inventory of chert outcrop locations including Florence, Kay County, and Ogallala sources with GIS data.',
        type: 'Report'
      },
      {
        title: 'USGS National Geologic Map Database',
        organization: 'U.S. Geological Survey',
        description: 'Access to 7.5-minute topographic quadrangles and geologic maps essential for identifying terrace systems and alluvial deposits.',
        url: 'https://ngmdb.usgs.gov',
        type: 'Database'
      },
      {
        title: 'Geomorphology of the Arkansas River System in Oklahoma',
        organization: 'U.S. Army Corps of Engineers — Tulsa District',
        description: 'Hydrological and geomorphological data on Arkansas River channel migration, terrace formation, and gravel bar dynamics.',
        type: 'Report'
      }
    ]
  },
  {
    section: 'Tribal Historic Preservation',
    entries: [
      {
        title: 'Osage Nation Historic Preservation Office',
        organization: 'Osage Nation',
        description: 'Contact for finds within Osage County or historic Osage territory. Required consultation for any significant discovery.',
        type: 'Agency'
      },
      {
        title: 'Kaw Nation Tribal Historic Preservation',
        organization: 'Kaw Nation',
        description: 'Relevant for finds in Kay County and northern Oklahoma — core Kaw territory.',
        type: 'Agency'
      },
      {
        title: 'Oklahoma Native American Cultural Resources',
        organization: 'Oklahoma Historical Society',
        description: 'State-level coordination for NAGPRA compliance, site reporting, and tribal consultation.',
        url: 'https://www.okhistory.org',
        type: 'Agency'
      },
      {
        title: 'NAGPRA (Native American Graves Protection and Repatriation Act)',
        organization: 'U.S. Department of the Interior',
        description: 'Federal law governing treatment of Native American cultural items and human remains. All survey participants must understand their obligations.',
        url: 'https://www.nps.gov/subjects/nagpra',
        type: 'Legal'
      }
    ]
  },
  {
    section: 'Field Methods',
    entries: [
      {
        title: 'A Guide to Archaeological Field Surveys',
        organization: 'National Park Service — Technical Preservation Services',
        description: 'Best practices for pedestrian survey, transect design, GPS recording, and find documentation applicable to avocational survey.',
        type: 'Guide'
      },
      {
        title: 'Lithic Analysis: A Field Guide for the Interested Amateur',
        organization: 'Society for American Archaeology',
        description: 'Accessible introduction to flake identification, reduction sequences, and typological reasoning for non-specialists.',
        type: 'Guide'
      },
      {
        title: 'Digital Photography for Artifact Documentation',
        organization: 'OAS Technical Bulletin',
        description: 'Protocol for photographing lithic artifacts in the field with scale, color card, and directional lighting for maximum documentation value.',
        type: 'Guide'
      }
    ]
  }
];
