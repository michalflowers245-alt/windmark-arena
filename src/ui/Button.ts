import Phaser from 'phaser';
import { Theme, displayStyle } from './theme';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonOpts {
  x: number;
  y: number;
  label: string;
  width?: number;
  height?: number;
  variant?: ButtonVariant;
  selected?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  depth?: number;
}

type Pal = {
  fill: number;
  hover: number;
  down: number;
  dis: number;
  stroke: number;
  text: string;
  textDis: string;
};

const V: Record<ButtonVariant, Pal> = {
  primary: {
    fill: 0x1f8a70,
    hover: 0x3eb489,
    down: 0x0f5c4c,
    dis: 0xb8c9c1,
    stroke: 0x0f5c4c,
    text: '#fff8ef',
    textDis: '#f0f4f2',
  },
  secondary: {
    fill: 0xfff8ef,
    hover: 0xfff0d8,
    down: 0xf2c57c,
    dis: 0xe2e8e5,
    stroke: 0x1f8a70,
    text: '#1a2e28',
    textDis: '#5a7268',
  },
  ghost: {
    fill: 0xf0f7f4,
    hover: 0xe4f2ec,
    down: 0xd4ebe3,
    dis: 0xe2e8e5,
    stroke: 0xa8cfc0,
    text: '#1a2e28',
    textDis: '#5a7268',
  },
  danger: {
    fill: 0xe85d4c,
    hover: 0xf08a7d,
    down: 0xc44a3c,
    dis: 0xb8c9c1,
    stroke: 0xc44a3c,
    text: '#fff8ef',
    textDis: '#f0f4f2',
  },
};

export class UiButton {
  readonly root: Phaser.GameObjects.Container;
  private bg: Phaser.GameObjects.Graphics;
  private label: Phaser.GameObjects.Text;
  private hit: Phaser.GameObjects.Rectangle;
  private w: number;
  private h: number;
  private variant: ButtonVariant;
  private _selected: boolean;
  private _disabled: boolean;
  private pressed = false;
  private hovered = false;
  private onClick?: () => void;

  constructor(scene: Phaser.Scene, opts: ButtonOpts) {
    this.w = opts.width ?? 220;
    this.h = opts.height ?? 48;
    this.variant = opts.variant ?? 'primary';
    this._selected = !!opts.selected;
    this._disabled = !!opts.disabled;
    this.onClick = opts.onClick;
    this.root = scene.add.container(opts.x, opts.y).setDepth(opts.depth ?? Theme.depth.hud);
    this.bg = scene.add.graphics();
    this.hit = scene.add.rectangle(0, 0, this.w, this.h, 0xffffff, 0.001).setInteractive({ useHandCursor: true });
    this.label = scene.add.text(0, 0, opts.label, displayStyle(18, V[this.variant].text)).setOrigin(0.5);
    this.root.add([this.bg, this.hit, this.label]);
    this.paint();
    this.hit.on('pointerover', () => {
      if (this._disabled) return;
      this.hovered = true;
      this.root.setScale(1.03);
      this.paint();
    });
    this.hit.on('pointerout', () => {
      this.hovered = false;
      this.pressed = false;
      this.root.setScale(1);
      this.paint();
    });
    this.hit.on('pointerdown', () => {
      if (this._disabled) return;
      this.pressed = true;
      this.root.setScale(0.97);
      this.paint();
    });
    this.hit.on('pointerup', () => {
      if (this._disabled) return;
      const was = this.pressed;
      this.pressed = false;
      this.root.setScale(this.hovered ? 1.03 : 1);
      this.paint();
      if (was) this.onClick?.();
    });
    this.applyInteractive();
  }

  setLabel(t: string): void {
    this.label.setText(t);
  }

  setSelected(v: boolean): void {
    this._selected = v;
    this.paint();
  }

  get selected(): boolean {
    return this._selected;
  }

  setDisabled(v: boolean): void {
    this._disabled = v;
    this.applyInteractive();
    this.paint();
  }

  destroy(): void {
    this.root.destroy(true);
  }

  private applyInteractive(): void {
    if (this._disabled) this.hit.disableInteractive();
    else this.hit.setInteractive({ useHandCursor: true });
  }

  private paint(): void {
    const p = V[this.variant];
    let fill = p.fill;
    if (this._disabled) fill = p.dis;
    else if (this.pressed) fill = p.down;
    else if (this.hovered) fill = p.hover;
    const stroke = this._selected ? 0xe8a54b : p.stroke;
    const sw = this._selected ? 3.5 : 2;
    this.bg.clear();
    this.bg.fillStyle(fill, 1);
    this.bg.fillRoundedRect(-this.w / 2, -this.h / 2, this.w, this.h, Theme.radius.md);
    this.bg.lineStyle(sw, stroke, this._disabled ? 0.35 : 0.95);
    this.bg.strokeRoundedRect(-this.w / 2, -this.h / 2, this.w, this.h, Theme.radius.md);
    this.label.setColor(this._disabled ? p.textDis : p.text);
  }
}
