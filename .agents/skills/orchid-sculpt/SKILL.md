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
| `waves`、`plait`、`drape`、`train` | 上排上轮，下排本轮。看编发交接处和花扣背托是否贴合，观察发束是否在转向时被截断，隐藏头发检查肩披、袖口与上衣是否穿插，再检查腰封、飘带、内衬和绣线。把手、裙摆及挂件放回全身检查。 |
| `fingers` | 看掌根到虎口的过渡和各指长短。分别从掌心、手背和侧面看两指间隙，结合 `hands` 校核原画姿势。 |
| `stance`、`elbow`、`knee`、`planes` | 以足底、身高和相同侧视机位对齐。先看颈根、胸廓、腰、骨盆和腕口的前后位置。对比上臂到前臂、大腿到小腿的连续截面，分辨骨点、肌腹和关节凹陷。灰模若没有转折，先改网格。再核对袖下、膝侧和靴口的阴影。原画裙片挡住的位置注明推断。 |
| `boots`、`shoes`、`hands` | 用全身统一比例核对鞋尖到后缘的侧面投影、前掌、足弓、靴筒、鞋跟与两脚着地。鞋长偏大分段改鞋楦，保持脚踝位置。手看虎口、指节、指尖和腕口。 |
| `front`、`likeness`、`jaw` | 分别看正面、斜侧、侧面和裸脸。区分颞侧、下颌与头发带来的宽度。检查颏底长度、脸颊收窄速度与鼻唇侧面。 |
| `crown` | 正俯视和斜俯视先看裸头，再看发型。先修前额到枕部的截面变化，再修发片分缝、转面、厚度和成片高光。默翎原画没有俯视图。 |
| `eyes`、`garnet` | 杏眼下睑由近水平段经短弧逐渐上挑。分别检查切线方向和过渡宽度，避免尖角或整段匀弧。耳饰对照单件图，再开关头发，检查两侧耳钩穿过耳垂、发束避开挂链。 |

改侧脸前将当次 `release/Moling-Sculpt.glb` 复制到工作目录，保留长期基准。每轮运行 `node tools/still/profile.mjs "改前副本路径.glb" "本轮路径.glb"`，打开 `output/still/profile-pair.png`、`profile-pair-detail.png` 和 `profile-pair-angles.png`。同机位依次核对分缝到眉弓的发束走向、额角露肤和眼睑遮挡、山根到鼻尖的斜率、鼻底与上唇的落差、下唇后收以及颏底弧度。按发片分别调整内外层和描线，检查细发是否悬空、遮眼或插进鼻梁。修改唇形须复核闭口、说话和惊讶时的唇线、内口与高光。数值检查在 `comparison.json` 的 `face_profile`，换原画后根据新的机位和比例重新定标。

修改 `hands.py` 的指节或 `silks.py` 的裙片、药瓶时，检查 `comparison.json` 的 `fit`。手套检查连通性、开边与五个高度的独立截面，玻璃检查外壁和附近布料、头发的采样间距。另转动模型核对瓶肩、链条与挂点。换姿势后重选测量高度，换瓶型后重设外壁算法。调整后发时先检查 `flow.py` 共用截面，再看 `cascade.py` 外层卷发在侧后方的交叠。

改动肘膝时查看 `comparison.json` 的 `body` 数据，在 `tools/still/anatomy.py` 调整轮廓和服装贴合，检查转折两侧邻近截面，运行 `tools/still/test_landmarks.py`。变更形体后复查袖边、腰带、蝴蝶结、腕饰和靴筒是否悬空或穿插。

图名均为 `output/still/` 下的 PNG。按本轮偏差回到指南所列源文件修正，重新出图并复查全身、关联部件和此前已修的部位。发现仍可修正的偏差就继续。需要工程包时用 `npm run character:pack`，带回写时直接给 Python 命令追加 `--pack`，完成后再看最终图片和可转动对照页。若构建被拦截，查看日志给出的 `history/<时间>/draft` 及本轮测量，保留工作稿，修正后重跑。程序通过不能判定神态相似度。

## 游戏版双档模型

先看 `tools/skills-market/arjun988/` 下 character-artist、anime-style 和 hair-groom 的 SKILL.md 及 facial-topology.md。对照 `art/moling/expressions.png` 检查颏线、颧面、鼻唇关系和上下眼睑。

1. 在 `art/moling/controls.blend` 的 `SM_Moling_Face` 上调整 Jaw line、Malar plane、Profile，保留顶点顺序。`npm run character -- sculpt` 会评估控制网格。`tools/actors/live.py` 用 `tools/still/likeness.py` 重新计算脸部并保留 Retouch，眼唇用 `visage.py` 驱动。大改顶点或眼唇位置要同步核对动作选区和 `src/npr/faceMap.ts` 的毫米坐标。
2. 游戏版头发、身体和服装读取 `release/Moling-Sculpt.glb`。改这些部位先按上文重建静态稿。动态版在 `tools/actors/fringe.py` 单独处理发缝、额前分束和辫上后发。俯视看颅顶弧度和分缝，斜看刘海是否断口或交叉，背面逆光查发片闪斑。旧控制集合中的发束和侧裙留作参考。
3. 执行 `npm run character -- outfit`、`npm run character -- shade`、`npm run character -- motion`。对比 `output/npr/verified` 下 likeness、figure、near、crown 与原画。再看 `output/motion` 的眨眼和五种表情。下睑外侧有短斜坡，过渡保有弧度。重复看动作中是否出现虹膜露白或眼线消失。
4. `npm run character:edit-test` 在副本实测下颌改动能否传到两档，检查饰件与发束稳定。完整交付按 orchid-verify 复查。
