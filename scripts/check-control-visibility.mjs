import { chromium } from '@playwright/test';
import fs from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const issues = [];
const base = 'http://127.0.0.1:5173';
let checked = 0;
try {
  const context = await browser.newContext({ reducedMotion: 'no-preference' });
  const page = await context.newPage();
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ['/', '/services/', '/about/', '/faq/', '/contact/']) {
      await page.goto(base + route, { waitUntil: 'networkidle' });
      await page.waitForTimeout(1500);
      for (const control of await page.locator('main a, main button, footer a, footer button').all()) {
        if (!(await control.isVisible())) continue;
        await control.evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.waitForTimeout(80);
        const issue = await control.evaluate(el => {
          const rect = el.getClientRects()[0];
          const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
          let opacity = 1;
          for (let parent = el; parent; parent = parent.parentElement) opacity *= Number(getComputedStyle(parent).opacity);
          return (!hit || !el.contains(hit) || opacity < 0.95) ? {
            label: el.textContent.trim() || el.getAttribute('aria-label') || el.className,
            blocker: hit?.className, opacity,
          } : null;
        });
        checked++;
        if (issue) issues.push({ width, route, ...issue });
      }
      if (route === '/' && [390, 1440].includes(width)) {
        await page.locator('.movement-copy .text-link').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.screenshot({ path: `qa/controls-about-link-${width}.png` });
      }
      if (route === '/services/' && [390, 1440].includes(width)) {
        await page.locator('.service-jump-nav').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await page.screenshot({ path: `qa/controls-service-nav-${width}.png` });
      }
      console.log(`${width} ${route}: checked`);
    }
  }
  await fs.writeFile('qa/control-visibility.json', JSON.stringify({ checked, issues }, null, 2));
  console.log(JSON.stringify({ checked, issues }));
  if (issues.length) process.exitCode = 1;
} finally { await browser.close(); }
