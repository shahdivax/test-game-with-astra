import { chromium } from "playwright";
const b = await chromium.launch({
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
const p = await b.newPage({ viewport: { width: 576, height: 324 } });
p.on("pageerror", (e) => console.log(e.message));
p.on("console", (m) => {
  if (m.type() === "error" || m.text().startsWith("stage"))
    console.log(m.text().slice(0, 320));
});
await p.goto((process.argv[2] || "http://localhost:5180/") + "?telemetry");
await p.getByText("New Game", { exact: true }).click();
await p.waitForSelector("#cine");
await p.keyboard.press("Space");
await p.waitForSelector("#hud");
await p.evaluate(() => {
  const keys = new Set(),
    c = document.querySelector("canvas");
  const hold = (code, on) => {
    if (keys.has(code) === !!on) return;
    window.dispatchEvent(new KeyboardEvent(on ? "keydown" : "keyup", { code }));
    if (on) keys.add(code);
    else keys.delete(code);
  };
  let prev = -1,
    old = 0,
    log = 0;
  function step() {
    requestAnimationFrame(step);
    const menu = document.querySelector("main");
    if (!menu.hidden) {
      for (const key of keys) hold(key, false);
      if (menu.querySelector(".circuit")) {
        Array.from(menu.querySelectorAll("button"))
          .find((b) => b.textContent.includes("Trace one"))
          ?.click();
        return;
      }
      const text = menu.querySelector("p").textContent;
      const next = text.split("\n").pop().replaceAll("✓", "").trim()[0];
      const btn = Array.from(menu.querySelectorAll("button")).find(
        (el) =>
          el.textContent.startsWith(next) ||
          el.textContent.startsWith("Broadcast"),
      );
      btn?.click();
      return;
    }
    if (!c.dataset.pose) return;
    const [i, x, z, u, v, yaw, pitch, hp, alarm, t] = JSON.parse(
      c.dataset.pose,
    );
    if (t === old) return;
    old = t;
    if (i !== prev || t - log > 5) {
      console.log("stage", i, x, z, u, v, hp, t);
      log = t;
      prev = i;
    }
    const d = Math.hypot(x - u, z - v),
      a = Math.atan2(x - u, z - v);
    const turn = Math.atan2(Math.sin(a - yaw), Math.cos(a - yaw));
    const pitchTo = Math.atan2(i === 11 ? 0.7 : i === 9 ? -0.8 : -0.25, d);
    if (document.pointerLockElement)
      window.dispatchEvent(
        new MouseEvent("mousemove", {
          movementX: Math.round(-turn * 400),
          movementY: Math.round((pitch - pitchTo) * 400),
        }),
      );
    else {
      hold("ArrowLeft", turn > 0.07);
      hold("ArrowRight", turn < -0.07);
    }
    hold("KeyW", Math.abs(turn) < 0.37 && d > (hp ? 12 : 2.9));
    hold("ShiftLeft", true);
    hold("KeyE", d < 3.4 && !hp && !keys.has("KeyE"));
    hold("KeyX", hp > 0);
    hold("KeyD", i === 11 && alarm);
  }
  step();
});
try {
  await p.waitForFunction(
    () =>
      !document.querySelector("#cine").hidden ||
      (!document.querySelector("main").hidden &&
        document.querySelector("h1").textContent === "Signal lost"),
    null,
    { timeout: 450000 },
  );
  console.log(await p.locator("body").innerText());
  await p.keyboard.press("Space");
  await p.waitForSelector("text=Act I complete", { timeout: 5000 });
  console.log("PASS");
} finally {
  await p.screenshot({ path: "/tmp/last.jpg" });
  await b.close();
}
