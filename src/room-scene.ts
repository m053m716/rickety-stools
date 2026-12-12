import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Product, CartItem } from "./store";
import { createStoolMotion, type StoolInteraction } from "./stool-motion";
import { cartStack } from "./cart-stack";
import type { StackPhysics, StackHit } from "./stack-physics";

export type RoomLocation = "loft" | "sunroom" | "shed";
export type RoomOptions = {
  product: Product;
  location: RoomLocation;
  weathered: boolean;
  decorations: boolean;
  outline: boolean;
  cart: readonly CartItem[];
};
export type RoomController = {
  update: (options: RoomOptions) => void;
  rotate: (direction: number) => void;
  zoom: (direction: number) => void;
  reset: () => void;
  shake: () => void;
  dispose: () => void;
};

const up = new THREE.Vector3(0, 1, 0);
const stoolCenter = new THREE.Vector3(0, 0.025, 0.48);
const point = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const material = (color: string, metalness = 0) =>
  new THREE.MeshStandardMaterial({
    color,
    roughness: metalness ? 0.72 : 0.92,
    metalness,
  });

function mesh(
  parent: THREE.Object3D,
  geometry: THREE.BufferGeometry,
  surface: THREE.Material,
  position: THREE.Vector3,
) {
  const object = new THREE.Mesh(geometry, surface);
  object.position.copy(position);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

function box(
  parent: THREE.Object3D,
  size: [number, number, number],
  surface: THREE.Material,
  position: THREE.Vector3,
) {
  return mesh(parent, new THREE.BoxGeometry(...size), surface, position);
}

function rod(
  parent: THREE.Object3D,
  start: THREE.Vector3,
  end: THREE.Vector3,
  radius: number,
  surface: THREE.Material,
  endRadius = radius,
) {
  const direction = end.clone().sub(start);
  const object = mesh(
    parent,
    new THREE.CylinderGeometry(endRadius, radius, direction.length(), 12),
    surface,
    start.clone().add(end).multiplyScalar(0.5),
  );
  object.quaternion.setFromUnitVectors(up, direction.normalize());
  return object;
}

function cord(
  parent: THREE.Object3D,
  points: THREE.Vector3[],
  radius: number,
  surface: THREE.Material,
) {
  return mesh(
    parent,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(points),
      42,
      radius,
      6,
      false,
    ),
    surface,
    new THREE.Vector3(),
  );
}

function woodTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 256;
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#b78b5e";
  context.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 180; i++) {
    const x = (i * 79.37) % 256;
    context.beginPath();
    context.strokeStyle =
      i % 3 === 0 ? "rgba(65,36,18,.2)" : "rgba(243,218,168,.16)";
    context.lineWidth = i % 7 === 0 ? 2 : 0.7;
    context.moveTo(x, 0);
    context.bezierCurveTo(x + 12, 70, x - 9, 165, x + 3, 256);
    context.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function plant(
  parent: THREE.Object3D,
  center: THREE.Vector3,
  scale: number,
  clay: THREE.Material,
  leaf: THREE.Material,
) {
  const group = new THREE.Group();
  group.position.copy(center);
  group.scale.setScalar(scale);
  parent.add(group);
  mesh(
    group,
    new THREE.CylinderGeometry(0.16, 0.12, 0.24, 18),
    clay,
    point(0, 0.12, 0),
  );
  mesh(
    group,
    new THREE.CylinderGeometry(0.145, 0.145, 0.015, 18),
    material("#4c3c2d"),
    point(0, 0.245, 0),
  );
  for (let i = 0; i < 9; i++) {
    const angle = (i / 9) * Math.PI * 2;
    const end = point(
      Math.cos(angle) * 0.25,
      0.36 + (i % 3) * 0.06,
      Math.sin(angle) * 0.25,
    );
    rod(group, point(0, 0.23, 0), end, 0.009, leaf);
    const blade = mesh(group, new THREE.SphereGeometry(0.09, 8, 6), leaf, end);
    blade.scale.set(0.65, 0.22, 1.7);
    blade.rotation.y = -angle;
    blade.rotation.z = 0.3;
  }
}

function createStool(options: RoomOptions) {
  const { product, outline } = options;
  const group = new THREE.Group();
  const isMetal = product.category === "Industrial";
  const isBoho = product.category === "Boho";
  const isMid = product.category === "Mid-century";
  const severity =
    product.condition === "Extra rickety"
      ? 0.16
      : product.condition === "Less rickety"
        ? 0.018
        : 0.085;
  const texture = woodTexture();
  const wood = new THREE.MeshStandardMaterial({
    color: isMid ? "#a57d55" : "#d5b388",
    map: texture,
    roughness: 0.95,
  });
  const iron = material(
    product.id === "industrial-extra"
      ? "#854e3c"
      : product.id === "industrial-less"
        ? "#52695f"
        : "#57544e",
    0.62,
  );
  const cane = material("#bea172");
  const binding = material("#ddc19b");
  const cushion = material(
    product.id === "midcentury-less"
      ? "#6e765b"
      : product.id === "midcentury-extra"
        ? "#ad6845"
        : product.id === "seventies"
          ? "#a26840"
          : "#b19454",
  );
  const brass = material("#b39865", 0.5);
  const legMaterial = isMetal ? iron : isBoho ? cane : wood;
  const height = THREE.MathUtils.clamp(product.height / 62, 0.72, 1.27);
  const seatY = height;
  const seatSize = isMetal || isMid ? 0.64 : 0.72;
  const legTop = seatSize * 0.34;
  const legFoot = seatSize * 0.49;
  const radius = isMetal ? 0.033 : isBoho ? 0.04 : 0.057;
  const legs: { top: THREE.Vector3; foot: THREE.Vector3 }[] = [];
  for (let i = 0; i < 4; i++) {
    const x = i % 2 === 0 ? -1 : 1;
    const z = i < 2 ? 1 : -1;
    const top = point(
      x * legTop,
      seatY - 0.065 - (i === 1 ? severity : 0),
      z * legTop,
    );
    const foot = point(x * legFoot, 0.03, z * legFoot);
    legs.push({ top, foot });
    rod(group, foot, top, radius * 0.78, legMaterial, radius);
    if (i === 1) {
      rod(
        group,
        top,
        point(top.x, seatY - 0.035, top.z),
        radius * 0.4,
        isMetal ? brass : wood,
      );
      if (severity > 0.05) {
        const socket = box(
          group,
          [radius * 2.5, 0.028, radius * 2.5],
          material("#4d3625"),
          point(top.x, seatY - 0.062, top.z),
        );
        socket.rotation.y = 0.15;
      }
    }
    if (isMid)
      rod(
        group,
        foot,
        foot.clone().add(point(0, 0.12, 0)),
        radius * 0.82,
        brass,
      );
    if (isBoho) {
      for (let wrap = 0; wrap < 4; wrap++) {
        const ring = mesh(
          group,
          new THREE.TorusGeometry(radius * 1.12, 0.009, 4, 14),
          binding,
          point(top.x, top.y - wrap * 0.014, top.z),
        );
        ring.rotation.x = Math.PI / 2;
      }
      if (i === 1 && severity > 0.05)
        cord(
          group,
          [
            top.clone(),
            top.clone().add(point(0.08, -0.12, 0.02)),
            top.clone().add(point(0.035, -0.25, 0.07)),
          ],
          0.008,
          binding,
        );
    }
  }
  for (const [a, b] of [
    [0, 1],
    [1, 3],
    [3, 2],
    [2, 0],
  ]) {
    const start = legs[a].foot.clone().lerp(legs[a].top, 0.31);
    const end = legs[b].foot.clone().lerp(legs[b].top, 0.31);
    if (a === 0 && severity > 0.05) {
      end.lerp(start, severity * 1.8);
      end.y -= severity * 0.65;
    }
    rod(group, start, end, isMetal ? 0.018 : 0.024, legMaterial);
  }
  if (isMetal) {
    if (product.id === "industrial-extra") {
      mesh(
        group,
        new THREE.CylinderGeometry(seatSize * 0.55, seatSize * 0.55, 0.085, 36),
        iron,
        point(0, seatY, 0),
      );
    } else
      box(
        group,
        [seatSize, 0.09, seatSize * 0.86],
        product.id === "foundry" || product.id === "industrial-less"
          ? wood
          : iron,
        point(0, seatY, 0),
      );
    for (const leg of legs) {
      const bolt = mesh(
        group,
        new THREE.SphereGeometry(0.018, 8, 6),
        brass,
        point(leg.top.x, seatY - 0.02, seatSize * 0.44),
      );
      bolt.scale.z = 0.5;
    }
  } else if (isBoho) {
    mesh(
      group,
      new THREE.CylinderGeometry(seatSize * 0.52, seatSize * 0.5, 0.08, 36),
      cane,
      point(0, seatY, 0),
    );
    for (let row = -7; row <= 7; row++) {
      const offset = row * 0.04;
      const half = Math.sqrt(Math.max(0, (seatSize * 0.48) ** 2 - offset ** 2));
      rod(
        group,
        point(-half, seatY + 0.043, offset),
        point(half, seatY + 0.043, offset),
        0.009,
        binding,
      );
      rod(
        group,
        point(offset, seatY + 0.05, -half),
        point(offset, seatY + 0.05, half),
        0.008,
        cane,
      );
    }
  } else {
    const seat = mesh(
      group,
      new THREE.CylinderGeometry(seatSize * 0.53, seatSize * 0.52, 0.105, 36),
      wood,
      point(0, seatY, 0),
    );
    seat.scale.z = 0.87;
    if (isMid)
      mesh(
        group,
        new THREE.CylinderGeometry(seatSize * 0.49, seatSize * 0.49, 0.11, 36),
        cushion,
        point(0, seatY + 0.08, 0),
      );
    else {
      for (let line = -2; line <= 2; line++) {
        const seam = box(
          group,
          [0.008, 0.003, seatSize * 0.68],
          material("#806044"),
          point(line * 0.12, seatY + 0.054, 0),
        );
        seam.rotation.y = 0.025 * line;
      }
    }
  }
  const hasBack =
    (isMid && product.id !== "seventies") ||
    (isBoho && product.id !== "boho-less" && product.id !== "wicker-wanderer");
  if (hasBack) {
    const backHeight = isBoho ? 0.58 : 0.38;
    for (const side of [-1, 1])
      rod(
        group,
        point(side * 0.25, seatY, -0.21),
        point(side * 0.27, seatY + backHeight, -0.28),
        0.025,
        isBoho ? cane : wood,
      );
    if (isBoho) {
      cord(
        group,
        [
          point(-0.27, seatY + backHeight - 0.06, -0.28),
          point(-0.3, seatY + backHeight + 0.08, -0.28),
          point(0, seatY + backHeight + 0.19, -0.28),
          point(0.3, seatY + backHeight + 0.08, -0.28),
          point(0.27, seatY + backHeight - 0.06, -0.28),
        ],
        0.025,
        cane,
      );
      for (let slat = -3; slat <= 3; slat++)
        rod(
          group,
          point(slat * 0.055, seatY + 0.03, -0.24),
          point(
            slat * 0.083,
            seatY + backHeight + 0.12 - Math.abs(slat) * 0.025,
            -0.28,
          ),
          0.012,
          binding,
        );
    } else {
      const back = box(
        group,
        [0.62, 0.17, 0.055],
        wood,
        point(0, seatY + backHeight - 0.055, -0.28),
      );
      back.rotation.x = -0.12;
    }
  }
  if (outline)
    group.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        const surfaces = Array.isArray(object.material)
          ? object.material
          : [object.material];
        for (const surface of surfaces)
          if (surface instanceof THREE.MeshStandardMaterial) {
            surface.wireframe = true;
            surface.color.set("#775f49");
          }
      }
    });
  group.position.copy(stoolCenter);
  group.rotation.y = -0.24;
  return group;
}

