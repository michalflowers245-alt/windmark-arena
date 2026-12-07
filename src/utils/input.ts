import Phaser from 'phaser';

export type AimVector = { x: number; y: number };

export class InputSystem {
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: { w: Phaser.Input.Keyboard.Key; a: Phaser.Input.Keyboard.Key; s: Phaser.Input.Keyboard.Key; d: Phaser.Input.Keyboard.Key };
  private skillKeys: Phaser.Input.Keyboard.Key[] = [];
  private dashKey?: Phaser.Input.Keyboard.Key;
  moveAxis: AimVector = { x: 0, y: 0 };
  aimAxis: AimVector = { x: 0, y: 0 };
  wantCharge = false;
  shootReleased = false;
  wantShoot = false;
  wantDash = false;
  pausePressed = false;
  wantSkill = false;
  mouseWorld = new Phaser.Math.Vector2();
  isTouch = false;
  aimActive = false;
  private blocked = false;
  private skillPressed = false;
  private skillButtonDown = false;
  private wasCharging = false;
  private lastMoveTapAt = -Infinity;
  private moveActive = false;
  private movePointerId = -1;
  private moveOrigin = new Phaser.Math.Vector2();
  private moveKnob = new Phaser.Math.Vector2();
  private aimPointerId = -1;
  private aimOrigin = new Phaser.Math.Vector2();
  private aimKnob = new Phaser.Math.Vector2();
  readonly stickRadius = 56;
  readonly aimChargeThreshold = 0.28;

