import { test, expect } from "@playwright/test";
import { products } from "../../src/store";
import * as THREE from "three";
import { cartStack } from "../../src/cart-stack";
import { stoolShape } from "../../src/stool-shape";

test("right-click chooses the cursor-facing edge on the top physical stool", async ({ page }) => {
  await page.goto("/");
  await page.locator("#room-preview").scrollIntoViewIfNeeded();
  const shell = page.locator(".room-canvas-shell");
  await expect(shell).toHaveAttribute("data-renderer-state", "ready", { timeout: 20000 });
  const add = page.getByRole("button", { name: "Add this look to bag" });
  for (let i = 0; i < 3; i++) await add.click();
  await expect(shell).toHaveAttribute("data-stool-state", "steady", { timeout: 20000 });
  await expect(shell).toHaveAttribute("data-dynamics", "coupled");
  const canvas = page.locator("#room-preview canvas");
  await canvas.scrollIntoViewIfNeeded();
  const bounds = (await canvas.boundingBox())!;
  const entry = cartStack([{ id: "industrial-extra", quantity: 3, rope: "Natural fray" }])[2];
  const shape = stoolShape(entry.product);
  const point = new THREE.Vector3(0, shape.seatTop * entry.scale, shape.halfDepth * entry.scale * 0.8)
    .applyAxisAngle(new THREE.Vector3(0, 1, 0), entry.yaw)
    .add(new THREE.Vector3(entry.x, entry.y + 0.025, entry.z + 0.48));
  const camera = new THREE.PerspectiveCamera(39, bounds.width / bounds.height, 0.1, 30);
  camera.position.set(4.15, 3.05, 5.3);
  camera.lookAt(0, 1.28, -0.1);
  camera.updateMatrixWorld();
  point.project(camera);
  const x = bounds.x + (point.x + 1) / 2 * bounds.width;
  const y = bounds.y + (1 - point.y) / 2 * bounds.height;
  await page.mouse.move(x, y);
  await expect(canvas).toHaveCSS("cursor", "pointer");
  await page.mouse.click(x, y, { button: "right" });
  await expect(shell).toHaveAttribute("data-shake-count", "1");
  await expect(shell).toHaveAttribute("data-wobble-edge", "front");
});

test("the 3D bag stack follows quantities, mixed styles, removal, reload, and wobble", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.locator("#room-preview").scrollIntoViewIfNeeded();
  const shell = page.locator(".room-canvas-shell");
  await expect(shell).toHaveAttribute("data-renderer-state", "ready", { timeout: 20000 });
  const addLook = page.getByRole("button", { name: "Add this look to bag" });
  await addLook.click();
  const single = await page.locator("#room-preview canvas").screenshot();
  await addLook.click();
  await expect(shell).toHaveAttribute("data-bag-count", "2");
  await expect.poll(async () => !(await page.locator("#room-preview canvas").screenshot()).equals(single)).toBe(true);
  await page.getByLabel("Your stool", { exact: true }).selectOption("boho-less");
  await addLook.click();
  await expect(shell).toHaveAttribute("data-visible-stools", "3");
  await expect(page.locator(".room-stack-note")).toContainText("3 stools in your bag");
  await page.reload();
  await page.locator("#room-preview").scrollIntoViewIfNeeded();
  await expect(shell).toHaveAttribute("data-renderer-state", "ready", { timeout: 20000 });
  await expect(shell).toHaveAttribute("data-visible-stools", "3");
  await expect(shell).toHaveAttribute("data-stool-state", "steady", { timeout: 20000 });
  await expect(shell).toHaveAttribute("data-dynamics", "coupled");
  await page.getByRole("button", { name: "Give it a wobble" }).click();
  await expect(shell).toHaveAttribute("data-shake-count", "1");
  await expect(shell).toHaveAttribute("data-wobble-edge", /left|right|front|back/);
  await page.getByRole("button", { name: "Reset room view" }).click();
  await expect(shell).toHaveAttribute("data-visible-stools", "3");
  await page.getByRole("button", { name: "Shopping bag, 3 items" }).click();
  await page.getByRole("button", { name: "Decrease The Last-Bolt Loyalist quantity" }).click();
  await expect(shell).toHaveAttribute("data-bag-count", "2");
  await page.getByRole("button", { name: "Remove The Tentative Daydream", exact: true }).click();
  await expect(shell).toHaveAttribute("data-bag-count", "1");
  await page.getByRole("button", { name: "Remove The Last-Bolt Loyalist", exact: true }).click();
  await expect(shell).toHaveAttribute("data-bag-count", "0");
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(page.locator(".room-stack-note")).toContainText("Add stools to your bag");
  expect(errors).toEqual([]);
});

