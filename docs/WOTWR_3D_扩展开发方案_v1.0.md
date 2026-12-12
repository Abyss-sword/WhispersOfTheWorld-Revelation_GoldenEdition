# 《世界的低语：启示录》3D Expansion 开发设计与实施方案 v1.0

> 日期：2026-11-15｜状态：设计提案，**尚未修改 WOTWR 原工程**｜基线：当前本地项目 Preact 11 / Vite 8 / TypeScript 5.9 / inkjs 2.4、既有 GDD v1.0、《几猫国产3A大作_V1.html》代码。以下为新增设计目标，不应误作已实现功能。

## 0. 执行摘要与决策

- **产品定位**：保留视觉小说 + 回合制卡牌战斗，新增重点剧情触发的 3D 探索、实时动作战斗和实时演出。
- **视角**：第一人称（FP）与越肩第三人称（TP），随时切换；同一角色碰撞体、生命、能力、武器冷却、任务状态和敌人 AI。
- **首个可玩垂直切片**：第二章《齿轮之城：黑白面具·机械工厂潜入》（内部 ID `gear_factory_01`），先在开发入口运行，再接入 Ink。现有剧情的 `darkblade_182_2_1_1`（前方骚动）到 `darkblade_183_2_1_1`（潜行进入神秘大门）附近是**候选接入位置**，真正合并前须检查该分支的所有前驱、后继和剧情选择，不可直接无条件替换。
- **后续扩展**：序章废墟漫游；第二章高塔外环行动；第三章山林洞窟“保护/夺取”选择的动作化；终章灾厄空间演出。第三章选择所得 `shared_guard`/`seize_momentum` 仍由原 Ink/卡牌体系决定，3D 只映射为获得的能力与反馈。
- **技术路线**：`three` + TypeScript + Preact 宿主；`@dimforge/rapier3d` 物理引擎（先验证 WASM/Vite 构建；不兼容再评估 `-compat`）；WebGLRenderer/WebGL2 作为首发稳定基线；GLB/glTF 资产；原 GameSession/Ink 为剧情与奖励唯一权威来源。
- **工程边界**：新增子模块，不迁移引擎、不重写既有卡牌、不复制《几猫》单文件构建结构、不先进行全游戏 3D 改造。

## 1. 已核对的现有工程与关键约束

- `src/engine/story/tags.ts`: `LineMeta` 已解析 `#game`、`#video`，未解析 `#action`。
- `src/engine/story/StoryEngine.ts`: `Beat` 的 `game` 变体与 `setGameResult()`；`visualAfter()` 将小游戏节拍视作独立覆盖层。
- `src/engine/session.ts`: `GameSession.beat` 响应式状态、`finishBattle()`、`advance()`、`snapshot()`、`rollback()`；当前 `advance()` 只阻止未完成的 `game`。
- `src/screens/game/GameScreen.tsx`: 按需导入 `BattleLayer`，自动/快进与全局快捷键；新增 `action` 需同步拦截自动推进、键盘、主菜单、右键。
- `src/screens/game/BattleLayer.tsx`: 卡牌层挂在全视口而非固定 Stage；3D 层应参照全视口挂载并独立处理指针锁定。
- `src/app/Stage.tsx`: 1920×1080 固定舞台并做 CSS scale；若 Three.js 直接塞入内部容易产生坐标和鼠标控制问题。
- `src/app/input.ts`: 全局 `useKeys` 后注册优先的按键栈，以及用于界面模拟按键的 gamepad 机制；3D 模式必须消费/隔离输入，后期另做真正的双摇杆与扳机输入。
- `src/engine/saves.ts`: `SessionSnapshot` 以存档文档保存；不能直接往持久档案写入每帧位姿或 Three.js 对象。
- `tools/story/assets.ts`: 从 Ink 收集 `game`、图片、音视频资源；新增 `action` 清单需修改收集器。
- `tools/story/lint.ts`: 检查战斗 ID 与资源；必须新增 `#action:<missionId>` 的注册表验证。
- `vite.config.ts`: `base:'./'` 与 `manualChunks`；3D 资源路径需适配部署基址，three/rapier 必须只在动作模式异步加载，不能被打进已有剧情首屏包。
- `docs/启示录-完整游戏设计文稿-GDD-v1.0.md`: 原本约束不擅自转成实时动作项目；现在用户明确选择重点节点混合模式，本扩展应被记作 GDD v1.1 **追加章节**，不是暗改原设计支柱。
- `docs/美术升级与AI生产方案-v0.1.md`: 已定“灰烬与余光”；3D 美术同样采用绘画化二次元末世、旧金、冷雾蓝、灰烬黑和蚀心暗红。

