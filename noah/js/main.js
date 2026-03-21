/**
 * NOAH — Main Controller v2
 * Cinematic renderer · Wildlife AI · Ponca City terrain · Full HUD
 */

import { TerrainGenerator, ArtifactSpawner, EnvironmentSim,
         TerrainRenderer, WildlifeSystem, IDAssistant } from './engine.js';
import { CatalogStore, SAMPLE_ENTRIES } from './catalog.js';
import { ARTIFACT_TYPES, REFERENCES, ETHICS_PROMPTS, TERRAIN_TYPES } from './data.js';

// ── CONSTANTS ─────────────────────────────────────────────────────────────────
const GRID_COLS = 18, GRID_ROWS = 13;
const CELL_W = () => Math.floor(canvas().width  / GRID_COLS);
const CELL_H = () => Math.floor(canvas().height / GRID_ROWS);

const canvas  = () => document.getElementById('game-canvas');
const ctx     = () => canvas().getContext('2d');

// ── STATE ─────────────────────────────────────────────────────────────────────
const G = {
  screen: 'loading',
  terrain: null, meander: null,
  artifacts: new Map(),   // "col,row" → artifact[]
  surveyed: new Set(),
  catalog: null, env: null,
  wildlife: null, renderer: null,
  skills: { survey: 0.12, id: 0, geology: 0 },
  player: { col: Math.floor(GRID_COLS/2), row: Math.floor(GRID_ROWS/2) },
  activeTool: 'scan',
  activeFind: null,
  keys: new Set(),
  moveCooldown: 0,
  frameId: null,
  catalogCount: 0,
  seed: Date.now(),
  menuAnimFrame: null,
};

// ── BOOTSTRAP ─────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  document.getElementById('game-canvas').addEventListener('click', onCanvasClick);
  bindAll();
  loadingSequence();
});

function resizeCanvas() {
  const c = canvas();
  if (!c) return;
  c.width  = c.offsetWidth  || window.innerWidth;
  c.height = c.offsetHeight || window.innerHeight;
}

// ── LOADING ───────────────────────────────────────────────────────────────────
function loadingSequence() {
  const bar = document.getElementById('loading-bar');
  const status = document.getElementById('loading-status');
  const steps = [
    [8,  'Positioning Kaw Lake…'],
    [22, 'Carving Arkansas River meanders…'],
    [38, 'Distributing Kay County chert…'],
    [52, 'Seeding artifact probability fields…'],
    [66, 'Building Cross Timbers scrub…'],
    [78, 'Compiling typology reference…'],
    [90, 'Calibrating morning light…'],
    [100,'Survey ready — first light is breaking.']
  ];
  let i = 0;
  const tick = () => {
    if (i >= steps.length) { setTimeout(() => switchScreen('menu'), 500); return; }
    const [p, m] = steps[i++];
    bar.style.width = p + '%';
    status.textContent = m;
    setTimeout(tick, 300 + Math.random() * 180);
  };
  setTimeout(tick, 400);
}

// ── SCREENS ───────────────────────────────────────────────────────────────────
function switchScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const el = document.getElementById(`screen-${name}`);
  if (el) el.classList.add('active');
  G.screen = name;
  cancelAnimationFrame(G.menuAnimFrame);
  if (name === 'menu')      { drawMenuBackground(); }
  if (name === 'game')      { startSurvey(); }
  if (name === 'catalog')   { renderCatalogScreen(); }
  if (name === 'reference') { renderReferenceScreen(); }
}

