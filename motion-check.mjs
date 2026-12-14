import { chromium } from "playwright";
const b = await chromium.launch({
  args: ["--enable-unsafe-swiftshader", "--no-sandbox"],
});
try {
  const p = await b.newPage({ viewport: { width: 890, height: 845 } });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text());
  });
  await p.goto(process.argv[2] || "http://localhost:5180/");
  await p.getByText("New Game", { exact: true }).click();
  await p.waitForSelector("#cine");
  await p.keyboard.press("Space");
  await p.waitForSelector("#hud");
  const frame = async (name) => {
    await p.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    );
    await p.screenshot({ path: "/tmp/" + name + ".jpg", quality: 94 });
  };
  await frame("stand");
  await p.keyboard.down("w");
  await frame("stride");
  await p.keyboard.up("w");
  await p.keyboard.down("x");
  await frame("attack");
  await p.keyboard.press("v");
  await frame("firstfire");
  await p.keyboard.up("x");
  await p.keyboard.press("v");
  await p.keyboard.press("r");
  await frame("dodge");
} finally {
  await b.close();
}
