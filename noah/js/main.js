/**
 * NOAH — Main Game Controller
 * Orchestrates screens, terrain rendering, player input, and UI.
 */

import { TerrainGenerator, ArtifactSpawner, EnvironmentSim, IDAssistant } from './engine.js';
import { CatalogStore, SAMPLE_ENTRIES } from './catalog.js';
import { ARTIFACT_TYPES, REFERENCES, ETHICS_PROMPTS, TERRAIN_TYPES } from './data.js';

// ── CONSTANTS ─────────────────────────────────────────────────────────────────
const CELL_W = 60;   // Pixels per grid cell
const CELL_H = 60;
const GRID_COLS = 16;
const GRID_ROWS = 12;

// Terrain color palette (earth tones only)
const TERRAIN_COLORS = {
  gravel_bar:    { base: '#a09070', accent: '#bdb090', label: '#7a6848' },
  low_terrace:   { base: '#6a7a4a', accent: '#7a8a5a', label: '#4a5a3a' },
  high_terrace:  { base: '#5a6a3a', accent: '#6a7a4a', label: '#3a4a2a' },
  cutbank:       { base: '#8a6040', accent: '#aa7850', label: '#6a4830' },
  plowed_field:  { base: '#6a4a30', accent: '#7a5a3a', label: '#4a3020' },
  oxbow:         { base: '#3a5a6a', accent: '#4a6a7a', label: '#2a4a5a' }
};

// ── GAME STATE ─────────────────────────────────────────────────────────────────
let state = {
  screen: 'loading',
  canvas: null, ctx: null,
  W: 0, H: 0,
  terrain: null,
  riverMeander: null,
  artifacts: new Map(),   // cellId → artifact[]
  catalog: null,
  env: null,
  skills: { survey: 0.12, id: 0, geology: 0 },
  player: { col: Math.floor(GRID_COLS / 2), row: Math.floor(GRID_ROWS / 2) },
  activeTool: 'scan',
  surveyed: new Set(),
  glints: [],             // Active glint indicators on canvas
  activeFind: null,       // Currently highlighted artifact
  seed: Date.now(),
  animFrame: null,
  keys: new Set()
};

// ── INIT ──────────────────────────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  initCanvas();
  runLoadingSequence();
  bindMenuButtons();
  bindToolButtons();
  bindPanelCloseButtons();
  bindCatalogActions();
  bindKeyboard();
});

function initCanvas() {
  state.canvas = document.getElementById('game-canvas');
  state.ctx = state.canvas.getContext('2d');
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);
  state.canvas.addEventListener('click', onCanvasClick);
  state.canvas.addEventListener('mousemove', onCanvasHover);
}

function resizeCanvas() {
  state.W = state.canvas.width = state.canvas.offsetWidth;
  state.H = state.canvas.height = state.canvas.offsetHeight;
}

// ── LOADING SEQUENCE ──────────────────────────────────────────────────────────
function runLoadingSequence() {
  const bar = document.getElementById('loading-bar');
  const status = document.getElementById('loading-status');
  const steps = [
    [10, 'Initializing terrain engine…'],
    [25, 'Generating Arkansas River geomorphology…'],
    [45, 'Placing lithic material sources…'],
    [60, 'Distributing artifact probability fields…'],
    [75, 'Loading typology reference data…'],
    [88, 'Building survey grid…'],
    [100, 'Survey ready.']
  ];

  let i = 0;
  const tick = () => {
    if (i >= steps.length) {
      setTimeout(() => switchScreen('menu'), 400);
      return;
    }
    const [pct, msg] = steps[i++];
    bar.style.width = pct + '%';
    status.textContent = msg;
    setTimeout(tick, 280 + Math.random() * 200);
  };
  setTimeout(tick, 300);
}

// ── SCREEN MANAGEMENT ─────────────────────────────────────────────────────────
function switchScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
  const target = document.getElementById(`screen-${name}`);
  if (target) target.classList.add('active');
  state.screen = name;

  if (name === 'game') {
    startSurvey();
  } else if (name === 'catalog') {
    renderCatalogScreen();
  } else if (name === 'reference') {
    renderReferenceScreen();
  }
}

