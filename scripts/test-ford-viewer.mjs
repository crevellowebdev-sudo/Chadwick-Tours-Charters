import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';
import sharp from 'sharp';

const files = await fs.readdir('public/ford-360/frames');
assert.equal(files.filter(file => file.endsWith('.webp')).length, 36);
// The published enhanced sequence is opaque until the cutout exporter publishes
// transparency-info.json. Enforce cutout assertions only for that asset variant.
const fordCutouts = await fs.readFile('public/ford-360/transparency-info.json', 'utf8')
  .then(JSON.parse).catch(error => { if (error.code === 'ENOENT') return null; throw error; });
const prevostFiles = await fs.readdir('public/prevost-360/frames');
assert.equal(prevostFiles.filter(file => file.endsWith('.webp')).length, 36);
for (const file of prevostFiles.filter(file => file.endsWith('.webp'))) {
  const metadata = await sharp(`public/prevost-360/frames/${file}`).metadata();
  assert.equal(metadata.width, 1280, `${file}: enhanced Prevost width`);
  assert.equal(metadata.height, 720, `${file}: enhanced Prevost height`);
}
const sprinterFiles = await fs.readdir('public/sprinter-360/frames');
assert.equal(sprinterFiles.filter(file => file.endsWith('.webp')).length, 36);
for (const file of sprinterFiles.filter(file => file.endsWith('.webp'))) {
  const metadata = await sharp(`public/sprinter-360/frames/${file}`).metadata();
  assert.equal(metadata.width, 1472, `${file}: enhanced Sprinter width`);
  assert.equal(metadata.height, 828, `${file}: enhanced Sprinter height`);
}
for (const file of files.filter(file => file.endsWith('.webp'))) {
  const metadata = await sharp(`public/ford-360/frames/${file}`).metadata();
  assert.equal(metadata.width, 1092, `${file}: enhanced width`);
  assert.equal(metadata.height, 604, `${file}: enhanced height`);
  if (fordCutouts) {
    assert.ok(metadata.hasAlpha, `${file}: Ford background must be transparent`);
    const { data, info } = await sharp(`public/ford-360/frames/${file}`).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    for (const [x, y] of [[0, 0], [info.width - 1, 0], [0, info.height - 1], [info.width - 1, info.height - 1]]) {
      assert.equal(data[(y * info.width + x) * 4 + 3], 0, `${file}: background corners must have zero alpha`);
    }
  }
}
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5183', '--strictPort'], {
  stdio: 'ignore', windowsHide: true,
});
let browser;
try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch('http://127.0.0.1:5183')).ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  assert.ok(ready, 'Local server must start');
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  const errors = [];
  const requested = new Set();
  const sprinterRequested = new Set();
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => {
    if (request.url().includes('/ford-360/')) requested.add(request.url());
    if (request.url().includes('/sprinter-360/')) sprinterRequested.add(request.url());
  });
  await page.goto('http://127.0.0.1:5183/#fleet');
  await page.locator('#fleet').scrollIntoViewIfNeeded();
  assert.equal(await page.locator('.vehicle360-viewer').getAttribute('data-vehicle'), 'prevost');
  assert.equal(requested.size, 0, 'Do not load rotation frames before the Ford tab opens');
  assert.equal(sprinterRequested.size, 0, 'Do not load Sprinter frames before its tab opens');
  assert.ok(await page.getByRole('button', { name: 'Start automatic rotation' }).isVisible());
  await page.waitForTimeout(500);
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /00.webp$/, 'Reduced motion disables autoplay');
  await page.getByRole('tab', { name: /Ford 350/ }).click();
  const stage = page.getByRole('group', { name: 'Ford 350 360-degree viewer' });
  await stage.waitFor();
  await page.waitForFunction(() => document.querySelector('.vehicle360-image')?.complete);
  await page.getByRole('button', { name: 'Rotate Ford 350 right' }).click();
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /01.webp$/);
  await page.getByRole('button', { name: 'Rotate Ford 350 left' }).click();
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /00.webp$/);
  await page.getByRole('button', { name: 'Rotate Ford 350 left' }).click();
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /35.webp$/);
  await stage.focus();
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /00.webp$/);
  await page.keyboard.press('End');
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /35.webp$/);
  const bounds = await stage.boundingBox();
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /18.webp$/);
  await page.locator('#fleet').screenshot({ path: 'qa/ford-360-desktop.png' });
  await page.waitForFunction(() => performance.getEntriesByType('resource').filter(r => r.name.includes('/ford-360/frames/')).length >= 36);
  assert.equal(requested.size, 36, 'All supplied frames are preloaded');
  assert.equal(sprinterRequested.size, 0, 'Ford must not preload the Sprinter sequence');
  await page.getByRole('tab', { name: /Mercedes Benz/ }).click();
  assert.equal(await page.locator('.vehicle360-viewer').getAttribute('data-vehicle'), 'sprinter');
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /sprinter-360\/frames\/00.webp$/);
  const sprinterStage = page.getByRole('group', { name: 'Mercedes-Benz Sprinter 2500 360-degree viewer' });
  await page.getByRole('button', { name: 'Rotate Mercedes-Benz Sprinter 2500 right' }).click();
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /01.webp$/);
  await sprinterStage.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowLeft');
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /35.webp$/);
  const sprinterBounds = await sprinterStage.boundingBox();
  await page.mouse.move(sprinterBounds.x + sprinterBounds.width / 2, sprinterBounds.y + sprinterBounds.height / 2);
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /18.webp$/);
  await page.waitForFunction(() => performance.getEntriesByType('resource').filter(r => r.name.includes('/sprinter-360/frames/')).length >= 36);
  assert.equal(sprinterRequested.size, 36);
  await page.locator('#fleet').screenshot({ path: 'qa/sprinter-360-desktop.png' });
  await page.getByRole('tab', { name: /Ford 350/ }).click();
  assert.equal(await page.locator('.vehicle360-viewer').getAttribute('data-vehicle'), 'ford');
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /ford-360\/frames\/00.webp$/);
  await page.getByRole('tab', { name: /Prevost/ }).click();
  assert.equal(await page.locator('.vehicle360-viewer').getAttribute('data-vehicle'), 'prevost');
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /prevost-360\/frames\/00.webp$/);
  assert.ok(await page.getByText('Supplied vehicle reference view.', { exact: true }).isVisible());
  await page.getByRole('button', { name: 'Rotate Prevost H3-45 Motorcoach right' }).click();
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /01.webp$/);
  const prevostStage = page.getByRole('group', { name: 'Prevost H3-45 Motorcoach 360-degree viewer' });
  await prevostStage.focus();
  await page.keyboard.press('Home');
  await page.keyboard.press('ArrowLeft');
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /35.webp$/);
  await page.keyboard.press('ArrowRight');
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /00.webp$/);
  const prevostBounds = await prevostStage.boundingBox();
  await page.mouse.move(prevostBounds.x + prevostBounds.width / 2, prevostBounds.y + prevostBounds.height / 2);
  assert.match(await page.locator('.vehicle360-image').getAttribute('src'), /18.webp$/);
  await page.waitForFunction(() => performance.getEntriesByType('resource').filter(r => r.name.includes('/prevost-360/frames/')).length >= 36);
  await page.locator('#fleet').screenshot({ path: 'qa/prevost-360-desktop.png' });

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: 'reduce' });
  mobile.on('pageerror', error => errors.push(error.message));
  await mobile.goto('http://127.0.0.1:5183/#fleet');
  await mobile.waitForLoadState('networkidle');
  await mobile.getByRole('tab', { name: /Ford 350/ }).click();
  await mobile.waitForFunction(() => document.querySelector('.vehicle360-viewer')?.getAttribute('data-vehicle') === 'ford');
  const mobileStage = mobile.locator('.vehicle360-stage');
  await mobileStage.scrollIntoViewIfNeeded();
  await mobile.waitForTimeout(300);
  const box = await mobileStage.boundingBox();
  const client = await mobile.context().newCDPSession(mobile);
  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x - 48, y }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.match(await mobile.locator('.vehicle360-image').getAttribute('src'), /04.webp$/);
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.locator('#fleet').screenshot({ path: 'qa/ford-360-mobile.png' });
  await mobile.getByRole('tab', { name: /Mercedes Benz/ }).click();
  await mobile.waitForFunction(() => document.querySelector('.vehicle360-viewer')?.getAttribute('data-vehicle') === 'sprinter');
  await mobileStage.scrollIntoViewIfNeeded();
  await mobile.waitForTimeout(300);
  const sprinterBox = await mobileStage.boundingBox();
  const sx = sprinterBox.x + sprinterBox.width / 2;
  const sy = sprinterBox.y + sprinterBox.height / 2;
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx - 48, y: sy }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.match(await mobile.locator('.vehicle360-image').getAttribute('src'), /sprinter-360\/frames\/04.webp$/);
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.locator('#fleet').screenshot({ path: 'qa/sprinter-360-mobile.png' });
  await mobile.getByRole('tab', { name: /Prevost/ }).click();
  await mobile.waitForFunction(() => document.querySelector('.vehicle360-viewer')?.getAttribute('data-vehicle') === 'prevost');
  await mobileStage.scrollIntoViewIfNeeded();
  await mobile.waitForTimeout(300);
  const prevostBox = await mobileStage.boundingBox();
  const px = prevostBox.x + prevostBox.width / 2;
  const py = prevostBox.y + prevostBox.height / 2;
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: px, y: py }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: px - 48, y: py }] });
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.match(await mobile.locator('.vehicle360-image').getAttribute('src'), /prevost-360\/frames\/04.webp$/);
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.locator('#fleet').screenshot({ path: 'qa/prevost-360-mobile.png' });

  const auto = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, reducedMotion: 'no-preference' });
  auto.on('pageerror', error => errors.push(error.message));
  await auto.goto('http://127.0.0.1:5183/#fleet');
  await auto.waitForLoadState('networkidle');
  await auto.locator('.vehicle360-stage').scrollIntoViewIfNeeded();
  await auto.mouse.move(0, 0);
  const source = () => auto.locator('.vehicle360-image').getAttribute('src');
  const advances = async () => {
    const previous = await source();
    try {
      await auto.waitForFunction(previous => document.querySelector('.vehicle360-image')?.getAttribute('src') !== previous, previous, { timeout: 6000 });
    } catch (error) {
      console.log(await auto.evaluate(() => ({
        vehicle: document.querySelector('.vehicle360-viewer')?.dataset.vehicle,
        hidden: document.hidden,
        playing: document.querySelector('.vehicle360-play')?.dataset.playing,
        frame: document.querySelector('.vehicle360-canvas')?.dataset.frame,
        bounds: document.querySelector('.vehicle360-stage')?.getBoundingClientRect().toJSON(),
        focus: document.activeElement?.className,
      })));
      throw error;
    }
  };
  await advances();
  assert.ok(await auto.locator('.vehicle360-canvas').isVisible(), 'Automatic frames render on a persistent canvas');
  const assertSharpFrame = async () => {
    const result = await auto.evaluate(async () => {
      const canvas = document.querySelector('.vehicle360-canvas');
      const vehicle = document.querySelector('.vehicle360-viewer').dataset.vehicle;
      const images = await Promise.all(Array.from({ length: 36 }, async (_, index) => {
        const image = new Image();
        image.src = `/${vehicle}-360/frames/${String(index).padStart(2, '0')}.webp`;
        await image.decode();
        return image;
      }));
      const reference = document.createElement('canvas');
      reference.width = canvas.width;
      reference.height = canvas.height;
      const context = reference.getContext('2d');
      const actualContext = canvas.getContext('2d');
      const originalDrawImage = actualContext.drawImage;
      let blended = false;
      actualContext.drawImage = function (...args) {
        if (this.globalAlpha !== 1) blended = true;
        return originalDrawImage.apply(this, args);
      };
      let checked = 0;
      let matches = true;
      let maxDifference = 0;
      let worstMeanDifference = 0;
      const start = performance.now();
      await new Promise(resolve => {
        function sample() {
          const image = images[Number(canvas.dataset.frame)];
          const scale = Math.min(canvas.width / image.width, canvas.height / image.height);
          const width = image.width * scale;
          const height = image.height * scale;
          context.clearRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
          const actual = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
          const expected = context.getImageData(0, 0, canvas.width, canvas.height).data;
          let differenceTotal = 0;
          for (let index = 0; index < actual.length; index += 17) {
            const difference = Math.abs(actual[index] - expected[index]);
            maxDifference = Math.max(maxDifference, difference);
            differenceTotal += difference;
          }
          // GPU and CPU canvas scaling can round edge pixels differently.
          const meanDifference = differenceTotal / Math.ceil(actual.length / 17);
          worstMeanDifference = Math.max(worstMeanDifference, meanDifference);
          if (meanDifference > 0.3) matches = false;
          checked++;
          if (performance.now() - start < 350) requestAnimationFrame(sample);
          else resolve();
        }
        requestAnimationFrame(sample);
      });
      actualContext.drawImage = originalDrawImage;
      return { vehicle, matches, blended, checked, maxDifference, worstMeanDifference, resolution: canvas.width === Math.round(canvas.getBoundingClientRect().width * devicePixelRatio) };
    });
    assert.ok(result.matches && result.checked >= 2, `Each rendered angle must match one source image, without blended edges: ${JSON.stringify(result)}`);
    assert.equal(result.blended, false, 'Rotation must never draw a semi-transparent vehicle angle');
    assert.ok(result.resolution, 'Canvas must render at the full display pixel density');
  };
  await assertSharpFrame();
  await auto.locator('.vehicle360-stage').screenshot({ path: 'qa/prevost-360-auto-sharp.png' });
  const renderSample = await auto.evaluate(async () => {
    const canvas = document.querySelector('.vehicle360-canvas');
    const image = document.querySelector('.vehicle360-image');
    const context = canvas.getContext('2d');
    const samples = new Set();
    const mutations = [];
    const observer = new MutationObserver(records => mutations.push(...records));
    observer.observe(image.parentElement, { childList: true });
    const start = performance.now();
    await new Promise(resolve => {
      function sample() {
        const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
        let hash = 0;
        for (let index = 0; index < pixels.length; index += 128) hash = (Math.imul(hash, 31) + pixels[index]) | 0;
        samples.add(hash);
        if (performance.now() - start < 600) requestAnimationFrame(sample);
        else resolve();
      }
      requestAnimationFrame(sample);
    });
    observer.disconnect();
    return { distinctPaints: samples.size, replacements: mutations.length };
  });
  assert.ok(renderSample.distinctPaints >= 4, `Expected regular source-frame advances, got ${renderSample.distinctPaints} in 600ms`);
  assert.equal(renderSample.replacements, 0, 'Animation must retain the image and canvas elements');
  await auto.getByRole('button', { name: 'Pause automatic rotation' }).click();
  const paused = await source();
  await auto.waitForTimeout(600);
  assert.equal(await source(), paused, 'Pause stops rotation');
  await auto.getByRole('button', { name: 'Start automatic rotation' }).click();
  await advances();
  const autoBounds = await auto.locator('.vehicle360-stage').boundingBox();
  await auto.mouse.move(autoBounds.x + autoBounds.width / 2, autoBounds.y + autoBounds.height / 2);
  const hovered = await source();
  await auto.waitForTimeout(600);
  assert.equal(await source(), hovered, 'Cursor exploration pauses rotation');
  await auto.mouse.move(0, 0);
  await advances();
  await auto.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  await auto.waitForTimeout(300);
  const offscreen = await source();
  await auto.waitForTimeout(600);
  assert.equal(await source(), offscreen, 'Offscreen viewer stops rotating');
  await auto.locator('.vehicle360-stage').scrollIntoViewIfNeeded();
  await advances();
  for (const tab of [/Ford 350/, /Mercedes Benz/]) {
    await auto.getByRole('tab', { name: tab }).click();
    await auto.locator('.vehicle360-stage').scrollIntoViewIfNeeded();
    await auto.waitForTimeout(300);
    await auto.mouse.move(0, 0);
    await advances();
    await assertSharpFrame();
    const vehicle = await auto.locator('.vehicle360-viewer').getAttribute('data-vehicle');
    await auto.locator('.vehicle360-stage').screenshot({ path: `qa/${vehicle}-360-auto-sharp.png` });
  }
  assert.deepEqual(errors, []);
  console.log('PASS: all three fleet viewers, 108 assets, manual controls, mobile swipe, sharp single-frame autoplay at full display resolution, play/pause, interaction pause/resume, offscreen pause, reduced motion, tab reset, responsive layout and no JavaScript errors.');
} finally {
  await browser?.close();
  server.kill();
}
