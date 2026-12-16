import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const productNames = [
  "Momentum Motion",
  "Content Crunch",
  "Fresh Frames",
  "Social Pop",
  "Paid Heat",
  "Clean Sites",
  "Original Blend",
];

test("production routes, assets, navigation and responsive bounds", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400)
      errors.push(`${response.status()} ${response.url()}`);
  });
  for (const width of [1440, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/services.html"]) {
      const response = await page.goto(route);
      expect(response.status()).toBe(200);
      await page.evaluate(() => document.fonts.ready);
      expect(await page.locator("h1").count()).toBe(1);
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      const brokenImages = await page
        .locator("img")
        .evaluateAll((images) =>
          images
            .filter((image) => image.complete && image.naturalWidth === 0)
            .map((image) => image.src),
        );
      expect(brokenImages).toEqual([]);
      const badLinks = await page
        .locator('a[href^="#"]')
        .evaluateAll((links) =>
          links
            .filter(
              (link) => !document.querySelector(link.getAttribute("href")),
            )
            .map((link) => link.getAttribute("href")),
        );
      expect(badLinks).toEqual([]);
    }
  }
  expect(errors).toEqual([]);
});

test("all seven products open accurate details; keyboard closes and restores focus", async ({
  page,
}) => {
  await page.goto("/#services");
  await expect(page.locator("[data-product]")).toHaveCount(7);
  for (const name of productNames) {
    const product = page.locator(".creative-aisle").getByRole("button", {
      name: new RegExp(`Explore ${name}`),
    });
    await product.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.locator("#dialog-title")).toHaveText(name);
    await expect(page.locator("#dialog-capabilities li")).toHaveCount(3);
    await expect(page.locator("#dialog-description")).not.toBeEmpty();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(product).toBeFocused();
  }
});

