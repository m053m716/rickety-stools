import { describe, expect, test } from "bun:test";
import { cleanCart, createDemoOrder, products } from "../src/store";
describe("demo order boundaries", () => {
  test("orders are always demo records with zero total", () => {
    const order = createDemoOrder(
      [{ id: products[0].id, quantity: 9, rope: "Natural fray" }],
      "  Guest  ",
    );
    expect(order.demo).toBe(true);
    expect(order.total).toBe(0);
    expect(order.id).toStartWith("RS-DEMO-");
    expect(order.stage).toBe(0);
    expect(order.name).toBe("Guest");
    expect(order.items[0].rope).toBe("Natural fray");
    expect(order).not.toHaveProperty("payment");
    expect(order).not.toHaveProperty("address");
  });
  test("empty or invalid carts cannot produce orders", () => {
    expect(() => createDemoOrder([], "")).toThrow();
    expect(() =>
      createDemoOrder(
        [{ id: "unknown", quantity: 1, rope: "Natural fray" }],
        "",
      ),
    ).toThrow();
  });
  test("untrusted saved carts have bounded quantities and known options", () => {
    expect(
      cleanCart([
        { id: "farmhouse", quantity: 1000, rope: "anything" },
        { id: "farmhouse", quantity: 1 },
        { id: "industrial", quantity: -4, rope: "Weathered fray" },
        { id: "unknown", quantity: 3 },
        null,
      ]),
    ).toEqual([
      { id: "farmhouse", quantity: 9, rope: "No rope, thank you" },
      { id: "industrial", quantity: 1, rope: "Weathered fray" },
    ]);
    expect(cleanCart("malformed")).toEqual([]);
  });
});
