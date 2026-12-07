# Windmark Arena

**俯视角弓箭生存竞技场浏览器原型**，使用 Phaser 3 与 TypeScript。玩家在自动生成的战场中躲避敌人、蓄力射箭、拾取补给并选择升级；安全区会逐渐缩小。

> 当前是可玩的单人核心循环原型，不是完整游戏。角色选择、主动技能、设置菜单、成就/每日挑战和进度存档尚未接入主流程；细节见下方“当前范围”。

## 当前可玩的内容

- 俯视角单人弓箭战斗，对抗行为各异的敌人；敌人类型、数量和射击节奏会随生存时间变化。
- 草丛潜行、减速水域、加速/治疗区域、可破坏补给箱和安全区收缩。
- 击败敌人获得经验，升级时从三项随机被动强化中选择。
- 桌面键鼠和手机双摇杆输入；桌面按 Shift 或手机快速双击左侧移动区冲刺。
- 战场事件、补给掉落和小地图敌人提示。

战场由代码生成，游戏没有外部图片、字体或音频素材文件。音效由浏览器 Web Audio 合成。

## 快速开始

需要 Node.js 20 或更新版本。

```bash
npm install
npm run dev
```

在浏览器打开 Vite 输出的本地地址（默认 `http://localhost:5174/`），然后选择“进入竞技场”。

```bash
npm run check     # TypeScript 检查
npm run build     # 检查并生成 dist/
npm run preview   # 本地预览生产构建
```

可将 `dist/` 部署到任意静态文件主机；本仓库当前只发布源码，尚未配置在线试玩网站。

## 操作

| 平台 | 操作 |
| --- | --- |
| 桌面 | WASD 或方向键移动；鼠标瞄准；按住鼠标左键蓄力，松开射箭；Shift 冲刺 |
| 手机/平板 | 左半屏拖动移动；右半屏拖动瞄准并蓄力；快速双击左侧移动区冲刺 |

手机浏览器需要支持 Pointer Events 和 Canvas/WebGL。触控摇杆会在按下时出现。游戏没有联网账号或排行榜。

## 当前范围与缺口

- 目前主菜单只有进入战场入口，游戏循环使用默认弓手；没有角色选择和设置界面。
- 敌人原型已接入不同 AI 类型、动态难度、障碍回避和全局射击节流；这些规则尚未经过多人或长时对局平衡验收。
- `src/characters.ts`、`src/skills/`、`src/save.ts` 与 `src/ui/settingsStore.ts` 是尚未接到当前场景流程的开发模块。主动技能、皮肤、金币、成就、每日挑战和本机进度存档不能在当前版本中使用。
- 当前对局不上传或保存玩家数据；没有服务端、账号和多人模式。不要把这些未接入模块描述为已有用户功能。
- 暂停界面和完整对局平衡尚待实现/试玩。自动构建通过不等于完整玩法已验收。

## 故障排查

- 页面空白：更新浏览器并检查浏览器设置是否禁用了 Canvas/WebGL；再用 `npm run dev` 的本地地址打开，不要直接双击 `index.html`。
- 依赖安装失败：确认 Node.js 20+ 与 npm 可访问 npm registry，然后重试 `npm install`。
- 手机摇杆不响应：确认打开的是浏览器页面而不是文件预览，允许触屏事件，并重新载入页面。
- 浏览器卡顿或首次加载较慢：生产构建包含 Phaser 引擎，当前压缩后约 357 KB；较旧设备可能需要更长加载时间。

## 维护与反馈

- 更新记录：[CHANGELOG.md](CHANGELOG.md)
- 参考项目：[DESIGN_REFERENCES.md](DESIGN_REFERENCES.md)
- 许可证范围：[LICENSE-SCOPE.md](LICENSE-SCOPE.md)
- 问题反馈：[GitHub Issues](https://github.com/michalflowers245-alt/windmark-arena/issues)。请提供浏览器/系统版本、设备类型和可复现步骤，不要附带账号或个人数据。
- 贡献前请阅读 [CONTRIBUTING.md](CONTRIBUTING.md)，并运行 `npm run check` 与 `npm run build`。

## License

原创代码和文档使用 MIT License。依赖遵循各自许可证，详见 [LICENSE-SCOPE.md](LICENSE-SCOPE.md)。
