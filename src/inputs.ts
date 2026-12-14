export class Inputs {
  private readonly canvas: HTMLCanvasElement;
  private readonly lookCallback: (dx: number, dy: number) => void;
  private readonly held = new Set<string>();
  private readonly pressed = new Set<string>();
  private dragging = false;
  private lastX = 0;
  private lastY = 0;

  constructor(
    canvas: HTMLCanvasElement,
    look: (dx: number, dy: number) => void,
  ) {
    this.canvas = canvas;
    this.lookCallback = look;

    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", () => this.clear());
    window.addEventListener("mouseup", this.onMouseUp);
    window.addEventListener("mousemove", this.onMouseMove);
    canvas.addEventListener("mousedown", this.onMouseDown);
    canvas.addEventListener("mouseup", this.onMouseUp);
    canvas.addEventListener("contextmenu", this.onContextMenu);
  }

  down(code: string): boolean {
    return this.held.has(code);
  }

  take(code: string): boolean {
    if (!this.pressed.has(code)) return false;
    this.pressed.delete(code);
    return true;
  }

  clear(): void {
    this.held.clear();
    this.pressed.clear();
    this.dragging = false;
  }

  lock(): void {
    const result = this.canvas.requestPointerLock?.();
    if (result && typeof result.catch === "function") {
      void result.catch(() => {
        // Drag look remains available when pointer lock is denied.
      });
    }
  }

  unlock(): void {
    if (document.pointerLockElement === this.canvas) document.exitPointerLock();
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    const code = event.code;
    if (!this.held.has(code)) this.pressed.add(code);
    this.held.add(code);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.held.delete(event.code);
  };

  private readonly onMouseDown = (event: MouseEvent): void => {
    const code = this.mouseCode(event.button);
    if (!code) return;
    if (!this.held.has(code)) this.pressed.add(code);
    this.held.add(code);
    this.dragging = true;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
  };

  private readonly onMouseUp = (event: MouseEvent): void => {
    const code = this.mouseCode(event.button);
    if (code) this.held.delete(code);
    if (event.buttons === 0) this.dragging = false;
  };

  private readonly onMouseMove = (event: MouseEvent): void => {
    if (document.pointerLockElement === this.canvas) {
      if (event.movementX !== 0 || event.movementY !== 0) {
        this.lookCallback(event.movementX, event.movementY);
      }
      return;
    }

    if (!this.dragging || event.buttons === 0) return;
    const dx = event.clientX - this.lastX;
    const dy = event.clientY - this.lastY;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    if (dx !== 0 || dy !== 0) this.lookCallback(dx, dy);
  };

  private readonly onContextMenu = (event: MouseEvent): void => {
    event.preventDefault();
  };

  private mouseCode(button: number): string | undefined {
    if (button === 0) return "Mouse0";
    if (button === 2) return "Mouse2";
    return undefined;
  }
}
