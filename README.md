<div align="center">

# NOAH
### *Northern Oklahoma Arrowhead Hunting*

**A hyper-realistic field archaeology simulation**  
*Arkansas River · Kaw Lake · Ponca City · Northern Oklahoma*

---

</div>

Walk the river terraces at dawn. Read the gravel bars. Document what the earth reveals.

NOAH is a surface-survey archaeology simulation grounded entirely in the real geology, lithic typology, wildlife, and field methods of northern Oklahoma and the Arkansas River system. No digging. No collecting. No fantasy. Only observation, documentation, and respect.

---

## Visual Philosophy

NOAH pursues **cinematic realism** in every pixel:

- **Playfair Display** for titles — editorial weight, old-world authority
- **DM Mono** for data/HUD — precision without sterility  
- **Lora** for body text — warm, readable, field-journal character
- **Golden hour palette** — deep soil darks, amber light, river slate, bone white
- **Procedural terrain textures** — each biome rendered with context-specific grain
- **Animated menu** — pre-dawn river silhouette with tree line, shimmer, and stars
- **Cinematic player character** — field surveyor with hat, pack, hand lens animation
- **Artifact glint system** — radial glow + expanding ring pulse, sun-angle modulated

---

## Play

Open `noah/index.html` in any modern browser. No build step. No dependencies.

**Controls:**
```
WASD / Arrows  — Move through survey grid
S              — Scan mode
L              — Hand lens
N              — Field notebook
C              — Camera (photograph finds)
G              — Mark GPS waypoint
Click terrain  — Navigate to cell
Click glint    — Investigate find
Escape         — Close panels
```

**Detection is best when:**
- Sun is low — dawn or dusk — edge shine at maximum
- Surface is wet after rain — patina contrast enhanced
- Vegetation is short or absent — bare plowed fields are prime
- Your Survey skill is higher — unlocked through documentation

---

## Terrain Types (Ponca City Region)

| Terrain | Description | Artifact Likelihood |
|---------|-------------|---------------------|
| Active Gravel Bar | Arkansas River inside bends | ★★★★★ |
| Cutbank Exposure | Eroding outside bends | ★★★★★ |
| Low River Terrace | Recent floodplain | ★★★★ |
| Agricultural Field | Annual plow cycle resurface | ★★★★ |
| High River Terrace | Ancient floodplain | ★★★★ |
| Limestone / Chert Outcrop | Near Kaw WMA | ★★★ |
| Kaw Lake Oxbow | Abandoned channel | ★★★ |
| Osage Hills / Cross Timbers | Blackjack oak uplands | ★★ |

---

## Wildlife Encounters

Realistic, non-aggressive wildlife encounters affect gameplay:

| Animal | Habitat | Gameplay Effect |
|--------|---------|-----------------|
| 🦌 White-tailed Deer | Terraces, woodlands | Opens visibility path |
| 🦃 Wild Turkey | Fields, forest edge | Exposes soil — scan zone boost |
| 🦅 Bald Eagle | Kaw Lake, river | Indicates nearby water/gravel bar |
| 🪶 Great Blue Heron | Cutbank, oxbow | Flags water access |
| 🦊 Red Fox | Fields, terraces | Follows old terrace lines |
| 🐺 Coyote | Fields, scrub | Dawn/dusk atmosphere |
| 🐍 Prairie Rattlesnake | Limestone, uplands | Slows movement, stay alert |
| 🐦 Painted Bunting | Scrub edge | Ecotone indicator |

---

## Artifact Typology

### Paleoindian
**Clovis** · **Folsom**

### Early Archaic  
**Dalton** · **Kirk Corner-Notched**

### Late Archaic  
**Harahey Knife**

### Woodland  
**Scottsbluff** · **Huffaker** · **Edgewood**

### Late Prehistoric  
**Scallorn** (bird point) · **Perdiz**

### Non-Diagnostic  
**Primary Flake** · **Secondary Flake** · **Tertiary Flake** · **Preform** · **Core**

---

## Raw Materials

| Material | Source | Visual Character |
|----------|---------|-----------------|
| Kay County chert | Kay County outcrops | Light grey–cream, waxy; pink when heat-treated |
| Ogallala chert | Ogallala Formation | Variable tan-grey, chalky cortex |
| Florence A chert | Florence Formation | Dark charcoal-grey, premium knapping stone |
| Novaculite | Ouachita Mountains (trade) | White, ceramic-smooth texture |
| Quartzite | River gravels | Grainy, non-glassy |

---

## Project Structure

```
noah/
├── index.html          Entry point — all screens, HUD, panels, modals
├── GDD.docx            Full Game Design Document (Word)
├── TUTORIAL.md         In-game tutorial script (7 sequences)
├── css/
│   └── main.css        Complete visual system
│                       Playfair Display + DM Mono + Lora
│                       Golden hour palette · cinematic composition
└── js/
    ├── main.js         Controller — screens, loop, input, HUD, wildlife
    ├── engine.js       Terrain generator (Ponca City geomorphology)
    │                   Artifact spawner · Environment sim
    │                   Wildlife AI system (8 species)
    │                   Cinematic TerrainRenderer (procedural textures)
    │                   ID Assistant with confidence scoring
    ├── catalog.js      Catalog store · curator review · sample entries
    └── data.js         Complete data layer:
                        15 artifact types with real diagnostics
                        5 raw material sources
                        8 terrain types (incl. Cross Timbers, Limestone)
                        Visibility factors · ethics prompts
                        Curated real-world reference list
```

---

## Ethical Framework

- **No digging.** No excavation tool exists.
- **No collecting.** Artifacts are documented in place and left there.
- **Tribal territory.** All survey areas include acknowledgment of sovereign nations.
- **Ethics prompts.** Dense scatters, intact deposits, and sensitive areas trigger educational guidance.
- **Real reporting pathways.** Oklahoma Archaeological Survey and relevant THPOs.

**Tribal Nations of the Survey Region:**  
Osage Nation · Kaw Nation · Ponca Tribe · Otoe-Missouria Tribe · Pawnee Nation · Wichita & Affiliated Tribes

---

## Real-World References

- Oklahoma Archaeological Survey — [oas.ou.edu](https://oas.ou.edu)
- Arkansas Archaeological Survey — [archaeology.uark.edu](https://archaeology.uark.edu)
- Oklahoma Geological Survey — [ou.edu/ogs](https://www.ou.edu/ogs)
- USGS National Geologic Map Database — [ngmdb.usgs.gov](https://ngmdb.usgs.gov)
- NPS NAGPRA Program — [nps.gov/subjects/nagpra](https://www.nps.gov/subjects/nagpra)

Full curated reference list available in-game under **Reference Library**.

---

## License

MIT — See [LICENSE](LICENSE)

---

<div align="center">

*Developed with deep respect for the peoples whose ancestors' presence*  
*is reflected in every artifact this simulation depicts.*

*The most important thing you can do is leave it where you found it.*

</div>
