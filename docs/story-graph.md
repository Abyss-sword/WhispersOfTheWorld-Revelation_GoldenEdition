# 剧情结构图

> 由 `npm run story:graph` 根据 `src/story/ink/*.ink` 生成，请勿手改。

## 场景总览

```mermaid
flowchart LR
  chapter_0_scene_0["序章<br/><small>chapter_0_scene_0</small>"]
  chapter_0_scene_1_0["第一章第1幕<br/><small>chapter_0_scene_1_0</small>"]
  chapter_0_scene_2_0["第一章第2幕<br/><small>chapter_0_scene_2_0</small>"]
  chapter_0_scene_2_1["第二章<br/><small>chapter_0_scene_2_1</small>"]
  chapter_0_scene_3_0["第三章<br/><small>chapter_0_scene_3_0</small>"]
  chapter_0_scene_4_0["终章<br/><small>chapter_0_scene_4_0</small>"]
  END((结束))
  chapter_0_scene_0 -->|1| chapter_0_scene_1_0
  chapter_0_scene_1_0 -->|1| chapter_0_scene_2_1
  chapter_0_scene_1_0 -->|3| chapter_0_scene_2_0
  chapter_0_scene_2_0 -->|1| chapter_0_scene_2_1
  chapter_0_scene_2_1 -->|3| chapter_0_scene_3_0
  chapter_0_scene_2_1 -->|1| chapter_0_scene_0
  chapter_0_scene_3_0 -->|3| chapter_0_scene_0
  chapter_0_scene_3_0 -->|4| chapter_0_scene_4_0
  chapter_0_scene_3_0 -->|1| END
  chapter_0_scene_4_0 -->|7| END
  chapter_0_scene_4_0 -->|1| chapter_0_scene_0
```

## 序章（chapter_0_scene_0）

84 个节点，合并后 4 块。

```mermaid
flowchart TD
  node0["node0 … meet_girl<br/>(42 句)<br/><small>（点击或者空格可以推进剧情，长按空格…</small>"]
  node0 -->|"你是谁？"| ask_who_is_she
  node0 -->|"......为什么要等我？"| node42
  ask_who_is_she["ask_who_is_she<br/><small>嗯，您可以叫我光泠。出于某种原因，在…</small>"]
  ask_who_is_she --> node42
  node42["node42 … node53<br/>(12 句)<br/><small>您真的对您的处境一无所知吗？还是说，…</small>"]
  node42 -->|"发生了什么灾难？为什么会变成这样糟糕的情况？"| node54
  node54["node54 … node77<br/>(29 句)<br/><small>很抱歉，关于这背后更深层次的真相，我…</small>"]
  X_chapter_0_scene_1_0_video_node_0>"→ 第一章第1幕<br/><small>video_node_0</small>"]
  node54 --> X_chapter_0_scene_1_0_video_node_0
```

## 第一章第1幕（chapter_0_scene_1_0）

193 个节点，合并后 12 块。