// ── ANIMATED MENU BACKGROUND ──────────────────────────────────────────────────
function drawMenuBackground() {
  const mc = document.getElementById('menu-bg-canvas');
  if (!mc) return;
  mc.width = mc.offsetWidth; mc.height = mc.offsetHeight;
  const mctx = mc.getContext('2d');
  const W = mc.width, H = mc.height;
  let t = 0;

  const stars = Array.from({length: 60}, () => ({
    x: Math.random()*W, y: Math.random()*H*0.5,
    r: Math.random()*1.2+0.2, a: Math.random()*0.6+0.2
  }));

  // River silhouette points
  const riverY = H * 0.68;
  const treeLine = Array.from({length: 24}, (_, i) => ({
    x: (i / 23) * W,
    h: 40 + Math.sin(i * 0.7) * 20 + Math.sin(i * 1.8) * 12
  }));

  function frame() {
    t += 0.004;
    mctx.clearRect(0, 0, W, H);

    // Sky gradient (pre-dawn)
    const sky = mctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0,   '#080510');
    sky.addColorStop(0.4, '#1a1008');
    sky.addColorStop(0.75,'#3a2010');
    sky.addColorStop(1,   '#5a3818');
    mctx.fillStyle = sky;
    mctx.fillRect(0, 0, W, H);

    // Stars
    for (const s of stars) {
      mctx.globalAlpha = s.a * (0.5 + 0.5 * Math.sin(t * 0.8 + s.x));
      mctx.fillStyle = '#ffffff';
      mctx.beginPath(); mctx.arc(s.x, s.y, s.r, 0, Math.PI*2); mctx.fill();
    }
    mctx.globalAlpha = 1;

    // Horizon glow
    const hglow = mctx.createRadialGradient(W*0.5, riverY, 0, W*0.5, riverY, W*0.5);
    hglow.addColorStop(0,   'rgba(180,90,30,0.35)');
    hglow.addColorStop(0.4, 'rgba(120,50,15,0.15)');
    hglow.addColorStop(1,   'transparent');
    mctx.fillStyle = hglow;
    mctx.fillRect(0, 0, W, H);

    // River shimmer
    mctx.globalAlpha = 0.5;
    const rivGrad = mctx.createLinearGradient(0, riverY, 0, riverY + 60);
    rivGrad.addColorStop(0, 'rgba(80,120,150,0.8)');
    rivGrad.addColorStop(1, 'rgba(40,70,90,0.4)');
    mctx.fillStyle = rivGrad;
    mctx.beginPath();
    mctx.moveTo(0, riverY);
    for (let x = 0; x <= W; x += 10) {
      mctx.lineTo(x, riverY + Math.sin(x * 0.01 + t) * 6 + Math.sin(x * 0.03 - t * 1.5) * 3);
    }
    mctx.lineTo(W, H); mctx.lineTo(0, H); mctx.closePath();
    mctx.fill();
    mctx.globalAlpha = 1;

    // Tree silhouette
    mctx.fillStyle = '#0d0908';
    mctx.beginPath();
    mctx.moveTo(0, H);
    mctx.lineTo(0, riverY - treeLine[0].h);
    for (const p of treeLine) {
      const jitter = Math.sin(t * 0.3 + p.x * 0.02) * 2;
      mctx.lineTo(p.x, riverY - p.h + jitter);
    }
    mctx.lineTo(W, riverY - treeLine[treeLine.length-1].h);
    mctx.lineTo(W, H);
    mctx.closePath(); mctx.fill();

    // Ground / field
    const fieldGrad = mctx.createLinearGradient(0, riverY + 60, 0, H);
    fieldGrad.addColorStop(0, '#2a1a0a');
    fieldGrad.addColorStop(1, '#1a1008');
    mctx.fillStyle = fieldGrad;
    mctx.fillRect(0, riverY + 60, W, H);

    G.menuAnimFrame = requestAnimationFrame(frame);
  }
  frame();
}

