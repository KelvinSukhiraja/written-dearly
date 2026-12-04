const {chromium}=require(process.argv[2]);
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'msedge',headless:true});
 try {
  for(const [width,motion] of [[390,'no-preference'],[320,'no-preference'],[1280,'no-preference'],[390,'reduce']]) {
   const page=await browser.newPage({viewport:{width,height:844},reducedMotion:motion});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://localhost:3000/dev/coastal?mode=content',{waitUntil:'networkidle'});
   await page.evaluate(()=>document.fonts.ready); await page.locator('.coastal-opening-content button').click();
   if(motion!=='reduce') {
    await page.waitForTimeout(2500);
    assert(await page.locator('.coastal-name-letter').count()>10);
    await page.screenshot({path:`design-review/coastal-motion/spiral-mid-${width}.png`});
   }
   await page.waitForTimeout(3500);
   assert.equal(await page.locator('.coastal-name-letter').count(),0);
   assert.equal(await page.locator('.coastal-home-title h1').innerText(),'CLEMENT\n&\nMICHELLINA');
   assert.equal(await page.locator('.coastal-date').evaluate(el=>getComputedStyle(el).opacity),'1');
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
   await page.screenshot({path:`design-review/coastal-motion/spiral-settled-${width}-${motion}.png`});
   assert.deepEqual(errors,[]);await page.close();console.log(`PASS spiral ${width} ${motion}`);
  }
  const page=await browser.newPage({viewport:{width:390,height:844}});
  await page.goto('http://localhost:3000/dev/coastal?mode=content',{waitUntil:'networkidle'});
  await page.evaluate(()=>document.fonts.ready); await page.locator('.coastal-opening-content button').click();await page.waitForTimeout(2200);
  await page.setViewportSize({width:600,height:844});await page.waitForTimeout(300);
  assert.equal(await page.locator('.coastal-name-letter').count(),0);
  console.log('PASS resize restores natural title');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});



