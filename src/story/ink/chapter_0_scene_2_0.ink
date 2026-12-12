// 第一章第2幕
// 由旧版 TypeScript 剧本 src/story/chapter_0/scene_2_0/scene_2_0_data.ts 转换而来

=== chapter_0_scene_2_0 ===
#title:第一章第2幕
#scene:chapter_0_scene_2_0
-> video_node_0

= video_node_0
进入村庄 #id:video_node_0 #speaker:旁白
    -> chapter_0_scene_2_0.video_node

= video_node
播放视频 #id:video_node #video:5.mp4
    -> chapter_0_scene_2_0.mother_1

= mother_1
妈妈今天死了，但也有可能是在昨天。直到现在，我都无法确定。 #id:mother_1 #speaker:旁白 #bg:sc1.2/1-2-1.webp #bgm:bgm8.mp3
    -> chapter_0_scene_2_0.mother_2

= mother_2
养老院只是发来了一封无比简洁的电报：“令堂身故，明日下葬，节哀。 #id:mother_2 #speaker:旁白
    -> chapter_0_scene_2_0.mother_3

= mother_3
这反而让妈妈去世的日期变得更加扑朔迷离。 #id:mother_3 #speaker:旁白
    -> chapter_0_scene_2_0.mother_4

= mother_4
我想，昨天的可能性也许更大。要请假两天了。 #id:mother_4 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.office_1

= office_1
是吗？你的母亲去世了...... #id:office_1 #speaker:老板 #bg:sc1.2/1-2-2.webp #left:NPC/law_man.webp
    -> chapter_0_scene_2_0.office_2

= office_2
对不起先生，但这也不是我的过错。 #id:office_2 #speaker:我 #left:none
    -> chapter_0_scene_2_0.office_3

= office_3
老板似乎很不情愿，但实在找不到什么好的说辞，最后还是批准了我的请求。 #id:office_3 #speaker:旁白
    -> chapter_0_scene_2_0.office_4

= office_4
不过离开后我才觉得自己不该那样说。 #id:office_4 #speaker:旁白
    -> chapter_0_scene_2_0.office_4_2

= office_4_2
毕竟我没做什么需要道歉的事，明明是他应当对我表示同情。 #id:office_4_2 #alias:office_4 #speaker:旁白
    -> chapter_0_scene_2_0.road_1

= road_1
汽车驶往养老院，路途中的炎热让我昏昏欲睡。 #id:road_1 #speaker:旁白 #bg:sc1.2/1-2-1.webp
    -> chapter_0_scene_2_0.road_1_1

= road_1_1
我在距离养老院两公里的地方下了车，徒步走了过去。 #id:road_1_1 #speaker:旁白
    -> chapter_0_scene_2_0.nursing_home_1

= nursing_home_1
院长每天都有很多事务需要处理，我不得不在一旁耐心等待。直到院长从办公室里探出身子示意。 #id:nursing_home_1 #speaker:旁白 #bg:sc1.2/1-2-3.webp #left:none
    -> chapter_0_scene_2_0.nursing_home_2

= nursing_home_2
您母亲在这里过得不错，还交了朋友。 #id:nursing_home_2 #speaker:院长 #left:NPC/law_man.webp
    -> chapter_0_scene_2_0.nursing_home_3

= nursing_home_3
您要不要再看母亲最后一眼？ #id:nursing_home_3 #speaker:院长 #bg:sc1.2/1-2-3.webp
    + [好。]
        -> chapter_0_scene_2_0.nursing_home_3_1
    + [不用了。]
        -> chapter_0_scene_2_0.nursing_home_3_2

= nursing_home_3_1
院长点点头，准备让我把握这最后的机会。 #id:nursing_home_3_1 #speaker:旁白
    -> chapter_0_scene_2_0.nursing_home_3_1_1

= nursing_home_3_1_1
还是算了吧。我突然觉得有些疲倦。 #id:nursing_home_3_1_1 #speaker:旁白
    -> chapter_0_scene_2_0.nursing_home_3_1_2

= nursing_home_3_1_2
好吧，您说了算。 #id:nursing_home_3_1_2 #speaker:院长
    -> chapter_0_scene_2_0.ending

= nursing_home_3_2
我感觉有些疲倦了。 #id:nursing_home_3_2 #speaker:你
    -> chapter_0_scene_2_0.nursing_home_3_2_1

= nursing_home_3_2_1
好吧，您说了算。 #id:nursing_home_3_2_1 #speaker:院长
    -> chapter_0_scene_2_0.ending

= ending
老实说，我是真的感到困倦，眼皮沉重。 #id:ending #speaker:旁白 #memory:困意::困意压下来，村落里的路由此分开。
    -> chapter_0_scene_2_0.wake_1

= wake_1
守灵的夜晚，老人们哭泣。 #id:wake_1 #speaker:旁白 #bg:sc1.2/1-2-4.webp
    -> chapter_0_scene_2_0.wake_2

= wake_2
有人偷偷看我，似乎在等待我落泪。 #id:wake_2 #speaker:旁白
    -> chapter_0_scene_2_0.wake_3

= wake_3
我低下头，点烟，眼睛被烟呛得发酸，像要流泪，但那只是生理反应。 #id:wake_3 #speaker:旁白
    -> chapter_0_scene_2_0.wake_4

