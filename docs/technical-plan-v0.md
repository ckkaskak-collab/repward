# 增肌周期训练 App v0 技术方案

## 1. 技术目标

v0 的技术目标不是做一个复杂平台，而是快速做出一个可给真实用户试用的手机 App。

核心要求：

- 能在手机上使用
- 能创建自定义训练计划
- 能记录每组训练数据
- 能保存历史训练
- 能根据规则生成下一次进阶建议
- 能支持未来接入 AI 解释和计划调整

## 2. 推荐技术栈

### 前端

推荐使用：

- Expo
- React Native
- TypeScript
- Expo Router

原因：

- 适合快速开发手机 App
- 一套代码可覆盖 iOS 和 Android
- 开发成本比原生 App 低
- TypeScript 方便把训练规则写清楚
- 后续可以继续接入登录、数据库和云函数

### 后端和数据库

推荐 v0 使用：

- Supabase Auth
- Supabase Postgres
- Supabase Edge Functions

原因：

- 自带用户登录
- 数据库是 PostgreSQL，适合保存训练计划和训练记录
- Edge Functions 可承载进阶规则、减载判断等后端逻辑
- 比自己从零搭 Node.js 后端更快

### 状态和表单

推荐：

- Zustand：管理本地 UI 状态
- React Hook Form：训练计划和动作编辑表单
- Zod：校验训练数据

v0 也可以先不用复杂状态管理，但训练记录页会有较多临时输入，Zustand 会更顺手。

## 3. 架构方案

整体结构：

```text
手机 App
  ↓
Supabase Auth
  ↓
Supabase Postgres
  ↓
Edge Functions
  ↓
训练进阶规则 / 减载判断 / 计划顺延
```

v0 先采用轻后端方案：

- App 负责界面、输入和展示
- 数据库负责保存用户、计划、动作、训练记录
- Edge Functions 负责核心规则计算
- AI 暂不进入核心训练处方

## 4. 为什么不先做独立后端

暂不推荐一开始就做完整 Node.js / NestJS / Express 后端。

原因：

- 当前产品还在 0-1 验证阶段
- 训练规则可以先用函数承载
- 用户规模早期不会很大
- 独立后端会增加部署、鉴权、日志、运维复杂度

后续如果用户变多、规则复杂、需要教练协作或支付系统，再拆独立后端。

## 5. 数据库设计草案

### users

Supabase Auth 会自带用户表，业务侧可扩展 profile。

### profiles

- id
- user_id
- display_name
- goal
- experience_level
- created_at
- updated_at

### training_plans

- id
- user_id
- name
- goal
- cycle_length_weeks
- split_count
- rhythm_type
- deload_interval_weeks
- current_week
- current_day_index
- status
- created_at
- updated_at

rhythm_type 示例：

- train_2_rest_1
- train_3_rest_1

### training_day_templates

- id
- plan_id
- name
- muscle_groups
- order_index
- created_at
- updated_at

### exercise_templates

- id
- training_day_template_id
- name
- muscle_group
- movement_type
- target_sets
- rep_min
- rep_max
- target_rpe
- rest_seconds
- starting_weight
- progression_enabled
- order_index
- created_at
- updated_at

### workout_sessions

- id
- user_id
- plan_id
- training_day_template_id
- date
- session_type
- status
- fatigue_level
- soreness_level
- sleep_quality
- created_at
- updated_at

session_type：

- training
- rest
- deload

### exercise_logs

- id
- workout_session_id
- exercise_template_id
- suggested_weight
- next_suggestion_type
- note
- created_at
- updated_at

### set_logs

- id
- exercise_log_id
- set_index
- weight
- reps
- rpe
- completed
- created_at
- updated_at

### progression_suggestions

- id
- user_id
- exercise_template_id
- based_on_exercise_log_id
- suggestion_type
- next_weight
- next_rep_target
- reason
- created_at

suggestion_type：

