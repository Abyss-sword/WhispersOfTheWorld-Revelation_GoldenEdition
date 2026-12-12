# 《世界的低语：启示录》AI 美术升级与生产方案 v0.1

> 状态：设计方案草稿。尚未替换任何游戏图片或修改游戏代码。检查基于 2026-11-15 当前工作区。目标：保留二次元视觉小说、PPT 式剧情和卡牌战斗，统一美术，并形成可重复的 AI 生产流水线。

## 1. 现状与技术约束

- 实测背景图 **87 张**：`game` 7、`sc0.1` 5、`sc1.1` 11、`sc1.2` 13、`sc2.1` 12、`sc3.1` 13、`sc4.1` 26。
- 立绘 **23 张**：光泠 6、神秘男子 1、NPC 16。视频 7 个。
- 光泠 `sprite/guangling/smile.webp` 为 1024×1536、含透明通道。设计特征：长浅金发、蓝绿色瞳孔、灰黑短外套、黑上衣、橄榄绿工装裤、棕色靴。
- 序章背景 `background/sc0.1/0-1-1.webp` 为 1200×750（8:5），而舞台为 1920×1080（16:9）；`.bg-img` 使用 `object-fit: cover` 裁切画面。
- 背景多为偏写实废土概念设计，而角色是偏手绘二次元，媒介语言并不统一。战斗卡牌大多是文字和 CSS 效果，目前 `CardData.ts` 尚无独立统一的画作字段。
- 本机 `nvidia-smi` 确认 NVIDIA GeForce RTX 4060 Laptop GPU（8188 MiB）。适合 SDXL 系列草图、立绘、图生图、局部修复；大型 CG、云端训练与高分辨率批量生成可外包 GPU。
- 工程有尚未提交的 Git 修改。禁止覆盖原素材或自动清理；另建生产目录。

## 2. 推荐视觉方向：灰烬与余光（Ashes & Afterlight）

**定位**：二次元人物设计 + 半写实厚涂的末世幻想背景 + 哥特及工业文明装饰 + 金色微光、冷青雾气与蚀红灾厄的视觉对照。

三种可试方向：
- A 写实末日电影感：环境冲击力强，但更难与现有光泠统一，不推荐主用。
- **B 绘画化二次元末世：推荐。** 明确的手绘笔触与电影光影并存，角色动漫辨识度高；保留现有角色设定与叙事基调。
- C 极端哥特版画：辨识度较高，但全量生产难度大，可用于终章 CG、成就或卡牌局部。

主色板：
- 灰烬黑 `#171B24`：主背景、未知。
- 冷雾蓝 `#667A90`：孤独、远景。
- 光泠浅青 `#9FCFE0`：同伴、神秘能力。
- 遗物旧金 `#C7A66D`：神圣与 UI 强调。
- 蚀心暗红 `#9B3340`：腐蚀、危险和代价。
- 骨白 `#DED7C8`：文本及画面呼吸空间。

章节视觉语言：
| 章节 | 主导材质与色彩 | 关键母题 |
| --- | --- | --- |
| 序章废墟 | 灰白、锈铁、冷金 | 断桥、灰烬、墓碑、初醒微光 |
| 斑牛镇 | 暖褐、冷蓝 | 温柔日常与危险试炼的反差 |
| 村庄 | 沙褐、退色黄、暗红 | 仪式、荒诞、失落的人间空间 |
| 齿轮之城 | 铁黑、黄铜、橙红 | 巨型塔、齿轮、机械秩序 |
| 山林洞窟 | 青黑、月白、墨绿 | 树枝、鬼雾、泪滴、危机中的温情 |
| 终章 | 黑金、火红、残白 | 镜像废墟、裂隙、灾厄与余光 |

**统一规则**：同一建筑要能在不同镜头辨认；同一角色必须保持脸型服装一致；每张图必须给角色和对白留空间；关键叙事信息不能靠 AI 随机纹理代替。

## 3. 五类资产的生产和技术标准

| 类别 | 生产方式 | 推荐交付 |
| --- | --- | --- |
| BG 场景 | 现有图构图重绘 + 深度/边缘约束 + 统一风格参考 | 1920×1080 PNG 母版，WebP 游戏包 |
| Sprite 人物 | 固定身份与服装母版 + 表情局部重绘 + 抠图修边 | 同画布 1024×1536 或更高，透明 WebP |
| CG 剧情插画 | 分镜 + 人物参考 + 场景母版 + 多步精修 | 1920×1080 或 2560×1440，16:9 |
| Card Art | 按卡牌 ID 与机制生成插画，再以组件叠加 UI | 源图 3:4 或 2:3，WebP 无烘焙文字 |
| UI/Icon | Figma/SVG/CSS 为主，AI 负责图案、纹理、装饰插画 | 矢量图标、可切换主题、功能文本保持动态 |

