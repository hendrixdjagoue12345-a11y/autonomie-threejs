import { createMission, advance } from './mission.js';
import { createCanvasView } from './canvas-view.js';
const run = createMission();
const view = createCanvasView(document.getElementById('view'));
const keys = new Set();
document.body.dataset.screen = 'game';
for (const id of ['welcome', 'route', 'foot']) {
  document.getElementById(id).hidden = true;
}
addEventListener('keydown', (event) => {
  if (event.code.startsWith('Arrow')) event.preventDefault();
  keys.add(event.code);
});
addEventListener('keyup', (event) => keys.delete(event.code));
addEventListener('resize', () => view.resize());
let previous = performance.now();
function frame(now) {
  const dt = Math.min((now - previous) / 1000, 0.05);
  previous = now;
  advance(run, dt, {
    x: Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft')),
    y: Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown')),
    boost: keys.has('Space'),
    sonar: false,
  });
  view.draw(run, false);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);