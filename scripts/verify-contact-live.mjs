// Explicitly opt in: node scripts/verify-contact-live.mjs --send-test
// Sends ONE real, clearly marked inquiry to the deployed script's configured inbox.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

assert.ok(process.argv.includes('--send-test'), 'Use --send-test to authorize one real test email.');
const config = await fs.readFile('.env.local', 'utf8');
const endpoint = config.match(/^VITE_GOOGLE_SCRIPT_URL=(.+)$/m)?.[1].trim();
assert.ok(endpoint, 'Configure VITE_GOOGLE_SCRIPT_URL first.');
const health = await fetch(endpoint, { signal: AbortSignal.timeout(30000) });
if (!health.ok) {
  console.log('Deployment response:', health.status, health.url);
  console.log((await health.text()).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').slice(0, 1200));
}
assert.equal(health.status, 200);
const healthData = await health.json();
assert.equal(healthData.service, 'Chadwick contact delivery');
console.log('PASS: public deployment health check.');
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '5182', '--strictPort'], {
  stdio: 'ignore', windowsHide: true,
});
let browser;
try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch('http://127.0.0.1:5182')).ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  assert.ok(ready, 'Preview server must start.');
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  const errors = [];
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('http://127.0.0.1:5182/contact/?service=niagara-falls-tour');
  assert.equal(await page.locator('.delivery-note').count(), 0, 'Built form must be configured.');
  await page.locator('#full-name').fill('TEST ONLY - Chadwick Website Connection');
  await page.locator('#email').fill('rozelramos17@gmail.com');
  await page.locator('#phone').fill('+1 647 555 0123');
  await page.locator('#message').fill('TEST INQUIRY ONLY — this is not a real booking.\n\nThis verifies the Contact page connection to the deployed Google Apps Script and its professional email layout. Sample service: Niagara Falls Tour for 8 guests with pickup from Toronto. No reservation or callback is requested.\n\nPlease review the service badge, contact details, message layout and Reply button.');
  await page.locator('#terms-accepted').check();
  await page.getByRole('button', { name: 'Send Message', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('.form-success')?.matches(':modal') || document.querySelector('.form-error'), { timeout: 45000 });
  const confirmed = await page.locator('.form-success').isVisible();
  if (!confirmed) {
    console.log('Browser errors:', errors);
    console.log('Form error:', await page.locator('.form-error').innerText());
  }
  assert.ok(confirmed, 'Browser must receive confirmed delivery from Google. Do not automatically retry: email may already have been accepted.');
  console.log('PASS: rebuilt Contact page submitted one live inquiry and received confirmed acceptance through cross-origin fetch. Check chadwicktours@gmail.com for owner notification and the entered guest address for client confirmation.');
} finally {
  await browser?.close();
  server.kill();
}
