import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { createHash, randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { chromium } from '@playwright/test';

const emails = [];
const cache = new Map();
let quota = 100;
let failMail = false;
let failClient = false;
const context = vm.createContext({
  Utilities: {
    formatDate: () => 'Dec 6, 2026 at 10:30 AM EST',
    getUuid: randomUUID,
    DigestAlgorithm: { SHA_256: 'sha256' },
    computeDigest: (_, text) => createHash('sha256').update(text).digest(),
    base64EncodeWebSafe: data => Buffer.from(data).toString('base64url'),
  },
  ContentService: {
    MimeType: { JSON: 'application/json' },
    createTextOutput: text => ({ setMimeType: () => JSON.parse(text) }),
  },
  LockService: { getScriptLock: () => ({ tryLock: () => true, hasLock: () => true, releaseLock() {} }) },
  CacheService: { getScriptCache: () => ({ get: key => cache.get(key), put: (key, value) => cache.set(key, value) }) },
  MailApp: {
    getRemainingDailyQuota: () => quota,
    sendEmail: email => {
      if (failMail || (failClient && email.to === 'guest@example.com')) throw new Error('Simulated mail failure');
      emails.push(email);
    },
  },
});
vm.runInContext(await fs.readFile('google-apps-script/Code.gs', 'utf8'), context);
const sample = {
  name: 'Sample Guest', email: 'guest@example.com', phone: '+1 647 555 0123',
  service: 'niagara-falls-tour', message: 'We are planning a Niagara Falls day trip for 8 guests.\nCould you share Toronto pickup options and a quote?\n\nPreferred date: to be confirmed.',
  termsAccepted: 'yes', privacy_acknowledged: 'yes', terms_version: '2026-12-06',
  privacy_version: '2026-12-06', request_id: randomUUID(),
};
const post = p => context.doPost({ parameter: p, postData: { length: new URLSearchParams(p).toString().length } });
assert.equal(post(sample).ok, true);
assert.equal(emails.length, 2);
assert.equal(emails[0].to, 'chadwicktours@gmail.com');
assert.equal(emails[0].replyTo, sample.email);
assert.match(emails[0].subject, /Niagara Falls Tour/);
assert.match(emails[0].htmlBody, /Reply to Sample Guest/);
assert.equal(emails[1].to, sample.email);
assert.equal(emails[1].replyTo, 'chadwicktours@gmail.com');
assert.match(emails[1].subject, /We received your inquiry/);
assert.match(emails[1].htmlBody, /Niagara Falls Tour/);
assert.ok(!emails[1].htmlBody.includes(sample.message), 'Client receipt does not echo submitted message');
assert.equal(emails[1].bcc, undefined);
assert.equal(emails[1].cc, undefined);
assert.equal(post(sample).ok, true);
assert.equal(emails.length, 2, 'A retry must not resend either email');
assert.equal(post({ ...sample, message: 'Changed message' }).ok, false);
assert.equal(post({ ...sample, request_id: randomUUID() }).ok, false, 'Email limiter');
for (const bad of [
  { name: '' }, { email: 'bad\r\nBcc: x@example.com' }, { phone: 'bad' },
  { service: 'constructor' }, { termsAccepted: 'no' }, { privacy_acknowledged: 'no' },
  { message: 'a'.repeat(5001) }, { request_id: 'bad' }, { _gotcha: 'bot' },
  { name: 'Header\nInjection' }, { terms_version: '' },
]) {
  assert.equal(post({ ...sample, ...bad }).ok, false, JSON.stringify(bad).slice(0, 100));
}
assert.equal(emails.length, 2);
cache.clear();
quota = 0;
assert.equal(post(sample).ok, false);
quota = 1;
assert.equal(post(sample).ok, false, 'A new submission needs quota for both emails');
quota = 100;
failMail = true;
assert.equal(post(sample).ok, false);
failMail = false;
assert.equal(post(sample).ok, true, 'Failed sends must remain retryable');
cache.clear();
const beforePartial = emails.length;
failClient = true;
const partial = post(sample);
assert.equal(partial.ok, true, 'Client mail failure must not reject an accepted owner inquiry');
assert.equal(partial.confirmationSent, false);
assert.equal(emails.length, beforePartial + 1);
failClient = false;
assert.equal(post(sample).confirmationSent, true, 'Retry can finish the client confirmation');
assert.equal(emails.length, beforePartial + 2, 'Retry must not resend owner notification');
assert.equal(post(sample).confirmationSent, true);
assert.equal(emails.length, beforePartial + 2);
cache.clear();
assert.equal(post({ ...sample, name: 'Guest <b> & "Name"', message: '<img src=x onerror=alert(1)>\nHello', to: 'attacker@example.com' }).ok, true);
assert.equal(emails.at(-2).to, 'chadwicktours@gmail.com');
assert.equal(emails.at(-1).to, sample.email);
assert.ok(!emails.at(-1).htmlBody.includes('<img src=x'));
assert.match(emails.at(-2).htmlBody, /&lt;img/);
assert.match(emails.at(-1).htmlBody, /Guest &lt;b&gt; &amp; &quot;Name&quot;/);
await fs.writeFile('google-apps-script/email-preview.html', emails[0].htmlBody);
await fs.writeFile('google-apps-script/client-email-preview.html', emails[1].htmlBody);
console.log('PASS: owner and client emails, confirmation-only failure recovery, validation, consent, escaping, fixed recipient, Reply-To, rate limit, retry deduplication and mail failures.');

const endpoint = 'https://script.google.com/macros/s/testonly/exec';
const server = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--host', '127.0.0.1', '--port', '5181', '--strictPort'], {
  env: { ...process.env, VITE_GOOGLE_SCRIPT_URL: endpoint }, stdio: 'ignore', windowsHide: true,
});
let browser;
try {
  let ready = false;
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch('http://127.0.0.1:5181')).ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  assert.ok(ready, 'Test Vite server must start');
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  let mode = 'reject';
  const payloads = [];
  await page.route(endpoint, async route => {
    payloads.push(new URLSearchParams(route.request().postData()));
    if (mode === 'network') return route.abort('failed');
    await new Promise(resolve => setTimeout(resolve, 200));
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: mode === 'accept' }) });
  });
  await page.goto('http://127.0.0.1:5181/contact/?service=private-charter');
  await page.locator('#full-name').fill('Test Guest');
  await page.locator('#email').fill('guest@example.com');
  await page.locator('#phone').fill('647-555-0123');
  await page.locator('#message').fill('TEST ONLY: private group travel in Ontario.');
  await page.locator('#terms-accepted').check();
  const send = page.getByRole('button', { name: 'Send Message', exact: true });
  await send.click();
  await page.getByRole('button', { name: 'Sending Message' }).waitFor();
  await page.locator('.form-error').waitFor();
  assert.equal(await page.locator('.form-success').isVisible(), false);
  assert.equal(await page.locator('#full-name').inputValue(), 'Test Guest');
  mode = 'network';
  await send.click();
  await page.locator('.form-error').waitFor();
  assert.equal(await page.locator('.form-success').isVisible(), false);
  mode = 'accept';
  await send.click();
  await page.locator('.form-success').waitFor();
  assert.equal(await page.locator('#full-name').inputValue(), '');
  assert.equal(payloads.length, 3);
  assert.equal(new Set(payloads.map(p => p.get('request_id'))).size, 1, 'Retry uses the same ID');
  assert.equal(payloads[0].get('service'), 'private-charter');
  assert.equal(payloads[0].get('termsAccepted'), 'yes');
  assert.ok(payloads[0].get('terms_version'));
  assert.ok(payloads[0].get('privacy_version'));
  assert.equal(await page.evaluate(() => document.body.style.overflow), 'hidden', 'Success dialog locks page scrolling');
  await page.getByRole('button', { name: 'Done', exact: true }).click();
  await page.locator('.form-success').waitFor({ state: 'hidden' });
  await page.waitForFunction(() => document.body.style.overflow !== 'hidden');
  assert.notEqual(await page.evaluate(() => document.body.style.overflow), 'hidden', 'Done restores page scrolling');
  for (const closeAction of ['close-button', 'escape']) {
    await page.locator('#full-name').fill('Test Guest');
    await page.locator('#email').fill('guest@example.com');
    await page.locator('#phone').fill('647-555-0123');
    await page.locator('#service').selectOption('private-charter');
    await page.locator('#message').fill('TEST ONLY: simulated dialog close check.');
    await page.locator('#terms-accepted').check();
    await send.click();
    await page.locator('.form-success').waitFor();
    if (closeAction === 'escape') await page.keyboard.press('Escape');
    else await page.getByRole('button', { name: 'Close success message' }).click();
    await page.locator('.form-success').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.body.style.overflow !== 'hidden');
    assert.notEqual(await page.evaluate(() => document.body.style.overflow), 'hidden', `${closeAction} restores scrolling`);
    assert.equal(await send.isEnabled(), true, 'A new inquiry remains available');
  }
  // Review the actual email renderer at desktop and narrow widths.
  await fs.mkdir('qa', { recursive: true });
  await page.setContent(emails[0].htmlBody);
  for (const width of [680, 390]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: `qa/contact-email-${width}.png`, fullPage: true });
  }
  await page.setContent(emails[1].htmlBody);
  for (const width of [680, 390]) {
    await page.setViewportSize({ width, height: 900 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.screenshot({ path: `qa/client-email-${width}.png`, fullPage: true });
  }
  console.log('PASS: browser rejection, network failure, preserved content, confirmed success, retry ID, service/consent payload and both email layouts at 680/390px. No real email sent.');
} finally {
  await browser?.close();
  server.kill();
}