**构图**：目前立绘锚点位于屏幕横向约 22%、50%、78%，画面底部对白框占显著空间。背景方案须预留人物活动区，核心景观不被立绘与底部文字遮蔽。

## 4. 四条 ComfyUI 工作流

### W01：背景一致性
`LoadImage(现有背景) → Resize/Crop(16:9) → Canny/Depth 结构提取 → 与所选 SDXL 模型兼容的 ControlNet → 风格参考(IPAdapter 可选) → img2img → 面积较小的 Inpaint → 分块放大 → PNG 母版 → WebP`

起点参数：初稿接近 1344×768，img2img 低重绘可从 denoise 0.3—0.45 试起；样本确认后统一放大到 1920×1080。此值是试验起点，不是固定最佳值。

### W02：光泠表情与姿态
`现有标准立绘 → 身份参考／角色母版 → 保留身体和头发轮廓 → 仅蒙版眉眼口做 Inpaint → 对齐画布 → 背景分割/Alpha 修边 → 六表情输出`

- 第一批保留当前身体与服装，**不得用六次独立的文生图代替六个表情**。
- 姿势变化另建 pose 母版；要批量生成大量新姿势时再考虑训练角色 LoRA。
- 同一 pose 的六表情切换时头部、衣服与脚底的位置不能抖动。

### W03：剧情 CG
`剧本节点/分镜 → 场景母版 → 人物身份参考 + 姿态/深度约束 → 主图生成 → 手脸局部修复 → 场景风格化 → 游戏对话框模拟预览`

优先建议：废墟墓地相遇、第三章保护/夺取、终章灾厄现身；比给所有普通台词生成 CG 更能提升体验。

### W04：卡牌美术
`Card ID + 机制说明 + 统一构图模板 → 批量插画 → 3:4 细节检查 → WebP → 游戏卡牌组件叠加名称、消耗和效果`

先做 10—12 张代表卡：暗寂各态、并肩守护、孤注锋芒、机械牌、蚀心刃、终焉之泪等。卡图不能含 AI 生成的中文字符。

## 5. 本机模型、云端与成本策略

**本机基线**：ComfyUI + SDXL 动漫模型（如 Animagine XL 4.0 Opt；下载前核查许可证、兼容的 LoRA 和 ControlNet）。先使用 768×1152 人物或约 1 百万像素的场景图生图，batch=1，按模型与显存实际状况启用 CPU offload、分块 VAE 或 Tiled Upscale。现有 8GB 显存不意味着所有模型的全精度都能一次完整加载。

**补充模型**：需要更强的中文指令理解、复杂物件修图或多参考编辑时，可试 FLUX.2 Klein 等量化工作流或云端模型，但须先确认实测显存和模型许可；**最重要的是统一风格，而不是每张都换模型**。

**云端优先**：关键 CG、复杂多人物构图、角色 LoRA 训练、超大分辨率精修、大规模批量生产。云端输出回到本机统一风格化／修边；保存每张图所用模型版本、提示词、seed、参考图和修改记录。云端不自动保证质量更高。

## 6. 可以直接试验的提示词

### 场景统一风格部分
`hand-painted anime dark fantasy environment concept art, believable architecture, cinematic lighting, controlled painterly brush strokes, atmospheric perspective, muted post-apocalyptic colors, cool blue-grey shadows, subtle aged golden highlights, emotional storytelling through environment, clean 16:9 wide composition, empty space for character sprites, no text, no logo`

### 序章废墟
`ruined stone and metal bridge over a devastated city, collapsed elevated structure, cracked pillars, ash drifting in cold air, distant graveyard, lonely pale daylight breaking through overcast clouds, rust and aged stone, wide eye-level establishing shot, melancholic and mysterious, visually coherent anime painted background, keep lower 30 percent low-detail for dialogue UI`

### 光泠母版
`same character identity as the provided reference, full-body anime character, long pale blonde hair, blue-green eyes, charcoal grey jacket, black shirt, olive-green cargo trousers, brown laced boots, calm gentle expression, relaxed standing pose, fixed face and body proportions, clean silhouette, soft painterly shading, dark fantasy visual novel production art, contrasting plain background for later alpha extraction, no text`

### 「并肩守护」卡画
`a pale cyan protective arc intertwined with a black liquid metal weapon, incoming supernatural strike deflected and counterattacked, synchronized defensive movement, expressive anime dark fantasy painting, focused luminous shield motif, aged gold trim-like highlights, vertical 3:4 composition, illustration only, no text, no border`

