# 手机版 App 功能开发路线图

本文用于在新对话中快速接手开发。每个功能块都按“目标、范围、建议文件、验收标准、验证方式”描述，方便一次只做一个小步。

## 当前项目状态

当前项目是 Expo + React Native + TypeScript 的本地原型。

已经具备：

- 无计划首页
- 创建计划 4 步流程
- 今日页
- 计划页和训练日编辑页
- 今日训练逐组记录
- 训练总结和进阶建议
- 历史列表和历史详情
- 设置页
- 本地原型状态保存：状态层对 `globalThis.localStorage` 做 best-effort 保存，Web 端可用，真机可靠持久化尚未接入。

主要限制：

- 还没有真实移动端持久化层。
- 还没有账号和云端同步。
- 训练总结暂存在内存 Map 中。
- 训练处方还没有被“下次建议”真正回写。
- 疼痛和减载已有规则层预留，但训练页疼痛入口、恢复状态、手动减载、漏练顺延等用户流程不完整。
- 没有规则测试和页面流程测试。
- 没有 EAS 上架配置。

## 开发顺序总览

建议顺序：

1. 移动端可靠本地存储
2. 训练总结持久化
3. 进阶建议回写到下次处方
4. 恢复状态和休息日记录
5. 疼痛标记和安全建议
6. 减载周和手动减载
7. 漏练顺延
8. 规则测试
9. 账号和 Supabase 同步
10. 发布准备

先把 1-8 做顺，再考虑 9-10。

## 1. 移动端可靠本地存储

目标：

把当前 `globalThis.localStorage` 替换为真正适合 iOS/Android 的本地存储，避免真机刷新、重启、切后台后数据丢失。

范围：

- 保存当前计划。
- 保存创建计划草稿。
- 保存训练历史。
- 保持现有 UI 和数据结构不变。

建议方案：

- 优先用 `@react-native-async-storage/async-storage`。
- 只替换存储适配层，不重写业务状态。

建议涉及文件：

- `src/state/appState.tsx`
- `package.json`

验收标准：

- 创建计划后关闭并重新打开 App，计划仍存在。
- 添加训练记录后关闭并重新打开 App，历史仍存在。
- 清除本地计划后，计划和历史都被清空。

验证方式：

- `npm run lint`
- `npx tsc --noEmit`
- Expo Go 或模拟器手动验证重启后数据仍存在。

## 2. 训练总结持久化

目标：

把训练总结从内存 `Map` 改成可持久保存的数据，避免完成训练后刷新或重启导致总结消失。

范围：

- 保存每次训练的建议、总容量、完成时间、疲劳提示。
- 历史详情可以看到当次训练的组明细和建议。
- 保持现有总结页视觉不大改。

建议涉及文件：

- `src/state/workoutStore.ts`
- `src/state/appState.tsx`
- `src/app/workout/[sessionId].tsx`
- `src/app/workout/[sessionId]/summary.tsx`
- `src/app/history/[id].tsx`
- `src/types/training.ts`

验收标准：

- 完成训练后进入总结页，展示真实输入生成的建议。
- 返回首页再进入历史详情，可以看到该次训练的建议。
- 重启 App 后，历史详情仍能看到该次训练内容。

验证方式：

- 完成一次训练并记录不同 RPE。
- 关闭并重开 App。
- 检查历史详情和总结内容不丢失。

## 3. 进阶建议回写到下次处方

目标：

让“下次加重量/加次数/维持/降负荷”的建议影响下一次同动作的建议重量和次数目标。

范围：

- 完成训练时生成建议。
- 建议保存到动作或独立 suggestion 记录。
- 下次训练页展示最新建议，而不是永远展示 `startingWeight`。

建议数据：

- `lastSuggestedWeight`
- `lastSuggestedRepTarget`
- `lastSuggestionType`
- `lastSuggestionReason`

建议涉及文件：

- `src/domain/progression.ts`
- `src/state/appState.tsx`
- `src/state/workoutStore.ts`
- `src/app/workout/[sessionId].tsx`
- `src/app/index.tsx`
- `src/types/training.ts`

验收标准：

- 某动作全部组达到次数上限且 RPE 合理后，下次训练页展示加重后的重量。
- RPE 偏高时，下次训练页展示维持建议。
- 减载或降负荷建议不会被当作普通加重处理。

验证方式：

- 手动输入一组能触发 `add_weight` 的训练。
- 完成训练后回首页，再进入下一次训练。
- 确认该动作展示新的建议负荷。

## 4. 恢复状态和休息日记录

目标：

休息日不是空白页，用户可以记录疲劳、酸痛和睡眠状态。

范围：

- 休息日首页展示“记录恢复状态”按钮。
- 恢复记录包含疲劳、酸痛、睡眠。
- 恢复记录进入历史。
- 高疲劳可以传给进阶规则作为上下文。

建议涉及文件：

- `src/app/index.tsx`
- 新增 `src/app/recovery/current.tsx`
- `src/state/appState.tsx`
- `src/types/training.ts`
- `src/domain/progression.ts`

验收标准：

- 休息日点击记录恢复状态，可以保存疲劳、酸痛、睡眠。
- 历史页能看到休息/恢复记录。
- 如果疲劳高，下一次训练总结建议更保守。

验证方式：

- 把计划推进到休息日。
- 记录一次高疲劳恢复状态。
- 完成下一次训练，检查建议是否受疲劳影响。

## 5. 疼痛标记和安全建议

目标：

训练中允许用户标记某个动作有疼痛，系统停止自动加重，并提示调整动作或降低负荷。