= wake_4
如果我哭，他们就会安心吧？ #id:wake_4 #speaker:我
    -> chapter_0_scene_2_0.wake_5

= wake_5
我心里想。 #id:wake_5 #speaker:旁白
    -> chapter_0_scene_2_0.wake_6

= wake_6
可母亲死了，这是一个事实。 #id:wake_6 #speaker:旁白
    -> chapter_0_scene_2_0.wake_7

= wake_7
~ add_card("tear_of_no_trace", 1)
不管我哭不哭都不会改变。 #id:wake_7 #speaker:旁白
    -> chapter_0_scene_2_0.wake_15

= wake_15
葬礼当天，太阳火辣辣地烤着大地。 #id:wake_15 #speaker:我
    -> chapter_0_scene_2_0.wake_17

= wake_17
我的西装被汗水浸透，身体被压得发闷。 #id:wake_17 #speaker:旁白
    -> chapter_0_scene_2_0.wake_18

= wake_18
脚下的尘土腻，阳光让我眼前发白。 #id:wake_18 #speaker:旁白
    -> chapter_0_scene_2_0.wake_19

= wake_19
我听见有人叹气，也感受到周围投来不解和审视的目光。 #id:wake_19 #speaker:我
    -> chapter_0_scene_2_0.wake_20

= wake_20
可我真的很疲惫。我认为我已经做了我能做的,只想早点结束这一切。 #id:wake_20 #speaker:旁白
    -> chapter_0_scene_2_0.beach_1

= beach_1
星期六，玛丽来到了我家。 #id:beach_1 #speaker:旁白 #bg:sc1.2/1-2-5.webp
    -> chapter_0_scene_2_0.beach_2

= beach_2
她身穿一件红白条纹裙子，脚上穿一双皮凉鞋，丰满的乳房轮廓清晰可见。 #id:beach_2 #speaker:旁白
    -> chapter_0_scene_2_0.beach_3

= beach_3
在微微晒黑的皮肤衬托下，她的脸庞像一朵娇艳欲滴的花朵。 #id:beach_3 #speaker:旁白
    -> chapter_0_scene_2_0.beach_4

= beach_4
当她出现在我眼前的那一刻，我几乎无法克制自己的欲望。 #id:beach_4 #speaker:旁白
    -> chapter_0_scene_2_0.beach_6

= beach_6
我们搭乘公交车去一个海滩游泳。 #id:beach_6 #speaker:旁白 #bg:sc1.2/1-2-6.webp
    -> chapter_0_scene_2_0.beach_7

= beach_7
玛丽教会了我一个小游戏——游泳时，含一口浪尖上的水沫，接着翻身仰泳，最后把水沫喷向天空。 #id:beach_7 #speaker:旁白
    -> chapter_0_scene_2_0.beach_8

= beach_8
不过没玩多久，我的嘴巴里就充满了又咸又苦的味道。 #id:beach_8 #speaker:旁白
    -> chapter_0_scene_2_0.beach_9

= beach_9
玛丽不一会游了过来，在水下紧挨着我的身体，把她的嘴唇贴在我的嘴唇上。 #id:beach_9 #speaker:旁白
    -> chapter_0_scene_2_0.beach_10

= beach_10
她微凉的舌头瞬间冷却了我火辣辣的双唇。 #id:beach_10 #speaker:旁白
    -> chapter_0_scene_2_0.beach_11

= beach_11
我俩就这样在水里嬉戏了好一阵子。 #id:beach_11 #speaker:旁白
    -> chapter_0_scene_2_0.beach_12

= beach_12
回到海滩后，我们换好衣服。 #id:beach_12 #speaker:旁白
    -> chapter_0_scene_2_0.beach_13

= beach_13
玛丽看着我，眼睛里闪闪发光。 #id:beach_13 #speaker:旁白
    -> chapter_0_scene_2_0.beach_14

= beach_14
我上前吻了她。 #id:beach_14 #speaker:旁白
    -> chapter_0_scene_2_0.beach_15

= beach_15
这之后，我俩心领神会，没有再多说话。 #id:beach_15 #speaker:旁白
    -> chapter_0_scene_2_0.scene_1

= scene_1
一回到家，我们就立刻翻云覆雨了一番。 #id:scene_1 #speaker:旁白 #bg:sc1.2/1-2-5.webp
    -> chapter_0_scene_2_0.scene_2

= scene_2
第二天早上，玛丽没有离开。 #id:scene_2 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.scene_3

= scene_3
你爱我吗？ #id:scene_3 #speaker:玛丽 #left:NPC/marry.webp
    -> chapter_0_scene_2_0.scene_4

= scene_4
当下说的爱或者不爱没有任何意义，而且我也不确定自己是不是爱你。 #id:scene_4 #speaker:我 #left:none
    -> chapter_0_scene_2_0.scene_5

= scene_5
她看上去很是伤心。 #id:scene_5 #speaker:旁白
    -> chapter_0_scene_2_0.scene_6

= scene_6
但一到午餐时间，她又莫名开心了起来。 #id:scene_6 #speaker:旁白
    -> chapter_0_scene_2_0.scene_7