```mermaid
flowchart TD
  video_node_0(["🎬 video_node_0 … lightling_13_1<br/>(144 句)<br/><small>进入斑牛镇</small>"])
  video_node_0 -->|"尽管来吧。"| branch_1_1
  video_node_0 -->|"不，也许这是一个陷阱呢。"| stone_refuse_1
  stone_refuse_1["stone_refuse_1 … stone_refuse_10<br/>(10 句)<br/><small>也许是吧。但我们似乎也别无他法。</small>"]
  X_chapter_0_scene_2_1_video_node_0>"→ 第二章<br/><small>video_node_0</small>"]
  stone_refuse_1 --> X_chapter_0_scene_2_1_video_node_0
  branch_1_1["branch_1_1 … branch_1_19<br/>(20 句)<br/><small>您不会退缩的，我就知道。</small>"]
  branch_1_1 --> test_game1
  test_game1[["⚔ test_game1<br/><small>只有通过我的考验才能进入村庄</small>"]]
  test_game1 -->|"game_score   0"| happy1
  test_game1 -->|"game_score  = 0"| sad1
  happy1["happy1<br/><small>基础考验通过了。你可以直接进村，也可…</small>"]
  happy1 -->|"接受终极考验"| test_game2
  happy1 -->|"结束考验，继续旅程"| stone_trials_depart
  stone_trials_depart["stone_trials_depart<br/><small>我收起卡牌，和光泠一起向村庄走去。</small>"]
  X_chapter_0_scene_2_0_video_node_0>"→ 第一章第2幕<br/><small>video_node_0</small>"]
  stone_trials_depart --> X_chapter_0_scene_2_0_video_node_0
  sad1["sad1<br/><small>基础考验还未通过。准备好了就再来。</small>"]
  sad1 -->|"回到基础考验"| test_game1
  test_game2[["⚔ test_game2<br/><small>迎接我的终极挑战吧</small>"]]
  test_game2 -->|"game_score   0"| test1
  test_game2 -->|"game_score  = 0"| branch_1_21
  test1["test1<br/><small>恭喜全部通过巨石的考验</small>"]
  test1 --> X_chapter_0_scene_2_0_video_node_0
  branch_1_20["branch_1_20<br/><small>刹那间，一股强大的力量将我击倒在地，…</small>"]
  branch_1_20 --> branch_1_21
  branch_1_21["branch_1_21<br/><small>我失败了。</small>"]
  branch_1_21 -->|"重新接受巨石的终极考验"| test_game2
  branch_1_21 -->|"继续前行"| branch_1_22
  branch_1_22["branch_1_22 … branch_1_32<br/>(11 句)<br/><small>…………</small>"]
  branch_1_22 --> X_chapter_0_scene_2_0_video_node_0
```

## 第一章第2幕（chapter_0_scene_2_0）

224 个节点，合并后 8 块。

```mermaid
flowchart TD
  video_node_0(["🎬 video_node_0 … nursing_home_3<br/>(16 句)<br/><small>进入村庄</small>"])
  video_node_0 -->|"好。"| nursing_home_3_1
  video_node_0 -->|"不用了。"| nursing_home_3_2
  nursing_home_3_1["nursing_home_3_1 … nursing_home_3_1_2<br/>(3 句)<br/><small>院长点点头，准备让我把握这最后的机会…</small>"]
  nursing_home_3_1 --> ending
  nursing_home_3_2["nursing_home_3_2 … nursing_home_3_2_1<br/>(2 句)<br/><small>我感觉有些疲倦了。</small>"]
  nursing_home_3_2 --> ending
  ending["ending … altar_40_3<br/>(185 句)<br/><small>老实说，我是真的感到困倦，眼皮沉重。</small>"]
  ending -->|"接受巫婆的考验"| test_game3
  test_game3[["⚔ test_game3<br/><small>就让我看看你的觉悟吧！</small>"]]
  test_game3 -->|"game_score   0"| altar_41
  test_game3 -->|"game_score  = 0"| repeat
  altar_41["altar_41 … altar_42_1<br/>(4 句)<br/><small>你战胜了巫婆。</small>"]
  altar_41 -->|"收下"| altar_43_1
  repeat["repeat<br/><small>你失败了</small>"]
  repeat -->|"请重新挑战"| test_game3
  altar_43_1["altar_43_1 … altar_54<br/>(12 句)<br/><small>将这始源之心握在手中，隐约能感受到不…</small>"]
  X_chapter_0_scene_2_1_video_node_0>"→ 第二章<br/><small>video_node_0</small>"]
  altar_43_1 --> X_chapter_0_scene_2_1_video_node_0
```

## 第二章（chapter_0_scene_2_1）

892 个节点，合并后 19 块。

