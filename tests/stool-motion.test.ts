import { expect, test } from "bun:test";
import * as THREE from "three";
import { createStoolMotion, type StoolInteraction } from "../src/stool-motion";

function fixture(condition: "Extra rickety" | "Less rickety" | "Rickety", reduced = false) {
  const stool = new THREE.Group();
  stool.position.set(0, 0.025, 0.48);
  stool.rotation.y = -0.24;
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1, 0.08));
  leg.position.set(0.25, 0.5, 0.25);
  const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.1));
  seat.position.y = 1;
  stool.add(leg, seat);
  let state: StoolInteraction = { state: "steady", shakes: 0 };
  const motion = createStoolMotion(stool, condition, (next) => { state = next; }, reduced);
  return { stool, leg, seat, motion, state: () => state };
}

test("a nudge visibly rocks the stool, settles, and retains accumulated wear", () => {
  const { stool, motion, state } = fixture("Rickety");
  motion.shake(100);
  expect(motion.tick(150)).toBe(true);
  expect(Math.abs(stool.rotation.z)).toBeGreaterThan(0.01);
  expect(motion.tick(800)).toBe(false);
  expect(stool.rotation.z).toBe(0);
  expect(state()).toEqual({ state: "steady", shakes: 1 });
  motion.shake(900);
  expect(state().shakes).toBe(2);
});

test("extra-rickety stools collapse into separate pieces and reset exactly", () => {
  const { stool, leg, seat, motion, state } = fixture("Extra rickety");
  const original = stool.children.map((part) => ({ position: part.position.clone(), quaternion: part.quaternion.clone() }));
  for (let i = 0; i < 4; i++) motion.shake(i * 10);
  expect(state().state).toBe("collapsing");
  expect(motion.tick(500)).toBe(true);
  expect(seat.position.y).toBeLessThan(1);
  expect(motion.tick(1200)).toBe(false);
  expect(state().state).toBe("collapsed");
  expect(leg.position.equals(original[0].position)).toBe(false);
  stool.updateMatrixWorld(true);
  for (const part of stool.children) {
    expect(new THREE.Box3().setFromObject(part, true).min.y).toBeCloseTo(0.02, 5);
  }
  motion.shake(1300);
  expect(state().shakes).toBe(4);
  motion.reset();
  expect(state()).toEqual({ state: "steady", shakes: 0 });
  stool.children.forEach((part, index) => {
    expect(part.position.equals(original[index].position)).toBe(true);
    expect(part.quaternion.equals(original[index].quaternion)).toBe(true);
  });
});

test("less-rickety stools tolerate more nudges, then topple onto the floor", () => {
  const { stool, motion, state } = fixture("Less rickety");
  for (let i = 0; i < 8; i++) motion.shake(i * 10);
  expect(state().state).toBe("shaking");
  motion.shake(100);
  expect(state().state).toBe("toppling");
  expect(motion.tick(500)).toBe(true);
  expect(new THREE.Box3().setFromObject(stool, true).min.y).toBeCloseTo(0.02, 5);
  expect(motion.tick(1200)).toBe(false);
  expect(state()).toEqual({ state: "fallen", shakes: 9 });
  expect(Math.abs(stool.rotation.z)).toBeCloseTo(Math.PI / 2);
  motion.reset();
  expect(stool.position.toArray()).toEqual([0, 0.025, 0.48]);
  expect(stool.rotation.z).toBe(0);
});

test("reduced motion keeps the same interaction with a smaller, shorter wobble", () => {
  const { stool, motion, state } = fixture("Rickety", true);
  motion.shake(0);
  motion.tick(35);
  expect(Math.abs(stool.rotation.z)).toBeLessThan(0.008);
  expect(motion.tick(160)).toBe(false);
  expect(state().state).toBe("steady");
});
