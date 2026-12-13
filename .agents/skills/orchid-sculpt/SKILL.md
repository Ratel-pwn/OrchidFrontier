---
name: orchid-sculpt
description: 对照默翎原画修正静态雕像的颏线、脸颊、五官、发束或服装，回写 Blender 修形。也适用于游戏版头脸与发束建模。
---

# 头脸与发束建模

## 静态精雕与原画对照

用户要求静态雕塑、修脸、还原原画、精雕或评价相似度时，先读 `docs/静态精雕.md`。打开 `art/moling/expressions.png`、`turnaround.png` 和 `output/still/likeness.png`，从原画和上一轮模型确定改动的部位。保留艺术家版本及 `art/moling/still/adjust.npz`。用户只要评价时不用重建。

- 先对齐瞳距与眼线，在无发灰模上看下颌和鼻唇。修颊、颏、眉眼、发际、颞侧、后脑和衣装时分开检查。用 `release/Moling-Sculpt.blend` 的 Retouch 形态键雕刻，另存后执行 `npm run character:still -- --capture "工作稿路径.blend"`。若改的是源参数或网格程序，运行 `npm run character:still`。
- 每轮必须实际查看 `output/still/front.png`、`likeness.png`、`jaw.png`、`lineup.png`，并核实 `comparison.json`。正、斜侧、侧面逐一和原画对照，检查颏底长度、下颌弧线和脸颊宽度。转动模型核对可见穿插。发现问题继续修并重新成图。像素值用于定位差异，不能替代视觉判断。
- 头宽要同时看裸脸、颞侧、编发和头顶外轮廓。保持瞳距，避免通过收窄下颌纠正过宽的发型。检查头发正侧背的分缝、发束厚度、成片高光和散发根部。
- 每轮打开 `eyes.png`、`garnet.png`、`costume.png`。默翎下眼睑在虹膜外缘附近从近水平段转折上挑。对耳饰先看单件详图，再开关头发，从正侧检查耳垂、耳钩和发束的关系。核实两侧耳钩与耳垂相交。检查立领、肩披、袖口、花枝、腰结、裙片与露肤边缘，避免肩、胯部穿插。
- 每轮同时看 `crown.png`、`boots.png`、`shoes.png`、`hands.png`、`waist.png`。俯视和斜俯视先看裸头再看头发，分辨颅顶棱线、头发四角、顶部分缝与发束穿插。没有俯视原画时注明这是两轮模型对比。正侧背全身比对后再放大检查指尖、腕口、裙摆、靴筒、前掌、跟高、左右脚接触和离地情况。
- 杏眼外侧转折要在连续弧段上完成，核对起止斜率、过渡长度和相邻线段的方向变化。使用 `npm run character:still -- --pack` 重建，检查 `comparison.json` 及 `test_landmarks.py`。每次有造型偏差都要修正并看新实拍，测试通过后仍需对照原画。
- 用 `art/moling/still/previous.glb` 固定本轮起点，试雕期间不滚动覆盖。重新选定基准时先归档。换角色时重设坐标、原画裁区与阈值。
- 除非用户要求进入入游或动态阶段，静态精雕不改 `public/actors`，不执行下方双档游戏流程。交付时提供对照页和源模型，讲清仍需判断的差异。

## 游戏版双档模型

读取 `tools/skills-market/arjun988/` 下 character-artist、anime-style 和 hair-groom 的 SKILL.md 及 facial-topology.md。对照 `art/moling/expressions.png` 检查颏线、鼻唇关系和上下睑。先打开 `art/moling/controls.blend`，在 `SM_Moling_Face` 的 `Jaw line`、`Malar plane`、`Profile` 形态键上修形。保留顶点顺序及数量。`tools/actors/portrait.py` 定义基础轮廓，`atelier.py` 将两档网格与五官深度关联。改动时检查 `expression.py` 的选区与 `src/npr/faceMap.ts` 的毫米坐标。

在 `art/moling/controls.blend` 的 COL_Hair_Moling 内调整轮廓。保留 Flow UV、orchid_role、motion、value、细分修改器。按发根、发脊、转折、渐细发尾布线，检查分缝露底和侧发遮眼。制作用米和 Z 向上，导出桥在 `tools/atelier/design.py` 中转换为毫米、Y 向上、正面 +Z。

执行 `npm run character -- sculpt` 检查两档位置、法线和索引。执行 `npm run character -- outfit` 生成两档 GLB，再运行 `node tools/actors/render.mjs moling-hd main,face,rear,blink`。打开 `tools/actors/proof` 的对应图，检查三视图、偏侧刘海、闭眼与后颈。执行 `npm run character:edit-test` 实测下颌编辑，检查两档适配与饰件位置。控制网格之外的眼、唇、辫子及部分后发由生成器构造，修改整模不会反写这些源文件。