= scene_7
我越过餐桌，吻了她。 #id:scene_7 #speaker:我
    -> chapter_0_scene_2_0.scene_8

= scene_8
突然之间，一阵激烈的打斗声从邻居雷蒙德的房间传了进来。 #id:scene_8 #speaker:旁白
    -> chapter_0_scene_2_0.scene_10

= scene_10
不过不是什么不得了的事。雷蒙德和他的情妇起了纠纷。 #id:scene_10 #speaker:旁白 #bg:sc1.2/1-2-7.webp
    -> chapter_0_scene_2_0.scene_10_1

= scene_10_1
街坊邻居们都跑来看热闹，甚至还惹来了警察。 #id:scene_10_1 #speaker:旁白
    -> chapter_0_scene_2_0.scene_11

= scene_11
先前雷蒙德怀疑女人不忠，想写信诱骗她来，再惩罚她。 #id:scene_11 #speaker:旁白
    -> chapter_0_scene_2_0.scene_11_1

= scene_11_1
他请我代他写信，我也没有拒绝的理由。 #id:scene_11_1 #speaker:旁白
    -> chapter_0_scene_2_0.scene_12

= scene_12
雷蒙德请我为他在法庭上作证，咬定是那个女人欺骗他在先。 #id:scene_12 #speaker:旁白
    -> chapter_0_scene_2_0.scene_12_1

= scene_12_1
果然，他因此获得了轻判。 #id:scene_12_1 #speaker:旁白
    -> chapter_0_scene_2_0.scene_13

= scene_13
生活就是这样荒谬，我只能做好我自己。 #id:scene_13 #speaker:旁白
    -> chapter_0_scene_2_0.scene_15

= scene_15
第二天，雷蒙德邀请我和玛丽周末去海滩度假。我没有理由不接受。 #id:scene_15 #speaker:旁白 #bg:sc1.2/1-2-5.webp
    -> chapter_0_scene_2_0.scene_16

= scene_16
晚上，玛丽来到我的公寓。刚进门就向我发问。 #id:scene_16 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.scene_17

= scene_17
你愿不愿意和我结婚？ #id:scene_17 #speaker:玛丽 #left:NPC/marry.webp
    -> chapter_0_scene_2_0.scene_18

= scene_18
如果你想的话，我们就结婚，我怎样都无所谓。 #id:scene_18 #speaker:我 #left:none
    -> chapter_0_scene_2_0.scene_19

= scene_19
你到底爱不爱我？ #id:scene_19 #speaker:玛丽 #left:NPC/marry.webp
    -> chapter_0_scene_2_0.scene_20

= scene_20
当下说的爱或者不爱没有任何意义，而且我也不确定自己是不是爱你。 #id:scene_20 #speaker:我 #left:none
    -> chapter_0_scene_2_0.scene_21

= scene_21
既然你都不爱我，那为什么还准备娶我呢？ #id:scene_21 #speaker:玛丽 #left:NPC/marry.webp
    -> chapter_0_scene_2_0.scene_22

= scene_22
这一点同样毫无意义。你愿意就结。 #id:scene_22 #speaker:我 #left:none
    -> chapter_0_scene_2_0.scene_23

= scene_23
婚姻明明是一件意义重大的事情。 #id:scene_23 #speaker:玛丽 #left:NPC/marry.webp
    -> chapter_0_scene_2_0.scene_24

= scene_24
不是的。 #id:scene_24 #speaker:我 #left:none
    -> chapter_0_scene_2_0.scene_25

= scene_25
如果换了别的跟你有着恋人关系的女人向你求婚，你会答应吗？ #id:scene_25 #speaker:玛丽 #left:NPC/marry.webp
    -> chapter_0_scene_2_0.scene_26

= scene_26
当然会。 #id:scene_26 #speaker:我 #left:none
    -> chapter_0_scene_2_0.scene_27

= scene_27
我现在不知道自己爱不爱你了，而你也不确定是不是爱我。 #id:scene_27 #speaker:玛丽 #left:NPC/marry.webp
    -> chapter_0_scene_2_0.scene_28

= scene_28
你可真是个怪人。也许正是因为这一点，我才会爱上你。 #id:scene_28 #speaker:玛丽
    -> chapter_0_scene_2_0.scene_28_1

= scene_28_1
但我不知道未来会不会因为相同的原因而恨透你。 #id:scene_28_1 #speaker:玛丽
    -> chapter_0_scene_2_0.scene_29

= scene_29
她一把挽住我的手，微笑起来。 #id:scene_29 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.scene_30

= scene_30
我要嫁给你。 #id:scene_30 #speaker:玛丽 #left:NPC/marry.webp
    -> chapter_0_scene_2_0.scene_31

= scene_31
只要你愿意。 #id:scene_31 #speaker:我 #left:none
    -> chapter_0_scene_2_0.scene_32

= scene_32
我想不出理由不接受。 #id:scene_32 #speaker:我
    -> chapter_0_scene_2_0.scene_34

= scene_34
星期天到了。我们和雷蒙德一行人到海滩度假。 #id:scene_34 #speaker:旁白 #bg:sc1.2/1-2-6.webp
    -> chapter_0_scene_2_0.scene_34_1

