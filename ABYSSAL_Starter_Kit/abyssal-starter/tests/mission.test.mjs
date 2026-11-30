import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  createMission,
  advance,
  retrySector,
  objective,
  clamp,
} from '../dist/mission.js';
import { GLTFLoader } from '../dist/vendor/GLTFLoader.js';

const tick = 1 / 60;
const idle = { x: 0, y: 0, boost: false, sonar: false };

test('Une trajectoire pilotée peut récupérer les trois fragments et franchir le sas', () => {
  const run = createMission();
  const seen = new Set();
  for (let i = 0; i < 5000 && run.status === 'playing'; i++) {
    const target = objective(run);
    const near = target && target.z - run.z < 31;
    const correction = (to, from, velocity) =>
      clamp((to - from) * 1.15 - velocity * 0.17, -1, 1);
    const events = advance(run, tick, {
      ...idle,
      x: correction(near ? target.x : 0, run.x, run.vx),
      y: correction(near ? target.y : 0, run.y, run.vy),
    });
    for (const event of events) seen.add(event);
  }
  assert.equal(run.status, 'won');
  assert.equal(run.fragments, 3);
  assert.ok(run.score > 0);
  assert.ok(seen.has('exit'));
});

test('Une collecte ratée déclenche un échec et la reprise remet à zéro le secteur', () => {
  const run = createMission();
  while (run.status === 'playing') advance(run, tick, idle);
  assert.equal(run.status, 'missed');
  retrySector(run);
  assert.equal(run.status, 'playing');
  assert.equal(run.z, 0);
  assert.equal(run.oxygen, 100);
  assert.equal(run.retries, 1);
});

test('Le sonar et le boost partagent la charge et le sonar a un délai de réutilisation', () => {
  const run = createMission();
  assert.deepEqual(
    advance(run, tick, { ...idle, sonar: true, boost: true }),
    ['sonar'],
  );
  assert.ok(run.battery < 74);
  assert.deepEqual(advance(run, tick, { ...idle, sonar: true }), ['low']);
  assert.ok(run.sonar > 0);
});

test('Les deux exports Blender sont lisibles par le chargeur du jeu', async () => {
  const loader = new GLTFLoader();
  for (const name of ['manta', 'porte']) {
    const bytes = await readFile(
      new URL('../dist/assets/' + name + '.glb', import.meta.url),
    );
    const result = await loader.parseAsync(
      bytes.buffer.slice(
        bytes.byteOffset,
        bytes.byteOffset + bytes.byteLength,
      ),
      '',
    );
    let meshes = 0;
    result.scene.traverse((object) => {
      if (object.isMesh) meshes++;
    });
    assert.ok(meshes > 20);
  }
});
