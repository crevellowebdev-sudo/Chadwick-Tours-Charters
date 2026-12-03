import { chromium } from '@playwright/test';
const browser = await chromium.launch({ channel: 'msedge' });
const page = await browser.newPage({ reducedMotion: 'reduce' });
const failures = [];
for (const width of [320, 390, 768, 1024, 1440, 1920]) {
  await page.setViewportSize({ width, height: 900 });
  for (const route of ['/', '/services/', '/about/', '/faq/', '/contact/']) {
    await page.goto(`http://127.0.0.1:5173${route}`);
    await page.waitForTimeout(300);
    const layout = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth + 1,
      clipped: [...document.querySelectorAll('p,button,a,input,select,textarea')].filter(e => {
        if (e.closest('[inert], .service-jump-nav')) return false;
        const r = e.getBoundingClientRect();
        return r.width > 0 && r.height > 0 && (r.right > innerWidth + 1 || r.left < -1);
      }).map(e => e.className || e.tagName).slice(0, 8),
      paragraph: getComputedStyle(document.querySelector('main p') || document.querySelector('p')).fontSize
    }));
    console.log(width, route, JSON.stringify(layout));
    if (layout.overflow || layout.clipped.length) failures.push({ width, route, ...layout });
    if ([390, 1440].includes(width)) await page.screenshot({ path: `qa/typography-${width}-${route === '/' ? 'home' : route.split('/')[1]}.png`, fullPage: true });
  }
}
await browser.close();
if (failures.length) console.log('REVIEW', JSON.stringify(failures));
