import Phaser from 'phaser';
import { Theme } from '../ui/theme';
import { audioBus } from '../utils/audio';
export class MenuScene extends Phaser.Scene {
  private title!: Phaser.GameObjects.Text;
  private subtitle!: Phaser.GameObjects.Text;
  private description!: Phaser.GameObjects.Text;
  private controls!: Phaser.GameObjects.Text;
  private button!: Phaser.GameObjects.Rectangle;
  private buttonLabel!: Phaser.GameObjects.Text;

  constructor() { super('Menu'); }
  create(): void {
    this.cameras.main.setBackgroundColor(Theme.bgDeep);
    const touch = this.sys.game.device.input.touch || 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    const controlsText = touch
      ? '手机：左侧拖动移动 · 右侧拖动瞄准/蓄力射箭 · 双击左摇杆冲刺。主动技能尚未接入。'
      : '键盘：WASD/方向键移动 · 鼠标瞄准 · 按住左键蓄力，松开射箭 · Shift 冲刺。';
    this.title = this.add.text(0, 0, 'Windmark Arena', { fontFamily: 'Georgia, "Songti SC", serif', color: Theme.accentWarm }).setOrigin(0.5).setShadow(0,3,'#000',6);
    this.subtitle = this.add.text(0, 0, '草丛潜行 · 安全区收缩 · 战场事件', { fontFamily: 'Georgia, "Songti SC", serif', color: Theme.textMuted }).setOrigin(0.5);
    this.description = this.add.text(0, 0, '躲避敌人、收集补给、选择升级，在逐渐收缩的安全区里尽可能生存。', {
      fontFamily: 'Georgia, "Songti SC", serif', color: Theme.text, align: 'center',
    }).setOrigin(0.5);
    this.controls = this.add.text(0, 0, controlsText, {
      fontFamily: 'Georgia, "Songti SC", serif', color: Theme.textMuted, align: 'center',
    }).setOrigin(0.5);
    this.button = this.add.rectangle(0, 0, 240, 56, Theme.panel, 0.95).setStrokeStyle(2, Theme.stroke, 0.85).setInteractive({ useHandCursor: true });
    this.buttonLabel = this.add.text(0, 0, '进入竞技场', { fontFamily: 'Georgia, "Songti SC", serif', color: Theme.text }).setOrigin(0.5);
    const start = () => { audioBus.unlock(); audioBus.play('ui'); this.scene.start('Arena'); };
    this.button.on('pointerup', start); this.buttonLabel.setInteractive({ useHandCursor: true }).on('pointerup', start);
    this.input.keyboard?.once('keydown-ENTER', start); this.input.keyboard?.once('keydown-SPACE', start);
    this.layout(this.scale.width, this.scale.height);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.onResize, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.onResize, this));
  }

  private onResize(gameSize: Phaser.Structs.Size): void {
    this.layout(gameSize.width, gameSize.height);
  }

  private layout(w: number, h: number): void {
    const compact = w < 560 || h < 460;
    const titleSize = compact ? Math.min(40, Math.max(28, w * 0.1)) : 42;
    const titleY = h * (compact ? 0.2 : 0.28);
    const sideMargin = Math.min(32, Math.max(20, w * 0.07));
    this.title.setPosition(w / 2, titleY).setFontSize(titleSize);
    this.subtitle.setPosition(w / 2, titleY + titleSize * 1.25).setFontSize(compact ? 14 : 16);
    this.description.setPosition(w / 2, h * (compact ? 0.38 : 0.43))
      .setFontSize(compact ? 14 : 14)
      .setWordWrapWidth(Math.max(220, w - sideMargin * 2));
    this.description.setText(compact
      ? '躲避敌人、收集补给、选择升级，\n在逐渐收缩的安全区里尽可能生存。'
      : '躲避敌人、收集补给、选择升级，在逐渐收缩的安全区里尽可能生存。');
    this.controls.setPosition(w / 2, h * (compact ? 0.5 : 0.51))
      .setFontSize(compact ? 12 : 13)
      .setWordWrapWidth(Math.max(220, w - sideMargin * 2));
    const buttonY = h * (compact ? 0.66 : 0.64);
    this.button.setPosition(w / 2, buttonY);
    this.buttonLabel.setPosition(w / 2, buttonY).setFontSize(compact ? 20 : 22);
  }
}
