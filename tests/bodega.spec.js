import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.beforeEach(async ({ page }) => {
  await page.route('**/api/instagram-feed', route => route.fulfill({ json: { status:'unconfigured', posts:[] } }));
});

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
        entrance.offsetTop +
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

test("returning from the store restores the same complete entrance at every zoom", async ({ page }) => {
  test.setTimeout(60000);
  for (const viewport of [{ width:1440, height:900 }, { width:390, height:844 }]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await page.evaluate(() => document.documentElement.style.scrollBehavior = "auto");
    const move = async progress => {
      await page.evaluate(async p => {
        const entrance = document.querySelector(".entrance");
        const stage = document.querySelector(".entrance-sticky");
        const start = scrollY;
        const destination = entrance.offsetTop + (entrance.offsetHeight - stage.offsetHeight) * p;
        // Small frame-by-frame steps expose clipping bugs that large jumps miss.
        const steps = Math.min(24, Math.max(2, Math.ceil(Math.abs(destination - start) / 40)));
        for (let step = 1; step <= steps; step++) {
          scrollTo(0, start + (destination - start) * step / steps);
          await new Promise(requestAnimationFrame);
        }
        await new Promise(requestAnimationFrame);
      }, progress);
    };
    const views = new Map();
    for (const progress of [0, .15, .4, .65, 1]) {
      await move(progress);
      views.set(progress, (await page.screenshot({ animations:"disabled" })).toString("base64"));
    }
    // Repeat the complete journey: a single fast reversal missed this bug.
    for (let round = 0; round < 2; round++) {
      await move(3);
      for (const progress of [1, .65, .4, .15, 0]) {
        await move(progress);
        const after = (await page.screenshot({ animations:"disabled" })).toString("base64");
        const difference = await page.evaluate(async ([before, after]) => {
          const decode = async base64 => createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
          const images = await Promise.all([decode(before), decode(after)]);
          const canvas = document.createElement("canvas");
          canvas.width = images[0].width; canvas.height = images[0].height;
          const context = canvas.getContext("2d", { willReadFrequently:true });
          const pixels = images.map(image => {
            context.drawImage(image, 0, 0);
            return context.getImageData(0, 0, canvas.width, canvas.height).data;
          });
          let difference = 0;
          for (let i = 0; i < pixels[0].length; i += 4) {
            for (let channel = 0; channel < 3; channel++) difference += Math.abs(pixels[0][i + channel] - pixels[1][i + channel]);
          }
          images.forEach(image => image.close());
          return difference / (canvas.width * canvas.height * 3);
        }, [views.get(progress), after]);
        // Allow subtle CRT/grain motion, but catch missing or mis-clipped scenery.
        expect(difference, `${viewport.width}px return ${round} at ${progress}`).toBeLessThan(3);
      }
      if (round === 0) for (const progress of [.15, .4, .65, 1]) await move(progress);
    }
  }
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
  await page.getByRole("link", { name: "Come in, we're open" }).click();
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

test("the complete room and seven-product row retain their proportions at every size", async ({
  page,
}) => {
  for (const [width, height] of [
    [320, 740],
    [390, 844],
    [768, 1024],
    [1440, 960],
    [844, 390],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = "auto";
      const entrance = document.querySelector(".entrance"),
        sticky = document.querySelector(".entrance-sticky");
      scrollTo(0, (entrance.offsetHeight - sticky.offsetHeight) * 0.9);
    });
    await expect(page.locator(".room-plane")).not.toHaveAttribute("inert");
    const geometry = await page.evaluate(() => {
      const viewport = document
        .querySelector(".store-viewport")
        .getBoundingClientRect();
      const room = document
        .querySelector(".room-plane")
        .getBoundingClientRect();
      const products = [
        ...document.querySelectorAll("[data-room-product]"),
      ].map((el) => {
        const rect = el.getBoundingClientRect();
        return {
          left: rect.left,
          right: rect.right,
          bottom: rect.bottom,
          visible: rect.width > 0 && rect.height > 0,
        };
      });
      return {
        aspect: viewport.width / viewport.height,
        roomAspect: room.width / room.height,
        products,
        overflow: getComputedStyle(document.querySelector(".room-stock"))
          .overflowX,
        width: innerWidth,
      };
    });
    expect(geometry.aspect).toBeCloseTo(1672 / 941, 3);
    expect(geometry.roomAspect).toBeCloseTo(1672 / 941, 3);
    expect(geometry.products).toHaveLength(7);
    expect(geometry.overflow).toBe("visible");
    for (const product of geometry.products) {
      expect(product.visible).toBe(true);
      expect(product.left).toBeGreaterThanOrEqual(-0.5);
      expect(product.right).toBeLessThanOrEqual(geometry.width + 0.5);
    }
    const bottoms = geometry.products.map((product) => product.bottom);
    expect(Math.max(...bottoms) - Math.min(...bottoms)).toBeLessThan(1);
  }
});

test("every mobile counter product opens without swiping", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    const entrance = document.querySelector(".entrance"),
      sticky = document.querySelector(".entrance-sticky");
    scrollTo(0, (entrance.offsetHeight - sticky.offsetHeight) * 0.9);
  });
  await expect(page.locator(".room-plane")).not.toHaveAttribute("inert");
  const packageBounds = await page.locator(".counter-product-art").evaluateAll(items =>
    items.map(item => {
      const rect = item.getBoundingClientRect();
      return { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom, width: rect.width };
    })
  );
  for (let i = 0; i < packageBounds.length; i++) {
    expect(packageBounds[i].width).toBeGreaterThan(55);
    for (let j = i + 1; j < packageBounds.length; j++) {
      const a = packageBounds[i], b = packageBounds[j];
      expect(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top).toBe(true);
    }
  }
  for (const id of [
    "motion",
    "crunch",
    "frames",
    "social",
    "heat",
    "sites",
    "blend",
  ]) {
    await page.locator(`[data-room-product="${id}"]`).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.keyboard.press("Escape");
  }
  expect(
    await page.locator(".room-stock").evaluate((el) => el.scrollLeft),
  ).toBe(0);
});