test("stool hover glows, right-clicks collapse it, and Reset restores it", async ({ page }) => {
  await page.goto("/");
  const planner = page.locator("#room-preview");
  await planner.scrollIntoViewIfNeeded();
  const shell = page.locator(".room-canvas-shell");
  await expect(shell).toHaveAttribute("data-renderer-state", "ready", { timeout: 20000 });
  const canvas = planner.locator("canvas");
  await canvas.scrollIntoViewIfNeeded();
  const bounds = (await canvas.boundingBox())!;
  const camera = new THREE.PerspectiveCamera(39, bounds.width / bounds.height, 0.1, 30);
  camera.position.set(4.15, 3.05, 5.3);
  camera.lookAt(0, 1.28, -0.1);
  camera.updateMatrixWorld();
  const seat = new THREE.Vector3(0, 75 / 62 + 0.025, 0.48).project(camera);
  const target = { x: bounds.x + (seat.x + 1) / 2 * bounds.width, y: bounds.y + (1 - seat.y) / 2 * bounds.height };
  const unlit = await canvas.screenshot();
  await page.mouse.move(target.x, target.y);
  await expect(canvas).toHaveCSS("cursor", "pointer");
  await expect.poll(async () => !(await canvas.screenshot()).equals(unlit)).toBe(true);
  await page.mouse.move(bounds.x + 5, bounds.y + 5);
  await expect(canvas).toHaveCSS("cursor", "grab");
  await page.mouse.click(bounds.x + 5, bounds.y + 5, { button: "right" });
  await expect(shell).toHaveAttribute("data-shake-count", "0");
  await page.mouse.click(target.x, target.y, { button: "right" });
  await expect(shell).toHaveAttribute("data-shake-count", "1");
  await expect(shell).toHaveAttribute("data-stool-state", "steady");
  for (let i = 0; i < 3; i++) await page.mouse.click(target.x, target.y, { button: "right" });
  await expect(shell).toHaveAttribute("data-stool-state", "collapsed");
  await expect(shell).toHaveAttribute("data-shake-count", "4");
  const collapsed = await canvas.screenshot();
  expect(collapsed.equals(unlit)).toBe(false);
  await page.getByRole("button", { name: "Reset room view" }).click();
  await expect(shell).toHaveAttribute("data-stool-state", "steady");
  await expect(shell).toHaveAttribute("data-shake-count", "0");
  await page.mouse.move(target.x, target.y);
  await expect(canvas).toHaveCSS("cursor", "pointer");
});

test("touch and keyboard wobble control topples a less-rickety stool and scene changes restore it", async ({ page }) => {
  await page.goto("/");
  await page.locator("#room-preview").scrollIntoViewIfNeeded();
  const shell = page.locator(".room-canvas-shell");
  await expect(shell).toHaveAttribute("data-renderer-state", "ready", { timeout: 20000 });
  await page.getByLabel("Your stool", { exact: true }).selectOption("industrial-less");
  const nudge = page.getByRole("button", { name: "Give it a wobble" });
  await nudge.focus();
  await page.keyboard.press("Enter");
  await expect(shell).toHaveAttribute("data-shake-count", "1");
  for (let i = 0; i < 8; i++) await nudge.click();
  await expect(shell).toHaveAttribute("data-stool-state", "fallen");
  await expect(nudge).toBeDisabled();
  await page.getByRole("button", { name: "Sunroom", exact: true }).click();
  await expect(shell).toHaveAttribute("data-shake-count", "0");
  await expect(nudge).toBeEnabled();
});

