import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage({ viewport: { width: 1150, height: 760 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await p.goto(process.argv[2] || "http://localhost:5180/");
  await p.waitForSelector("text=New Game");
  await p.evaluate(async () => {
    const db = await new Promise((resolve) => {
      const r = indexedDB.open("driftfall-one", 1);
      r.onsuccess = () => resolve(r.result);
    });
    const tx = db.transaction("slots", "readwrite");
    tx.objectStore("slots").put(
      { stage: 7, den: true, choice: "Broadcast", found: [] },
      "auto",
    );
    await new Promise((r) => (tx.oncomplete = r));
    db.close();
  });
  await p.reload();
  await p.getByText("Continue", { exact: true }).click();
  await p.waitForSelector("text=Mica  •  F  Brace");
  await p.keyboard.press("m"); await p.waitForSelector("#atlas"); await p.screenshot({path:"Map.jpg",quality:94});await p.keyboard.press("Escape");await p.waitForSelector("#hud");
  await p.keyboard.press("c");
  await p.waitForTimeout(1500);
  await p.screenshot({ path: "Mica.jpg", quality: 95 });
  await p.keyboard.press("f");
  await p.waitForSelector("text=Mica  •  Braced");
  await p.waitForFunction(
    () => document.querySelector("#petStatus").textContent.endsWith("s"),
    null,
    { timeout: 60000 },
  );
  assert.deepEqual(errors, []);
  console.log("PASS pet after scout, recall, guard and recovery");
} finally {
  await b.close();
}