= scene_34_1
天气很不错，我们遇见了两个阿拉伯人，其中一个是雷蒙德情妇的兄弟。 #id:scene_34_1 #speaker:旁白
    -> chapter_0_scene_2_0.scene_35

= scene_35
他们和雷蒙德发生了冲突，用刀划伤了雷蒙德。 #id:scene_35 #speaker:旁白
    -> chapter_0_scene_2_0.scene_35_1

= scene_35_1
虽然这场纠纷最后平息，但两边人各自的敌意还没消散。 #id:scene_35_1 #speaker:旁白
    -> chapter_0_scene_2_0.scene_36

= scene_36
阿拉伯人密切地注视着雷蒙德的一举一动。 #id:scene_36 #speaker:旁白
    -> chapter_0_scene_2_0.scene_37

= scene_37
把枪给我，你去把你的死对头引到别的地方去。 #id:scene_37 #speaker:我
    -> chapter_0_scene_2_0.scene_38

= scene_38
只要另一个人跟去或者他拔刀，我就开枪。 #id:scene_38 #speaker:我
    -> chapter_0_scene_2_0.scene_39

= scene_39
雷蒙德把枪递给了我。 #id:scene_39 #speaker:旁白
    -> chapter_0_scene_2_0.scene_40

= scene_40
不过看来暂时还不需要开枪。 #id:scene_40 #speaker:旁白
    -> chapter_0_scene_2_0.scene_41

= scene_41
下午，我独自回到海滩。 #id:scene_41 #speaker:旁白
    -> chapter_0_scene_2_0.scene_41_1

= scene_41_1
烈日更加灼人，耀眼的阳光让我的眼睛刺痛得厉害，我感到一阵呼吸困难。 #id:scene_41_1 #speaker:旁白
    -> chapter_0_scene_2_0.scene_42

= scene_42
那个阿拉伯人竟然也在这里。实在是让我始料未及。 #id:scene_42 #speaker:旁白
    -> chapter_0_scene_2_0.scene_43

= scene_43
阿拉伯人抽出了匕首。刀刃反射出的光线像一把长矛刺向我的前额。 #id:scene_43 #speaker:旁白
    -> chapter_0_scene_2_0.scene_44

= scene_44
汗水模糊了我的双眼。我感觉刀刃随时会割断我的睫毛，刺穿我的眼珠。 #id:scene_44 #speaker:旁白
    -> chapter_0_scene_2_0.scene_45

= scene_45
我握紧了手枪。 #id:scene_45 #speaker:旁白
    -> chapter_0_scene_2_0.scene_46

= scene_46
汗珠从额头滴落。 #id:scene_46 #speaker:旁白
    -> chapter_0_scene_2_0.scene_47

= scene_47
原地爆发出震耳欲聋的巨响。 #id:scene_47 #speaker:旁白
    -> chapter_0_scene_2_0.scene_48

= scene_48
阿拉伯人的身体倒下了。 #id:scene_48 #speaker:旁白
    -> chapter_0_scene_2_0.scene_49

= scene_49
紧接着四次连续的响声，就像不幸之门被急促地敲响了四下。 #id:scene_49 #speaker:旁白
    -> chapter_0_scene_2_0.scene_50

= scene_50
海滩依旧宁静祥和。 #id:scene_50 #speaker:旁白
    -> chapter_0_scene_2_0.scene_52

= scene_52
法庭上，法官要求我把整个案发过程复述一遍。 #id:scene_52 #speaker:旁白 #bg:sc1.2/1-2-8.webp
    -> chapter_0_scene_2_0.scene_52_1

= scene_52_1
我把之前已经告诉她的事情再次说了一遍，我感觉自己像是一台复读机。 #id:scene_52_1 #speaker:旁白
    -> chapter_0_scene_2_0.scene_53

= scene_53
他们谈论我为什么在母亲葬礼上不哭、为什么第二天就和女人去看电影。 #id:scene_53 #speaker:旁白
    -> chapter_0_scene_2_0.scene_54

= scene_54
玛丽出庭作证，说出我们一起的事，法庭一片哗然。 #id:scene_54 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.scene_55

= scene_55
他没有灵魂，没有丝毫人性，没有任何一条在人类灵魂中占神圣地位的道德。 #id:scene_55 #speaker:检察官
    -> chapter_0_scene_2_0.scene_56

= scene_56
我的律师试图为我辩解，说这是一场偶然冲突，但无人在意。 #id:scene_56 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.scene_57

= scene_57
我的生命只属于我自己。没有眼泪，没有哀求，没有忏悔。 #id:scene_57 #speaker:你
    -> chapter_0_scene_2_0.scene_58

= scene_58
我认为没有必要撒谎遮掩什么，也并不感到悔恨。 #id:scene_58 #speaker:你
    -> chapter_0_scene_2_0.scene_59

= scene_59
人生在世，永远也不该演戏作假。 #id:scene_59 #speaker:你
    -> chapter_0_scene_2_0.scene_60

= scene_60
最终他们判我死刑，我进了牢房。 #id:scene_60 #speaker:旁白
    -> chapter_0_scene_2_0.scene_62

= scene_62
起初，我期待奇迹：上诉成功，绞刑延迟，甚至刽子手突然怜悯。 #id:scene_62 #speaker:旁白 #bg:sc1.2/1-2-9.webp
    -> chapter_0_scene_2_0.scene_63

