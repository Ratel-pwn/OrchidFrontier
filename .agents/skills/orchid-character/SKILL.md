---
name: orchid-character
description: 制作或复核《幽兰边境》默翎角色。按任务区分静态雕塑与入游模型，处理原画还原、头脸、头发、全身比例、手脚、服装、配饰及出包验收。
---

# 二次元角色制作

先定位含 `tools/atelier/pipeline.py`、`art/moling/brief.json` 和 `package.json` 的 OrchidFrontier 工程。优先使用当前项目，Windows 本机副本位于 `E:/Projects/WebGame/OrchidFrontier`。在工程根目录运行命令。读取 `docs/角色制作流程.md` 和当前任务对应的 `.agents/skills/orchid-*/SKILL.md`。

- 静态雕塑、相似度、眼睑、颅顶、肩背、手脚、鞋靴与衣饰修形，优先读取 `orchid-sculpt` 的静态部分和 `docs/静态精雕.md`。有成品时先用 `npm run character:review` 核对资料，再看原画及同机位对照。用户只要求评价时不改模型。
- 每轮先看全身正侧背，再看局部和俯视。发现穿插、悬空、比例或轮廓偏差时，回到对应几何和材质修改，重出同角度图，再核对相邻部位。验证命令只能确认资料和测量值，造型以实际看图为准。静态阶段保留 Retouch 修形和基准模型，不改 `public/actors` 和动画。
- 只交付、整理版本或查验成品时使用 `orchid-verify` 对应部分，避免为检查而覆盖角色源文件。
- 需要全流程时依次读取 `orchid-reference`、`orchid-sculpt`、`orchid-outfit`、`orchid-npr`、`orchid-motion`、`orchid-verify`。按其规则审阅资产并进行修改。上游示例及依赖按 `docs/技能选型.md` 取舍，项目命令负责实际执行。
- 新环境缺依赖时先运行 `npm run character:setup`。查明用户手改源文件。保留控制网格、整模与游戏内另存的有效修改，避免用程序默认值覆盖艺术家版本。
- 游戏版以 `release/Moling-Sculpt.glb`、面部控制网格与 Retouch 为输入。先运行 `npm run character:review`。修改身体、服装、发型等静态分件后按静态流程重建，再执行 `npm run character -- all`。核对 `output/atelier/run.json` 每一项与两档 `sculptSha256`，查看原画对照、全身、脸部、动作和战斗。未使用 `--redesign` 时流程读取可编辑控制文件。仅在明确要重建控制网格并有备份时运行 `python tools/atelier/pipeline.py all --redesign`。
- 用户只要求单步时按关联技能运行最小命令。修改上游几何或骨架后复验两档和动态灯光。若只要求评估，检查已有资料，避免无故重建。
- 当前打通的角色是默翎。新角色先建立独立资产目录、设计约束、骨架和预算，再扩展脚本与测试选择器。不要把改名的默翎当成新角色。
- 给出可打开的整模、运行时角色、画面与报告位置，明确区分设定稿、浏览器实拍、骨骼运动和物理模拟。交付可玩包时执行 `pwsh -NoProfile -File desktop/build.ps1 -Verify`。