// ── MENU BINDINGS ─────────────────────────────────────────────────────────────
function bindMenuButtons() {
  document.querySelectorAll('[data-action]').forEach(el => {
    el.addEventListener('click', handleAction);
  });
}

function handleAction(e) {
  const action = e.currentTarget.dataset.action;
  switch (action) {
    case 'new-survey':     switchScreen('game'); break;
    case 'open-catalog':   switchScreen('catalog'); break;
    case 'open-reference': switchScreen('reference'); break;
    case 'back-to-menu':   switchScreen('menu'); break;
    case 'export-catalog': exportCatalog(); break;
    case 'catalog-find':   openCatalogForm(); break;
    case 'photograph-find': photographFind(); break;
    case 'pass-find':      closePanel('find-popup'); break;
    case 'submit-catalog': submitCatalogForm(); break;
    case 'cancel-catalog': closePanel('catalog-form'); break;
    case 'save-notebook':  saveNotebook(); break;
    case 'ethics-ok':      closePanel('ethics-modal'); break;
  }
}

// ── TOOL BINDINGS ─────────────────────────────────────────────────────────────
function bindToolButtons() {
  document.querySelectorAll('.tool-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tool-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const tool = btn.dataset.tool;
      state.activeTool = tool;
      if (tool === 'notebook') openPanel('field-notebook');
    });
  });
}

// ── PANEL MANAGEMENT ─────────────────────────────────────────────────────────
function bindPanelCloseButtons() {
  document.querySelectorAll('.panel-close').forEach(btn => {
    btn.addEventListener('click', () => closePanel(btn.dataset.close));
  });
}

function openPanel(id) {
  document.getElementById(id)?.classList.remove('hidden');
}

function closePanel(id) {
  document.getElementById(id)?.classList.add('hidden');
}

// ── SURVEY START ──────────────────────────────────────────────────────────────
function startSurvey() {
  state.seed = Date.now();
  const gen = new TerrainGenerator(state.seed);
  const { terrain, riverMeander } = gen.generate(GRID_COLS, GRID_ROWS);
  state.terrain = terrain;
  state.riverMeander = riverMeander;

  state.env = new EnvironmentSim(state.seed);
  state.catalog = new CatalogStore();
  state.artifacts = new Map();
  state.surveyed = new Set();
  state.glints = [];
  state.activeFind = null;

  // Pre-generate artifacts for all cells (hidden until discovered)
  const spawner = new ArtifactSpawner(state.seed);
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      const terrainType = state.terrain[row][col];
      const conditions = state.env.visibilityConditions;
      const arts = spawner.spawnForCell(terrainType, conditions);
      if (arts.length > 0) {
        state.artifacts.set(`${col},${row}`, arts);
      }
    }
  }

  updateHUD();
  cancelAnimationFrame(state.animFrame);
  gameLoop();
}

// ── GAME LOOP ─────────────────────────────────────────────────────────────────
function gameLoop() {
  if (state.screen !== 'game') return;
  handleInput();
  state.env.advanceTime(0.5); // 30 seconds per frame (fast-forward for playability)
  updateHUD();
  render();
  state.animFrame = requestAnimationFrame(gameLoop);
}

// ── INPUT ─────────────────────────────────────────────────────────────────────
function bindKeyboard() {
  window.addEventListener('keydown', e => {
    state.keys.add(e.key);
    // Hotkeys for tools
    const toolMap = { s:'scan', l:'lens', n:'notebook', c:'camera', g:'gps' };
    if (toolMap[e.key.toLowerCase()]) {
      document.querySelector(`[data-tool="${toolMap[e.key.toLowerCase()]}"]`)?.click();
    }
  });
  window.addEventListener('keyup', e => state.keys.delete(e.key));
}

