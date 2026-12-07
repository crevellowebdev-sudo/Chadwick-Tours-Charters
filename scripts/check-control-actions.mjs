import { chromium, expect } from '@playwright/test';
import fs from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const checks = [];
const base = 'http://127.0.0.1:5173';
const check = (condition, name) => { if (!condition) throw new Error(name); checks.push(name); };
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  const page = await context.newPage();
  const widths = process.env.QA_WIDTHS ? process.env.QA_WIDTHS.split(',').map(Number) : [320, 390, 768, 1024, 1440];
  for (const width of widths) {
    await page.setViewportSize({ width, height: 844 });
    for (const route of ['/', '/services/', '/about/', '/faq/', '/contact/']) {
      await page.goto(base + route, { waitUntil: 'networkidle' });
      const links = await page.locator('a[href]').evaluateAll(els => els.map(el => el.getAttribute('href')));
      for (const href of new Set(links)) {
        const url = new URL(href, page.url());
        if (url.origin !== base || !url.hash) continue;
        if (url.pathname !== route) continue;
        check(await page.locator(`[id="${decodeURIComponent(url.hash.slice(1))}"]`).count() > 0, `${width} ${route}: anchor ${url.hash} exists`);
      }
      const quote = page.locator('main a.button[href*="contact"]').first();
      if (await quote.count()) {
        await quote.click();
        await page.waitForURL(/contact/);
        await page.locator('#general-inquiries').waitFor({ state: 'visible' });
        check(await page.locator('#general-inquiries').isVisible(), `${width} ${route}: quote opens inquiry`);
      }
    }
    await page.goto(base);
    if (width <= 960) {
      await page.getByRole('button', { name: 'Open navigation' }).click();
      const menu = page.getByRole('dialog', { name: 'Navigation' });
      await menu.waitFor({ state: 'visible' });
      check(await menu.isVisible(), `${width}: mobile menu opens`);
      for (const link of await menu.locator('a').all()) {
        await link.scrollIntoViewIfNeeded();
        await link.click({ trial: true });
      }
      await page.keyboard.press('Escape');
      await menu.waitFor({ state: 'hidden' });
      check(!(await menu.isVisible()), `${width}: menu closes with Escape`);
    }
    for (let i = 0; i < 3; i++) {
      await page.locator('.fleet-tabs button').nth(i).click();
      await expect(page.locator('.fleet-tabs button').nth(i)).toHaveAttribute('aria-selected', 'true');
      check(await page.locator('.fleet-tabs button').nth(i).getAttribute('aria-selected') === 'true', `${width}: vehicle ${i + 1} selectable`);
    }
    for (let i = 0; i < 8; i++) {
      await page.locator('.destination-index button').nth(i).click();
      await expect(page.locator('.destination-index button').nth(i)).toHaveAttribute('aria-selected', 'true');
      check(await page.locator('.destination-index button').nth(i).getAttribute('aria-selected') === 'true', `${width}: destination ${i + 1} selectable`);
    }
    await page.goto(base + '/faq/');
    for (let i = 0; i < 10; i++) {
      const question = page.locator(`#question-${i}`);
      if (await question.getAttribute('aria-expanded') === 'true') await question.click();
      await question.click();
      await expect(question).toHaveAttribute('aria-expanded', 'true');
      check(await question.getAttribute('aria-expanded') === 'true', `${width}: FAQ ${i + 1} opens`);
    }
    await page.goto(base + '/contact/');
    for (const policy of ['Terms & Conditions', 'Privacy Policy']) {
      await page.locator('.footer-policies').getByRole('button', { name: policy, exact: true }).click();
      const dialog = page.getByRole('dialog', { name: policy, exact: true });
      await dialog.waitFor({ state: 'visible' });
      check(await dialog.isVisible(), `${width}: ${policy} dialog opens`);
      const download = dialog.locator('a[download]');
      await download.scrollIntoViewIfNeeded();
      await download.click({ trial: true });
      const rect = await download.boundingBox();
      check(rect.x >= 0 && rect.x + rect.width <= width + 1, `${width}: ${policy} download fits`);
      await dialog.getByRole('button', { name: 'Close', exact: true }).click();
      await dialog.waitFor({ state: 'hidden' });
      check(!(await dialog.isVisible()), `${width}: ${policy} closes`);
    }
    await page.getByRole('button', { name: 'Send Message', exact: true }).click();
    await page.locator('.field-error').first().waitFor();
    check(await page.locator('.field-error').count() > 0, `${width}: submit shows validation without sending`);
    console.log(`PASS ${width}px interaction checks`);
  }
  await fs.writeFile('qa/control-actions.json', JSON.stringify({ checks: checks.length, passed: checks }, null, 2));
  console.log(`PASS ${checks.length} checks`);
} finally { await browser.close(); }
