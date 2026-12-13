---
name: orchid-sculpt
description: 对照原画精雕默翎静态全身、杏眼、颅顶、发束、耳饰、服装、手和鞋靴，回写 Blender 修形并多视角复核。也适用于游戏版头脸与发束建模。
---

# 全身静态精雕与头脸建模

## 静态精雕与原画对照

先读 `docs/静态精雕.md`。打开 `art/moling/expressions.png` 和 `art/moling/turnaround.png`。已有交付版先执行 `npm run character:review`，查看 `output/still` 对照图。核验失败先区分待保留的艺术家改稿、过期图片与真实造型偏差。仅评价时说明可见差异和资料缺口，不重建。

### 定位与回写

- 对齐正侧背站姿、地面和身高，再按瞳距和眼线看面部。锁定机位、光线及 `art/moling/still/previous.glb`，试雕期间不滚动替换。原画缺视角时以两轮模型相同角度比较，并标明推断。换角色时重设原画裁区、站姿、机位和阈值。
- 在 `release/Moling-Sculpt.blend` 的独立工作副本上雕刻 `Retouch` 形态键，保留拓扑与对象名。另存后执行 `python tools/still/build.py --capture "工作稿路径.blend"`。改源参数或网格程序后执行 `npm run character:still`。静态修形保持 `public/actors` 和动画不变。

### 每轮看图与返修

| 对照图 | 观察和修正 |
| --- | --- |
| `lineup`、`costume`、`waist` | 先看全身正侧背的肩、胯、膝与踝，再放大立领、袖口、披肩、腰链、刺绣和裙摆。检查正背纹样延续和转身后的穿插。 |
| `boots`、`shoes`、`hands` | 用全身统一比例核对鞋尖到后缘的侧面投影、前掌、足弓、靴筒、鞋跟与两脚着地。鞋长偏大分段改鞋楦，保持脚踝位置。手看虎口、指节、指尖和腕口。 |
| `front`、`likeness`、`jaw` | 分别看正面、斜侧、侧面和裸脸。区分颞侧、下颌与头发带来的宽度。检查颏底长度、脸颊收窄速度与鼻唇侧面。 |
| `crown` | 正俯视和斜俯视先看裸头，再看发型。先修前额到枕部的截面变化，再修发片分缝、转面、厚度和成片高光。默翎原画没有俯视图。 |
| `eyes`、`garnet` | 杏眼下睑由近水平段经短弧逐渐上挑。分别检查切线方向和过渡宽度，避免尖角或整段匀弧。耳饰对照单件图，再开关头发，检查两侧耳钩穿过耳垂、发束避开挂链。 |

图名均为 `output/still/` 下的 PNG。按本轮偏差回到指南所列源文件修正，重新出图并复查全身、关联部件和此前已修的部位。发现仍可修正的偏差就继续。需要工程包时用 `npm run character:pack`，带回写时直接给 Python 命令追加 `--pack`，完成后再看最终图片和可转动对照页。若构建被拦截，查看日志给出的 `history/<时间>/draft` 及本轮测量，保留工作稿，修正后重跑。程序通过不能判定神态相似度。

## 游戏版双档模型

读取 `tools/skills-market/arjun988/` 下 character-artist、anime-style 和 hair-groom 的 SKILL.md 及 facial-topology.md。对照 `art/moling/expressions.png` 检查颏线、鼻唇关系和上下睑。先打开 `art/moling/controls.blend`，在 `SM_Moling_Face` 的 `Jaw line`、`Malar plane`、`Profile` 形态键上修形。保留顶点顺序及数量。`tools/actors/portrait.py` 定义基础轮廓，`atelier.py` 将两档网格与五官深度关联。改动时检查 `expression.py` 的选区与 `src/npr/faceMap.ts` 的毫米坐标。

在 `art/moling/controls.blend` 的 COL_Hair_Moling 内调整轮廓。保留 Flow UV、orchid_role、motion、value、细分修改器。按发根、发脊、转折、渐细发尾布线，检查分缝露底和侧发遮眼。制作用米和 Z 向上，导出桥在 `tools/atelier/design.py` 中转换为毫米、Y 向上、正面 +Z。

执行 `npm run character -- sculpt` 检查两档位置、法线和索引。执行 `npm run character -- outfit` 生成两档 GLB，再运行 `node tools/actors/render.mjs moling-hd main,face,rear,blink`。打开 `tools/actors/proof` 的对应图，检查三视图、偏侧刘海、闭眼与后颈。执行 `npm run character:edit-test` 实测下颌编辑，检查两档适配与饰件位置。控制网格之外的眼、唇、辫子及部分后发由生成器构造，修改整模不会反写这些源文件。
