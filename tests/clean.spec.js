import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

// Keep provider availability separate from deterministic application checks.
test.beforeEach(async ({ page }) => {
  await page.route('https://player.vimeo.com/**', route => route.fulfill({ contentType: 'text/html', body: '<html><body>Vimeo player fixture</body></html>' }));
  await page.route('https://www.youtube-nocookie.com/**', route => route.fulfill({ contentType: 'text/html', body: '<html><body>YouTube player fixture</body></html>' }));
  await page.route('https://scripts.sirv.com/**', route => route.fulfill({ contentType: 'application/javascript', body: 'window.Sirv={start(){ document.querySelectorAll(".Sirv").forEach(el=>el.dataset.initialized="true") }};' }));
  await page.route('https://images-pw.pixieset.com/**', route => route.fulfill({ contentType: 'image/svg+xml', body: '<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="800"><rect width="1200" height="800" fill="#888"/></svg>' }));
});

test('clean replica builds separately, preserves reference order, and fits mobile and desktop', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/clean/');
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator('h1')).toHaveText('Content systems forbuilding Momentum.');
    expect(await page.locator('main > section').count()).toBe(8);
    expect(await page.locator('[data-media-key]').count()).toBe(16);
    expect(await page.locator('.create-grid article').count()).toBe(12);
    expect(await page.locator('.process-list li').count()).toBe(6);
    expect(await page.locator('.site-header,.store-camera,.aisle-camera').count()).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.goto('/');
  await expect(page.getByRole('link', { name: 'CLEAN SITE →' })).toHaveAttribute('href', '/clean/');
  await page.goto('/services.html');
  await expect(page.getByRole('link', { name: 'CLEAN SITE →' })).toHaveAttribute('href', '/clean/');
  expect(errors).toEqual([]);
});

test('clean sections fade once, support reduced motion, and remain visible without JavaScript', async ({ page, browser }) => {
  await page.goto('/clean/');
  const problem = page.locator('.clean-dark').first().locator('[data-fade]');
  await expect(problem).toHaveClass(/fade-ready/);
  await problem.scrollIntoViewIfNeeded();
  await expect(problem).toHaveClass(/is-visible/);
  await page.evaluate(() => scrollTo(0, 0));
  await expect(problem).toHaveClass(/is-visible/);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(problem).not.toHaveClass(/fade-ready/);
  const context = await browser.newContext({ javaScriptEnabled: false });
  const noJS = await context.newPage();
  await noJS.goto('/clean/');
  expect(await noJS.locator('#contact').evaluate(el => getComputedStyle(el.querySelector('[data-fade]')).opacity)).toBe('1');
  await expect(noJS.getByRole('link', { name: 'hello@momentumstudios.us' })).toHaveAttribute('href', 'mailto:hello@momentumstudios.us');
  await context.close();
});

test('clean inquiry prepares a reviewable draft and invalidates it when changed', async ({ page }) => {
  await page.goto('/clean/#contact');
  await page.getByLabel('Full Name*').fill('Alex & Sam');
  await page.getByLabel('Email*').fill('alex@example.com');
  await page.getByLabel('Company*').fill('Studio + Co');
  await page.getByLabel('Website*').fill('https://example.com');
  await page.getByLabel('Biggest pain point right now?*').fill('A reusable library for our launch.');
  await page.getByRole('button', { name: 'SEND MESSAGE' }).click();
  const draft = page.getByRole('link', { name: 'Open email draft →' });
  await expect(draft).toBeFocused();
  const href = decodeURIComponent(await draft.getAttribute('href'));
  expect(href).toContain('Studio + Co');
  expect(href).toContain('Alex & Sam');
  expect(href).toContain('A reusable library for our launch.');
  await expect(page.getByRole('status')).toContainText('review and send');
  await page.getByLabel('Company*').fill('Updated company');
  await expect(page.locator('#clean-draft')).toBeHidden();
});

test('clean replica preserves accessible structure and labels', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/clean/');
  // Preserve the reference's white-on-teal palette; this check covers structure and labels.
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).disableRules(['color-contrast']).analyze();
  expect(results.violations).toEqual([]);
});


test('labeled Vimeo, YouTube and Sirv entries map to the supplied slots and missing images remain placeholders', async ({ page }) => {
  await page.goto('/clean/');
  const vimeo = ['1196368527','1196148534','1121221539','1124060312'];
  for (let i=0;i<vimeo.length;i++) {
    const player = page.locator(`[data-media-key="hero-${i+1}"] iframe`);
    const url = new URL(await player.getAttribute('src'));
    expect(url.pathname).toBe(`/video/${vimeo[i]}`);
    expect(url.searchParams.get('muted')).toBe('1');
    expect(url.searchParams.get('background')).toBe('1');
    expect(url.searchParams.get('autoplay')).toBe('1');
    await expect(player).toHaveAttribute('title', /Momentum Studios/);
  }
  for (const [slot,id] of [['1','933919894'],['3','933917662'],['4','1196370108']]) {
    await expect(page.locator(`[data-media-key="work-${slot}"] iframe`)).toHaveAttribute('src', new RegExp(`/video/${id}\\?`));
  }
  await expect(page.locator('[data-media-key="work-6"] iframe')).toHaveAttribute('src', /youtube-nocookie.com\/embed\/c1JAIQffkwk/);
  await expect(page.locator('[data-media-key="work-5"] .Sirv')).toHaveAttribute('data-src', /Third%20Brake%20Light.spin/);
  expect(await page.locator('.media-placeholder').count()).toBe(6);
  await expect(page.getByRole('button', { name: 'Pause or resume looping videos' })).toHaveAttribute('aria-pressed','false');
  await page.getByRole('button', { name: 'Pause or resume looping videos' }).click();
  await expect(page.getByRole('button', { name: 'Pause or resume looping videos' })).toHaveAttribute('aria-pressed','true');
  await page.emulateMedia({ reducedMotion:'reduce' });
  await page.reload();
  const paused = new URL(await page.locator('[data-media-key="hero-1"] iframe').getAttribute('src'));
  expect(paused.searchParams.get('autoplay')).toBe('0');
  expect(paused.searchParams.get('controls')).toBe('1');
});

test.describe('toolbox mobile interactions', () => {
  test.use({ hasTouch: true });
test('toolbox comparison supports keyboard, pointer and touch interaction', async ({ page }) => {
  await page.setViewportSize({ width:390, height:844 });
  await page.goto('/clean/');
  const range = page.getByRole('slider', { name:'Compare toolbox before and after' });
  await range.focus();
  await range.press('End');
  await expect(range).toHaveValue('100');
  await expect(range).toHaveAttribute('aria-valuetext','100% before, 0% after');
  await range.press('Home');
  await expect(range).toHaveValue('0');
  const rect = await range.boundingBox();
  await range.click({ position: { x: rect.width * .75, y: rect.height * .5 } });
  expect(Number(await range.inputValue())).toBeGreaterThan(60);
  await range.tap({ position: { x: rect.width * .25, y: rect.height * .5 } });
  expect(Number(await range.inputValue())).toBeLessThan(40);
  await expect(page.locator('[data-media-key="work-8"] img')).toHaveCount(2);
});

});
