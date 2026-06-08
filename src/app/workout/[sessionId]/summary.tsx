import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Metric, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getSuggestionLabel } from '@/domain/progression';
import { getTodaySessionType, getTrainingDayForRollingIndex } from '@/domain/schedule';
import { useAppState } from '@/state/appState';
import { labColors, labSpacing } from '@/theme/lab';
import { getWorkoutSummary, saveWorkoutSummary, createInitialExerciseLogs } from '@/state/workoutStore';
import { SuggestionType } from '@/types/training';

export default function WorkoutSummaryScreen() {
  const { sessionId = 'current' } = useLocalSearchParams<{ sessionId: string }>();
  const { activeProgram, advancePlan } = useAppState();

  if (!activeProgram) {
    return (
      <LabScreen>
        <TopBar label="训练报告" title="还没有训练计划" />
        <Panel accent>
          <SectionTitle>没有可总结的训练</SectionTitle>
          <Text style={styles.reason}>创建计划并完成一次训练后，这里会显示下次进阶建议。</Text>
          <ActionButton label="创建训练计划" href="/onboarding/plan-basics" />
        </Panel>
      </LabScreen>
    );
  }

  const todayDay = getTrainingDayForRollingIndex(activeProgram.plan, activeProgram.trainingDays);
  const todayExercises = activeProgram.exercises.filter((exercise) => exercise.trainingDayTemplateId === todayDay.id);
  const summary =
    getWorkoutSummary(sessionId) ??
    saveWorkoutSummary(
      sessionId,
      createInitialExerciseLogs(todayExercises),
      todayExercises,
      getTodaySessionType(activeProgram.plan),
    );
  const completedExercises = summary.exerciseLogs.length;
  const topSignal = summary.suggestions[0]?.suggestionType ?? 'maintain';

  return (
    <LabScreen>
      <TopBar label="训练报告" title="训练总结" action={<Badge tone={getTone(topSignal)}>{getSuggestionLabel(topSignal)}</Badge>} />

      <Panel accent>
        <SectionTitle>本次输出</SectionTitle>
        <View style={styles.metrics}>
          <Metric label="动作" value={`${completedExercises}`} tone="green" />
          <Metric label="总容量" value={`${Math.round(summary.totalVolume)}`} tone="blue" />
          <Metric label="状态" value={summary.fatigueWarning ? '偏高' : '稳定'} tone={summary.fatigueWarning ? 'amber' : 'green'} />
        </View>
      </Panel>

      <Panel>
        <SectionTitle>下次进阶建议</SectionTitle>
        {summary.suggestions.map((suggestion) => {
          const exercise = todayExercises.find((item) => item.id === suggestion.exerciseTemplateId);
          return (
            <View key={suggestion.exerciseTemplateId} style={styles.suggestionCard}>
              <View style={styles.suggestionHeader}>
                <Text style={styles.exerciseName}>{exercise?.name}</Text>
                <Badge tone={getTone(suggestion.suggestionType)}>{getSuggestionLabel(suggestion.suggestionType)}</Badge>
              </View>
              <DataRow label="下次重量" value={`${suggestion.nextWeight} kg`} />
              <DataRow label="次数目标" value={suggestion.nextRepTarget} />
              <Text style={styles.reason}>{suggestion.reason}</Text>
            </View>
          );
        })}
      </Panel>

      {summary.fatigueWarning ? (
        <Panel>
          <SectionTitle>疲劳提示</SectionTitle>
          <Text style={styles.warning}>{summary.fatigueWarning}</Text>
        </Panel>
      ) : null}

      <View style={styles.actions}>
        <ActionButton
          label="回到今日"
          onPress={() => {
            advancePlan();
            router.replace('/');
          }}
          tone="blue"
        />
        <ActionButton label="查看历史" href="/history" tone="ghost" />
      </View>
    </LabScreen>
  );
}

function getTone(type: SuggestionType) {
  if (type === 'add_weight') return 'green';
  if (type === 'add_reps') return 'blue';
  if (type === 'reduce_load' || type === 'review_pain') return 'red';
  if (type === 'deload') return 'amber';
  return 'amber';
}

const styles = StyleSheet.create({
  metrics: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: labSpacing.sm,
  },
  suggestionCard: {
    gap: labSpacing.sm,
    paddingBottom: labSpacing.md,
    borderBottomWidth: 1,
    borderBottomColor: labColors.rail,
  },
  suggestionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: labSpacing.md,
    alignItems: 'center',
  },
  exerciseName: {
    color: labColors.text,
    fontSize: 17,
    fontWeight: '900',
    flex: 1,
  },
  reason: {
    color: labColors.soft,
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },
  warning: {
    color: labColors.amber,
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '800',
  },
  actions: {
    gap: labSpacing.sm,
  },
});
