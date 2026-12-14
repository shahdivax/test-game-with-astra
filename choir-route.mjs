import { chromium } from "playwright";
const b = await chromium.launch({ args: ["--no-sandbox"] });
try {
  const p = await b.newPage();
  await p.goto("http://localhost:5180/");
  p.on("console", (m) => {
    if (m.type() === "log") console.log(m.text());
  });
  console.log(
    await p.evaluate(async () => {
      const source = await (await fetch("/src/main.ts")).text();
      const T = await import(source.match(/"([^"]*deps\/three.js[^"]*)"/)[1]);
      const { choir } = await import("/src/choir.ts"),
        { points } = await import("/src/reef.ts");
      const V = T.Vector3,
        no = () => {},
        results = [];
      for (const choice of ["Give Eda a voice", "Send the beacon"]) {
        const cam = new T.PerspectiveCamera(63, 1, 0.045, 1100);
        const held = new Set(),
          press = new Set();
        let buttons = {},
          title = "",
          save;
        const f = choir(
          { render: no },
          cam,
          {
            clear() {
              held.clear();
              press.clear();
            },
            lock: no,
            unlock: no,
            down: (k) => held.has(k),
            take: (k) => press.delete(k),
          },
          { call: no, mode: no, reefNotes: no },
          (a, b, c) => {
            buttons = c;
            title = a;
          },
          no,
          (s) => (save = structuredClone(s)),
        );
        const tick = (n = 1) => {
          for (let i = 0; i < n; i++) f.frame(0.1);
        };
        const key = (k) => {
          press.add("Key" + k);
          tick();
        };
        const click = (k) => {
          if (!buttons[k])
            throw Error(k + " missing at " + title + Object.keys(buttons));
          const fn = buttons[k];
          buttons = {};
          fn();
        };
        function aim(goal) {
          const d = goal.clone().sub(cam.position).normalize();
          const y = Math.atan2(-d.x, -d.z),
            x = Math.asin(d.y);
          f.look((cam.rotation.y - y) * 400, (cam.rotation.x - x) * 400);
        }
        function swim(goal, range = 4, fast = true) {
          held.add("KeyW");
          if (fast) held.add("ShiftLeft");
          for (
            let i = 0;
            i < 800 && cam.position.distanceTo(goal) > range;
            i++
          ) {
            aim(goal);
            tick();
          }
          held.clear();
          tick(6);
          if (cam.position.distanceTo(goal) > range + 5)
            throw Error(
              "missed " +
                goal.toArray() +
                " at " +
                cam.position.toArray() +
                " " +
                title,
            );
        }
        function fire(goal) {
          aim(goal);
          key("X");
          tick(3);
        }
        f.start();
        f.cinemaEnd();
        key("V");
        swim(points[0]);
        key("E");
        click("Take the harpoon");
        swim(points[1], 20);
        fire(points[1]);
        if (save.stage !== "song") throw Error("lock");
        for (const [i, names] of [
          [3, ["High", "Low", "High"]],
          [9, ["Lio", "Sen", "Ona"]],
          [2, ["Low", "High", "Middle"]],
          [8, ["High", "Middle", "Low", "Rest"]],
          [4, ["Middle", "Middle", "Low"]],
        ]) {
          swim(points[i]);
          key("E");
          for (const name of names) click(name);
        }
        swim(points[10], 20);
        fire(points[10]);
        swim(points[5]);
        key("E");
        click("Hear Ashgrave");
        click(choice);
        swim(points[6], 4, false);
        key("E");
        click("Open the gate");
        const pump = points[7],
          at = (x, z) => pump.clone().add(new V(x, 0, z));
        swim(at(0, 16), 2);
        for (let i = 0; i < 3; i++) {
          held.add("KeyF");
          for (
            let j = 0;
            j < 160 &&
            !document
              .querySelector("#message")
              .textContent.includes("gold vane");
            j++
          )
            tick();
          held.clear();
          fire(at(0, 5));
          if (
            !document
              .querySelector("#message")
              .textContent.includes("Circle behind")
          )
            throw Error(
              "vane " +
                i +
                " " +
                title +
                " " +
                document.querySelector("#message").textContent,
            );
          swim(at(13, 1), 2);
          swim(at(0, -14), 2);
          fire(at(0, -5));
          if (save.valves !== i + 1)
            throw Error("valve " + i + " " + cam.position.toArray());
          if (i < 2) {
            swim(at(-13, 0), 2);
            swim(at(0, 14), 2);
          }
        }
        tick(125);
        if (
          save.stage !== "free" ||
          save.done.length !== 11 ||
          title !== "Act III complete"
        )
          throw Error(JSON.stringify(save));
        click("Roam the Choir");
        tick();
        f.dispose();
        results.push(save);
      }
      return results;
    }),
  );
} finally {
  await b.close();
}
