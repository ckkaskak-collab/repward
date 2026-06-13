import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { ActionButton, DataRow, LabScreen, Metric, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { mockExercises, mockPlan, mockTrainingDays } from '@/data/mockTraining';
import { getExerciseLoadLabel } from '@/domain/progression';
import { getRhythmLabel } from '@/domain/schedule';
import { useAppState } from '@/state/appState';
import { labSpacing } from '@/theme/lab';

export default function ExamplePlanScreen() {
  const { loadProgram } = useAppState();

  function useExamplePlan() {
    loadProgram({
      plan: {
        ...mockPlan,
        currentWeek: 1,
        currentDayIndex: 1,
        status: 'active',
      },
      trainingDays: mockTrainingDays.map((day) => ({ ...day })),
      exercises: mockExercises.map((exercise) => ({ ...exercise })),
      startedDateKey: getDateKey(new Date()),
    });
    router.replace('/');
  }

  return (
    <LabScreen>
      <TopBar label="可直接采用" title="示例计划" action={<ActionButton label="返回" href="/" tone="ghost" />} />

      <Panel accent>
        <SectionTitle>背二头 / 肩腹肌 / 胸三头 / 腿腹</SectionTitle>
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
                  value={`${exercise.targetSets} 组 · ${exercise.repMin}-${exercise.repMax} 次 · ${getExerciseLoadLabel(exercise)}`}
                />
              ))}
            </View>
          );
        })}
      </Panel>

      <ActionButton label="使用这套四分化计划" onPress={useExamplePlan} />
      <ActionButton label="创建自己的训练计划" href="/onboarding/plan-basics" tone="ghost" />
    </LabScreen>
  );
}

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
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
    borderBottomColor: 'rgba(29, 37, 32, 0.08)',
  },
});

function getSplitLabel(value: number) {
  if (value === 3) return '三分化';
  if (value === 4) return '四分化';
  return '五分化';
}