// ── SURVEY START ──────────────────────────────────────────────────────────────
function startSurvey() {
  G.seed = Date.now();
  const gen = new TerrainGenerator(G.seed);
  const { terrain, meander } = gen.generate(GRID_COLS, GRID_ROWS);
  G.terrain = terrain; G.meander = meander;

  G.env = new EnvironmentSim(G.seed);
  G.catalog = new CatalogStore();
  G.wildlife = new WildlifeSystem(G.seed);
  G.artifacts = new Map();
  G.surveyed = new Set();
  G.activeFind = null;
  G.catalogCount = 0;

  // Build renderer
  G.renderer = new TerrainRenderer(canvas(), ctx());

  // Spawn artifacts
  const spawner = new ArtifactSpawner(G.seed);
  for (let r = 0; r < GRID_ROWS; r++) {
    for (let c = 0; c < GRID_COLS; c++) {
      const tt = G.terrain[r][c];
      const arts = spawner.spawnForCell(tt, G.env.visibilityConditions);
      for (const a of arts) {
        a.visibility = spawner.calculateVisibility(a, tt, G.env.visibilityConditions);
      }
      if (arts.length) G.artifacts.set(`${c},${r}`, arts);
    }
  }

  updateHUD();
  cancelAnimationFrame(G.frameId);
  loop();
}

// ── GAME LOOP ─────────────────────────────────────────────────────────────────
function loop() {
  if (G.screen !== 'game') return;
  handleInput();
  G.env.tick(0.4);

  // Wildlife system
  const terrainType = G.terrain?.[G.player.row]?.[G.player.col];
  const enc = G.wildlife?.tick(terrainType, G.env.hour, 1);
  if (enc) showWildlifeTicker(enc);

  updateHUD();
  renderGame();
  G.frameId = requestAnimationFrame(loop);
}

// ── INPUT ─────────────────────────────────────────────────────────────────────
function bindKeyboard() {
  window.addEventListener('keydown', e => {
    G.keys.add(e.key);
    const toolMap = { s:'scan', l:'lens', n:'notebook', c:'camera', g:'gps' };
    if (toolMap[e.key.toLowerCase()]) {
      document.querySelector(`[data-tool="${toolMap[e.key.toLowerCase()]}"]`)?.click();
    }
    if (e.key === 'Escape') closeAllPanels();
  });
  window.addEventListener('keyup', e => G.keys.delete(e.key));
}

function handleInput() {
  G.moveCooldown--;
  if (G.moveCooldown > 0) return;
  G.moveCooldown = 10;
  const { keys, player } = G;
  let moved = false;
  if ((keys.has('ArrowUp')    || keys.has('w')||keys.has('W')) && player.row > 0)            { player.row--; moved=true; }
  if ((keys.has('ArrowDown')  || keys.has('s')||keys.has('S')) && player.row < GRID_ROWS-1)  { player.row++; moved=true; }
  if ((keys.has('ArrowLeft')  || keys.has('a')||keys.has('A')) && player.col > 0)            { player.col--; moved=true; }
  if ((keys.has('ArrowRight') || keys.has('d')||keys.has('D')) && player.col < GRID_COLS-1)  { player.col++; moved=true; }
  if (moved) surveyCurrentCell();
}

// ── SURVEYING ─────────────────────────────────────────────────────────────────
function surveyCurrentCell() {
  const { col, row } = G.player;
  const key = `${col},${row}`;
  G.surveyed.add(key);

  const arts = G.artifacts.get(key) || [];
  const cond = G.env.visibilityConditions;
  const sunBonus   = cond.sun === 'sun_low' ? 0.28 : cond.sun === 'sun_mid' ? 0.12 : 0;
  const skillBonus = G.skills.survey * 0.25;

  for (const art of arts) {
    if (art.discovered) continue;
    const threshold = 0.38 - sunBonus - skillBonus;
    if (art.visibility > threshold || Math.random() < 0.06) {
      art.discovered = true;
      showFindPopup(art, col, row);
      gainSkill('survey', 0.012);
      // Check for dense scatter
      const discoveredHere = arts.filter(a => a.discovered).length;
      if (discoveredHere >= 3) showModal('ethics', ETHICS_PROMPTS.find(p=>p.trigger==='dense_scatter'));
      break; // One at a time
    }
  }
}

// ── CANVAS CLICK ──────────────────────────────────────────────────────────────
function onCanvasClick(e) {
  const rect = canvas().getBoundingClientRect();
  const cx = Math.floor((e.clientX - rect.left) / CELL_W());
  const cy = Math.floor((e.clientY - rect.top)  / CELL_H());
  if (cx >= 0 && cx < GRID_COLS && cy >= 0 && cy < GRID_ROWS) {
    G.player.col = cx; G.player.row = cy;
    surveyCurrentCell();
  }
}

