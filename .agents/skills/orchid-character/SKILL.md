---
name: orchid-character
description: 串联原画、Blender 建模、Forma 饰件、卡通渲染、表情绑定及游戏验收。适用于《幽兰边境》默翎、OrchidFrontier 的角色制作、复建或整体验证。
---

# 二次元角色制作

先定位含 `tools/atelier/pipeline.py`、`art/moling/brief.json` 和 `package.json` 的 OrchidFrontier 工程。优先使用当前项目，Windows 本机副本位于 `E:/Projects/WebGame/OrchidFrontier`。在工程根目录运行命令。读取 `docs/角色制作流程.md` 和当前任务对应的 `.agents/skills/orchid-*/SKILL.md`。

- 静态雕塑、脸型修正、原画相似度或造型精雕走 `orchid-sculpt` 的静态流程。先读 `docs/静态精雕.md`，每轮完成后实际打开原画和同角度实拍并排检查正面、斜侧、侧面及去发灰模。用 `npm run character:still` 重建，保留 `Retouch` 形态键及前次成果。静态阶段不改游戏模型和动画。
- 需要全流程时依次读取 `orchid-reference`、`orchid-sculpt`、`orchid-outfit`、`orchid-npr`、`orchid-motion`、`orchid-verify`。按其规则审阅资产并进行修改。上游示例及依赖按 `docs/技能选型.md` 取舍，项目命令负责实际执行。
- 新环境缺依赖时先运行 `npm run character:setup`。查明用户手改源文件。保留控制网格、整模与游戏内另存的有效修改，避免用程序默认值覆盖艺术家版本。
- 有现成设定及控制网格时运行 `npm run character -- all`，检查 `output/atelier/run.json` 的每一项，再实际查看六组图。未使用 `--redesign` 时流程读取可编辑控制文件。仅在明确要重建控制网格并有备份时运行 `python tools/atelier/pipeline.py all --redesign`。
- 用户只要求单步时按关联技能运行最小命令。修改上游几何或骨架后复验两档和动态灯光。若只要求评估，检查已有资料，避免无故重建。
- 当前打通的角色是默翎。新角色先建立独立资产目录、设计约束、骨架和预算，再扩展脚本与测试选择器。不要把改名的默翎当成新角色。
- 给出可打开的整模、运行时角色、画面与报告位置，明确区分设定稿、浏览器实拍、骨骼运动和物理模拟。交付可玩包时执行 `pwsh -NoProfile -File desktop/build.ps1 -Verify`。