test("interactive room renders, changes locations and styles, and adds the chosen look", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  const planner = page.locator("#room-preview");
  await planner.scrollIntoViewIfNeeded();
  await expect(page.locator(".room-canvas-shell")).toHaveAttribute(
    "data-renderer-state",
    "ready",
    { timeout: 20000 },
  );
  const canvas = planner.locator("canvas");
  await expect(canvas).toBeVisible();
  const loft = await canvas.screenshot();
  await page.getByRole("button", { name: "Sunroom", exact: true }).click();
  await expect(page.locator(".room-canvas-shell")).toHaveAttribute(
    "data-room",
    "sunroom",
  );
  await expect
    .poll(async () => !(await canvas.screenshot()).equals(loft))
    .toBe(true);
  await page.getByRole("button", { name: "Potting Shed", exact: true }).click();
  await page
    .getByLabel("Your stool", { exact: true })
    .selectOption("boho-less");
  await expect(page.locator(".room-condition")).toContainText(
    "For if you’re less sure.",
  );
  await page.getByRole("button", { name: "Outline", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Outline", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  const beforeRotate = await canvas.screenshot();
  await page.getByRole("button", { name: "Rotate room left" }).click();
  await expect
    .poll(async () => !(await canvas.screenshot()).equals(beforeRotate))
    .toBe(true);
  await page.getByRole("button", { name: "Zoom room in" }).click();
  await page.getByRole("button", { name: "Reset room view" }).click();
  await page.getByRole("button", { name: "Materials", exact: true }).click();
  await page
    .getByLabel("Complimentary rope finish", { exact: true })
    .selectOption("Weathered fray");
  await page
    .getByRole("checkbox", { name: /Hang a little character/ })
    .uncheck();
  await page.getByRole("checkbox", { name: /Hang a little character/ }).check();
  await page.getByRole("button", { name: "Add this look to bag" }).click();
  await page.getByRole("button", { name: "Shopping bag, 1 items" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "The Tentative Daydream",
  );
  await expect(page.getByLabel("Rope for The Tentative Daydream")).toHaveValue(
    "Weathered fray",
  );
  await expect(page.locator(".cart-summary .total")).toContainText("$0.00");
  expect(errors).toEqual([]);
});

test("room planner keeps its choices usable when WebGL is unavailable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement,
      kind: string,
      ...args: any[]
    ) {
      if (
        kind === "webgl" ||
        kind === "webgl2" ||
        kind === "experimental-webgl"
      )
        return null;
      return original.apply(this, [kind, ...args] as any);
    } as typeof original;
  });
  await page.goto("/");
  await page.locator("#room-preview").scrollIntoViewIfNeeded();
  await expect(page.locator(".room-canvas-shell")).toHaveAttribute(
    "data-renderer-state",
    "unsupported",
    { timeout: 15000 },
  );
  await expect(page.locator(".room-fallback")).toContainText(
    "3D preview isn’t available",
  );
  await page
    .getByLabel("Your stool", { exact: true })
    .selectOption("industrial-less");
  await page.getByRole("button", { name: "Add this look to bag" }).click();
  await page.getByRole("button", { name: "Shopping bag, 1 items" }).click();
  await expect(page.getByRole("dialog")).toContainText("The Union Break");
});

test("SMS preview metadata is present in the HTML and points to a real inventory photo", async ({
  request,
}) => {
  const response = await request.get("/");
  expect(response.ok()).toBe(true);
  const html = await response.text();
  expect(html).toContain(
    'property="og:url" content="https://ricketystools.com/"',
  );
  expect(html).toContain('name="twitter:card" content="summary_large_image"');
  const imageUrl = html.match(/property="og:image"\s+content="([^"]+)"/)?.[1];
  expect(imageUrl).toBeTruthy();
  expect(
    products.map(
      (product) => new URL(product.image, "https://ricketystools.com").href,
    ),
  ).toContain(imageUrl);
  expect(html).toContain(`name="twitter:image" content="${imageUrl}"`);
  const image = await request.get(new URL(imageUrl!).pathname);
  expect(image.ok()).toBe(true);
  expect(image.headers()["content-type"]).toContain("image/");
});