- add_weight
- add_reps
- maintain
- reduce_load
- deload
- review_pain

## 6. 核心后端函数

### generate_next_session

用途：

- 根据当前计划、训练节奏和 current_day_index，生成下一次训练或休息日。

输入：

- plan_id
- user_id

输出：

- session_type
- training_day_template_id
- session_date

### complete_workout_session

用途：

- 用户完成训练后，保存训练记录。
- 触发每个动作的进阶建议计算。

输入：

- workout_session_id
- exercise logs
- set logs
- fatigue/soreness/sleep

输出：

- progression_suggestions
- fatigue_warning
- next_session_preview

### calculate_progression

用途：

- 根据某个动作最近一次或最近几次训练表现，判断下一次建议。

基础规则：

```text
所有目标组达到 rep_max，且 RPE 合理
→ add_weight

未达到 rep_max，且 RPE 合理
→ add_reps

表现下降或 RPE 过高
→ maintain 或 reduce_load

用户标记疼痛
→ review_pain
```

### apply_deload_week

用途：

- 在固定减载周或疲劳触发时，生成减载建议。

输出：

- 降低后的建议重量
- 降低后的组数
- 降低后的目标 RPE

## 7. 前端页面规划

### 首页

路径：

```text
/
```

内容：

- 今天是训练日、休息日还是减载日
- 今日训练名称
- 开始训练按钮
- 下一次训练预告

### 计划页

路径：

```text
/plan
```

内容：

- 当前计划
- 当前周期
- 训练节奏
- 训练日模板列表
- 编辑入口

### 训练日编辑页

路径：

```text
/plan/day/[id]
```

内容：

- 训练日名称
- 训练部位
- 动作列表
- 添加/删除/排序动作
- 编辑组数、次数、RPE、休息时间

### 今日训练页

路径：

```text
/workout/[sessionId]
```

内容：

- 动作卡片
- 每组重量、次数、RPE 输入
- 上次表现
- 本次目标
- 完成训练按钮

### 训练总结页

路径：

```text
/workout/[sessionId]/summary
```

内容：

- 本次训练总结
- 每个动作下次建议
- 疲劳提示
- 下一次训练预告

### 历史页

路径：

```text
/history
```

内容：

- 历史训练列表
- 动作历史
- 简单趋势

## 8. 本地优先和离线问题

v0 可以先不做完整离线模式，但训练页需要避免输入丢失。

建议：

- 训练中输入先保存在本地状态
- 完成训练时统一提交
- 如果网络失败，保留草稿
- 后续再做完整离线同步

## 9. AI 接入计划

v0 不接 AI 或只保留接口位置。

v1/v2 再考虑：

- 解释进阶建议
- 漏练后重排计划
- 根据用户描述生成动作草稿
- 回答训练概念问题

AI 不直接负责：

- 医疗建议
- 伤病诊断
- 无规则约束的训练处方

## 10. 开发顺序

### 阶段 1：项目初始化

- 创建 Expo 项目
- 配置 TypeScript
- 配置路由
- 建基础页面骨架

### 阶段 2：本地静态 MVP

- 不接数据库
- 用 mock 数据创建计划
- 跑通首页、计划页、今日训练页、总结页
- 先把体验做顺

### 阶段 3：接入 Supabase

- 登录
- 建表
- 保存训练计划
- 保存训练记录

### 阶段 4：接入规则函数

- 计算下一次训练
- 计算动作进阶建议
- 支持固定减载周

### 阶段 5：试用和反馈

- 找 5-10 个用户试用
- 看是否能完成连续 3 次训练记录
- 根据反馈调整页面和规则

## 11. 当前建议

当前最稳妥的路线：

```text
Expo + React Native + TypeScript
Supabase Auth + Postgres + Edge Functions
规则引擎优先，AI 延后
先做本地 mock 原型，再接数据库
```

这条路线开发速度快，复杂度可控，也方便后续扩展。
