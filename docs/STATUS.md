# 当前真源（STATUS）

> 本页只记录「现在是什么样」，不写计划。其他文档如与本页冲突，以本页为准。

更新日期：2026-12-12

## 版本定位

本分支 `vn-only` 是**纯视觉小说版**：从 `upgrade/v2` 剥离全部 3D 动作关卡，只保留视觉小说主线与卡牌战斗。剧情、存档、成就、路线图、收集要素与八结局全部保留。

## 代码基线

- 分支：`vn-only`（从 `upgrade/v2` 的 `acbc7a5` 分出）
- 版本号：`package.json` 2.0.0
- 与 `upgrade/v2` 的差异：
  - 剧情：删除工厂、高塔外环、洞窟三处 3D 入口段落（choice、action、done、retry），前后句子直接相连
  - 代码：移除 `src/minigames/action3d/`、`ActionLayer`、`action-view`、结算校验与所有 `action` 节拍分支
  - 工具：路线图与剧本检查不再处理 `#action` 标签
  - 资源：移除 `public/assets/3d` 测试 GLB
  - 依赖：移除 `three`、`@dimforge/rapier3d`、`@types/three`
  - 脚本：移除 `dev:action3d`、`build:action3d`、3D 冒烟与探针注入

## 质量门禁

| 项目 | 命令 | 结果 |
| --- | --- | --- |
| 类型检查 | `npm run typecheck` | 通过 |
| 剧本检查 | `npm run story:lint` | 通过；6 场景、3166 节点 id、12 战斗、120 图像引用，0 错误 0 警告 |
| 剧情图/路线图 | `npm run story:graph` | 通过；6 场景、2974 节点、111 块，路线图无 3D 段落 |
| ESLint | `npm run lint` | 通过；0 错误、34 警告（卡牌模块遗留） |
| 单元测试 | `npm run test` | 通过；12 文件 / 72 项，含八结局可达性 |
| 生产构建 | `npm run build` | 通过；首屏 87.7KB / 90KB，JS 合计 290.6KB / 360KB，无 3D chunk |
| 发布扫描 | `tools/release/scan.ts dist` | 通过；25 个脚本无行动探针 |
| 浏览器 E2E | `npm run test:e2e` | 通过；16/16（原 27 项中 11 项为 3D 测试，已移除） |

## 保留要素

- 剧情：六场景主线、章节回顾、分支提示、八结局
- 战斗：12 场卡牌战斗、推荐卡组、战斗辅助、剧情战技
- 系统：30 手动存档 + 10 自动存档 + 快速存档、档案导入导出、成就、卡牌图鉴、音乐鉴赏、回看/跳过/自动播放/回退
- 路线图：已走过的路线可跳回任意段落

## 未决事项

1. docs/ 下 3D 相关历史文档（3D 扩展方案、下一阶段实施方案、QA 试玩矩阵等）保留作参考，描述的是 `upgrade/v2` 分支，不适用于本分支。
2. BGM 体积：43 首 mp3 共 135.4MB，未重压。
3. 团队页：保留成员介绍页，已删除个人副页。

## 文档索引

- `README.md`：玩法、命令、目录结构
- `docs/writing-story.md`：剧本写作约定
- `docs/story-graph.md`：剧情流程图（本分支生成，无 3D 节点）
- `docs/card-design.md`：卡牌设计
