import { StyleSheet, Text } from 'react-native';

import { ActionButton, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { useAppState } from '@/state/appState';
import { labColors } from '@/theme/lab';
import { mockExercises, mockPlan, mockTrainingDays } from '@/data/mockTraining';

export default function SettingsScreen() {
  const { activeProgram, clearProgram, advancePlan, loadProgram, loadHistory } = useAppState();

  function restoreDemoData() {
    // 1. 载入演示计划
    loadProgram({
      plan: {
        ...mockPlan,
        currentWeek: 2,
        currentDayIndex: 5, // 设为第 5 天以解锁上一练的已完成状态
        status: 'active',
      },
      trainingDays: mockTrainingDays.map((day) => ({ ...day })),
      exercises: mockExercises.map((exercise) => ({
        ...exercise,
        // 预设卧推自动建议加重后的负荷（模拟上一练建议回写成果）
        startingWeight: exercise.id === 'ex-bench' ? 75 : exercise.startingWeight,
        lastSuggestedWeight: exercise.id === 'ex-bench' ? 75 : undefined,
        lastSuggestedRepTarget: exercise.id === 'ex-bench' ? '8' : undefined,
        lastSuggestionType: exercise.id === 'ex-bench' ? 'add_weight' : undefined,
        lastSuggestionReason: exercise.id === 'ex-bench' ? '所有目标组达到次数上限，RPE 合理，且最近表现没有下降趋势。' : undefined,
      })),
      startedDateKey: '2026-06-01',
    });

    // 2. 注入包含 summary 建议的高保真历史数据
    loadHistory([
      {
        id: 'hist-demo-1',
        date: '06/08',
        dateKey: '2026-06-08',
        dayName: 'A / 胸 + 三头 + 肩 + 腹',
        completedExercises: 5,
        totalVolume: 8500,
        exercises: [
          {
            exerciseId: 'ex-bench',
            exerciseName: '杠铃卧推',
            sets: [
              { setIndex: 1, weight: 72.5, reps: 12, rpe: 8, completed: true },
              { setIndex: 2, weight: 72.5, reps: 12, rpe: 8, completed: true },
              { setIndex: 3, weight: 72.5, reps: 12, rpe: 8, completed: true },
            ],
          },
          {
            exerciseId: 'ex-incline-db',
            exerciseName: '上斜哑铃卧推',
            sets: [
              { setIndex: 1, weight: 28, reps: 10, rpe: 8.5, completed: true },
              { setIndex: 2, weight: 28, reps: 10, rpe: 8.5, completed: true },
              { setIndex: 3, weight: 28, reps: 10, rpe: 9, completed: true },
            ],
          },
        ],
        summary: {
          sessionId: 'hist-demo-1',
          completedAt: '2026-06-08T18:00:00.000Z',
          totalVolume: 8500,
          exerciseLogs: [],
          suggestions: [
            {
              exerciseTemplateId: 'ex-bench',
              suggestionType: 'add_weight',
              nextWeight: 75,
              nextRepTarget: '8',
              reason: '所有目标组达到次数上限，RPE 合理，且最近表现没有下降趋势。',
            },
            {
              exerciseTemplateId: 'ex-incline-db',
              suggestionType: 'maintain',
              nextWeight: 28,
              nextRepTarget: '8-12',
              reason: '未达到次数上限，下次维持重量，优先累计次数。',
            },
          ],
          fatigueWarning: '部分组 RPE 偏高，注意组间恢复。',
        },
      },
    ]);
  }

  return (
    <LabScreen>
      <TopBar label="偏好设置" title="设置" />

      <Panel accent>
        <SectionTitle>本地原型状态</SectionTitle>
        <DataRow label="后端" value="未接入" />
        <DataRow label="AI" value="未接入" />
        <DataRow label="当前计划" value={activeProgram ? activeProgram.plan.name : '未创建'} />
        <Text style={styles.note}>当前版本只做本地原型存储；数据会可靠保存在设备本地存储中（AsyncStorage），重新启动后不会丢失。</Text>
      </Panel>

      {activeProgram ? (
        <Panel>
          <SectionTitle>调试工具</SectionTitle>
          <Text style={styles.note}>模拟时间流逝并进入下一天。这会清除当天的“已完成”状态，并将周期计划向前推一天，以便直接开始下一练或休息日。</Text>
          <ActionButton label="模拟推进到下一天" onPress={advancePlan} tone="ghost" />
        </Panel>
      ) : null}

      <Panel>
        <SectionTitle>测试演示数据</SectionTitle>
        <Text style={styles.note}>一键注入高保真测试数据。载入后您会拥有一套完整的四分化计划、上一练回写已生效的卧推（已加重至 75kg），以及一条包含进阶建议和疲劳提示的昨日历史记录。</Text>
        <ActionButton label="一键载入测试演示数据" onPress={restoreDemoData} tone="ghost" />
      </Panel>

      {activeProgram ? (
        <Panel>
          <SectionTitle>重置</SectionTitle>
          <Text style={styles.note}>清除当前本地计划，用于重新体验创建流程。</Text>
          <ActionButton label="清除本地计划" onPress={clearProgram} tone="ghost" />
        </Panel>
      ) : null}
    </LabScreen>
  );
}

const styles = StyleSheet.create({
  note: {
    color: labColors.soft,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },
});