```mermaid
flowchart TD
  video_node_0(["🎬 video_node_0 … darkblade_56_2<br/>(66 句)<br/><small>齿轮之城外围</small>"])
  video_node_0 -->|"与?进行战斗"| test_game1
  test_game1[["⚔ test_game1<br/><small>你们肯定是“上面”派来追踪我的！</small>"]]
  test_game1 -->|"game_score   0"| darkblade_57
  test_game1 -->|"game_score  = 0"| false_1
  false_1["false_1<br/><small>你失败了</small>"]
  false_1 -->|"重新战斗"| test_game1
  darkblade_57["darkblade_57 … darkblade_103_2<br/>(51 句)<br/><small>你战胜了“？”。</small>"]
  darkblade_57 -->|"还有比战败和赶尽杀绝更可怕的事情吗？"| darkblade_105
  darkblade_105["darkblade_105 … darkblade_115_1<br/>(16 句)<br/><small>是的。为什么获得完全胜利的机械体们没…</small>"]
  darkblade_105 -->|"“永昼之瞳”!?"| darkblade_117
  darkblade_117["darkblade_117 … darkblade_144<br/>(31 句)<br/><small>没错。塔通过吸收永昼之瞳中蕴藏的能量…</small>"]
  darkblade_117 -->|"我想我们也许得另作打算了。"| darkblade_145_1
  darkblade_117 -->|"那还用说，我就是为了拿下永昼之瞳而来的。"| darkblade_145_2
  darkblade_145_1["darkblade_145_1 … darkblade_159_1<br/>(17 句)<br/><small>愿闻其详。</small>"]
  X_chapter_0_scene_3_0_video_node_0>"→ 第三章<br/><small>video_node_0</small>"]
  darkblade_145_1 --> X_chapter_0_scene_3_0_video_node_0
  darkblade_145_2["darkblade_145_2 … darkblade_216_2_1_1<br/>(94 句)<br/><small>英雄可不能临阵脱逃啊！</small>"]
  darkblade_145_2 -->|"袖手旁观"| darkblade_154_2_1
  darkblade_145_2 -->|"阻止人类的行为"| darkblade_154_2_2
  darkblade_154_2_1["darkblade_154_2_1 … darkblade_183_2_1<br/>(31 句)<br/><small>我对这个人有印象，他就是那个差点被干…</small>"]
  darkblade_154_2_1 --> X_chapter_0_scene_3_0_video_node_0
  darkblade_154_2_2["darkblade_154_2_2 … darkblade_193_2_2_1<br/>(50 句)<br/><small>一个闪身，将那人手中的刀夺下来。</small>"]
  darkblade_154_2_2 -->|"我接受你的邀请。"| darkblade_193_2_2_2
  darkblade_154_2_2 -->|"让我考虑一下。"| darkblade_193_2_2_3
  darkblade_193_2_2_2["darkblade_193_2_2_2<br/><small>很好，欢迎你们的加入。</small>"]
  darkblade_193_2_2_2 --> darkblade_194_2_2_2
  darkblade_193_2_2_3["darkblade_193_2_2_3<br/><small>没关系，现在并不需要急于决定.等你考…</small>"]
  darkblade_193_2_2_3 --> darkblade_194_2_2_2
  darkblade_194_2_2_2["darkblade_194_2_2_2 … darkblade_281_2_2_2<br/>(107 句)<br/><small>我们的组织名叫“破晓”。</small>"]
  darkblade_194_2_2_2 -->|"“国王”"| darkblade_283_2_2_2
  darkblade_283_2_2_2["darkblade_283_2_2_2 … darkblade_285_2_2<br/>(3 句)<br/><small>不知何处传来的钟声不断捶打着塔内的穹…</small>"]
  darkblade_283_2_2_2 -->|"去击败国王吧"| test_game4
  test_game4[["⚔ test_game4<br/><small>成为我的奴隶吧！</small>"]]
  test_game4 -->|"game_score   0"| battle_1_1
  test_game4 -->|"game_score  = 0"| battle_2_1
  battle_1_1["battle_1_1 … battle_1_49_2_1__2<br/>(345 句)<br/><small>你成功战胜了国王！</small>"]
  battle_1_1 -->|"永昼之瞳（eye_of_eternal_sun）"| battle_1_49_2_1_1_2_3
  battle_1_49_2_1_1_2_3["battle_1_49_2_1_1_2_3 … battle_1_74<br/>(57 句)<br/><small>还有最后一个问题......</small>"]
  battle_1_49_2_1_1_2_3 --> X_chapter_0_scene_3_0_video_node_0
  battle_2_1["battle_2_1<br/><small>你被国王打败了！</small>"]
  battle_2_1 -->|"重新挑战国王"| test_game4
  battle_2_1 -->|"放弃抗争"| battle_2_2
  battle_2_2["battle_2_2 … battle_2_18<br/>(18 句)<br/><small>如海啸般狂暴的剧痛不停撕扯着神经。</small>"]
  X_chapter_0_scene_0_node0>"→ 序章<br/><small>node0</small>"]
  battle_2_2 --> X_chapter_0_scene_0_node0
```

