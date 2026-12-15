# 灵数奇缘 · 幽兰边境

第三人称单人 PvE 序章。和一名可训练的学员穿过幽兰草学院外镇，找回三年前中断的巡查信号。

本分支提供 [Dora 原生试玩与材质对照](docs/Dora原生试验.md)。下文介绍原有网页版和 WebView2 桌面版。

![学院前庭](docs/academy.jpg)

## 开始巡查

Windows x64 版完整解压后启动 `幽兰边境.exe`。需要支持 WebGL 2 的显卡和 Microsoft Edge WebView2 运行时。进入游戏后使用键盘和鼠标。

1. 在学院前庭按 W 接近值勤教官，按 F 接令。
2. 按 V 追踪训练场。站在训练台旁按 F，命中亮靶后松开左键，再示范射击、E 战技或闪避。按 F 部署。可以跳过训练直接出城。
3. 穿过北境关，击败三只变异体。留在双环信标的光圈内，击退两轮增援，将信号恢复到 100%。
4. 向东抵达旧城遗迹，清场后迎战遗构守卫。红圈蓄满时走出范围或闪避。清场后按 M 传送回学院，向教官交付。
5. 按 J 追踪《第三盏灯》或《谷底回声》，走近金色晶体按 F 采集记忆。故事会保存在行动档案中。

| 操作 | 键位 |
| --- | --- |
| 环视角色 | 站定后移动鼠标，按 H 可隐藏界面 |
| 行走、奔跑、闪避 | WASD、长按 Shift、轻按 Shift 或空格 |
| 瞄准、射击、换弹、换肩 | 右键、左键、R、X |
| 战技、终结技、切换出战 | E、Q、1 至 3 |
| 地图、整备、队员、指令、档案 | M、B、C、V、J |
| 快捷轮盘 | 按住 Tab 移向选项，松开确认，回到圆心取消 |
| 暂停、隐藏界面、全屏 | Esc、H、F11 |

浏览器拒绝锁定鼠标时，可单击场景重试或用方向键转向。在角色鉴赏中，拖动调整朝向与取景高度，滚轮缩放，下方时间轴可逐段检查动作。默翎的“特写”提供五种手动表情。“发饰”可查看发辫和簪饰，“试剂”会跟随手上的药瓶。启动程序时加 `--gallery` 可直接进入鉴赏。

巡查在本机自动记录阶段、上次抵达的信标、队伍、装备、训练与档案。恢复时从该阶段开头重新战斗或守台。自由巡览独立运行，不写入正式巡查。Windows 存储目录为 `%LOCALAPPDATA%\OrchidFrontier\WebView`，网页版按浏览器和站点分别保存。

## 工程运行

使用 Node.js 22.16 或兼容版本。源码已包含 GLB 和原画，启动不需要重建模型。

```sh
npm ci
npm run dev
```

浏览器打开 [本地开发地址](http://127.0.0.1:5185/)。`npm run build` 构建 `dist/`，`npm run preview` 在本机 4185 端口运行构建产物。静态资源使用相对路径，直接双击 HTML 会受到浏览器模块加载限制。

## 默翎动态模型

![默翎在角色鉴赏中的近景](docs/moling.jpg)

进入「角色鉴赏」选择默翎，切到「近景」，保留「随动作」并播放「查看试剂」。她会抬手观察试剂，视线、眉眼和嘴角随之变化，药液亮起时会照亮指尖和脸颊。切到「特写」可以单独试微笑、专注、低语、惊讶和忧心。按「以默翎出战」进入学院。

[可编辑带骨骼整模](release/Moling-Atelier.blend) · [鉴赏模型](public/actors/moling-hd.glb) · [出战模型](public/actors/moling.glb)

## 默翎静态精雕

下载工程后，双击 [原画与模型对照页](release/Moling-Sculpt.html) 即可离线转动模型。用 Blender 4.5 打开 [静态整模](release/Moling-Sculpt.blend) 继续雕刻，或用其他三维工具查看 [分件 GLB](release/Moling-Sculpt.glb)。[静态精雕指南](docs/静态精雕.md) 包含回写与重建方法。执行 `npm run character:review` 可核对模型与对照资料是否配套，需要 Python 3.12。

[静态展示](output/still/collection.png) · [背发](output/still/waves.png) · [肩袖](output/still/drape.png) · [手型](output/still/fingers.png) · [裙摆](output/still/train.png)

[全身对照](output/still/lineup.png) · [侧面身形](output/still/stance.png) · [肘部](output/still/elbow.png) · [膝盖](output/still/knee.png) · [关节灰模](output/still/planes.png) · [眼睑](output/still/eyes.png) · [俯视头型](output/still/crown.png) · [鞋靴](output/still/shoes.png)

游戏模型由静态分件和面部控制网格生成。修改静态模型后按[默翎制作流程](docs/角色制作流程.md)重建两档并复测。

## 内容与资产

- [默翎制作流程](docs/角色制作流程.md) 提供 Blender 源文件、Forma 零件、分阶段命令与回归检查。
- [技能选型](docs/技能选型.md) 列出各环节复用的技能、固定版本和适用条件。
- [共创委托](docs/共创委托.md) 包含内容格式、存档兼容规则和两份样例。
- [角色与场景制作](docs/角色与场景制作.md) 包含网格、骨架、动画、导出和碰撞约定。
- [工程与发布](docs/工程与发布.md) 包含模块入口、回归测试和打包方法。
- [素材来源](docs/素材来源.md) 列出项目署名、依赖与授权入口。
