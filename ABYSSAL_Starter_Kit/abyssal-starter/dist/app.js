import {
  createMission,
  advance,
  retrySector,
  sectors,
  objective,
  clamp,
} from './mission.js';
import { project } from './optics.js';
import { createCanvasView } from './canvas-view.js';
import { createAudio } from './audio.js';

const getElement = (id) => document.getElementById(id);
const viewHost = getElement('view');
const dialog = getElement('overlay');
const audio = createAudio();
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const pressed = new Set();
const keyMap = {
  ArrowLeft: 'left',
  KeyQ: 'left',
  KeyA: 'left',
  ArrowRight: 'right',
  KeyD: 'right',
  ArrowUp: 'up',
  KeyZ: 'up',
  KeyW: 'up',
  ArrowDown: 'down',
  KeyS: 'down',
  Space: 'boost',
  KeyE: 'sonar',
};
const storageKey = 'abyssal-record-v1';
let screen = 'home',
  run,
  view,
  sonar = false,
  previous = 0,
  eventUntil = 0,
  lastUI = 0,
  dialogCancel;
let record = 0,
  load;
try {
  record = Math.max(0, Number(localStorage.getItem(storageKey)) || 0);
} catch {}

function updateRecord() {
  getElement('best').textContent = record
    ? 'RECORD LOCAL / ' + record.toLocaleString('fr-FR') + ' PTS'
    : '';
}
updateRecord();

function setScreen(next) {
  screen = next;
  document.body.dataset.screen = next;
  for (const id of ['welcome', 'route', 'foot'])
    getElement(id).hidden = next !== 'home';
  for (const id of ['hud', 'pause'])
    getElement(id).hidden = next !== 'game';
  if (next === 'home') window.scrollTo(0, 0);
}

function showDialog(tag, title, body, primary, alternate, cancel) {
  getElement('dialog-tag').textContent = tag;
  getElement('dialog-title').textContent = title;
  getElement('dialog-body').innerHTML = body;
  dialogCancel = cancel;
  for (const [id, action] of [
    ['dialog-main', primary],
    ['dialog-alt', alternate],
  ]) {
    const button = getElement(id);
    button.textContent = action[0];
    button.onclick = () => {
      dialog.close();
      action[1]();
    };
  }
  if (!dialog.open) dialog.showModal();
  getElement('dialog-main').focus();
}

dialog.addEventListener('cancel', (event) => {
  event.preventDefault();
  dialog.close();
  dialogCancel?.();
});

function clearInput() {
  pressed.clear();
  sonar = false;
}

function returnHome() {
  clearInput();
  audio.drive(false, false);
  setScreen('home');
  if (view) {
    viewHost.firstElementChild.hidden = true;
  }
  updateRecord();
  getElement('launch').focus();
}

function useView(renderer) {
  view?.dispose();
  view = renderer;
  getElement('render-mode').textContent = view.name;
  viewHost.firstElementChild.hidden = screen === 'home';
  if (run && screen === 'game') view.draw(run, reduced.matches);
}

function ensureView() {
  if (view) {
    viewHost.firstElementChild.hidden = false;
    view.resize();
    return;
  }
  useView(createCanvasView(viewHost));
  load ??= import('./webgl-view.js')
    .then((module) =>
      module.createWebGLView(viewHost, () => {
        useView(createCanvasView(viewHost));
        announce('RELAIS VIDÉO · MODE CANVAS');
      }),
    )
    .then(useView)
    .catch((error) => console.info('Mode Canvas', error.message));
}

function start() {
  if (dialog.open) dialog.close();
  run = createMission();
  setScreen('game');
  ensureView();
  beginSector();
}

function beginSector() {
  clearInput();
  previous = performance.now();
  audio.drive(true, false);
  lastUI = 0;
  updateHud();
  announce(
    'SECTEUR ' + String(run.index + 1).padStart(2, '0') + ' · DESCENTE',
  );
  getElement('pause').focus({ preventScroll: true });
}

function retry() {
  retrySector(run);
  beginSector();
}

function announce(message) {
  getElement('event').textContent = message;
  eventUntil = performance.now() + 2300;
}

function pause() {
  if (screen !== 'game' || !run || run.status !== 'playing' || dialog.open)
    return;
  clearInput();
  audio.drive(false, false);
  showDialog(
    'MANTA / TRAJECTOIRE SUSPENDUE',
    'En pause.',
    '<p>Le MANTA maintient sa position. L’oxygène et le ' +
      'chronomètre sont en pause.</p>',
    ['Reprendre', resume],
    ['Quitter la plongée', returnHome],
    resume,
  );
}
function resume() {
  clearInput();
  previous = performance.now();
  audio.drive(true, false);
  getElement('pause').focus({ preventScroll: true });
}

