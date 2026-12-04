const { chromium } = require(process.argv[2]);
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel: 'msedge', headless: true});
  const errors = [];
  try {
    for (const [width,height,motion] of [[390,844,'no-preference'],[320,568,'no-preference'],[1280,900,'no-preference'],[390,844,'reduce']]) {
      const page = await browser.newPage({viewport:{width,height},reducedMotion:motion});
      page.on('pageerror', e => errors.push(e.message));
      await page.goto('http://localhost:3000/dev/coastal', {waitUntil:'networkidle'});
      await page.locator('.coastal-opening-content button').click();
      if (motion !== 'reduce') {
        await page.waitForTimeout(700);
        await page.screenshot({path:`design-review/coastal-motion/opening-${width}.png`});
      }
      await page.locator('.coastal-opening').waitFor({state:'detached'});
      await page.waitForTimeout(1700);
      assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).scrollSnapType),motion === 'reduce' ? 'none' : 'y');
      await page.getByRole('button',{name:'Open invitation menu'}).click();
      await page.waitForTimeout(1000);
      await page.screenshot({path:`design-review/coastal-motion/menu-${width}-${motion}.png`});
      await page.keyboard.press('Escape');
      await page.locator('.coastal-menu').waitFor({state:'detached'});
      assert.equal(await page.getByRole('button',{name:'Open invitation menu'}).evaluate(el=>el===document.activeElement),true);
      await page.getByRole('button',{name:'Open invitation menu'}).click();
      await page.locator('.coastal-menu a').filter({hasText:'Gallery'}).click();
      await page.locator('.coastal-menu').waitFor({state:'detached'});
      await page.waitForTimeout(2200);
      assert.equal(await page.evaluate(()=>document.activeElement.id),'coastal-gallery');
      const photos = page.locator('.coastal-gallery-board button');
      for(let i=0;i<await photos.count();i++) {
        await photos.nth(i).scrollIntoViewIfNeeded();
        await page.waitForTimeout(1250);
        assert.equal(await photos.nth(i).evaluate(el=>getComputedStyle(el).opacity),'1');
      }
      await page.screenshot({path:`design-review/coastal-motion/gallery-${width}-${motion}.png`});
      // Tall sections must allow resting between section boundaries.
      await page.evaluate(()=>{const el=document.querySelector('.coastal-details');window.scrollTo(0,el.getBoundingClientRect().top+window.scrollY+200)});
      await page.waitForTimeout(1400);
      const inside = await page.locator('.coastal-details').evaluate(el=>el.getBoundingClientRect().top);
      assert(inside < -100, `Tall section snapped away: ${inside}`);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
      await page.screenshot({path:`design-review/coastal-motion/details-${width}-${motion}.png`});
      await page.close();
      console.log(JSON.stringify({width,height,motion,status:'passed'}));
    }
    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1)});