test("the blue booth opens on scroll, exposes verified contact details, and stays open during an inquiry", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".phone-booth")).toHaveAttribute(
    "data-open",
    "false",
  );
  await expect(page.locator(".booth-interior")).toHaveAttribute("inert", "");
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    const booth = document.querySelector(".phone-booth");
    scrollTo(
      0,
      scrollY + booth.getBoundingClientRect().top - innerHeight * 0.25,
    );
  });
  await expect(page.locator(".phone-booth")).toHaveAttribute(
    "data-open",
    "true",
  );
  await expect(page.locator(".booth-interior")).not.toHaveAttribute("inert");
  await expect(page.locator(".notepad-phone")).toHaveAttribute(
    "href",
    "tel:+15092904668",
  );
  await expect(page.locator(".notepad-phone")).toHaveText("509-290-4668");
  await expect(page.locator(".notepad-email")).toHaveAttribute(
    "href",
    "mailto:hello@momentumstudios.us",
  );
  await expect(page.locator(".notepad-location")).toContainText(
    "Based in Spokane, WA",
  );
  await expect(page.locator(".notepad-location")).toContainText(
    "Working everywhere.",
  );
  await page.getByRole("textbox", { name: "Your name" }).fill("Taylor Example");
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator(".phone-booth")).toHaveAttribute(
    "data-open",
    "true",
  );
  await expect(page.getByRole("textbox", { name: "Your name" })).toHaveValue(
    "Taylor Example",
  );
});

