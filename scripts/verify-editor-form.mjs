// Fictional fixtures only: node scripts/verify-editor-form.mjs "<playwright module path>" [screenshot folder]
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const { chromium } = require(process.argv[2]);
const shots = process.argv[3];
const browser = await chromium.launch({ channel: "msedge", headless: true });
const errors = [];
const themeOf = (page) =>
  page.locator('input[name="theme"]').inputValue().then(JSON.parse);
async function openEditor(width, height, path = "/dev/review") {
  const page = await browser.newPage({ viewport: { width, height } });
  page.on("pageerror", (e) => errors.push(`${width} ${e.message}`));
  await page.goto(`http://localhost:3000${path}`, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: "nextjs-portal{display:none}" });
  return page;
}
const section = async (page, name) => {
  if (await page.locator(".editor-nav").isVisible())
    await page.locator(".editor-nav button", { hasText: new RegExp(`^${name}`) }).click();
  else await page.locator(".editor-jump select").selectOption({ label: await page.locator(".editor-jump option", { hasText: new RegExp(`^${name}`) }).first().textContent() });
  await page.waitForTimeout(150);
};
try {
  for (const [width, height] of [[1440, 900], [390, 844], [320, 640]]) {
    const page = await openEditor(width, height);
    for (const name of ["Cover", "Couple", "Events", "Story", "Gallery", "Music", "Dress code", "Gifts", "Guest information", "Footer", "Publish"]) {
      await section(page, name);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `${name} overflows at ${width}px`);
      if (shots) await page.screenshot({ path: `${shots}/form-${width}-${name.replace(/ /g, "-")}.png`, fullPage: width === 1440 });
    }
    await page.close();
  }
  console.log("PASS: all 11 sections open without horizontal overflow at 1440, 390 and 320px");

  const page = await openEditor(1440, 1300);
  // Cover: dragging and zoom change the saved framing and the preview.
  const frame = page.locator(".cover-frame");
  await frame.scrollIntoViewIfNeeded();
  const before = await themeOf(page);
  assert.deepEqual([before.cover_x, before.cover_position, before.cover_zoom], [50, 50, 1]);
  const box = await frame.boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 60, cy, { steps: 5 }); await page.mouse.up();
  const dragged = await themeOf(page);
  assert.ok(dragged.cover_x < 50, "dragging right reveals the left of the photo");
  await page.locator(".cover-controls input").fill("2");
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx, cy - 60, { steps: 5 }); await page.mouse.up();
  const zoomed = await themeOf(page);
  assert.equal(zoomed.cover_zoom, 2);
  assert.ok(zoomed.cover_position > 50, "once zoomed, the photo also moves up and down");
  await frame.focus(); await page.keyboard.press("ArrowLeft");
  assert.ok((await themeOf(page)).cover_x < zoomed.cover_x, "arrow keys move the photo");
  await page.getByRole("button", { name: "Reset position" }).click();
  assert.equal((await themeOf(page)).cover_zoom, 1);
  console.log("PASS: cover drag, zoom, keyboard and reset");

  // Cover nickname and profile full name are separate.
  await page.getByLabel(/^Bride’s name/).fill("Mia");
  await section(page, "Couple");
  await page.getByLabel("Bride’s full name").fill("Amelia Rose Hart");
  assert.equal(await page.locator('input[name="bride_name"]').inputValue(), "Mia");
  assert.equal((await themeOf(page)).bride_full_name, "Amelia Rose Hart");
  console.log("PASS: cover name and full name");

  await section(page, "Events");
  await page.getByRole("button", { name: /ceremony/i }).first().click();
  assert.equal(await page.locator(".editor-panel").getByLabel(/dress code/i).count(), 0, "events have no dress-code field");
  await page.getByRole("button", { name: "Move down" }).click();
  assert.equal((await themeOf(page)).events[1].title, "The ceremony");
  await page.getByRole("button", { name: "Remove event" }).click();
  assert.equal((await themeOf(page)).events.length, 1);
  await page.getByRole("button", { name: "Undo" }).click();
  assert.equal((await themeOf(page)).events.length, 2);
  await page.getByRole("button", { name: "Add an event" }).click();
  await page.getByText("Add a name, or this event won’t be saved").waitFor();
  await section(page, "Dress code");
  assert.equal(await page.getByLabel("What to wear").inputValue(), "Garden formal", "old event dress code is carried over");
  console.log("PASS: events reorder, remove/undo, unnamed warning, single dress code");

  await section(page, "Gallery");
  const order = async () => (await themeOf(page)).gallery.map((p) => p.src);
  const start = await order();
  assert.ok(start.length >= 3);
  await page.getByRole("button", { name: "Move photo 1 later" }).click();
  assert.deepEqual(await order(), [start[1], start[0], ...start.slice(2)]);
  await page.getByRole("button", { name: "Move photo 2 earlier" }).click();
  assert.deepEqual(await order(), start);
  assert.ok(await page.getByRole("button", { name: `Move photo ${start.length} later` }).isDisabled());
  await page.locator(".gallery-grid li").nth(0).dragTo(page.locator(".gallery-grid li").nth(2));
  assert.deepEqual((await order())[2], start[0], "drag reorders");
  await page.getByRole("button", { name: "Edit photo 1" }).click();
  await page.getByLabel("Describe this photo").fill("A walk by the sea");
  await page.keyboard.press("Enter");
  assert.ok(await page.getByRole("dialog").isVisible(), "Enter does not submit the form");
  await page.getByRole("button", { name: "Done" }).click();
  assert.equal((await themeOf(page)).gallery[0].alt, "A walk by the sea");
  await page.getByRole("button", { name: "Remove photo 1" }).click();
  assert.equal((await order()).length, start.length - 1);
  await page.getByRole("button", { name: "Undo" }).click();
  assert.equal((await order()).length, start.length);
  console.log("PASS: gallery earlier/later, drag, describe, remove/undo");
  assert.deepEqual(errors, []);
} finally {
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 4000))]);
}
process.exit(process.exitCode ?? 0);
