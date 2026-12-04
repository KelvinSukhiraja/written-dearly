const { chromium } = require(process.argv[2]);
const assert = require('node:assert/strict');
(async () => {
 const browser = await chromium.launch({channel:'msedge',headless:true});
 try {
 const page=await browser.newPage();
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 let requests=0;
 await page.route('**/storage/v1/object/invitation-media/**', async route=>{
  if(route.request().method()!=='POST') return route.fulfill({status:404,body:''});
  requests++;
  await new Promise(r=>setTimeout(r,350));
  await route.fulfill({status:requests===2?500:200,contentType:'application/json',body:JSON.stringify(requests===2?{message:'Test upload failure'}:{Key:'test'})});
 });
 await page.goto('http://localhost:3000/dev/review?view=editor', {timeout:120000,waitUntil:'domcontentloaded'});
 await page.getByRole('button',{name:'Photos, story & music',exact:true}).click();
 await page.getByRole('button',{name:'Gallery',exact:true}).click();
 const picker=page.getByLabel('Add multiple photographs', {exact:true});
 const encoded=await page.evaluate(()=>{const c=document.createElement('canvas');c.width=c.height=400;return c.toDataURL('image/png').split(',')[1]});
 const file=name=>({name,mimeType:'image/png',buffer:Buffer.from(encoded,'base64')});
 const initial=await page.getByLabel('Describe this photo for guests using screen readers').count();
 await picker.setInputFiles([file('first.png'),file('second.png'),file('third.png')]);
 await page.getByText('Uploading photo 1 of 3…',{exact:true}).waitFor();
 assert(await page.getByRole('button',{name:'Gallery',exact:true}).isDisabled());
 await page.getByText('2 of 3 photos added.',{exact:false}).waitFor();
 assert.equal(await page.getByLabel('Describe this photo for guests using screen readers').count(),initial+2);
 assert.equal(requests,3);
 await picker.setInputFiles([file('second.png')]);
 await page.getByText('1 of 1 photos added.',{exact:false}).waitFor();
 assert.equal(await page.getByLabel('Describe this photo for guests using screen readers').count(),initial+3);
 await picker.setInputFiles([{name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')}]);
 await page.getByText('0 of 1 photos added.',{exact:false}).waitFor();
 assert.equal(requests,4);
 await picker.setInputFiles(Array.from({length:31},(_,i)=>file(`photo-${i}.png`)));
 await page.getByText('no files were uploaded.',{exact:false}).waitFor();
 assert.equal(requests,4);
 for(const width of [1440,390]) {
  await page.setViewportSize({width,height:900});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:`design-review/gallery-multiple/${width}.png`,fullPage:true});
 }
 assert.deepEqual(errors,[]);
 console.log('PASS: multiple selection, partial failure, retry, validation, capacity, busy tab lock, desktop/mobile overflow. Storage requests mocked.');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});