function createRoom(options: RoomOptions) {
  const room = new THREE.Group();
  const loft = options.location === "loft";
  const shed = options.location === "shed";
  const wall = material(shed ? "#c1a58d" : loft ? "#d1cbc0" : "#e7e6d8");
  const floor = new THREE.MeshStandardMaterial({
    color: shed ? "#b29470" : loft ? "#cab094" : "#e6d2ad",
    map: woodTexture(),
    roughness: 1,
  });
  const timber = new THREE.MeshStandardMaterial({
    color: "#be9c72",
    map: woodTexture(),
    roughness: 1,
  });
  const frame = material(
    loft ? "#5e605a" : shed ? "#8d7050" : "#e8e2d4",
    loft ? 0.45 : 0,
  );
  const clay = material("#b97552");
  const green = material("#657955");
  const jute = material(options.weathered ? "#8b7c68" : "#c4aa7f");
  for (let board = 0; board < 22; board++) {
    box(
      room,
      [0.217, 0.04, 4.4],
      floor,
      point(-2.3 + board * 0.22, -0.03, 0.15),
    );
  }
  box(room, [4.85, 3.3, 0.09], wall, point(0, 1.62, -1.95));
  box(room, [0.09, 3.3, 4.4], wall, point(-2.45, 1.62, 0.2));
  box(room, [4.85, 0.09, 0.07], timber, point(0, 0.06, -1.88));
  const daylight = new THREE.MeshBasicMaterial({
    color: shed ? "#dcd6b6" : "#e7edf0",
  });
  box(room, [1.35, 1.28, 0.035], daylight, point(-0.88, 1.91, -1.885));
  for (const x of [-1.57, -0.88, -0.19])
    box(room, [0.035, 1.36, 0.075], frame, point(x, 1.91, -1.85));
  for (const y of [1.24, 1.91, 2.58])
    box(room, [1.42, 0.035, 0.075], frame, point(-0.88, y, -1.85));
  box(room, [1.52, 0.07, 0.2], timber, point(-0.88, 1.2, -1.8));
  if (shed) {
    for (let slat = 0; slat < 9; slat++)
      box(
        room,
        [0.012, 3.25, 0.012],
        timber,
        point(-2.1 + slat * 0.53, 1.62, -1.89),
      );
  }
  const rug = mesh(
    room,
    new THREE.CylinderGeometry(1.1, 1.1, 0.008, 64),
    material("#d3c0a0"),
    point(0, 0.0, 0.42),
  );
  rug.scale.z = 0.83;
  for (let ring = 1; ring <= 13; ring++) {
    const fiber = mesh(
      room,
      new THREE.TorusGeometry(ring * 0.075, 0.003, 3, 64),
      material("#bda684"),
      point(0, 0.006, 0.42),
    );
    fiber.rotation.x = Math.PI / 2;
    fiber.scale.y = 0.83;
  }
  if (loft) {
    rod(room, point(-2.2, 2.91, -0.9), point(2.05, 2.91, -0.9), 0.045, frame);
    for (const x of [-1.8, 1.8])
      rod(room, point(x, 2.91, -1.9), point(x, 2.91, -0.9), 0.027, frame);
  } else {
    box(room, [4.4, 0.14, 0.15], timber, point(0, 2.92, -0.91));
    for (const x of [-2, 2])
      box(room, [0.1, 2.95, 0.1], timber, point(x, 1.44, -0.91));
  }
  box(room, [0.88, 0.06, 0.35], timber, point(1.55, 0.64, -1.66));
  plant(room, point(1.56, 0.67, -1.66), 0.9, clay, green);
  plant(room, point(-1.6, 0.01, 0.25), 1.9, clay, green);
  if (shed) {
    mesh(
      room,
      new THREE.CylinderGeometry(0.2, 0.17, 0.28, 18),
      clay,
      point(1.52, 0.14, 0.15),
    );
    mesh(
      room,
      new THREE.CylinderGeometry(0.16, 0.13, 0.22, 18),
      clay,
      point(1.83, 0.11, -0.02),
    );
  }
  if (options.decorations) {
    // A short overhead arm brings the hanging point directly over the seat.
    if (loft)
      rod(room, point(0, 2.91, -0.9), point(stoolCenter.x, 2.91, stoolCenter.z), 0.035, frame);
    else
      box(room, [0.11, 0.12, stoolCenter.z + 0.91], timber, point(0, 2.92, (stoolCenter.z - 0.91) / 2));
    cord(
      room,
      [
        point(-1.8, 2.87, -0.88),
        point(-0.9, 2.58, -0.88),
        point(0, 2.49, -0.88),
        point(0.9, 2.58, -0.88),
        point(1.8, 2.87, -0.88),
      ],
      0.014,
      jute,
    );
    const paper = material(shed ? "#dbc9a7" : loft ? "#bd8764" : "#b3bb9a");
    for (let flag = 0; flag < 7; flag++) {
      const x = -1.4 + flag * 0.46;
      const y = 2.49 + 0.12 * x * x;
      const shape = new THREE.Shape();
      shape.moveTo(-0.08, 0);
      shape.lineTo(0.08, 0);
      shape.lineTo(0, -0.18);
      shape.closePath();
      const pennant = mesh(
        room,
        new THREE.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false }),
        paper,
        point(x, y - 0.02, -0.88),
      );
      pennant.rotation.y = flag % 2 ? 0.18 : -0.14;
    }
    const hangingPot = point(stoolCenter.x, 2.15, stoolCenter.z);
    plant(room, hangingPot, 0.85, clay, green);
    for (const angle of [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3]) {
      cord(
        room,
        [
          point(hangingPot.x, 2.9, hangingPot.z),
          point(
            hangingPot.x + Math.cos(angle) * 0.1,
            2.53,
            hangingPot.z + Math.sin(angle) * 0.1,
          ),
          hangingPot
            .clone()
            .add(point(Math.cos(angle) * 0.13, 0.13, Math.sin(angle) * 0.13)),
        ],
        0.011,
        jute,
      );
    }
  }
  const entries = cartStack(options.cart);
  const visual = entries.length > 1 ? createBagStack(options, entries) : null;
  const stool = visual?.stool ?? createStool({ ...options, product: entries[0]?.product ?? options.product });
  room.add(stool);
  return { room, stool, entries, visual };
}

