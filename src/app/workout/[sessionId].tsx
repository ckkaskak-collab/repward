import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getExerciseLoadLabel } from '@/domain/progression';
import { getTodaySessionType, getTrainingDayForRollingIndex } from '@/domain/schedule';
import { useAppState, WorkoutHistoryExercise, WorkoutHistoryRecord } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';
import { ExerciseLog, ExerciseTemplate, ProgressionContext, SetLog } from '@/types/training';
import { createInitialExerciseLogs, saveWorkoutSummary } from '@/state/workoutStore';

export default function WorkoutScreen() {

  const { activeProgram, workoutHistory, addWorkoutHistory, markCurrentWorkoutCompleted, updateExercise } = useAppState();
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
  const sessionType = activeProgram ? getTodaySessionType(activeProgram.plan) : 'training';
  const [logs, setLogs] = useState<ExerciseLog[]>(() => createInitialExerciseLogs(exercises, sessionType));
  const [restTimers, setRestTimers] = useState<Record<string, number>>({});

  useEffect(() => {
    if (!Object.values(restTimers).some((seconds) => seconds > 0)) {
      return;
    }

    const interval = setInterval(() => {
      setRestTimers((current) =>
        Object.fromEntries(
          Object.entries(current).map(([exerciseId, seconds]) => [exerciseId, Math.max(0, seconds - 1)]),
        ),
      );
    }, 1000);

    return () => clearInterval(interval);
  }, [restTimers]);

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

  function copyPreviousSets(exerciseId: string, previousExercise: WorkoutHistoryExercise) {
    setLogs((current) =>
      current.map((log) =>
        log.exerciseTemplateId === exerciseId
          ? {
              ...log,
              sets: log.sets.map((set, index) => {
                const previousSet = previousExercise.sets[index];
                return previousSet
                  ? {
                      ...set,
                      weight: previousSet.weight,
                      reps: previousSet.reps,
                      rpe: previousSet.rpe,
                      completed: previousSet.completed,
                    }
                  : set;
              }),
            }
          : log,
      ),
    );
  }

  function togglePain(exerciseId: string) {
    setLogs((current) =>
      current.map((log) =>
        log.exerciseTemplateId === exerciseId
          ? {
              ...log,
              pain: !log.pain,
            }
          : log,
      ),
    );
  }

  function startRestTimer(exercise: ExerciseTemplate) {
    setRestTimers((current) => ({
      ...current,
      [exercise.id]: exercise.restSeconds,
    }));
  }

  function completeWorkout() {
    const contextsByExerciseId = buildProgressionContexts(exercises, workoutHistory);
    const sessionType = getTodaySessionType(program.plan);
    const historyId = `history-${Date.now()}`;
    const summary = saveWorkoutSummary(historyId, logs, exercises, sessionType, contextsByExerciseId);
    addWorkoutHistory({
      id: historyId,
      planId: program.plan.id,
      dayName: trainingDay.name,
      completedExercises: logs.length,
      totalVolume: Math.round(summary.totalVolume),
      exercises: logs.map((log) => ({
        exerciseId: log.exerciseTemplateId,
        exerciseName: exercises.find((exercise) => exercise.id === log.exerciseTemplateId)?.name ?? '未命名动作',
        sets: log.sets,
        pain: log.pain,
      })),
      summary,
    });

    // 将最新的进阶建议回写更新到对应的动作模板上
    summary.suggestions.forEach((suggestion) => {
      const isDeloadSuggestion = suggestion.suggestionType === 'deload';
      const updateData: Partial<ExerciseTemplate> = {
        lastSuggestedWeight: suggestion.nextWeight,
        lastSuggestedRepTarget: suggestion.nextRepTarget,
        lastSuggestionType: suggestion.suggestionType,
        lastSuggestionReason: suggestion.reason,
      };

      // 只有在非减载建议时，才更新 startingWeight，防止减载周的下调重量污染下一次正常训练的重量处方
      if (!isDeloadSuggestion) {
        updateData.startingWeight = suggestion.nextWeight;
      }

      updateExercise(suggestion.exerciseTemplateId, updateData);
    });

    markCurrentWorkoutCompleted(sessionType);
    router.push(`/workout/${historyId}/summary`);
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
        const previousExercise = findPreviousHistoryExercise(exercise, workoutHistory);
        const restRemaining = restTimers[exercise.id] ?? 0;
        const isPain = log?.pain ?? false;

        const isDeload = sessionType === 'deload';
        const displaySets = isDeload ? Math.max(1, Math.ceil(exercise.targetSets * 0.6)) : exercise.targetSets;
        const displayWeight = isDeload ? Math.round(exercise.startingWeight * 0.85 * 2) / 2 : exercise.startingWeight;
        const displayRpe = isDeload ? 6 : exercise.targetRpe;

        return (
          <Panel key={exercise.id} style={styles.exercisePanel}>
            <View style={styles.exerciseHeader}>
              <View style={styles.exerciseTitleBlock}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.exerciseMeta}>
                  {displaySets} 组 · {exercise.repMin}-{exercise.repMax} 次 · 目标强度 RPE {displayRpe} · 休息 {formatRest(exercise.restSeconds)}
                </Text>
              </View>
              <Badge tone={isDeload ? 'amber' : 'blue'}>
                {isDeload ? `减载建议 ${displayWeight}kg` : `建议 ${getExerciseLoadLabel(exercise)}`}
              </Badge>
            </View>
            <Text style={styles.lastLine}>
              {previousExercise
                ? `上次：${formatSetSummary(previousExercise.sets)}`
                : '上次暂无记录，使用你创建计划时填写的初始重量。'}
            </Text>
            <View style={styles.quickActions}>
              <Pressable
                disabled={!previousExercise}
                onPress={() => previousExercise && copyPreviousSets(exercise.id, previousExercise)}
                style={[styles.quickButton, !previousExercise && styles.quickButtonDisabled]}
              >
                <Text style={[styles.quickButtonText, !previousExercise && styles.quickButtonTextDisabled]}>
                  复制上次
                </Text>
              </Pressable>
              <Pressable onPress={() => startRestTimer(exercise)} style={styles.quickButton}>
                <Text style={styles.quickButtonText}>
                  {restRemaining > 0 ? `休息 ${formatTimer(restRemaining)}` : `休息 ${formatRest(exercise.restSeconds)}`}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => togglePain(exercise.id)}
                style={[styles.quickButton, isPain && styles.painActiveButton]}
              >
                <Text style={[styles.quickButtonText, isPain && styles.painActiveButtonText]}>
                  {isPain ? '⚠️ 有疼痛' : '标记疼痛'}
                </Text>
              </Pressable>
            </View>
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
  // Find the latest recovery log
  const lastRecoveryLog = workoutHistory.find((record) => record.isRecoveryLog);
  // Find the latest training log
  const lastTrainingLog = workoutHistory.find((record) => !record.isRecoveryLog);

  // Check if the recovery log is newer than the last training log
  let isFatigueHigh = false;
  if (lastRecoveryLog) {
    const recoveryIndex = workoutHistory.indexOf(lastRecoveryLog);
    const trainingIndex = lastTrainingLog ? workoutHistory.indexOf(lastTrainingLog) : -1;
    if (trainingIndex === -1 || recoveryIndex < trainingIndex) {
      isFatigueHigh = lastRecoveryLog.fatigueLevel === 'high';
    }
  }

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

      return [exercise.id, { previousLogs, fatigueHigh: isFatigueHigh }];
    }),
  );
}

