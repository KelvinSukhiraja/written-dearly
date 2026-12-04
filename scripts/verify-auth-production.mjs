import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.argv[2]);
const origin = 'https://written-dearly.vercel.app';
const output = 'design-review/auth-2026-10-21';
await fs.mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage();
const errors = [];
page.on('pageerror', error => errors.push(error.message));
try {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const response = await page.goto(`${origin}/login`, { waitUntil: 'networkidle' });
    assert.equal(response.status(), 200);
    assert.equal(await page.locator('.wd-wedding-mark').count(), 2);
    assert.equal(await page.locator('.wd-grid').count(), 0);
    assert.ok(await page.getByRole('heading', { name: 'Welcome back' }).isVisible());
    assert.equal(await page.getByRole('button', { name: 'Sign in', exact: true }).evaluate(el => getComputedStyle(el).backgroundColor), 'rgb(231, 239, 247)');
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    for (const mark of await page.locator('.wd-wedding-mark').all()) {
      const mask = await mark.evaluate(el => getComputedStyle(el).maskImage);
      assert.match(mask, /cm-(crest|monogram)/);
    }
    await page.screenshot({ path: `${output}/production-login-${width}.png`, fullPage: true });
    await page.getByRole('link', { name: 'Create an account' }).click();
    assert.ok(await page.getByLabel('Your name').isVisible());
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    console.log(`PASS live login/signup ${width}px: supplied logos, dashboard styling, no overflow`);
  }
  for (const path of ['/favicon.ico', '/icon.png', '/apple-icon.png']) {
    const response = await page.request.get(`${origin}${path}`);
    assert.equal(response.status(), 200);
    const digest = buffer => createHash('sha256').update(buffer).digest('hex');
    assert.equal(digest(await response.body()), digest(await fs.readFile(`src/app${path}`)));
  }
  const dashboard = await page.request.get(`${origin}/dashboard`, { maxRedirects: 0 });
  assert.equal(dashboard.status(), 307);
  assert.ok(new URL(dashboard.headers().location, origin).pathname === '/login');
  const dev = await page.request.get(`${origin}/dev/review`);
  assert.equal(dev.status(), 404);
  assert.deepEqual(errors, []);
  console.log('PASS live icon hashes, anonymous dashboard redirect, hidden dev page, no browser errors');
} finally { await browser.close(); }