// ── RENDERER ──────────────────────────────────────────────────────────────────
function renderGame() {
  if (!G.renderer || !G.terrain) return;
  const c = canvas();
  ctx().clearRect(0, 0, c.width, c.height);
  G.renderer.drawTerrain(
    G.terrain, G.meander,
    CELL_W(), CELL_H(),
    GRID_COLS, GRID_ROWS,
    G.env, G.surveyed, G.artifacts, G.player
  );
}

// ── HUD ───────────────────────────────────────────────────────────────────────
function updateHUD() {
  if (G.screen !== 'game' || !G.env) return;
  const { col, row } = G.player;
  const terrainType = G.terrain?.[row]?.[col] || '—';
  const terrainLabel = TERRAIN_TYPES[terrainType]?.label || terrainType;

  setText('hud-coords', `${(36.72 + row * 0.001).toFixed(4)}°N  ${(97.09 - col * 0.001).toFixed(4)}°W`);
  setText('hud-clock',  G.env.timeLabel);
  setText('hud-grid-id', `${String.fromCharCode(65+col)}-${String(row+1).padStart(2,'0')}`);
  setText('hud-terrain', terrainLabel);
  setText('hud-count',   String(G.catalogCount));

  // Condition dots + labels
  const lq = G.env.lightQuality;
  setAttr('cond-light-dot', 'class', `cond-dot ${lq}`);
  setText('cond-light', G.env.sunAngleLabel);

  const mq = G.env.weather.moisture === 'wet_surface' ? 'good' : '';
  setAttr('cond-surf-dot', 'class', `cond-dot ${mq}`);
  setText('cond-surf', G.env.weather.label);

  setAttr('cond-veg-dot', 'class', 'cond-dot');
  setText('cond-veg', terrainLabel);
}

// ── WILDLIFE TICKER ───────────────────────────────────────────────────────────
let wlTimeout;
function showWildlifeTicker(enc) {
  const ticker = document.getElementById('wildlife-ticker');
  if (!ticker) return;
  document.getElementById('wl-icon').textContent = enc.icon;
  document.getElementById('wl-text').innerHTML =
    `<strong>${enc.name}</strong>${enc.description}`;
  ticker.classList.add('visible');
  clearTimeout(wlTimeout);
  wlTimeout = setTimeout(() => ticker.classList.remove('visible'), 6000);
}

// ── FIND POPUP ────────────────────────────────────────────────────────────────
const CATEGORY_ICONS = {
  projectile_point:'🏹', debitage:'🪨', core:'🪨', preform:'🪨', knife:'🔪'
};

function showFindPopup(artifact, col, row) {
  G.activeFind = { artifact, col, row };

  const sunCue = {
    sun_low:  'Edge shine — low angle light',
    sun_mid:  'Color contrast vs. matrix',
    sun_high: 'Pattern break in gravel'
  }[G.env.sunAngle];

  const terrainLabel = TERRAIN_TYPES[G.terrain[row][col]]?.label || '—';

  document.getElementById('fp-badge').textContent = CATEGORY_ICONS[artifact.category] || '◈';
  setText('fp-title',    artifact.label);
  setText('fp-cue',      sunCue);
  setText('fp-material', artifact.material);
  setText('fp-size',     `~${Math.round(artifact.length)} × ${Math.round(artifact.width)}mm`);
  setText('fp-context',  terrainLabel);
  setText('fp-patina',   artifact.patina);

  // ID Assistant
  const assistant = new IDAssistant(G.skills.id);
  const suggestions = assistant.suggest(artifact);
  document.getElementById('id-suggestions').innerHTML = suggestions.map(s => `
    <div class="id-row">
      <span class="id-pct ${s.confidence < 0.3 ? 'dim' : ''}">${Math.round(s.confidence * 100)}%</span>
      <div>
        <div class="id-type">${s.type}</div>
        <div class="id-reason">${s.reasoning}</div>
      </div>
    </div>
  `).join('');

  document.getElementById('fp-glyph').textContent = CATEGORY_ICONS[artifact.category] || '◈';
  document.getElementById('find-popup').classList.add('visible');
}

