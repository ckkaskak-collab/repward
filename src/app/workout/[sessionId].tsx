import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getTodaySessionType, getTrainingDayForRollingIndex } from '@/domain/schedule';
import { useAppState, WorkoutHistoryRecord } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';
import { ExerciseLog, ExerciseTemplate, ProgressionContext, SetLog } from '@/types/training';
import { createInitialExerciseLogs, saveWorkoutSummary } from '@/state/workoutStore';

export default function WorkoutScreen() {
  const { sessionId = 'today' } = useLocalSearchParams<{ sessionId: string }>();
  const { activeProgram, workoutHistory, addWorkoutHistory, markCurrentWorkoutCompleted } = useAppState();
  const day = activeProgram ? getTrainingDayForRollingIndex(activeProgram.plan, activeProgram.trainingDays) : null;
  const exercises = useMemo(
    () =>
      activeProgram && day
        ? activeProgram.exercises
            .filter((exercise) => exercise.trainingDayTemplateId === day.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [activeProgram, day],
  );
  const [logs, setLogs] = useState<ExerciseLog[]>(() => createInitialExerciseLogs(exercises));

  if (!activeProgram || !day) {
    return (
      <LabScreen>
        <TopBar label="训练记录" title="还没有训练计划" />
        <Panel accent>
          <SectionTitle>先建立周期</SectionTitle>
          <Text style={styles.lastLine}>创建计划后，系统才会生成今日训练和训练记录页。</Text>
          <ActionButton label="创建训练计划" href="/onboarding/plan-basics" />
        </Panel>
      </LabScreen>
    );
  }
  const program = activeProgram;
  const trainingDay = day;

  function updateSet(exerciseId: string, setIndex: number, patch: Partial<SetLog>) {
    setLogs((current) =>
      current.map((log) =>
        log.exerciseTemplateId === exerciseId
          ? {
              ...log,
              sets: log.sets.map((set) => (set.setIndex === setIndex ? { ...set, ...patch } : set)),
            }
          : log,
      ),
    );
  }

  function completeWorkout() {
    const contextsByExerciseId = buildProgressionContexts(exercises, workoutHistory);
    const summary = saveWorkoutSummary(sessionId, logs, exercises, getTodaySessionType(program.plan), contextsByExerciseId);
    addWorkoutHistory({
      dayName: trainingDay.name,
      completedExercises: logs.length,
      totalVolume: Math.round(summary.totalVolume),
      exercises: logs.map((log) => ({
        exerciseId: log.exerciseTemplateId,
        exerciseName: exercises.find((exercise) => exercise.id === log.exerciseTemplateId)?.name ?? '未命名动作',
        sets: log.sets,
      })),
    });
    markCurrentWorkoutCompleted();
    router.push('/workout/summary');
  }

  return (
    <LabScreen>
      <TopBar label="训练记录" title={day.name} action={<Badge tone="green">记录中</Badge>} />

      <Panel accent>
        <SectionTitle>今日目标</SectionTitle>
        <DataRow label="训练部位" value={day.muscleGroups.join(' / ')} />
        <DataRow label="动作数量" value={`${exercises.length} 个`} />
        <DataRow label="记录格式" value="重量 / 次数 / RPE" />
      </Panel>

      {exercises.map((exercise) => {
        const log = logs.find((item) => item.exerciseTemplateId === exercise.id);
        return (
          <Panel key={exercise.id} style={styles.exercisePanel}>
            <View style={styles.exerciseHeader}>
              <View style={styles.exerciseTitleBlock}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.exerciseMeta}>
                  {exercise.targetSets} 组 · {exercise.repMin}-{exercise.repMax} 次 · 目标强度 {exercise.targetRpe}
                </Text>
              </View>
              <Badge tone="blue">建议 {exercise.startingWeight}kg</Badge>
            </View>
            <Text style={styles.lastLine}>上次暂无记录，使用你创建计划时填写的初始重量。</Text>
            <View style={styles.tableShell}>
              <View style={styles.setHeader}>
                <Text style={[styles.setHeaderText, styles.setIndexColumn]}>组</Text>
                <Text style={styles.setHeaderText}>重量</Text>
                <Text style={styles.setHeaderText}>次数</Text>
                <Text style={styles.setHeaderText}>RPE</Text>
              </View>
              {log?.sets.map((set) => (
                <View key={set.setIndex} style={styles.setRow}>
                  <Text style={[styles.setIndex, styles.setIndexColumn]}>{set.setIndex}</Text>
                  <SetInput value={set.weight} onChange={(value) => updateSet(exercise.id, set.setIndex, { weight: value })} />
                  <SetInput value={set.reps} onChange={(value) => updateSet(exercise.id, set.setIndex, { reps: value })} />
                  <SetInput value={set.rpe} onChange={(value) => updateSet(exercise.id, set.setIndex, { rpe: value })} />
                </View>
              ))}
            </View>
          </Panel>
        );
      })}

      {exercises.length > 0 ? (
        <ActionButton label="完成训练并生成建议" onPress={completeWorkout} />
      ) : (
        <Panel>
          <SectionTitle>还没有动作</SectionTitle>
          <Text style={styles.lastLine}>请先到计划页为今日训练日添加动作。</Text>
        </Panel>
      )}
    </LabScreen>
  );
}

function buildProgressionContexts(
  exercises: ExerciseTemplate[],
  workoutHistory: WorkoutHistoryRecord[],
): Record<string, ProgressionContext> {
  return Object.fromEntries(
    exercises.map((exercise) => {
      const previousLogs = workoutHistory
        .flatMap((record) => record.exercises ?? [])
        .filter((historyExercise) => historyExercise.exerciseId === exercise.id || historyExercise.exerciseName === exercise.name)
        .slice(0, 2)
        .map((historyExercise) => ({
          exerciseTemplateId: exercise.id,
          sets: historyExercise.sets,
        }));

      return [exercise.id, { previousLogs }];
    }),
  );
}

function SetInput({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <TextInput
      value={String(value)}
      onChangeText={(text) => onChange(Number(text) || 0)}
      keyboardType="decimal-pad"
      selectTextOnFocus
      style={styles.setInput}
    />
  );
}

const styles = StyleSheet.create({
  exercisePanel: {
    gap: labSpacing.md,
  },
  exerciseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: labSpacing.md,
    alignItems: 'flex-start',
    width: '100%',
  },
  exerciseTitleBlock: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },
  exerciseName: {
    color: labColors.text,
    fontSize: 20,
    fontWeight: '900',
  },
  exerciseMeta: {
    color: labColors.muted,
    fontSize: 13,
    fontWeight: '800',
  },
  lastLine: {
    color: labColors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  tableShell: {
    gap: 6,
    padding: 8,
    borderRadius: labRadius.md,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
  },
  setHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  setHeaderText: {
    flex: 1,
    minWidth: 0,
    color: labColors.muted,
    fontSize: 11,
    fontWeight: '900',
    textAlign: 'center',
  },
  setRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    width: '100%',
  },
  setIndex: {
    color: labColors.greenDeep,
    fontSize: 16,
    fontWeight: '900',
    textAlign: 'center',
  },
  setIndexColumn: {
    width: 34,
    flexGrow: 0,
    flexShrink: 0,
  },
  setInput: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surface,
    color: labColors.text,
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '900',
  },
});
