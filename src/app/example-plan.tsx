import { StyleSheet, View } from 'react-native';

import { ActionButton, DataRow, LabScreen, Metric, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { mockExercises, mockPlan, mockTrainingDays } from '@/data/mockTraining';
import { getRhythmLabel } from '@/domain/schedule';
import { labSpacing } from '@/theme/lab';

export default function ExamplePlanScreen() {
  return (
    <LabScreen>
      <TopBar label="仅供查看" title="示例计划" action={<ActionButton label="返回" href="/" tone="ghost" />} />

      <Panel accent>
        <SectionTitle>仅用于查看，不会设为你的计划</SectionTitle>
        <View style={styles.metrics}>
          <Metric label="分化" value={getSplitLabel(mockPlan.splitCount)} tone="blue" />
          <Metric label="节奏" value={getRhythmLabel(mockPlan.rhythmType)} tone="green" />
          <Metric label="循环" value={`推进 ${mockPlan.cycleLengthWeeks} 个`} tone="amber" />
        </View>
      </Panel>

      <Panel>
        <SectionTitle>{mockPlan.name}</SectionTitle>
        {mockTrainingDays.map((day) => {
          const exercises = mockExercises.filter((exercise) => exercise.trainingDayTemplateId === day.id);
          return (
            <View key={day.id} style={styles.dayBlock}>
              <DataRow label={day.name} value={day.muscleGroups.join(' / ')} />
              {exercises.map((exercise) => (
                <DataRow
                  key={exercise.id}
                  label={exercise.name}
                  value={`${exercise.targetSets} 组 · ${exercise.repMin}-${exercise.repMax} 次 · ${exercise.startingWeight}kg`}
                />
              ))}
            </View>
          );
        })}
      </Panel>

      <ActionButton label="创建自己的训练计划" href="/onboarding/plan-basics" />
    </LabScreen>
  );
}

const styles = StyleSheet.create({
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: labSpacing.sm,
  },
  dayBlock: {
    gap: labSpacing.sm,
    paddingBottom: labSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
});

function getSplitLabel(value: number) {
  if (value === 3) return '三分化';
  if (value === 4) return '四分化';
  return '五分化';
}