getElement('launch').addEventListener('click', start);
getElement('pause').addEventListener('click', pause);
getElement('home').addEventListener('click', () => {
  if (screen === 'game') pause();
  else getElement('launch').focus();
});
getElement('help').addEventListener('click', () => {
  showDialog(
    '07–B / BRIEFING',
    'Ordres de plongée.',
    '<ul><li>Pilote avec les flèches, ZQSD, WASD ou les ' +
      'commandes tactiles. Le MANTA avance ' +
      'automatiquement.</li><li>Aligne le vaisseau sur le losange ' +
      'vert. Récupère un fragment par secteur, puis traverse le ' +
      'sas final.</li><li><b>E</b> lance le sonar. Maintiens ' +
      '<b>Espace</b> pour accélérer. Les deux puisent dans la ' +
      'même batterie.</li><li>Évite les mines orange. Les ' +
      'capsules bleues restaurent l’oxygène. Un échec renvoie au ' +
      'début du secteur.</li></ul>',
    ['Plonger', start],
    ['Retour', () => {}],
    () => {},
  );
});
getElement('sound').addEventListener('click', async () => {
  const button = getElement('sound');
  try {
    const enabled = await audio.toggle();
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute(
      'aria-label',
      enabled ? 'Couper le son' : 'Activer le son',
    );
    audio.drive(screen === 'game' && !dialog.open, run?.boost);
    audio.cue('sonar');
  } catch {
    button.disabled = true;
    button.setAttribute('aria-label', 'Son indisponible');
  }
});

function keyDown(code) {
  const action = keyMap[code];
  if (action === 'sonar' && !pressed.has(code)) sonar = true;
  pressed.add(code);
}
function isPressed(action) {
  for (const code of pressed) if (keyMap[code] === action) return true;
  return false;
}
window.addEventListener('keydown', (event) => {
  if (
    screen !== 'game' ||
    dialog.open ||
    event.altKey ||
    event.metaKey ||
    event.ctrlKey
  )
    return;
  if (event.code === 'Escape') {
    event.preventDefault();
    pause();
    return;
  }
  if (!keyMap[event.code]) return;
  event.preventDefault();
  keyDown(event.code);
});
window.addEventListener('keyup', (event) => pressed.delete(event.code));
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause();
});
window.addEventListener('resize', () => view?.resize());

for (const button of getElement('touch').querySelectorAll('button')) {
  const { key } = button.dataset;
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    keyDown(key);
  });
  for (const event of [
    'pointerup',
    'pointercancel',
    'lostpointercapture',
  ]) {
    button.addEventListener(event, () => pressed.delete(key));
  }
  button.addEventListener('click', (event) => {
    if (event.detail === 0 && key === 'KeyE') sonar = true;
  });
}

const messages = {
  sonar: 'IMPULSION SONAR',
  low: 'SONAR EN RECHARGE',
  core: 'FRAGMENT À BORD',
  air: 'OXYGÈNE RESTAURÉ',
  hit: 'IMPACT SUR LA COQUE',
  exit: 'SAS FRANCHI',
  sector: 'POINT DE REPRISE ATTEINT',
};
const failures = {
  hull: [
    'Coque rompue.',
    'Le MANTA a subi trop d’impacts. Anticipe les mines orange avec le sonar.',
  ],
  oxygen: [
    'Réserve épuisée.',
    'Les capsules bleues redonnent de l’oxygène. Le boost ' +
      'accélère aussi sa consommation.',
  ],
  missed: [
    'Fragment perdu.',
    'Vise le losange vert et traverse-le au passage. Le sonar ' +
      'aide à le repérer plus loin.',
  ],
  extraction: [
    'Sas manqué.',
    'Après le troisième fragment, rejoins le cercle vert avant la fin du secteur.',
  ],
};

