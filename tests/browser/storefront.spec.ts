import { test, expect } from "@playwright/test";
import { products } from "../../src/store";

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
  await page.getByRole("button", { name: "Add to demo bag" }).click();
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
  await page.getByRole("button", { name: "Try demo checkout" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "You won’t pay anything",
  );
  await expect(page.getByRole("dialog").locator("input")).toHaveCount(1);
  await page.getByLabel("What should we call you?").fill("Demo Guest");
  await page.getByRole("button", { name: "Create a pretend order" }).click();
  await expect(page.locator(".order-info")).toContainText("RS-DEMO-");
  await expect(page.locator(".order-products")).toContainText("Weathered fray");
  for (let i = 0; i < 3; i++)
    await page.getByRole("button", { name: "Simulate the next step" }).click();
  await expect(page.getByRole("dialog")).toContainText(
    "Imaginary delivery complete",
  );
  expect(requests).toEqual([]);
  await page.getByRole("button", { name: "Close dialog" }).click();
  await expect(
    page.getByRole("button", { name: "Shopping bag, 0 items" }),
  ).toBeVisible();
  await page.reload();
  await page
    .getByRole("button", { name: "Track a pretend order", exact: true })
    .click();
  await page.locator(".order-list>button").click();
  await expect(page.getByRole("dialog")).toContainText(
    "Imaginary delivery complete",
  );
});

test("collection filtering and browser-only profile", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await page.getByRole("button", { name: "Industrial", exact: true }).click();
  await expect(page.locator(".product-card")).toHaveCount(2);
  await expect(page.locator(".product-title")).toHaveText([
    "The Industrial Swayer",
    "The Foundry Fidget",
  ]);
  await page.getByRole("button", { name: /All stools/ }).click();
  await expect(page.locator(".product-card")).toHaveCount(12);
  await page.getByLabel("Sort products").selectOption("height");
  await expect(page.locator(".product-title").first()).toHaveText(
    "The Orchard Oddball",
  );
  await page
    .getByRole("button", { name: "Your demo account", exact: true })
    .last()
    .click();
  await page.getByLabel("Your display name").fill("Wobble Tester");
  await page.getByRole("button", { name: "Create demo profile" }).click();
  await expect(
    page.getByRole("heading", { name: "Hello, Wobble Tester." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Close dialog" }).click();
  await page.reload();
  await page
    .getByRole("button", { name: "Your demo account", exact: true })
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
  await page.getByRole("button", { name: "Add to demo bag" }).click();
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
  await page.getByRole("button", { name: "Try demo checkout" }).click();
  await expect(page.locator(".checkout-items")).toContainText(
    "The Patchwork Ponderer",
  );
  await expect(page.locator(".checkout-items")).toContainText("Weathered fray");
  await expect(page.locator(".checkout-items")).toContainText(
    "No rope, thank you",
  );
  await expect(page.locator(".checkout-total")).toContainText("$0.00");
  await page.getByRole("button", { name: "Create a pretend order" }).click();
  await expect(page.locator(".order-products")).toContainText("Weathered fray");
});
