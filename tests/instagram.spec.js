import { test, expect } from '@playwright/test';
import { loadInstagramFeed } from '../api/instagram-feed.js';
import AxeBuilder from '@axe-core/playwright';

const posts = [1,2,3,4].map(index => ({ id:String(index), caption:`Studio post ${index}`, image:`https://images.example.com/post-${index}.jpg`, permalink:`https://www.instagram.com/p/studio${index}/`, timestamp:`2026-12-${String(17-index).padStart(2,'0')}T10:00:00Z`, type:'IMAGE' }));

test('Instagram adapter returns only the three newest posts from the correct account', async () => {
  expect((await loadInstagramFeed({})).status).toBe('unconfigured');
  const data = [1,2,3,4,5,6].map(index => ({ id:String(index), caption:`Post ${index}`, media_type:index === 6 ? 'VIDEO':'IMAGE', media_url:`https://images.example.com/${index}.jpg`, thumbnail_url:`https://images.example.com/thumb-${index}.jpg`, permalink:`https://www.instagram.com/p/item${index}/`, timestamp:`2026-12-${String(index).padStart(2,'0')}T00:00:00Z` }));
  const request = async (url, options) => {
    expect(options.headers.Authorization).toBe('Bearer test-only-token');
    expect(url).not.toContain('test-only-token');
    return { ok:true, json:async () => url.includes('/media?') ? {data} : {username:'momentumstudios.us'} };
  };
  const feed = await loadInstagramFeed({accessToken:'test-only-token',request});
  expect(feed.posts.map(post=>post.id)).toEqual(['6','5','4']);
  expect(feed.posts[0].image).toContain('thumb-6.jpg');
  expect(JSON.stringify(feed)).not.toContain('test-only-token');
  await expect(loadInstagramFeed({accessToken:'test-only-token',request:async()=>({ok:true,json:async()=>({username:'another-account'})})})).rejects.toThrow('mismatch');
});

test('Instagram shelf boxes render three posts and the handle before the goodbye', async ({page}) => {
  await page.route('**/api/instagram-feed', route=>route.fulfill({json:{status:'ready',posts}}));
  await page.route('https://images.example.com/**', route=>route.fulfill({contentType:'image/svg+xml',body:'<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500"><rect width="500" height="500" fill="#859c7a"/></svg>'}));
  for(const width of [390,1440]) {
    await page.setViewportSize({width,height:900});
    await page.goto('/');
    await expect(page.locator('.social-shelf')).toHaveAttribute('data-feed-ready','true');
    expect(await page.locator('.social-box').count()).toBe(4);
    await expect(page.locator('[data-instagram-post]').first()).toHaveAttribute('href',posts[0].permalink);
    const geometry=await page.locator('.social-shelf').evaluate(el=>({bottom:el.getBoundingClientRect().bottom,footer:document.querySelector('.site-footer').getBoundingClientRect().top,overflow:document.documentElement.scrollWidth>innerWidth}));
    expect(geometry.bottom).toBeLessThanOrEqual(geometry.footer+1);
    expect(geometry.overflow).toBe(false);
    await expect(page.locator('[data-instagram-post]')).toHaveCount(3);
    await expect(page.locator('.social-scene-photo')).toHaveCount(1);
    await expect(page.getByAltText('Instagram Posts', {exact:true})).toBeVisible();
    const scroller = page.locator('.social-shelf-scroller');
    if(width === 390) {
      expect(await scroller.evaluate(el => el.scrollWidth > el.clientWidth)).toBe(true);
      await scroller.evaluate(el => el.scrollLeft = el.scrollWidth);
      const handle = await page.locator('.social-handle').boundingBox();
      expect(handle.x).toBeGreaterThanOrEqual(0);
      expect(handle.x+handle.width).toBeLessThanOrEqual(width);
    }
    await expect(page.locator('.sign-chains,.social-motion-toggle')).toHaveCount(0);
    await expect(page.locator('.social-box').first()).toHaveCSS('animation-name','none');
  }
});

test('Instagram fallback does not fabricate posts and keeps the profile link accessible', async ({page}) => {
  await page.route('**/api/instagram-feed', route=>route.fulfill({json:{status:'unconfigured',posts:[]}}));
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await expect(page.locator('.social-shelf')).toHaveAttribute('data-feed-ready','false');
  await expect(page.locator('[data-instagram-post] .instagram-post-image')).toHaveCount(0);
  await expect(page.locator('.social-handle')).toHaveAttribute('href','https://www.instagram.com/momentumstudios.us/');
  const result=await new AxeBuilder({page}).include('.social-shelf').withTags(['wcag2a','wcag2aa','wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
});
