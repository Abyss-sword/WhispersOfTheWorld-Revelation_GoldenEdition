// 《世界的低语：启示录》剧本入口
// 由旧版 TypeScript 剧本一次性转换而来，此后直接手工维护各 .ink 文件（写法见 docs/writing-story.md）。
//
// 行标签约定（引擎据此驱动画面，值为 none 表示清除）：
//   #id:节点id  #speaker:说话人  #bg:背景  #bgm:音乐  #sfx:音效
//   #left/#center/#right:立绘  #video:视频文件  #game:战斗id  #autosave[:描述]
// knot 顶部：#title:场景标题  #scene:场景id（进入场景时重置背景/音乐/立绘）

EXTERNAL has_card(id)
EXTERNAL card_count(id)
EXTERNAL add_card(id, n)
EXTERNAL remove_card(id, n)
EXTERNAL has_achievement(id)
EXTERNAL unlock_achievement(id)

// 小游戏结束后由引擎写入
VAR game_score = 0
VAR game_turn = 0
VAR game_total_turns = 0
VAR game_player_hp = 0
VAR game_player_max_hp = 0
VAR game_opponent_hp = 0
VAR game_opponent_max_hp = 0

// 临阵脱逃：拒绝考验、匆匆离开、退缩。三次都发生后解锁「逃生」
VAR fled_trial = false
VAR fled_away = false
VAR fled_back = false

INCLUDE chapter_0_scene_0.ink
INCLUDE chapter_0_scene_1_0.ink
INCLUDE chapter_0_scene_2_0.ink
INCLUDE chapter_0_scene_2_1.ink
INCLUDE chapter_0_scene_3_0.ink
INCLUDE chapter_0_scene_4_0.ink

-> chapter_0_scene_0

// ── 外部函数的 Ink 兜底实现：仅在 Inky 等编辑器里单独试玩时使用 ──
=== function has_card(id) ===
~ return false
=== function card_count(id) ===
~ return 0
=== function add_card(id, n) ===
~ return
=== function remove_card(id, n) ===
~ return
=== function has_achievement(id) ===
~ return false
=== function unlock_achievement(id) ===
~ return

=== function mark_flee() ===
{ fled_trial and fled_away and fled_back:
    ~ unlock_achievement("escape_3_times")
}
~ return 0
