import Phaser from 'phaser';
import { SkillDef } from '../config';

export function formatTime(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

export class HUD {
  private root: Phaser.GameObjects.Container;
  private hpText: Phaser.GameObjects.Text;
  private xpBg: Phaser.GameObjects.Rectangle;
  private xpBar: Phaser.GameObjects.Rectangle;
  private levelText: Phaser.GameObjects.Text;
  private killText: Phaser.GameObjects.Text;
  private timeText: Phaser.GameObjects.Text;
  private tipText: Phaser.GameObjects.Text;
  private announceText: Phaser.GameObjects.Text;

  constructor(scene: Phaser.Scene) {
    this.root = scene.add.container(0, 0).setScrollFactor(0).setDepth(100);
    this.hpText = scene.add.text(0, 0, '生命 100/100', { fontFamily: 'Georgia, "Songti SC", serif', color: '#d8f5e4' }).setShadow(0, 1, '#000', 3);
    this.xpBg = scene.add.rectangle(0, 0, 180, 10, 0x0a1a12, 0.75).setOrigin(0, 0.5);
    this.xpBar = scene.add.rectangle(0, 0, 180, 10, 0x7ad4a8, 0.95).setOrigin(0, 0.5);
    this.levelText = scene.add.text(0, 0, '等级 1', { fontFamily: 'Georgia, "Songti SC", serif', color: '#f0e6c8' }).setShadow(0, 1, '#000', 3);
    this.killText = scene.add.text(0, 0, '击杀 0', { fontFamily: 'Georgia, "Songti SC", serif', color: '#c9d9cf' }).setShadow(0, 1, '#000', 3);
    this.timeText = scene.add.text(0, 0, '00:00', { fontFamily: 'Georgia, "Songti SC", serif', color: '#f4e285' }).setOrigin(1, 0).setShadow(0, 1, '#000', 3);
    this.tipText = scene.add.text(0, 0, '', { fontFamily: 'Georgia, "Songti SC", serif', color: '#9eb5a6', align: 'center' }).setOrigin(0.5, 1).setShadow(0, 1, '#000', 3);
    this.announceText = scene.add.text(0, 0, '', { fontFamily: 'Georgia, "Songti SC", serif', color: '#f4e285' }).setOrigin(0.5).setAlpha(0).setShadow(0, 2, '#000', 4);
    this.root.add([this.hpText, this.xpBg, this.xpBar, this.levelText, this.killText, this.timeText, this.tipText, this.announceText]);
    this.layout(scene.scale.width, scene.scale.height);
  }

  setTip(text: string): void { this.tipText.setText(text); }
  announce(msg: string): void {
    this.announceText.setText(msg).setAlpha(1);
    this.announceText.scene.tweens.add({ targets: this.announceText, alpha: 0, delay: 1800, duration: 500 });
  }

  update(hp: number, maxHp: number, xp: number, xpMax: number, level: number, kills: number, elapsedMs: number): void {
    const w = this.hpText.scene.scale.width, h = this.hpText.scene.scale.height;
    this.layout(w, h);
    this.hpText.setText(`生命 ${Math.ceil(hp)}/${maxHp}`);
    this.xpBar.width = this.xpBg.width * Phaser.Math.Clamp(xp / Math.max(1, xpMax), 0, 1);
    this.levelText.setText(`等级 ${level}`);
    this.killText.setText(`击杀 ${kills}`);
    this.timeText.setText(formatTime(elapsedMs));
  }

  private layout(w: number, h: number): void {
    const compact = w < 560;
    const pad = compact ? 10 : 14;
    const xpWidth = compact ? Math.max(88, Math.min(120, w * 0.34)) : 180;
    this.hpText.setPosition(pad, pad).setFontSize(compact ? 13 : 16);
    this.xpBg.setPosition(pad, pad + 30).setSize(xpWidth, 10);
    this.xpBar.setPosition(pad, pad + 30);
    this.levelText.setPosition(pad + xpWidth + 10, pad + 24).setFontSize(compact ? 13 : 15);
    this.killText.setPosition(pad, pad + 48).setFontSize(compact ? 12 : 14);
    this.timeText.setPosition(w - pad, compact ? 156 : pad).setFontSize(compact ? 14 : 18);
    this.tipText.setPosition(w / 2, h - (compact ? 10 : 18))
      .setFontSize(compact ? 11 : 13)
      .setWordWrapWidth(Math.max(220, w - pad * 2));
    this.announceText.setPosition(w / 2, compact ? 166 : 72).setFontSize(compact ? 17 : 20);
  }

  destroy(): void { this.root.destroy(true); }
}

export class UpgradePanel {
  private overlay: Phaser.GameObjects.Container;
  private currentSkills: SkillDef[] = [];
  private onPickCb: ((skill: SkillDef) => void) | null = null;
  constructor(private scene: Phaser.Scene) {
    this.overlay = scene.add.container(0, 0).setScrollFactor(0).setDepth(200).setVisible(false);
  }
  getSkills(): SkillDef[] { return this.currentSkills; }
  getPicks(): SkillDef[] { return this.currentSkills; }
  pickIndex(index: number): boolean {
    if (!this.overlay.visible || !this.onPickCb) return false;
    const skill = this.currentSkills[index];
    if (!skill) return false;
    const cb = this.onPickCb; this.hide(); cb(skill); return true;
  }
  show(skills: SkillDef[], onPick: (skill: SkillDef) => void): void {
    this.overlay.removeAll(true); this.currentSkills = skills; this.onPickCb = onPick;
    const w = this.scene.scale.width, h = this.scene.scale.height;
    const dim = this.scene.add.rectangle(w / 2, h / 2, w, h, 0x06140c, 0.72).setInteractive();
    const title = this.scene.add.text(w / 2, h * 0.18, '晋阶 · 择一强化', { fontFamily: 'Georgia, "Songti SC", serif', fontSize: '28px', color: '#f4e285' }).setOrigin(0.5).setShadow(0, 2, '#000', 4);
    this.overlay.add([dim, title]);
    const cardW = Math.min(240, w * 0.28), gap = 16;
    const total = skills.length * cardW + (skills.length - 1) * gap;
    const startX = w / 2 - total / 2 + cardW / 2;
    skills.forEach((skill, i) => {
      const cx = startX + i * (cardW + gap);
      const bg = this.scene.add.rectangle(0, 0, cardW, 160, 0x1a3326, 0.95).setStrokeStyle(2, 0x7ad4a8, 0.7).setInteractive({ useHandCursor: true });
      const name = this.scene.add.text(0, -42, skill.name, { fontFamily: 'Georgia, "Songti SC", serif', fontSize: '18px', color: '#f0e6c8', align: 'center', wordWrap: { width: cardW - 20 } }).setOrigin(0.5);
      const desc = this.scene.add.text(0, 10, skill.desc, { fontFamily: 'Georgia, "Songti SC", serif', fontSize: '14px', color: '#b8d4c4', align: 'center', wordWrap: { width: cardW - 24 } }).setOrigin(0.5);
      bg.on('pointerup', () => { this.hide(); onPick(skill); });
      this.overlay.add(this.scene.add.container(cx, h * 0.52, [bg, name, desc]));
    });
    this.overlay.setVisible(true);
  }
  hide(): void { this.overlay.setVisible(false); this.overlay.removeAll(true); this.onPickCb = null; }
  destroy(): void { this.overlay.destroy(true); }
}

export class GameOverPanel {
  private overlay: Phaser.GameObjects.Container;
  constructor(private scene: Phaser.Scene) {
    this.overlay = scene.add.container(0, 0).setScrollFactor(0).setDepth(220).setVisible(false);
  }
  show(opts: { elapsedMs: number; level: number; kills: number; goldEarned?: number; onRestart: () => void; onMenu?: () => void; }): void {
    this.overlay.removeAll(true);
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;
    const dim = this.scene.add.rectangle(w / 2, h / 2, w, h, 0x050e09, 0.8);
    const title = this.scene.add.text(w / 2, h * 0.22, '试炼结束', {
      fontFamily: 'Georgia, "Songti SC", serif', fontSize: '34px', color: '#e07a5f',
    }).setOrigin(0.5).setShadow(0, 2, '#000', 4);
    const nl = String.fromCharCode(10);
    const lines = [`存活 ${formatTime(opts.elapsedMs)}`, `等级 ${opts.level}`, `击杀 ${opts.kills}`];
    if (opts.goldEarned != null) lines.push(`获得金币 +${opts.goldEarned}`);
    const stats = this.scene.add.text(w / 2, h * 0.42, lines.join(nl), {
      fontFamily: 'Georgia, "Songti SC", serif', fontSize: '18px', color: '#d8f5e4', align: 'center', lineSpacing: 8,
    }).setOrigin(0.5);
    const restart = this.scene.add.rectangle(w / 2 - (opts.onMenu ? 110 : 0), h * 0.68, 180, 48, 0x3ecf8e, 1).setInteractive({ useHandCursor: true });
    const restartT = this.scene.add.text(restart.x, h * 0.68, '再来一局', {
      fontFamily: 'Georgia, "Songti SC", serif', fontSize: '18px', color: '#0d1a12',
    }).setOrigin(0.5);
    restart.on('pointerup', opts.onRestart);
    this.overlay.add([dim, title, stats, restart, restartT]);
    if (opts.onMenu) {
      const menu = this.scene.add.rectangle(w / 2 + 110, h * 0.68, 180, 48, 0x1a3326, 1).setStrokeStyle(2, 0x7ad4a8, 0.8).setInteractive({ useHandCursor: true });
      const menuT = this.scene.add.text(w / 2 + 110, h * 0.68, '回主菜单', {
        fontFamily: 'Georgia, "Songti SC", serif', fontSize: '18px', color: '#f0e6c8',
      }).setOrigin(0.5);
      menu.on('pointerup', opts.onMenu);
      this.overlay.add([menu, menuT]);
    }
    this.overlay.setVisible(true);
  }
  hide(): void { this.overlay.setVisible(false); this.overlay.removeAll(true); }
  destroy(): void { this.overlay.destroy(true); }
}

export class JoystickView {
  private moveBase: Phaser.GameObjects.Image; private moveKnob: Phaser.GameObjects.Image;
  private aimBase: Phaser.GameObjects.Image; private aimKnob: Phaser.GameObjects.Image;
  constructor(scene: Phaser.Scene) {
    this.moveBase = scene.add.image(0, 0, 'joy-base').setScrollFactor(0).setDepth(90).setAlpha(0);
    this.moveKnob = scene.add.image(0, 0, 'joy-knob').setScrollFactor(0).setDepth(91).setAlpha(0);
    this.aimBase = scene.add.image(0, 0, 'joy-base').setScrollFactor(0).setDepth(90).setAlpha(0);
    this.aimKnob = scene.add.image(0, 0, 'joy-knob').setScrollFactor(0).setDepth(91).setAlpha(0);
  }
  sync(move: { active: boolean; ox: number; oy: number; kx: number; ky: number }, aim: { active: boolean; ox: number; oy: number; kx: number; ky: number }): void {
    this.moveBase.setVisible(move.active).setAlpha(move.active ? 0.9 : 0).setPosition(move.ox, move.oy);
    this.moveKnob.setVisible(move.active).setAlpha(move.active ? 1 : 0).setPosition(move.kx, move.ky);
    this.aimBase.setVisible(aim.active).setAlpha(aim.active ? 0.9 : 0).setPosition(aim.ox, aim.oy);
    this.aimKnob.setVisible(aim.active).setAlpha(aim.active ? 1 : 0).setPosition(aim.kx, aim.ky);
  }
  destroy(): void { this.moveBase.destroy(); this.moveKnob.destroy(); this.aimBase.destroy(); this.aimKnob.destroy(); }
}