test("contact deep links and reduced motion expose the same accessible form", async ({
  browser,
}) => {
  const context = await browser.newContext({
    reducedMotion: "reduce",
    viewport: { width: 390, height: 844 },
  });
  const page = await context.newPage();
  await page.goto("/#contact");
  await expect(page.locator(".phone-booth")).toHaveAttribute(
    "data-open",
    "true",
  );
  await expect(page.locator(".booth-interior")).not.toHaveAttribute("inert");
  await expect(page.locator(".booth-doors")).toHaveCSS("display", "none");
  const result = await new AxeBuilder({ page })
    .include("#contact")
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(result.violations).toEqual([]);
  await context.close();
  const fallback = await browser.newContext({ javaScriptEnabled: false });
  const noJS = await fallback.newPage();
  await noJS.goto("/#contact");
  await expect(noJS.locator(".booth-doors")).toHaveCSS("display", "none");
  await expect(noJS.getByRole("textbox", { name: "Your name" })).toBeVisible();
  await fallback.close();
});

test("the manual booth opener reveals the form and moves focus to the first question", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(() => {
    document.documentElement.style.scrollBehavior = "auto";
    const booth = document.querySelector(".phone-booth");
    scrollTo(
      0,
      scrollY + booth.getBoundingClientRect().top - innerHeight * 0.55,
    );
  });
  await expect(page.locator(".phone-booth")).toHaveAttribute(
    "data-open",
    "false",
  );
  await page.getByRole("button", { name: "Open the booth" }).click();
  await expect(page.locator(".phone-booth")).toHaveAttribute(
    "data-open",
    "true",
  );
  await expect(page.getByRole("textbox", { name: "Your name" })).toBeFocused();
});


test("portrait mobile storefront and interior fill the hero without letterboxing", async ({ page }) => {
  for (const [width, height] of [[320, 740], [390, 844], [430, 932]]) {
    await page.setViewportSize({ width, height });
    await page.goto("/");
    for (const progress of [0, 0.35, 0.65, 0.9, 0]) {
      await page.evaluate(progress => {
        document.documentElement.style.scrollBehavior = "auto";
        const entrance = document.querySelector(".entrance");
        const stage = document.querySelector(".entrance-sticky");
        scrollTo(0, (entrance.offsetHeight - stage.offsetHeight) * progress);
      }, progress);
      await expect.poll(async () => page.locator(".store-viewport").evaluate(el => {
        const scene = el.getBoundingClientRect();
        const stage = document.querySelector(".entrance-sticky").getBoundingClientRect();
        return scene.top <= stage.top + 1 && scene.bottom >= stage.bottom - 1
          && scene.left <= stage.left + 1 && scene.right >= stage.right - 1;
      })).toBe(true);
    }
    const ratio = await page.locator(".store-viewport").evaluate(el => el.clientWidth / el.clientHeight);
    expect(ratio).toBeCloseTo(1672 / 941, 2);
  }
});

