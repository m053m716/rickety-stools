import type { Product } from "./store";

export function stoolShape(product: Product) {
  const metal = product.category === "Industrial";
  const mid = product.category === "Mid-century";
  const boho = product.category === "Boho";
  const size = metal || mid ? 0.64 : 0.72;
  const height = Math.min(1.27, Math.max(0.72, product.height / 62));
  const round = !metal || product.id === "industrial-extra";
  const halfWidth = round ? size * (mid ? 0.49 : boho ? 0.52 : 0.53) : size / 2;
  const halfDepth = round ? halfWidth * (!mid && !boho ? 0.87 : 1) : size * 0.43;
  const radius = metal ? 0.033 : boho ? 0.04 : 0.057;
  const back = (mid && product.id !== "seventies") ||
    (boho && product.id !== "boho-less" && product.id !== "wicker-wanderer");
  const seatTop = height + (mid ? 0.135 : metal ? 0.045 : boho ? 0.05 : 0.055);
  // Low end of the splayed leg's circular end cap.
  const footBottom = 0.03 - radius * 0.78 * Math.sin(Math.atan2(size * 0.15 * Math.SQRT2, height - 0.1));
  return { size, height, round, halfWidth, halfDepth, radius, back,
    backHeight: boho ? 0.77 : 0.38, seatTop, footBottom,
    foot: size * 0.49, legTop: size * 0.34 };
}

export function supportingScale(lower: Product, upper: Product) {
  const support = stoolShape(lower);
  const top = stoolShape(upper);
  const outerFoot = top.foot + top.radius;
  const fit = support.round
    ? 0.92 / Math.hypot(outerFoot / support.halfWidth, outerFoot / support.halfDepth)
    : Math.min((support.halfWidth - 0.025) / outerFoot, (support.halfDepth - 0.025) / outerFoot);
  const ratio = Math.min(0.76, fit);
  // A tall back would occupy the next seat: start a new tower instead.
  return support.back && support.backHeight + 0.08 > top.height * ratio ? null : ratio;
}
