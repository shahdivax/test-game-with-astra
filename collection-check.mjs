import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 850, height: 720 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto(process.argv[2] || "http://localhost:5180/");
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  await click("Field Guide");
  await click("3D Collection");
  const titles = new Set();
  for (let i = 0; i < 10; i++) {
    await p.waitForTimeout(450);
    titles.add(await p.locator("h1").innerText());
    await p.screenshot({ path: "/tmp/display" + i + ".jpg" });
    await click("Next");
  }
  await click("Back");
  await p.waitForSelector("text=New Game");
  assert.equal(titles.size, 10);
  assert.deepEqual(errors, []);
  console.log("PASS", ...titles);
} finally {
  await browser.close();
}