= scene_63
可是后来我明白，这只是自欺。 #id:scene_63 #speaker:旁白
    -> chapter_0_scene_2_0.scene_63_1

= scene_63_1
死亡是必然的，无论何时，它都会到来。 #id:scene_63_1 #speaker:旁白
    -> chapter_0_scene_2_0.scene_64

= scene_64
我开始学会在牢房中生活。我回忆玛丽的笑声，回忆海水拍打的声音，回忆母亲的脸。记忆成了我的陪伴。 #id:scene_64 #speaker:旁白
    -> chapter_0_scene_2_0.scene_65

= scene_65
神父来探望我，要我接受上帝，悔改灵魂。他说这样我能得到救赎。 #id:scene_65 #speaker:旁白
    -> chapter_0_scene_2_0.scene_66

= scene_66
我拒绝了。 #id:scene_66 #speaker:旁白
    -> chapter_0_scene_2_0.scene_67

= scene_67
没有上帝，没有永恒，一切都是荒诞。人必然死去，这就是全部。 #id:scene_67 #speaker:我
    -> chapter_0_scene_2_0.star_1

= star_1
夜晚，微风吹拂。 #id:star_1 #speaker:旁白 #bg:sc1.2/1-2-10.webp
    -> chapter_0_scene_2_0.star_2

= star_2
我面对繁星密布的天空敞开心扉。 #id:star_2 #speaker:旁白
    -> chapter_0_scene_2_0.star_2_2

= star_2_2
第一次感到宇宙是如此广阔、冷漠，却也如此温柔。 #id:star_2_2 #alias:star_2 #speaker:旁白
    -> chapter_0_scene_2_0.star_3

= star_3
我想到母亲在养老院里重新开始生活，直到生命尽头才安静离去。 #id:star_3 #speaker:旁白
    -> chapter_0_scene_2_0.star_4

= star_4
此刻我也领悟到了她的幸福。 #id:star_4 #speaker:旁白
    -> chapter_0_scene_2_0.star_5

= star_5
明天我就要死去。 #id:star_5 #speaker:旁白
    -> chapter_0_scene_2_0.star_6

= star_6
我好像是两手空空，一无所有，但我对自己很有把握，对一切都有把握。 #id:star_6 #speaker:旁白
    -> chapter_0_scene_2_0.star_7

= star_7
我希望处决我的那一天有很多人来看，对我发出仇恨的喊叫声。 #id:star_7 #speaker:旁白
    -> chapter_0_scene_2_0.star_8

= star_8
那样，我就能融入这喧嚣，与世界合为一体。 #id:star_8 #speaker:旁白 #bg:sc1.2/1-2-1.webp
    -> chapter_0_scene_2_0.star_9

= star_9
此刻，我接受了死亡。 #id:star_9 #speaker:旁白
    -> chapter_0_scene_2_0.star_10

= star_10
在世界的冷漠怀抱里，我感到无比的幸福。 #id:star_10 #speaker:旁白
    -> chapter_0_scene_2_0.reborn_1

= reborn_1
睁眼。 #id:reborn_1 #speaker:旁白
    -> chapter_0_scene_2_0.reborn_2

= reborn_2
像是度过了漫长的一生，也像是身上的重担被卸下，扶着巨石轻轻地喘息。 #id:reborn_2 #speaker:旁白 #bg:sc1.2/1-2-11.webp #bgm:bgm5.mp3
    -> chapter_0_scene_2_0.reborn_3

= reborn_3
抬起头，看见一双充满着热切与柔情的淡蓝色双眼，内心便不由自主地平静下来。 #id:reborn_3 #speaker:旁白
    -> chapter_0_scene_2_0.reborn_4

= reborn_4
我跨越了它。 #id:reborn_4 #speaker:你
    -> chapter_0_scene_2_0.reborn_5

= reborn_5
光泠微笑着向我点头。 #id:reborn_5 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.reborn_6

= reborn_6
您果然没有让人失望。 #id:reborn_6 #speaker:光泠 #left:guangling/smile1.webp
    -> chapter_0_scene_2_0.reborn_7

= reborn_7
我从不怀疑您。看来我做出了正确的选择。 #id:reborn_7 #speaker:光泠 #left:guangling/smile.webp
    -> chapter_0_scene_2_0.reborn_8

= reborn_8
你也成功了。 #id:reborn_8 #speaker:你 #left:none
    -> chapter_0_scene_2_0.reborn_9

= reborn_9
有您在，失败的事就不会发生。 #id:reborn_9 #speaker:光泠 #left:guangling/smile1.webp
    -> chapter_0_scene_2_0.reborn_10

= reborn_10
我们可以进去了。 #id:reborn_10 #speaker:你 #left:none
    -> chapter_0_scene_2_0.reborn_11

= reborn_11
走吧。我会陪您一同面对。 #id:reborn_11 #speaker:光泠 #left:guangling/smile1.webp
    -> chapter_0_scene_2_0.village_1

= village_1
~ unlock_achievement("enter_village")
踏入村庄，阴风阵阵在耳边哭号，一片死寂静静地等待着我们的到来。 #id:village_1 #speaker:旁白 #bg:sc1.2/1-2-13.jpg #bgm:bgm2.mp3 #left:none
    -> chapter_0_scene_2_0.village_2

