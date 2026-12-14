import { chromium } from "playwright";
const b = await chromium.launch({
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 960, height: 540 } });
p.on("pageerror", console.error);
p.on("console", (m) => {
  if (m.type() === "error") console.error(m.text());
});
await p.goto("http://localhost:5180/?range");
const click = (name) =>
  p.getByRole("button", { name }).click({ timeout: 8000 });
await click("Enter range");
await p.waitForTimeout(600);
await p.screenshot({ path: "/tmp/range.jpg" });
await p.keyboard.press("v");
await p.waitForSelector("text=First person", { timeout: 3000 });
await p.keyboard.down("x");
await p.waitForSelector("text=Range clear", { timeout: 4000 });
await p.keyboard.up("x");
await click("Retry");
await p.keyboard.down("w");
await p.keyboard.press("Space");
await p.waitForTimeout(500);
await p.keyboard.up("w");
await p.keyboard.press("p");
await click("Resume");
await p.waitForTimeout(2200);
console.log(await p.locator("body").innerText());
await b.close();