## 2. 模式职责与单次游玩循环

| 模式 | 在游戏中负责什么 | 不负责什么 |
|---|---|---|
| Ink 视觉小说 | 对话、角色心理、关键抉择、剧情路线与结局 | 连续空间移动、即时瞄准 |
| 回合卡牌 | Boss 机制、战术构筑、回合资源、关键技能试炼 | 大范围潜入与即时追击 |
| 3D 探索 | 环境叙事、搜证、空间感、走位和少量解谜 | 承担大多数剧情文本 |
| 3D 战斗 | 暗寂变形、潜行/正面突破、实时风险控制 | 替代所有卡牌战斗 |
| 3D 实时演出 | 灾厄异象、巨大场景、情绪转折 | 长时间无交互电影 |

完整链路：Ink 对白/选择 → `#action:` 启动关卡 → 读取受控的开局上下文 → 3D 内部运行 → 返回校验后的精简 `ActionResult` → `GameSession.finishAction()` 一次性写回 Ink → Ink 决定下一节拍、发放卡牌或成就 → 原有自动存档/剧情路线机制继续生效。

## 3. 首个垂直切片：黑白面具·机械工厂潜入

### 3.1 核心体验

- **故事背景**：第二章现有剧情中，光泠与主角戴上黑、白面具，开始调查机械城中的设施和异常人类活动。前文已经存在这些细节，且包含“潜行进入神秘大门”“内部工厂”的文本。
- **场地**：机械工厂外通道 → 发电区域 → 监控通道 → 控制室 → 出口。以 70m×50m 左右灰盒为试验起点，非正式地图承诺。
- **目标时长**：首次可玩目标约 5–8 分钟；至少一条不必消灭全部敌人的通关路线。
- **敌人**：机械巡逻兵（步行、视野扇区、射击）与警戒悬浮装置（高处观测、警报/脉冲伤害）。先不加入“人类敌人”，避免破坏本章对人机冲突的伦理叙事。
- **主任务**：寻找入口 → 读取两组异常数据/切断监控节点 → 前往控制区 → 选择从主通道突破或从维护通道避开警戒 → 离开。
- **可选内容**：搜到一份关于工厂活动的证据，改变之后的额外对白，而不是无根据地左右终局。
- **光泠**：第一版采用通讯旁白/脚本触发（不模拟完整同伴 AI）。后续再加入第三人称可见的光泠、避障跟随和辅助技能。

### 3.2 三种通关方式与结果

1. 潜行：避免持续警戒，获得 `approach='stealth'` 与低警报记录。
2. 强攻：击败沿途机械单位并完成目标，获得 `approach='assault'`。
3. 混合：先潜行后暴露或主动战斗，获得 `approach='mixed'`。

**所有合法方式都能接回同一主线剧情**，但光泠和后续角色可以对玩家行为给出 1–3 句差异化回应。不能把“击杀越多分越高”当作默认奖励，否则会与本章“机械体也不必天然邪恶”的核心冲突。

### 3.3 关卡状态机

`LOADING → INTRO → PLAYING → PAUSED ⇄ PLAYING → {COMPLETE | FAILED | ABORTED} → EXIT`

- 失败：提供本关重试、降低难度/跳过可选行动的辅助路线；不因失误直接破坏存档。
- 中途退出：将 `status='aborted'` 送回宿主，默认不写入永久奖励；重新进入从本关入口开始。
- 关卡内 checkpoint 可以记录到**内存**以供本次重试；v1 不保存精确 3D 中途状态。
- 探索中停顿、切后台时暂停：同时暂停输入、AI、物理、计时和需要暂停的声音。

### 3.4 可重复利用的关卡模板

