import { chromium } from "playwright";
const browser = await chromium.launch({
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await browser.newPage({ viewport: { width: 800, height: 450 } });
p.on("pageerror", console.error);
p.on("console", (m) => {
  if (m.type() === "error") console.error(m.text().slice(0, 600));
});
await p.goto(process.argv[2] || "http://localhost:5180/");
await p.getByText("New Game", { exact: true }).click();
await p.waitForSelector("#cine");
for (const [name, delay] of [
  ["pipe", 1100],
  ["space", 9000],
  ["bay", 8100],
  ["crash", 10600],
]) {
  await p.waitForTimeout(delay);
  await p.screenshot({ path: "/tmp/cine-" + name + ".jpg" });
}
await p.waitForSelector("#hud", { timeout: 60000 });
console.log("Arrived", await p.locator("#obj").innerText());
await browser.close();
