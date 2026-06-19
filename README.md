# Repward

Expo + React Native + TypeScript 本地原型，用来验证“自定义训练分化 -> 今日训练 -> 逐组记录 -> 生成下次进阶建议”的增肌训练闭环。

当前版本是本地优先 MVP，已接入 `AsyncStorage` 本地持久化、Supabase 训练明细写入和账号状态快照同步，但还不是带离线队列的完整云同步生产 App。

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

## 公开 Web 内容

训练 App 首页仍受登录门保护。面向搜索引擎、AI 摘要工具和未登录访客的内容放在 `public/`，由 Expo Web 静态导出复制到 `dist/`。

当前公开文章：

- 路径：`/articles/bench-press-add-weight-or-reps`
- 源文件：`public/articles/bench-press-add-weight-or-reps/index.html`
- 图片：`public/articles/bench-press-add-weight-or-reps/images/`
- 抓取入口：`public/sitemap.xml`、`public/robots.txt`

当前品牌实体页：

- 路径：`/about/repward`
- 源文件：`public/about/repward/index.html`
- 官方地址：`https://repward-app.vercel.app/about/repward`
- 早期名称只保留在隐藏结构化数据中，公开正文统一使用 `Repward`。

发布和验证步骤见 `docs/public-content.md`。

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
- 跨设备同步：登录后会用账号状态快照同步计划和历史；本机与云端同时变化时必须手动选择保留哪一份。
- 云端明细：创建计划、完成训练和恢复记录仍会写入 Supabase 的计划/session/log/suggestion 表。

## 当前限制

- 同步采用整份账号快照，不做字段级自动合并；冲突时由用户选择本机或云端版本。
- 计划编辑后需要点击“保存并同步”；训练完成、恢复记录和进度重置会自动请求同步。
- 仍未实现离线重试队列、后台同步和实时订阅。
- 训练总结会随历史记录持久化；`src/state/workoutStore.ts` 的内存 `Map` 仍作为当前会话兜底缓存存在。
- 漏练顺延已有基础排程处理，但还没有明确的“跳过/改为休息”用户入口。
- 规则测试已有基础文件，覆盖进阶和排程核心路径；还没有页面流程测试。
- 已有基础 `app.json` / `eas.json` 配置，但还没有实际 EAS preview build、离线同步重试和冲突处理验证。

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
- `docs/public-content.md`：公开静态内容的路径、发布和验证方式。

开发新功能前，先读 `docs/product-v0.md`、`docs/app-flow-v0.md`，再读 roadmap 中对应功能块。
