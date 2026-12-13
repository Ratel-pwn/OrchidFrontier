---
name: orchid-motion
description: 校验默翎的骨架、GLB 面部形态键、眨眼、挂点、附加摆动与鉴赏时间轴。
---

# 绑定、表情与动态

先读 `tools/skills-market/arjun988/rigging/SKILL.md` 和 `tools/skills-market/CloudAI-X/threejs-animation/SKILL.md`。维护 `tools/actors/motion.py` 的骨架、脚底接触和 Vial，修改 `expression.py` 后在 outfit 阶段重建两档。对脸部三个材质逐个检查五个稀疏增量和眼睑闭合。口形没有音频驱动。

`src/motion/actor.ts` 在采样前撤销上帧附加旋转，采样后按父子顺序解算发尾、耳坠与飘带。暂停、跳时、切换角色和大时间步应清除残余速度。`src/studio.ts` 和 `src/field.ts` 分别承担手动预览与战斗驱动。

运行 `npm run character -- motion`，读取 `output/motion/motion.json`，打开 expressions、gallery、blink、side、run 的 PNG。核对同一姿态下唇线与眉眼变化，不能仅检查形态键名称。记录饰件交叠、穿插与极限转角。弹簧跟随不含布料碰撞。