第二批《高塔外环》：利用相同播放器、摄像机、AI、武器、交互和 HUD，把剧情目标换成突破机械守卫与装置控制，最后仍以原有国王卡牌战为决战；不在 v1 中重新制作国王动作 Boss。第三批山林洞窟：替换为低照度探索、迷雾敌人、护卫与夺取选择；终章可复用摄像机、着色器和场景事件但不必复用全部战斗逻辑。

## 4. 双视角统一设计

### 4.1 唯一玩家实体

一个 PlayerEntity 包含：世界坐标、旋转、胶囊碰撞体、HP、防御、移动状态、当前武器形态、技能冷却、交互状态。FPS/TPS 是 CameraRig 的展示状态，**禁止创建第二份玩家实体或分别维护 HP/命中逻辑**。

### 4.2 第一人称 FPS

- 摄像机位于眼高约 1.65m（调参起点），鼠标偏航/俯仰，俯仰限幅防翻转。
- 只渲染第一人称暗寂手臂/武器视模，主角完整身体避免遮挡；根据特殊动作决定是否显示腿部。
- 初始垂直 FOV 可试 70°–78°，瞄准时平滑降低；最终需测试。
- 交互从摄像机中央射线检测，枪械由“摄像机目标点 → 枪口”计算弹道，要求枪口至目标无实质障碍。

### 4.3 第三人称 TPS

- 摄像机相对于角色肩侧/后方（例如距角色 2.8–3.3m，略高于肩），支持左右换肩，避障缩短距离。
- 渲染完整的蒙面旅者模型，使用轻量状态动画：Idle、Run、Sprint、Attack、Guard、Hit、Death。
- 角色移动跟随相机水平朝向，瞄准时角色上身朝向准星方向；旋转与平移平滑插值。
- 用摄像机中心射线选取瞄准点，再从实际枪口/刀尖计算命中；禁止在墙后使用第三人称视线绕墙射击。
- 透明度/遮挡、转角、头顶障碍与碰撞摄像机均需要专项测试。

### 4.4 两视角切换的一致性

- `V` 切换 FPS/TPS；`Q` 切换暗寂形态；`E` 交互；`Shift` 冲刺；`Ctrl/C` 蹲伏；`Space` 跳跃；左键攻击、右键瞄准、`Esc` 暂停。
- 切换使用 0.2–0.35 秒的相机过渡参数作为试验起点；可在设置中选择立即切换（减轻眩晕）。
- 切换不重置位置、速度、动画相位、连击窗口、敌方警戒、武器冷却。
- FPS 与 TPS 保留独立的视觉 FOV/相机距离配置，但底层伤害与移动速度一致。
- 额外设置：镜头灵敏度、左右换肩、镜头摇晃、头部晃动、动态 FOV、震屏、降低动态效果。

## 5. 暗寂实时能力与卡牌关系

| 形态 | MVP | 扩展 | 平衡约束 |
|---|---|---|---|
| 暗寂·投射 | 射线攻击，命中反馈，冷却 | 蓄力/散射/穿透 | 不默认替代卡牌“普通攻击”数值 |
| 暗寂·刃 | 近距离挥砍范围和受击动作 | 连击、冲刺、弹反 | 第三人称下必须对齐角色手部与动画窗口 |
| 暗寂·盾 | 长按格挡，移动减速 | 防反、保护光泠 | 格挡有时机/耐久限制 |
| 并肩守护 | 不在首批交付 | 由已有 `shared_guard` 卡牌/剧情选择授权 | 不通过 3D 直接“捏造”卡牌 |
| 孤注锋芒 | 不在首批交付 | 由已有 `seize_momentum` 授权，以受伤换爆发 | 同危险程度下有风险收益差异 |

卡牌系统与 3D 战斗首批**不共用每个数值效果**；共用的是剧情级解锁标记、能力语义、动作表现和正式剧情奖励。避免为此重写整个 CardService。

## 6. 代码模块与职责划分