= village_2
阴森与压抑的氛围让人一阵毛骨悚然。 #id:village_2 #speaker:旁白
    -> chapter_0_scene_2_0.village_3

= village_3
斑驳陈旧的木房子毫无章法地坐落在村里的各个角落。 #id:village_3 #speaker:旁白
    -> chapter_0_scene_2_0.village_3_1

= village_3_1
蒙尘的窗户遮挡住了一切窥视的目光，风干的破布悬挂在院子里随风摆荡。 #id:village_3_1 #speaker:旁白
    -> chapter_0_scene_2_0.village_4

= village_4
空气中弥漫着腐朽与湿气的气味，像是多年来无人问津的死气。 #id:village_4 #speaker:旁白
    -> chapter_0_scene_2_0.village_5

= village_5
也许这里曾是人们的归属，但如今却已满是腐朽。 #id:village_5 #speaker:旁白
    -> chapter_0_scene_2_0.village_6

= village_6
推开锈迹斑斑的沉重铁门，在并不宽敞的小道上前行。 #id:village_6 #speaker:旁白
    -> chapter_0_scene_2_0.village_7

= village_7
微弱的风声似乎夹杂着些许呢喃，仿佛在耳边低语。 #id:village_7 #speaker:旁白
    -> chapter_0_scene_2_0.village_8

= village_8
干枯的树枝张牙舞爪地指向天空。 #id:village_8 #speaker:旁白
    -> chapter_0_scene_2_0.village_8_1

= village_8_1
路旁的雕像与墓碑似乎在告诉来者，这里曾是生命与文明的根据地。 #id:village_8_1 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.village_9

= village_9
请沿着这条路走下去，我们所需之物也许就在那里。 #id:village_9 #speaker:光泠 #left:guangling/smile.webp
    -> chapter_0_scene_2_0.village_10

= village_10
推开又一道沉重的石门，走过一座摇荡的吊桥。 #id:village_10 #speaker:旁白 #bg:sc1.2/1-2-1.webp #left:none
    -> chapter_0_scene_2_0.village_10_1

= village_10_1
穿过一片枯败的树丛。眼前似有幽光悬浮在空中游荡。 #id:village_10_1 #speaker:旁白
    -> chapter_0_scene_2_0.village_11

= village_11
就是这里了。 #id:village_11 #speaker:旁白
    -> chapter_0_scene_2_0.village_12

= village_12
不知出于何种原因，内心如此笃定道。 #id:village_12 #speaker:旁白
    -> chapter_0_scene_2_0.altar_1

= altar_1
朝着幽光走去，一座神秘的祭坛毫无征兆地出现在视野中。 #id:altar_1 #speaker:旁白 #bg:sc1.2/1-2-12.webp #left:none
    -> chapter_0_scene_2_0.altar_2

= altar_2
越来越近了。 #id:altar_2 #speaker:光泠 #left:guangling/wubiaoqing.webp
    -> chapter_0_scene_2_0.altar_3

= altar_3
祭坛四周插着燃烧着微弱焰火的蜡烛，为这黑暗的世界增添了一份难得的光明。 #id:altar_3 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.altar_4

= altar_4
祭坛上仿佛有人影闪动，不过还来不及被双眼捕捉，便消失在微光中。 #id:altar_4 #speaker:旁白
    -> chapter_0_scene_2_0.altar_5

= altar_5
我们去看看。 #id:altar_5 #speaker:你 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_6

= altar_6
来到祭坛边，看到暗红色的祭坛上散落着大小不一的石块，仿佛仍有一场未完的仪式等待着延续。 #id:altar_6 #speaker:旁白
    -> chapter_0_scene_2_0.altar_7

= altar_7
如同受到神秘的指引，鬼使神差地捡起了祭坛上的一块刻有诡异符号的黑石。 #id:altar_7 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.altar_8

= altar_8
请小心。 #id:altar_8 #speaker:光泠 #left:guangling/wubiaoqing.webp
    -> chapter_0_scene_2_0.altar_9

= altar_9
话音未落，一丝黑烟从手中飘出——确切的说，是手中的黑石。 #id:altar_9 #speaker:旁白 #bg:sc1.2/1-2-12.webp #left:none
    -> chapter_0_scene_2_0.altar_10

= altar_10
来不及作出反应，黑色细烟紧接着化为一股黑雾从黑石中涌出。 #id:altar_10 #speaker:旁白
    -> chapter_0_scene_2_0.altar_10_2

= altar_10_2
如冲破封印的恶鬼重见天日，在身后渐渐凝聚成一个人形。 #id:altar_10_2 #alias:altar_10 #speaker:旁白
    -> chapter_0_scene_2_0.altar_11

= altar_11
缓过神来的时候，手中的黑石已然四分五裂。 #id:altar_11 #speaker:旁白
    -> chapter_0_scene_2_0.altar_12

= altar_12
光泠挡在我与人形之间，将我护在身后。 #id:altar_12 #speaker:旁白
    -> chapter_0_scene_2_0.altar_13

= altar_13
那个人形不动声色地将右臂的暗寂幻化为一柄黑色长剑。 #id:altar_13 #speaker:旁白
    -> chapter_0_scene_2_0.altar_13_1

