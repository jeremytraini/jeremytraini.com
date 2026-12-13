import {
  ACESFilmicToneMapping, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, CatmullRomCurve3, CircleGeometry, Color, DirectionalLight, DoubleSide,
  Float32BufferAttribute, Fog, HemisphereLight, InstancedMesh, LatheGeometry, type Material, Matrix4, Mesh, MeshBasicMaterial, MeshDepthMaterial,
  MeshPhysicalMaterial, MeshStandardMaterial, PCFShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, RepeatWrapping, RGBADepthPacking,
  Scene, SphereGeometry, SRGBColorSpace, TubeGeometry, Vector2, Vector3, WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Box } from "../overlay";
import { PARTS, pose, type Part } from "./arm";
import { CUP, PLANE, type Moment } from "./lesson";

/*
 * One cubicle with a robot arm in it, repeated until the haze. Every robot does the same thing at
 * the same time, so each moving part needs a single position for the whole building: the graphics
 * card adds that to wherever each cubicle is.
 */

/** Distance between cubicles, side to side and front to back. */
const WIDE = 1.5;
const DEEP = 2.35;
const DESK = 0.75;

type Detail = "near" | "middle" | "far";

const noise = (size: number, paint: (context: CanvasRenderingContext2D) => void, repeat: [number, number]) => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  paint(canvas.getContext("2d")!);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.repeat.set(...repeat);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
};

const speckle = (context: CanvasRenderingContext2D, base: string, amount: number, size: number) => {
  context.fillStyle = base;
  context.fillRect(0, 0, 999, 999);
  for (let i = 0; i < 22000; i += 1) {
    const dark = Math.random() < 0.5 ? 0 : 255;
    context.fillStyle = `rgb(${dark} ${dark} ${dark} / ${Math.random() * amount})`;
    context.fillRect(Math.random() * 256, Math.random() * 256, size * (0.5 + Math.random()), size * (0.5 + Math.random()));
  }
};

const box = (x: [number, number], y: [number, number], z: [number, number]) =>
  new BoxGeometry(x[1] - x[0], y[1] - y[0], z[1] - z[0]).translate((x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2);

/** Beech, or at least the printed kind. */
const wood = (context: CanvasRenderingContext2D) => {
  context.fillStyle = "#b99772";
  context.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i += 1) {
    const [x, y, long] = [Math.random() * 512, Math.random() * 512, 30 + Math.random() * 190];
    context.strokeStyle = `rgb(${Math.random() < 0.6 ? "92 60 32" : "236 206 170"} / ${0.03 + Math.random() * 0.13})`;
    context.lineWidth = 0.5 + Math.random() * 1.8;
    // Drawn twice so the pattern joins up with itself.
    for (const from of [x, x - 512]) {
      context.beginPath();
      context.moveTo(from, y);
      context.bezierCurveTo(from + long / 3, y + 2, from + long / 1.5, y - 2, from + long, y + 1);
      context.stroke();
    }
  }
};

/** Textures are laid over the walls in metres, whichever way the wall faces. */
function wrap(geometry: BufferGeometry) {
  const [position, normal] = [geometry.getAttribute("position"), geometry.getAttribute("normal")];
  const uv = new Float32Array(position.count * 2);
  for (let i = 0; i < position.count; i += 1) {
    const flat = Math.abs(normal.getZ(i)) > 0.5;
    const side = Math.abs(normal.getY(i)) > 0.5;
    uv.set([side || flat ? position.getX(i) : position.getY(i), flat ? position.getY(i) : position.getZ(i)], i * 2);
  }
  return geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
}

const EGG = (() => {
  const points: Vector2[] = [];
  for (let i = 0; i <= 24; i += 1) {
    const angle = (i / 24) * Math.PI;
    const height = -Math.cos(angle);
    points.push(new Vector2(Math.max(0.00001, Math.sin(angle) * 0.0218 * (1 - 0.13 * height)), height * 0.0295));
  }
  return points;
})();
const turned = (points: [number, number][], around: number) => new LatheGeometry(points.map(([r, h]) => new Vector2(r, h)), around).rotateX(Math.PI / 2);
const egg = (around: number) => new LatheGeometry(EGG.filter((_, i) => around > 10 || i % 4 === 0), around).rotateX(Math.PI / 2);