test('Aisle 02 holds full-machine and screen views on mobile and desktop, reverses, and can be skipped', async ({ page }) => {
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const move = async progress => {
      await page.evaluate(progress => {
        document.documentElement.style.scrollBehavior = 'auto';
        const journey = document.querySelector('.aisle-journey');
        const stage = document.querySelector('.aisle-stage');
        scrollTo(0, journey.getBoundingClientRect().top + scrollY + (journey.offsetHeight - stage.offsetHeight) * progress);
      }, progress);
      await page.waitForTimeout(100);
    };
    await move(0);
    expect(await page.locator('.aisle-near').count()).toBe(0);
    for (const progress of [0, .45, .9]) {
      await move(progress);
      const covers = await page.locator('.aisle-backdrop').evaluate(el => {
        const image = el.getBoundingClientRect();
        const stage = document.querySelector('.aisle-stage').getBoundingClientRect();
        return image.top <= stage.top + 1 && image.bottom >= stage.bottom - 1
          && image.left <= stage.left + 1 && image.right >= stage.right - 1;
      });
      expect(covers).toBe(true);
    }
    await move(0);
    const distantHeight = await page.locator('#atm-display').evaluate(el => el.getBoundingClientRect().height);
    await move(.36);
    await expect(page.locator('.aisle-journey')).toHaveAttribute('data-view', 'full');
    const fullTransform = await page.locator('.aisle-camera').evaluate(el => getComputedStyle(el).transform);
    const fullHeight = await page.locator('#atm-display').evaluate(el => el.getBoundingClientRect().height);
    await expect(page.locator('#atm-display .inventory-note')).toHaveCount(0);
    const fullFits = await page.locator('.atm-face').evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.top >= document.querySelector('.site-header').offsetHeight && rect.bottom <= innerHeight + 1
        && rect.left >= 0 && rect.right <= innerWidth;
    });
    expect(fullFits).toBe(true);
    await move(.46);
    await expect(page.locator('.aisle-camera')).toHaveCSS('transform', fullTransform);
    await move(.85);
    await expect(page.locator('.aisle-journey')).toHaveAttribute('data-view', 'screen');
    const closeTransform = await page.locator('.aisle-camera').evaluate(el => getComputedStyle(el).transform);
    await move(.94);
    await expect(page.locator('.aisle-camera')).toHaveCSS('transform', closeTransform);
    await expect(page.locator('.aisle-backdrop')).toHaveCSS('transform', 'none');
    await expect(page.locator('.aisle-atm-plane')).toHaveCSS('transform', 'none');
    // The screen, ATM header, keypad and card reader remain in the close-up.
    const closeFits = await page.locator('.atm-cabinet').evaluate(el => {
      const rect = el.getBoundingClientRect();
      const header = document.querySelector('.site-header').offsetHeight;
      return rect.left + rect.width * .25 >= 0 && rect.left + rect.width * .75 <= innerWidth
        && rect.top + rect.height * .03 >= header && rect.top + rect.height * .61 <= innerHeight;
    });
    expect(closeFits).toBe(true);
    const screen = await page.locator('.atm-screen').boundingBox();
    expect(screen.x).toBeGreaterThanOrEqual(0);
    expect(screen.x + screen.width).toBeLessThanOrEqual(width);
    expect(screen.y + screen.height).toBeLessThanOrEqual(900);
    await expect(page.locator('.aisle-journey')).toHaveAttribute('data-arrived', 'true');
    const height = await page.locator('#atm-display').evaluate(el => el.getBoundingClientRect().height);
    expect(height).toBeGreaterThan(distantHeight * 1.5);
    expect(height).toBeGreaterThan(fullHeight * 1.25);
    await move(.41);
    await expect(page.locator('.aisle-journey')).toHaveAttribute('data-view', 'full');
    await move(0);
    await expect(page.locator('.aisle-journey')).toHaveAttribute('data-arrived', 'false');
    await page.locator('.aisle-skip').click();
    await expect(page.locator('.aisle-journey')).toHaveAttribute('data-arrived', 'true');
    await expect(page.locator('#atm-display')).toBeFocused();
    await expect(page.locator('.aisle-journey')).toHaveAttribute('data-view', 'full');
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#work');
  await expect(page.locator('.aisle-journey')).toHaveAttribute('data-arrived', 'true');
  await expect(page.locator('.aisle-skip')).toBeHidden();
});

