# 发布检查

本清单不打标签，也不代替提交。可以恢复的版本是当前工作区，加上从游戏里导出的档案备份。

## 命令

在仓库根目录依次执行：

1. `npm run check`
2. `npm run release:verify`
   正式构建 `dist`，扫描 `dist/assets/*.js`，确认没有 `__wotwFactory`、`__wotwAssetLoad`、`bladeId`，再构建三维分包，并用正式包冒烟暂停菜单。
   首屏预算应通过，并且不超过 90.0 KB。`dist/index.html` 的 modulepreload 里不应出现 `action3d`。
3. `npm run test:e2e`
   测试包写在 `dist-e2e`，不覆盖 `dist`。浏览器测试默认单线程。行动探针只存在于这个测试包。

`npm start` 仍然只读取 `dist`，端口 47821。并行浏览器测试是 `npm run test:e2e:parallel`，不作为发布阻断项。要重新生成页面包，再执行一次 `npm run build`。

## 恢复档案

标题页的档案备份会下载 `wotw-profile-日期.json`。导入时用这份备份新建一个档案并切换过去，原来的档案保留。格式、版本或校验不对时，导入不会改动已有档案。

快速存档位是 `q`。手动存档位是 `m1` 到 `m30`。旧快照如果没有 `endingId`，读入后这一局的结局为空。

## 许可证

直接依赖 `three`、`inkjs`、`preact`、`@preact/signals`、`@dimforge/rapier3d` 的许可证，以各自 `node_modules/<name>/package.json` 为准，应为 MIT、ISC 或 Apache-2.0。`tests/unit/licenses.test.ts` 会读取这些文件。