  constructor(private scene: Phaser.Scene) {
    this.isTouch = !!(scene.sys.game.device.input.touch || 'ontouchstart' in window || navigator.maxTouchPoints > 0);
    const kb = scene.input.keyboard;
    if (kb) {
      this.cursors = kb.createCursorKeys();
      this.keys = {
        w: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
        a: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
        s: kb.addKey(Phaser.Input.Keyboard.KeyCodes.S),
        d: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      };
      this.skillKeys = [
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.Q),
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
        kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      ];
      this.dashKey = kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT);
    }
    scene.input.addPointer(2);
    scene.input.on('pointerdown', this.onDown, this);
    scene.input.on('pointermove', this.onMove, this);
    scene.input.on('pointerup', this.onUp, this);
    scene.input.on('pointerupoutside', this.onUp, this);
  }

  consumeDash(): void { this.wantDash = false; }
  clearPausePulse(): void { this.pausePressed = false; }

  setBlocked(v: boolean): void {
    this.blocked = v;
    if (v) {
      this.moveAxis = { x: 0, y: 0 }; this.aimAxis = { x: 0, y: 0 };
      this.wantCharge = false; this.wantShoot = false;
      this.wantDash = false; this.wantSkill = false;
      this.shootReleased = false; this.moveActive = false; this.aimActive = false; this.wasCharging = false;
      this.lastMoveTapAt = -Infinity;
    }
  }
  setSkillButtonDown(down: boolean): void { this.skillButtonDown = down; }
  consumeShootRelease(): void { this.shootReleased = false; }

  update(): void {
    this.wantSkill = false;
    this.pausePressed = false;
    if (this.blocked) { this.wantCharge = false; this.shootReleased = false; return; }
    const kb = this.scene.input.keyboard;
    if (kb) {
      const esc = kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC);
      if (Phaser.Input.Keyboard.JustDown(esc)) this.pausePressed = true;
      if (this.dashKey && Phaser.Input.Keyboard.JustDown(this.dashKey)) this.wantDash = true;
    }
    const keyDown = this.skillKeys.some((k) => k?.isDown) || this.skillButtonDown;
    if (keyDown && !this.skillPressed) this.wantSkill = true;
    this.skillPressed = keyDown;

    let mx = 0, my = 0;
    if (this.keys) {
      if (this.keys.a.isDown || this.cursors?.left?.isDown) mx -= 1;
      if (this.keys.d.isDown || this.cursors?.right?.isDown) mx += 1;
      if (this.keys.w.isDown || this.cursors?.up?.isDown) my -= 1;
      if (this.keys.s.isDown || this.cursors?.down?.isDown) my += 1;
    }
    if (this.moveActive) {
      const dx = this.moveKnob.x - this.moveOrigin.x, dy = this.moveKnob.y - this.moveOrigin.y;
      const len = Math.hypot(dx, dy) || 1;
      const mag = Math.min(1, len / this.stickRadius);
      this.moveAxis = { x: (dx / len) * mag, y: (dy / len) * mag };
    } else if (mx || my) {
      const len = Math.hypot(mx, my) || 1;
      this.moveAxis = { x: mx / len, y: my / len };
    } else this.moveAxis = { x: 0, y: 0 };

    let charging = false;
    if (this.aimActive) {
      const dx = this.aimKnob.x - this.aimOrigin.x, dy = this.aimKnob.y - this.aimOrigin.y;
      const len = Math.hypot(dx, dy) || 1;
      const mag = Math.min(1, len / this.stickRadius);
      this.aimAxis = { x: (dx / len) * mag, y: (dy / len) * mag };
      charging = mag >= this.aimChargeThreshold;
    } else if (!this.usesTouchControls()) {
      const ptr = this.scene.input.activePointer;
      this.mouseWorld.set(ptr.worldX, ptr.worldY);
      charging = ptr.leftButtonDown() && !ptr.wasTouch;
      this.aimAxis = { x: 0, y: 0 };
    } else this.aimAxis = { x: 0, y: 0 };

    this.wantCharge = charging; this.wantShoot = charging; this.shootReleased = false;
    if (this.wasCharging && !charging) this.shootReleased = true;
    this.wasCharging = charging;
  }

  usesTouchControls(): boolean {
    return this.isTouch && (this.moveActive || this.aimActive || window.innerWidth < 900);
  }
  getMoveStickVisual() {
    return { active: this.moveActive, ox: this.moveOrigin.x, oy: this.moveOrigin.y, kx: this.moveKnob.x, ky: this.moveKnob.y };
  }
  getAimStickVisual() {
    return { active: this.aimActive, ox: this.aimOrigin.x, oy: this.aimOrigin.y, kx: this.aimKnob.x, ky: this.aimKnob.y };
  }
  private onDown(p: Phaser.Input.Pointer): void {
    if (this.blocked) return;
    const half = this.scene.scale.width * 0.5;
    if (p.wasTouch || this.isTouch) {
      if (p.x < half && !this.moveActive) {
        const now = this.scene.time.now;
        if (now - this.lastMoveTapAt <= 320) this.wantDash = true;
        this.lastMoveTapAt = now;
        this.moveActive = true; this.movePointerId = p.id; this.moveOrigin.set(p.x, p.y); this.moveKnob.set(p.x, p.y);
      } else if (p.x >= half && !this.aimActive) {
        this.aimActive = true; this.aimPointerId = p.id; this.aimOrigin.set(p.x, p.y); this.aimKnob.set(p.x, p.y);
      }
    }
  }
  private onMove(p: Phaser.Input.Pointer): void {
    if (this.blocked) return;
    if (this.moveActive && p.id === this.movePointerId) this.clampKnob(this.moveOrigin, this.moveKnob, p.x, p.y);
    if (this.aimActive && p.id === this.aimPointerId) this.clampKnob(this.aimOrigin, this.aimKnob, p.x, p.y);
  }
  private onUp(p: Phaser.Input.Pointer): void {
    if (p.id === this.movePointerId) { this.moveActive = false; this.movePointerId = -1; this.moveAxis = { x: 0, y: 0 }; }
    if (p.id === this.aimPointerId) { this.aimActive = false; this.aimPointerId = -1; this.aimAxis = { x: 0, y: 0 }; }
  }
  private clampKnob(origin: Phaser.Math.Vector2, knob: Phaser.Math.Vector2, x: number, y: number): void {
    const dx = x - origin.x, dy = y - origin.y, len = Math.hypot(dx, dy);
    if (len > this.stickRadius) knob.set(origin.x + (dx / len) * this.stickRadius, origin.y + (dy / len) * this.stickRadius);
    else knob.set(x, y);
  }
  destroy(): void {
    this.scene.input.off('pointerdown', this.onDown, this);
    this.scene.input.off('pointermove', this.onMove, this);
    this.scene.input.off('pointerup', this.onUp, this);
    this.scene.input.off('pointerupoutside', this.onUp, this);
  }
}
