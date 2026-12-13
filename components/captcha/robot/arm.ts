import { Matrix4, Quaternion, Vector3 } from "three";

/*
 * A seven-joint research arm, with the joints where the real one has them. Distances are in metres,
 * z is up, and x points from the robot towards the person teaching it.
 */

export const PARTS = ["link0", "link1", "link2", "link3", "link4", "link5", "link6", "link7", "hand", "left", "right"] as const;
export type Part = (typeof PARTS)[number];

const frame = (position: [number, number, number], [w, x, y, z]: [number, number, number, number]) =>
  new Matrix4().compose(new Vector3(...position), new Quaternion(x, y, z, w).normalize(), new Vector3(1, 1, 1));

/** Where each joint sits on the one before it. */
const JOINTS = [
  frame([0, 0, 0.333], [1, 0, 0, 0]),
  frame([0, 0, 0], [1, -1, 0, 0]),
  frame([0, -0.316, 0], [1, 1, 0, 0]),
  frame([0.0825, 0, 0], [1, 1, 0, 0]),
  frame([-0.0825, 0.384, 0], [1, -1, 0, 0]),
  frame([0, 0, 0], [1, 1, 0, 0]),
  frame([0.088, 0, 0], [1, 1, 0, 0]),
];
const HAND = frame([0, 0, 0.107], [0.9238795, 0, 0, -0.3826834]);
/** From the hand to the point between the fingertips. */
const GRIP = 0.1034;

const LIMITS = [[-2.89, 2.89], [-1.76, 1.76], [-2.89, 2.89], [-3.07, -0.07], [-2.89, 2.89], [-0.01, 3.75], [-2.89, 2.89]];
export const REST = [0, 0.1, 0, -2.2, 0, 2.3, 0.785];

/** Puts every part where these joint angles leave it. `open` is how far each finger is from the middle. */
export function pose(angles: readonly number[], open: number, parts: Record<Part, Matrix4>) {
  parts.link0.identity();
  let last = parts.link0;
  JOINTS.forEach((joint, i) => {
    const next = parts[PARTS[i + 1]];
    next.copy(last).multiply(joint).multiply(new Matrix4().makeRotationZ(angles[i]));
    last = next;
  });
  parts.hand.copy(last).multiply(HAND);
  parts.left.copy(parts.hand).multiply(new Matrix4().makeTranslation(0, open, 0.0584));
  parts.right.copy(parts.hand).multiply(new Matrix4().makeRotationZ(Math.PI)).multiply(new Matrix4().makeTranslation(0, open, 0.0584));
}

const scratch = Object.fromEntries(PARTS.map((part) => [part, new Matrix4()])) as Record<Part, Matrix4>;

/** Solves a small square set of equations in place. */
function solve(a: number[][], b: number[]) {
  const n = b.length;
  for (let i = 0; i < n; i += 1) {
    let best = i;
    for (let j = i + 1; j < n; j += 1) if (Math.abs(a[j][i]) > Math.abs(a[best][i])) best = j;
    [a[i], a[best]] = [a[best], a[i]];
    [b[i], b[best]] = [b[best], b[i]];
    for (let j = i + 1; j < n; j += 1) {
      const f = a[j][i] / a[i][i];
      for (let k = i; k < n; k += 1) a[j][k] -= f * a[i][k];
      b[j] -= f * b[i];
    }
  }
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let k = i + 1; k < n; k += 1) b[i] -= a[i][k] * b[k];
    b[i] /= a[i][i];
  }
  return b;
}

/** Moves the joints so the fingertips reach a point with the hand facing straight down. */
export function reach(angles: number[], x: number, y: number, z: number, steps = 6) {
  const target = new Vector3(x, y, z);
  const [ax, ay, az, axis, at] = [0, 1, 2, 3, 4].map(() => new Vector3());
  for (let step = 0; step < steps; step += 1) {
    pose(angles, 0, scratch);
    const tip = new Vector3(0, 0, GRIP).applyMatrix4(scratch.hand);
    scratch.hand.extractBasis(ax, ay, az);
    const turn = new Vector3()
      .add(ax.cross(new Vector3(1, 0, 0)))
      .add(ay.cross(new Vector3(0, -1, 0)))
      .add(az.cross(new Vector3(0, 0, -1)))
      .multiplyScalar(0.5);
    const error = [...target.clone().sub(tip).toArray(), ...turn.toArray()];
    const columns = angles.map((_, i) => {
      const joint = scratch[PARTS[i + 1]];
      axis.setFromMatrixColumn(joint, 2);
      at.setFromMatrixPosition(joint);
      return [...axis.clone().cross(tip.clone().sub(at)).toArray(), ...axis.toArray()];
    });
    const square = error.map((_, r) => error.map((__, c) => columns.reduce((sum, column) => sum + column[r] * column[c], r === c ? 1e-4 : 0)));
    const gain = solve(square, error);
    angles.forEach((angle, i) => {
      const move = columns[i].reduce((sum, value, r) => sum + value * gain[r], 0);
      // Left alone, the elbow wanders off. This keeps pulling it back to a comfortable position.
      const settle = i === 2 || i === 4 ? (REST[i] - angle) * 0.04 : 0;
      angles[i] = Math.min(LIMITS[i][1], Math.max(LIMITS[i][0], angle + move + settle));
    });
  }
  return angles;
}
