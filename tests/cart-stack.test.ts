import { expect, test } from "bun:test";
import { cartStack } from "../src/cart-stack";
import { products } from "../src/store";
import { stoolShape } from "../src/stool-shape";

test("bag stacks preserve product styles and quantities", () => {
  const entries = cartStack([
    { id: "industrial-extra", quantity: 2, rope: "Natural fray" },
    { id: "boho-less", quantity: 1, rope: "No rope, thank you" },
  ]);
  expect(entries.map((entry) => entry.product.id)).toEqual([
    "industrial-extra", "industrial-extra", "boho-less",
  ]);
  expect(entries[1].y).toBeGreaterThan(entries[0].y);
  expect(entries[2].y).toBeGreaterThan(entries[1].y);
  for (const entry of entries.slice(1)) {
    const below = entries[entry.support!];
    const shape = stoolShape(entry.product);
    const support = stoolShape(below.product);
    expect(entry.y + shape.footBottom * entry.scale).toBeCloseTo(below.y + support.seatTop * below.scale + 0.004 * entry.scale, 5);
    const outerFoot = (shape.foot + shape.radius) * entry.scale;
    expect(Math.hypot(outerFoot / (support.halfWidth * below.scale), outerFoot / (support.halfDepth * below.scale))).toBeLessThan(1);
  }
});

test("a fifth stool starts another tower and removed quantities disappear", () => {
  const item = { id: "farmhouse", quantity: 7, rope: "Natural fray" as const };
  const entries = cartStack([item]);
  expect(entries).toHaveLength(7);
  expect(entries[3].support).toBe(2);
  expect(entries[4].support).toBeNull();
  expect(entries[4].x).not.toBe(entries[0].x);
  expect(cartStack([{ ...item, quantity: 2 }])).toHaveLength(2);
  expect(cartStack([])).toEqual([]);
});

test("a full 162-stool bag fits within the room without dropping any stools", () => {
  const entries = cartStack(products.map((product) => ({ id: product.id, quantity: 9, rope: "Natural fray" })));
  expect(entries).toHaveLength(162);
  for (const entry of entries) {
    expect(entry.scale).toBeGreaterThan(0);
    expect(Math.abs(entry.x) + 0.4 * entry.scale).toBeLessThan(2);
    expect(Math.abs(entry.z) + 0.4 * entry.scale).toBeLessThan(1.8);
    expect(entry.y + 2 * entry.scale).toBeLessThan(2.5);
  }
});

test("unknown and malformed quantities do not create phantom stools", () => {
  expect(cartStack([
    { id: "missing", quantity: 2, rope: "Natural fray" },
    { id: "farmhouse", quantity: NaN, rope: "Natural fray" },
    { id: "boho-less", quantity: -1, rope: "Natural fray" },
  ])).toEqual([]);
});

test("a tall back that obstructs the next seat starts another tower", () => {
  const entries = cartStack([{ id: "boho-extra", quantity: 2, rope: "Natural fray" }]);
  expect(entries[0].support).toBeNull();
  expect(entries[1].support).toBeNull();
  expect(entries[0].tower).not.toBe(entries[1].tower);
});
