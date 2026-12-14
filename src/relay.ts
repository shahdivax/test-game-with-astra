const layouts = [
  ["123", "654", "789"],
  ["1230", "6540", "7890", "00AB"],
  ["12345", "09876", "0ABCD", "IHGFE", "JKLMN"],
];
const symbols = "0123456789ABCDEFGHIJKLMN";
export function relay(
  index: number,
  host: HTMLElement,
  onMove: () => void,
  onWin: () => void,
) {
  const layout = layouts[index],
    n = layout.length;
  const order = layout
    .join("")
    .split("")
    .map((c) => symbols.indexOf(c));
  const exit = order.indexOf(Math.max(...order));
  const cells = [] as HTMLButtonElement[];
  const offsets = [-n, 1, n, -1];
  const wires = order.map((number, i) => {
    if (!number) return i % 2 ? 5 : 3;
    let mask = (i === 0 ? 8 : 0) | (i === exit ? 2 : 0);
    offsets.forEach((d, k) => {
      if ((k === 1 && i % n === n - 1) || (k === 3 && i % n === 0)) return;
      if (order[i + d] && Math.abs(order[i + d] - number) === 1) mask |= 1 << k;
    });
    return mask;
  });
  const rotate = (a: number) => ((a << 1) & 15) | (a >> 3);
  const tile = wires.map((mask, i) => {
    for (let j = 0; j < (i * 7 + index + 1) % 4; j++) mask = rotate(mask);
    return mask;
  });
  const board = document.createElement("div");
  board.className = "circuit";
  board.style.setProperty("--size", String(n));
  host.prepend(board);
  const update = () => {
    const lit = new Set<number>();
    if (tile[0] & 8) lit.add(0);
    for (const i of lit)
      offsets.forEach((d, k) => {
        if ((k === 1 && i % n === n - 1) || (k === 3 && i % n === 0)) return;
        if (tile[i] & (1 << k) && tile[i + d] & (1 << ((k + 2) % 4)))
          lit.add(i + d);
      });
    cells.forEach((b, i) => {
      b.classList.toggle("lit", lit.has(i));
      b.innerHTML =
        '<svg viewBox="0 0 50 50" stroke="currentColor" stroke-width="4" fill="none">' +
        ["25 0", "50 25", "25 50", "0 25"]
          .map((s, k) =>
            tile[i] & (1 << k) ? '<path d="M25 25L' + s + '"/>' : "",
          )
          .join("") +
        '<circle cx="25" cy="25" r="5" fill="#122c32"/></svg>';
      b.ariaLabel =
        "Rotate row " + (Math.floor(i / n) + 1) + " column " + (1 + (i % n));
    });
    if (lit.has(exit) && tile[exit] & 2) onWin();
  };
  tile.forEach((_, i) => {
    const b = document.createElement("button");
    if (i === 0) b.className = "source";
    if (i === exit) b.className = "sink";
    b.onclick = () => {
      tile[i] = rotate(tile[i]);
      onMove();
      update();
    };
    cells.push(b);
    board.append(b);
  });
  const hint = document.createElement("button");
  hint.textContent = "Nix  ·  Trace one connection";
  hint.onclick = () => {
    const next = order
      .map((num, i) => ({ num, i }))
      .filter((x) => x.num && wires[x.i] !== tile[x.i])
      .sort((a, b) => a.num - b.num)[0];
    if (next) {
      tile[next.i] = wires[next.i];
      onMove();
      update();
    }
  };
  host.append(hint);
  update();
}