test('ATM terminal cycles all content selections with side buttons and keyboard without clipping', async ({ page }) => {
  const titles = ['Short-Form Content', 'Paid Ad Creative', 'Brand Storytelling', 'Product Photography', 'Website Hero Media', 'Lifestyle Content', 'UGC-Style Creative', 'Podcast & Interview Content', 'Before & After Content', 'Campaign Visuals', 'Content Libraries', 'Creative Direction'];
  for (const width of [320, 390, 1440]) {
    await page.setViewportSize({ width, height:900 });
    await page.goto('/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('.aisle-journey')).toHaveAttribute('data-animated', 'true');
    await page.evaluate(() => {
      document.documentElement.style.scrollBehavior = 'auto';
      const journey = document.querySelector('.aisle-journey');
      const stage = document.querySelector('.aisle-stage');
      scrollTo(0, journey.getBoundingClientRect().top + scrollY + (journey.offsetHeight - stage.offsetHeight) * .9);
    });
    await expect(page.locator('.aisle-journey')).toHaveAttribute('data-view', 'screen');
    const next = page.getByRole('button', { name:'Next content selection' });
    const previous = page.getByRole('button', { name:'Previous content selection' });
    for (const button of [previous, next]) {
      const rect = await button.boundingBox();
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(width);
    }
    await expect(page.locator('.atm-welcome')).toBeVisible();
    await expect(page.locator('.atm-selection')).toBeHidden();
    const card = page.locator('.atm-card');
    await expect(next).toBeDisabled();
    await expect(previous).toBeDisabled();
    await expect(page.locator('.atm-insert-prompt')).toHaveCSS('animation-name', 'atm-insert-pulse');
    const cardRect = await card.boundingBox();
    expect(cardRect.y + cardRect.height).toBeLessThanOrEqual(900);
    if (width === 390) {
      // A partial drag must not unlock; the reader takes over only at halfway.
      await page.mouse.move(cardRect.x + cardRect.width / 2, cardRect.y + cardRect.height / 2);
      await page.mouse.down();
      await page.mouse.move(cardRect.x + cardRect.width / 2, cardRect.y + cardRect.height / 4, { steps:5 });
      await page.mouse.up();
      await expect(page.locator('.atm-card-dock')).toHaveAttribute('data-card-state', 'waiting');
      await expect(next).toBeDisabled();
      await page.waitForTimeout(800);
      const rest = await card.boundingBox();
      const slot = await page.locator('.atm-card-dock').boundingBox();
      await page.mouse.move(rest.x + rest.width / 2, rest.y + rest.height / 2);
      await page.mouse.down();
      await page.mouse.move(rest.x + rest.width / 2, slot.y - rest.height * .1, { steps:12 });
      await page.mouse.up();
    } else if (width === 1440) {
      await card.focus();
      await card.press('Enter');
    } else {
      await card.click();
    }
    await expect(next).toBeEnabled();
    await expect(card).toBeHidden();
    await expect(page.locator('.atm-insert-prompt')).toHaveCSS('animation-name', 'none');
    await next.click();
    for (let index = 0; index < titles.length; index++) {
      await expect(page.locator('.atm-welcome')).toBeHidden();
      await expect(page.locator('[data-atm-title]')).toHaveText(titles[index]);
      await expect(page.locator('[data-atm-description]')).not.toBeEmpty();
      const fits = await page.locator('.atm-terminal').evaluate(el => {
        const screen = el.getBoundingClientRect();
        const description = el.querySelector('[data-atm-description]').getBoundingClientRect();
        return el.scrollHeight <= el.clientHeight + 1 && description.bottom <= screen.bottom + 1;
      });
      expect(fits, titles[index]).toBe(true);
      await next.click();
    }
    await expect(page.locator('.atm-welcome')).toBeVisible();
    await expect(page.locator('.atm-selection')).toBeHidden();
    await previous.click();
    await expect(page.locator('[data-atm-title]')).toHaveText(titles.at(-1));
    await previous.press('ArrowRight');
    await expect(page.locator('.atm-welcome')).toBeVisible();
    await previous.press('ArrowRight');
    await expect(page.locator('[data-atm-title]')).toHaveText(titles[0]);
    await previous.press('ArrowLeft');
    await expect(page.locator('.atm-welcome')).toBeVisible();
  }
});

test.describe('ATM touch insertion', () => {
  test.use({ hasTouch:true });
  test('a touch tap inserts the card with reduced motion and unlocks browsing', async ({ page }) => {
    await page.setViewportSize({ width:390, height:844 });
    await page.emulateMedia({ reducedMotion:'reduce' });
    await page.goto('/');
    const card = page.locator('.atm-card');
    await card.scrollIntoViewIfNeeded();
    await expect(page.locator('.atm-selection-next')).toBeDisabled();
    await expect(page.locator('.atm-insert-prompt')).toHaveCSS('animation-name', 'none');
    await card.tap();
    await expect(card).toBeHidden();
    await expect(page.locator('.atm-selection-next')).toBeEnabled();
    await page.locator('.atm-selection-next').tap();
    await expect(page.locator('[data-atm-title]')).toHaveText('Short-Form Content');
  });
});
