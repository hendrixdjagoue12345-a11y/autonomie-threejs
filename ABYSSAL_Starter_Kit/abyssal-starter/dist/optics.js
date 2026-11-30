export const camera = {
  distance: 8.2,
  height: 1.65,
  targetY: 0.65,
  fov: 56,
};
const slope = (camera.targetY - camera.height) / camera.distance;
const cos = 1 / Math.hypot(1, slope);
const sin = slope * cos;

export function focalLength(width, height) {
  return Math.min(
    height / (2 * Math.tan((camera.fov * Math.PI) / 360)),
    width * 0.67,
  );
}

export function project(x, y, distance, width, height) {
  const focal = focalLength(width, height);
  const d = distance + camera.distance;
  const z = d * cos + (y - camera.height) * sin;
  return {
    x: width * 0.5 + (x * focal) / z,
    y: height * 0.5 - (((y - camera.height) * cos - d * sin) * focal) / z,
    scale: focal / z,
  };
}