```text
src/
├── minigames/
│   ├── card_game/                  # 原模块不改动玩法
│   └── action3d/
│       ├── ActionGame.ts            # create/start/pause/resume/dispose
│       ├── contracts.ts             # ActionConfig/Start/Result
│       ├── registry.ts              # missionId -> config/factory
│       ├── core/
│       │   ├── World.ts             # Three scene/renderer/camera
│       │   ├── Loop.ts              # fixed timestep
│       │   ├── Physics.ts           # Rapier adapter
│       │   ├── Assets.ts            # GLB/texture loading/cache
│       │   ├── Resources.ts         # 资源释放
│       │   └── GameEvents.ts        # 轻量类型化事件
│       ├── player/
│       │   ├── PlayerController.ts   # 玩家唯一状态、kinematic movement
│       │   ├── CameraRig.ts         # 双视角、避障与过渡
│       │   ├── DarknessCombat.ts    # 射击/近战/盾
│       │   └── PlayerAnimator.ts
│       ├── ai/
│       │   ├── EnemyBrain.ts        # 有限状态机
│       │   ├── Perception.ts        # 视野与听觉
│       │   └── EnemySpawner.ts
│       ├── mission/
│       │   ├── Objectives.ts        # 任务进度
│       │   ├── Interactions.ts      # 射线交互
│       │   └── MissionDirector.ts   # 波次/目标/胜负
│       ├── levels/
│       │   └── gear-factory/
│       │       ├── config.ts
│       │       └── build.ts         # 初期灰盒，后期 GLB
│       └── ui/
│           └── ActionHud.tsx       # HUD 仅展示状态
├── screens/game/
│   └── ActionLayer.tsx              # 全视口 Preact 宿主，动态 import
├── engine/story/
│   ├── StoryEngine.ts               # + action Beat / setActionResult
│   └── tags.ts                      # + #action
├── engine/session.ts                # + finishAction
└── story/actions.ts                 # 任务配置注册与校验

public/assets/3d/
└── gear-factory/
    ├── scene.glb
    ├── player-masked.glb
    ├── enemies.glb
    ├── animations.glb
    └── textures/
```

**三层隔离**：Preact 负责生命周期和 2D 菜单；ActionGame 负责模拟、渲染、任务与摄像机；GameSession/Ink 负责剧情状态、奖励、存档与分支。不得让 Three.js 实例进入持久状态，不能让 ActionGame 直接调用 `s.advance()` 或 `addCard()`。

## 7. 核心数据合同（设计草案，可作为首批 TypeScript 类型）

```ts
export type CameraMode = 'first' | 'third';
export type MissionStatus = 'completed' | 'failed' | 'aborted';
export type Approach = 'stealth' | 'assault' | 'mixed';

export interface ActionStartContext {
  missionId: string;
  entryNode: string;          // Ink scene.stitch
  seed: number;              // 本次尝试内可复现
  difficulty: 'story' | 'normal';
  startingView: CameraMode;
  unlockedAbilities: string[];
}

export interface ActionResult {
  version: 1;
  missionId: string;
  status: MissionStatus;
  success: boolean;
  approach: Approach;
  durationMs: number;
  damageTaken: number;
  mechanicalDefeats: number;
  alertsTriggered: number;
  evidenceFound: boolean;
  completedObjectives: string[];
}

export interface ActionInstance {
  start(): Promise<void>;
  pause(): void;
  resume(): void;
  setCameraMode(mode: CameraMode): void;
  dispose(): void;
}
```

结果校验：`missionId` 必须匹配当前 `Beat`；`version` 与字段范围可校验；每次 `ActionLayer` mount 有独立 run token；成功/失败/取消只允许发出 **一次**；用户反复点击结算按钮不会再次发奖励。`evidenceFound` 等分支信息先由 Ink 解释，不在 3D 内直接篡改永久成就。

## 8. Ink 集成机制：先增加通用协议，再插入剧情

### 8.1 标签和节拍

