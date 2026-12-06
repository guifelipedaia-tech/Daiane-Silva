export class InputManager {
  private held = new Set<string>();
  private pressed = new Set<string>();
  private released = new Set<string>();
  private virtualHeld = new Set<string>();
  private virtualPressed = new Set<string>();
  private virtualReleased = new Set<string>();
  private virtualVectorX = 0;
  private virtualVectorY = 0;
  private attached = false;

  private handleKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
      return;
    }
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault();
    }
    if (!this.held.has(code)) {
      this.pressed.add(code);
    }
    this.held.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    if (this.held.has(e.code)) {
      this.released.add(e.code);
    }
    this.held.delete(e.code);
  };

  private handleBlur = () => {
    this.held.clear();
    this.pressed.clear();
    this.released.clear();
    this.clearVirtualInputs();
  };

  public clearVirtualInputs(): void {
    this.virtualHeld.clear();
    this.virtualPressed.clear();
    this.virtualReleased.clear();
    this.virtualVectorX = 0;
    this.virtualVectorY = 0;
  }

  public attach(): void {
    if (this.attached || typeof window === 'undefined') return;
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.attached = true;
  }

  public detach(): void {
    if (!this.attached || typeof window === 'undefined') return;
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.attached = false;
  }

  public setVirtualKey(code: string, down: boolean): void {
    if (down) {
      if (!this.virtualHeld.has(code)) {
        this.virtualPressed.add(code);
      }
      this.virtualHeld.add(code);
    } else {
      if (this.virtualHeld.has(code)) {
        this.virtualReleased.add(code);
      }
      this.virtualHeld.delete(code);
    }
  }

  public setVirtualVector(x: number, y: number): void {
    this.virtualVectorX = Math.max(-1, Math.min(1, x));
    this.virtualVectorY = Math.max(-1, Math.min(1, y));
  }

  public getVirtualVector(): { x: number; y: number } {
    return { x: this.virtualVectorX, y: this.virtualVectorY };
  }

  public triggerVirtualTap(code: string): void {
    this.virtualPressed.add(code);
    this.virtualReleased.add(code);
  }

  public isDown(code: string): boolean {
    return this.held.has(code) || this.virtualHeld.has(code);
  }

  public isAnyDown(codes: string[]): boolean {
    return codes.some((c) => this.isDown(c));
  }

  public wasPressed(code: string): boolean {
    return this.pressed.has(code) || this.virtualPressed.has(code);
  }

  public wasAnyPressed(codes: string[]): boolean {
    return codes.some((c) => this.wasPressed(c));
  }

  public wasReleased(code: string): boolean {
    return this.released.has(code) || this.virtualReleased.has(code);
  }

  public endFrame(): void {
    this.pressed.clear();
    this.released.clear();
    this.virtualPressed.clear();
    this.virtualReleased.clear();
  }
}