test("free demo checkout, rope choice, persistence and simulated tracking", async ({
  page,
}) => {
  const requests: string[] = [];
  page.on("request", (request) => {
    if (request.method() !== "GET")
      requests.push(`${request.method()} ${request.url()}`);
  });
  await page.goto("/");
  await page
    .getByRole("button", { name: "View The Farmhouse Wobbler", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page
    .getByLabel("Complimentary Frayed Rope", { exact: true })
    .selectOption("Natural fray");
  await page.getByRole("button", { name: "Add to bag" }).click();
  await expect(page.getByLabel("Rope for The Farmhouse Wobbler")).toHaveValue(
    "Natural fray",
  );
  await page
    .getByRole("button", { name: "Increase The Farmhouse Wobbler quantity" })
    .click();
  await expect(page.locator(".quantity span")).toHaveText("2");
  await page
    .getByLabel("Rope for The Farmhouse Wobbler")
    .selectOption("Weathered fray");
  await page.getByRole("button", { name: "Checkout" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "No product or service will be delivered or should be expected.",
  );
  await expect(page.getByRole("dialog").locator("input")).toHaveCount(1);
  await page.getByLabel("What should we call you?").fill("Demo Guest");
  await page.getByRole("button", { name: "Save selection" }).click();
  await expect(page.locator(".order-info")).toContainText("RS-DEMO-");
  await expect(page.locator(".order-products")).toContainText("Weathered fray");
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Simulate the next step" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Tracking preview complete",
  );
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(
    page.getByRole("button", { name: "Shopping bag, 0 items" }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "Track an order", exact: true })
    .last()
    .click();
  await page.locator(".order-list>button").click();
  await expect(page.getByRole("dialog")).toContainText(
    "Tracking preview complete",
  );
});

test("collection filtering and browser-only profile", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Industrial", exact: true }).click();
  await expect(page.locator(".product-card")).toHaveCount(4);
  await expect(page.locator(".product-title")).toHaveText([
    "The Industrial Swayer",
    "The Foundry Fidget",
    "The Last-Bolt Loyalist",
    "The Union Break",
  ]);
  for (const category of ["Industrial", "Mid-century", "Boho"]) {
    await page.getByRole("button", { name: category, exact: true }).click();
    await expect(page.locator(".product-card")).toHaveCount(4);
    await expect(page.locator(".condition-tag.extra")).toHaveCount(1);
    await expect(page.locator(".condition-tag.less")).toHaveCount(1);
    await expect(
      page
        .locator(".product-tagline")
        .filter({ hasText: "For if you’re less sure." }),
    ).toHaveCount(1);
  }
  await page.getByRole("button", { name: /All stools/ }).click();
  await expect(page.locator(".product-card")).toHaveCount(18);
  await page.getByLabel("Sort products").selectOption("height");
  await expect(page.locator(".product-title").first()).toHaveText(
    "The Orchard Oddball",
  );
  await page
    .getByRole("button", { name: "Your account", exact: true })
    .last()
    .click();
  await page.getByLabel("Your display name").fill("Wobble Tester");
  await page.getByRole("button", { name: "Create profile" }).click();
  await expect(
    page.getByRole("heading", { name: "Hello, Wobble Tester." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.reload();
  await page
    .getByRole("button", { name: "Your account", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("heading", { name: "Hello, Wobble Tester." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  expect(errors).toEqual([]);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("images load, layout is bounded, and server refuses purchases", async ({
  page,
  request,
}, testInfo) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);
  for (const image of await page.locator("main img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect
      .poll(() =>
        image.evaluate(
          (i) =>
            (i as HTMLImageElement).complete &&
            (i as HTMLImageElement).naturalWidth > 0,
        ),
      )
      .toBe(true);
  }
  await expect
    .poll(() =>
      page
        .locator("main img")
        .evaluateAll((images) =>
          images.every(
            (i) =>
              (i as HTMLImageElement).complete &&
              (i as HTMLImageElement).naturalWidth > 0,
          ),
        ),
    )
    .toBe(true);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const response = await request.post("/api/checkout", {
    data: { total: 100 },
  });
  expect(response.status()).toBe(405);
  await page.evaluate(() => scrollTo(0, 0));
  await page.screenshot({
    path: `test-results/${testInfo.project.name}-home.png`,
    fullPage: true,
  });
});

test("complimentary Frayed Rope preference follows a new stool into checkout", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("radio", { name: /Weathered fray/ }).check();
  await page
    .getByRole("button", { name: "Pair it with your kind of stool" })
    .click();
  await page
    .getByRole("button", { name: "View The Patchwork Ponderer", exact: true })
    .click();
  await expect(
    page.getByLabel("Complimentary Frayed Rope", { exact: true }),
  ).toHaveValue("Weathered fray");
  await page.getByRole("button", { name: "Add to bag" }).click();
  await expect(page.getByLabel("Rope for The Patchwork Ponderer")).toHaveValue(
    "Weathered fray",
  );
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page
    .getByRole("button", {
      name: "Add The Orchard Oddball to bag",
      exact: true,
    })
    .click();
  await page.getByRole("button", { name: "Shopping bag, 2 items" }).click();
  await expect(page.getByLabel("Rope for The Orchard Oddball")).toHaveValue(
    "Weathered fray",
  );
  await page
    .getByLabel("Rope for The Orchard Oddball")
    .selectOption("No rope, thank you");
  await page.getByRole("button", { name: "Checkout" }).click();
  await expect(page.locator(".checkout-items")).toContainText(
    "The Patchwork Ponderer",
  );
  await expect(page.locator(".checkout-items")).toContainText("Weathered fray");
  await expect(page.locator(".checkout-items")).toContainText(
    "No rope, thank you",
  );
  await expect(page.locator(".checkout-total")).toContainText("$0.00");
  await page.getByRole("button", { name: "Save selection" }).click();
  await expect(page.locator(".order-products")).toContainText("Weathered fray");
});
