# 增肌周期训练 App

Expo + React Native + TypeScript 本地原型，用来验证“自定义训练分化 -> 今日训练 -> 逐组记录 -> 生成下次进阶建议”的增肌训练闭环。

当前版本是本地优先 MVP，已接入 Supabase 写入雏形，但还不是完整云同步生产 App。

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
- 进阶建议：完成训练后会回写到动作模板，下一次训练会读取最新建议。
- 恢复记录：休息日可记录睡眠、酸痛和疲劳。
- 疼痛标记：训练中可标记动作疼痛，并触发安全建议。
- 历史页：展示训练日历、本地训练记录和每次训练组明细。
- 设置页：管理本地数据、调试推进日期、Supabase 登录/注册/退出。
- 本地持久化：计划、草稿、历史和进度通过 `AsyncStorage` 保存。
- 云端写入：登录后创建计划会写入 Supabase；完成训练或恢复记录会写入 Supabase 的 session/log/suggestion 表。

## 当前限制

- Supabase 目前只做增量写入；App 启动时还不会从云端恢复计划和历史。
- 已有本地计划如果是在登录前创建的，可能没有云端 ID，需要后续补“本地计划上传/绑定”流程。
- 计划页编辑动作、节奏、减载状态后，还没有同步回 Supabase。
- 训练总结会随历史记录持久化；`src/state/workoutStore.ts` 的内存 `Map` 仍作为当前会话兜底缓存存在。
- 漏练顺延已有基础排程处理，但还没有明确的“跳过/改为休息”用户入口。
- 规则测试已有基础文件，但减载/降负荷相关断言仍保持原先待对齐状态。
- 还没有页面流程测试、离线同步重试、冲突处理和 EAS 发布配置。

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