// ── CATALOG FORM ──────────────────────────────────────────────────────────────
function openCatalogForm() {
  if (!G.activeFind) return;
  const { artifact, col, row } = G.activeFind;
  const now = new Date();

  document.getElementById('cf-id').value        = 'Auto-assigned on submit';
  document.getElementById('cf-datetime').value   = now.toLocaleString();
  document.getElementById('cf-lat').value        = (36.72 + row * 0.001).toFixed(4);
  document.getElementById('cf-lon').value        = -(97.09 - col * 0.001).toFixed(4);
  document.getElementById('cf-grid').value       = `${String.fromCharCode(65+col)}-${String(row+1).padStart(2,'0')}`;
  document.getElementById('cf-length').value     = artifact.length;
  document.getElementById('cf-width').value      = artifact.width;
  document.getElementById('cf-thickness').value  = artifact.thickness;
  document.getElementById('cf-cortex').value     = artifact.cortex;
  document.getElementById('cf-material').value   = artifact.material;
  document.getElementById('cf-patina').value     = artifact.patina;
  document.getElementById('cf-condition').value  = artifact.condition;

  closePanel('find-popup');
  document.getElementById('catalog-form').classList.add('visible');
}

function submitCatalogForm() {
  if (!G.catalog || !G.activeFind) return;
  const get = id => document.getElementById(id)?.value;
  const entry = G.catalog.addEntry({
    lat:       get('cf-lat'),    lon:       get('cf-lon'),
    grid:      get('cf-grid'),   typology:  get('cf-typology'),
    material:  get('cf-material'), condition: get('cf-condition'),
    patina:    get('cf-patina'),   cortex:    get('cf-cortex'),
    length:    get('cf-length'),   width:     get('cf-width'),
    thickness: get('cf-thickness'), site:     get('cf-site'),
    notes:     get('cf-notes'),    culture:   get('cf-culture'),
    photo:     get('cf-photo')
  }, G.activeFind.artifact);
  entry.curator_review = G.catalog.generateCuratorFeedback(entry);
  G.activeFind.artifact.cataloged = true;
  G.catalogCount++;
  gainSkill('id', 0.04);
  gainSkill('survey', 0.01);
  closePanel('catalog-form');
  showCuratorModal(entry.curator_review);
}

function showCuratorModal(review) {
  document.getElementById('modal-icon').textContent = '📋';
  setText('modal-title', 'Catalog Review');
  document.getElementById('modal-body').innerHTML =
    review.feedback.map(f => `<span class="fb-line">${f}</span>`).join('');
  document.getElementById('modal-score-wrap').classList.remove('hidden');
  setText('modal-score', review.score);
  document.getElementById('modal-layer').classList.add('visible');
}

// ── ETHICS MODAL ──────────────────────────────────────────────────────────────
function showModal(type, data) {
  if (!data) return;
  document.getElementById('modal-icon').textContent = type === 'ethics' ? '⚠' : '📋';
  setText('modal-title', data.title);
  setText('modal-body',  data.body);
  document.getElementById('modal-score-wrap').classList.add('hidden');
  document.getElementById('modal-layer').classList.add('visible');
}

// ── SKILLS ────────────────────────────────────────────────────────────────────
function gainSkill(skill, amount) {
  G.skills[skill] = Math.min(1, (G.skills[skill] || 0) + amount);
  const el = document.getElementById(`skill-${skill}`);
  if (el) el.style.width = (G.skills[skill] * 100) + '%';
}