## 第三章（chapter_0_scene_3_0）

572 个节点，合并后 40 块。

```mermaid
flowchart TD
  video_node_0(["🎬 video_node_0 … mountain_20<br/>(21 句)<br/><small>诡异的山林间</small>"])
  video_node_0 -->|"呃啊，你的力量让我感到无比的恐惧。"| mountain_21_1
  video_node_0 -->|"呵呵，恶鬼尚且不怕，怎么会怕你。"| mountain_21_2
  mountain_21_1["mountain_21_1 … mountain_31_6<br/>(18 句)<br/><small>看来你也是个邪恶的家伙。</small>"]
  mountain_21_1 --> mountain_35
  mountain_21_2["mountain_21_2 … mountain_34_5<br/>(17 句)<br/><small>哦？总有些事物，是比恶鬼更可怖的。</small>"]
  mountain_21_2 --> mountain_35
  mountain_35["mountain_35 … mountain_92<br/>(64 句)<br/><small>与光泠交谈着前进，忽然隐约感知到远方…</small>"]
  mountain_35 -->|"也许......你说得对。或许这一切根本毫无意义…"| mountain_93_1
  mountain_35 -->|"惟有前行，才能超越。"| mountain_93_2
  mountain_93_1["mountain_93_1 … mountain_110_1_dead<br/>(21 句)<br/><small>脑海里回荡着梅菲斯特的话语。</small>"]
  X_chapter_0_scene_0_node0>"→ 序章<br/><small>node0</small>"]
  mountain_93_1 --> X_chapter_0_scene_0_node0
  mountain_93_2["mountain_93_2 … mountain_112_2<br/>(25 句)<br/><small>心怀决意，向梅菲斯特作出回应。</small>"]
  mountain_93_2 --> test_game4
  test_game4[["⚔ test_game4<br/><small>我将亲手撕碎你那可笑的意志！</small>"]]
  test_game4 -->|"game_score   0"| victory
  test_game4 -->|"game_score  = 0"| fail
  victory["victory<br/><small>你成功战胜了死神</small>"]
  victory -->|"继续前进"| mountain_114_2_2
  fail["fail<br/><small>你失败了</small>"]
  fail -->|"请重新挑战"| test_game4
  fail -->|"安详离世"| mountain_114_2_1
  mountain_114_2_1["mountain_114_2_1 … mountain_117_2_1_dead<br/>(5 句)<br/><small>被巨大的冲击力震飞，重重地甩在地上，…</small>"]
  mountain_114_2_1 --> X_chapter_0_scene_0_node0
  mountain_114_2_2["mountain_114_2_2 … mountain_139_2_2<br/>(36 句)<br/><small>融合光泠的力量的暗寂刺穿了梅菲斯特的…</small>"]
  mountain_114_2_2 -->|"等等。"| mountain_140_2_2_1
  mountain_114_2_2 -->|"走吧。我会斩断一切阻碍。"| mountain_140_2_2_2
  mountain_140_2_2_1["mountain_140_2_2_1 … mountain_151_2_2_1<br/>(12 句)<br/><small>我觉得还是太危险了。</small>"]
  X_chapter_0_scene_4_0_video_node_0>"→ 终章<br/><small>video_node_0</small>"]
  mountain_140_2_2_1 --> X_chapter_0_scene_4_0_video_node_0
  mountain_140_2_2_2["mountain_140_2_2_2 … mountain_149_2_2_2<br/>(12 句)<br/><small>将暗寂化为黑色巨炮，在光芒中轰飞了青…</small>"]
  mountain_140_2_2_2 -->|"与鬼怪发生战斗"| test_game5
  test_game5[["⚔ test_game5<br/><small>鎴戜滑浼氬湪浣犱滑鐨勫潫澶翠笂韫﹁开…</small>"]]
  test_game5 -->|"game_score   0"| victory_1
  test_game5 -->|"game_score  = 0"| fail_1
  victory_1["victory_1 … mountain_176<br/>(44 句)<br/><small>你战胜了鬼怪</small>"]
  victory_1 -->|"我们得好好想想，怎么面对这个前所未有的强敌。"| mountain_177_2
  victory_1 -->|"该到此为止了。"| mountain_177_1
  fail_1["fail_1<br/><small>你失败了</small>"]
  fail_1 -->|"重新挑战"| test_game5
  mountain_177_1["mountain_177_1 … mountain_203_1<br/>(38 句)<br/><small>内心感到前所未有的恐惧，却没有发现一…</small>"]
  mountain_177_1 --> X_chapter_0_scene_4_0_video_node_0
  mountain_177_2["mountain_177_2 … mountain_196_2<br/>(25 句)<br/><small>看来你并没有被吓退。</small>"]
  mountain_177_2 --> test_game6
  mountain_197_2_3["mountain_197_2_3 … mountain_216_2_3<br/>(19 句)<br/><small>啊啊啊啊啊啊——</small>"]
  mountain_197_2_3 --> mountain_217_2_3
  mountain_197_2_1["mountain_197_2_1 … mountain_206_2_1_dead<br/>(13 句)<br/><small>战斗并不像想象中的那样顺利。</small>"]
  mountain_197_2_1 --> X_chapter_0_scene_0_node0
  mountain_197_2_2["mountain_197_2_2 … mountain_248_2_2<br/>(60 句)<br/><small>战斗并不像想象中的那样顺利。</small>"]
  mountain_197_2_2 -->|"挺开心的。"| mountain_249_2_2_2
  mountain_197_2_2 -->|"马马虎虎。"| mountain_249_2_2_1
  mountain_249_2_2_1["mountain_249_2_2_1<br/><small>是吗？</small>"]
  mountain_249_2_2_1 --> mountain_250_2_2
  mountain_249_2_2_2["mountain_249_2_2_2<br/><small>是吗？太好了。</small>"]
  mountain_249_2_2_2 --> mountain_250_2_2
  mountain_250_2_2["mountain_250_2_2 … mountain_261_2_2<br/>(14 句)<br/><small>她不知为何开始反问过来。</small>"]
  END_0((结束))
  mountain_250_2_2 --> END_0
  mountain_217_2_3["mountain_217_2_3<br/><small>而另一个恶魂，却径直冲向了光泠所在的…</small>"]
  mountain_217_2_3 -->|"先去保护光泠。（获得“并肩守护”：防御反击）"| mountain_218_2_3_1
  mountain_217_2_3 -->|"先去夺取泪滴。（获得“孤注锋芒”：以伤换攻）"| mountain_218_2_3_2
  mountain_218_2_3_1["mountain_218_2_3_1 … resolve_shared_guard<br/>(13 句)<br/><small>可恶啊！</small>"]
  mountain_218_2_3_1 --> protect_resolve_trial
  protect_resolve_trial[["⚔ protect_resolve_trial<br/><small>暗寂的护刃与光泠的力量同时展开。恶魂…</small>"]]
  protect_resolve_trial -->|"game_score   0"| protect_resolve_won
  protect_resolve_trial --> protect_resolve_failed
  protect_resolve_won["protect_resolve_won … mountain_245_2_3_1<br/>(23 句)<br/><small>你刚才留给我的位置，我记住了。接下来…</small>"]
  protect_resolve_won -->|"终焉之泪（Tear of Terminus）！"| mountain_246_2_3_1
  protect_resolve_failed["protect_resolve_failed<br/><small>护刃被震散，光泠拉着我退开半步。恶魂…</small>"]
  protect_resolve_failed -->|"重新配合，继续挡住它。"| protect_resolve_trial
  protect_resolve_failed -->|"返回刚才的分歧，重新决定。"| resolve_reconsider
  mountain_246_2_3_1["mountain_246_2_3_1 … mountain_258_2_3_1<br/>(19 句)<br/><small>没想到恶魂竟然没有将它毁掉。</small>"]
  mountain_246_2_3_1 --> X_chapter_0_scene_4_0_video_node_0
  mountain_218_2_3_2["mountain_218_2_3_2 … resolve_seize_momentum<br/>(5 句)<br/><small>不管了，先把关键之物拿到手再说！</small>"]
  mountain_218_2_3_2 --> seize_resolve_trial
  seize_resolve_trial[["⚔ seize_resolve_trial<br/><small>退路在身后合拢。我要在恶魂吞尽泪滴之…</small>"]]
  seize_resolve_trial -->|"game_score   0"| seize_resolve_won
  seize_resolve_trial --> seize_resolve_failed
  seize_resolve_won["seize_resolve_won … mountain_237_2_3_2<br/>(22 句)<br/><small>长戟终于压过了恶魂的防备。疼痛仍在，…</small>"]
  seize_resolve_won -->|"毁掉“蚀心刃”"| mountain_238_2_3_2_2
  seize_resolve_won -->|"捡起“蚀心刃”"| mountain_238_2_3_2_1
  seize_resolve_failed["seize_resolve_failed<br/><small>强行前冲的身体先一步失去了力气。我借…</small>"]
  seize_resolve_failed -->|"重新蓄势，再试一次。"| seize_resolve_trial
  seize_resolve_failed -->|"返回刚才的分歧，重新决定。"| resolve_reconsider
  resolve_reconsider["resolve_reconsider<br/><small>回到作出决定的那一刻。这一次，要先守…</small>"]
  resolve_reconsider --> mountain_217_2_3
  mountain_238_2_3_2_1["mountain_238_2_3_2_1<br/><small>拿起匕首的一瞬，脑海中就出现了它的名…</small>"]
  mountain_238_2_3_2_1 -->|"蚀心刃（Cor Corrumpens）!"| mountain_239_2_3_2_1
  mountain_239_2_3_2_1["mountain_239_2_3_2_1 … mountain_243_2_3_2_1<br/>(5 句)<br/><small>从蚀心刃中溢散出一种奇异的能量，让我…</small>"]
  mountain_239_2_3_2_1 --> mountain_244_2_3_2
  mountain_238_2_3_2_2["mountain_238_2_3_2_2 … mountain_243_2_3_2_2<br/>(6 句)<br/><small>将暗寂化为硕大的黑色拳头，狠狠地从半…</small>"]
  mountain_238_2_3_2_2 --> mountain_244_2_3_2
  mountain_244_2_3_2["mountain_244_2_3_2 … mountain_261_2_3_2<br/>(20 句)<br/><small>你......</small>"]
  mountain_244_2_3_2 --> X_chapter_0_scene_4_0_video_node_0
  test_game6[["⚔ test_game6<br/><small>吃掉你们</small>"]]
  test_game6 -->|"(game_score  = 1) and (g…"| mountain_197_2_3
  test_game6 -->|"(game_score  = 0) and (g…"| mountain_197_2_2
  test_game6 -->|"(game_score  = 0) and (g…"| mountain_197_2_1
```

