---
name: orchid-npr
description: 处理《幽兰边境》角色的 Three.js 面部 SDF 阴影、发丝高光、材质和描边，复验动态光照。
---

# 角色卡通光照

阅读 `tools/skills-market/CloudAI-X/threejs-shaders/SKILL.md` 和 `tools/skills-market/arjun988/anime-style/references/cel-shader-setup.md`。工程的实际接入点为 `src/cast.ts`、`src/npr/index.ts` 和 `outline.ts`。保留蒙皮、变形、色彩转换及独立 shader 程序缓存键。

按眉弓、眼窝、两颊、唇下与下颌在 `faceMap.ts` 调整四个角度的带符号距离。检查横向光源改变时边缘移动方向与明暗过渡。换发型时连同额头遮蔽范围、发丝高光一起看。

运行 `npm run character -- shade`。查看 `output/npr/verified` 的 sun、head、portrait、near、body、field、pose、costume 与 results.json。灯反向需使两颊亮度主次互换，固定灯转头也要有响应。检查 WebGL 编译错误、脸部脏阴影、睫毛描边、后发逆光和衣料反光。
