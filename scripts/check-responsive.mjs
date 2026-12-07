import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs/promises';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
const browserErrors = [];
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  page.on('pageerror', error => browserErrors.push(error.message));
  for (const [width, height] of [...[320, 360, 375, 390, 430, 640, 641, 768, 1024, 1440].map(width => [width, 844]), [320, 568], [390, 664], [844, 390]]) {
    await page.setViewportSize({ width, height });
    for (const route of ['/', '/services/', '/about/', '/faq/', '/contact/']) {
      await page.goto('http://127.0.0.1:5173' + route, { waitUntil: 'domcontentloaded' });
      await page.locator('main .page').waitFor();
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.page')).opacity === '1');
      await page.evaluate(() => document.fonts.ready);
      const layout = await page.evaluate(() => {
        const issues = [];
        for (const el of document.querySelectorAll('h1,h2,h3,a,button,input,select,textarea')) {
          if (!el.checkVisibility() || el.closest('[inert]') || el.matches('.skip-link')) continue;
          const r = el.getBoundingClientRect();
          const label = el.textContent.trim() || el.getAttribute('aria-label') || el.id;
          if (r.left < -1 || r.right > innerWidth + 1) issues.push({ label, reason: 'outside viewport' });
          if (el.clientWidth && el.scrollWidth > el.clientWidth + 2 && !el.matches('input,select,textarea')) issues.push({ label, reason: 'content overflow' });
          if (innerWidth <= 640 && el.matches('main .button') && !el.closest('dialog')) {
            const parent = el.parentElement.getBoundingClientRect();
            if (Math.abs((r.left + r.right) / 2 - (parent.left + parent.right) / 2) > 2) issues.push({ label, reason: 'CTA not centered' });
            if (r.height < 44) issues.push({ label, reason: 'small tap target' });
          }
        }
        return { overflow: document.documentElement.scrollWidth > innerWidth + 1, issues };
      });
      let violations = [];
      if (width === 390 && height === 844) {
        const total = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < total; y += 700) {
          await page.evaluate(y => scrollTo(0, y), y);
          await page.waitForTimeout(20);
        }
        const scan = await new AxeBuilder({ page }).withRules(['color-contrast', 'link-name', 'button-name']).analyze();
        violations = scan.violations.map(v => ({ id: v.id, nodes: v.nodes.map(n => n.target) }));
        await page.evaluate(() => scrollTo(0, 0));
        await page.screenshot({ path: `qa/responsive-${route.split('/')[1] || 'home'}-390.png`, fullPage: true });
        await page.screenshot({ path: `qa/responsive-${route.split('/')[1] || 'home'}-390-viewport.png` });
        const sections = {
          '/': ['.fleet-specification', '.footer-details'],
          '/services/': ['.service-event > div:not(.photo)'],
          '/about/': ['.about-coverage-content'],
          '/faq/': ['.faq-intro'],
          '/contact/': ['.form-heading'],
        };
        for (const [index, selector] of sections[route].entries()) {
          await page.locator(selector).screenshot({ path: `qa/responsive-${route.split('/')[1] || 'home'}-detail-${index}.png` });
        }
      }
      results.push({ width, height, route, ...layout, violations });
      if (layout.overflow || layout.issues.length || violations.length) console.log(JSON.stringify(results.at(-1)));
    }
    console.log(`Checked ${width} x ${height}`);
  }
  await fs.writeFile('qa/responsive-audit.json', JSON.stringify({ results, browserErrors }, null, 2));
  const failures = results.filter(r => r.overflow || r.issues.length || r.violations.length);
  console.log(JSON.stringify({ layouts: results.length, failures: failures.length, browserErrors }));
  if (failures.length || browserErrors.length) process.exitCode = 1;
} finally { await browser.close(); }
