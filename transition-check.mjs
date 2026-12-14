import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 480, height: 320 } });
  p.setDefaultTimeout(28000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") {
      errors.push(m.text());
      console.log(m.text().slice(0, 300));
    }
  });
  const click = async (name) => {
    console.log(name, await p.locator("body").innerText());
    await p.getByText(name, { exact: true }).click();
  };
  await p.goto(process.argv[2] || "http://localhost:5180/");
  await p.getByText("New Game", { exact: true }).waitFor();
  await p.evaluate(async () => {
    const db = await new Promise((resolve) => {
      const r = indexedDB.open("driftfall-one", 1);
      r.onsuccess = () => resolve(r.result);
    });
    const tx = db.transaction("slots", "readwrite");
    tx.objectStore("slots").put(
      { stage: 12, choice: "Broadcast", den: true, found: [] },
      "auto",
    );
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  });
  await p.reload();
  await p.getByText("New Game", { exact: true }).waitFor();
  await click("Continue");
  await p.waitForSelector("#hud");
  await p.mouse.move(150, 160);
  await p.mouse.down();
  await p.mouse.move(275, 160);
  await p.mouse.up();
  await p.keyboard.down("w");
  await p.keyboard.down("Shift");
  await p.waitForSelector("text=E • Transmit from the mast");
  await p.keyboard.up("w");
  await p.keyboard.up("Shift");
  await p.keyboard.press("e");
  await p.waitForSelector("#cine");
  await p.keyboard.press("Space");
  await click("Enter Lanternwood");
  await p.waitForSelector("#cine");
  await p.keyboard.press("Space");
  await p.waitForSelector("#hud");
  await p.waitForSelector("text=Speak to Senn");
  await p.keyboard.press("p");
  await click("Main menu");
  await click("Continue");
  await p.waitForSelector("text=Transmit from the mast");
  assert.deepEqual(errors, []);
  console.log(
    "PASS Scarfall checkpoint → act I finale → Lanternwood → Scarfall",
  );
} finally {
  await b.close();
}
