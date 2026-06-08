import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, DataRow, LabScreen, Metric, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getRhythmLabel } from '@/domain/schedule';
import { useAppState } from '@/state/appState';
import { labColors, labSpacing } from '@/theme/lab';

export default function PlanScreen() {
  const { activeProgram } = useAppState();

  if (!activeProgram) {
    return (
      <LabScreen>
        <TopBar label="计划管理" title="还没有计划" />
        <Panel accent>
          <SectionTitle>创建你的训练分化</SectionTitle>
          <Text style={styles.emptyText}>计划页会在创建后展示训练日、节奏、循环安排和动作参数。</Text>
          <ActionButton label="创建训练计划" href="/onboarding/plan-basics" />
          <ActionButton label="查看示例计划" href="/example-plan" tone="ghost" />
        </Panel>
      </LabScreen>
    );
  }

  const { plan, trainingDays, exercises } = activeProgram;

  return (
    <LabScreen>
      <TopBar label="计划管理" title="当前周期" action={<ActionButton label="首页" href="/" tone="ghost" />} />

      <Panel accent>
        <SectionTitle>{plan.name}</SectionTitle>
        <View style={styles.metrics}>
          <Metric label="推进循环" value={`${plan.cycleLengthWeeks} 个`} tone="blue" />
          <Metric label="当前循环" value={`第 ${plan.currentWeek} 个`} tone="green" />
          <Metric label="分化" value={getSplitLabel(plan.splitCount)} />
        </View>
        <DataRow label="训练节奏" value={getRhythmLabel(plan.rhythmType)} />
        <DataRow label="循环安排" value={plan.deloadIntervalWeeks > 0 ? `推进 ${plan.cycleLengthWeeks} 个循环，减载 1 个循环` : '持续滚动，暂不设置减载'} />
      </Panel>

      <Panel>
        <SectionTitle>自定义分化</SectionTitle>
        {trainingDays.map((day) => {
          const dayExercises = exercises.filter((exercise) => exercise.trainingDayTemplateId === day.id);
          return (
            <View key={day.id} style={styles.dayRow}>
              <View style={styles.dayCopy}>
                <DataRow label={day.name} value={day.muscleGroups.join(' / ')} />
                <DataRow label="动作数量" value={`${dayExercises.length} 个`} />
              </View>
              <ActionButton label="编辑" href={`/plan/day/${day.id}`} tone="ghost" />
            </View>
          );
        })}
      </Panel>
    </LabScreen>
  );
}

const styles = StyleSheet.create({
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: labSpacing.sm,
  },
  dayRow: {
    gap: labSpacing.sm,
    paddingBottom: labSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  dayCopy: {
    gap: 2,
  },
  emptyText: {
    color: labColors.soft,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '700',
  },
});

function getSplitLabel(value: number) {
  if (value === 3) return '三分化';
  if (value === 4) return '四分化';
  return '五分化';
}
