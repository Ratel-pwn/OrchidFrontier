---
name: orchid-npr
description: 处理《幽兰边境》角色的 Three.js 面部 SDF 阴影、发丝高光、材质和描边，复验动态光照。
---

# 角色卡通光照

阅读 `tools/skills-market/CloudAI-X/threejs-shaders/SKILL.md` 和 `tools/skills-market/arjun988/anime-style/references/cel-shader-setup.md`。工程的实际接入点为 `src/cast.ts`、`src/npr/index.ts` 和 `outline.ts`。保留蒙皮、变形、色彩转换及独立 shader 程序缓存键。

按眉弓、眼窝、两颊、唇下与下颌在 `faceMap.ts` 调整四个角度的带符号距离。检查横向光源改变时边缘移动方向与明暗过渡。换发型时连同额头遮蔽范围、发丝高光一起看。

运行 `npm run character -- shade`。查看 `output/npr/verified` 的 likeness、figure、sun、head、portrait、near、body、field、pose、costume、inspect、stride、moving、crown 与 results.json。灯反向需使两颊亮度主次互换，固定灯转头也要有响应。检查 WebGL 编译错误、脸部脏阴影、睫毛描边、后发逆光和衣料反光。核对主光改变后的鼻梁高光与颌下阴影，俯视要看分缝和编发之间有无闪斑。原画比对用固定视场角，保持脸部、身形和脚底完整入镜。

鉴赏举瓶的局部光源在 `src/npr/vial.ts`，用世界坐标追踪 Vial，随动作相位采样。执行 `npm run character -- motion` 后查看 `output/motion` 下的 examine、elixir、relax。确认微粒和光源跟随瓶子，眼线保留原色，手指与瓶口不过曝，换人或切回待机不残留。重复跳到同一时刻时检查 `seekDriftPixels`。
