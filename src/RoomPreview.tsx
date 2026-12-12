import {
  Component,
  lazy,
  Suspense,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  Check,
  Minus,
  Plus,
  RotateCcw,
  RotateCw,
  Move3d,
  LoaderCircle,
} from "lucide-react";
import { products, type Product, type Rope, type CartItem } from "./store";
import type { RoomLocation } from "./room-scene";
import type { SceneControls, SceneStatus } from "./StoolScene";
import type { StoolInteraction } from "./stool-motion";
import "./room-preview.css";

const StoolScene = lazy(() => import("./StoolScene"));
const locations: { id: RoomLocation; name: string; caption: string }[] = [
  {
    id: "loft",
    name: "Pipe Loft",
    caption: "A little iron overhead. A little character underfoot.",
  },
  {
    id: "sunroom",
    name: "Sunroom",
    caption: "Soft daylight, a timber beam, and somewhere for the greenery.",
  },
  {
    id: "shed",
    name: "Potting Shed",
    caption:
      "Weathered boards, terracotta, and a pleasantly unraveled afternoon.",
  },
];

class PreviewBoundary extends Component<
  { children: ReactNode; onError: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? (
      <div className="room-fallback" role="status">
        <strong>The room is taking a break.</strong>
        <span>
          Your stool and rope choices still work. Refresh to try the 3D preview
          again.
        </span>
      </div>
    ) : (
      this.props.children
    );
  }
}

