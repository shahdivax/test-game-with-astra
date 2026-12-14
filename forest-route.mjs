import { chromium } from "playwright";
const b = await chromium.launch({
  args: ["--no-sandbox", "--enable-unsafe-swiftshader"],
});
try {
  const p = await b.newPage();
  await p.goto("http://localhost:5180/");
  console.log(
    await p.evaluate(async () => {
      const source = await (await fetch("/src/main.ts")).text();
      const T = await import(source.match(/"([^"]*deps\/three.js[^"]*)"/)[1]);
      const R = (
        await import(source.match(/"([^"]*rapier3d-compat.js[^"]*)"/)[1])
      ).default;
      await R.init();
      const { forest } = await import("/src/forest.ts"),
        { height } = await import("/src/basin.ts"),
        { Motion } = await import("/src/motion.ts");
      const { default: places } = await import("/src/lantern.json");
      const cam = new T.PerspectiveCamera(63, 1, 0.045, 1100);
      const old = Motion.prototype.reset;
      let player,
        buttons = {},
        title = "",
        save;
      Motion.prototype.reset = function (p) {
        player = this;
        old.call(this, p);
      };
      const pressed = new Set(),
        held = new Set(),
        noop = () => {};
      const controls = {
        unlock: noop,
        lock: noop,
        clear() {
          held.clear();
          pressed.clear();
        },
        take: (key) => pressed.delete(key),
        down: (key) => held.has(key),
      };
      const f = forest(
        { render: noop },
        cam,
        controls,
        { mode: noop, call: noop },
        { play: noop },
        (name, desc, actions) => {
          buttons = actions;
          title = name;
        },
        noop,
        (s) => (save = structuredClone(s)),
      );
      function place(x, z) {
        player.reset(new T.Vector3(x, height(x, z) + 0.08, z));
      }
      function press(key) {
        pressed.add(key);
        f.frame(0.1);
      }
      function act(i, choice) {
        const { x, z } = places[i];
        place(x, z);
        buttons = {};
        press("KeyE");
        if (choice) {
          if (!buttons[choice])
            throw Error([title, i, choice, Object.keys(buttons)]);
          buttons[choice]();
        }
      }
      const results = [];
      for (const route of ["Darken the lamps", "Draw power"]) {
        f.start({
          done: [],
          spawn: 0,
          route: "",
          witness: "",
          finished: false,
        });
        f.cinemaEnd();
        act(0, "Take the Weave bow");
        press("KeyG");
        for (let i = 0; i < 10; i++) f.frame(0.1);
        if (player.feet.z > 208) throw Error("line did not move");
        act(3, "Listen");
        act(6, "Listen");
        act(1);
        act(1, "Listen");
        act(2, "Listen");
        act(7, "Let him testify");
        act(8, "Listen");
        act(4, route);
        if (route === "Draw power") {
          place(23, -76);
          f.frame(0.1);
          if (!save.done.includes(9)) throw Error("cache");
        }
        for (let i = 0; i < 3; i++) {
          place(15, -80);
          for (let j = 0; j < 11; j++) f.frame(0.1);
          place(15, -72);
          for (let j = 0; j < 11; j++) f.frame(0.1);
          held.add("KeyX");
          for (let j = 0; j < 19; j++) f.frame(0.1);
          held.clear();
          for (let j = 0; j < 8; j++) f.frame(0.1);
        }
        if (!save.done.includes(4))
          throw Error(
            "boss " +
              document.getElementById("enemy").textContent +
              " " +
              title,
          );
        act(5);
        act(5);
        f.cinemaEnd();
        if (
          !save.finished ||
          ![0, 1, 2, 3, 4, 5, 6, 7, 8].every((i) => save.done.includes(i))
        )
          throw Error(JSON.stringify(save));
        results.push(save);
      }
      f.dispose();
      return results;
    }),
  );
} finally {
  await b.close();
}
