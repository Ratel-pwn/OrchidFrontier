---
name: orchid-outfit
description: 从精雕分件构建默翎的服装、飘带、手套、Forma 配件和带绑定的双档游戏模型。
---

# 服装、配饰与装配

先查 `tools/skills-market/arjun988/cloth-sim/SKILL.md` 和 `node_modules/forma-3d/SKILL.md`。确认 `release/Moling-Sculpt.glb` 与静态对照资料配套，保留手工修形。旧控制文件中的侧裙仅用于查看早期布料试做。

1. 服装、披肩、绣线、腰饰、手套和靴子在 `tools/still` 制作。按 `docs/静态精雕.md` 回写修形或重建，先检查静态模型。用 `tools/actors/forma.mjs` 改镂空部件，运行 `npm run forma` 检查整体方向、孔数和连通，再检查 `tools/still/sash.py` 的瓶身与花笼。改了静态配件要重建静态分件后再装配。
2. `tools/actors/reduce.mjs` 保留原顶点编号，按层和材质分配两档面数。去重腰瓶时配套去掉相应链条，保留腰后两瓶和右手试剂。删减必须覆盖完整连通块，不能拼接不完整三角形。重排分件时更新 `live.py` 的绑定映射、`visage.py` 的形态键选区与拓扑断言。
3. 执行 `npm run character -- outfit` 和 `npm run character -- assemble`。检查两档与静态 GLB 的 SHA-256 对应关系及蒙皮、材质、图像和形态键。打开 `output/atelier/Moling.blend` 核对整模。控制集合默认隐藏。
4. 执行 `npm run character -- motion` 与 `npm run character -- shade`。查看 figure、costume、inspect、stride。逐一观察披肩与上臂、手掌与瓶底、前后裙与膝盖、后发与腰瓶在转身和迈步时的距离。局部问题分别回到静态分件、蒙皮或动画修改，重建后再看全身。