1. `LineMeta` 增加 `action?: string`；`parseTags()` 识别 `#action:gear_factory_01`。
2. `StoryEngine.Beat` 增加 `{kind:'action', text, meta, mission}`；在 `next()` 里判断 `meta.action`。
3. `main.ink` 新声明 `action_success`, `action_approach`, `action_alerts`, `action_evidence` 等变量（必要且有限），`StoryEngine.setActionResult` 对这些变量赋值。
4. `GameSession.advance()` 遇到 action 必须拒绝普通推进；新增 `finishAction(result)`：先检查 beat/mission/id，再保存回退点，写入 Ink 变量，最后 produce 下一个节拍。
5. `GameScreen` 增加 `beat.kind === 'action'` 的懒加载全视口 `ActionLayer`。自动播放、快进、全局菜单、BGM 逻辑均跳过/配合 action；结束后交还原有音频与输入。
6. `tools/story/assets.ts` 扩展 action 清单；`tools/story/lint.ts` 对照关卡注册表报错未知 mission，检查未使用的配置；`tools/story/graph.ts` 可在流程图中显示 action 节点。

### 8.2 Ink 伪例（在独立测试剧本验证后再写入正式章节）

```ink
VAR action_success = false
VAR action_alerts = 0
VAR action_evidence = false

= factory_mission_intro
前方的机械工厂仍然运转着。我们得进去看看。 #id:factory_mission_intro #speaker:光泠 #autosave
-> factory_mission_action

= factory_mission_action
潜入工厂，调查异常活动。 #id:factory_mission_action #action:gear_factory_01
{ action_success:
    -> factory_mission_done
- else:
    -> factory_mission_retry
}

= factory_mission_retry
行动失败，先重新制定计划。 #id:factory_mission_retry #speaker:光泠
+ [重新行动]
    -> factory_mission_action
+ [返回安全位置]
    -> factory_mission_intro

= factory_mission_done
{ action_evidence:
    我在控制室里发现了值得警惕的记录。 #speaker:你
}
-> chapter_0_scene_2_1.darkblade_183_2_1_1
```

注意：上述示例为**设计草案**，Ink 语法和交叉 knot 路径在合入前必须经既有编译器验证；其中旧节点只是候选合流点。对不经过该剧情支线的玩家，不应强制插入此关。

### 8.3 存档约束

- **入关前**：先经过 `#autosave` 安全锚点；玩家已经看到 `action` 节拍时，如果存档加载，重新从任务开头启动，而不是从 Three.js 某个悬挂的中间对象恢复。
- **关内**：首批仅保留内存重试 checkpoint，不在 `SessionSnapshot` 保存 3D 实体状态。
- **出关**：结果写回 Ink 并产生新 beat；永久奖励只在 Ink 分支发放，与 `profile` 的永久成就规则保持一致。
- **兼容性**：旧存档里的 `Beat` 对象仍应能加载；增加新变体后完善类型判别、存档结构校验及旧档回归测试。Ink 剧本变化会改变 `storyHash`，原有载入逻辑会退回节点重新执行，务必测试跨版本已存档。
- **回退**：当前系统仅允许回到 `line`。不允许玩家从结算后回退到关卡内部继续取得多份奖励；如果需要重玩，应从剧情路线检查点重新启动。

## 9. 3D 内核与算法决策

### 9.1 渲染

- 默认 `THREE.WebGLRenderer`，WebGL2 兼容基线；每一关只创建一个 renderer，一次性挂到全视口 canvas。
- 建议 MVP 禁用高开销后处理，先使用雾、方向光/环境光、少量投影、硬表面材质与贴花；Bloom 和反射以后作为档位能力。
- 分辨率策略：渲染 DPR 按质量档截断（例如低 1、中 1.25、高 1.5 起试），ResizeObserver/resize 后更新 camera aspect 和 renderer size。
- glTF/GLB 异步加载，检查失败显示可返回剧情的错误页；必须处理 `webglcontextlost`、tab 隐藏和资源释放。

### 9.2 时间循环

一个物理时步 1/60 秒；画面使用 `requestAnimationFrame`；累计时间步长、限制帧间隔、限制单帧最大模拟次数，避免长时间切后台后发生 AI/物理追赶暴走。所有随机事件使用关卡种子管理，以复现实机 bug。暂停停止模拟时间，不能只隐藏画面。

### 9.3 碰撞和移动

选择 Rapier 的 kinematic character controller + capsule collider；用 `computedMovement`/ground detection 约束移动、斜坡和台阶，不用简单“玩家位置 += 速度”穿墙。初版开门、升降梯、跑跳等按单一更新次序实现。几何灰盒与正式模型的碰撞代理分离，模型细节不能使移动卡住。