let moveThrottle = 0;
function handleInput() {
  moveThrottle++;
  if (moveThrottle < 12) return; // Throttle to ~5 moves/sec at 60fps
  moveThrottle = 0;

  const { keys, player } = state;
  let moved = false;
  if ((keys.has('ArrowUp')    || keys.has('w') || keys.has('W')) && player.row > 0)           { player.row--; moved = true; }
  if ((keys.has('ArrowDown')  || keys.has('s') || keys.has('S')) && player.row < GRID_ROWS-1) { player.row++; moved = true; }
  if ((keys.has('ArrowLeft')  || keys.has('a') || keys.has('A')) && player.col > 0)           { player.col--; moved = true; }
  if ((keys.has('ArrowRight') || keys.has('d') || keys.has('D')) && player.col < GRID_COLS-1) { player.col++; moved = true; }

  if (moved) {
    surveyCurrentCell();
  }
}

// ── SURVEYING ─────────────────────────────────────────────────────────────────
function surveyCurrentCell() {
  const { col, row } = state.player;
  const key = `${col},${row}`;
  state.surveyed.add(key);

  // Check for visible artifacts
  const arts = state.artifacts.get(key) || [];
  const conditions = state.env.visibilityConditions;

  // Sun angle detection bonus
  const sunBonus = conditions.sun === 'sun_low' ? 0.25 : conditions.sun === 'sun_mid' ? 0.1 : 0;
  const skillBonus = state.skills.survey * 0.3;

  for (const art of arts) {
    if (art.discovered) continue;
    const detectionThreshold = 0.35 - sunBonus - skillBonus;
    if (art.visibility > detectionThreshold || Math.random() < 0.08) {
      art.discovered = true;
      triggerFindAlert(art, col, row);
      gainSkill('survey', 0.015);
    }
  }
}

function triggerFindAlert(artifact, col, row) {
  state.activeFind = { artifact, col, row };
  showFindPopup(artifact, col, row);

  // Maybe show an ethics prompt
  const arts = state.artifacts.get(`${col},${row}`) || [];
  const discoveredCount = arts.filter(a => a.discovered).length;
  if (discoveredCount >= 3) {
    showEthicsPrompt('dense_scatter');
  }
}

// ── FIND POPUP ─────────────────────────────────────────────────────────────────
function showFindPopup(artifact, col, row) {
  document.getElementById('find-popup-title').textContent = '◈ Possible Surface Find';

  // Cue based on conditions
  const sun = state.env.sunAngle;
  const cues = {
    sun_low: 'Edge shine at low angle',
    sun_mid: 'Color contrast vs. matrix',
    sun_high: 'Pattern break in gravel'
  };
  document.getElementById('meta-cue').textContent = cues[sun] || 'Visual contrast';
  document.getElementById('meta-material').textContent = artifact.material;
  document.getElementById('meta-size').textContent = `~${Math.round(artifact.length)}mm`;
  document.getElementById('meta-context').textContent = TERRAIN_TYPES[state.terrain[row][col]]?.label || '—';

  // ID suggestions
  const assistant = new IDAssistant(state.skills.id);
  const suggestions = assistant.suggest(artifact);
  const suggestEl = document.getElementById('id-suggestions');
  suggestEl.innerHTML = suggestions.map(s => `
    <div class="id-suggestion">
      <span class="id-confidence">${Math.round(s.confidence * 100)}%</span>
      <div>
        <div class="id-type">${s.type}</div>
        <div class="id-reasoning">${s.reasoning}</div>
      </div>
    </div>
  `).join('');

  // Visual placeholder based on category
  const icons = { projectile_point: '🏹', debitage: '🪨', core: '🪨', preform: '🪨', knife: '🔪' };
  document.getElementById('find-image-placeholder').textContent = icons[artifact.category] || '◈';

  openPanel('find-popup');
}

