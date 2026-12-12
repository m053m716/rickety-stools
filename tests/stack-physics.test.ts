import { expect, test } from "bun:test";
import * as THREE from "three";
import { cartStack } from "../src/cart-stack";
import { createStackPhysics } from "../src/stack-physics";
import { stoolShape } from "../src/stool-shape";

const entries = () => cartStack([{ id: "industrial-extra", quantity: 3, rope: "Natural fray" }]);

test("a cursor hit pushes the nearest edge on the top stool and couples distinct bodies", async () => {
  const stack = entries();
  const physics = await createStackPhysics(stack, () => {}, () => {});
  try {
    const top = stack[2];
    const shape = stoolShape(top.product);
    const point = new THREE.Vector3(-shape.halfWidth * top.scale, shape.seatTop * top.scale, 0)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), top.yaw).add(new THREE.Vector3(top.x, top.y, top.z));
    physics.impulse({ index: 0, point });
    expect(physics.snapshot().state.edge).toBe("left");
    expect(physics.snapshot().state.target).toBe(2);
    expect(physics.snapshot().links).toBe(3);
    const start = performance.now();
    for (let i = 1; i <= 60; i++) physics.tick(start + i * 16.667);
    const poses = physics.snapshot().poses;
    expect(Math.abs(poses[0].rotation.z) + Math.abs(poses[0].rotation.x)).toBeGreaterThan(0.001);
    expect(Math.abs(poses[2].rotation.z - poses[0].rotation.z) + Math.abs(poses[2].rotation.x - poses[0].rotation.x)).toBeGreaterThan(0.005);
    expect(poses.every((pose) => Object.values(pose.position).every(Number.isFinite))).toBe(true);
  } finally { physics.dispose(); }
});

test("the wobble button chooses a random edge; reset removes links and restores every body", async () => {
  const stack = entries();
  const physics = await createStackPhysics(stack, () => {}, () => {});
  try {
    for (const [value, edge] of [[0, "left"], [0.26, "right"], [0.51, "front"], [0.99, "back"]] as const) {
      physics.reset();
      physics.impulse(undefined, () => value);
      expect(physics.snapshot().state.edge).toBe(edge);
    }
    const start = performance.now();
    for (let i = 1; i <= 100; i++) physics.tick(start + i * 16.667);
    physics.reset();
    const restored = physics.snapshot();
    expect(restored.links).toBe(0);
    expect(restored.state.shakes).toBe(0);
    restored.poses.forEach((pose, index) => {
      expect(pose.position.x).toBeCloseTo(stack[index].x, 5);
      expect(pose.position.y).toBeCloseTo(stack[index].y, 5);
      expect(pose.position.z).toBeCloseTo(stack[index].z, 5);
    });
  } finally { physics.dispose(); }
});

test("two stronger impulses break the joints and produce a finite, nonrigid tumble", async () => {
  const stack = cartStack([{ id: "industrial-extra", quantity: 4, rope: "Natural fray" }]);
  const physics = await createStackPhysics(stack, () => {}, () => {});
  try {
    for (let i = 0; i < 2; i++) physics.impulse(undefined, () => 0.51);
    const start = performance.now();
    for (let i = 1; i <= 360; i++) physics.tick(start + i * 16.667);
    const result = physics.snapshot();
    expect(result.state.state).toBe("fallen");
    expect(result.links).toBeLessThan(4);
    expect(result.poses[0].rotation).not.toEqual(result.poses[3].rotation);
    for (const pose of result.poses) {
      expect(Object.values(pose.position).every(Number.isFinite)).toBe(true);
      expect(Object.values(pose.rotation).every(Number.isFinite)).toBe(true);
      expect(Math.abs(pose.position.x)).toBeLessThan(4);
      expect(Math.abs(pose.position.z)).toBeLessThan(4);
      expect(pose.position.y).toBeGreaterThan(-0.4);
    }
  } finally { physics.dispose(); }
});