function findPreviousHistoryExercise(exercise: ExerciseTemplate, workoutHistory: WorkoutHistoryRecord[]) {
  return workoutHistory
    .flatMap((record) => record.exercises ?? [])
    .find((historyExercise) => historyExercise.exerciseId === exercise.id || historyExercise.exerciseName === exercise.name);
}

function formatSetSummary(sets: SetLog[]) {
  return sets.map((set) => `${set.weight}kg x ${set.reps} @${set.rpe}`).join(' / ');
}

function formatRest(seconds: number) {
  if (seconds < 60) {
    return `${seconds}s`;
  }
  const minutes = Math.floor(seconds / 60);
  const restSeconds = seconds % 60;
  return restSeconds === 0 ? `${minutes}min` : `${minutes}:${String(restSeconds).padStart(2, '0')}`;
}

function formatTimer(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const restSeconds = seconds % 60;
  return `${minutes}:${String(restSeconds).padStart(2, '0')}`;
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
  quickActions: {
    flexDirection: 'row',
    gap: labSpacing.sm,
  },
  quickButton: {
    flex: 1,
    minHeight: 40,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: labColors.border,
    backgroundColor: labColors.surfaceElevated,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: labSpacing.sm,
  },
  quickButtonDisabled: {
    opacity: 0.48,
  },
  quickButtonText: {
    color: labColors.text,
    fontSize: 13,
    fontWeight: '900',
  },
  quickButtonTextDisabled: {
    color: labColors.muted,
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
  painActiveButton: {
    borderColor: labColors.red,
    backgroundColor: 'rgba(201, 77, 67, 0.08)',
  },
  painActiveButtonText: {
    color: labColors.red,
  },
});