function createBagStack(options: RoomOptions, entries: ReturnType<typeof cartStack>) {
  const stack = new THREE.Group();
  stack.position.copy(stoolCenter);
  const matrix = new THREE.Matrix4();
  const transforms = entries.map((entry) => ({
    position: point(entry.x, entry.y, entry.z),
    rotation: new THREE.Quaternion().setFromAxisAngle(up, entry.yaw),
  }));
  const slots: { instances: THREE.InstancedMesh; indices: number[] }[] = [];
  // Merge each prototype by material and instance its repeated copies. The
  // largest bag stays a small number of draw calls rather than thousands.
  for (const product of new Set(entries.map((entry) => entry.product))) {
    const copies = entries.map((entry, index) => ({ entry, index })).filter(({ entry }) => entry.product === product);
    const prototype = createStool({ ...options, product });
    const surfaces = new Map<THREE.Material, THREE.BufferGeometry[]>();
    prototype.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.updateMatrix();
      const surface = object.material as THREE.Material;
      const geometries = surfaces.get(surface) ?? [];
      geometries.push(object.geometry.clone().applyMatrix4(object.matrix));
      surfaces.set(surface, geometries);
      object.geometry.dispose();
    });
    for (const [surface, geometries] of surfaces) {
      // The procedural stool uses ungrouped, indexed geometry throughout.
      const merged = mergeGeometries(geometries, false)!;
      for (const geometry of geometries) geometry.dispose();
      const instances = new THREE.InstancedMesh(merged, surface, copies.length);
      copies.forEach(({ entry }, index) => {
        matrix.compose(
          point(entry.x, entry.y, entry.z),
          new THREE.Quaternion().setFromEuler(new THREE.Euler(0, entry.yaw, 0)),
          point(entry.scale, entry.scale, entry.scale),
        );
        instances.setMatrixAt(index, matrix);
      });
      instances.instanceMatrix.needsUpdate = true;
      instances.computeBoundingBox();
      instances.computeBoundingSphere();
      instances.castShadow = instances.receiveShadow = true;
      instances.userData.stackIndices = copies.map((copy) => copy.index);
      slots.push({ instances, indices: instances.userData.stackIndices });
      stack.add(instances);
    }
  }
  return {
    stool: stack,
    setPose(index: number, position: { x: number; y: number; z: number }, rotation: { x: number; y: number; z: number; w: number }) {
      transforms[index].position.set(position.x, position.y, position.z);
      transforms[index].rotation.set(rotation.x, rotation.y, rotation.z, rotation.w);
    },
    commit() {
      for (const { instances, indices } of slots) {
        indices.forEach((entryIndex, index) => {
          const pose = transforms[entryIndex];
          const scale = entries[entryIndex].scale;
          matrix.compose(pose.position, pose.rotation, point(scale, scale, scale));
          instances.setMatrixAt(index, matrix);
        });
        instances.instanceMatrix.needsUpdate = true;
        instances.computeBoundingBox();
        instances.computeBoundingSphere();
      }
    },
  };
}

