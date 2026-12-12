# 剧本写作说明

剧本是 [Ink](https://github.com/inkle/ink/blob/master/Documentation/WritingWithInk.md) 文件，位于 `src/story/ink/`。可以用任意文本编辑器，也可以用官方编辑器 [Inky](https://github.com/inkle/inky) 打开 `main.ink` 单独试玩（卡牌、成就等外部函数在 Inky 里用 `main.ink` 末尾的兜底实现，战斗会直接跳过）。

开发服务器（`npm run dev`）运行时，保存 `.ink` 会自动重新编译并刷新。

## 文件组织

- `main.ink`：入口。声明外部函数和战斗结果变量，`INCLUDE` 各场景文件，然后 `-> chapter_0_scene_0` 开始。
- 每个场景一个文件、一个 knot，knot 名与文件名相同（如 `chapter_0_scene_2_1`）。新增场景时：新建文件，在 `main.ink` 加一行 `INCLUDE`，并从前一个场景跳转过来。
- 场景里每个「节点」是一个 stitch（`= 节点名`），节点名在全剧本内唯一。跨场景跳转写全名：`-> chapter_0_scene_2_1.darkblade_57`。

knot 开头写场景标签：

```ink
=== chapter_0_scene_2_1 ===
#title:第2章第1幕:齿轮之城
#scene:chapter_0_scene_2_1
```

进入新场景（`#scene`）时，背景、音乐、立绘全部清空。

## 行标签

每句台词末尾用标签描述画面。没写的项沿用上一句；写 `none` 表示清除。

| 标签 | 含义 | 示例 |
| --- | --- | --- |
| `#id:` | 节点 id，等于 stitch 名。存档、已读、图鉴规则都用它 | `#id:darkblade_8` |
| `#speaker:` | 说话人；`旁白` 或 `none` 不显示名牌 | `#speaker:光泠` |
| `#bg:` | 背景，相对 `images/background/` | `#bg:sc2.1/2-1-3.webp` |
| `#left:` `#center:` `#right:` | 立绘，相对 `images/sprite/` | `#left:guangling/smile.webp` |
| `#bgm:` | 背景音乐，`bgm/` 下的文件名，可省略 `.mp3` | `#bgm:bgm12` |
| `#sfx:` | 一次性音效 | `#sfx:tanqi` |
| `#video:` | 播放过场视频（`video/` 下），可跳过 | `#video:poem.mp4` |
| `#game:` | 开始战斗，值为 `src/story/battles.ts` 中的键 | `#game:chapter_0_scene_2_1.test_game1` |
| `#autosave` | 经过此句时自动存档，可带描述 | `#autosave:进入山林` |
| `#alias:` | 迁移前的旧节点 id（仅为兼容旧图鉴规则保留） | |

示例：

```ink
= trial_intro
那么，您准备好接受考验了吗？ #id:trial_intro #speaker:光泠 #left:guangling/smile.webp #autosave
    + [尽管来吧。]
        -> chapter_0_scene_1_0.trial_accept
    + {has_card("enlightenment")} [我已经得到了启示。]
        -> chapter_0_scene_1_0.trial_skip
    + [还没有。]
        -> chapter_0_scene_1_0.trial_wait
```

选项用 `+`（可重复出现）。`{条件}` 写在方括号前面，不满足的选项不显示。如果所有选项都被条件过滤掉，故事会直接走到结局画面，所以带条件的选项旁边要留一个无条件的选项，或者在选项之后写一个兜底跳转。剧本检查不会发现这种情况。

## 外部函数

在 `main.ink` 中声明，由游戏实现：

| 函数 | 作用 |
| --- | --- |
| `has_card(id)` / `card_count(id)` | 查询背包中的卡牌 |
| `add_card(id, n)` / `remove_card(id, n)` | 增减卡牌，会弹出提示 |
| `has_achievement(id)` | 查询成就（档案级，跨存档） |
| `unlock_achievement(id)` | 解锁成就，会弹出提示 |

```ink
{ not has_card("punch"):
    ~ add_card("punch", 3)
}
~ unlock_achievement("ending_1")
```

卡牌 id 见 `src/minigames/card_game/data/CardData.ts`，成就 id 见 `src/data/achievements.ts`。写错 id 时剧本检查会报错。

## 战斗

1. 在 `src/story/battles.ts` 加一项配置，键名用「场景.节点」，配置敌人、卡组、背景、音乐、战斗中的剧情事件。
2. 在剧本对应台词上写 `#game:键名`。玩家会先看到这句台词，然后进入选卡和对战。
3. 战斗结束后，引擎写入以下变量并继续剧本，紧接着用条件分支：

```ink
你们肯定是"上面"派来追踪我的！ #id:test_game1 #speaker:？ #game:chapter_0_scene_2_1.test_game1
    { game_score > 0:
        -> chapter_0_scene_2_1.darkblade_57
    }
    -> chapter_0_scene_2_1.false_1
```

| 变量 | 含义 |
| --- | --- |
| `game_score` | 大于 0 为胜利（在选卡界面取消也算失败） |
| `game_turn` / `game_total_turns` | 结束时的回合数 |
| `game_player_hp` / `game_player_max_hp` | 玩家剩余/最大生命 |
| `game_opponent_hp` / `game_opponent_max_hp` | 对手剩余/最大生命 |

战斗相关成就在胜利分支里用 `~ unlock_achievement(...)` 解锁。

## 成就、图鉴与音乐鉴赏

- **成就**（`src/data/achievements.ts`）：用 `a(id, 分类, 中文名, 英文名, 中文描述, 英文描述)` 定义，分类为 `ending` / `item` / `battle` / `special`。剧本中没有获得途径的成就要把第 7 个参数设为 `true`（未实装），否则剧本检查报错。
- **卡牌图鉴**（`src/data/cardUnlocks.ts`）：玩家经过某节点（`node`）或进入某场景（`scene`）后，对应卡牌在图鉴中可见。
- **音乐鉴赏**（`src/data/music.ts`）：剧情里播放过的曲目自动解锁。剧情中不会播放的曲目要标记 `free`（一开始就解锁），否则永远无法解锁。

## 检查与调试

- `npm run story:lint`：编译剧本并检查引用（文件、卡牌、成就、战斗、图鉴、音乐），每次改完剧本都应运行。
- `npm run story:graph`：重新生成 `docs/story-graph.md` 流程图，用于检查分支走向。
- 游戏中按 F8 打开调试面板（先在设置里打开「开发者工具」）：显示当前场景和节点，可跳转到任意节点、增减背包卡牌。注意：跳转只改剧情位置，不会补发之前应获得的卡牌。
