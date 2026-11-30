import { randomSource, sectors, objectPosition } from './mission.js';
import { project } from './optics.js';

export function createCanvasView(host) {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { alpha: false });
  host.replaceChildren(canvas);
  let width, height;
  const random = randomSource(51);
  const particles = Array.from({ length: 155 }, () => [
    (random() - 0.5) * 33,
    (random() - 0.4) * 19,
    random() * 100,
    0.38 + random() * 0.62,
  ]);
  const ridges = Array.from({ length: 24 }, () => [
    0.3 + random() * 0.7,
    0.5 + random() * 3,
    random() * 0.44,
  ]);
  const poly = (points, color, stroke) => {
    context.beginPath();
    for (const [i, [x, y]] of points.entries()) {
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    }
    context.closePath();
    if (color) {
      context.fillStyle = color;
      context.fill();
    }
    if (stroke) {
      context.strokeStyle = stroke;
      context.stroke();
    }
  };
  const circle = (x, y, r, color, stroke) => {
    context.beginPath();
    context.arc(x, y, r, 0, Math.PI * 2);
    if (color) {
      context.fillStyle = color;
      context.fill();
    }
    if (stroke) {
      context.strokeStyle = stroke;
      context.stroke();
    }
  };

  function resize() {
    width = host.clientWidth;
    height = host.clientHeight;
    const ratio = Math.min(devicePixelRatio, 1.65);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  resize();

  function draw(run, reduced) {
    const hue = sectors[run.index].hue;
    const point = (x, y, z) => project(x, y, z, width, height);
    const horizon = point(0, 0, 500);
    const sky = context.createRadialGradient(
      horizon.x,
      horizon.y,
      0,
      horizon.x,
      horizon.y,
      height * 0.81,
    );
    sky.addColorStop(0, 'hsl(' + hue + ' 66% 24%)');
    sky.addColorStop(0.26, 'hsl(' + hue + ' 67% 12%)');
    sky.addColorStop(1, '#030810');
    context.fillStyle = sky;
    context.fillRect(0, 0, width, height);
    for (let i = 0; i < 7; i++) {
      const x = width * (0.24 + i * 0.092);
      const beam = context.createLinearGradient(
        x,
        0,
        horizon.x + (i - 3) * width * 0.04,
        horizon.y,
      );
      beam.addColorStop(0, 'hsla(' + hue + ' 70% 70% / .1)');
      beam.addColorStop(1, 'transparent');
      poly(
        [
          [x - width * 0.035, 0],
          [x + width * 0.009, 0],
          [horizon.x + (i - 3) * width * 0.096, height * 0.79],
        ],
        beam,
      );
    }

    const shape = [0.75, 1.4, 1.08][run.index];
    for (let i = 23; i >= 0; i--) {
      const depth = (((i * 5 - run.z) % 120) + 120) % 120;
      const [offset, tall, tint] = ridges[i];
      for (const side of [-1, 1]) {
        const a = point(side * (6.1 + offset), -4, depth);
        const b = point(side * (5.1 + offset), -3 + tall, depth + 1.2);
        const c = point(
          side * (8.4 + offset),
          -1 + tall * shape,
          depth + 2.4,
        );
        const d = point(side * (12 + offset), -5, depth);
        context.globalAlpha = 0.48 + 0.43 * (1 - depth / 120);
        poly(
          [
            [a.x, a.y],
            [b.x, b.y],
            [c.x, c.y],
            [d.x, d.y],
          ],
          'hsl(' + hue + ' 38% ' + (5 + tint * 16) + '%)',
        );
        context.globalAlpha = 1;
      }
    }

    for (const [x, y, z, strength] of particles) {
      const depth = (((z - run.z * 0.67) % 100) + 100) % 100;
      const p = point(x, y, depth);
      const radius = Math.max(0.45, Math.min(2.2, p.scale * 0.025));
      circle(
        p.x,
        p.y,
        radius,
        'hsla(' +
          hue +
          ' 75% 79% / ' +
          strength * (1 - depth / 115) * 0.7 +
          ')',
      );
    }

    const gateDepths = [];
    for (
      let distance = 30;
      distance < sectors[run.index].length;
      distance += 45
    ) {
      const depth = distance - run.z;
      if (depth > -0.75 && depth < 105) gateDepths.push(depth);
    }
    const layer = [
      ...gateDepths.map((depth) => ({ kind: 'gate', depth })),
      ...run.objects
        .filter(
          (item) =>
            !item.used && item.z > run.z - 1 && item.z < run.z + 100,
        )
        .map((item) => ({ item, kind: item.kind, depth: item.z - run.z })),
    ].sort((a, b) => b.depth - a.depth);

    for (const { kind, item, depth } of layer) {
      if (kind === 'gate') {
        const p = point(0, 0, depth);
        context.lineWidth = Math.max(1, p.scale * 0.42);
        circle(
          p.x,
          p.y,
          p.scale * 5.25,
          null,
          'hsla(' + hue + ' 37% 31% / .57)',
        );
        context.lineWidth = Math.max(1, p.scale * 0.05);
        circle(
          p.x,
          p.y,
          p.scale * 4.94,
          null,
          'hsla(' + hue + ' 75% 55% / .7)',
        );
        for (let i = 0; i < 12; i++) {
          const angle = (i * Math.PI) / 6;
          const a = point(
            Math.cos(angle) * 5.23,
            Math.sin(angle) * 5.23,
            depth,
          );
          circle(a.x, a.y, Math.max(0.75, p.scale * 0.07), '#7cdac0');
        }
        continue;
      }
      const { x, y } = objectPosition(item, run.elapsed);
      const p = point(x, y, depth);
      const size =
        p.scale * (kind === 'exit' ? 1.65 : kind === 'mine' ? 0.65 : 0.88);
      const color =
        kind === 'mine'
          ? '#ff846c'
          : kind === 'air'
            ? '#6ceafa'
            : '#b9ff87';
      context.shadowColor = color;
      context.shadowBlur = kind === 'mine' ? 8 : 21;
      context.lineWidth = 1.4;
      if (kind === 'exit' || kind === 'air') {
        circle(p.x, p.y, size, '#152b2e88', color);
        circle(p.x, p.y, size * 0.67, null, color);
        if (kind === 'air') {
          context.fillStyle = color;
          context.font = 'bold ' + Math.max(8, size * 0.8) + 'px monospace';
          context.textAlign = 'center';
          context.fillText('O₂', p.x, p.y + size * 0.25);
        }
      } else if (kind === 'core') {
        poly(
          [
            [p.x, p.y - size],
            [p.x + size * 0.6, p.y],
            [p.x, p.y + size],
            [p.x - size * 0.6, p.y],
          ],
          '#3b8855',
          color,
        );
        poly(
          [
            [p.x, p.y - size],
            [p.x + size * 0.6, p.y],
            [p.x, p.y + size],
          ],
          '#b9ff87a0',
        );
      } else {
        const points = Array.from({ length: 16 }, (_, i) => {
          const a = (i * Math.PI) / 8;
          const r = size * (i % 2 ? 0.66 : 1);
          return [p.x + Math.cos(a) * r, p.y + Math.sin(a) * r];
        });
        poly(points, '#331d25', color);
        circle(p.x, p.y, Math.max(1.2, size * 0.18), color);
      }
      context.shadowBlur = 0;
    }

    if (run.sonar > 0 && !reduced) {
      const scan = point(0, 0, run.sonarAge * 34);
      context.lineWidth = 1.8;
      circle(
        scan.x,
        scan.y,
        scan.scale * 6,
        null,
        'hsla(164 98% 72% / ' + run.sonar / 4 + ')',
      );
    }

    const player = point(run.x, run.y, 0);
    const scale = player.scale;
    context.save();
    context.translate(player.x, player.y);
    context.rotate(reduced ? 0 : -run.vx * 0.035);
    context.scale(scale, scale);
    context.lineWidth = 0.018;
    if (run.boost) {
      const wake = context.createLinearGradient(0, 0, 0, 1.75);
      wake.addColorStop(0, '#7effccca');
      wake.addColorStop(1, 'transparent');
      for (const sign of [-1, 1])
        poly(
          [
            [sign * 0.82 - 0.17, 0.16],
            [sign * 0.82 + 0.17, 0.16],
            [sign * 0.82, 1.75],
          ],
          wake,
        );
    }
    const shell = context.createLinearGradient(0, -0.7, 0, 0.58);
    shell.addColorStop(0, '#e1f4df');
    shell.addColorStop(0.58, '#7daba3');
    shell.addColorStop(1, '#233c42');
    poly(
      [
        [-1.38, 0.24],
        [-0.69, -0.04],
        [-0.41, -0.52],
        [0, -0.71],
        [0.41, -0.52],
        [0.69, -0.04],
        [1.38, 0.24],
        [1.2, 0.51],
        [0, 0.54],
        [-1.2, 0.51],
      ],
      shell,
      '#84bcb2',
    );
    poly(
      [
        [-0.36, -0.38],
        [0, -0.59],
        [0.36, -0.38],
        [0.29, -0.06],
        [-0.29, -0.06],
      ],
      '#10383e',
      '#6bcfc5',
    );
    for (const sign of [-1, 1]) {
      poly(
        [
          [sign * 0.72, 0.13],
          [sign * 1.35, 0.25],
          [sign * 1.18, 0.48],
          [sign * 0.69, 0.38],
        ],
        '#e78963',
      );
      context.shadowColor = '#7effde';
      context.shadowBlur = 12;
      circle(sign * 0.83, 0.37, 0.12, '#9effe6');
    }
    context.restore();
  }
  return {
    name: 'SIMULATION CANVAS',
    resize,
    draw,
    dispose: () => canvas.remove(),
  };
}