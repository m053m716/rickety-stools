import { products, type CartItem, type Product } from "./store";
import { stoolShape, supportingScale } from "./stool-shape";

export type StackEntry = {
  product: Product;
  x: number;
  y: number;
  z: number;
  yaw: number;
  scale: number;
  tower: number;
  level: number;
  support: number | null;
};

// Four levels give three coupled contacts. Each upper footprint fits inside
// the actual seat below; tall backs that obstruct a seat start another tower.
export function cartStack(items: readonly CartItem[]): StackEntry[] {
  const inventory = items.flatMap((item) => {
    const product = products.find((candidate) => candidate.id === item.id);
    if (!product || !Number.isFinite(item.quantity)) return [];
    return Array.from({ length: Math.max(0, Math.min(9, Math.floor(item.quantity))) }, () => product);
  });
  if (!inventory.length) return [];
  const entries: StackEntry[] = [];
  const tops: number[] = [];
  for (const product of inventory) {
    const tower = tops.findIndex((index) => entries[index].level < 3 && supportingScale(entries[index].product, product) !== null);
    const support = tower < 0 ? null : tops[tower];
    const below = support === null ? null : entries[support];
    const scale = below ? below.scale * supportingScale(below.product, product)! : 1;
    const shape = stoolShape(product);
    const entry: StackEntry = {
      product, scale, support, tower: tower < 0 ? tops.length : tower,
      level: below ? below.level + 1 : 0,
      x: 0, z: 0, yaw: -0.24,
      y: below
        ? below.y + stoolShape(below.product).seatTop * below.scale - shape.footBottom * scale + 0.004 * scale
        : -shape.footBottom,
    };
    if (tower < 0) tops.push(entries.length); else tops[tower] = entries.length;
    entries.push(entry);
  }
  const columns = Math.ceil(Math.sqrt(tops.length));
  const rows = Math.ceil(tops.length / columns);
  const height = Math.max(...entries.map((entry) => entry.y + (stoolShape(entry.product).height + (stoolShape(entry.product).back ? stoolShape(entry.product).backHeight : 0.14)) * entry.scale));
  const fit = Math.min(1, 1.98 / height, 3.6 / (columns * 0.95), 3.1 / (rows * 0.95));
  return entries.map((entry) => ({
    ...entry,
    x: ((entry.tower % columns) - (columns - 1) / 2) * 0.95 * fit,
    z: (Math.floor(entry.tower / columns) - (rows - 1) / 2) * 0.95 * fit,
    y: entry.y * fit - 0.003,
    scale: entry.scale * fit,
  }));
}