**质量筛选**：避免写实摄影风、随机赛博霓虹、错误解剖结构、AI 字符、过密细节、人物脸型漂移；所有提示词和参考图版本写入台账。

## 7. 目录、编号和接入工程

提议在工程外部或独立 `art-production/` 中维护：
- `references/`：参考与合法授权的旧图
- `style-bible/`：色板、角色母版、建筑设定
- `workflows/`：ComfyUI 原始和 API workflow JSON
- `raw/`：AI 输出原图
- `review/`：审图候选
- `approved/`：完成审核的 PNG 母版
- `exports/`：压缩 WebP
- `manifest.json`：图像 ID、目标剧本位置、模型、seed、状态和版权

现有 `#bg:sc0.1/0-1-1.webp` 与 `#left:guangling/smile.webp` 就能通过替换对应导出物实现升级；**生产目录必须保存历史版本，不能就地直接改唯一原图**。

卡牌建议新增独立 `CARD_ART` 资源映射，按 `card.id` 选择图像。修改 `src/minigames/card_game/components/UIManager.ts` 与 `DeckSelection.ts` 的卡牌 HTML，插入独立插画层；缺图回退原有样式。路径经 `src/engine/assets.ts` 的 `assetUrl()` 生成，不使用硬编码根路径，保证 Vite 子目录部署兼容。

检查图像透明边缘、文本安全区、深色／浅色底抠图，运行 `npm run story:lint` 与 `npm run build`。**注意**：当前 `scripts/optimize-assets.js` 成功压缩时会删除原始 PNG/JPG 并修改引用，未备份母版前不要直接运行。

## 8. 批量生产 API 和自动 QA

ComfyUI 本地服务支持 `POST /prompt` 入队，`/ws` 监听状态，`/history/{prompt_id}` 查询结果；可用 Node.js 或 Python 编排。

生产程序建议读取 Ink `#bg/#left/#center/#right` 及战斗配置，生成资产台账和预览；每张图记录 `sceneId / assetId / seed / model / workflowHash / source / output / reviewStatus`。经人工审核后才复制进入游戏。

验收必须满足：
1. 角色六表情保持服装、脸型、眼睛与身体位置一致；
2. 16:9 背景在游戏实际截图中不裁掉剧情焦点；
3. 全部新图构图与色彩一致，不出现突兀摄影背景；
4. 卡牌插画与技能含义匹配，文字由代码渲染；
5. alpha 修边在黑底、白底下没有亮边；
6. 重制素材与原素材均能恢复；
7. 所有导出的素材有模型许可、外部参考授权与来源记录。

## 9. 实施顺序

| 里程碑 | 内容 | 交付与通过条件 |
| --- | --- | --- |
| M0 风格对比 | 三种风格各做序章、机械城、终章三张缩略图 | 选定主风格与色板 |
| M1 光泠 | 一个母版 + 六种表情 | 保持同一角色、无切换抖动 |
| M2 背景样板 | 重绘 `0-1-1`、`2-1-8`、`4-1-10` | 实际游戏叠加立绘、对白框后仍协调 |
| M3 高价值插画 | 3 张关键 CG + 10—12 张核心卡 | 关键情节与机制具有辨识度 |
| M4 批量替换 | 余下 BG/NPC/Card 根据出现频率排优先级 | 台账完整、无丢素材、风格稳定 |
| M5 交付 | UI 风格统一、视频资源、存档和游戏回归 | 无资源缺失、性能和加载可接受 |

**最小验证闭环**：先只做「序章废墟 1 张 + 光泠常态/惊讶两表情 + 并肩守护卡画 1 张」，产出旧图／新图／游戏实际运行截图三列对照。通过后再投入大量算力和时间，避免 87 张背景全部重做却仍然互相不协调。

## 10. 官方参考

- ComfyUI 本地接口：https://github.com/Comfy-Org/docs/blob/main/development/comfyui-server/comms_routes.mdx
- ComfyUI 遮罩重绘：https://github.com/Comfy-Org/workflow_templates/blob/main/site/knowledge/concepts/inpainting.md
- ComfyUI 姿势控制：https://github.com/Comfy-Org/docs/blob/main/zh/tutorials/controlnet/pose-controlnet-2-pass.mdx
- IPAdapter 项目：https://github.com/comfyorg/comfyui-ipadapter
- Animagine XL 4.0 模型：https://huggingface.co/cagliostrolab/animagine-xl-4.0
- FLUX.2 Klein 官方例程：https://docs.comfy.org/zh-CN/tutorials/flux/flux-2-klein

**下一步建议**：先审议方案 B，再用 W01、W02 各跑一套可复现工作流并将小样放进游戏内截图，决定是否批量实施。
