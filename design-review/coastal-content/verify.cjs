const { chromium } = require(process.argv[2]);
const fs = require('node:fs');
(async () => {
  fs.mkdirSync('design-review/coastal-content', { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 }, reducedMotion: 'reduce' });
  const errors = [];
  async function openInvitation() {
    await page.frameLocator('iframe').getByRole('button', { name: 'open invitation', exact: true }).waitFor();
    const child = page.frames().find(f => f !== page.mainFrame() && f.url().includes('/dev/coastal'));
    await child.waitForFunction(() => {
      const button = document.querySelector('.coastal-opening-content button');
      return button && Object.keys(button).some(k => k.startsWith('__reactProps'));
    });
    await page.frameLocator('iframe').getByRole('button', { name: 'open invitation', exact: true }).click();
    await page.frameLocator('iframe').locator('.coastal-opening').waitFor({ state: 'detached' });
  }
  page.on('pageerror', e => errors.push(e.message));
  try {
    await page.goto('http://localhost:3000/dev/coastal/content');
    const frame = page.frameLocator('iframe');
    await page.getByRole('status').filter({ hasText: 'Ready to review' }).waitFor();
    await openInvitation();
    await frame.locator('.coastal-date').first().waitFor();
    if (await frame.locator('.coastal-date').innerText() !== '7 FEBRUARY 2027') throw Error('Unexpected date');
    if (await frame.locator('.coastal-gallery-board button').count() !== 10) throw Error('Missing photos');
    await page.screenshot({ path: 'design-review/coastal-content/review-desktop.png' });
    await frame.getByRole('button', { name: 'yes, I’ll be there' }).click();
    await frame.getByRole('button', { name: 'submit', exact: true }).click();
    await frame.getByText('Preview only — no response was sent.').waitFor();
    for (const width of ['390', '320', '402']) {
      await page.getByLabel('Screen size').selectOption(width);
      await page.waitForFunction(w => document.querySelector('iframe').width === w, width);
      await page.waitForLoadState('networkidle');
      await openInvitation();
      const child = page.frames().find(f => f.url().includes('/dev/coastal') && f !== page.mainFrame());
      const geometry = await child.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth, images: [...document.querySelectorAll('img')].filter(i => i.complete && !i.naturalWidth).map(i => i.src) }));
      if (geometry.width !== Number(width) || geometry.scroll > Number(width) || geometry.images.length) throw Error(JSON.stringify(geometry));
      await page.locator('iframe').screenshot({ path: `design-review/coastal-content/hero-${width}.png` });
    }
    await page.getByLabel('Preview version').selectOption('production');
    await page.waitForFunction(() => document.querySelector('iframe').src.endsWith('?mode=content'));
    await page.waitForLoadState('networkidle');
    await openInvitation();
    if (await frame.locator('.coastal-gallery-board button').count() !== 10) throw Error('Production gallery mismatch');
    if (await frame.locator('.coastal-gift, .coastal-wishes').count()) throw Error('Reference-only sections leaked');
    await page.setViewportSize({ width: 390, height: 844 });
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw Error('Review page overflows');
    await page.screenshot({ path: 'design-review/coastal-content/review-mobile.png' });
    if (errors.length) throw Error(errors.join('\n'));
    console.log('PASS: reference content, local RSVP, all ten photos, 402/390/320px hero, production comparison, responsive review, no page errors.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