### 9.4 武器与命中

- 远程：摄像机中心射线获取瞄准点；由枪口到瞄准点的命中计算及障碍判定；受击对象按 faction/id 过滤；命中动画/音效解耦。
- 近战：武器动画有效窗口 + capsule/sphere sweep，不以摄像机射线代表近战范围。
- 盾：前向夹角判断 + 格挡持续消耗/冷却；必须覆盖 FPS/TPS 一致性。
- 优先用机枪/激光占位武器调试接口，正式资产换成暗寂黑色液态形态。

### 9.5 敌方 AI

状态 `PATROL → SUSPICIOUS → ALERTED → CHASE → ATTACK → SEARCH → RETURN`；感知由视角、距离、线-of-sight、噪音事件构成，世界坐标统一；不要把光学“看到主角”直接写成敌人瞬移追击。敌人数量限制、攻击协调器、刷新区与脱战条件由 `MissionDirector` 决定；同一关允许潜行通关。

### 9.6 相机与角色动画

第一、第三人称均以玩家实体的位置与 yaw 为基准；独立的 render rig 处理眼睛/肩膀 offsets、碰撞、过渡；第三人称相机使用 spherecast/shape cast 处理墙体遮挡；渲染模型按 mode 控制显隐，不替换玩家实体；动画 FSM 与 AI、物理分开更新。

## 10. 美术落地：不要把 AI 生图误当作完整 3D 模型

- **灰盒**：先用 Box/Cylinder/Plane 程序化建筑和简单机械敌人打通玩法，不以美术拖慢架构验证。
- **风格基线**：“灰烬与余光”：灰烬黑 `#171B24`、冷雾蓝 `#667A90`、浅青 `#9FCFE0`、旧金 `#C7A66D`、蚀红 `#9B3340`。大型铁件以写意工业结构呈现，不追求照片级拟真。
- **主角**：初期黑色面具 + 背影型角色 + 暗寂手臂/武器，避免贸然固定面部身份；光泠保留浅金长发、蓝绿色眼睛、灰黑外套的现有设计。
- **资源管线**：AI 概念设计/纹理/贴花 → Blender/建模或合规生成的可编辑网格 → 拓扑检查 → UV/材质 → 骨骼绑定/动画 → 导出 GLB → 浏览器实际预览。单张 AI 图不能直接变成拥有碰撞和绑定动画的 3D NPC。
- **AI 生产**：ComfyUI 主要用于贴图、风格参考、概念分镜；面孔一致性使用角色母版/参考；动画由绑定资产或手工调整负责。
- **版本台账**：记录模型来源、许可、glb 文件、三角面、纹理大小、碰撞代理、动画名称、预览与加载错误。

## 11. 性能预算与兼容性（目标值，不是实测承诺）

| 项目 | MVP 目标 |
|---|---|
| 主测设备 | 用户 RTX 4060 Laptop 8GB 显存；浏览器 1080p |
| 帧率 | 正式场景努力达到稳定 60 FPS，P95 帧时 <25ms 作为评审门槛；不能以空白灰盒的 FPS 冒充成品指标 |
| 备用档 | 降渲染分辨率、阴影、粒子和后处理；弱设备至少提供可用提示/返回剧情方案 |
| 可见敌人 | 初期 2–6 个，状态机正确后扩容 |
| 光照 | 1 主光源和有限动态阴影；大量静态灯先烘焙/材质发光 |
| 关卡体量 | 首批 1 张 5–8 分钟地图；渐进式 GLB 加载 |
| 资源监控 | Three `renderer.info`、帧时 P50/P95、CPU/GPU profile、资源释放前后计数 |
| 默认输入 | PC 键鼠首发；手柄专门做轴输入适配，不继续使用视觉小说的键盘映射冒充游戏摇杆 |

性能测试应在浏览器硬件 WebGL2、低/中/高档位、横竖屏、页面恢复/退出和不同窗口尺寸上验证。`new WebGLRenderer()` 失败必须友好告知并能退回原游戏，不得永久卡在加载页。

## 12. 分阶段里程碑与验收

### P0：基线与隔离