function openCatalogForm() {
  if (!state.activeFind) return;
  const { artifact, col, row } = state.activeFind;

  // Pre-fill form
  document.getElementById('cf-id').value = 'Auto-assigned on submit';
  document.getElementById('cf-datetime').value = new Date().toLocaleString();
  document.getElementById('cf-lat').value = (36.72 + row * 0.001).toFixed(4);
  document.getElementById('cf-lon').value = (-97.09 + col * 0.001).toFixed(4);
  document.getElementById('cf-grid').value = `${String.fromCharCode(65 + col)}-${String(row + 1).padStart(2,'0')}`;
  document.getElementById('cf-length').value = artifact.length;
  document.getElementById('cf-width').value = artifact.width;
  document.getElementById('cf-thickness').value = artifact.thickness;
  document.getElementById('cf-cortex').value = artifact.cortex;
  document.getElementById('cf-material').value = artifact.material;
  document.getElementById('cf-patina').value = artifact.patina;
  document.getElementById('cf-condition').value = artifact.condition;

  closePanel('find-popup');
  openPanel('catalog-form');
}

function photographFind() {
  if (!state.activeFind) return;
  state.activeFind.artifact.photographed = true;
  gainSkill('survey', 0.01);
  // Visual feedback
  const popup = document.getElementById('find-popup');
  popup.style.outline = '2px solid #c9a97a';
  setTimeout(() => popup.style.outline = '', 600);
}

function submitCatalogForm() {
  if (!state.catalog || !state.activeFind) return;

  const formData = {
    lat:       document.getElementById('cf-lat').value,
    lon:       document.getElementById('cf-lon').value,
    grid:      document.getElementById('cf-grid').value,
    typology:  document.getElementById('cf-typology').value,
    material:  document.getElementById('cf-material').value,
    condition: document.getElementById('cf-condition').value,
    patina:    document.getElementById('cf-patina').value,
    cortex:    document.getElementById('cf-cortex').value,
    length:    document.getElementById('cf-length').value,
    width:     document.getElementById('cf-width').value,
    thickness: document.getElementById('cf-thickness').value,
    site:      document.getElementById('cf-site').value,
    notes:     document.getElementById('cf-notes').value,
    culture:   document.getElementById('cf-culture').value,
    photo:     document.getElementById('cf-photo').value
  };

  const entry = state.catalog.addEntry(formData, state.activeFind.artifact);
  entry.curator_review = state.catalog.generateCuratorFeedback(entry);
  state.activeFind.artifact.cataloged = true;

  gainSkill('id', 0.03);
  gainSkill('survey', 0.01);

  closePanel('catalog-form');
  showCuratorFeedback(entry.curator_review);
}

function showCuratorFeedback(review) {
  const modal = document.getElementById('ethics-modal');
  document.getElementById('ethics-title').textContent = `Catalog Entry — Score: ${review.score}/100`;
  document.getElementById('ethics-body').innerHTML = review.feedback.join('<br>');
  openPanel('ethics-modal');
}

function saveNotebook() {
  gainSkill('survey', 0.005);
  closePanel('field-notebook');
}

function showEthicsPrompt(trigger) {
  const prompt = ETHICS_PROMPTS.find(p => p.trigger === trigger);
  if (!prompt) return;
  document.getElementById('ethics-title').textContent = prompt.title;
  document.getElementById('ethics-body').textContent = prompt.body;
  openPanel('ethics-modal');
}

// ── SKILLS ────────────────────────────────────────────────────────────────────
function gainSkill(skill, amount) {
  state.skills[skill] = Math.min(1, state.skills[skill] + amount);
  document.getElementById(`skill-${skill}`)?.style.setProperty('width', (state.skills[skill] * 100) + '%');
}

// ── HUD UPDATE ─────────────────────────────────────────────────────────────────
function updateHUD() {
  if (state.screen !== 'game' || !state.env) return;
  const { col, row } = state.player;
  document.getElementById('hud-coords').textContent =
    `${(36.72 + row * 0.001).toFixed(4)}°N ${(97.09 - col * 0.001).toFixed(4)}°W`;
  document.getElementById('hud-clock').textContent = state.env.timeLabel;
  document.getElementById('hud-conditions').textContent = state.env.conditionsLabel;
  document.getElementById('hud-grid-id').textContent =
    `${String.fromCharCode(65 + col)}-${String(row + 1).padStart(2, '0')}`;
}

