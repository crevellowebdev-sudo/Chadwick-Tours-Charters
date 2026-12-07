import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const base = 'http://127.0.0.1:5173';
const routes = ['/', '/services/', '/about/', '/faq/', '/contact/'];
const targets = new Set();
const checks = [];
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  for (const route of routes) {
    const response = await page.goto(base + route, { waitUntil: 'networkidle' });
    if (!response.ok()) throw new Error('Page failed: ' + route);
    for (const href of await page.locator('a[href]').evaluateAll(els => els.map(el => el.getAttribute('href')))) {
      const target = new URL(href, page.url());
      if (target.origin === base) targets.add(target.pathname + target.search + target.hash);
    }
  }
  for (const target of targets) {
    const url = new URL(target, base);
    const path = url.pathname === '/' ? '/' : url.pathname.replace(/\/$/, '') + '/';
    if (!routes.includes(path)) throw new Error('Unknown route: ' + target);
    if (url.hash) {
      await page.goto(url.href, { waitUntil: 'networkidle' });
      await page.locator(`[id="${decodeURIComponent(url.hash.slice(1))}"]`).waitFor({ state: 'attached' });
    }
    checks.push(target);
  }
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.evaluate(() => scrollTo(0, 1800));
    await page.waitForTimeout(100);
    const control = page.locator(width === 390 ? '.menu-toggle' : '.desktop-nav a').first();
    await control.focus();
    await page.waitForTimeout(500);
    const box = await control.boundingBox();
    if (box.y < 0) throw new Error('Focused navigation hidden');
    await page.locator('footer').evaluate(el => el.scrollIntoView({ behavior: 'instant' }));
    await expect(page.locator('.back-to-top')).toHaveCount(0);
    await page.locator('.footer-bottom button').click({ trial: true });
    checks.push(`${width}: focused header visible and floating button clears footer`);
  }
  await page.goto(base + '/services/', { waitUntil: 'networkidle' });
  await page.locator('.service-jump-nav a').first().hover();
  const scan = await new AxeBuilder({ page }).include('.service-jump-nav').withRules(['color-contrast']).analyze();
  if (scan.violations.length) throw new Error(JSON.stringify(scan.violations));
  checks.push('Service navigation hover contrast passes');
  await fs.writeFile('qa/control-links.json', JSON.stringify({ checked: checks.length, passed: checks }, null, 2));
  console.log(`PASS ${checks.length} route, anchor, focus, footer and hover checks`);
} finally { await browser.close(); }