## 终章（chapter_0_scene_4_0）

1009 个节点，合并后 28 块。

```mermaid
flowchart TD
  video_node_0["video_node_0 … resolve_memory<br/>(2 句)<br/><small>重返斑牛镇的路上</small>"]
  video_node_0 -->|"has_card(#quot;shared_guard#quot;)"| resolve_memory_guard
  video_node_0 -->|"has_card(#quot;seize_momentum…"| resolve_memory_seize
  video_node_0 --> video_node
  resolve_memory_guard["resolve_memory_guard<br/><small>洞窟里，你先回到了我身前。这一次，也…</small>"]
  resolve_memory_guard --> video_node
  resolve_memory_seize["resolve_memory_seize<br/><small>我还记得你冲向泪滴时的样子。最后一战…</small>"]
  resolve_memory_seize --> video_node
  video_node(["🎬 video_node … battle_shadow_4_2<br/>(56 句)<br/><small>播放视频</small>"])
  video_node -->|"另一把暗寂？"| battle_shadow_5
  battle_shadow_5["battle_shadow_5 … battle_shadow_27<br/>(29 句)<br/><small>那黑红之影，与自己的暗寂长得别无二致…</small>"]
  battle_shadow_5 -->|"你真的没有在欺骗我吗？ ⟨(has_card(#quot;…"| battle_shadow_28_1
  battle_shadow_5 -->|"我会努力去追寻这一切的真相。"| battle_shadow_28_2
  battle_shadow_28_1["battle_shadow_28_1 … battle_shadow_32_1<br/>(5 句)<br/><small>或者说，这一切，到底是不是对我的愚弄…</small>"]
  battle_shadow_28_1 -->|"has_card(#quot;darkness_erosi…"| battle_shadow_33
  battle_shadow_28_1 -->|"否则"| battle_shadow_33_1
  battle_shadow_33["battle_shadow_33 … battle_shadow_51_3<br/>(38 句)<br/><small>少女的使命是为何呢？世界的真相又为何…</small>"]
  battle_shadow_33 -->|"......"| battle_shadow_52
  battle_shadow_52["battle_shadow_52 … battle_shadow_60<br/>(16 句)<br/><small>没想到，居然会迎来这样的结局……分歧…</small>"]
  END_0((结束))
  battle_shadow_52 --> END_0
  battle_shadow_33_1["battle_shadow_33_1 … battle_shadow_40_1<br/>(8 句)<br/><small>你说得对，这一切只能由我自己决定。</small>"]
  battle_shadow_33_1 --> ending_1
  battle_shadow_28_2["battle_shadow_28_2 … battle_shadow_32_2<br/>(6 句)<br/><small>谜题的答案，可不会主动送上门来啊。</small>"]
  battle_shadow_28_2 --> ending_1
  ending_1["ending_1<br/><small>请让我与你同行，一同见证那未知的未来…</small>"]
  ending_1 -->|"但我更想要依靠人类自己的力量。"| ending_1_3
  ending_1 -->|"我想和你处于相同的时间，看向相同的世界。"| ending_1_4
  ending_1_3["ending_1_3 … ending_45_3<br/>(102 句)<br/><small>人类......自己的力量？</small>"]
  ending_1_3 -->|"灾厄之主(Dominus Calamitatis…"| ending_46_3
  ending_46_3["ending_46_3 … ending_114_3<br/>(70 句)<br/><small>空气骤然凝固，废墟仿佛因祂的出现而失…</small>"]
  END_1((结束))
  ending_46_3 --> END_1
  ending_1_4["ending_1_4 … ending_16_4_2<br/>(62 句)<br/><small>世上没有谁是完美的，相互扶持着走下去…</small>"]
  ending_1_4 -->|"灾厄之主(Dominus Calamitatis…"| ending_17_4
  ending_17_4["ending_17_4 … ending_31_4<br/>(15 句)<br/><small>空气骤然凝固，废墟仿佛因祂的出现而失…</small>"]
  ending_17_4 -->|"(has_achievement(#quot;item_h…"| ending_32_5
  ending_17_4 -->|"否则"| test_game8
  test_game8[["⚔ test_game8<br/><small>我会亲手将你打入深渊。</small>"]]
  test_game8 -->|"game_score  = 1"| ending_33_6
  test_game8 -->|"game_score  = 0"| ending_33_4
  ending_33_4["ending_33_4 … ending_103_4<br/>(79 句)<br/><small>漆黑的火焰燃烧在废墟之上，天地的裂痕…</small>"]
  END_2((结束))
  ending_33_4 --> END_2
  ending_32_5[["⚔ ending_32_5<br/><small>我会亲手将你打入深渊</small>"]]
  ending_32_5 -->|"((game_player_hp   0) an…"| ending_33_5
  ending_32_5 -->|"((game_player_hp   0) an…"| ending_33_6
  ending_32_5 -->|"(game_player_hp  = 0) an…"| ending_33_7
  ending_32_5 -->|"(game_player_hp  = 0) an…"| ending_33_8
  ending_33_5["ending_33_5 … ending_93_5<br/>(82 句)<br/><small>天地颤动，废墟在末日的轰鸣中崩塌。</small>"]
  ending_33_5 -->|"愿意"| ending_94_5_1
  ending_33_5 -->|"不愿意"| ending_94_5_2
  ending_94_5_1["ending_94_5_1<br/><small>呵呵......我就知道你会这么回答…</small>"]
  ending_94_5_1 --> ending_95_5
  ending_94_5_2["ending_94_5_2<br/><small>呵呵......你如果真的不愿意的话…</small>"]
  ending_94_5_2 --> ending_95_5
  ending_95_5(["🎬 ending_95_5 … to_title<br/>(7 句)<br/><small>这是你所选择的结局，你和我定下的契约…</small>"])
  END_3((结束))
  ending_95_5 --> END_3
  ending_33_6["ending_33_6 … ending_110_6<br/>(85 句)<br/><small>灾厄之主的怒啸消散在风暴与裂痕中，天…</small>"]
  ending_33_6 -->|"“光泠”吧。"| ending_111_6
  ending_111_6["ending_111_6<br/><small>孤独的主人公，需要新的同伴——那么，…</small>"]
  END_4((结束))
  ending_111_6 --> END_4
  ending_33_7["ending_33_7 … ending_46_7<br/>(18 句)<br/><small>漆黑的火焰燃烧在废墟之上，天地的裂痕…</small>"]
  X_chapter_0_scene_0_node0>"→ 序章<br/><small>node0</small>"]
  ending_33_7 --> X_chapter_0_scene_0_node0
  ending_33_8["ending_33_8 … ending_48_8<br/>(16 句)<br/><small>漆黑的火焰燃烧在废墟之上，天地的裂痕…</small>"]
  ending_33_8 -->|"我要终结世界的厄难！"| ending_49_8
  ending_33_8 -->|"我要与身边之人永不分离！"| ending_49_9
  ending_49_8(["🎬 ending_49_8 … ending_165_8<br/>(138 句)<br/><small>天地间回荡着灾厄之主的嚎叫，似是在讥…</small>"])
  END_5((结束))
  ending_49_8 --> END_5
  ending_49_9["ending_49_9 … ending_207_9<br/>(167 句)<br/><small>天地间回荡着灾厄之主的嚎叫，似是在讥…</small>"]
  END_6((结束))
  ending_49_9 --> END_6
```