/** A puddle of egg white: thin, round-edged and a bit lopsided. */
function puddle(around: number) {
  const rings = around > 20 ? 8 : 2;
  const geometry = new CircleGeometry(1, around);
  const positions: number[] = [0, 0, 0.0036];
  const index: number[] = [];
  for (let ring = 1; ring <= rings; ring += 1) {
    const out = ring / rings;
    for (let i = 0; i < around; i += 1) {
      const angle = (i / around) * Math.PI * 2;
      const radius = 0.056 * (1 + 0.17 * Math.sin(angle * 3 + 1) + 0.1 * Math.sin(angle * 5 + 2.2) + 0.05 * Math.sin(angle * 9)) * out;
      positions.push(Math.cos(angle) * radius, Math.sin(angle) * radius * 1.15, 0.0006 + 0.003 * Math.sqrt(1 - out ** 4));
      const [here, next] = [1 + (ring - 1) * around + i, 1 + (ring - 1) * around + ((i + 1) % around)];
      if (ring === 1) index.push(0, here, next);
      else index.push(here - around, here, next, here - around, next, next - around);
    }
  }
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.deleteAttribute("uv");
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

interface ArmFile { part: string; lod: number; vertices: number; triangles: number; at: number }

async function loadArm(signal: AbortSignal) {
  const response = await fetch("/images/captcha/robot/arm.bin", { signal });
  if (!response.ok) throw new Error("No robot");
  const data = await response.arrayBuffer();
  const length = new DataView(data).getUint32(0, true);
  const parts: ArmFile[] = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, length)));
  const geometries = new Map<string, BufferGeometry>();
  const colour = new Color();
  for (const { part, lod, vertices, triangles, at } of parts) {
    let start = 4 + length + at;
    const positions = Float32Array.from(new Int16Array(data.slice(start, start += vertices * 8)), (n) => n / 32767);
    const normals = Float32Array.from(new Int8Array(data.slice(start, start += vertices * 4)), (n) => n / 127);
    const colours = new Uint8Array(data.slice(start, start += vertices * 4));
    const take3 = (from: Float32Array) => Float32Array.from({ length: vertices * 3 }, (_, i) => from[Math.floor(i / 3) * 4 + (i % 3)]);
    const tint = new Float32Array(vertices * 3);
    for (let i = 0; i < vertices; i += 1) {
      colour.setRGB(colours[i * 4] / 255, colours[i * 4 + 1] / 255, colours[i * 4 + 2] / 255, SRGBColorSpace).toArray(tint, i * 3);
    }
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(take3(positions), 3));
    geometry.setAttribute("normal", new BufferAttribute(take3(normals), 3));
    geometry.setAttribute("color", new BufferAttribute(tint, 3));
    geometry.setIndex(new BufferAttribute(new Uint16Array(data.slice(start, start + triangles * 6)), 1));
    geometries.set(`${part} ${lod}`, geometry);
  }
  return geometries;
}

/** Adds one shared position to every copy of a part, before each copy goes to its own cubicle. */
function movedBy<T extends Material>(material: T, move: Matrix4): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.move = { value: move };
    shader.vertexShader = `uniform mat4 move;\n${shader.vertexShader}`
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = normalize(mat3(move) * objectNormal);")
      .replace("#include <begin_vertex>", "vec3 transformed = (move * vec4(position, 1.0)).xyz;");
  };
  material.customProgramCacheKey = () => "moved";
  return material;
}

export interface World {
  draw: (moment: Moment, away: number) => void;
  /** Where the first robot’s cubicle is on screen. */
  first: () => Box;
  /** Where a point in the plane the egg moves in is on screen, from 0 to 1. */
  place: (y: number, z: number) => { x: number; y: number };
  /** Metres across that plane, from one side of the picture to the other. */
  across: number;
  dispose: () => void;
}