= altar_13_1
我轻拍光泠，示意她到身后。 #id:altar_13_1 #speaker:旁白
    -> chapter_0_scene_2_0.altar_14

= altar_14
黑雾逐渐散去，一颗骷髅头骨在眼前出现。 #id:altar_14 #speaker:旁白
    -> chapter_0_scene_2_0.altar_15

= altar_15
骷髅头骨露出了它的全貌——原来只是一根权杖顶部的装饰。 #id:altar_15 #speaker:旁白
    -> chapter_0_scene_2_0.altar_16

= altar_16
拄着权杖的，是一个披着黑色斗篷，满脸皱纹的巫婆。 #id:altar_16 #speaker:旁白
    -> chapter_0_scene_2_0.altar_17

= altar_17
巫婆的白色眼珠盯着我。不由得握紧手中剑，蓄势待发。 #id:altar_17 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.altar_18

= altar_18
是你吗？来到这里的渡厄之人？ #id:altar_18 #speaker:巫婆 #bg:sc1.2/1-2-12.webp #left:NPC/old_woman.webp
    -> chapter_0_scene_2_0.altar_19

= altar_19
沙哑刺耳的声音从她的口中挣扎着挤出。 #id:altar_19 #speaker:旁白 #bg:sc1.2/1-2-12.webp #left:none
    -> chapter_0_scene_2_0.altar_20

= altar_20
我知道是你，你终于还是来到了这里。 #id:altar_20 #speaker:巫婆 #bg:sc1.2/1-2-12.webp #left:NPC/old_woman.webp
    -> chapter_0_scene_2_0.altar_21

= altar_21
我等了很久，终于等到你了。 #id:altar_21 #speaker:巫婆 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_22

= altar_22
就连死亡也拦不住你的脚步。 #id:altar_22 #speaker:巫婆 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_22_1

= altar_22_1
在无法改变的轮回中，你又一次成功进入了这里。 #id:altar_22_1 #speaker:巫婆
    -> chapter_0_scene_2_0.altar_23

= altar_23
你这家伙在说些什么啊。 #id:altar_23 #speaker:你 #left:none
    -> chapter_0_scene_2_0.altar_24

= altar_24
告诉我，我们所寻的关键之物在哪里？ #id:altar_24 #speaker:你
    -> chapter_0_scene_2_0.altar_25

= altar_25
我知道你们正是为此而来。 #id:altar_25 #speaker:巫婆 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_26

= altar_26
我也知道你，这位拥有美丽的金黄色头发的姑娘。 #id:altar_26 #speaker:巫婆 #left:NPC/old_woman.webp
    -> chapter_0_scene_2_0.altar_27

= altar_27
废话少说。 #id:altar_27 #speaker:你 #left:none
    -> chapter_0_scene_2_0.altar_28

= altar_28
好吧，苦苦追寻“始源之心”者。你是如此地急切与局促不安。 #id:altar_28 #speaker:巫婆 #left:NPC/old_woman.webp
    -> chapter_0_scene_2_0.altar_29

= altar_29
你们要的关键之物，正是名为“始源之心”之至宝。 #id:altar_29 #speaker:巫婆 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_30

= altar_30
经由“始源之心”，我们能看到那生命的根源。 #id:altar_30 #speaker:巫婆
    -> chapter_0_scene_2_0.altar_31

= altar_31
哈哈哈哈——生命的根源在哪里？ #id:altar_31 #speaker:巫婆
    -> chapter_0_scene_2_0.altar_31_1

= altar_31_1
这里就是生命的起始，也是生命的终结！ #id:altar_31_1 #speaker:巫婆
    -> chapter_0_scene_2_0.altar_32

= altar_32
人们的鲜血融汇在这里，人们的灵魂在这里交融，人们的尸骨也在这里还给世界。 #id:altar_32 #speaker:巫婆
    -> chapter_0_scene_2_0.altar_33

= altar_33
我们的一切，你们的一切，他们的一切!所有的一切都在这里得到新生，也在这里埋葬！ #id:altar_33 #speaker:巫婆 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_33_1

= altar_33_1
所有的一切都在这里得到新生，也在这里埋葬！ #id:altar_33_1 #speaker:巫婆
    -> chapter_0_scene_2_0.altar_34

= altar_34
始源之心，在哪？ #id:altar_34 #speaker:你 #bg:sc1.2/1-2-12.webp #left:none
    -> chapter_0_scene_2_0.altar_35

= altar_35
巫婆没有回答，而是径直走上了祭坛，来到了祭坛中央。 #id:altar_35 #speaker:旁白 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_36

= altar_36
脚下的祭坛突然泛起微光，隐约传来震动。 #id:altar_36 #speaker:旁白 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_37

= altar_37
小心！ #id:altar_37 #speaker:你
    -> chapter_0_scene_2_0.altar_38

= altar_38
我抱起光泠，远离了祭坛。 #id:altar_38 #speaker:旁白 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_38_1

= altar_38_1
紧接着，祭坛之上被一股暗黑的旋风包裹。祭坛周围的烛光疯狂跳动，但没有熄灭。 #id:altar_38_1 #speaker:旁白 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_39

