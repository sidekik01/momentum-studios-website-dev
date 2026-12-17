import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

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
