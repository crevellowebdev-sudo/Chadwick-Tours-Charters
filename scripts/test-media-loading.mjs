import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';

const base = process.env.QA_BASE_URL || 'http://127.0.0.1:4173';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const checked = new Set();
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  // Exercise loading/failure presentation without waiting for large video transfers.
  await page.route(/\/(?:images|videos|\w+-360)\//, route => route.abort());
  for (const path of ['/', '/services/', '/about/', '/faq/', '/contact/']) {
    await page.goto(`${base}${path}`);
    await page.locator('main').waitFor();
    const media = await page.evaluate(() => ({
      urls: [...document.querySelectorAll('img, video, source')].flatMap(el => [
        el.getAttribute('src'),
        ...(el.getAttribute('srcset') || '').split(',').map(item => item.trim().split(' ')[0]),
      ]).filter(Boolean),
      images: [...document.images].map(el => ({
        alt: el.alt,
        fontSize: getComputedStyle(el).fontSize,
        color: getComputedStyle(el).color,
      })),
      posters: document.querySelectorAll('video[poster]').length,
      destinationPhotos: document.querySelectorAll('.destination-visual img').length,
    }));
    assert.equal(media.posters, 0, `${path}: no stale video posters`);
    assert.equal(media.destinationPhotos, 0, `${path}: no destination photo flash`);
    for (const image of media.images) {
      assert.ok(image.alt, `${path}: retain accessible image descriptions`);
      assert.equal(image.fontSize, '0px', `${path}: no visible fallback text`);
      assert.equal(image.color, 'rgba(0, 0, 0, 0)', `${path}: transparent fallback text`);
    }
    for (const src of media.urls) {
      if (checked.has(src)) continue;
      const url = new URL(src, base);
      const bytes = await readFile(`public${url.pathname}`);
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
      assert.equal(url.searchParams.get('v'), hash, `URL matches current file: ${url.pathname}`);
      checked.add(src);
    }
    console.log(`${path}: current media URLs and loading presentation passed`);
  }
  await page.unrouteAll();
  await page.goto(base);
  const hero = page.locator('.home-hero video');
  await page.waitForFunction(() => document.querySelector('.home-hero video')?.readyState >= 2);
  assert.equal(new URL(await hero.evaluate(el => el.currentSrc)).pathname, '/videos/hero.mp4');
  assert.ok(await hero.evaluate(el => el.videoWidth > 0 && !el.error));
  for (const tab of await page.locator('.destination-index [role="tab"]').all()) {
    await tab.click();
    const video = page.locator('.destination-video.is-active');
    await video.evaluate(el => new Promise((resolve, reject) => {
      if (el.readyState >= 2) return resolve();
      el.addEventListener('loadeddata', resolve, { once: true });
      el.addEventListener('error', reject, { once: true });
    }));
    assert.ok(await video.evaluate(el => el.videoWidth > 0 && !el.error));
  }
  console.log(`Verified ${checked.size} content hashes, hero playback and all eight destination videos.`);
} finally {
  await browser.close();
}