function conclude() {
  clearInput();
  audio.drive(false, false);
  if (run.status === 'won') {
    audio.cue('won');
    const best = run.score > record;
    record = Math.max(run.score, record);
    try {
      localStorage.setItem(storageKey, String(record));
    } catch {}
    showDialog(
      best ? 'EXTRACTION / NOUVEAU RECORD' : 'EXTRACTION / TERMINÉE',
      'Signal sauvé.',
      '<p>Les trois fragments de la cité ont rejoint la surface.</p><div class="stats">' +
        '<div>SCORE<b>' +
        run.score +
        '</b></div><div>TEMPS<b>' +
        Math.round(run.elapsed) +
        ' s</b></div><div>IMPACTS<b>' +
        run.totalHits +
        '</b></div></div>',
      ['Nouvelle plongée', start],
      ['Accueil', returnHome],
      returnHome,
    );
  } else {
    const [title, message] = failures[run.status];
    showDialog(
      'SIGNAL INTERROMPU / SECTEUR ' + (run.index + 1),
      title,
      '<p>' + message + '</p>',
      ['Reprendre le secteur', retry],
      ['Accueil', returnHome],
      returnHome,
    );
  }
}

function updateHud() {
  const sector = sectors[run.index];
  getElement('sector').textContent =
    'SECTEUR 0' + (run.index + 1) + ' / 03';
  getElement('stage-name').textContent = sector.name;
  getElement('stage-note').textContent = run.core
    ? run.index === 2
      ? 'Traverse le sas d’extraction'
      : 'Fragment sécurisé · poursuis la descente'
    : sector.note;
  for (const id of ['hull', 'oxygen', 'battery']) {
    const value = Math.ceil(run[id]);
    getElement(id).value = value;
    getElement(id + '-value').textContent = value + '%';
  }
  getElement('fragment-count').textContent =
    'FRAGMENTS ' +
    Math.min(3, run.fragments + Number(run.core && run.status !== 'won')) +
    ' / 3';
  getElement('journey').value =
    ((run.index + Math.min(1, run.z / sector.length)) * 100) / 3;
  getElement('distance').textContent =
    Math.max(0, Math.ceil(sector.length - run.z)) + ' M';
}

function drawTarget() {
  const item = objective(run);
  if (!item) {
    getElement('target').hidden = true;
    getElement('radar-dot').hidden = true;
    return;
  }
  const depth = item.z - run.z;
  const range = run.sonar > 0 ? 118 : 57;
  getElement('target').hidden = depth > range;
  getElement('radar-dot').hidden = false;
  getElement('radar-dot').setAttribute(
    'cx',
    50 + clamp((item.x - run.x) * 4.6, -32, 32),
  );
  getElement('radar-dot').setAttribute(
    'cy',
    50 -
      clamp((item.y - run.y) * 5.8 + Math.min(14, depth * 0.19), -22, 36),
  );
  if (depth > range) return;
  const target = project(
    item.x,
    item.y,
    depth,
    viewHost.clientWidth,
    viewHost.clientHeight,
  );
  const widget = getElement('target');
  widget.style.left = clamp(target.x, 36, viewHost.clientWidth - 36) + 'px';
  widget.style.top =
    clamp(
      target.y,
      Math.min(140, viewHost.clientHeight * 0.3),
      viewHost.clientHeight - 65,
    ) + 'px';
  getElement('target-icon').textContent = item.kind === 'exit' ? '◎' : '◇';
  const dx = item.x - run.x,
    dy = item.y - run.y;
  const direction =
    (Math.abs(dx) > 0.46 ? (dx > 0 ? '→' : '←') : '') +
    (Math.abs(dy) > 0.46 ? (dy > 0 ? '↑' : '↓') : '');
  getElement('target-label').textContent =
    (item.kind === 'exit' ? 'SAS' : 'FRAGMENT') +
    ' · ' +
    Math.ceil(depth) +
    ' M · ' +
    (direction || 'ALIGNÉ');
}

function frame(now) {
  requestAnimationFrame(frame);
  if (screen !== 'game' || !run || !view || dialog.open) return;
  const dt = clamp((now - previous) / 1000, 0, 0.05);
  previous = now;
  const x = Number(isPressed('right')) - Number(isPressed('left'));
  const y = Number(isPressed('up')) - Number(isPressed('down'));
  const events = advance(run, dt, {
    x,
    y,
    boost: isPressed('boost'),
    sonar,
  });
  sonar = false;
  for (const event of events) {
    announce(messages[event]);
    audio.cue(event);
  }
  audio.drive(true, run.boost);
  view.draw(run, reduced.matches);
  drawTarget();
  getElement('impact').style.opacity = reduced.matches
    ? 0
    : run.impact * 0.67;
  if (now > eventUntil && getElement('event').textContent)
    getElement('event').textContent = '';
  if (now - lastUI > 85 || run.status !== 'playing') {
    updateHud();
    lastUI = now;
  }
  if (run.status !== 'playing') conclude();
}
requestAnimationFrame(frame);