范围：

- 每个动作卡片增加疼痛标记入口。
- 疼痛标记进入 `ExerciseLog.pain`。
- 总结页展示 `review_pain` 建议。
- 下次该动作不自动加重。

建议涉及文件：

- `src/app/workout/[sessionId].tsx`
- `src/app/workout/[sessionId]/summary.tsx`
- `src/domain/progression.ts`
- `src/types/training.ts`

验收标准：

- 标记疼痛后完成训练，该动作建议显示“检查疼痛”。
- 即使次数达标，也不会给出加重量。
- 历史详情能看到该动作曾标记疼痛。

验证方式：

- 训练中给卧推标记疼痛。
- 输入达标组数和次数。
- 完成训练后确认建议不是 `add_weight`。

## 6. 减载周和手动减载

目标：

支持固定减载周和用户手动触发减载，让减载成为训练周期的一部分。

范围：

- 首页能识别减载日。
- 计划页可以手动开启/结束减载。
- 减载训练页展示降低后的目标。
- 减载训练不生成加重建议。

建议涉及文件：

- `src/domain/schedule.ts`
- `src/domain/progression.ts`
- `src/state/appState.tsx`
- `src/app/index.tsx`
- `src/app/plan.tsx`
- `src/app/workout/[sessionId].tsx`
- `src/app/workout/[sessionId]/summary.tsx`

验收标准：

- 到达固定减载周期时，首页显示减载日。
- 手动开启减载后，训练建议降低重量或组数。
- 减载完成后可以回到正常训练状态。

验证方式：

- 手动把计划当前周期设为减载周期。
- 进入训练页检查处方变化。
- 完成训练后检查建议类型为 `deload`。

## 7. 漏练顺延

目标：

用户漏练后，计划按训练日顺序顺延，而不是错误跳过训练日。

范围：

- 增加“今天跳过/改为休息”入口。
- 跳过后记录原因可选。
- 下一次仍然安排原本该练的训练日。

建议涉及文件：

- `src/domain/schedule.ts`
- `src/state/appState.tsx`
- `src/app/index.tsx`
- `src/types/training.ts`
- `src/app/history.tsx`

验收标准：

- 训练日选择跳过后，历史出现跳过/休息记录。
- 第二天首页仍展示同一个训练日。
- 不破坏练 2 休 1 或练 3 休 1 的滚动逻辑。

验证方式：

- 在训练日点击跳过。
- 模拟次日或手动推进日期。
- 确认训练日没有被跳过。

## 8. 规则测试

目标：

给核心训练规则补测试，避免后续改 UI 时把进阶逻辑弄坏。

范围：

- 测试 `calculateProgression`。
- 测试 `getTodaySessionType`。
- 测试 `getTrainingDayForRollingIndex`。
- 测试减载和休息日判断。

建议工具：

- Jest 或 Vitest，选一个即可。

建议涉及文件：

- `src/domain/progression.ts`
- `src/domain/schedule.ts`
- 新增测试文件，例如 `src/domain/progression.test.ts`
- `package.json`

验收标准：

- `add_weight`、`add_reps`、`maintain`、`reduce_load`、`deload`、`review_pain` 都有测试覆盖。
- 练 2 休 1 和练 3 休 1 的滚动顺序都有测试覆盖。
- 新增 `npm test` 脚本。

验证方式：

- `npm test`
- `npm run lint`
- `npx tsc --noEmit`

## 9. 账号和 Supabase 同步

目标：

让数据可以跨设备保存，为真实试用用户做准备。

范围：

- Supabase Auth 登录。
- 保存用户计划、训练日、动作、训练记录、建议。
- 本地数据可以同步到云端。
- 暂不做复杂社交、教练协作或支付。

建议涉及文件：

- 新增 Supabase client
- 新增数据访问层
- `src/state/appState.tsx`
- `src/types/training.ts`
- Supabase migration 文件

验收标准：

- 用户登录后创建计划，数据写入 Supabase。
- 重装 App 后登录同一账号，计划和历史能恢复。
- 离线时不丢当前训练草稿。

验证方式：

- 新建测试账号。
- 创建计划并完成训练。
- 清除本地数据后重新登录。
- 确认云端数据恢复。

## 10. 发布准备

目标：

把项目从开发原型推进到可安装测试包。

范围：

- 配置 EAS Build。
- 设置 iOS bundle identifier。
- 设置 Android package。
- 准备生产图标和启动图。
- 准备隐私政策和基础说明。
- 增加版本号管理。

建议涉及文件：

- `app.json`
- 新增 `eas.json`
- `README.md`
- `assets/images/*`

验收标准：

- 可以生成 Android preview build。
- 可以生成 iOS preview build。
- 真机安装后核心流程可用。
- README 说明如何运行、测试、打包。

验证方式：

- `npx eas build --platform android --profile preview`
- `npx eas build --platform ios --profile preview`
- 真机安装后跑完整流程。

## 每次新功能开发的通用要求

开发前：

- 先读 `docs/product-v0.md`。
- 再读 `docs/app-flow-v0.md`。
- 再读本文件对应功能块。
- 明确本次只做一个功能块。

开发中：

- 尽量少改无关文件。
- 保持现有视觉和组件风格。
- 不提前接入 AI。
- 不把示例计划当成用户真实计划。

完成后：

- 跑 `npm run lint`。
- 跑 `npx tsc --noEmit`。
- 如果新增测试，跑 `npm test`。
- 在最终回复中说明改了哪些文件、怎么验证、还有什么没做。
