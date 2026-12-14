import { chromium } from "playwright";
const b = await chromium.launch({
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 1050, height: 600 } });
p.on("pageerror", console.error);
p.on("console", (m) => {
  if (m.type() === "error") console.log(m.text());
});
await p.goto(process.argv[2] || "http://localhost:5180/");
const click = (name) =>
  p.getByRole("button", { name }).click({ timeout: 30000 });
const shot = async (name) => {
  await p.waitForTimeout(700);
  await p.screenshot({ path: "/tmp/df-" + name + ".jpg" });
};
await p.waitForSelector("text=New Game");
await shot("title");
await click("New Game");
await p.waitForSelector("#cine");
await shot("orbit");
await p.keyboard.press("Space");
await p.waitForSelector("#hud");
await shot("spawn");
await p.keyboard.press("v");
await shot("eye");
await p.keyboard.down("w");
await p.waitForSelector("text=E • Wake", { timeout: 14000 });
await p.keyboard.up("w");
await p.keyboard.press("e");
await shot("nix");
console.log(await p.locator("body").innerText());
await p.reload();
await click("Continue");
await p.waitForSelector("text=Cold start");
console.log("checkpoint ok");
await b.close();