test("service inquiry selects interest and prepares a correctly encoded draft without sending", async ({
  page,
}) => {
  await page.goto("/#services");
  await page.locator('[data-product="heat"]').click();
  await page.getByRole("link", { name: "Put it on your list" }).click();
  await expect(
    page.getByRole("checkbox", {
      name: "Google & Meta Advertising",
      exact: true,
    }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Let’s make it happen" }).click();
  await expect(page.locator(".inquiry-actions")).toBeHidden();
  await page.getByRole("textbox", { name: "Your name" }).fill("Jordan Example");
  await page
    .getByRole("textbox", { name: "Email", exact: true })
    .fill("jordan@example.com");
  await page.getByRole("textbox", { name: "Business" }).fill("Original & Co.");
  await page
    .getByRole("textbox", { name: "Tell us about the project" })
    .fill(
      "A launch campaign with film & photography.\nLet’s make it original.",
    );
  await page.getByRole("button", { name: "Let’s make it happen" }).click();
  const href = await page.locator("#email-draft").getAttribute("href");
  const draft = new URL(href);
  expect(draft.pathname).toBe("hello@momentumstudios.us");
  expect(draft.searchParams.get("subject")).toBe(
    "Project inquiry: Original & Co.",
  );
  expect(draft.searchParams.get("body")).toContain("Google & Meta Advertising");
  expect(draft.searchParams.get("body")).toContain("jordan@example.com");
  expect(draft.searchParams.get("body")).toContain(
    "film & photography.\nLet’s make it original.",
  );
  await expect(page.locator("#form-status")).toContainText(
    "Your draft is ready",
  );
  await page
    .getByRole("textbox", { name: "Business" })
    .fill("Updated business");
  await expect(page.locator(".inquiry-actions")).toBeHidden();
  await expect(page.locator("#form-status")).toContainText(
    "Prepare a new draft",
  );
});

test("the pinned entrance uses independent depth and reverses when scrolling back", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.evaluate(
    () => (document.documentElement.style.scrollBehavior = "auto"),
  );
  const scrollProgress = async (progress) => {
    await page.evaluate((p) => {
      const entrance = document.querySelector(".entrance");
      const sticky = document.querySelector(".entrance-sticky");
      const header = document.querySelector(".site-header");
      scrollTo(
        0,
        entrance.offsetTop -
          header.offsetHeight +
          (entrance.offsetHeight - sticky.offsetHeight) * p,
      );
    }, progress);
    await expect
      .poll(() =>
        page
          .locator(".entrance")
          .evaluate((element) =>
            Number(element.style.getPropertyValue("--progress")),
          ),
      )
      .toBeCloseTo(progress, 2);
  };
  await scrollProgress(0.5);
  const half = await page.locator(".store-camera").evaluate((element) => ({
    z: parseFloat(element.style.getPropertyValue("--camera-z")),
    angle: parseFloat(element.style.getPropertyValue("--door-angle")),
  }));
  expect(half.z).toBeGreaterThan(400);
  expect(half.angle).toBeGreaterThan(70);
  await scrollProgress(1);
  await expect(page.locator(".facade-plane")).toHaveCSS("visibility", "hidden");
  await scrollProgress(0);
  await expect(page.locator(".facade-plane")).toHaveCSS(
    "visibility",
    "visible",
  );
  expect(
    await page
      .locator(".store-camera")
      .evaluate((element) =>
        parseFloat(element.style.getPropertyValue("--door-angle")),
      ),
  ).toBe(0);
});

test("reduced motion skips the entrance and the service menu works without JavaScript", async ({
  browser,
}) => {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto("/");
  expect(
    await page
      .locator(".entrance")
      .evaluate((element) => Math.abs(element.offsetHeight - innerHeight) < 2),
  ).toBe(true);
  await page.getByRole("link", { name: "Come on in" }).click();
  await expect(page).toHaveURL(/#services$/);
  expect(
    await page
      .locator(".store-camera")
      .evaluate((element) =>
        parseFloat(element.style.getPropertyValue("--door-angle")),
      ),
  ).toBe(0);
  await context.close();
  const noJS = await browser.newContext({ javaScriptEnabled: false });
  const fallback = await noJS.newPage();
  await fallback.goto("/services.html");
  await expect(fallback.locator(".menu-service")).toHaveCount(7);
  await expect(
    fallback.getByRole("heading", { name: "Video Production", exact: true }),
  ).toBeVisible();
  await noJS.close();
});

test("essential page and dialog accessibility", async ({ page }) => {
  await page.goto("/");
  const home = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(home.violations).toEqual([]);
  await page.locator('[data-product="motion"]').click();
  const dialog = await new AxeBuilder({ page })
    .include("#service-dialog")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(dialog.violations).toEqual([]);
});

test("foreground counter products open services and CRTs are ready without a fake video", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".room-plane")).toHaveAttribute("inert", "");
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    const entrance = document.querySelector(".entrance");
    const sticky = document.querySelector(".entrance-sticky");
    scrollTo(0, (entrance.offsetHeight - sticky.offsetHeight) * 0.9);
  });
  await expect(page.locator(".room-plane")).not.toHaveAttribute("inert");
  await expect(page.locator("[data-room-product]")).toHaveCount(7);
  for (const id of [
    "motion",
    "crunch",
    "frames",
    "social",
    "heat",
    "sites",
    "blend",
  ]) {
    const button = page.locator(`[data-room-product="${id}"]`);
    await button.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(page.locator("#dialog-description")).not.toBeEmpty();
    await page.keyboard.press("Escape");
    await expect(button).toBeFocused();
  }
  await expect(page.locator(".feature-standby")).toBeVisible();
  await expect(page.locator(".feature-video")).toBeHidden();
  expect(await page.locator(".feature-video").getAttribute("src")).toBeNull();
  expect(
    await page
      .locator(".feature-video")
      .evaluate((video) => video.loop && video.controls && video.playsInline),
  ).toBe(true);
  await expect(page.locator(".room-brand-tv img")).toBeVisible();
  const effects = page.getByRole("button", {
    name: "Pause television static effects",
  });
  await effects.click();
  await expect(page.locator(".room-plane")).toHaveClass(/tv-effects-paused/);
  await expect(page.locator(".brand-tv-noise")).toHaveCSS(
    "animation-name",
    "none",
  );
  const result = await new AxeBuilder({ page })
    .include(".room-plane")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(result.violations).toEqual([]);
});

test("the phone counter can reveal every package without clipping the page", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    const entrance = document.querySelector(".entrance"),
      sticky = document.querySelector(".entrance-sticky");
    scrollTo(0, (entrance.offsetHeight - sticky.offsetHeight) * 0.9);
  });
  await expect(page.locator(".room-plane")).not.toHaveAttribute("inert");
  for (const id of ["motion", "blend"]) {
    await page.locator(`[data-room-product="${id}"]`).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
  }
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});
