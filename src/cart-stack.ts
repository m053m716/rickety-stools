import { products, type CartItem, type Product } from "./store";

export type StackEntry = {
  product: Product;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
};

// Nest up to six stools per tower, then start another beside it. Scale the
// complete arrangement to keep even a full bag inside the little room.
export function cartStack(items: readonly CartItem[]): StackEntry[] {
  const inventory = items.flatMap((item) => {
    const product = products.find((candidate) => candidate.id === item.id);
    if (!product || !Number.isFinite(item.quantity)) return [];
    return Array.from({ length: Math.max(0, Math.min(9, Math.floor(item.quantity))) }, () => product);
  });
  if (!inventory.length) return [];
  const levels = Math.min(6, inventory.length);
  const towers = Math.ceil(inventory.length / 6);
  const columns = Math.min(3, towers);
  const rows = Math.ceil(towers / columns);
  const tallest = Math.max(...inventory.map((product) =>
    Math.min(1.27, Math.max(0.72, product.height / 62)) +
    (product.category === "Boho" && !["boho-less", "wicker-wanderer"].includes(product.id) ? 0.77 :
      product.category === "Mid-century" && product.id !== "seventies" ? 0.38 : 0.12),
  ));
  const scale = Math.min(1, 1.98 / (tallest + (levels - 1) * 0.36), 3.6 / (columns * 0.95), 3.1 / (rows * 0.95));
  return inventory.map((product, index) => {
    const tower = Math.floor(index / 6);
    const level = index % 6;
    return {
      product,
      x: ((tower % columns) - (columns - 1) / 2) * 0.95 * scale + Math.sin(level * 2.1) * 0.025 * scale,
      y: level * 0.36 * scale,
      z: (Math.floor(tower / columns) - (rows - 1) / 2) * 0.95 * scale,
      yaw: -0.24 + (level % 2 ? 0.16 : -0.12) * Math.min(1, level),
      scale,
    };
  });
}
