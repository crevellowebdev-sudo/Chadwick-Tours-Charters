import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';

const browser = await chromium.launch({ headless: true, channel: 'chrome' });
const results = [];
const errors = [];
const base = 'http://127.0.0.1:5173';
const routes = ['/', '/services/', '/about/', '/faq/', '/contact/'];
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of routes) {
      await page.goto(base + route, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.page')).opacity === '1');
      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < height; y += 700) {
        await page.evaluate(y => scrollTo(0, y), y);
        await page.waitForTimeout(20);
      }
      const layout = await page.evaluate(() => {
        const issues = [];
        const controls = [...document.querySelectorAll('a,button,input,select,textarea')].filter(el => el.checkVisibility() && !el.closest('[inert]'));
        for (const el of controls) {
          if (el.matches('.skip-link')) continue;
          const r = el.getBoundingClientRect();
          const label = el.textContent.trim() || el.getAttribute('aria-label') || el.id || el.className;
          if (r.left < -1 || r.right > innerWidth + 1) issues.push({ label, reason: 'outside viewport', left: r.left, right: r.right });
          if (getComputedStyle(el).opacity === '0') issues.push({ label, reason: 'transparent' });
          if (el.scrollWidth > el.clientWidth + 2 && el.clientWidth && !el.matches('input,select,textarea')) issues.push({ label, reason: 'content overflow', width: el.clientWidth, content: el.scrollWidth });
        }
        return { controls: controls.length, overflow: document.documentElement.scrollWidth > innerWidth + 1, issues };
      });
      const scan = await new AxeBuilder({ page }).withRules(['color-contrast', 'link-name', 'button-name']).analyze();
      const violations = scan.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) }));
      if ([390, 1440].includes(width)) {
        await page.screenshot({ path: `qa/controls-${route.split('/')[1] || 'home'}-${width}.png`, fullPage: true });
      }
      results.push({ width, route, ...layout, violations });
      console.log(JSON.stringify(results.at(-1)));
    }
  }
  await fs.writeFile('qa/controls-audit.json', JSON.stringify({ results, errors }, null, 2));
  if (errors.length || results.some(result => result.overflow || result.issues.length || result.violations.length)) process.exitCode = 1;
} finally {
  await browser.close();
}
