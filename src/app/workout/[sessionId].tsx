import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, Modal } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { ActionButton, Badge, DataRow, LabScreen, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getExerciseLoadLabel, getExercisePrescriptionWeight } from '@/domain/progression';
import {
  getCompletedTrainingDaysBeforeDayIndex,
  getTodaySessionType,
  getTrainingDayForCompletedCount,
} from '@/domain/schedule';
import { useAppState, WorkoutHistoryExercise, WorkoutHistoryRecord } from '@/state/appState';
import { labColors, labSpacing } from '@/theme/lab';
import { ExerciseLog, ExerciseTemplate, ProgressionContext, SetLog } from '@/types/training';
import { createInitialExerciseLogs, saveWorkoutSummary } from '@/state/workoutStore';

export default function WorkoutScreen() {

  const { activeProgram, workoutHistory, addWorkoutHistory, syncWorkoutToBackend, markCurrentWorkoutCompleted, updateExercise } = useAppState();
  const sessionType = activeProgram ? getTodaySessionType(activeProgram.plan) : 'training';
  const completedTrainingDayCount = activeProgram
    ? activeProgram.completedTrainingDayCount ?? getCompletedTrainingDaysBeforeDayIndex(activeProgram.plan)
    : 0;
  const day = activeProgram
    ? getTrainingDayForCompletedCount(activeProgram.trainingDays, completedTrainingDayCount)
    : null;
  const exercises = useMemo(
    () =>
      activeProgram && day
        ? activeProgram.exercises
            .filter((exercise) => exercise.trainingDayTemplateId === day.id)
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [],
    [activeProgram, day],
  );
  const initialLogs = useMemo(
    () => createInitialExerciseLogs(exercises, sessionType, false),
    [exercises, sessionType],
  );
  const initialLogsKey = useMemo(
    () =>
      [
        sessionType,
        ...exercises.map((exercise) =>
          [
            exercise.id,
            exercise.targetSets,
            exercise.repMin,
            exercise.repMax,
            exercise.targetRpe,
            exercise.startingWeight,
            exercise.startingWeightLabel,
            exercise.lastSuggestedWeight,
            exercise.lastSuggestedRepTarget,
            exercise.lastSuggestionType,
          ].join(':'),
        ),
      ].join('|'),
    [exercises, sessionType],
  );
  const [logsState, setLogsState] = useState<{ key: string; logs: ExerciseLog[] }>(() => ({
    key: initialLogsKey,
    logs: initialLogs,
  }));
  const [restTimers, setRestTimers] = useState<Record<string, number>>({});
  const [activeTimer, setActiveTimer] = useState<{
    exerciseId: string;
    exerciseName: string;
    totalDuration: number;
  } | null>(null);

  if (logsState.key !== initialLogsKey) {
    setLogsState({
      key: initialLogsKey,
      logs: initialLogs,
    });
  }

  const logs = logsState.key === initialLogsKey ? logsState.logs : initialLogs;
  const setLogs = useCallback((updater: ExerciseLog[] | ((current: ExerciseLog[]) => ExerciseLog[])) => {
    setLogsState((current) => ({
      key: current.key,
      logs: typeof updater === 'function' ? updater(current.logs) : updater,
    }));
  }, []);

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

  useEffect(() => {
    if (activeTimer) {
      const remaining = restTimers[activeTimer.exerciseId] ?? 0;
      if (remaining <= 0) {
        const handle = setTimeout(() => {
          setActiveTimer(null);
        }, 0);
        return () => clearTimeout(handle);
      }
    }
  }, [restTimers, activeTimer]);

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
                      completed: false,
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
    const currentVal = restTimers[exercise.id] ?? 0;
    const duration = currentVal > 0 ? currentVal : exercise.restSeconds;
    if (currentVal <= 0) {
      setRestTimers((current) => ({
        ...current,
        [exercise.id]: duration,
      }));
    }
    setActiveTimer({
      exerciseId: exercise.id,
      exerciseName: exercise.name,
      totalDuration: Math.max(exercise.restSeconds, duration),
    });
  }

  function toggleSetCompletion(exercise: ExerciseTemplate, set: SetLog) {
    const nextCompletedState = !set.completed;
    setLogs((current) =>
      current.map((log) =>
        log.exerciseTemplateId === exercise.id
          ? {
              ...log,
              sets: log.sets.map((item) =>
                item.setIndex === set.setIndex ? { ...item, completed: nextCompletedState } : item
              ),
            }
          : log
      )
    );

    if (nextCompletedState) {
      setRestTimers((current) => ({
        ...current,
        [exercise.id]: exercise.restSeconds,
      }));
      setActiveTimer({
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        totalDuration: exercise.restSeconds,
      });
    }
  }

  function adjustTime(amount: number) {
    if (!activeTimer) return;
    const exerciseId = activeTimer.exerciseId;
    setRestTimers((current) => {
      const currentVal = current[exerciseId] ?? 0;
      const newVal = Math.max(0, currentVal + amount);
      return {
        ...current,
        [exerciseId]: newVal,
      };
    });
    setActiveTimer((prev) => {
      if (!prev) return null;
      const currentVal = restTimers[exerciseId] ?? 0;
      const newVal = Math.max(0, currentVal + amount);
      return {
        ...prev,
        totalDuration: Math.max(prev.totalDuration, newVal),
      };
    });
  }

  function completeWorkout() {
    const contextsByExerciseId = buildProgressionContexts(exercises, workoutHistory);
    const plannedSessionType = getTodaySessionType(program.plan);
    const completedSessionType = plannedSessionType === 'rest' ? 'training' : plannedSessionType;
    const historyId = `history-${Date.now()}`;
    const summary = saveWorkoutSummary(historyId, logs, exercises, completedSessionType, contextsByExerciseId);
    const historyRecord = {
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
    };
    addWorkoutHistory(historyRecord);

    // 将最新的进阶建议回写更新到对应的动作模板上
    summary.suggestions.forEach((suggestion) => {
      const isDeloadSuggestion = suggestion.suggestionType === 'deload';

      const updateData: Partial<ExerciseTemplate> = {
        lastSuggestedRepTarget: suggestion.nextRepTarget,
        lastSuggestionType: suggestion.suggestionType,
        lastSuggestionReason: suggestion.reason,
      };

      // 只有在非减载建议时，才更新 lastSuggestedWeight，将建议得到的进阶重量写回
      if (!isDeloadSuggestion) {
        updateData.lastSuggestedWeight = suggestion.nextWeight;
      }

      updateExercise(suggestion.exerciseTemplateId, updateData);
    });

    markCurrentWorkoutCompleted(completedSessionType);
    syncWorkoutToBackend(historyRecord, completedSessionType, trainingDay.id);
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
        const baseWeight = getExercisePrescriptionWeight(exercise);
        const displaySets = isDeload ? Math.max(1, Math.ceil(exercise.targetSets * 0.5)) : exercise.targetSets;
        const displayWeight = baseWeight;
        const displayRpe = isDeload ? 6 : exercise.targetRpe;
        const displayRepsText = isDeload
          ? `${Math.max(1, Math.ceil(exercise.repMin * 0.6))} 次`
          : `${exercise.repMin}-${exercise.repMax} 次`;

        let displayBadgeLabel = `建议 ${getExerciseLoadLabel(exercise)}`;
        let displayBadgeTone: 'green' | 'blue' | 'red' | 'amber' | 'neutral' = 'blue';

        if (isDeload) {
          displayBadgeLabel = `减载建议 ${displayWeight}${exercise.weightUnit === 'plate' ? '片' : (exercise.weightUnit || 'kg')}`;
          displayBadgeTone = 'amber';
        } else if (exercise.lastSuggestionType) {
          if (exercise.lastSuggestionType === 'add_weight') {
            displayBadgeTone = 'green';
          } else if (exercise.lastSuggestionType === 'add_reps') {
            displayBadgeTone = 'blue';
          } else if (exercise.lastSuggestionType === 'reduce_load' || exercise.lastSuggestionType === 'review_pain') {
            displayBadgeTone = 'red';
          } else {
            displayBadgeTone = 'amber';
          }
        }

        return (
          <Panel key={exercise.id} style={styles.exercisePanel}>
            <View style={styles.exerciseHeader}>
              <View style={styles.exerciseTitleBlock}>
                <Text style={styles.exerciseName}>{exercise.name}</Text>
                <Text style={styles.exerciseMeta}>
                  {displaySets} 组 · {displayRepsText} · 目标强度 RPE {displayRpe} · 休息 {formatRest(exercise.restSeconds)}
                </Text>
              </View>
              <Badge tone={displayBadgeTone}>
                {displayBadgeLabel}
              </Badge>
            </View>
            <Text style={styles.lastLine}>
              {previousExercise
                ? `上次：${formatSetSummary(previousExercise.sets, exercise.weightUnit)}`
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
                <View style={styles.setIndexColumn} />
                <Text style={styles.setHeaderText}>重量</Text>
                <Text style={styles.setHeaderText}>次数</Text>
                <Text style={styles.setHeaderText}>RPE</Text>
                <View style={styles.setActionColumn} />
              </View>
              {log?.sets.map((set) => {
                const isSetCompleted = set.completed;
                const prevSet = previousExercise?.sets[set.setIndex - 1];
                return (
                  <View key={set.setIndex} style={[styles.setRow, isSetCompleted && styles.completedSetRow]}>
                    <Text style={[styles.setIndex, styles.setIndexColumn, isSetCompleted && styles.completedSetIndex]}>{set.setIndex}</Text>
                    <SetInput
                      value={set.weight}
                      onChange={(value) => updateSet(exercise.id, set.setIndex, { weight: value })}
                      editable={!isSetCompleted}
                      subLabel={prevSet ? `${prevSet.weight}${exercise.weightUnit === 'plate' ? '片' : (exercise.weightUnit || 'kg')}` : '-'}
                    />
                    <SetInput
                      value={set.reps}
                      onChange={(value) => updateSet(exercise.id, set.setIndex, { reps: value })}
                      editable={!isSetCompleted}
                      subLabel={prevSet ? `${prevSet.reps}次` : '-'}
                    />
                    <SetInput
                      value={set.rpe}
                      onChange={(value) => updateSet(exercise.id, set.setIndex, { rpe: value })}
                      editable={!isSetCompleted}
                      subLabel={prevSet ? `@${prevSet.rpe}` : '-'}
                    />
                    <View style={styles.setActionColumn}>
                      <Pressable
                        onPress={() => toggleSetCompletion(exercise, set)}
                        style={[styles.checkbox, isSetCompleted ? styles.checkboxCompleted : styles.checkboxUncompleted]}
                      >
                        <Text style={[styles.checkboxText, isSetCompleted && styles.checkboxTextCompleted]}>
                          ✓
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })}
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

      {activeTimer ? (
        <Modal
          visible={activeTimer !== null}
          animationType="fade"
          transparent={true}
          onRequestClose={() => setActiveTimer(null)}
        >
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <Text style={styles.overlayLabel}>正在休息 · {activeTimer.exerciseName}</Text>
              
              {/* Apple-style circular progress countdown */}
              <View style={styles.circleContainer}>
                <Svg width={220} height={220}>
                  {/* Background thin circle track */}
                  <Circle
                    cx={110}
                    cy={110}
                    r={96}
                    stroke="rgba(255, 255, 255, 0.08)"
                    strokeWidth={4}
                    fill="transparent"
                  />
                  {/* Active bright circular outline that drains */}
                  <Circle
                    cx={110}
                    cy={110}
                    r={96}
                    stroke={labColors.green}
                    strokeWidth={4}
                    fill="transparent"
                    strokeDasharray={603.18} // 2 * Math.PI * 96 = 603.18
                    strokeDashoffset={
                      603.18 -
                      Math.max(
                        0,
                        Math.min(
                          1,
                          (restTimers[activeTimer.exerciseId] ?? 0) / activeTimer.totalDuration
                        )
                      ) *
                        603.18
                    }
                    strokeLinecap="round"
                    transform="rotate(-90 110 110)"
                  />
                </Svg>
                <View style={styles.circleTextWrapper}>
                  <Text style={styles.overlayTimer}>
                    {formatTimer(restTimers[activeTimer.exerciseId] ?? 0)}
                  </Text>
                </View>
              </View>

              <View style={styles.overlayActions}>
                <Pressable onPress={() => adjustTime(-15)} style={styles.overlayButton}>
                  <Text style={styles.overlayButtonText}>-15s</Text>
                </Pressable>
                
                <Pressable onPress={() => adjustTime(15)} style={styles.overlayButton}>
                  <Text style={styles.overlayButtonText}>+15s</Text>
                </Pressable>
              </View>

              <View style={styles.modalBottomActions}>
                <Pressable onPress={() => setActiveTimer(null)} style={[styles.bottomBtn, styles.minimizeBtn]}>
                  <Text style={styles.bottomBtnText}>收起 (保持计时)</Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    setRestTimers((current) => ({ ...current, [activeTimer.exerciseId]: 0 }));
                    setActiveTimer(null);
                  }}
                  style={[styles.bottomBtn, styles.skipBtn]}
                >
                  <Text style={[styles.bottomBtnText, styles.skipBtnText]}>跳过休息</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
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

function findPreviousHistoryExercise(exercise: ExerciseTemplate, workoutHistory: WorkoutHistoryRecord[]) {
  return workoutHistory
    .flatMap((record) => record.exercises ?? [])
    .find((historyExercise) => historyExercise.exerciseId === exercise.id || historyExercise.exerciseName === exercise.name);
}

function formatSetSummary(sets: SetLog[], unit: string = 'kg') {
  const unitLabel = unit === 'plate' ? '片' : unit;
  return sets.map((set) => `${set.weight}${unitLabel} x ${set.reps} @${set.rpe}`).join(' / ');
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
function SetInput({
  value,
  onChange,
  editable = true,
  subLabel,
}: {
  value: number;
  onChange: (value: number) => void;
  editable?: boolean;
  subLabel?: string;
}) {
  const [isFocused, setIsFocused] = useState(false);
  return (
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <TextInput
        value={value === 0 ? '' : String(value)}
        onChangeText={(text) => onChange(Number(text) || 0)}
        keyboardType="decimal-pad"
        selectTextOnFocus
        editable={editable}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        style={[
          styles.setInput,
          !editable && styles.setInputDisabled,
          isFocused && styles.setInputFocused,
        ]}
      />
      <Text style={styles.inputSubLabel}>{subLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  exercisePanel: {
    gap: labSpacing.md,
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 1,
    shadowOffset: { width: 4, height: 4 },
    shadowRadius: 0,
    elevation: 4,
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
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#FFFFFF',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: labSpacing.sm,
    shadowColor: '#000000',
    shadowOpacity: 1,
    shadowOffset: { width: 2, height: 2 },
    shadowRadius: 0,
    elevation: 2,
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
    gap: 8,
    padding: 10,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#ECE9E2',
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
    color: '#1B2E5B',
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
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#FFFFFF',
    color: '#1B2E5B',
    textAlign: 'center',
    fontSize: 17,
    fontWeight: '900',
  },
  setInputFocused: {
    backgroundColor: '#D1FA31',
  },
  setInputDisabled: {
    backgroundColor: '#ECE9E2',
    color: labColors.muted,
    borderColor: '#000000',
    opacity: 0.64,
  },
  inputSubLabel: {
    color: labColors.muted,
    fontSize: 10,
    fontWeight: '700',
    textAlign: 'center',
    marginTop: 2,
  },
  painActiveButton: {
    borderColor: '#000000',
    backgroundColor: '#FFA09E',
  },
  painActiveButtonText: {
    color: '#1B2E5B',
  },
  setActionColumn: {
    width: 44,
    flexGrow: 0,
    flexShrink: 0,
    alignItems: 'center',
  },
  checkbox: {
    width: 30,
    height: 30,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000000',
    shadowOpacity: 1,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowRadius: 0,
    elevation: 2,
  },
  checkboxUncompleted: {
    backgroundColor: '#FFFFFF',
  },
  checkboxCompleted: {
    backgroundColor: '#D1FA31',
  },
  checkboxText: {
    fontSize: 14,
    fontWeight: '900',
    color: 'transparent',
  },
  checkboxTextCompleted: {
    color: '#000000',
  },
  completedSetRow: {
    opacity: 0.6,
  },
  completedSetIndex: {
    color: labColors.muted,
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(27, 46, 91, 0.95)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalContent: {
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    gap: 32,
  },
  overlayLabel: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
    textAlign: 'center',
  },
  overlayTimer: {
    color: '#D1FA31',
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: 1,
  },
  circleContainer: {
    width: 220,
    height: 220,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  circleTextWrapper: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayActions: {
    flexDirection: 'row',
    gap: 16,
  },
  overlayButton: {
    width: 80,
    height: 48,
    borderRadius: 24,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  modalBottomActions: {
    width: '100%',
    gap: 12,
    marginTop: 16,
  },
  bottomBtn: {
    width: '100%',
    minHeight: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  minimizeBtn: {
    backgroundColor: 'transparent',
  },
  skipBtn: {
    backgroundColor: '#FFA09E',
    borderColor: '#000000',
  },
  bottomBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '900',
  },
  skipBtnText: {
    color: '#1B2E5B',
  },
  rpeSelectorContainer: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 24,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: '#000000',
    borderRadius: 24,
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 10,
    zIndex: 999,
    shadowColor: '#000000',
    shadowOpacity: 1,
    shadowOffset: { width: 4, height: 4 },
    shadowRadius: 0,
    elevation: 6,
  },
  rpeSelectorHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  rpeSelectorTitle: {
    color: '#1B2E5B',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  rpeCloseBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#ECE9E2',
    borderWidth: 1.5,
    borderColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rpeCloseBtnText: {
    color: '#000000',
    fontSize: 12,
    fontWeight: '900',
  },
  rpeScroll: {
    gap: 8,
    paddingRight: 20,
  },
  rpePill: {
    minWidth: 46,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#ECE9E2',
    borderWidth: 1.5,
    borderColor: '#000000',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    shadowColor: '#000000',
    shadowOpacity: 1,
    shadowOffset: { width: 1.5, height: 1.5 },
    shadowRadius: 0,
    elevation: 1,
  },
  rpePillText: {
    color: '#1B2E5B',
    fontSize: 15,
    fontWeight: '900',
  },
});