export async function build(canvas: HTMLCanvasElement, size: number, robot: number, signal: AbortSignal): Promise<World> {
  const arm = await loadArm(signal);
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  const haze = new Color("#c3c8c9");
  const scene = new Scene();
  scene.background = haze;
  scene.fog = new Fog(haze, 30, 360);
  const generator = new PMREMGenerator(renderer);
  scene.environment = generator.fromScene(new RoomEnvironment(), 0.03).texture;
  scene.environmentRotation.set(Math.PI / 2, 0, 0);
  scene.environmentIntensity = 0.55;
  generator.dispose();

  // Fluorescent tubes overhead, a little in front of the desk.
  const sky = new HemisphereLight("#f4f8ff", "#8d8a84", 0.75);
  sky.position.set(0, 0, 1);
  const lamp = new DirectionalLight("#fdfdf6", 1.9);
  lamp.position.set(1.1, -0.9, 2.6);
  lamp.target.position.set(0.3, 0, 0);
  lamp.castShadow = true;
  lamp.shadow.mapSize.set(2048, 2048);
  lamp.shadow.radius = 7;
  lamp.shadow.bias = -0.0004;
  lamp.shadow.normalBias = 0.004;
  Object.assign(lamp.shadow.camera, { left: -1.3, right: 1.3, top: 1.3, bottom: -1.3, near: 0.5, far: 5 });
  scene.add(sky, lamp, lamp.target);

  const camera = new PerspectiveCamera(38, 1, 0.05, 420);
  camera.up.set(0, 0, 1);

  // Which cubicles exist, sorted into how much detail each one needs.
  const places: Record<Detail, Matrix4[]> = { near: [], middle: [], far: [] };
  const walls: Matrix4[] = [];
  const distant: Matrix4[] = [];
  for (let row = -150; row <= 10; row += 1) {
    const x = row * DEEP;
    const reach = Math.ceil((14 + (28 - x) * 0.4) / WIDE);
    for (let column = -reach; column <= reach; column += 1) {
      const place = new Matrix4().makeTranslation(x, column * WIDE, 0);
      (x > -70 ? walls : distant).push(place);
      const fromHere = Math.hypot(x - 1, column * WIDE);
      const fromEnd = Math.hypot(x - 18, column * WIDE);
      if (row === 0 && column === 0) places.near.unshift(place);
      else if (fromHere < 2.6) places.near.push(place);
      else if (fromHere < 12 || fromEnd < 32) places.middle.push(place);
      else if (x > -150) places.far.push(place);
    }
  }

  const copies = (geometry: BufferGeometry, material: Material, at: Matrix4[], shadow = false) => {
    const mesh = new InstancedMesh(geometry, material, at.length);
    at.forEach((place, i) => mesh.setMatrixAt(i, place));
    mesh.frustumCulled = false;
    mesh.receiveShadow = true;
    mesh.castShadow = shadow;
    scene.add(mesh);
    return mesh;
  };
  const moving = (geometry: BufferGeometry, material: Material, move: Matrix4, at: Matrix4[], shadow = false) => {
    const mesh = copies(geometry, movedBy(material, move), at, shadow);
    if (shadow) mesh.customDepthMaterial = movedBy(new MeshDepthMaterial({ depthPacking: RGBADepthPacking }), move);
    return mesh;
  };

  // The cubicle.
  const fabric = new MeshStandardMaterial({
    map: noise(256, (context) => {
      speckle(context, "#7f8b94", 0.16, 1.4);
      context.globalAlpha = 0.07;
      for (let i = 0; i < 256; i += 2) {
        context.fillStyle = i % 4 ? "#000" : "#fff";
        context.fillRect(0, i, 256, 1);
        context.fillRect(i, 0, 1, 256);
      }
    }, [5, 5]),
    roughness: 1,
  });
  const laminate = new MeshStandardMaterial({ map: noise(512, wood, [1.3, 2.2]), roughness: 0.5 });
  const metal = new MeshStandardMaterial({ color: "#9a9ea0", roughness: 0.4, metalness: 0.7 });
  const carpet = new MeshStandardMaterial({ map: noise(256, (context) => speckle(context, "#55595c", 0.2, 1.8), [180, 180]), roughness: 1 });
  const [back, front, half, top] = [-0.42, 0.88, WIDE / 2, 0.83];
  copies(wrap(mergeGeometries([
    box([back - 0.05, back], [-half, half], [-DESK + 0.08, top]),
    box([back, front], [-half - 0.025, -half + 0.025], [-DESK + 0.08, top]),
  ])), fabric, walls);
  copies(mergeGeometries([
    box([back - 0.058, back + 0.008], [-half, half], [top, top + 0.03]),
    box([back, front + 0.01], [-half - 0.033, -half + 0.033], [top, top + 0.03]),
    box([front, front + 0.03], [-half - 0.033, -half + 0.033], [-DESK, top + 0.03]),
  ]), metal, walls);
  copies(wrap(box([back, 0.72], [-half + 0.025, half - 0.025], [-0.03, 0])), laminate, walls);
  // Past a certain point only the side facing the camera matters.
  copies(wrap(mergeGeometries([
    new PlaneGeometry(top, WIDE).rotateY(Math.PI / 2).translate(back, 0, top / 2),
    new PlaneGeometry(0.95 - back, 0.05).translate((0.95 + back) / 2, -half, top),
  ])), fabric, distant);
  copies(wrap(new PlaneGeometry(0.72 - back, WIDE - 0.05).translate((0.72 + back) / 2, 0, 0)), laminate, distant);
  const floor = new Mesh(new PlaneGeometry(900, 900), carpet);
  floor.position.set(-150, 0, -DESK);
  scene.add(floor);

  // Rows of lights, all the way back.
  const lights: Matrix4[] = [];
  for (let x = 8; x > -340; x -= 7) for (let y = -110; y <= 110; y += 5) if (Math.abs(y) < 20 + (30 - x) * 0.45) lights.push(new Matrix4().makeTranslation(x, y, 17));
  copies(new BoxGeometry(3.4, 0.4, 0.05), new MeshBasicMaterial({ color: "#ffffff", fog: true }), lights);
  const ceiling = new Mesh(new PlaneGeometry(900, 900), new MeshStandardMaterial({ color: "#62686b", roughness: 1, side: DoubleSide }));
  ceiling.position.set(-150, 0, 17.3);
  scene.add(ceiling);

  // Shade where a desk meets its walls, and under each robot. Only the nearest few cast real shadows.
  const shade = (paint: (context: CanvasRenderingContext2D) => void) =>
    new MeshBasicMaterial({ map: noise(128, paint, [1, 1]), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const edges = shade((context) => {
    for (const [x0, x1, y0, y1] of [[0, 26, 0, 0], [0, 0, 128, 112], [0, 0, 0, 16]]) {
      const fade = context.createLinearGradient(x0, y0, x1, y1);
      fade.addColorStop(0, "rgb(10 8 6 / .42)");
      fade.addColorStop(1, "rgb(10 8 6 / 0)");
      context.fillStyle = fade;
      context.fillRect(0, 0, 128, 128);
    }
  });
  copies(new PlaneGeometry(0.72 - back, WIDE - 0.05).translate((0.72 + back) / 2, 0, 0.0004), edges, walls);
  const pool = shade((context) => {
    const fade = context.createRadialGradient(64, 64, 8, 64, 64, 64);
    fade.addColorStop(0, "rgb(10 8 6 / .42)");
    fade.addColorStop(1, "rgb(10 8 6 / 0)");
    context.fillStyle = fade;
    context.fillRect(0, 0, 128, 128);
  });
  copies(new PlaneGeometry(0.42, 0.36).translate(-0.02, 0, 0.0008), pool, [...places.near, ...places.middle, ...places.far]);
  copies(new PlaneGeometry(0.1, 0.1).translate(PLANE, CUP, 0.0008), pool, [...places.near, ...places.middle]);

  // The robot's cable, off the back of the desk.
  const black = new MeshStandardMaterial({ color: "#17191b", roughness: 0.55 });
  const cable = new CatmullRomCurve3([[-0.1, 0.02, 0.05], [-0.17, 0.06, 0.012], [-0.2, 0.2, 0.008], [-0.12, 0.36, 0.008], [-0.2, 0.52, 0.008], [-0.4, 0.58, 0.008], [-0.43, 0.6, -0.1]].map(([x, y, z]) => new Vector3(x, y, z)));
  copies(new TubeGeometry(cable, 60, 0.0065, 8), black, places.near, true);

  // The robots.
  const moves = Object.fromEntries(PARTS.map((part) => [part, new Matrix4()])) as Record<Part, Matrix4>;
  const shell = () => new MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.04 });
  for (const part of PARTS) {
    const name = part === "left" || part === "right" ? "finger" : part;
    moving(arm.get(`${name} 0`)!, shell(), moves[part], places.near, true);
    moving(arm.get(`${name} 1`)!, shell(), moves[part], places.middle);
    if (name === "finger") continue;
    // From far away a robot is a few white boxes.
    const far = arm.get(`${name} 1`)!;
    far.computeBoundingBox();
    const { min, max } = far.boundingBox!;
    const middle = min.clone().add(max).multiplyScalar(0.5);
    const block = new BoxGeometry(...(max.clone().sub(min).multiplyScalar(0.8).toArray() as [number, number, number])).translate(...middle.toArray());
    moving(block, new MeshStandardMaterial({ color: name === "hand" ? "#777" : "#dfe2e3", roughness: 0.5 }), moves[part], places.far);
  }

  // Eggs, their cups, and a bowl of spares.
  const eggMove = new Matrix4();
  const eggShell = { color: "#c99a72", roughness: 0.62 };
  const china = new MeshStandardMaterial({ color: "#f1f1ec", roughness: 0.16, side: DoubleSide });
  moving(egg(40), new MeshStandardMaterial(eggShell), eggMove, places.near, true);
  moving(egg(8), new MeshStandardMaterial(eggShell), eggMove, places.middle);
  const cup: [number, number][] = [[0, 0], [0.021, 0], [0.0215, 0.002], [0.0105, 0.009], [0.0085, 0.018], [0.012, 0.029], [0.0215, 0.038], [0.0248, 0.0505], [0.0238, 0.0515], [0.0225, 0.05], [0.0195, 0.04], [0.01, 0.034], [0, 0.033]];
  const inFront = (geometry: BufferGeometry, x: number, y: number) => geometry.translate(x, y, 0);
  copies(inFront(turned(cup, 40), PLANE, CUP), china, places.near, true);
  copies(inFront(turned(cup.filter((_, i) => i % 2 === 0), 8), PLANE, CUP), china, places.middle);
  const bowl: [number, number][] = [[0, 0], [0.04, 0], [0.043, 0.004], [0.07, 0.022], [0.088, 0.05], [0.09, 0.056], [0.0865, 0.056], [0.066, 0.025], [0.04, 0.009], [0, 0.008]];
  copies(inFront(turned(bowl, 48), 0.34, -0.42), new MeshStandardMaterial({ color: "#5c7185", roughness: 0.25, side: DoubleSide }), places.near, true);
  copies(inFront(turned(bowl.filter((_, i) => i % 3 === 0), 10), 0.34, -0.42), new MeshStandardMaterial({ color: "#5c7185", roughness: 0.25, side: DoubleSide }), places.middle);
  const spares = [[0.03, 0.02, 0.4], [-0.033, 0.018, 1.9], [0.002, -0.036, 3.1], [0.0, 0.004, 5]].map(([x, y, turn], i) =>
    egg(i < 4 ? 28 : 8).rotateY(1.35).rotateZ(turn).translate(0.34 + x, -0.42 + y, i === 3 ? 0.068 : 0.037));
  copies(mergeGeometries(spares), new MeshStandardMaterial(eggShell), places.near, true);

  // What a broken one looks like.
  const splat = new Matrix4();
  const white = { color: "#f4efdb", transparent: true, opacity: 0.72, roughness: 0.04, clearcoat: 1, depthWrite: false };
  const yolk = (around: number) => new SphereGeometry(0.0185, around, Math.ceil(around / 2)).scale(1, 1, 0.62).translate(0.004, -0.006, 0.006);
  const shard = (turn: number, x: number, y: number, tilt: number) =>
    new SphereGeometry(0.0215, 20, 10, 0, Math.PI * 2, 0, Math.PI * 0.46).rotateX(Math.PI / 2).rotateY(Math.PI + tilt).rotateZ(turn).translate(x, y, 0.016);
  moving(puddle(64), new MeshPhysicalMaterial(white), splat, places.near);
  moving(puddle(9), new MeshStandardMaterial({ color: "#f4efdb" }), splat, places.middle);
  moving(yolk(28), new MeshPhysicalMaterial({ color: "#f09a12", roughness: 0.12, clearcoat: 1 }), splat, places.near, true);
  moving(yolk(8), new MeshStandardMaterial({ color: "#f09a12", roughness: 0.2 }), splat, places.middle);
  moving(mergeGeometries([shard(0.5, 0.035, 0.036, 0.5), shard(2.6, -0.03, -0.05, -0.8)]), new MeshStandardMaterial({ ...eggShell, side: DoubleSide }), splat, places.near, true);

  // A sign in every cubicle. The nearest ones can be read, so they count up past this robot.
  const [wide, tall, aside, rows] = [0.36, 0.211, 9, 5];
  const paper = document.createElement("canvas");
  paper.width = paper.height = 2048;
  const ink = paper.getContext("2d")!;
  const [cellWide, cellTall] = [2048 / aside, 2048 / (rows * 2)];
  ink.fillStyle = "#f3f2ec";
  ink.fillRect(0, 0, 2048, 2048);
  ink.fillStyle = "#24282c";
  ink.textAlign = "center";
  const signs: BufferGeometry[] = [];
  const plain: Matrix4[] = [];
  const facing = new Matrix4().makeBasis(new Vector3(0, 1, 0), new Vector3(0, 0, 1), new Vector3(1, 0, 0)).setPosition(back + 0.004, 0.445, 0.56);
  for (const place of [...places.near, ...places.middle, ...places.far]) {
    const [row, column] = [Math.round(place.elements[12] / DEEP), Math.round(place.elements[13] / WIDE)];
    const [u, v] = [column + (aside - 1) / 2, row + rows];
    if (u < 0 || u >= aside || v < 0 || v >= rows * 2) {
      plain.push(place);
      continue;
    }
    const [x, y] = [(u + 0.5) * cellWide, (v + 0.5) * cellTall];
    ink.font = `600 ${cellWide * 0.115}px Arial, Helvetica, sans-serif`;
    ink.fillText("ROBOT", x, y - cellWide * 0.06);
    ink.font = `700 ${cellWide * 0.15}px Arial, Helvetica, sans-serif`;
    ink.fillText((robot + column - row * 29_293).toLocaleString("en"), x, y + cellWide * 0.11);
    const sign = new PlaneGeometry(wide, tall);
    const uv = sign.getAttribute("uv");
    // The cells are squarer than the signs, so only the middle of each is used.
    const height = (cellWide * tall) / wide;
    for (let i = 0; i < uv.count; i += 1) uv.setXY(i, (u + uv.getX(i)) / aside, 1 - (y + (0.5 - uv.getY(i)) * height) / 2048);
    signs.push(sign.rotateZ((((row * 7 + column * 13) % 5) - 2) * 0.008 + 0.012).applyMatrix4(facing).applyMatrix4(place));
  }
  const print = new CanvasTexture(paper);
  print.colorSpace = SRGBColorSpace;
  print.anisotropy = 8;
  const readable = new Mesh(mergeGeometries(signs), new MeshStandardMaterial({ map: print, roughness: 0.85 }));
  readable.receiveShadow = true;
  scene.add(readable);
  copies(new PlaneGeometry(wide, tall).applyMatrix4(facing), new MeshStandardMaterial({ color: "#cfcfc9", roughness: 0.85 }), plain);

  // The camera is clipped to the front of the desk, until it isn't.
  const from = { eye: new Vector3(1.52, 0.06, 0.62), look: new Vector3(0.1, 0.01, 0.27) };
  const across = 2 * Math.tan((camera.fov * Math.PI) / 360) * (from.eye.x - PLANE);

  const aim = (away: number) => {
    // Each moment goes the same amount further out than the last, so it keeps feeling fast.
    const distance = Math.exp(Math.log(18) * away);
    const rise = 1 - (1 - Math.min(1, away * 1.5)) ** 2;
    const eye = new Vector3(0.1 + 1.42 * distance * (1 - 0.18 * rise), 0.06 * distance, 0.62 + (distance - 1) * (0.5 + 1.1 * Math.exp((1 - distance) / 4)));
    camera.position.copy(away > 0 ? eye : from.eye);
    camera.lookAt(from.look.x - away ** 2 * 16, from.look.y, from.look.z);
    camera.updateMatrixWorld();
  };
  aim(0);

  await renderer.compileAsync(scene, camera);

  const spin = new Matrix4();
  return {
    across,
    place(y, z) {
      const point = new Vector3(PLANE, y, z).project(camera);
      return { x: (point.x + 1) / 2, y: (1 - point.y) / 2 };
    },
    first() {
      const low = new Vector3(0.2, -half, 0).project(camera);
      const high = new Vector3(back, half, top).project(camera);
      return [(low.x + 1) / 2, (1 - high.y) / 2, (high.x + 1) / 2, (1 - low.y) / 2].map((n) => n * 100) as Box;
    },
    draw(moment, away) {
      pose(moment.angles, moment.open, moves);
      const { y, z, tilt, whole } = moment.egg;
      if (whole) eggMove.makeTranslation(PLANE, y, z).multiply(spin.makeRotationX(-tilt));
      else eggMove.makeScale(0, 0, 0);
      const spread = moment.splat;
      splat.makeTranslation(PLANE, y, 0.0005).multiply(spin.makeScale(0.35 * Math.sign(spread) + 0.65 * spread, 0.35 * Math.sign(spread) + 0.65 * spread, Math.sign(spread)));
      aim(away);
      renderer.render(scene, camera);
    },
    dispose() {
      scene.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        object.geometry.dispose();
        for (const material of [object.material].flat() as MeshStandardMaterial[]) {
          material.map?.dispose();
          material.dispose();
        }
        if (object instanceof InstancedMesh) object.dispose();
      });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