// ── CANVAS INPUT ──────────────────────────────────────────────────────────────
function onCanvasClick(e) {
  const rect = state.canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const col = Math.floor(x / CELL_W);
  const row = Math.floor(y / CELL_H);
  if (col >= 0 && col < GRID_COLS && row >= 0 && row < GRID_ROWS) {
    state.player.col = col;
    state.player.row = row;
    surveyCurrentCell();
  }
}

function onCanvasHover(e) {
  const rect = state.canvas.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const col = Math.floor(x / CELL_W);
  const row = Math.floor(y / CELL_H);
  // Could show tooltip here
}

// ── RENDERER ──────────────────────────────────────────────────────────────────
function render() {
  const { ctx, W, H, terrain, player, surveyed, artifacts, env } = state;
  ctx.clearRect(0, 0, W, H);

  if (!terrain) return;

  // Draw terrain cells
  for (let row = 0; row < GRID_ROWS; row++) {
    for (let col = 0; col < GRID_COLS; col++) {
      drawCell(col, row);
    }
  }

  // Draw survey overlay
  drawSurveyOverlay();

  // Draw artifact glints
  drawArtifactGlints();

  // Draw player marker
  drawPlayer();
}

function drawCell(col, row) {
  const { ctx, terrain, surveyed } = state;
  const terrainType = terrain[row][col];
  const colors = TERRAIN_COLORS[terrainType] || TERRAIN_COLORS['high_terrace'];
  const x = col * CELL_W, y = row * CELL_H;
  const isSurveyed = surveyed.has(`${col},${row}`);

  // Base fill
  ctx.fillStyle = colors.base;
  ctx.fillRect(x, y, CELL_W, CELL_H);

  // Texture dots (simulate gravel/soil texture)
  if (terrainType === 'gravel_bar') {
    ctx.fillStyle = colors.accent;
    for (let i = 0; i < 8; i++) {
      const dx = ((col * 13 + i * 7) % CELL_W);
      const dy = ((row * 17 + i * 11) % CELL_H);
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // River shimmer for water adjacent
  if (terrainType === 'oxbow') {
    const grad = ctx.createLinearGradient(x, y, x + CELL_W, y + CELL_H);
    grad.addColorStop(0, '#3a5a6a');
    grad.addColorStop(0.5, '#5a8a9a');
    grad.addColorStop(1, '#3a5a6a');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, CELL_W, CELL_H);
  }

  // Surveyed overlay (lightens cell)
  if (isSurveyed) {
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    ctx.fillRect(x, y, CELL_W, CELL_H);
  }

  // Grid lines
  ctx.strokeStyle = 'rgba(0,0,0,0.15)';
  ctx.lineWidth = 0.5;
  ctx.strokeRect(x, y, CELL_W, CELL_H);

  // Grid ID label (faint)
  if (CELL_W > 40) {
    ctx.font = '7px Share Tech Mono, monospace';
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.textAlign = 'left';
    ctx.fillText(`${String.fromCharCode(65 + col)}${row + 1}`, x + 3, y + 10);
  }
}

function drawSurveyOverlay() {
  const { ctx, surveyed } = state;
  for (const key of surveyed) {
    const [col, row] = key.split(',').map(Number);
    ctx.strokeStyle = 'rgba(201,169,122,0.3)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(col * CELL_W + 1, row * CELL_H + 1, CELL_W - 2, CELL_H - 2);
  }
}

function drawArtifactGlints() {
  const { ctx, artifacts, env } = state;
  const sunMod = env?.sunAngle === 'sun_low' ? 1.4 : env?.sunAngle === 'sun_mid' ? 1.0 : 0.6;

  for (const [key, arts] of artifacts.entries()) {
    const [col, row] = key.split(',').map(Number);
    for (const art of arts) {
      if (!art.discovered) continue;
      if (art.cataloged) continue;

      const x = col * CELL_W + art.xPct * CELL_W;
      const y = row * CELL_H + art.yPct * CELL_H;
      const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 600);

      // Glint dot
      ctx.save();
      ctx.globalAlpha = (0.5 + 0.4 * pulse) * sunMod;
      ctx.fillStyle = '#c9a97a';
      ctx.shadowColor = '#c9a97a';
      ctx.shadowBlur = 6;
      ctx.beginPath();
      ctx.arc(x, y, 3 + pulse, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Expanding ring
      ctx.save();
      ctx.globalAlpha = (1 - pulse) * 0.4;
      ctx.strokeStyle = '#c9a97a';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(x, y, (3 + pulse) * 2.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }
}

function drawPlayer() {
  const { ctx, player } = state;
  const x = player.col * CELL_W + CELL_W / 2;
  const y = player.row * CELL_H + CELL_H / 2;

  // Shadow
  ctx.save();
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 10, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Survey radius indicator
  ctx.save();
  ctx.globalAlpha = 0.1;
  ctx.strokeStyle = '#c9a97a';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.arc(x, y, CELL_W * 1.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Player marker (field surveyor icon)
  ctx.save();
  ctx.fillStyle = '#e8dcc8';
  ctx.strokeStyle = '#5c4433';
  ctx.lineWidth = 2;
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 8;

  // Body circle
  ctx.beginPath();
  ctx.arc(x, y - 2, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Feet/base
  ctx.fillStyle = '#5c4433';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 7, 4, 0, 0, Math.PI * 2);
  ctx.fill();

  // Tiny compass icon on body
  ctx.fillStyle = '#a07850';
  ctx.font = '10px serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('◈', x, y - 2);

  ctx.restore();
}

// ── CATALOG SCREEN ────────────────────────────────────────────────────────────
function renderCatalogScreen() {
  const list = document.getElementById('catalog-list');
  const empty = document.getElementById('catalog-empty');

  const entries = [
    ...(state.catalog?.entries || []),
    ...SAMPLE_ENTRIES
  ];

  if (entries.length === 0) {
    list.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  list.innerHTML = entries.map(e => `
    <div class="catalog-entry">
      <div class="catalog-entry-id">${e.find_id}</div>
      <div>
        <div class="catalog-entry-type">${e.typology || 'Unidentified Lithic'}</div>
        <div class="catalog-entry-meta">
          ${e.provenience?.grid_cell || e.grid_cell || '—'} &nbsp;·&nbsp;
          ${e.material?.type || e.material || '—'} &nbsp;·&nbsp;
          ${e.measurements_mm?.length || e.length_mm || '?'}mm ×
          ${e.measurements_mm?.width || e.width_mm || '?'}mm<br>
          ${e.cultural_attribution || '—'}<br>
          ${new Date(e.timestamp).toLocaleDateString()}
        </div>
        ${e.curator_review ? `<div style="margin-top:6px;font-family:monospace;font-size:10px;color:#7a6048">
          Score: ${e.curator_review.score}/100
        </div>` : ''}
      </div>
      <span class="catalog-entry-badge">${e.material?.condition || e.condition || '—'}</span>
    </div>
  `).join('');
}

// ── REFERENCE SCREEN ──────────────────────────────────────────────────────────
function renderReferenceScreen() {
  const content = document.getElementById('reference-content');
  content.innerHTML = REFERENCES.map(section => `
    <div class="ref-section">
      <h3>${section.section}</h3>
      ${section.entries.map(entry => `
        <div class="ref-entry">
          <h4>${entry.title}</h4>
          <p>${entry.description}</p>
          <div class="ref-meta">
            ${entry.organization} &nbsp;·&nbsp; ${entry.type}
            ${entry.url ? `&nbsp;·&nbsp; <a href="${entry.url}" target="_blank" rel="noopener" style="color:#a07850">${entry.url}</a>` : ''}
          </div>
        </div>
      `).join('')}
    </div>
  `).join('');
}

// ── EXPORT ────────────────────────────────────────────────────────────────────
function exportCatalog() {
  if (!state.catalog) return;
  const json = state.catalog.exportJSON();
  const blob = new Blob([json], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `noah-catalog-${new Date().toISOString().slice(0,10)}.json`;
  a.click();
}
