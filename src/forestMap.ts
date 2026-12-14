import places from "./lantern.json";
import { height } from "./basin";
import type { Vector3 } from "three";
let relief: HTMLCanvasElement;
export function forestMap(
  pos: Vector3,
  yaw: number,
  done: number[],
  active: number,
  select: (i: number) => void,
) {
  if (!relief) {
    relief = document.createElement("canvas");
    relief.width = relief.height = 600;
    const ctx = relief.getContext("2d")!,
      im = ctx.createImageData(600, 600);
    const field = new Float32Array(360000);
    for (let i = 0; i < field.length; i++)
      field[i] = height((i % 600) - 300, Math.floor(i / 600) - 300);
    field.forEach((h, i) => {
      const slope = (field[i - 601] ?? h) - h;
      const v =
        Math.min(1.4, Math.max(0.54, 1 + slope * 0.84)) *
        (Math.floor(h / 3) !== Math.floor((field[i - 1] ?? h) / 3) ? 0.76 : 1);
      const k = Math.min(1, h / 19);
      im.data.set(
        h < 0
          ? [15, 61 + h * 21, 79 + h * 16, 255]
          : [(36 + 108 * k) * v, (89 + 59 * k) * v, (74 + 23 * k) * v, 255],
        4 * i,
      );
    });
    ctx.putImageData(im, 0, 0);
    ctx.fillStyle = "#142b2760";
    for (let i = 0; i < 9000; i++) {
      const x = (i * 171.62) % 600,
        y = (i * i * 0.73) % 600;
      if (field[Math.floor(x) + Math.floor(y) * 600] > 1)
        ctx.fillRect(x, y, 1.4, 2);
    }
  }
  const c = document.createElement("canvas");
  c.id = "atlas";
  c.width = c.height = 1200;
  c.style.cursor = "crosshair";
  const g = c.getContext("2d")!;
  g.scale(2, 2);
  g.drawImage(relief, 0, 0);
  g.translate(300, 300);
  g.textAlign = "center";
  g.lineWidth = 4;
  g.font = "600 15px Manrope";
  g.strokeStyle = "#082321";
  places.forEach(({ x, z, name }, i) => {
    g.fillStyle =
      i === active ? "#ffce68" : done.includes(i) ? "#9be4c6" : "#fff5dc";
    g.beginPath();
    g.arc(x, z, i === active ? 8 : 5, 0, 7);
    g.stroke();
    g.fill();
    const label = (done.includes(i) ? "✓ " : "") + name;
    g.strokeText(label, x, z - 14);
    g.fillText(label, x, z - 14);
  });
  g.translate(pos.x, pos.z);
  g.rotate(-yaw);
  g.fillStyle = "#fff";
  g.beginPath();
  g.moveTo(0, -12);
  g.lineTo(8, 10);
  g.lineTo(0, 5);
  g.lineTo(-8, 10);
  g.closePath();
  g.stroke();
  g.fill();
  c.onclick = (e) => {
    const x = (e.offsetX / c.clientWidth) * 600 - 300,
      z = (e.offsetY / c.clientHeight) * 600 - 300;
    let best = 55,
      pick = -1;
    places.forEach((p, i) => {
      const d = Math.hypot(x - p.x, z - p.z + 7);
      if (d < best) {
        pick = i;
        best = d;
      }
    });
    if (pick >= 0) select(pick);
  };
  return c;
}
