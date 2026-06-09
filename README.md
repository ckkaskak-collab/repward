# 增肌周期训练 App

Expo + React Native + TypeScript 本地原型，用来验证“自定义训练分化 -> 今日训练 -> 逐组记录 -> 生成下次进阶建议”的增肌训练闭环。

当前版本是本地 mock/MVP，不是已接 Supabase 的生产 App。

## 快速开始

```bash
npm install
npm run start
```

常用命令：

```bash
npm run web
npm run android
npm run ios
npm run lint
npx tsc --noEmit
```

## 当前已实现

- 无计划首页：引导创建计划、查看示例计划、阅读训练概念。
- 创建计划 4 步：基础信息、命名训练日、添加动作、确认计划。
- 今日页：按训练节奏显示训练日、休息日或减载日。
- 计划页：编辑练/休节奏、循环安排、训练日和动作参数。
- 训练页：逐组记录重量、次数、RPE，支持复制上次记录和休息计时。
- 总结页：基于规则生成加重量、加次数、维持、降负荷、减载等建议。
- 历史页：展示训练日历、本地训练记录和每次训练组明细。
- 设置页：清除当前本地原型数据。

## 当前限制

- 移动端可靠持久化尚未接入；状态层只做 `globalThis.localStorage` 的 best-effort 保存，在 Web 端可用，真机环境不能当作可靠存储。
- 训练总结保存在 `src/state/workoutStore.ts` 的内存 `Map` 中，刷新或重启后总结页可能丢失。
- 下次进阶建议尚未回写到下一次训练处方，训练页仍以动作模板中的 `startingWeight` 为基准。
- 疼痛标记、恢复状态记录、漏练顺延和完整减载流程还没有用户入口。
- 还没有账号、云同步、规则测试、页面流程测试和 EAS 发布配置。

## 项目结构

```text
src/app/                  Expo Router 页面
src/components/lab-ui.tsx 通用界面组件
src/data/mockTraining.ts  示例计划和 mock 数据
src/domain/               排程和进阶规则
src/state/                本地原型状态和训练总结缓存
src/theme/                Performance Lab 视觉 token
src/types/                训练计划、记录和建议类型
docs/                     产品、页面流、技术方案和开发路线图
```

## 关键文档

- `docs/product-v0.md`：产品定位、功能边界和数据结构草案。
- `docs/app-flow-v0.md`：页面流、禁止行为和 v0 优先级。
- `docs/technical-plan-v0.md`：技术路线和后续 Supabase 目标架构。
- `docs/mobile-app-feature-roadmap.md`：下一批功能开发顺序和验收标准。

开发新功能前，先读 `docs/product-v0.md`、`docs/app-flow-v0.md`，再读 roadmap 中对应功能块。
