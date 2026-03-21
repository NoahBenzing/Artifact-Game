# NOAH — Northern Oklahoma Arrowhead Hunting

> *Surface survey only. No digging. Respect tribal sovereignty and all applicable laws.*

A hyper-realistic field archaeology simulation set along the Oklahoma and Arkansas River systems.

## What It Is

NOAH is an educational simulation of ethical, non-invasive surface archaeology. Players walk transects, identify artifacts using real regional typology, and document finds using professional catalog methodology — all without disturbing a single stone.

No combat. No fantasy. No collecting. Only observation, documentation, and learning.

## How To Play

Open `noah/index.html` in a modern browser.

**Controls:**
- `WASD` or Arrow Keys — Move through the survey grid
- `S` — Scan mode (default)
- `L` — Hand lens (zoom investigation)
- `N` — Field notebook
- `C` — Camera (photograph finds)
- `G` — Mark GPS waypoint
- Click terrain — Navigate directly to a cell
- Click glint — Investigate a find

**Tips:**
- Survey at dawn or dusk — low-angle light produces edge shine on worked stone
- Wet surfaces increase artifact contrast and visibility
- Complete catalog entries thoroughly to advance skill tracks
- Read the Reference Library — the more you know, the more you'll see

## Project Structure

```
noah/
├── index.html          Main game entry point
├── GDD.docx            Full Game Design Document
├── TUTORIAL.md         In-game tutorial script
├── css/
│   └── main.css        Visual system (earth tone field journal aesthetic)
└── js/
    ├── main.js         Game controller — screens, loop, input, rendering
    ├── engine.js       Terrain gen, artifact spawner, environment, ID assistant
    ├── catalog.js      Catalog store, curator review, JSON export
    └── data.js         All game data — artifact types, materials, terrain, references
```

## Artifact Types

Regional types accurately represented include:

**Paleoindian:** Clovis, Folsom  
**Early Archaic:** Dalton, Kirk Corner-Notched  
**Late Archaic:** Harahey Knife  
**Woodland:** Scottsbluff, Huffaker, Edgewood  
**Late Prehistoric:** Scallorn, Perdiz  
**Non-Diagnostic:** Preforms, Cores, Primary/Secondary/Tertiary Debitage

## Ethical Framework

- No digging, no site disturbance
- All finds documented in place, never removed
- Tribal nation territory attribution on all survey areas
- NAGPRA protocol guidance for sensitive finds
- Reporting pathways to Oklahoma Archaeological Survey and THPOs

## Real-World References

See `js/data.js` → `REFERENCES` array, or the in-game Reference Library, for a full curated list including:

- Oklahoma Archaeological Survey (oas.ou.edu)
- Arkansas Archaeological Survey (archaeology.uark.edu)
- USGS National Geologic Map Database
- Oklahoma Geological Survey
- NPS NAGPRA Program (nps.gov/subjects/nagpra)

## License

MIT — See [LICENSE](../LICENSE)

---

*Developed with deep respect for the Osage Nation, Kaw Nation, Ponca Tribe, Otoe-Missouria Tribe, Pawnee Nation, and Wichita & Affiliated Tribes — whose ancestors' presence is reflected in every artifact in this simulation.*
