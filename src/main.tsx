import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpRight,
  ArrowRight,
  ShoppingBag,
  UserRound,
  X,
  Plus,
  Minus,
  Check,
  Truck,
  Package,
  Leaf,
  Menu,
  ChevronDown,
  CheckCircle2,
  Circle,
  Search,
  LogOut,
  Trash2,
} from "lucide-react";
import {
  products,
  ropes,
  readStore,
  createDemoOrder,
  storageKey,
  type Product,
  type Rope,
  type Store,
  type DemoOrder,
} from "./store";
import "./styles.css";
import RoomPreview from "./RoomPreview";

type Panel =
  "cart" | "checkout" | "account" | "orders" | "faq" | "privacy" | null;
const stages = [
  ["Well received", "Your imaginary stool has made quite an impression."],
  ["Pretend packed", "Lovingly wrapped in entirely hypothetical packaging."],
  ["Imaginary transit", "Taking the scenic route through your imagination."],
  ["Spiritually delivered", "No doorstep required. Thanks for playing along."],
];
function App() {
  const [store, setStore] = useState<Store>(readStore);
  const [panel, setPanel] = useState<Panel>(null);
  const [product, setProduct] = useState<Product | null>(null);
  const [rope, setRope] = useState<Rope>(ropes[0]);
  const [ropePreference, setRopePreference] = useState<Rope>(ropes[0]);
  const [filter, setFilter] = useState("All stools");
  const [sort, setSort] = useState("featured");
  const [toast, setToast] = useState("");
  const [mobileMenu, setMobileMenu] = useState(false);
  const [profileName, setProfileName] = useState("");
  const [checkoutName, setCheckoutName] = useState("");
  const [tracking, setTracking] = useState("");
  const [trackingError, setTrackingError] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [storageWarning, setStorageWarning] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const count = store.cart.reduce((sum, item) => sum + item.quantity, 0);
  const activeOrder = store.orders.find((o) => o.id === selectedOrder);
  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(store));
      setStorageWarning(false);
    } catch {
      setStorageWarning(true);
    }
  }, [store]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (panel || product) {
      if (!dialogRef.current?.open) dialogRef.current?.showModal();
      document.body.style.overflow = "hidden";
    } else {
      dialogRef.current?.close();
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [panel, product]);
  const close = () => {
    setPanel(null);
    setProduct(null);
  };
  const open = (next: Panel) => {
    setProduct(null);
    setPanel(next);
    setMobileMenu(false);
    if (next === "account") setProfileName(store.profile?.name || "");
    if (next === "checkout") setCheckoutName(store.profile?.name || "");
  };
  const shop = () => {
    close();
    setMobileMenu(false);
    document
      .getElementById("collection")
      ?.scrollIntoView({ behavior: "smooth" });
  };
  const add = (p: Product, chosenRope?: Rope) => {
    setStore((s) => {
      const exists = s.cart.find((i) => i.id === p.id);
      return {
        ...s,
        cart: exists
          ? s.cart.map((i) =>
              i.id === p.id
                ? {
                    ...i,
                    quantity: Math.min(9, i.quantity + 1),
                    rope: chosenRope ?? i.rope,
                  }
                : i,
            )
          : [
              ...s.cart,
              { id: p.id, quantity: 1, rope: chosenRope ?? ropePreference },
            ],
      };
    });
    setToast(`${p.name} added to your bag`);
  };
  const quantity = (id: string, delta: number) =>
    setStore((s) => ({
      ...s,
      cart: s.cart
        .map((i) =>
          i.id === id ? { ...i, quantity: Math.min(9, i.quantity + delta) } : i,
        )
        .filter((i) => i.quantity > 0),
    }));
  const updateRope = (id: string, value: Rope) =>
    setStore((s) => ({
      ...s,
      cart: s.cart.map((i) => (i.id === id ? { ...i, rope: value } : i)),
    }));
  const filtered = products
    .filter((p) => filter === "All stools" || p.category === filter)
    .sort((a, b) =>
      sort === "name"
        ? a.name.localeCompare(b.name)
        : sort === "height"
          ? a.height - b.height
          : 0,
    );
  const placeDemoOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!store.cart.length) return;
    const order = createDemoOrder(store.cart, checkoutName);
    setStore((s) => ({
      ...s,
      cart: [],
      orders: [order, ...s.orders].slice(0, 50),
    }));
    setSelectedOrder(order.id);
    setPanel("orders");
    setToast("Your pretend order is in. Your money is still yours.");
  };
  const viewOrder = (order: DemoOrder) => {
    setSelectedOrder(order.id);
    setTrackingError("");
  };
  return (
    <>
      <div className="announcement">
        <span>Good things come with a little wobble.</span>
        <span className="announcement-right">
          EVERYTHING $0. ALWAYS. <span className="tiny-dot" /> DEMO STORE
        </span>
      </div>
      <header className="header">
        <a className="wordmark" href="#" aria-label="Rickety Stools home">
          Rickety Stools<span className="wordmark-dot">.</span>
        </a>
        <nav className="desktop-nav" aria-label="Main navigation">
          <a className="nav-active" href="#collection">
            The collection
          </a>
          <a href="#philosophy">Our philosophy</a>
          <a href="#frayed-rope">Frayed Rope</a>
          <button onClick={() => open("orders")}>
            Track an order <ArrowUpRight size={13} />
          </button>
        </nav>
        <div className="header-actions">
          <button
            className="icon-button account-button"
            onClick={() => open("account")}
            aria-label="Your demo account"
          >
            <UserRound size={20} />
          </button>
          <button
            className="bag-button"
            onClick={() => open("cart")}
            aria-label={`Shopping bag, ${count} items`}
          >
            <ShoppingBag size={19} />
            <span className="bag-text">Bag</span>
            <span className="bag-count">{count}</span>
          </button>
          <button
            className="icon-button mobile-toggle"
            aria-label="Toggle menu"
            aria-expanded={mobileMenu}
            onClick={() => setMobileMenu((v) => !v)}
          >
            {mobileMenu ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </header>
      {mobileMenu && (
        <nav className="mobile-nav" aria-label="Mobile navigation">
          <a href="#collection" onClick={() => setMobileMenu(false)}>
            The collection
          </a>
          <a href="#philosophy" onClick={() => setMobileMenu(false)}>
            Our philosophy
          </a>
          <a href="#frayed-rope" onClick={() => setMobileMenu(false)}>
            Complimentary Frayed Rope
          </a>
          <button onClick={() => open("orders")}>Track an order</button>
          <button onClick={() => open("account")}>Your demo account</button>
        </nav>
      )}
      <main>
        <section className="hero" aria-labelledby="hero-title">
          <img
            className="hero-photo"
            src="/images/hero-rickety.webp"
            alt="A rustic oak stool with a leg pulling loose from its socket in a sunlit workshop"
            fetchPriority="high"
          />
          <div className="hero-shade" />
          <div className="hero-content">
            <div className="eyebrow hero-eyebrow">
              <span className="short-line" /> PERFECTLY IMPERFECT SEATING
            </div>
            <h1 id="hero-title">
              A little less
              <br />
              grounded.
            </h1>
            <p>
              Exceptional character. Questionable joinery.
              <br />
              Stools for people who don’t take sitting too seriously.
            </p>
            <button className="button button-orange" onClick={shop}>
              Find your wobble <ArrowUpRight size={18} />
            </button>
            <div className="hero-small">
              <span className="hero-mini-line" /> Zero dollars. A whole lot of
              character.
            </div>
          </div>
          <div className="hero-caption">
            <span>01 / THE FARMHOUSE WOBBLER</span>
            <span>Held together by character. Mostly.</span>
          </div>
          <div className="hero-side-note">
            CRAFTED WITH CHARACTER. PRICED AT NOTHING.
          </div>
        </section>
        <div className="promise-strip">
          <span>
            <Truck size={17} /> Free shipping. In theory.
          </span>
          <span>
            <Package size={17} /> Unmistakable character.
          </span>
          <span>
            <Leaf size={17} /> Reclaimed. Reimagined. Rickety.
          </span>
          <span className="promise-last">
            <span className="orange-star">✳</span> 100% free. 100% a bit.
          </span>
        </div>
        <a className="rope-announcement" href="#frayed-rope">
          <span>AN EXTRA LITTLE UNRAVELING</span>
          Complimentary Frayed Rope with every stool.
          <ArrowUpRight size={14} />
        </a>
        <section
          className="collection section-wrap"
          id="collection"
          aria-labelledby="collection-title"
        >
          <div className="section-intro">
            <div>
              <div className="eyebrow">THE CONSIDERED COLLECTION</div>
              <h2 id="collection-title">Find your kind of unsteady.</h2>
            </div>
            <p>
              Handpicked for their character.
              <br /> Priced for their structural integrity.
            </p>
          </div>
          <div className="collection-controls">
            <div className="filters" aria-label="Filter stools">
              {[
                "All stools",
                "Rustic",
                "Industrial",
                "Mid-century",
                "Boho",
              ].map((f) => (
                <button
                  key={f}
                  className={filter === f ? "filter active" : "filter"}
                  onClick={() => setFilter(f)}
                  aria-pressed={filter === f}
                >
                  {f}
                  {f === "All stools" && (
                    <span>{String(products.length).padStart(2, "0")}</span>
                  )}
                </button>
              ))}
            </div>
            <label className="sort-label">
              <span>Sort by:</span>
              <select
                aria-label="Sort products"
                value={sort}
                onChange={(e) => setSort(e.target.value)}
              >
                <option value="featured">Featured</option>
                <option value="name">Name</option>
                <option value="height">Height: low to high</option>
              </select>
              <ChevronDown size={13} />
            </label>
          </div>
          <p className="collection-count" role="status">
            {filtered.length} {filtered.length === 1 ? "stool" : "stools"}.
            {filter === "All stools"
              ? " Every joint has a story."
              : " All full of character."}
          </p>
          <div className="products">
            {filtered.map((p) => (
              <article className="product-card" key={p.id}>
                <div className="product-image-wrap">
                  <button
                    className="product-image-button"
                    aria-label={`View ${p.name}`}
                    onClick={() => {
                      setProduct(p);
                      setRope(ropePreference);
                    }}
                  >
                    <img
                      src={p.image}
                      alt={`${p.material} stool: ${p.name}`}
                      loading="lazy"
                    />
                    {p.badge && (
                      <span
                        className={`product-badge ${p.condition === "Less rickety" ? "badge-less" : p.condition === "Extra rickety" ? "badge-extra" : p.id === "industrial" ? "badge-light" : ""}`}
                      >
                        {p.badge}
                      </span>
                    )}
                    <span className="quick-view">
                      Take a closer look <ArrowUpRight size={15} />
                    </span>
                  </button>
                  <button
                    className="quick-add"
                    aria-label={`Add ${p.name} to bag`}
                    onClick={() => add(p)}
                  >
                    <Plus size={20} />
                  </button>
                </div>
                <div className="product-category">
                  {p.category}
                  <span>{p.height} CM</span>
                </div>
                <button
                  className="product-title"
                  onClick={() => {
                    setProduct(p);
                    setRope(ropePreference);
                  }}
                >
                  {p.name}
                </button>
                <p className="product-tagline">{p.tagline}</p>
                {p.condition !== "Rickety" && (
                  <span
                    className={`condition-tag ${p.condition === "Less rickety" ? "less" : "extra"}`}
                  >
                    {p.condition}
                  </span>
                )}
                <p className="joint-note">
                  <span>WEAKEST LINK</span>
                  {p.wobble}
                </p>
                <div className="product-bottom">
                  <span className="price">
                    $0.00 <span>On the house.</span>
                  </span>
                  <span
                    className="wobble-mark"
                    title={p.wobble}
                    aria-label={`Weakest link: ${p.wobble}`}
                  >
                    ≈
                  </span>
                </div>
              </article>
            ))}
          </div>
          <div className="collection-footnote">
            <span>
              <Check size={14} /> Every stool includes a complimentary
              <a href="#frayed-rope">Frayed Rope option.</a>
            </span>
            <span>Real character. Imaginary transactions.</span>
          </div>
        </section>
        <section
          className="rope-feature section-wrap"
          id="frayed-rope"
          aria-labelledby="rope-title"
        >
          <div className="rope-feature-photo">
            <img
              src="/images/frayed-rope.webp"
              alt="Natural and weathered jute cord with softly frayed ends on linen and rustic oak"
              loading="lazy"
            />
            <span className="rope-photo-label">
              A LITTLE EXTRA CHARACTER / $0.00
            </span>
          </div>
          <div className="rope-feature-copy">
            <div className="eyebrow">THE COMPLIMENTARY FINISHING TOUCH</div>
            <h2 id="rope-title">
              A little fray.
              <br />
              On the house.
            </h2>
            <p>
              Meet <strong>Frayed Rope</strong>: rustic jute, softly unraveled
              at the ends, and every bit as characterful as your stool. A
              decorative extra for your imaginary home, complimentary with every
              stool.
            </p>
            <fieldset className="rope-options">
              <legend>Choose your complimentary option</legend>
              {ropes.map((option) => (
                <label
                  className={`rope-option ${ropePreference === option ? "selected" : ""}`}
                  key={option}
                >
                  <input
                    type="radio"
                    name="complimentary-rope"
                    value={option}
                    checked={ropePreference === option}
                    onChange={() => setRopePreference(option)}
                  />
                  <span
                    className={`rope-swatch ${option === "Natural fray" ? "natural" : option === "Weathered fray" ? "weathered" : "no-rope"}`}
                    aria-hidden="true"
                  />
                  <span>
                    {option}
                    <small>
                      {option === ropes[0]
                        ? "Just the stool for me"
                        : "Complimentary · $0.00"}
                    </small>
                  </span>
                  {ropePreference === option && <Check size={14} />}
                </label>
              ))}
            </fieldset>
            <button
              className="text-link"
              onClick={() => {
                setFilter("All stools");
                shop();
              }}
            >
              Pair it with your kind of stool <ArrowUpRight size={17} />
            </button>
            <p className="rope-feature-note">
              Your choice carries into product details and new additions to your
              bag. Everything stays a demo: no purchase, payment, or shipment.
            </p>
          </div>
        </section>
        <RoomPreview onAdd={add} />
        <section className="philosophy" id="philosophy">
          <div className="philosophy-left">
            <div className="eyebrow">A SOLID PHILOSOPHY. MOSTLY.</div>
            <h2>
              A little character.
              <br />
              Very little holding it together.
            </h2>
            <p>
              We believe the best things have a little character. A knot in the
              grain. A story in the scratches. A peg working its way out of a
              joint. A leg considering an early retirement.
            </p>
            <p>
              So we made a home for the beautifully imperfect.
              <br />
              Then we made everything free. You’re welcome.
            </p>
            <button className="text-link" onClick={() => open("faq")}>
              There’s a story behind the wobble <ArrowUpRight size={17} />
            </button>
          </div>
          <div className="philosophy-right">
            <span className="price-note">
              OUR VERY COMPLICATED PRICING MODEL
            </span>
            <div className="giant-zero">
              <span>$</span>0<span className="zero-period">.</span>
            </div>
            <p>No catch. No card. No actual commerce.</p>
            <div className="stamp">
              ALL CHARACTER
              <br />
              <span>NO CHARGE</span>
              <span className="stamp-star">✳</span>
            </div>
          </div>
        </section>
        <section className="benefits section-wrap">
          <div>
            <Truck strokeWidth={1.3} />
            <h3>Free shipping.</h3>
            <p>
              It costs nothing to ship nothing.
              <br /> We pass those savings on to you.
            </p>
          </div>
          <div>
            <Package strokeWidth={1.3} />
            <h3>Easy non-returns.</h3>
            <p>
              Changed your mind? That’s okay.
              <br />
              Nothing was on its way anyway.
            </p>
          </div>
          <div>
            <Leaf strokeWidth={1.3} />
            <h3>A lighter footprint.</h3>
            <p>
              No boxes. No trucks. No actual stools.
              <br /> Just a rather well-furnished idea.
            </p>
          </div>
        </section>
        <section className="last-call">
          <div>
            <div className="eyebrow">TAKE A SEAT. METAPHORICALLY.</div>
            <h2>
              Your next favorite stool
              <br />
              is a little off.
            </h2>
          </div>
          <button className="button button-dark" onClick={shop}>
            Explore the collection <ArrowUpRight size={18} />
          </button>
        </section>
      </main>
      <footer className="footer section-wrap">
        <div className="footer-top">
          <div className="footer-brand">
            <a className="wordmark" href="#">
              Rickety Stools<span className="wordmark-dot">.</span>
            </a>
            <p>
              Structurally questionable.
              <br />
              Unquestionably charming.
            </p>
          </div>
          <div className="footer-links">
            <div>
              <span>LOOK AROUND</span>
              <a href="#collection">All stools</a>
              <a href="#frayed-rope">Complimentary Frayed Rope</a>
              <a href="#room-preview">The imaginary room planner</a>
              <a href="#philosophy">Our philosophy</a>
            </div>
            <div>
              <span>MAKE YOURSELF AT HOME</span>
              <button onClick={() => open("account")}>Your demo account</button>
              <button onClick={() => open("orders")}>
                Track a pretend order
              </button>
            </div>
            <div>
              <span>THE FINE PRINT</span>
              <button onClick={() => open("faq")}>How this works</button>
              <button onClick={() => open("privacy")}>Your privacy</button>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Rickety Stools. All wobbles reserved.
          </span>
          <span>
            <span className="status-dot" /> A DEMO STORE. NO REAL PURCHASES.
            EVER.
          </span>
          <a href="#">Back to top ↑</a>
        </div>
      </footer>
      {storageWarning && (
        <div className="storage-warning" role="status">
          Browser storage is unavailable. Your demo will reset when you leave.
        </div>
      )}
      {toast && (
        <div className="toast" role="status">
          <CheckCircle2 size={19} />
          {toast}
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      <dialog
        ref={dialogRef}
        className={`dialog ${panel === "cart" ? "drawer" : ""} ${product ? "product-dialog" : ""}`}
        onCancel={(e) => {
          e.preventDefault();
          close();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) {
            const r = e.currentTarget.getBoundingClientRect();
            if (
              e.clientX < r.left ||
              e.clientX > r.right ||
              e.clientY < r.top ||
              e.clientY > r.bottom
            )
              close();
          }
        }}
        aria-labelledby="dialog-title"
      >
        <button
          className="dialog-close icon-button"
          aria-label="Close dialog"
          onClick={close}
        >
          <X size={22} />
        </button>
        {product && (
          <div className="product-detail">
            <img src={product.image} alt={product.name} />
            <div className="product-detail-copy">
              <div className="eyebrow">{product.category} / THE COLLECTION</div>
              <h2 id="dialog-title">{product.name}</h2>
              <p className="detail-tagline">{product.tagline}</p>
              <div className="detail-price">
                $0.00 <span>Always complimentary.</span>
              </div>
              <p>{product.description}</p>
              <dl className="specs">
                <div>
                  <dt>A little character</dt>
                  <dd>{product.condition}</dd>
                </div>
                <div>
                  <dt>Material</dt>
                  <dd>{product.material}</dd>
                </div>
                <div>
                  <dt>Seat height</dt>
                  <dd>{product.height} cm</dd>
                </div>
                <div>
                  <dt>Weakest link</dt>
                  <dd>{product.wobble}</dd>
                </div>
              </dl>
              <label className="field-label">
                Complimentary Frayed Rope
                <select
                  aria-label="Complimentary Frayed Rope"
                  value={rope}
                  onChange={(e) => setRope(e.target.value as Rope)}
                >
                  {ropes.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </label>
              <p className="field-note">
                Natural or weathered jute, with softly frayed ends. Optional,
                decorative, and $0.00 with your demo stool.
              </p>
              <button
                className="button button-dark full-width"
                onClick={() => {
                  add(product, rope);
                  setProduct(null);
                  setPanel("cart");
                }}
              >
                Add to demo bag <Plus size={18} />
              </button>
              <p className="demo-note">
                Just a demo. No payment. Nothing ships.
              </p>
            </div>
          </div>
        )}
        {panel === "cart" && (
          <div className="drawer-content">
            <div className="eyebrow">GOOD CHOICES. QUESTIONABLE STABILITY.</div>
            <h2 id="dialog-title">
              Your bag <span className="heading-count">({count})</span>
            </h2>
            {!count ? (
              <div className="empty-state">
                <ShoppingBag size={44} strokeWidth={1} />
                <h3>A little empty. Very stable.</h3>
                <p>Find something with a little more character.</p>
                <button className="button button-dark" onClick={shop}>
                  Explore the stools <ArrowRight size={17} />
                </button>
              </div>
            ) : (
              <>
                <div className="cart-items">
                  {store.cart.map((item) => {
                    const p = products.find((p) => p.id === item.id)!;
                    return (
                      <article className="cart-item" key={item.id}>
                        <img src={p.image} alt={p.name} />
                        <div>
                          <div className="product-category">{p.category}</div>
                          <h3>{p.name}</h3>
                          <span className="cart-price">$0.00</span>
                          <label className="rope-label">
                            Complimentary Frayed Rope · $0.00
                            <select
                              aria-label={`Rope for ${p.name}`}
                              value={item.rope}
                              onChange={(e) =>
                                updateRope(item.id, e.target.value as Rope)
                              }
                            >
                              {ropes.map((r) => (
                                <option key={r}>{r}</option>
                              ))}
                            </select>
                          </label>
                          <div className="cart-item-bottom">
                            <div className="quantity">
                              <button
                                aria-label={`Decrease ${p.name} quantity`}
                                onClick={() => quantity(item.id, -1)}
                              >
                                <Minus size={13} />
                              </button>
                              <span>{item.quantity}</span>
                              <button
                                disabled={item.quantity >= 9}
                                aria-label={`Increase ${p.name} quantity`}
                                onClick={() => quantity(item.id, 1)}
                              >
                                <Plus size={13} />
                              </button>
                            </div>
                            <button
                              className="remove-button"
                              aria-label={`Remove ${p.name}`}
                              onClick={() =>
                                setStore((s) => ({
                                  ...s,
                                  cart: s.cart.filter((i) => i.id !== item.id),
                                }))
                              }
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <div className="cart-summary">
                  <div>
                    <span>Subtotal</span>
                    <span>$0.00</span>
                  </div>
                  <div>
                    <span>Imaginary shipping</span>
                    <span>On us</span>
                  </div>
                  <div className="total">
                    <span>Total</span>
                    <span>$0.00</span>
                  </div>
                  <button
                    className="button button-dark full-width"
                    onClick={() => open("checkout")}
                  >
                    Try demo checkout <ArrowRight size={18} />
                  </button>
                  <p className="demo-note">
                    No payment. No purchase. No actual shipment.
                  </p>
                </div>
              </>
            )}
          </div>
        )}
        {panel === "checkout" && (
          <div className="modal-inner">
            <div className="eyebrow">THE WORLD’S LEAST EXPENSIVE CHECKOUT</div>
            <h2 id="dialog-title">Let’s make it imaginary.</h2>
            <div className="notice">
              <CheckCircle2 size={20} />
              <p>
                This is a playful demo. You won’t pay anything, purchase
                anything, or receive anything.
              </p>
            </div>
            <form onSubmit={placeDemoOrder}>
              <label className="field-label">
                What should we call you? <span>(optional)</span>
                <input
                  value={checkoutName}
                  maxLength={40}
                  onChange={(e) => setCheckoutName(e.target.value)}
                  placeholder="Stool enthusiast"
                  autoComplete="off"
                />
              </label>
              <p className="field-note">
                A nickname is perfect. No address or payment details needed.
              </p>
              <div className="checkout-items">
                {store.cart.map((item) => (
                  <div key={item.id}>
                    <span>
                      {products.find((p) => p.id === item.id)?.name} ×{" "}
                      {item.quantity}
                      <small>{item.rope}</small>
                    </span>
                    <span>$0.00</span>
                  </div>
                ))}
              </div>
              <div className="checkout-total">
                <span>Your total, forever</span>
                <strong>$0.00</strong>
              </div>
              <button
                className="button button-orange full-width"
                disabled={!count}
                type="submit"
              >
                Create a pretend order <ArrowRight size={18} />
              </button>
              <p className="demo-note">
                Saved in this browser only. This does not place a real order.
              </p>
            </form>
            <button className="back-link" onClick={() => open("cart")}>
              ← Back to your bag
            </button>
          </div>
        )}
        {panel === "account" && (
          <div className="modal-inner">
            <div className="eyebrow">A PLACE TO HANG YOUR HAT</div>
            <h2 id="dialog-title">
              {store.profile
                ? `Hello, ${store.profile.name}.`
                : "Make yourself at home."}
            </h2>
            <p className="modal-lead">
              Your very own corner of the wobble. Save a demo profile and
              revisit your pretend orders in this browser.
            </p>
            <div className="notice">
              <UserRound size={20} />
              <p>
                Demo profiles are local to this browser. No email, password, or
                real account required.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!profileName.trim()) return;
                setStore((s) => ({
                  ...s,
                  profile: { name: profileName.trim() },
                }));
                setToast("Your demo profile is saved. Welcome to the wobble.");
              }}
            >
              <label className="field-label">
                Your display name
                <input
                  required
                  maxLength={40}
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  placeholder="e.g. The Wobble Connoisseur"
                  autoComplete="off"
                />
              </label>
              <button className="button button-dark full-width" type="submit">
                {store.profile ? "Update demo profile" : "Create demo profile"}{" "}
                <ArrowRight size={18} />
              </button>
            </form>
            {store.profile && (
              <div className="account-links">
                <button className="text-link" onClick={() => open("orders")}>
                  My pretend orders ({store.orders.length}){" "}
                  <ArrowUpRight size={16} />
                </button>
                <button
                  className="text-link"
                  onClick={() => {
                    setStore((s) => ({ ...s, profile: null }));
                    setProfileName("");
                    setToast("Signed out of your demo profile.");
                  }}
                >
                  Sign out <LogOut size={15} />
                </button>
              </div>
            )}
            <p className="demo-note">
              No cross-device sign-in. Clear browser data to remove your profile
              and orders.
            </p>
          </div>
        )}
        {panel === "orders" && (
          <div className="modal-inner orders-inner">
            <div className="eyebrow">
              GOING ABSOLUTELY NOWHERE. BEAUTIFULLY.
            </div>
            <h2 id="dialog-title">
              {activeOrder ? "A very imaginary journey." : "Follow the wobble."}
            </h2>
            <p className="modal-lead">
              Track your pretend orders. No real items are packed, shipped, or
              delivered.
            </p>
            {activeOrder ? (
              <>
                <button
                  className="back-link"
                  onClick={() => setSelectedOrder(null)}
                >
                  ← All pretend orders
                </button>
                <div className="order-info">
                  <span className="demo-chip">DEMO ORDER</span>
                  <strong>{activeOrder.id}</strong>
                  <small>
                    {new Date(activeOrder.created).toLocaleDateString(
                      undefined,
                      { month: "long", day: "numeric", year: "numeric" },
                    )}{" "}
                    · {activeOrder.name}
                  </small>
                </div>
                <ol className="tracking-steps">
                  {stages.map(([label, description], i) => (
                    <li
                      className={i <= activeOrder.stage ? "complete" : ""}
                      key={label}
                    >
                      <span className="step-icon">
                        {i <= activeOrder.stage ? (
                          <Check size={16} />
                        ) : (
                          <Circle size={13} />
                        )}
                      </span>
                      <div>
                        <strong>{label}</strong>
                        <p>{description}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                {activeOrder.stage < 3 ? (
                  <button
                    className="button button-dark full-width"
                    onClick={() =>
                      setStore((s) => ({
                        ...s,
                        orders: s.orders.map((o) =>
                          o.id === activeOrder.id
                            ? { ...o, stage: Math.min(3, o.stage + 1) }
                            : o,
                        ),
                      }))
                    }
                  >
                    Simulate the next step <ArrowRight size={17} />
                  </button>
                ) : (
                  <div className="notice">
                    <CheckCircle2 size={21} />
                    <p>
                      Imaginary delivery complete. Your real doorstep remains
                      delightfully uncluttered.
                    </p>
                  </div>
                )}
                <div className="order-products">
                  {activeOrder.items.map((item) => {
                    const p = products.find((p) => p.id === item.id)!;
                    return (
                      <div key={item.id}>
                        <img src={p.image} alt={p.name} />
                        <span>
                          {p.name}
                          <small>
                            Qty {item.quantity} · {item.rope}
                          </small>
                        </span>
                        <strong>$0.00</strong>
                      </div>
                    );
                  })}
                </div>
                <p className="demo-note">
                  All statuses are a simulation, advanced by you.
                </p>
              </>
            ) : (
              <>
                <form
                  className="tracking-search"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const found = store.orders.find(
                      (o) =>
                        o.id.toLowerCase() === tracking.trim().toLowerCase(),
                    );
                    if (found) viewOrder(found);
                    else
                      setTrackingError(
                        "No match in this browser. Try an order below, or create a new demo order.",
                      );
                  }}
                >
                  <label className="field-label" htmlFor="tracking-input">
                    Your demo order number
                  </label>
                  <div>
                    <input
                      id="tracking-input"
                      value={tracking}
                      onChange={(e) => {
                        setTracking(e.target.value);
                        setTrackingError("");
                      }}
                      placeholder="RS-DEMO-…"
                      required
                    />
                    <button
                      className="button button-dark"
                      aria-label="Find demo order"
                    >
                      <Search size={19} />
                    </button>
                  </div>
                  {trackingError && (
                    <p className="form-error" role="alert">
                      {trackingError}
                    </p>
                  )}
                </form>
                {store.orders.length ? (
                  <div className="order-list">
                    <h3>In this browser</h3>
                    {store.orders.map((order) => (
                      <button key={order.id} onClick={() => viewOrder(order)}>
                        <span>
                          <strong>{order.id}</strong>
                          <small>
                            {order.items.reduce((n, i) => n + i.quantity, 0)}{" "}
                            stool(s) · {stages[order.stage][0]}
                          </small>
                        </span>
                        <ArrowUpRight size={18} />
                      </button>
                    ))}
                  </div>
                ) : (
                  <div className="empty-state">
                    <Package size={40} strokeWidth={1} />
                    <h3>No wobbles on the way. Yet.</h3>
                    <p>Create a pretend order to try tracking.</p>
                    <button className="text-link" onClick={shop}>
                      Find your stool <ArrowRight size={17} />
                    </button>
                  </div>
                )}
                <p className="demo-note">
                  Only orders created in this browser are available here.
                </p>
              </>
            )}
          </div>
        )}
        {panel === "faq" && (
          <div className="modal-inner">
            <div className="eyebrow">THE METHOD BEHIND THE WOBBLE</div>
            <h2 id="dialog-title">
              Serious design.
              <br />
              Unserious commerce.
            </h2>
            <div className="faq">
              <h3>Can I actually buy a stool?</h3>
              <p>
                No. Rickety Stools is a furniture store parody. Every product is
                $0 and every order is a browser-only simulation. There are no
                payments or shipments.
              </p>
              <h3>What is complimentary Frayed Rope?</h3>
              <p>
                Our rustic jute finishing touch is $0.00 with every imaginary
                stool. Choose Natural Fray or Weathered Fray in the Frayed Rope
                feature, on a product, or in your bag. Prefer just the stool?
                Select “No rope, thank you.” Your order remains a demo and
                nothing ships.
              </p>
              <h3>Are these real product photographs?</h3>
              <p>
                The stool images are original AI-generated product imagery. They
                illustrate our fictional collection.
              </p>
              <h3>How does tracking work?</h3>
              <p>
                Create a pretend order, then advance its imaginary delivery with
                “Simulate the next step.” It’s all part of the bit.
              </p>
            </div>
            <button className="button button-dark full-width" onClick={shop}>
              I’m in. Show me the stools. <ArrowRight size={18} />
            </button>
          </div>
        )}
        {panel === "privacy" && (
          <div className="modal-inner">
            <div className="eyebrow">VERY LITTLE TO HIDE</div>
            <h2 id="dialog-title">Your corner stays yours.</h2>
            <div className="faq">
              <p>
                Your demo display name, bag, and pretend orders are saved in
                this browser’s local storage. They are never submitted to an
                ordering or payment service.
              </p>
              <p>
                There are no passwords, payment fields, shipping addresses,
                analytics, or marketing sign-ups. Fonts load from Google Fonts;
                your hosting provider may keep ordinary server access logs.
              </p>
              <h3>A fresh start?</h3>
              <p>
                Remove your saved demo profile, bag, and pretend orders from
                this browser. This cannot be undone.
              </p>
            </div>
            <button
              className="button button-outline full-width"
              onClick={() => {
                if (
                  window.confirm(
                    "Clear your demo profile, bag, and all pretend orders from this browser?",
                  )
                ) {
                  setStore({ cart: [], profile: null, orders: [] });
                  setSelectedOrder(null);
                  setToast("A clean slate. All local demo data cleared.");
                  close();
                }
              }}
            >
              Clear my local demo data <Trash2 size={16} />
            </button>
          </div>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
