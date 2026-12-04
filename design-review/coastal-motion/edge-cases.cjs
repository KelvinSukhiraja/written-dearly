const { chromium } = require(process.argv[2]);
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'msedge',headless:true});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto('http://localhost:3000/dev/coastal?mode=empty');
    await page.getByRole('button',{name:'Open invitation menu'}).click();
    await page.keyboard.press('Escape');
    await page.locator('.coastal-menu').waitFor({state:'detached'});
    await page.getByRole('button',{name:'Open invitation menu'}).click();
    await page.getByRole('link',{name:'RSVP',exact:true}).click();
    await page.locator('.coastal-menu').waitFor({state:'detached'});
    await page.waitForTimeout(2200);
    assert.equal(await page.locator('.coastal-opening').count(),0);
    assert.equal(await page.evaluate(()=>document.activeElement.id),'coastal-rsvp');
    assert.equal(await page.locator('.coastal-rsvp > h2').evaluate(el=>getComputedStyle(el).opacity),'1');
    await page.goto('http://localhost:3000/dev/coastal');
    await page.locator('.coastal-opening-content button').click();
    await page.locator('.coastal-opening').waitFor({state:'detached'});
    const firstPhoto = page.locator('.coastal-gallery-board button').first();
    assert.equal(await firstPhoto.evaluate(el=>getComputedStyle(el).opacity),'0');
    await firstPhoto.scrollIntoViewIfNeeded();
    await page.waitForTimeout(1400);
    assert.equal(await firstPhoto.evaluate(el=>getComputedStyle(el).opacity),'1');
    await page.locator('.coastal-reference-form input').first().focus();
    assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).scrollSnapType),'none');
    assert.equal(await page.locator('.coastal-reference-form').evaluate(el=>getComputedStyle(el).opacity),'1');
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await page.locator('html').evaluate(el=>getComputedStyle(el).scrollSnapType),'none');
    await page.getByRole('button',{name:'Open invitation menu'}).click();
    await page.keyboard.press('Escape');
    await page.locator('.coastal-menu').waitFor({state:'detached'});
    assert.deepEqual(errors,[]);
    console.log('PASS: empty invitation, rapid menu close/reopen, navigation before opening, focused form reveal and snap suspension, live reduced-motion change');
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exit(1)});