= altar_39
片刻之间，黑风散去，烛光平静。 #id:altar_39 #speaker:旁白 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_39_1

= altar_39_1
巫婆仍拄着权杖站在祭坛中央，只不过手中似乎多出了什么事物。 #id:altar_39_1 #speaker:旁白 #bg:sc1.2/1-2-12.webp
    -> chapter_0_scene_2_0.altar_40

= altar_40
巫婆缓缓走下祭坛，权杖上的头骨随之摇动，发出奇怪的声响。 #id:altar_40 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.altar_40_1

= altar_40_1
你们所要之物现在就在我手中，不过在此之前，我要看看你们是否配得到始源之心。 #id:altar_40_1 #speaker:巫婆 #left:NPC/old_woman.webp
    -> chapter_0_scene_2_0.altar_40_2

= altar_40_2
看来，我们必须先通过她的考验了 #id:altar_40_2 #speaker:你 #bg:sc1.2/1-2-12.webp #left:null
    -> chapter_0_scene_2_0.altar_40_3

= altar_40_3
我想是这样的 #id:altar_40_3 #speaker:光泠 #left:guangling/smile1.webp #autosave
    + [接受巫婆的考验]
        -> chapter_0_scene_2_0.test_game3

= test_game3
就让我看看你的觉悟吧！ #id:test_game3 #speaker:巫婆 #left:NPC/old_woman.webp #game:chapter_0_scene_2_0.test_game3
    { game_score > 0:
        -> chapter_0_scene_2_0.altar_41
    }
    { game_score <= 0:
        -> chapter_0_scene_2_0.repeat
    }
    -> chapter_0_scene_2_0.altar_41

= altar_41
你战胜了巫婆。 #id:altar_41 #speaker:旁白 #left:none #memory:战胜巫婆::巫婆的考验到此结束。
    -> chapter_0_scene_2_0.altar_41_1

= repeat
你失败了 #id:repeat #speaker:旁白 #left:none
    + [请重新挑战]
        -> chapter_0_scene_2_0.test_game3

= altar_41_1
~ add_card("witchs_gift", 1)
~ add_card("wise_hat", 1)
~ add_card("wonderful_potion", 1)
~ add_card("normal_candlelight", 1)
收下吧。如今我将这始源之心交予你，就像是悲剧的开幕。 #id:altar_41_1 #speaker:巫婆 #left:NPC/old_woman.webp
    -> chapter_0_scene_2_0.altar_42

= altar_42
巫婆摊开手，手中是一个暗红色的心脏——不，其实是一块石头。 #id:altar_42 #speaker:旁白 #left:none #center:none
    -> chapter_0_scene_2_0.altar_42_1

= altar_42_1
一块闪着暗红微光、心脏形状的石头，一块半透明、似有血液流动其中的石头。 #id:altar_42_1 #speaker:旁白 #bg:sc1.2/1-2-12.webp #center:NPC/heart.webp
    + [收下]
        -> chapter_0_scene_2_0.altar_43_1

= altar_43_1
将这始源之心握在手中，隐约能感受到不息的跳动。 #id:altar_43_1 #speaker:旁白 #memory:始源之心::始源之心到了手里。
    -> chapter_0_scene_2_0.altar_44

= altar_44
巫婆看着我接过它，发出一阵沙哑的诡异笑声，随风化作黑烟散去，无影无踪。 #id:altar_44 #speaker:旁白 #center:none
    -> chapter_0_scene_2_0.altar_45

= altar_45
我们真的得到了第一个关键之物吗？ #id:altar_45 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.altar_46

= altar_46
~ unlock_achievement("item_heart_of_prime")
{ (has_achievement("item_heart_of_prime") and has_achievement("item_eye_of_eternal_sun")) and has_achievement("item_tear_of_terminus"):
    ~ unlock_achievement("item_key_items_all")
}
这就是真正的“始源之心”，是我们要找的第一个关键之物。 #id:altar_46 #speaker:光泠 #left:guangling/smile.webp
    -> chapter_0_scene_2_0.altar_47

= altar_47
听闻此言，我不由得长舒一口气。 #id:altar_47 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.altar_48

= altar_48
我们终于迈出了真正意义上第一步。 #id:altar_48 #speaker:旁白 #left:none
    -> chapter_0_scene_2_0.altar_49

= altar_49
我为您感到由衷的喜悦。 #id:altar_49 #speaker:光泠 #left:guangling/smile1.webp
    -> chapter_0_scene_2_0.altar_50

= altar_50
我知道您有多不容易。 #id:altar_50 #speaker:光泠 #left:guangling/smile.webp
    -> chapter_0_scene_2_0.altar_51

= altar_51
其实也没什么。不过总算没有白费力气。 #id:altar_51 #speaker:你 #left:none
    -> chapter_0_scene_2_0.altar_52

= altar_52
嗯哼⁓ #id:altar_52 #speaker:光泠 #left:guangling/smile1.webp
    -> chapter_0_scene_2_0.altar_53

= altar_53
谢谢你，光泠。 #id:altar_53 #speaker:你 #left:none
    -> chapter_0_scene_2_0.altar_54

= altar_54
让我们继续，走向胜利吧。 #id:altar_54 #speaker:光泠 #left:guangling/smile.webp
    -> chapter_0_scene_2_1
