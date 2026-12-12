import RAPIER from "@dimforge/rapier3d-compat";
import * as THREE from "three";
import type { StackEntry } from "./cart-stack";
import { stoolShape } from "./stool-shape";
import type { StoolInteraction } from "./stool-motion";

export type WobbleEdge = "left" | "right" | "front" | "back";
type Vector = { x: number; y: number; z: number };
type Rotation = Vector & { w: number };
export type StackHit = { index: number; point: Vector };
export type StackPhysics = Awaited<ReturnType<typeof createStackPhysics>>;
let ready: Promise<void> | undefined;
const edges: WobbleEdge[] = ["left", "right", "front", "back"];
const vector = (v: Vector) => new THREE.Vector3(v.x, v.y, v.z);
const quaternion = (q: Rotation) => new THREE.Quaternion(q.x, q.y, q.z, q.w);

export async function createStackPhysics(
  entries: readonly StackEntry[],
  onPose: (index: number, position: Vector, rotation: Rotation) => void,
  onChange: (state: StoolInteraction) => void,
  reducedMotion = false,
) {
  await (ready ??= RAPIER.init());
  const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
  world.timestep = 1 / 120;
  world.numSolverIterations = 8;
  const floor = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
  world.createCollider(RAPIER.ColliderDesc.cuboid(2.45, 0.05, 2.2)
    .setTranslation(0, -0.055, -0.28).setFriction(0.8), floor);
  for (const [x, z, hx, hz] of [[-2.45, -0.28, 0.03, 2.2], [2.45, -0.28, 0.03, 2.2], [0, -2.48, 2.45, 0.03], [0, 1.92, 2.45, 0.03]]) {
    world.createCollider(RAPIER.ColliderDesc.cuboid(hx, 2, hz).setTranslation(x, 2, z), floor);
  }
  const bodies = entries.map((entry) => {
    const s = entry.scale;
    const shape = stoolShape(entry.product);
    const rotation = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), entry.yaw);
    const body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(entry.x, entry.y, entry.z).setRotation(rotation)
      .setLinearDamping(reducedMotion ? 2.5 : 0.45)
      .setAngularDamping(reducedMotion ? 3 : 0.7)
      .setAdditionalMass(Math.max(0.06, s ** 3 * 2))
      .setCcdEnabled(true));
    const attach = (collider: RAPIER.ColliderDesc) => world.createCollider(collider
      .setDensity(20).setFriction(0.75).setRestitution(0.04), body);
    const halfSeat = (shape.seatTop - shape.height + 0.045) / 2;
    const seatY = shape.seatTop - halfSeat;
    if (shape.round) {
      const vertices: number[] = [];
      for (const y of [-halfSeat * s, halfSeat * s]) {
        for (let i = 0; i < 20; i++) {
          const angle = i / 20 * Math.PI * 2;
          vertices.push(Math.cos(angle) * shape.halfWidth * s, y, Math.sin(angle) * shape.halfDepth * s);
        }
      }
      attach(RAPIER.ColliderDesc.convexHull(new Float32Array(vertices))!.setTranslation(0, seatY * s, 0));
    } else attach(RAPIER.ColliderDesc.cuboid(shape.halfWidth * s, halfSeat * s, shape.halfDepth * s).setTranslation(0, seatY * s, 0));
    for (const x of [-1, 1]) for (const z of [-1, 1]) {
      const start = new THREE.Vector3(x * shape.foot, 0.03, z * shape.foot).multiplyScalar(s);
      const end = new THREE.Vector3(x * shape.legTop, shape.height - 0.065, z * shape.legTop).multiplyScalar(s);
      const direction = end.clone().sub(start);
      const center = start.clone().add(end).multiplyScalar(0.5);
      attach(RAPIER.ColliderDesc.cuboid(shape.radius * 0.78 * s, direction.length() / 2, shape.radius * 0.78 * s)
        .setTranslation(center.x, center.y, center.z)
        .setRotation(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize())));
    }
    if (shape.back) {
      attach(RAPIER.ColliderDesc.cuboid(0.29 * s, shape.backHeight * 0.45 * s, 0.025 * s)
        .setTranslation(0, (shape.height + shape.backHeight * 0.5) * s, -0.28 * s));
    }
    body.recomputeMassPropertiesFromColliders();
    body.sleep();
    return body;
  });
  const links: { joint: RAPIER.ImpulseJoint; child: number; parent: number | null }[] = [];
  let state: StoolInteraction = { state: "steady", shakes: 0, physical: true };
  let active = false;
  let disposed = false;
  let last = 0;
  let accumulator = 0;
  let simulated = 0;
  let quiet = 0;
  let broken = false;
  const publish = (patch: Partial<StoolInteraction>) => {
    state = { ...state, ...patch };
    onChange(state);
  };
  const sync = () => bodies.forEach((body, index) => onPose(index, body.translation(), body.rotation()));
  const localPoint = (body: RAPIER.RigidBody, worldPoint: THREE.Vector3) =>
    worldPoint.clone().sub(vector(body.translation())).applyQuaternion(quaternion(body.rotation()).invert());
  const supportLinks = (edge: WobbleEdge) => {
    entries.forEach((entry, index) => {
      const body = bodies[index];
      const shape = stoolShape(entry.product);
      const anchor = new THREE.Vector3(
        edge === "left" ? -shape.foot : edge === "right" ? shape.foot : 0,
        shape.footBottom,
        edge === "front" ? shape.foot : edge === "back" ? -shape.foot : 0,
      ).multiplyScalar(entry.scale);
      const worldAnchor = anchor.clone().applyQuaternion(quaternion(body.rotation())).add(vector(body.translation()));
      const parent = entry.support === null ? floor : bodies[entry.support];
      const joint = world.createImpulseJoint(RAPIER.JointData.spherical(localPoint(parent, worldAnchor), anchor), parent, body, true);
      joint.setContactsEnabled(true);
      links.push({ joint, child: index, parent: entry.support });
    });
  };
  return {
    impulse(hit?: StackHit, random = Math.random) {
      if (disposed) return;
      const tower = hit ? entries[hit.index]?.tower : undefined;
      const candidates = entries.map((entry, index) => ({ entry, index }))
        .filter(({ entry }) => tower === undefined || entry.tower === tower);
      const top = candidates.reduce((a, b) =>
        bodies[a.index].translation().y + stoolShape(a.entry.product).seatTop * a.entry.scale >
        bodies[b.index].translation().y + stoolShape(b.entry.product).seatTop * b.entry.scale ? a : b);
      const body = bodies[top.index];
      const shape = stoolShape(top.entry.product);
      const s = top.entry.scale;
      const rotation = quaternion(body.rotation());
      const center = vector(body.translation());
      const points = edges.map((edge) => new THREE.Vector3(
        edge === "left" ? -shape.halfWidth * s : edge === "right" ? shape.halfWidth * s : 0,
        shape.seatTop * s,
        edge === "front" ? shape.halfDepth * s : edge === "back" ? -shape.halfDepth * s : 0,
      ).applyQuaternion(rotation).add(center));
      const edgeIndex = hit
        ? points.reduce((best, point, index) => point.distanceToSquared(vector(hit.point)) < points[best].distanceToSquared(vector(hit.point)) ? index : best, 0)
        : Math.min(3, Math.max(0, Math.floor(random() * 4)));
      if (!active && state.shakes === 0) supportLinks(edges[edgeIndex]);
      const nudge = reducedMotion ? 0.9 + state.shakes * 0.3 : 2.4 + state.shakes * 0.6;
      const strength = body.mass() * nudge * Math.max(s, 0.2) *
        (top.entry.product.condition === "Extra rickety" ? 1.3 : top.entry.product.condition === "Less rickety" ? 0.8 : 1) *
        (reducedMotion ? 0.2 : 1);
      const direction = points[edgeIndex].clone().sub(center);
      direction.y = 0;
      direction.normalize().multiplyScalar(strength);
      direction.y = -strength * 0.12;
      body.applyImpulseAtPoint(direction, points[edgeIndex], true);
      bodies.forEach((candidate) => candidate.wakeUp());
      last = performance.now();
      simulated = 0;
      active = true;
      quiet = accumulator = 0;
      publish({ state: "shaking", shakes: state.shakes + 1, edge: edges[edgeIndex], target: top.index });
    },
    tick(now: number) {
      if (!active || disposed) return false;
      accumulator += Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      let steps = 0;
      while (accumulator >= world.timestep && steps++ < 6) {
        world.step();
        simulated += world.timestep;
        accumulator -= world.timestep;
        for (let i = links.length - 1; i >= 0; i--) {
          const link = links[i];
          const relative = quaternion(bodies[link.child].rotation());
          if (link.parent !== null) relative.premultiply(quaternion(bodies[link.parent].rotation()).invert());
          const tilt = Math.acos(THREE.MathUtils.clamp(new THREE.Vector3(0, 1, 0).applyQuaternion(relative).y, -1, 1));
          const condition = entries[link.child].product.condition;
          const limit = condition === "Extra rickety" ? 0.36 : condition === "Less rickety" ? 0.72 : 0.52;
          if (tilt > limit) {
            world.removeImpulseJoint(link.joint, true);
            links.splice(i, 1);
            broken = true;
          }
        }
      }
      sync();
      const tilted = bodies.some((body) => new THREE.Vector3(0, 1, 0).applyQuaternion(quaternion(body.rotation())).y < 0.55);
      if (tilted && state.state !== "fallen") publish({ state: "fallen" });
      const still = bodies.every((body) => body.isSleeping() || (vector(body.linvel()).lengthSq() < 0.0003 && vector(body.angvel()).lengthSq() < 0.002));
      quiet = still ? quiet + steps * world.timestep : 0;
      if (quiet > 0.5 || simulated > (reducedMotion ? 2.5 : 12)) {
        bodies.forEach((body) => body.sleep());
        active = false;
        publish({ state: tilted || broken ? "fallen" : "steady" });
      }
      return active;
    },
    reset() {
      if (disposed) return;
      for (const link of links) world.removeImpulseJoint(link.joint, false);
      links.length = 0;
      bodies.forEach((body, index) => {
        const entry = entries[index];
        body.setTranslation({ x: entry.x, y: entry.y, z: entry.z }, false);
        body.setRotation(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), entry.yaw), false);
        body.setLinvel({ x: 0, y: 0, z: 0 }, false);
        body.setAngvel({ x: 0, y: 0, z: 0 }, false);
        body.resetForces(false);
        body.resetTorques(false);
        body.sleep();
      });
      active = broken = false;
      accumulator = quiet = 0;
      state = { state: "steady", shakes: 0, physical: true };
      onChange(state);
      sync();
    },
    snapshot() {
      return { state, links: links.length, poses: bodies.map((body) => ({ position: body.translation(), rotation: body.rotation() })) };
    },
    dispose() {
      if (!disposed) world.free();
      disposed = true;
    },
  };
}