- 建立独立 git 分支与原工程备份；记录当前测试结果，不覆盖未提交更改。
- 安装 three/types、试验 Rapier WASM 构建、建立 `action3d` 与开发入口，不修改正式剧情。
- **门禁**：原 `npm run check`、`npm run build`、原卡牌流程必须保持；动态 chunk 仅在 action 模式加载。

### P1：基础内核与双视角

- 灰盒厂区、统一玩家、FPS/TPS 摄像机切换、走跑跳蹲、碰撞、暂停/恢复/卸载。
- **门禁**：可切换 100 次而不更改碰撞状态；无穿墙、上下楼梯卡死、镜头穿墙、退出后重复 rAF。

### P2：战斗与 AI

- 暗寂远程攻击占位、一个机械敌人、状态机、伤害/死亡与 HUD；扩展为两敌人种类。
- **门禁**：敌方发现与丢失规则可重复；FP/TP 对同一目标造成相同的基础伤害；炮口墙遮挡有效。

### P3：任务闭环

- 两个调查节点、一个可选证据、出口、潜行/强攻/混合路线、失败重试、结果结算。
- **门禁**：三种路线可达，且不存在必须杀敌才会开放出口的暗门槛；目标数据由一处配置产生。

### P4：Ink/存档接入

- 新增 `#action` 与 `ActionLayer`、`finishAction`，扩展脚本 lint/图谱、剧情分支和安全存档。
- **门禁**：剧情进入 → 3D 游玩 → 回剧情；刷新/读档后从安全点重开；结果只提交一次；旧存档与原卡牌正常。

### P5：美术与音效

- 依照美术规范替换灰盒、制作黑白面具角色、工厂、机械单位、暗寂特效与音效。
- **门禁**：原场景同一物体的视觉身份一致，角色在 FP/TP 不穿帮；帧时、内存、画面可读性达标。

### P6：整合、回归与发布

- 统一难度/辅助/按键设置、无障碍选项、数据监测和构建预算；以多人试玩评估体验。
- **门禁**：`npm run check`、`npm run build`、`npm run e2e`；故事可达性/8 个结局回归；WebGL 不支持时可安全退出，文档更新。

**建议的第一份 AI 开发任务**：仅执行 P0 + P1 的灰盒和双视角控制，不要把 P0–P6 合并成一次大 Prompt。每个阶段交付独立的修改清单、类型检查、游戏截图和回归结果，再进行下一阶段。

## 13. 自动化测试矩阵（最小）

- `CameraRig.test.ts`：FPS↔TPS 切换不改变玩家物理状态；位置/角度合法；肩位镜头不穿墙。
- `MissionDirector.test.ts`：调查节点完成、可选证据收集、三种 approach 推断、完成一次性回调。
- `StoryEngine.action.test.ts`：`#action` 识别、结果写回变量、之后 Ink 分支正确。
- `GameSession.action.test.ts`：不能用 `advance()` 跳过未完成 action；重复提交被拒；保存/载入兼容。
- `ActionLayer.lifecycle.test.tsx`：挂载/卸载后移除键鼠事件、指针锁、动画循环与音频，且不会再写回结果。
- Playwright 手动/自动实机 smoke：真实 WebGL 2 浏览器进入 action、切换视角、攻击/交互、结束关卡、快速存档/读档、退出；CI 无 GPU 时使用针对逻辑的 mock 测试，勿假称完成了真实画面测试。
- Story lint：引用未知 missionId 时报错，注册而未引用的 mission 警告；路线图显示 action 节点。

## 14. 最优先规避的风险

1. **范围失控**：不因为《几猫》包含 FPS 就立刻重建完整开放世界/大型 Boss；首关仅做短小闭环。
2. **叙事冲突**：必须核对原剧本中的已发生/未发生事件，不能让玩家提前遇到本应剧情后出现的角色、敌人或遗物。
3. **主角形象冲突**：第三人称优先使用黑面具形象；正式人设确认前不公开定型面部。
4. **输入冲突**：原 GameScreen 的 Ctrl、Esc、Backspace、右键菜单与全局手柄映射可能抢占 3D 输入。
5. **存档破坏**：3D 结果交给 Ink 一次性结算；中途重载按安全入口重开，不能半保存半发奖励。
6. **3D 资源质量**：AI 生成图不等于可用于碰撞、动画、LOD 的 3D 模型；GLB 需单独验收。
7. **WebGL 性能与恢复**：独立渲染器生命周期、上下文丢失、浏览器兼容性和低画质可回退。
8. **《几猫》代码复用**：其源码是压缩单文件和带内置 Three.js 代码的成品；可研究机制，不应该直接大块拷贝进主工程，也需审查第三方依赖许可。

