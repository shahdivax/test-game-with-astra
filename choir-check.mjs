import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 720, height: 480 } }),
    errors = [];
  p.setDefaultTimeout(35000);
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text().slice(0, 400));
    }
  });
  const click = (name) => p.getByText(name, { exact: true }).click();
  const key = (k) => p.keyboard.press(k);
  await p.goto(process.argv[2] || "http://localhost:5180/");
  await click("Act III · Deep Song");
  await p.waitForSelector("#cine");
  await key("Space");
  await p.waitForSelector("#hud");
  await p.waitForTimeout(1500);
  await p.screenshot({ path: "Choir.jpg", quality: 95 });
  await key("m");
  await p.waitForSelector("#atlas");
  await key("Escape");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () =>
      document.querySelector("#way").textContent.includes(" 5 m") ||
      document.querySelector("#message").textContent.includes("Last Descent"),
  );
  await p.keyboard.up("w");
  await key("e");
  await click("Take the harpoon");
  await p
    .waitForSelector("text=The Unwilling Host", {
      state: "visible",
      timeout: 4000,
    })
    .catch(() => {});
  assert.match(await p.locator("#obj").innerText(), /Unwilling Host/);
  await p.reload();
  await click("Act III · Deep Song");
  await p.waitForSelector("#hud");
  await p.waitForFunction(() =>
    document.querySelector("#obj").textContent.includes("Unwilling Host"),
  );
  await key("p");
  await click("Main menu");
  await click("Act II · Lanternwood");
  await p.waitForSelector("#cine");
  assert.deepEqual(errors, []);
  console.log("PASS dive, map, Marr, harpoon, reload, region switch");
} finally {
  await b.close();
}
