---
name: orchid-motion
description: 校验默翎的骨架、GLB 面部形态键、眨眼、挂点、附加摆动与鉴赏时间轴。
---

# 绑定、表情与动态

先读 `tools/skills-market/arjun988/rigging/SKILL.md` 和 `tools/skills-market/CloudAI-X/threejs-animation/SKILL.md`。同时打开 `art/moling/expressions.png` 和转面稿。以下命令在项目根目录执行。

1. 动作共用接口在 `tools/actors/motion.py`。默翎单独在 `performance.py` 定义骨架、步态和举瓶动作，`live.py` 从精雕层和原顶点编号分配权重。编辑后先检查肩肘转轴、半角肘辅骨、掌腕旋转、双手指节、膝盖和靴底。静止时查鞋跟接地，跑步要区分蹬地、腾空、落地。若手移位，联查 `contact.py` 及瓶骨到掌骨的相对变换。
2. `visage.py` 为皮肤、眼唇和彩光三种材质写入五种情绪与口形和左右眨眼。修改眼唇拓扑时重新确认原始顶点区间。缩眼、眉峰和嘴角需随表情改变，闭眼时虹膜藏到睑后，睫毛保留粗细。举瓶时视线先转，眉眼再转为专注、惊讶和微笑。低语按音节开合，尚无音频同步。
3. `src/motion/actor.ts` 在采样前撤销上帧附加旋转，采样后按父子顺序更新 12 根摆动骨。只覆盖手动表情通道，保留原生眨眼曲线。检查暂停、跳时、换人、大时间步和移动瞄准。主裙由关键帧驱动，附加摆动不含布料碰撞。
4. 改几何、蒙皮和动作后执行 `npm run character -- outfit`、`npm run character -- assemble`，再执行 `npm run character -- motion` 与 `npm run character -- shade`。核对 `output/motion/motion.json` 两档各 180 帧及 `grip.json` 各动作 64 个时刻的瓶腹近似间隙。待机、跑动和查看试剂维持托举，瞄准时瓶子有意升起。瓶盖与花笼要额外看侧面。
5. 看 `output/motion` 的 expressions、gallery、blink、side、run 和 `output/npr/verified` 的 inspect、stride、moving。对照 `movingAimFrames` 的 192 帧跨循环测试。移动瞄准时上身保持瞄准的呼吸与眨眼周期，腿部保留当前跑步相位。肘部辅助骨必须与同侧手腕使用同一动作。对照同机位原画，实际播放面部特写和全身动作。对卡顿、穿插和表情突变分别复测切换前后。整套交付运行 `npm run character -- all`。按 `docs/角色制作流程.md` 用 Blender 执行 `tools/atelier/check_actions.py`。复读刚装配的 `output/atelier/Moling.blend` 或已打包的 `release/Moling-Atelier.blend`，检查 4 段动作各 101 帧采样中的瓶骨和面部权重。
