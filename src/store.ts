export const products = [
  {
    id: "farmhouse",
    name: "The Farmhouse Wobbler",
    category: "Rustic",
    tagline: "Reclaimed oak. One very loosely held opinion.",
    description:
      "Weathered oak and a well-worn saddle seat. Look a little closer: one leg is working its way out of a split socket, and the front stretcher has quietly let go. Countryside character, held together by habit.",
    material: "Reclaimed oak",
    height: 46,
    badge: "THE ORIGINAL",
    image: "/images/farmhouse-rickety.webp",
    wobble: "A tenon with one foot out",
  },
  {
    id: "industrial",
    name: "The Industrial Swayer",
    category: "Industrial",
    tagline: "Steel resolve. One bolt short of commitment.",
    description:
      "A timeworn steel silhouette, rust at the joints, and a mounting bracket with a conspicuously missing bolt. One footrest weld has already resigned. A workshop original with very little keeping it together.",
    material: "Aged steel",
    height: 76,
    badge: "NEW PERSPECTIVE",
    image: "/images/industrial-rickety.webp",
    wobble: "A bracket on borrowed time",
  },
  {
    id: "midcentury",
    name: "The Mid-Century Tilter",
    category: "Mid-century",
    tagline: "Good design. A leg considering its options.",
    description:
      "Sculptural walnut meets a mustard seat, a split mounting block, and a threaded leg making a slow exit. The loose stretcher adds a little percussion. A conversation piece with a screw or two to spare.",
    material: "Walnut & upholstery",
    height: 72,
    badge: "",
    image: "/images/midcentury-rickety.webp",
    wobble: "A slowly unscrewing leg",
  },
  {
    id: "boho",
    name: "The Boho Drifter",
    category: "Boho",
    tagline: "Free spirit. Freer bindings.",
    description:
      "Handwoven rattan, brittle cane, and bindings that are starting to unravel at the leg socket. The footrest has lost its attachment. Bohemian character, with a very relaxed approach to staying in one piece.",
    material: "Natural rattan",
    height: 74,
    badge: "FREE SPIRIT",
    image: "/images/boho-rickety.webp",
    wobble: "A few strands of commitment",
  },
  {
    id: "crooked-cottage",
    name: "The Creaky Cottager",
    category: "Rustic",
    tagline: "Cottage charm. A peg with somewhere else to be.",
    description:
      "Honey-colored pine and little traces of sage paint. A loose dowel, split socket, and leg sliding out of its mortise make this an especially vocal piece of country furniture.",
    material: "Timeworn pine",
    height: 52,
    badge: "FRESHLY UNSTEADY",
    image: "/images/crooked-cottage-rickety.webp",
    wobble: "A peg halfway to freedom",
  },
  {
    id: "barnyard",
    name: "The Barnyard Rattler",
    category: "Rustic",
    tagline: "Barn-raised. Barely held together.",
    description:
      "A stout oak plank seat, the last traces of barn-red paint, and one chunky leg almost out of its cracked mortise. The joining peg is following it out. Plenty of barnwood, very little agreement between the parts.",
    material: "Reclaimed barn oak",
    height: 44,
    badge: "COUNTRY CHARACTER",
    image: "/images/barnyard-rickety.webp",
    wobble: "A split mortise and a loose rail",
  },
  {
    id: "saltbox",
    name: "The Saltbox Shuffler",
    category: "Rustic",
    tagline: "Sun-bleached timber. Sea-loosened joints.",
    description:
      "Silvered wood and weathered whitewash, worn by an entirely fictional sea breeze. A splintered socket and an exposed tenon suggest the front leg is just passing through.",
    material: "Whitewashed driftwood",
    height: 50,
    badge: "",
    image: "/images/saltbox-rickety.webp",
    wobble: "One splintered socket",
  },
  {
    id: "orchard",
    name: "The Orchard Oddball",
    category: "Rustic",
    tagline: "Three legs. Two firm commitments.",
    description:
      "A low, live-edge elm seat perched on three branch legs. One is almost out of a cracked socket, and its little wooden wedge has made it to the floor. Knots, natural grain, and a rather temporary arrangement.",
    material: "Live-edge elm",
    height: 42,
    badge: "ONE OF A KIND. SORT OF.",
    image: "/images/orchard-rickety.webp",
    wobble: "A wedge that already left",
  },
  {
    id: "foundry",
    name: "The Foundry Fidget",
    category: "Industrial",
    tagline: "Old workshop soul. A mounting plate in retreat.",
    description:
      "A dark timber seat, weathered iron, and mounting screws with plenty of stories. One plate is pulling out of the wood and the stretcher has come adrift. The patina is holding up better than the hardware.",
    material: "Salvaged timber & iron",
    height: 68,
    badge: "WORKSHOP FIND",
    image: "/images/foundry-rickety.webp",
    wobble: "A mounting plate letting go",
  },
  {
    id: "seventies",
    name: "The Seventies Squeaker",
    category: "Mid-century",
    tagline: "Vintage leather. A distinctly loose leg.",
    description:
      "Cognac leather, mellow walnut, and aged brass feet. Beneath that handsome seat, a leg is pulling out of its split mounting block. The seventies called; they would like their dowel back.",
    material: "Walnut, leather & brass",
    height: 65,
    badge: "RETRO. OFF-KILTER.",
    image: "/images/seventies-rickety.webp",
    wobble: "A dowel ready to retire",
  },
  {
    id: "wicker-wanderer",
    name: "The Wicker Wanderer",
    category: "Boho",
    tagline: "A little woven. A little coming undone.",
    description:
      "A slouchy wicker seat, brittle cane, and a front leg held in place by a few unraveling strips. The footrest has stopped participating. Warm, tactile, and coming apart at a leisurely pace.",
    material: "Handwoven wicker & cane",
    height: 60,
    badge: "",
    image: "/images/wicker-wanderer-rickety.webp",
    wobble: "Bindings on their last strand",
  },
  {
    id: "patchwork",
    name: "The Patchwork Ponderer",
    category: "Rustic",
    tagline: "Four salvaged legs. One very poor fit.",
    description:
      "Oak and walnut offcuts meet four rescued legs. The duck-egg-blue one is a little too small for its socket, and the shim meant to help is sliding out. A beautifully mismatched idea with an especially loose ending.",
    material: "Mixed reclaimed hardwood",
    height: 48,
    badge: "BEAUTIFULLY MISMATCHED",
    image: "/images/patchwork-rickety.webp",
    wobble: "An undersized tenon, optimistically shimmed",
  },
] as const;
export type Product = (typeof products)[number];
export const ropes = [
  "No rope, thank you",
  "Natural fray",
  "Weathered fray",
] as const;
export type Rope = (typeof ropes)[number];
export type CartItem = { id: string; quantity: number; rope: Rope };
export type DemoOrder = {
  id: string;
  created: string;
  name: string;
  items: CartItem[];
  stage: number;
  demo: true;
  total: 0;
};
export type Store = {
  cart: CartItem[];
  profile: { name: string } | null;
  orders: DemoOrder[];
};
export const storageKey = "rickety-stools-demo-v1";
export const emptyStore = (): Store => ({
  cart: [],
  profile: null,
  orders: [],
});
export function cleanCart(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  return value.flatMap((item) => {
    if (!item || !products.some((p) => p.id === item.id) || seen.has(item.id))
      return [];
    seen.add(item.id);
    return [
      {
        id: item.id,
        quantity: Math.max(
          1,
          Math.min(9, Math.floor(Number(item.quantity) || 1)),
        ),
        rope: ropes.includes(item.rope) ? item.rope : ropes[0],
      },
    ];
  });
}
export function readStore(): Store {
  try {
    const parsed = JSON.parse(localStorage.getItem(storageKey) || "null");
    if (!parsed || typeof parsed !== "object") return emptyStore();
    return {
      cart: cleanCart(parsed.cart),
      profile:
        typeof parsed.profile?.name === "string"
          ? { name: parsed.profile.name.slice(0, 40) }
          : null,
      orders: Array.isArray(parsed.orders)
        ? parsed.orders
            .filter(
              (o: any) =>
                o?.demo === true &&
                typeof o.id === "string" &&
                typeof o.created === "string" &&
                typeof o.name === "string",
            )
            .slice(0, 50)
            .map((o: any) => ({
              id: o.id,
              created: o.created,
              name: o.name.slice(0, 40),
              items: cleanCart(o.items),
              stage: Math.min(3, Math.max(0, Math.floor(Number(o.stage) || 0))),
              demo: true,
              total: 0,
            }))
        : [],
    };
  } catch {
    return emptyStore();
  }
}
export function createDemoOrder(items: CartItem[], name: string): DemoOrder {
  const clean = cleanCart(items);
  if (!clean.length) throw new Error("Add a stool to start your demo.");
  return {
    id: `RS-DEMO-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
    created: new Date().toISOString(),
    name: name.trim().slice(0, 40) || "Stool enthusiast",
    items: clean,
    stage: 0,
    demo: true,
    total: 0,
  };
}
