import type { Vector3 } from "three";
import { center } from "./valley";
import { bay } from "./grove";
import echoes from "./echoes.json";
import type { Save } from "./save";

export function atlas(pos: Vector3, yaw: number, save: Save, target: Vector3) {
  const c = document.createElement("canvas");
  c.id = "atlas";
  c.width = 1100;
  c.height = 1060;
  c.setAttribute(
    "aria-label",
    "Scarfall trail map with your location, crossings and memory sites",
  );
  const ctx = c.getContext("2d")!;
  ctx.scale(4, 4);
  ctx.translate(137, 248);
  ctx.fillStyle = "#092830";
  ctx.fillRect(-137, -248, 275, 265);
  const line = (points: number[][], color: string, width: number) => {
    ctx.beginPath();
    for (const [x, z] of points) ctx.lineTo(x, z);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const text = (x: number, z: number, name: string, color = "#ddf2d8") => {
    ctx.textAlign = "center";
    ctx.font = "600 6px Manrope,sans-serif";
    ctx.lineWidth = 1.7;
    ctx.strokeStyle = "#08242b";
    ctx.strokeText(name, x, z);
    ctx.fillStyle = color;
    ctx.fillText(name, x, z);
  };
  const dot = (x: number, z: number, r: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, z, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const side of [-1, 1]) {
    for (let z = -210; z < -8; z++) {
      ctx.fillStyle = "#305249";
      ctx.fillRect(center(z) + side * 25, z, 70 * side, 1.1);
    }
    for (let j = 0; j < 6; j++)
      line(
        Array.from({ length: 199 }, (_, i) => [
          center(i - 209) + side * (32 + j * 10 + 3 * Math.cos(i * 0.09 + j)),
          i - 209,
        ]),
        "#46705b",
        0.48,
      );
    for (const z of [-40, -100, -155]) {
      line(
        [
          [center(z), z],
          [center(z) + side * 46, z],
        ],
        "#aed1a8",
        z === -100 ? 3 : 1,
      );
      if (z !== -100)
        for (let i = 0; i < 7; i++)
          dot(center(z) + side * (20 + 4 * i), z, 1.4, "#87ffe2");
    }
  }
  for (let z = -244; z < 10; z++) {
    const d = 10 + 13 * bay(z);
    ctx.fillStyle = "#577057";
    ctx.fillRect(center(z) - d, z, 2 * d, 1.1);
  }
  line(
    Array.from({ length: 241 }, (_, i) => [center(-i), -i]),
    "#ecd2a1",
    1.3,
  );
  for (const [z, label] of [
    [-40, "Jump"],
    [-100, "Ford"],
    [-155, "Jump"],
    [-229, "Mast"],
    [5, "Wreck"],
  ] as const)
    text(center(z), z - 5, label);
  echoes.forEach(({ name, d, side, z }, i) => {
    const x = center(z) + side * d,
      color = save.echoes?.includes(i) ? "#80ead0" : "#ffdc92";
    dot(x, z, 3, color);
    dot(x, z, 1.7, "#184348");
    text(x, z - 6, name, color);
  });
  dot(target.x, target.z, 3.5, "#ffc656");
  ctx.translate(pos.x, pos.z);
  ctx.rotate(-yaw);
  ctx.fillStyle = "white";
  ctx.beginPath();
  ctx.moveTo(0, -5);
  ctx.lineTo(3.6, 4);
  ctx.lineTo(0, 2);
  ctx.lineTo(-3.6, 4);
  ctx.closePath();
  ctx.fill();
  return c;
}
