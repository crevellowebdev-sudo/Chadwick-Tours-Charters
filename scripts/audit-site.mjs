import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const base = process.env.QA_BASE_URL || 'http://127.0.0.1:5173';
const paths = ['/', '/services/', '/about/', '/faq/', '/contact/'];
const resume = process.argv.includes('--continue');
const previous = resume ? JSON.parse(await fs.readFile('qa/site-audit.json', 'utf8')) : null;
const checks = previous?.checks || [];
const errors = [];
const accessibility = previous?.accessibility || [];
const blockedPosts = [];
let passed = false;
const check = (condition, label) => { assert.ok(condition, label); checks.push(label); };
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({ reducedMotion: 'reduce', acceptDownloads: true });
  // This audit must never reach an email service, even if a test changes later.
  await context.route('**/*', async route => {
    const request = route.request();
    if (!['GET', 'HEAD'].includes(request.method())) {
      blockedPosts.push(request.url());
      return route.fulfill({ status: 503, contentType: 'application/json', body: '{"ok":false}' });
    }
    // Layout/link checks do not need to download background videos repeatedly.
    // Actual playback is checked separately below, with real video responses.
    if (new URL(request.url()).pathname.endsWith('.mp4')) return route.fulfill({ status: 204 });
    return route.continue();
  });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  for (const width of resume ? [] : [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of paths) {
      await page.goto(base + path, { waitUntil: 'networkidle' });
      await page.evaluate(async () => {
        await document.fonts.ready;
        await Promise.allSettled([...document.images].map(image => {
          image.loading = 'eager';
          return image.decode();
        }));
      });
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < total; y += 650) {
        await page.evaluate(y => scrollTo(0, y), y);
        await page.waitForTimeout(20);
      }
      const broken = await page.locator('img').evaluateAll(images => images.filter(i => !i.naturalWidth).map(i => i.src));
      check(!broken.length, `${width} ${path}: all displayed images load (${broken.join(', ')})`);
      const fonts = await page.evaluate(() => [...document.fonts].map(f => ({ family: f.family, status: f.status })));
      check(fonts.length === 4 && fonts.every(f => f.status !== 'error'), `${width} ${path}: local fonts resolve`);
      const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      accessibility.push({ width, path, violations: result.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) })) });
      check(!result.violations.length, `${width} ${path}: automated WCAG checks (${result.violations.map(v => v.id).join(', ')})`);
      const links = await page.locator('a[href]').evaluateAll(links => links.map(a => ({ href: a.getAttribute('href'), target: a.target, rel: a.rel })));
      for (const link of links) {
        check(link.href && link.href !== '#', `${width} ${path}: link has a destination`);
        if (link.href.startsWith('tel:')) check(/^tel:\+16478864503$/.test(link.href), `${path}: phone link uses Chadwick number`);
        if (link.href.startsWith('https://mail.google.com')) check(new URL(link.href).searchParams.get('to') === 'chadwicktours@gmail.com', `${path}: email draft targets Chadwick`);
        if (link.target === '_blank') check(link.rel.includes('noopener'), `${path}: new-tab link has opener protection`);
      }
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: `qa/site-${path.split('/')[1] || 'home'}-${width}.png`, fullPage: true });
      console.log(`PASS ${width} ${path}: images, fonts, links, accessibility`);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(base, { waitUntil: 'networkidle' });
  const toggle = page.getByRole('button', { name: 'Open navigation' });
  await toggle.click();
  const menu = page.getByRole('dialog', { name: 'Navigation' });
  await expect(menu).toBeVisible();
  check(await page.locator('main').evaluate(el => el.inert), 'Mobile menu makes background inert');
  const focusable = menu.locator('a,button');
  await focusable.last().focus();
  await page.keyboard.press('Tab');
  check(await focusable.first().evaluate(el => el === document.activeElement), 'Mobile menu traps forward focus');
  await page.keyboard.press('Shift+Tab');
  check(await focusable.last().evaluate(el => el === document.activeElement), 'Mobile menu traps backward focus');
  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();
  check(await toggle.evaluate(el => el === document.activeElement), 'Escape returns focus to menu toggle');
  await toggle.click();
  await menu.locator('nav a').nth(1).click();
  await page.waitForURL(/\/services\/?$/);
  await expect(menu).toBeHidden();
  check(await page.locator('main').evaluate(el => !el.inert) && await page.evaluate(() => document.body.style.overflow !== 'hidden'), 'Menu navigation unlocks background and scrolling');

  const serviceIds = ['niagara-falls-tour', 'wine-tasting', 'private-charter', 'corporate-event', 'special-event', 'shuttle-service'];
  for (const id of serviceIds) {
    await page.goto(`${base}/services/#${id}`, { waitUntil: 'networkidle' });
    await page.locator(`#${id} a.button`).click();
    await page.waitForURL('**/contact/**');
    await expect(page.locator('#service')).toHaveValue(id);
    check(true, `${id}: actual service quote click preselects matching inquiry`);
  }
  await page.goto(`${base}/contact/?service=invalid#general-inquiries`, { waitUntil: 'networkidle' });
  await expect(page.locator('#service')).toHaveValue('');
  check(true, 'Unknown service parameter leaves a safe empty selection');
  for (const policy of ['Terms & Conditions', 'Privacy Policy']) {
    await page.locator('.footer-policies').getByRole('button', { name: policy, exact: true }).click();
    const dialog = page.getByRole('dialog', { name: policy, exact: true });
    const pending = page.waitForEvent('download');
    await dialog.locator('a[download]').click();
    const download = await pending;
    check((await download.failure()) === null && download.suggestedFilename().endsWith('.md'), `${policy}: real file download succeeds`);
    const saved = await download.path();
    check((await fs.readFile(saved, 'utf8')).includes('Chadwick'), `${policy}: download contains the policy`);
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await page.waitForFunction(() => document.body.style.overflow !== 'hidden');
    check(await page.evaluate(() => document.body.style.overflow !== 'hidden'), `${policy}: Escape restores page scrolling`);
  }
  await page.goto(base, { waitUntil: 'networkidle' });
  await page.locator('.destination-index button').last().press('ArrowDown');
  await expect(page.locator('#destination-tab-0')).toHaveAttribute('aria-selected', 'true');
  await page.locator('.fleet-tabs button').last().press('ArrowRight');
  await expect(page.locator('#fleet-tab-0')).toHaveAttribute('aria-selected', 'true');
  check(true, 'Destination and fleet keyboard selection wraps');
  await page.locator('.movement-heading').scrollIntoViewIfNeeded();
  await page.locator('.back-to-top').click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  check(await page.locator('#main-content').evaluate(el => el === document.activeElement), 'Floating back-to-top returns scroll and keyboard focus');
  await page.locator('.footer-bottom button').click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  check(true, 'Footer back-to-top works');
  await context.close();

  const mediaContext = await browser.newContext({ reducedMotion: 'reduce' });
  await mediaContext.route('**/*', route => ['GET', 'HEAD'].includes(route.request().method()) ? route.continue() : route.abort());
  const mediaPage = await mediaContext.newPage();
  mediaPage.on('pageerror', error => errors.push(error.message));
  for (const width of [390, 1440]) {
    await mediaPage.setViewportSize({ width, height: 900 });
    await mediaPage.goto(base, { waitUntil: 'domcontentloaded' });
    await mediaPage.waitForFunction(() => {
      const video = document.querySelector('.home-hero video');
      return video?.readyState >= 2 && !video.paused && video.currentTime > 0;
    });
    const video = await mediaPage.locator('.home-hero video').evaluate(v => ({ width: v.videoWidth, source: v.currentSrc, muted: v.muted, loop: v.loop }));
    check(video.width === (width >= 1024 ? 3840 : 2560) && video.muted && video.loop, `${width}: correct hero video plays muted and loops`);
  }
  for (const path of ['/services/', '/about/']) {
    await mediaPage.goto(base + path, { waitUntil: 'domcontentloaded' });
    await mediaPage.waitForFunction(() => {
      const video = document.querySelector('.page-hero video');
      return video?.readyState >= 2 && !video.paused && video.currentTime > 0;
    });
    check(true, `${path}: hero video plays`);
  }
  await mediaPage.goto(base, { waitUntil: 'domcontentloaded' });
  for (let index = 0; index < 8; index++) {
    const tab = mediaPage.locator('.destination-index button').nth(index);
    await tab.click();
    const name = (await mediaPage.locator('.destination-caption h3').innerText()).trim();
    if (await mediaPage.locator('.destination-video.is-active').count()) {
      await mediaPage.waitForFunction(() => {
        const v = document.querySelector('.destination-video.is-active');
        return v && v.readyState >= 2 && !v.paused && v.currentTime > 0 && v.classList.contains('is-ready');
      });
      check(true, `${name}: selected destination video plays and appears`);
    } else {
      await expect(mediaPage.locator('.destination-image:not(.previous-image):not(video)')).toBeVisible();
      check(true, `${name}: image destination appears`);
    }
  }
  await mediaContext.close();
  check(blockedPosts.length === 0, 'Audit did not attempt any contact submission');
  check(errors.length === 0, `No JavaScript errors: ${errors.join('; ')}`);
  passed = true;
  console.log(`PASS ${checks.length} extended site checks; no real email sent.`);
} finally {
  await fs.writeFile('qa/site-audit.json', JSON.stringify({ passed, checks, accessibility, errors, blockedPosts }, null, 2));
  await browser.close();
}
