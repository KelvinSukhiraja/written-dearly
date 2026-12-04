const { chromium } = require(process.argv[2]);
const assert = require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  for(const width of (process.argv[3] ? [Number(process.argv[3])] : [320,390,1280])) {
   const page=await browser.newPage({viewport:{width,height:844}});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://localhost:3000/dev/coastal?mode=content', {waitUntil:'networkidle'});
   await page.locator('.coastal-opening-content button').click();
   await page.waitForTimeout(1100);
   await page.screenshot({path:`design-review/coastal-motion/card-fill-${width}.png`});
   await page.locator('.coastal-opening').waitFor({state:'detached'});
   await page.waitForTimeout(1800);
   const date=page.locator('.coastal-date');
   assert.equal(await date.evaluate(el=>getComputedStyle(el).opacity),'1');
   await page.mouse.wheel(0,180);await page.waitForTimeout(1200);
   assert.equal(await date.evaluate(el=>getComputedStyle(el).opacity),'1');
   await page.evaluate(()=>window.scrollTo(0,0));await page.waitForTimeout(600);
   await page.screenshot({path:`design-review/coastal-motion/date-fixed-${width}.png`});
   await page.getByRole('button',{name:'Open invitation menu'}).click();
   await page.waitForTimeout(1200);await page.keyboard.press('Escape');
   await page.waitForTimeout(250);
   assert.notEqual(await page.locator('.coastal-menu').evaluate(el=>getComputedStyle(el).clipPath),'none');
   await page.locator('.coastal-menu').waitFor({state:'detached'});
   for (const selector of ['.coastal-gift-content h2','.coastal-wishes > h2','.coastal-wishes-scroll']) {
    const el=page.locator(selector);await el.scrollIntoViewIfNeeded();await page.waitForTimeout(1500);
    assert.equal(await el.evaluate(el=>getComputedStyle(el).opacity),'1');
   }
   await page.screenshot({path:`design-review/coastal-motion/wishes-fixed-${width}.png`});
   assert.deepEqual(errors,[]);console.log(`PASS revised opening, date, curtain close, gifts/wishes: ${width}`);await page.close();
  }
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

