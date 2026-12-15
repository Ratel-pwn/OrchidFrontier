# 幽兰边境 · Dora 原生试验

本机试玩入口为 `E:\Projects\DoraSSR\OrchidFrontier\Play.cmd`。双击启动，或在 Dora 编辑器中打开工作区里的 `OrchidFrontier`，运行根目录的 `init.lua`。启动时会加载场景和角色，请等标题画面出现。

## 先看默翎

在标题页按 **G** 进入角色鉴赏，点「面部」，按空格定格，再按 **T** 来回切换原始材质与调校材质。看刘海亮部是否连贯、鼻翼的阴影有没有抢走眼睛的注意力、金线能否与布料分开。切回半身，按 **L** 换到学院，再看一次相同角度。

| 操作 | 效果 |
| --- | --- |
| 左键拖动、右键上下拖动、滚轮 | 旋转与俯仰、调整取景高度、缩放 |
| 1 / 2 / 3 | 切换默翎、默羽、玉 |
| 空格、拖动时间条 | 定格或继续、定位动作帧 |
| H、Esc | 显隐界面、返回 |

鉴赏加载 `moling-hd.glb`，游戏内加载 `moling.glb`。T 在两处都可用。原始模式使用 GLB 自带参数，调校模式按发束、缎面、织锦、薄纱、金属、宝石和皮肤分别调整粗糙度与金属度。两种模式共用同一套灯光与相机。切换背景会改变布光，比较时保持背景不变。

## 进游戏

- **Enter** 开启或继续巡查。按 W 走近教官，按 F 接令。按 M 可追踪训练场或传送到已抵达的信标。按 J 选择委托，到金色晶体旁采集记忆。
- **F** 在标题页进入自由巡览。按 M 直达学院、集市、幽兰谷和东部遗迹。自由巡览不会覆盖巡查存档。
- **WASD** 移动，Shift 奔跑，空格闪避。停下后移动鼠标可绕角色观察。X 切换肩位，T 切换材质，H 隐藏界面。
- **Tab** 打开手册，可调整灵敏度、音乐、音效和实战超采样。F1 看操作，C 编队，B 调整装备，V 下达伙伴指令。Esc 返回。

巡查进度按信标保存。Dora 使用 `Content.writablePath` 下的 `OrchidFrontier-v1.json`，独立于网页存档。用编辑器和独立入口启动时，可写目录可能不同。

## 从仓库重建

本次验证环境为 Windows x64、Dora 1.10.3.3、Direct3D 12。构建机需要 Node.js、npm、Chrome 和带有中文字体的 Dora 安装目录。运行生成的项目只依赖 Dora 及其本机运行环境。

```powershell
npm ci
$env:DORA_EXE = 'D:\Software-Game\dora-ssr-v1.7.9-windows-x86\Dora.exe'
$env:DORA_WORKSPACE = 'E:\Projects\DoraSSR'
npm run dora:build
npm run dora:test
npm run dora:install
```

- `dora:build` 生成 `output/dora-game`。修改 `dora/` 下的 Lua 源码后可执行 `node tools/dora/build.mjs --cached` 复用上次导出的地图。修改地图、委托数据或场景贴图后要完整重建。
- `dora:install` 重新构建到工作区的 `OrchidFrontier` 子目录。没有项目标记的非空目录会被保留。请在仓库中修改源文件，生成目录里的同名文件会在重建时更新。
- `dora:test` 在隔离的存档目录中启动 Dora，用脚本输入走完巡查，生成 `output/dora-qa/result.json`、实机截图和 `compare.html`。要核验安装副本，运行 `node tools/dora/test.mjs E:/Projects/DoraSSR/OrchidFrontier`。
- 对照页使用同一份高清 GLB、33° 视角、微笑表情和待机动作的 12.5% 位置。网页一侧使用项目的原有角色着色与鉴赏灯光。跨引擎比较同时包含灯光、着色、动画采样及抗锯齿差异。单独判断材质参数时请选择「Dora 调校前后」。

## 维护范围

| 内容 | 源文件 |
| --- | --- |
| 游戏规则、寻路和委托进度 | `src/sim/` 为两端共用的 TypeScript 源码，`dora/bridge.ts` 导出 Lua 入口 |
| 地形、建筑、地标动画、地图和碰撞体 | `tools/dora/world.js` 从项目原有场景离线导出，`tools/dora/build.mjs` 复制原始角色 GLB |
| 角色材质、骨骼动画、相机和场景 | `dora/OrchidScene.lua` |
| 输入、存档、音效、菜单与界面 | `dora/OrchidGame.lua`、`dora/OrchidHud.lua` |
| 巡查回归与对照图 | `tools/dora/probe.lua`、`tools/dora/test.mjs`、`tools/dora/reference.js` |

这条分支用于评估原生渲染和可玩流程。网页端的定制脸部着色、描边、落花、光晕和动态配乐尚未逐项还原。Dora 播放模型已有的发束、衣摆和动作轨道，独立的发丝与布料物理解算仍待验证。地表路径烘焙为顶点色，音频使用预生成的音效和循环乐段。暂未验证其他操作系统和移动端。
