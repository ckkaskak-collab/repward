# Supabase 后端接入说明

当前接入状态：

- 已安装 `@supabase/supabase-js` 和 `react-native-url-polyfill`。
- 已新增 `src/lib/supabase.ts`，使用 Expo 公开环境变量初始化 Supabase client。
- 已新增 `supabase/migrations/0001_initial_training_schema.sql`，包含训练计划、训练日、动作、训练记录、组记录和进阶建议表。
- 已新增 `supabase/migrations/0002_add_foreign_key_indexes.sql`，补齐外键索引。
- 已为业务表开启 RLS，登录用户只能读写自己的 `user_id` 数据。
- 已应用到 Supabase `fitness-app` 项目：`https://ugzqgqfjhaxfrjdfxybo.supabase.co`。
- 设置页已有邮箱密码登录、注册、退出入口。
- 注册和重发确认邮件会带 `emailRedirectTo`，默认回跳当前站点的 `/settings`，也可通过 `EXPO_PUBLIC_SUPABASE_AUTH_REDIRECT_URL` 固定。
- 用户已登录时，创建计划会把计划、训练日和动作模板写入 Supabase，并把远端 ID 缓存在本地状态中；本地计划创建不依赖网络成功。
- 完成训练后，会把 `workout_sessions`、`exercise_logs`、`set_logs`、`progression_suggestions` 写入 Supabase，并同步更新远端动作模板的最新进阶建议。
- 记录休息日恢复状态后，会把恢复 session 写入 Supabase。
- 登录后如果本地没有训练计划，会从 Supabase 恢复该账号最新训练计划、训练日、动作模板、训练历史和恢复记录。

## 1. 创建环境变量

复制 `.env.example` 为 `.env`，填入 Supabase 项目配置：

```text
EXPO_PUBLIC_SUPABASE_URL=你的 Supabase Project URL
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=你的 Supabase publishable key
EXPO_PUBLIC_SUPABASE_AUTH_REDIRECT_URL=http://localhost:8081/settings
```

本项目当前 URL：

```text
EXPO_PUBLIC_SUPABASE_URL=https://ugzqgqfjhaxfrjdfxybo.supabase.co
```

`EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` 在 Supabase Dashboard 的 API Keys 页面复制。不要使用 service role key。

邮件确认链接要求 Supabase Dashboard 允许回跳地址：

- Authentication -> URL Configuration -> Redirect URLs 加入 `http://localhost:8081/settings`
- 如果使用 Expo tunnel / exp.direct 调试，也要加入当前页面对应的 `https://...exp.direct/settings`

旧确认邮件显示 `otp_expired` 时不能继续使用，需要在设置页点击“重发确认邮件”，然后打开最新一封邮件。

不要提交 `.env`。

## 2. 执行数据库迁移

迁移已通过 Supabase MCP 应用到 `fitness-app`。如果需要在新环境手动重建，按顺序执行：

```text
supabase/migrations/0001_initial_training_schema.sql
supabase/migrations/0002_add_foreign_key_indexes.sql
```

也可以后续接入 Supabase CLI 后用迁移命令执行。

## 3. 下一步建议

后端下一步不要一次性替换全部本地状态。建议顺序：

1. 为登录前已创建的本地计划补“上传并绑定云端 ID”的入口。
2. 将计划页编辑动作、节奏、减载状态同步回 Supabase。
3. 给“本地已有计划 + 云端也有计划”的情况加人工选择，不自动覆盖。
4. 最后再做离线失败重试和冲突处理。