// ── BIND ALL UI ───────────────────────────────────────────────────────────────
function bindAll() {
  // Action delegation
  document.addEventListener('click', e => {
    const btn = e.target.closest('[data-action]');
    if (btn) handleAction(btn.dataset.action);
    const close = e.target.closest('[data-close]');
    if (close) closePanel(close.dataset.close);
  });

  // Tool tray
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tool-btn').forEach(b=>b.classList.remove('active'));
      btn.classList.add('active');
      G.activeTool = btn.dataset.tool;
      if (btn.dataset.tool === 'notebook') {
        document.getElementById('field-notebook').classList.toggle('visible');
      }
    });
  });

  bindKeyboard();
}

function handleAction(action) {
  switch(action) {
    case 'new-survey':      switchScreen('game'); break;
    case 'open-catalog':    switchScreen('catalog'); break;
    case 'open-reference':  switchScreen('reference'); break;
    case 'back-to-menu':    switchScreen('menu'); break;
    case 'export-catalog':  exportCatalog(); break;
    case 'catalog-find':    openCatalogForm(); break;
    case 'photograph-find':
      if (G.activeFind) {
        G.activeFind.artifact.photographed = true;
        gainSkill('survey', 0.008);
      }
      break;
    case 'pass-find':       closePanel('find-popup'); break;
    case 'submit-catalog':  submitCatalogForm(); break;
    case 'cancel-catalog':  closePanel('catalog-form'); break;
    case 'save-notebook':   gainSkill('survey',0.005); closePanel('field-notebook'); break;
    case 'close-modal':     closePanel('modal-layer'); break;
  }
}

function closePanel(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove('visible');
  if (id === 'find-popup') el.style.display = 'none';
}

function closeAllPanels() {
  ['find-popup','catalog-form','field-notebook','modal-layer'].forEach(closePanel);
}

// ── CATALOG SCREEN ────────────────────────────────────────────────────────────
function renderCatalogScreen() {
  const list = document.getElementById('catalog-list');
  const empty = document.getElementById('catalog-empty');
  const entries = [...(G.catalog?.entries||[]), ...SAMPLE_ENTRIES];
  if (!entries.length) { list.innerHTML=''; empty.style.display='block'; return; }
  empty.style.display='none';
  list.innerHTML = entries.map(e => `
    <div class="cat-entry">
      <div class="cat-id">${e.find_id}</div>
      <div>
        <div class="cat-type">${e.typology || 'Unidentified Lithic'}</div>
        <div class="cat-meta">
          ${e.provenience?.grid_cell || e.grid_cell || '—'} &nbsp;·&nbsp;
          ${e.material?.type || e.material || '—'} &nbsp;·&nbsp;
          ${e.measurements_mm?.length || e.length_mm || '?'}mm long<br>
          ${e.cultural_attribution || '—'} &nbsp;·&nbsp;
          ${new Date(e.timestamp).toLocaleDateString()}
        </div>
      </div>
      ${e.curator_review ? `<div class="cat-score">${e.curator_review.score}<small>/ 100</small></div>` : '<div></div>'}
    </div>
  `).join('');
}

// ── REFERENCE SCREEN ──────────────────────────────────────────────────────────
function renderReferenceScreen() {
  document.getElementById('reference-content').innerHTML = REFERENCES.map(sec => `
    <div class="ref-sec">
      <div class="ref-sec-title">${sec.section}</div>
      ${sec.entries.map(e => `
        <div class="ref-e">
          <div class="ref-e-title">${e.title}</div>
          <div class="ref-e-desc">${e.description}</div>
          <div class="ref-e-meta">
            ${e.organization} &nbsp;·&nbsp; ${e.type}
            ${e.url ? `&nbsp;·&nbsp; <a href="${e.url}" target="_blank" rel="noopener">${e.url}</a>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  `).join('');
}

// ── EXPORT ────────────────────────────────────────────────────────────────────
function exportCatalog() {
  if (!G.catalog) return;
  const blob = new Blob([G.catalog.exportJSON()], {type:'application/json'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `noah-catalog-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}

// ── HELPERS ───────────────────────────────────────────────────────────────────
const setText    = (id, v) => { const el=document.getElementById(id); if(el) el.textContent=v; };
const setAttr    = (id, a, v) => { const el=document.getElementById(id); if(el) el.setAttribute(a,v); };
