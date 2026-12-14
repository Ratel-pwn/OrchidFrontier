---
name: orchid-verify
description: 核验默翎的静态整模、原画对照与工程包，或复验《幽兰边境》游戏模型、WebGL、Windows 离线包和版本清理。
---

# 角色交付与验收

## 静态精雕

- 先执行 `npm run character:review`。它只读核对原画、基准、修形、交付模型、对照页和对照图。失败时查首个不一致文件，区分有意改稿和混用旧文件。保留手工修改，按 `orchid-sculpt` 修正和复建，避免直接改摘要。回归命令为 `python tools/still/test_review.py -v`。
- 实际打开 `release/Moling-Sculpt.html` 和 `output/still` 的二十二张图。先看全身展示与原画对照，切换“只看模型”与“返回对照”，再从背发、肩袖、手指和裙摆的固定机位检查局部。核对 `comparison.json` 里 `fit` 的分指轮廓和瓶身采样间距。在身形、肘膝特写和关节灰模检查连续转面，再看全身和侧面的脚掌、鞋跟与轮廓，俯视切换裸头与带发，放大下睑、耳钩、手套和衣饰。程序通过后仍有可见偏差，回到源文件修正并复拍。只要求检查或整理时保留造型。
- 出工程包运行 `npm run character:pack`，确认本次日志包含 `Workshop CRC OK`。以 `release/Moling-Sculpt-SHA256SUMS.txt` 检查归档和交付文件。已要求推送时比对上游分支与本地提交，再从干净检出运行只读检查。只在要求清理时删除确认淘汰的发行物与自动备份。保留对照页所需的 `art/moling/still/previous.glb`、当前两套交付和独立手改稿。

## 游戏入游与验收

读取 `tools/skills-market/cesartevisual/threejs-testing/SKILL.md`、`tools/skills-market/CloudAI-X/threejs-performance/SKILL.md` 和 `docs/工程与发布.md`。若缺少 `output/forma/corolla.forma` 先执行 `npm run forma`。独立验证命令为 `npm run character -- verify`。若修改过上游，执行 `npm run character -- all`。

1. 核对两档运行时文件中 sculptSha256 与静态 GLB 的摘要一致，检查技能与许可文件摘要、配件三孔、两档 GLB 的形态键和 glTF 验证、三角形与文件大小预算。用 `output/market/probe.json` 核对独立角色，用 `output/playwright/results.json` 查看整场数据。分清实际硬件和浏览器后端。
2. 打开 `tools/actors/proof/moling-hd-main.png`、`output/playwright/face.jpg`、back、vial、academy 和战斗镜头。与设定图对照，标出仍需美术处理的位置。核对 UI 与动作，游戏截图与转面图分别标记。
3. 用户要求发行物时运行 `pwsh -NoProfile -File desktop/build.ps1 -Verify`，检查退出状态与临时目录下的 Orchid.Verify/play.png，比较 Game/actors、dist/actors、public/actors 的 SHA-256。未实测设备不要推断帧率，未确认素材授权不要对外发布。
4. 需要可编辑工程包时执行 `npm run character:edit-test`、`npm run character:gallery`、`npm run reel`。核对画册的「脸部对照」「身形对照」里原稿与游戏画面配对无裁切。检查举瓶时表情、动作及出战片段。把 WebView2 验证截图复制到 `output/atelier/windows.png`，再执行 `python tools/atelier/package.py`。从解压副本运行 `npm run character:review`，检查整模、两档角色与交付清单。
