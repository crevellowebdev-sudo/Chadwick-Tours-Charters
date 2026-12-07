import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const reducedMotion of ['no-preference', 'reduce']) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion });
    await page.goto('http://127.0.0.1:5173/');
    const gallery = page.locator('.journey-photo-sequence');
    await gallery.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1200);
    const box = await gallery.boundingBox();
    const y = box.y + box.height / 2;
    await page.mouse.move(box.x + box.width * 0.85, y);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.15, y, { steps: 15 });
    await page.mouse.up();
    await page.waitForTimeout(700);
    assert.ok(await gallery.evaluate(el => Math.abs(el.scrollLeft - el.clientWidth) < 2), 'Desktop drag reaches second photo');
    await gallery.press('ArrowRight');
    await page.waitForTimeout(700);
    assert.ok(await gallery.evaluate(el => Math.abs(el.scrollLeft - el.clientWidth * 2) < 2), 'Keyboard reaches third photo');
    await gallery.press('ArrowLeft');
    await page.waitForTimeout(700);
    assert.ok(await gallery.evaluate(el => Math.abs(el.scrollLeft - el.clientWidth) < 2), 'Keyboard returns to second photo');
    assert.equal(await page.locator('.journey-photo-track').evaluate(el => getComputedStyle(el).transform), 'none');
    await page.close();
    console.log(`Desktop drag and keyboard passed (${reducedMotion})`);
  }
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await page.goto('http://127.0.0.1:5173/');
  const gallery = page.locator('.journey-photo-sequence');
  assert.equal(await gallery.evaluate(el => getComputedStyle(el).overflowX), 'auto');
  await gallery.evaluate(el => { el.scrollLeft = el.clientWidth; });
  await page.waitForTimeout(500);
  assert.ok(await gallery.evaluate(el => Math.abs(el.scrollLeft - el.clientWidth) < 2), 'Mobile native scrolling remains enabled');
  console.log('Mobile scrolling passed');
} finally {
  await browser.close();
}
