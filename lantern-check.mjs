import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 640, height: 400 } });
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      console.log(m.text().slice(0, 700));
      errors.push(m.text());
    }
  });
  p.setDefaultTimeout(90000);
  const click = (name) => p.getByRole("button", { name, exact: true }).click();
  const key = (k) => p.keyboard.press(k);
  const snap = async (name) => {
    console.log(name);
    await p.waitForTimeout(650);
    await p.screenshot({ path: name + ".jpg", quality: 95 });
  };
  await p.goto(process.argv[2] || "http://localhost:5180/");
  await click("Act II · Lanternwood");
  await p.waitForSelector("#cine");
  await snap("Strangers");
  await key("Space");
  await p.waitForSelector("#hud");
  await snap("Lanternwood");
  await key("m");
  await p.waitForSelector("#atlas");
  await snap("BasinMap");
  await key("Escape");
  await p.waitForSelector("#hud");
  await p.keyboard.down("w");
  await p.waitForSelector("text=E • The Rain Gate");
  await p.keyboard.up("w");
  console.log("Senn");
  await key("e");
  await click("Take the Weave bow");
  await key("j");
  await p.waitForSelector("text=Borrowed Footsteps");
  await click("Return");
  await p.reload();
  await click("Act II · Lanternwood");
  await p.waitForSelector("#hud");
  console.log(await p.locator("#obj").innerText());
  assert.equal(errors.length, 0);
  console.log("PASS");
} finally {
  await b.close();
}
