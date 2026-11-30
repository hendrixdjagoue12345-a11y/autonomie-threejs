export const sectors = [
  {
    name: 'Les Jardins noirs',
    note: 'Approche du sanctuaire',
    length: 205,
    core: [1.8, 0.55, 108],
    hue: 160,
  },
  {
    name: 'La Cathédrale',
    note: 'Les arches masquent des mines',
    length: 240,
    core: [-2.05, 1.14, 138],
    hue: 189,
  },
  {
    name: 'La Faille de verre',
    note: 'Rejoins le sas après la collecte',
    length: 270,
    core: [2.1, -0.75, 147],
    hue: 267,
  },
];

export const limit = { x: 4.05, y: 2.47 };
export const clamp = (value, min, max) =>
  Math.min(max, Math.max(value, min));
export function randomSource(initial) {
  let seed = initial;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function objectsFor(index) {
  const sector = sectors[index];
  const [x, y, z] = sector.core;
  const objects = [{ kind: 'core', x, y, z, radius: 1.14 }];
  const random = randomSource(84 + index * 33);
  for (
    let position = 39;
    position < sector.length - 22;
    position += 19 - index * 2
  ) {
    const count = position < 63 ? 1 : index + 1;
    for (let n = 0; n < count; n++) {
      const mine = {
        kind: 'mine',
        x: (random() - 0.5) * 7.9,
        y: (random() - 0.5) * 4.3,
        z: position + random() * 5,
        radius: 0.57,
        phase: random() * 6.28,
      };
      if (
        Math.abs(mine.z - z) > 11 ||
        Math.hypot(mine.x - x, mine.y - y) > 2.15
      )
        objects.push(mine);
    }
  }
  for (let position = 63; position < sector.length; position += 50) {
    objects.push({
      kind: 'air',
      x: position % 3 === 0 ? -2.85 : 2.85,
      y: -1.58,
      z: position,
      radius: 1,
    });
  }
  if (index === 2)
    objects.push({
      kind: 'exit',
      x: -0.45,
      y: 0.68,
      z: sector.length - 5,
      radius: 1.65,
    });
  return objects;
}

export function createMission() {
  const run = {
    elapsed: 0,
    totalHits: 0,
    retries: 0,
    fragments: 0,
    score: 0,
  };
  enterSector(run, 0, 100);
  return run;
}

function enterSector(run, index, hull) {
  Object.assign(run, {
    index,
    hull,
    oxygen: 100,
    battery: 100,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    z: 0,
    boost: false,
    sonar: 0,
    sonarAge: 0,
    impact: 0,
    cooldown: 0,
    status: 'playing',
    sectorHits: 0,
    sectorBonus: 0,
    core: false,
    extracted: false,
    objects: objectsFor(index),
  });
}

export function retrySector(run) {
  run.retries++;
  enterSector(run, run.index, 100);
}

export function advance(run, dt, input) {
  const events = [];
  if (run.status !== 'playing') return events;
  const sector = sectors[run.index];
  run.elapsed += dt;
  run.sonar = Math.max(0, run.sonar - dt);
  run.cooldown = Math.max(0, run.cooldown - dt);
  run.impact = Math.max(0, run.impact - dt * 2.2);
  if (input.sonar) {
    if (run.battery >= 26 && run.cooldown === 0) {
      run.sonar = 4;
      run.sonarAge = 0;
      run.cooldown = 4.3;
      run.battery -= 26;
      events.push('sonar');
    } else events.push('low');
  }
  run.sonarAge += dt;
  run.boost = input.boost && run.battery > 2;
  run.battery = clamp(run.battery + (run.boost ? -33 : 11) * dt, 0, 100);
  run.oxygen = Math.max(
    0,
    run.oxygen - (2.34 + run.index * 0.32 + (run.boost ? 1.5 : 0)) * dt,
  );
  const ease = 1 - Math.exp(-dt * 7);
  run.vx += (input.x * 5.9 - run.vx) * ease;
  run.vy += (input.y * 4.8 - run.vy) * ease;
  run.x = clamp(run.x + run.vx * dt, -limit.x, limit.x);
  run.y = clamp(run.y + run.vy * dt, -limit.y, limit.y);
  const previous = run.z;
  run.z += (10.8 + run.index * 0.95 + (run.boost ? 8.7 : 0)) * dt;
  for (const item of run.objects) {
    if (item.used || item.z < previous || item.z > run.z) continue;
    const position = objectPosition(item, run.elapsed);
    if (Math.hypot(run.x - position.x, run.y - position.y) > item.radius)
      continue;
    item.used = true;
    switch (item.kind) {
      case 'core':
        run.core = true;
        events.push('core');
        break;
      case 'air':
        run.oxygen = Math.min(100, run.oxygen + 31);
        run.sectorBonus += 125;
        events.push('air');
        break;
      case 'exit':
        run.extracted = true;
        events.push('exit');
        break;
      case 'mine':
        run.hull = Math.max(0, run.hull - 28);
        run.totalHits++;
        run.sectorHits++;
        run.impact = 1;
        events.push('hit');
        break;
    }
  }
  if (run.hull <= 0 || run.oxygen <= 0) {
    run.status = run.hull <= 0 ? 'hull' : 'oxygen';
    return events;
  }
  if (run.z >= sector.length) {
    if (!run.core || (run.index === 2 && !run.extracted)) {
      run.status = !run.core ? 'missed' : 'extraction';
      return events;
    }
    run.fragments++;
    run.score +=
      900 +
      run.sectorBonus +
      Math.round(run.oxygen * 4 + run.hull * 4) -
      run.sectorHits * 95;
    if (run.index === 2) {
      run.score = Math.max(
        0,
        run.score +
          Math.max(0, Math.round((65 - run.elapsed) * 22)) -
          run.retries * 220,
      );
      run.status = 'won';
    } else {
      enterSector(run, run.index + 1, Math.min(100, run.hull + 28));
      events.push('sector');
    }
  }
  return events;
}

export function objectPosition(item, elapsed) {
  if (item.kind !== 'mine') return item;
  return {
    x: item.x + Math.sin(elapsed * 0.86 + item.phase) * 0.34,
    y: item.y + Math.cos(elapsed * 0.74 + item.phase) * 0.19,
  };
}

export function objective(run) {
  const target = run.objects.find(
    (item) =>
      !item.used &&
      item.z >= run.z &&
      (item.kind === 'core' || (run.core && item.kind === 'exit')),
  );
  return target ?? null;
}