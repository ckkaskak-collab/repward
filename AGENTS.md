# AGENTS.md

## 工作方式

- 先读再改：涉及功能开发时先读 `README.md`、`docs/product-v0.md`、`docs/app-flow-v0.md`，再读 `docs/mobile-app-feature-roadmap.md` 中对应功能块。
- 明确假设：如果需求可能有多种解释，先说明分歧并问清楚；不要悄悄选择高风险路径。
- 简洁优先：只做用户要求的功能块，不提前做云同步、AI、测试框架或抽象层。
- 外科手术：只改和当前目标直接相关的文件；不要顺手重构、重排格式或删除无关代码。
- 目标驱动：每次改动都要有可验证标准，例如 `npm run lint`、`npx tsc --noEmit`、手动跑完整页面流。

## 项目事实

- 这是 Expo + React Native + TypeScript + Expo Router 的增肌训练 App 本地原型。
- 当前核心闭环是：创建训练计划 -> 今日训练 -> 逐组记录 -> 训练总结 -> 下次进阶建议。
- 数据目前走 `src/state/appState.tsx` 的本地原型状态；移动端可靠持久化尚未接入。
- 训练总结目前走 `src/state/workoutStore.ts` 的内存 `Map`；不要把它当作持久化记录。
- `src/domain/schedule.ts` 负责训练/休息/减载排程。
- `src/domain/progression.ts` 负责进阶建议规则；AI 不直接生成训练处方。

## 开发红线

- 无计划时不能直接展示真实今日训练。
- 示例计划不能静默变成用户真实计划，除非用户明确点击采用。
- 不要绕过创建计划流程给用户强塞固定四分化。
- 不要让“编辑训练日”跳入训练记录页。
- 不要在未接入可靠存储前宣称真机重启后数据一定保留。
- 不要把 Supabase、AI、EAS 发布写成当前已实现能力。
- 严禁在非算法任务中修改训练背后的核心算法，包括训练/休息/补休/减载排程、训练模板推进、进阶建议、降负荷、减载和疲劳判断。默认不得改 `src/domain/schedule.ts`、`src/domain/progression.ts`，也不得改 `src/state/appState.tsx` 中影响这些规则的状态推进逻辑；如果确实需要修改，必须先向用户说明原因、影响范围和验证方式，并得到用户明确点名授权。

## Context7

当用户询问库、框架、SDK、API、CLI 或云服务的用法、配置、迁移和调试时，按用户提供的 Context7 流程取当前文档。普通业务逻辑调试、重构、代码审查和从零写脚本不需要 Context7。
