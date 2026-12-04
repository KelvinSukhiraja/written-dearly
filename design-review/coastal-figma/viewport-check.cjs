const { chromium } = require(process.argv[2]);
(async () => {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    for (const [width, height] of [[320,568], [390,844], [402,874], [1280,900]]) {
      await page.setViewportSize({ width, height });
      await page.goto('http://localhost:3000/dev/coastal?mode=preview');
      const button = page.locator('.coastal-opening-content button');
      await button.waitFor();
      await page.evaluate(() => document.fonts.ready);
      const opening = await page.locator('.coastal-opening').boundingBox();
      const box = await button.boundingBox();
      if (Math.abs(opening.height - height) > 1 || box.y + box.height > height || box.height < 44) throw Error(JSON.stringify({ opening, box, width, height }));
      await page.screenshot({ path: `design-review/coastal-figma/viewport-opening-${width}.png` });
      await button.click();
      await page.locator('.coastal-opening').waitFor({ state: 'detached' });
      const hero = await page.locator('.coastal-home').boundingBox();
      if (Math.abs(hero.height - height) > 1) throw Error('Hero height');
      await page.screenshot({ path: `design-review/coastal-figma/viewport-hero-${width}.png` });
      console.log(JSON.stringify({ width, height, opening: opening.height, button: box.height, hero: hero.height }));
    }
    if (errors.length) throw Error(errors.join('\n'));
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exit(1); });