export default function RoomPreview({
  onAdd,
  cart,
}: {
  onAdd: (product: Product, rope?: Rope) => void;
  cart: readonly CartItem[];
}) {
  const [productId, setProductId] = useState("industrial-extra");
  const [location, setLocation] = useState<RoomLocation>("loft");
  const [finish, setFinish] = useState<Rope>("Natural fray");
  const [decorations, setDecorations] = useState(true);
  const [outline, setOutline] = useState(false);
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState<SceneStatus>("loading");
  const [interaction, setInteraction] = useState<StoolInteraction>({ state: "steady", shakes: 0 });
  const section = useRef<HTMLElement>(null);
  const controls = useRef<SceneControls>(null);
  const product = products.find((item) => item.id === productId) ?? products[0];
  const room = locations.find((item) => item.id === location)!;
  const bagCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const options = useMemo(
    () => ({
      product,
      location,
      weathered: finish === "Weathered fray",
      decorations,
      outline,
      cart,
    }),
    [product, location, finish, decorations, outline, cart],
  );
  useEffect(() => {
    if (!section.current) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setActive(true);
          observer.disconnect();
        }
      },
      { rootMargin: "120px" },
    );
    observer.observe(section.current);
    return () => observer.disconnect();
  }, []);
  const categories = ["Rustic", "Industrial", "Mid-century", "Boho"] as const;
  return (
    <section
      className="room-preview section-wrap"
      id="room-preview"
      aria-labelledby="room-title"
      ref={section}
    >
      <div className="section-intro room-intro">
        <div>
          <div className="eyebrow">THE ROOM PLANNER</div>
          <h2 id="room-title">Make a little room for character.</h2>
        </div>
        <p>
          Pick a stool. Find its corner.
          <br /> Hang a little something lovely.
        </p>
      </div>
      <div className="room-planner">
        <div className="room-stage-column">
          <div
            className="room-locations"
            role="group"
            aria-label="Preview location"
          >
            {locations.map((item) => (
              <button
                key={item.id}
                aria-pressed={location === item.id}
                className={location === item.id ? "selected" : ""}
                onClick={() => setLocation(item.id)}
              >
                {item.name}
              </button>
            ))}
          </div>
          <div
            className="room-canvas-shell"
            data-renderer-state={status}
            data-room={location}
            data-stool={product.id}
            data-stool-state={interaction.state}
            data-shake-count={interaction.shakes}
            data-bag-count={bagCount}
            data-visible-stools={Math.max(1, bagCount)}
            data-dynamics={interaction.physical ? "coupled" : "preset"}
            data-wobble-edge={interaction.edge}
            style={
              status !== "ready"
                ? {
                    backgroundImage: `linear-gradient(#e8e1d4b0, #e8e1d4b0), url(${product.image})`,
                  }
                : undefined
            }
          >
            <PreviewBoundary onError={() => setStatus("unsupported")}>
              {active && (
                <Suspense
                  fallback={
                    <div className="room-loading" role="status">
                      <LoaderCircle size={20} /> Preparing your room…
                    </div>
                  }
                >
                  <StoolScene
                    ref={controls}
                    options={options}
                    onStatus={setStatus}
                    onInteraction={setInteraction}
                  />
                </Suspense>
              )}
            </PreviewBoundary>
            {!active && (
              <div className="room-loading">
                <Move3d size={24} />
                <span>Your room preview is just below.</span>
              </div>
            )}
            <div className="room-scene-label">
              <span>
                0{locations.findIndex((item) => item.id === location) + 1} /{" "}
                {room.name.toUpperCase()}
              </span>
              <span>{outline ? "OUTLINE VIEW" : "LIVE 3D PREVIEW"}</span>
            </div>
          </div>
          <div className="room-toolbar">
            <span>
              <Move3d size={14} /> Drag to orbit · scroll or pinch to zoom
            </span>
            <div role="group" aria-label="3D camera controls">
              <button
                aria-label="Rotate room left"
                disabled={status !== "ready"}
                onClick={() => controls.current?.rotate(-1)}
              >
                <RotateCcw size={16} />
              </button>
              <button
                aria-label="Rotate room right"
                disabled={status !== "ready"}
                onClick={() => controls.current?.rotate(1)}
              >
                <RotateCw size={16} />
              </button>
              <button
                aria-label="Zoom room in"
                disabled={status !== "ready"}
                onClick={() => controls.current?.zoom(1)}
              >
                <Plus size={16} />
              </button>
              <button
                aria-label="Zoom room out"
                disabled={status !== "ready"}
                onClick={() => controls.current?.zoom(-1)}
              >
                <Minus size={16} />
              </button>
              <button
                aria-label="Reset room view"
                disabled={status !== "ready"}
                className="room-reset"
                onClick={() => controls.current?.reset()}
              >
                Reset
              </button>
            </div>
          </div>
          <div className="room-wobble-controls">
            <div>
              <span>Hover to find the stool. Right-click to give it a wobble.</span>
              <span className="room-wobble-status" role="status" aria-live="polite">
                {interaction.state === "preparing"
                  ? "Letting the stack find its balance…"
                  : interaction.state === "fallen" || interaction.state === "collapsed"
                  ? "That’s the limit of its joinery. Reset to put it back together."
                  : interaction.state === "toppling" || interaction.state === "collapsing"
                    ? "There goes the joinery…"
                    : interaction.shakes > 0
                      ? interaction.physical
                        ? `${interaction.shakes} ${interaction.shakes === 1 ? "nudge" : "nudges"}. Last push: ${interaction.edge} edge.`
                        : `${interaction.shakes} ${interaction.shakes === 1 ? "wobble" : "wobbles"}. A little looser at the joints.`
                      : "A little nudge goes a long way."}
              </span>
            </div>
            <button
              onClick={() => controls.current?.shake()}
              disabled={status !== "ready" || !["steady", "shaking"].includes(interaction.state)}
            >
              Give it a wobble
            </button>
          </div>
          <p className="room-caption">{room.caption}</p>
          <p className="room-stack-note" role="status">
            {bagCount
              ? `${bagCount} ${bagCount === 1 ? "stool" : "stools"} in your bag. ${bagCount === 1 ? "Room for one more?" : "A growing concern for gravity."} The room follows your bag.`
              : "Add stools to your bag and watch them stack up here."}
          </p>
        </div>
        <div className="room-options-panel">
          <div className="eyebrow">DRESS UP THE DAYDREAM</div>
          <label className="field-label" htmlFor="preview-stool">
            Your stool
          </label>
          <select
            id="preview-stool"
            value={productId}
            onChange={(event) => setProductId(event.target.value)}
          >
            {categories.map((category) => (
              <optgroup label={category} key={category}>
                {products
                  .filter((item) => item.category === category)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
          <div
            className={`room-condition ${product.condition === "Less rickety" ? "less" : product.condition === "Extra rickety" ? "extra" : ""}`}
          >
            {product.condition}
            <span>
              {product.condition === "Less rickety"
                ? "For if you’re less sure."
                : product.condition === "Extra rickety"
                  ? "A little less holding it together."
                  : "A well-developed sense of character."}
            </span>
          </div>
          <label className="field-label" htmlFor="preview-rope">
            Complimentary rope finish
          </label>
          <select
            id="preview-rope"
            value={finish}
            onChange={(event) => setFinish(event.target.value as Rope)}
          >
            <option>Natural fray</option>
            <option>Weathered fray</option>
          </select>
          <label className="room-decoration-toggle">
            <input
              type="checkbox"
              checked={decorations}
              onChange={(event) => setDecorations(event.target.checked)}
            />
            <span>
              <strong>Hang a little character</strong>
              <small>Jute garland & a hanging planter · $0.00</small>
            </span>
            {decorations && <Check size={15} />}
          </label>
          <div
            className="room-view-options"
            role="group"
            aria-label="3D view style"
          >
            <button aria-pressed={!outline} onClick={() => setOutline(false)}>
              Materials
            </button>
            <button aria-pressed={outline} onClick={() => setOutline(true)}>
              Outline
            </button>
          </div>
          <div className="room-selected-stool">
            <img src={product.image} alt={product.name} loading="lazy" />
            <div>
              <span>{product.category}</span>
              <h3>{product.name}</h3>
              <strong>$0.00</strong>
            </div>
          </div>
          <button
            className="button button-dark full-width"
            onClick={() =>
              onAdd(product, decorations ? finish : "No rope, thank you")
            }
          >
            Add this look to bag <ArrowUpRight size={17} />
          </button>
          <p className="demo-note">
            An illustrative 3D preview of your stool and decorative rope choices.
          </p>
        </div>
      </div>
    </section>
  );
}
