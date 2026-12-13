---
name: orchid-verify
description: 复验《幽兰边境》的模型尺寸、glTF、WebGL、实际游戏和 Windows 离线包，定位角色性能或接入回归。
---

# 角色入游与验收

读取 `tools/skills-market/cesartevisual/threejs-testing/SKILL.md`、`tools/skills-market/CloudAI-X/threejs-performance/SKILL.md` 和 `docs/工程与发布.md`。若缺少 `output/forma/corolla.forma` 先执行 `npm run forma`。独立验证命令为 `npm run character -- verify`。若修改过上游，执行 `npm run character -- all`。

1. 检查技能与许可文件摘要、配件三孔、两档 GLB 的形态键和 glTF 验证、三角形与文件大小预算。用 `output/market/probe.json` 核对独立角色，用 `output/playwright/results.json` 查看整场数据。分清实际硬件和浏览器后端。
2. 打开 `tools/actors/proof/moling-hd-main.png`、`output/playwright/face.jpg`、back、vial、academy 和战斗镜头。与设定图对照，标出仍需美术处理的位置。核对 UI 与动作，游戏截图与转面图分别标记。
3. 用户要求发行物时运行 `pwsh -NoProfile -File desktop/build.ps1 -Verify`，检查退出状态与临时目录下的 Orchid.Verify/play.png，比较 Game/actors、dist/actors、public/actors 的 SHA-256。未实测设备不要推断帧率，未确认素材授权不要对外发布。