## 15. 三份按阶段执行的开发 AI 指令

### Prompt A：3D 基础架构 + 双视角（先执行）

> 以本项目最新 WOTWR 源码为唯一改动基线。先阅读 package.json、vite.config.ts、src/screens/game/GameScreen.tsx、src/engine/story/StoryEngine.ts、src/engine/session.ts、src/app/input.ts、src/app/Stage.tsx、src/screens/game/BattleLayer.tsx 和 docs/启示录-完整游戏设计文稿-GDD-v1.0.md。检查 Git 未提交更改，禁止覆盖和批量格式化无关文件。仅新增 src/minigames/action3d 的独立灰盒 3D 测试入口：使用 Three.js + TypeScript，先验证 Vite 模块及 WebGL2，选用 kinematic collision；一个玩家实体、FPS/TPS 双相机、WASD、鼠标视角、跳跃、奔跑、蹲伏、V 切换、Esc 暂停，具备正确的资源清理。场景只用几何体和灯光。暂不修改正式 Ink、不做敌人和剧情、不集成卡牌。不影响原 App 行为。提交源码变化清单、手动运行步骤、测试/构建结果及遗留问题。验收包括：100 次视角切换与 10 次进入退出，无穿墙、黑屏、事件监听和 rAF 泄漏；原 `npm run check` 与 build 通过。

### Prompt B：实时玩法与关卡闭环（A 验收后执行）

> 基于已完成的 action3d 基座，新建 gear_factory_01 灰盒地图，完成机械巡逻兵与悬浮警戒装置两种敌人、LOS/警戒/追击状态、暗寂远程攻击和受击反馈、两个必需调查节点、一个可选证据及撤离出口。支持潜行、正面突击或混合打法，通关不要求消灭所有敌人。新增 ActionStartContext/ActionResult 类型并由关卡单次调用 onFinish(result)，数据包含 status、approach、alertsTriggered、evidenceFound 等。先在开发模式运行，不修改正式剧情。增加纯逻辑单测和真实浏览器手动测试说明，验证 FPS/TPS 命中与物理一致性。

### Prompt C：与 Ink 集成（B 验收后执行）

> 阅读 WOTWR StoryEngine/LineMeta/GameSession/GameScreen、原 Ink 第二章和 story:lint/asset collector。新增 #action:missionId 节拍、ActionLayer 懒加载、finishAction(result) 与有限的 Ink 结果变量；禁止把 Three.js 对象写入存档。先在独立测试 knot 做剧情→3D→剧情闭环，完成老存档兼容、自动/快进拦截、BGM 和指针锁恢复、重复结算防护、未知任务 ID lint 报错和测试后，再选择第二章实际可达分支插入；不可无条件覆盖所有玩家路线。补充构建、单测、剧情路径与新旧存档回归报告。

## 16. 外部技术参考（2026-11 校核）

- Three.js 官方安装与 Vite： https://threejs.org/manual/pages/installation.html
- Three.js WebGLRenderer：https://threejs.org/docs/pages/WebGLRenderer
- Three.js WebGPURenderer 发展现状（首批暂不采用）：https://threejs.org/manual/pages/webgpurenderer
- Rapier JavaScript Getting Started：https://www.rapier.rs/docs/user_guides/javascript/getting_started_js/
- Rapier Character Controller：https://github.com/dimforge/rapier/blob/master/website/docs/user_guides/templates/character_controller.mdx

---

**执行推荐**：冻结 v1 的“齿轮之城·黑白面具·机械工厂”垂直切片范围；在不动正式 Ink 的前提下先完成灰盒与双视角；通过测试后才向原剧情回灌。所有数值均属原型参数，须由实际游玩和性能数据调整。
