---
name: orchid-reference
description: 为《幽兰边境》角色对齐原画、三视图、表情和配件位置。用于处理默翎的发色、脸型、左右不一致和图片交接。
---

# 角色设定与转面

读取 `art/moling/brief.json`、`docs/技能选型.md` 的转面方法及 `tools/skills-market/arjun988/character-artist/references/body-proportions.md`。打开三张图，先追踪封面上清楚可辨的特征，再补遮挡部分。新增图用 imagegen 以用户提供的原图为参考，不用透视插画直接量三维尺寸。

1. 正侧背同一姿势和地平线，足底、下巴、眼睛、发顶对齐。按角色自身左右标出分缝、簪叶、耳坠、蝴蝶扣与每个瓶子。分别核对正面和背面，发生矛盾写入 brief 的 design。
2. 用相同角度和光线准备中性、微笑、专注、低语、惊讶、忧心，标出眉尖、眼睑和唇角变化。图稿只作为建模和验收依据。
3. 运行 `npm run character -- reference`。它核对 PNG 完整性、分辨率与重复文件。实际打开转面及表情稿复核身份和轮廓。若换稿，更新 brief 的尺寸、设计规则和标记，保留旧稿。游戏版完成后在 `output/npr/verified` 打开 likeness、figure，对照原画检查发根、眼睑、侧脸、肩腰与鞋靴。换稿时调整 `tools/atelier/gallery.mjs` 中的原画取景范围，三个角度分别检查，确保手指和脚尖没有被裁掉。