function disposeObject(object: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  const textures = new Set<THREE.Texture>();
  object.traverse((child) => {
    if (!(child instanceof THREE.Mesh)) return;
    if (child instanceof THREE.InstancedMesh) child.dispose();
    geometries.add(child.geometry);
    for (const surface of Array.isArray(child.material)
      ? child.material
      : [child.material]) {
      materials.add(surface);
      for (const value of Object.values(surface))
        if (value instanceof THREE.Texture) textures.add(value);
    }
  });
  for (const item of geometries) item.dispose();
  for (const item of textures) item.dispose();
  for (const item of materials) item.dispose();
}

export function createRoomRenderer(
  container: HTMLDivElement,
  onInteraction: (interaction: StoolInteraction) => void,
): RoomController {
  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.setClearColor("#e7e0d5");
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.setAttribute(
    "aria-label",
    "Interactive 3D stool room. Drag to orbit. Right-click a stool to wobble the arrangement, or use Give it a wobble. Reset restores it.",
  );
  renderer.domElement.setAttribute("role", "img");
  container.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight("#fff8eb", "#9e8a74", 2.2));
  const sun = new THREE.DirectionalLight("#fff1d7", 3.1);
  sun.position.set(-2.5, 5, 3.5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, {
    left: -4,
    right: 4,
    top: 4,
    bottom: -4,
    near: 0.5,
    far: 14,
  });
  sun.shadow.normalBias = 0.035;
  scene.add(sun);
  const fill = new THREE.DirectionalLight("#dae7ed", 0.65);
  fill.position.set(4, 2, -1);
  scene.add(fill);
  const camera = new THREE.PerspectiveCamera(39, 1, 0.1, 30);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.enablePan = false;
  controls.mouseButtons.RIGHT = null;
  controls.minDistance = 3;
  controls.maxDistance = 9;
  controls.minPolarAngle = 0.48;
  controls.maxPolarAngle = Math.PI / 2 - 0.06;
  controls.minAzimuthAngle = -0.12;
  controls.maxAzimuthAngle = Math.PI / 2 - 0.1;
  controls.target.set(0, 1.28, -0.1);
  let stage: THREE.Group | null = null;
  let stool: THREE.Group | null = null;
  let motion: ReturnType<typeof createStoolMotion> | null = null;
  let physics: StackPhysics | null = null;
  let visual: ReturnType<typeof createBagStack> | null = null;
  let version = 0;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const glowMaterials = new Map<THREE.MeshStandardMaterial, { color: THREE.Color; intensity: number }>();
  let hovered = false;
  let frame: number | null = null;
  let visible = true;
  let disposed = false;
  const render = (now: number) => {
    frame = null;
    if (disposed || !visible) return;
    const moving = controls.update();
    const shaking = physics ? physics.tick(now) : motion?.tick(now);
    if (physics) visual?.commit();
    renderer.render(scene, camera);
    if (moving || shaking) requestRender();
  };
  const requestRender = () => {
    if (!disposed && visible && frame === null)
      frame = requestAnimationFrame(render);
  };
  const reset = () => {
    camera.position.set(4.15, 3.05, 5.3);
    controls.target.set(0, 1.28, -0.1);
    controls.update();
    motion?.reset();
    physics?.reset();
    visual?.commit();
    requestRender();
  };
  const setHovered = (value: boolean) => {
    if (hovered === value) return;
    hovered = value;
    for (const [surface, original] of glowMaterials) {
      surface.emissive.copy(value ? new THREE.Color("#d8a864") : original.color);
      surface.emissiveIntensity = value ? 0.22 : original.intensity;
    }
    renderer.domElement.style.cursor = value ? "pointer" : "grab";
    requestRender();
  };
  const hitStool = (event: MouseEvent) => {
    if (!stool) return null;
    const bounds = renderer.domElement.getBoundingClientRect();
    pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1);
    scene.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    raycaster.setFromCamera(pointer, camera);
    return raycaster.intersectObject(stool, true)[0] ?? null;
  };
  const shake = (hit?: StackHit) => {
    if (physics) physics.impulse(hit); else motion?.shake(performance.now());
    requestRender();
  };
  const pointerMove = (event: PointerEvent) => {
    if (event.pointerType !== "touch") setHovered(!!hitStool(event));
  };
  const pointerLeave = () => setHovered(false);
  const contextMenu = (event: MouseEvent) => {
    const hit = hitStool(event);
    if (!hit) return;
    event.preventDefault();
    const index = hit.instanceId === undefined ? undefined : hit.object.userData.stackIndices?.[hit.instanceId];
    shake(index === undefined ? undefined : { index, point: stool!.worldToLocal(hit.point.clone()) });
  };
  renderer.domElement.addEventListener("pointermove", pointerMove);
  renderer.domElement.addEventListener("pointerleave", pointerLeave);
  renderer.domElement.addEventListener("contextmenu", contextMenu);
  const resize = () => {
    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    requestRender();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(container);
  const visibility = new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting;
      if (visible) requestRender();
    },
    { rootMargin: "150px" },
  );
  visibility.observe(container);
  controls.addEventListener("change", requestRender);
  reset();
  resize();
  return {
    update(options) {
      if (disposed) return;
      const current = ++version;
      physics?.dispose();
      physics = null;
      motion = null;
      visual = null;
      setHovered(false);
      glowMaterials.clear();
      if (stage) {
        scene.remove(stage);
        disposeObject(stage);
      }
      const room = createRoom(options);
      visual = room.visual;
      stage = room.room;
      stool = room.stool;
      stool.traverse((object) => {
        if (!(object instanceof THREE.Mesh)) return;
        for (const surface of Array.isArray(object.material) ? object.material : [object.material]) {
          if (surface instanceof THREE.MeshStandardMaterial && !glowMaterials.has(surface))
            glowMaterials.set(surface, { color: surface.emissive.clone(), intensity: surface.emissiveIntensity });
        }
      });
      const condition = room.entries.length
        ? room.entries.some((entry) => entry.product.condition === "Extra rickety") ? "Extra rickety"
          : room.entries.every((entry) => entry.product.condition === "Less rickety") ? "Less rickety" : "Rickety"
        : options.product.condition;
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (room.visual) {
        onInteraction({ state: "preparing", shakes: 0, physical: true });
        import("./stack-physics").then((module) =>
          module.createStackPhysics(room.entries, room.visual!.setPose, onInteraction, reduced),
        ).then((simulation) => {
          if (disposed || current !== version) { simulation.dispose(); return; }
          physics = simulation;
          physics.reset();
          visual?.commit();
          requestRender();
        }).catch((error) => {
          if (disposed || current !== version) return;
          console.warn("The stack physics could not start; using the simple wobble.", error);
          motion = createStoolMotion(room.stool, condition, onInteraction, reduced, true);
          motion.reset();
          requestRender();
        });
      } else {
        motion = createStoolMotion(stool, condition, onInteraction, reduced);
        motion.reset();
      }
      scene.add(stage);
      renderer.setClearColor(
        options.location === "sunroom"
          ? "#eae8de"
          : options.location === "shed"
            ? "#dfd1bf"
            : "#e3ddd3",
      );
      requestRender();
    },
    rotate(direction) {
      const offset = camera.position.clone().sub(controls.target);
      offset.applyAxisAngle(up, direction * 0.18);
      camera.position.copy(controls.target).add(offset);
      controls.update();
      requestRender();
    },
    zoom(direction) {
      const offset = camera.position.clone().sub(controls.target);
      const distance = THREE.MathUtils.clamp(
        offset.length() * (direction > 0 ? 0.85 : 1.18),
        controls.minDistance,
        controls.maxDistance,
      );
      camera.position.copy(controls.target).add(offset.setLength(distance));
      controls.update();
      requestRender();
    },
    reset,
    shake,
    dispose() {
      disposed = true;
      version++;
      physics?.dispose();
      if (frame !== null) cancelAnimationFrame(frame);
      observer.disconnect();
      visibility.disconnect();
      controls.removeEventListener("change", requestRender);
      controls.dispose();
      renderer.domElement.removeEventListener("pointermove", pointerMove);
      renderer.domElement.removeEventListener("pointerleave", pointerLeave);
      renderer.domElement.removeEventListener("contextmenu", contextMenu);
      glowMaterials.clear();
      if (stage) disposeObject(stage);
      sun.shadow.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      renderer.domElement.remove();
    },
  };
}
