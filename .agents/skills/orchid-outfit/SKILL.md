---
name: orchid-outfit
description: 用 Blender 制作裙摆并通过 Forma 构建镂空金属、簪饰与瓶身，组装默翎的 GLB 和完整 Blender 角色。
---

# 服装、配饰与装配

先查 `tools/skills-market/arjun988/cloth-sim/SKILL.md` 和 `node_modules/forma-3d/SKILL.md`。若改侧裙，从 `art/moling/controls.blend` 的 COL_Silk_Moling、PIN_Cloth 和 Drape 形态键入手。需要重新模拟时在独立副本重建 Cloth 与约束，保持腰部固定、下摆渐松，复查与后裙和腿的距离。其余服装由 `tools/actors/couture.py` 控制。

1. 毫米制的硬件在 `tools/actors/forma.mjs` 按外轮廓、内孔与厚度制作。单件改动先运行 `npm run forma`，检查 `output/forma/report.json` 的连通、方向、孔数及退化面，再按 `jeweler.py` 的绑定空间落位。
2. 执行 `npm run character -- outfit` 和 `npm run character -- assemble`。前者生成、校验并更新两档 GLB，后者复读完整工程检查蒙皮、形态键和贴图。用 `output/atelier/Moling.blend` 检查控制网格与可见网格，控制集合默认隐藏。
3. 运行 `node tools/actors/render.mjs moling-hd main,pose,run,rear`。逐图看手掌托瓶、抬臂袖口、前后裙层次以及跑步时的腿部穿插。不要用单件水密性代替整装检查。
