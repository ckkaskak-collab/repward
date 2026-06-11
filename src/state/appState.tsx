import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { getTodaySessionType, getTrainingDayForRollingIndex } from '@/domain/schedule';
import { labColors } from '@/theme/lab';
import { ExerciseTemplate, RhythmType, SessionType, SetLog, TrainingDayTemplate, TrainingPlan, WorkoutSummary } from '@/types/training';

export type ActiveProgram = {
  plan: TrainingPlan;
  trainingDays: TrainingDayTemplate[];
  exercises: ExerciseTemplate[];
  startedDateKey?: string;
  completedDayIndex?: number;
  completedAt?: string;
  completedSessionType?: SessionType;
  lastCheckedDateKey?: string;
};

export type WorkoutHistoryRecord = {
  id: string;
  date: string;
  dateKey?: string;
  dayName: string;
  completedExercises: number;
  totalVolume: number;
  exercises?: WorkoutHistoryExercise[];
  summary?: WorkoutSummary;
  planId?: string;
  isRecoveryLog?: boolean;
  fatigueLevel?: 'low' | 'medium' | 'high';
  sorenessLevel?: 'none' | 'mild' | 'obvious';
  sleepQuality?: 'poor' | 'average' | 'good';
};

export type WorkoutHistoryExercise = {
  exerciseId?: string;
  exerciseName: string;
  sets: SetLog[];
  pain?: boolean;
};

export type CreatePlanInput = {
  name: string;
  splitCount: number;
  cycleLengthWeeks: number;
  rhythmType: RhythmType;
  deloadIntervalWeeks: number;
  dayNames: string[];
  exercisesByDay: Record<string, DraftExercise[]>;
};

export type DraftExercise = {
  name: string;
  targetSets: number;
  repMin: number;
  repMax: number;
  startingWeight: number;
  startingWeightLabel?: string;
  targetRpe: number;
  restSeconds: number;
  weightUnit?: 'kg' | 'lbs' | 'plate';
  weightIncrement?: number;
};

export type OnboardingDraft = CreatePlanInput;

type AppStateValue = {
  activeProgram: ActiveProgram | null;
  workoutHistory: WorkoutHistoryRecord[];
  draft: OnboardingDraft;
  updateDraft: (patch: Partial<OnboardingDraft>) => void;
  updateDayName: (index: number, name: string) => void;
  updateDraftExercise: (dayIndex: number, exerciseIndex: number, patch: Partial<DraftExercise>) => void;
  addDraftExercise: (dayIndex: number) => void;
  updateTrainingDay: (dayId: string, patch: Partial<TrainingDayTemplate>) => void;
  updateExercise: (exerciseId: string, patch: Partial<ExerciseTemplate>) => void;
  updatePlan: (patch: Partial<TrainingPlan>) => void;
  addExerciseToDay: (dayId: string, exercise?: Partial<ExerciseTemplate>) => void;
  deleteExercise: (exerciseId: string) => void;
  loadProgram: (program: ActiveProgram) => void;

  createProgram: (input: CreatePlanInput) => void;
  saveDraftAsProgram: () => void;
  addWorkoutHistory: (record: Omit<WorkoutHistoryRecord, 'date' | 'dateKey'> & { id?: string }) => string;
  deleteWorkoutHistory: (historyId: string) => void;
  markCurrentWorkoutCompleted: (sessionType: SessionType) => void;
  advancePlan: () => void;
  clearProgram: () => void;
  deleteActivePlanOnly: () => void;
  resetProgramProgress: () => void;
  dateOffset: number;
  getTodayDate: () => Date;
};

const AppStateContext = createContext<AppStateValue | null>(null);
const ACTIVE_PROGRAM_STORAGE_KEY = 'fitness-app.active-program.v0';
const DRAFT_STORAGE_KEY = 'fitness-app.onboarding-draft.v0';
const WORKOUT_HISTORY_STORAGE_KEY = 'fitness-app.workout-history.v0';
const DATE_OFFSET_STORAGE_KEY = 'fitness-app.date-offset.v0';

const defaultExercise: DraftExercise = {
  name: '',
  targetSets: 3,
  repMin: 8,
  repMax: 12,
  startingWeight: 20,
  targetRpe: 8,
  restSeconds: 120,
  weightUnit: 'kg',
  weightIncrement: 2.5,
};

function createInitialDraft(): OnboardingDraft {
  return {
    name: '我的增肌周期',
    splitCount: 4,
    cycleLengthWeeks: 6,
    rhythmType: 'train_2_rest_1',
    deloadIntervalWeeks: 6,
    dayNames: ['训练日 A', '训练日 B', '训练日 C', '训练日 D'],
    exercisesByDay: {
      'day-0': [{ ...defaultExercise }],
      'day-1': [{ ...defaultExercise }],
      'day-2': [{ ...defaultExercise }],
      'day-3': [{ ...defaultExercise }],
    },
  };
}

// Local persistence is managed asynchronously via AsyncStorage.

export function AppStateProvider({ children }: PropsWithChildren) {
  const [isLoaded, setIsLoaded] = useState(false);
  const [activeProgram, setActiveProgram] = useState<ActiveProgram | null>(null);
  const [draft, setDraft] = useState<OnboardingDraft>(createInitialDraft());
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutHistoryRecord[]>([]);
  const [dateOffset, setDateOffset] = useState<number>(0);

  useEffect(() => {
    async function loadStoredData() {
      try {
        const [activeProgramRaw, draftRaw, workoutHistoryRaw, dateOffsetRaw] = await Promise.all([
          AsyncStorage.getItem(ACTIVE_PROGRAM_STORAGE_KEY),
          AsyncStorage.getItem(DRAFT_STORAGE_KEY),
          AsyncStorage.getItem(WORKOUT_HISTORY_STORAGE_KEY),
          AsyncStorage.getItem(DATE_OFFSET_STORAGE_KEY),
        ]);

        const parsedOffset = dateOffsetRaw ? (Number(dateOffsetRaw) || 0) : 0;
        setDateOffset(parsedOffset);

        if (activeProgramRaw) {
          const parsedActiveProgram = JSON.parse(activeProgramRaw) as ActiveProgram;
          setActiveProgram(advanceCompletedProgramIfNewDay(parsedActiveProgram, getTodayDateWithOffset(parsedOffset)));
        }

        if (draftRaw) {
          setDraft(JSON.parse(draftRaw) as OnboardingDraft);
        }

        if (workoutHistoryRaw) {
          setWorkoutHistory(JSON.parse(workoutHistoryRaw) as WorkoutHistoryRecord[]);
        }
      } catch (error) {
        console.error('Error loading stored fitness app data:', error);
      } finally {
        setIsLoaded(true);
      }
    }

    loadStoredData();
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    if (activeProgram) {
      AsyncStorage.setItem(ACTIVE_PROGRAM_STORAGE_KEY, JSON.stringify(activeProgram)).catch((err) => {
        console.error('Failed to save active program', err);
      });
    } else {
      AsyncStorage.removeItem(ACTIVE_PROGRAM_STORAGE_KEY).catch((err) => {
        console.error('Failed to remove active program', err);
      });
    }
  }, [activeProgram, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;

    AsyncStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draft)).catch((err) => {
      console.error('Failed to save draft', err);
    });
  }, [draft, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;

    AsyncStorage.setItem(WORKOUT_HISTORY_STORAGE_KEY, JSON.stringify(workoutHistory)).catch((err) => {
      console.error('Failed to save workout history', err);
    });
  }, [workoutHistory, isLoaded]);

  useEffect(() => {
    if (!isLoaded) return;

    AsyncStorage.setItem(DATE_OFFSET_STORAGE_KEY, String(dateOffset)).catch((err) => {
      console.error('Failed to save date offset', err);
    });
  }, [dateOffset, isLoaded]);

  useEffect(() => {
    if (!isLoaded || !activeProgram) return;

    const today = getTodayDateWithOffset(dateOffset);
    const updated = advanceCompletedProgramIfNewDay(activeProgram, today);

    if (
      updated &&
      (updated.plan.currentDayIndex !== activeProgram.plan.currentDayIndex ||
        updated.lastCheckedDateKey !== activeProgram.lastCheckedDateKey ||
        updated.completedDayIndex !== activeProgram.completedDayIndex)
    ) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setActiveProgram(updated);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dateOffset, isLoaded]);

  const createProgramFromInput = useCallback((input: CreatePlanInput) => {
    const planId = `plan-${Date.now()}`;
    const plan: TrainingPlan = {
      id: planId,
      name: input.name.trim() || '我的增肌周期',
      goal: 'hypertrophy',
      cycleLengthWeeks: input.cycleLengthWeeks,
      splitCount: input.splitCount,
      rhythmType: input.rhythmType,
      deloadIntervalWeeks: input.deloadIntervalWeeks,
      currentWeek: 1,
      currentDayIndex: 1,
      status: 'active',
    };
    const trainingDays = input.dayNames.slice(0, input.splitCount).map((name, index) => {
      const letter = String.fromCharCode(65 + index);
      return {
        id: `day-${letter.toLowerCase()}-${Date.now()}`,
        planId,
        name: name.trim() || `训练日 ${letter}`,
        muscleGroups: ['自定义'],
        orderIndex: index,
      };
    });
    const exercises = trainingDays.flatMap((day, dayIndex) => {
      const sourceKey = `day-${dayIndex}`;
      const drafts = input.exercisesByDay[sourceKey] ?? [];
      return drafts
        .filter((exercise) => exercise.name.trim().length > 0)
        .map<ExerciseTemplate>((exercise, exerciseIndex) => ({
          id: `exercise-${dayIndex}-${exerciseIndex}-${Date.now()}`,
          trainingDayTemplateId: day.id,
          name: exercise.name.trim(),
          muscleGroup: '自定义',
          movementType: 'push',
          targetSets: exercise.targetSets,
          repMin: exercise.repMin,
          repMax: exercise.repMax,
          targetRpe: exercise.targetRpe,
          restSeconds: exercise.restSeconds,
          startingWeight: exercise.startingWeight,
          startingWeightLabel: exercise.startingWeightLabel,
          progressionEnabled: true,
          orderIndex: exerciseIndex,
          weightUnit: exercise.weightUnit ?? 'kg',
          weightIncrement: exercise.weightIncrement ?? 2.5,
        }));
    });

    setActiveProgram({ plan, trainingDays, exercises, startedDateKey: getDateKey(getTodayDateWithOffset(dateOffset)) });
  }, [dateOffset]);

  const value = useMemo<AppStateValue>(
    () => ({
      activeProgram,
      workoutHistory,
      draft,
      updateDraft(patch) {
        setDraft((current) => {
          const next = { ...current, ...patch };
          if (patch.splitCount) {
            next.dayNames = Array.from(
              { length: patch.splitCount },
              (_, index) => current.dayNames[index] ?? `训练日 ${String.fromCharCode(65 + index)}`,
            );
            next.exercisesByDay = { ...current.exercisesByDay };
            Array.from({ length: patch.splitCount }).forEach((_, index) => {
              next.exercisesByDay[`day-${index}`] = next.exercisesByDay[`day-${index}`] ?? [{ ...defaultExercise }];
            });
          }
          if (patch.cycleLengthWeeks) {
            next.deloadIntervalWeeks = patch.cycleLengthWeeks;
          }
          return next;
        });
      },
      updateDayName(index, name) {
        setDraft((current) => ({
          ...current,
          dayNames: current.dayNames.map((item, itemIndex) => (itemIndex === index ? name : item)),
        }));
      },
      updateDraftExercise(dayIndex, exerciseIndex, patch) {
        const key = `day-${dayIndex}`;
        setDraft((current) => ({
          ...current,
          exercisesByDay: {
            ...current.exercisesByDay,
            [key]: (current.exercisesByDay[key] ?? [{ ...defaultExercise }]).map((exercise, index) =>
              index === exerciseIndex ? { ...exercise, ...patch } : exercise,
            ),
          },
        }));
      },
      addDraftExercise(dayIndex) {
        const key = `day-${dayIndex}`;
        setDraft((current) => ({
          ...current,
          exercisesByDay: {
            ...current.exercisesByDay,
            [key]: [...(current.exercisesByDay[key] ?? []), { ...defaultExercise }],
          },
        }));
      },
      updateTrainingDay(dayId, patch) {
        setActiveProgram((current) =>
          current
            ? {
                ...current,
                trainingDays: current.trainingDays.map((day) => (day.id === dayId ? { ...day, ...patch } : day)),
              }
            : current,
        );
      },
      updateExercise(exerciseId, patch) {
        setActiveProgram((current) =>
          current
            ? {
                ...current,
                exercises: current.exercises.map((exercise) => (exercise.id === exerciseId ? { ...exercise, ...patch } : exercise)),
              }
            : current,
        );
      },
      updatePlan(patch) {
        setActiveProgram((current) =>
          current
            ? {
                ...current,
                plan: {
                  ...current.plan,
                  ...patch,
                },
              }
            : current,
        );
      },
      addExerciseToDay(dayId, exercise = {}) {
        setActiveProgram((current) =>
          current
            ? {
                ...current,
                exercises: [
                  ...current.exercises,
                  {
                    id: `exercise-${Date.now()}`,
                    trainingDayTemplateId: dayId,
                    name: exercise.name ?? '新动作',
                    muscleGroup: exercise.muscleGroup ?? '自定义',
                    movementType: exercise.movementType ?? 'push',
                    targetSets: exercise.targetSets ?? 3,
                    repMin: exercise.repMin ?? 8,
                    repMax: exercise.repMax ?? 12,
                    targetRpe: exercise.targetRpe ?? 8,
                    restSeconds: exercise.restSeconds ?? 120,
                    startingWeight: exercise.startingWeight ?? 20,
                    startingWeightLabel: exercise.startingWeightLabel,
                    progressionEnabled: exercise.progressionEnabled ?? true,
                    weightUnit: exercise.weightUnit ?? 'kg',
                    weightIncrement: exercise.weightIncrement ?? 2.5,
                    orderIndex:
                      current.exercises.filter((item) => item.trainingDayTemplateId === dayId).length,
                  },
                ],
              }
            : current,
        );
      },
      deleteExercise(exerciseId) {
        setActiveProgram((current) =>
          current
            ? (() => {
                const deletedExercise = current.exercises.find((exercise) => exercise.id === exerciseId);
                const remainingExercises = current.exercises.filter((exercise) => exercise.id !== exerciseId);
                return {
                  ...current,
                  exercises: remainingExercises.map((exercise) =>
                    deletedExercise && exercise.trainingDayTemplateId === deletedExercise.trainingDayTemplateId
                      ? {
                          ...exercise,
                          orderIndex: remainingExercises
                            .filter((item) => item.trainingDayTemplateId === exercise.trainingDayTemplateId)
                            .sort((a, b) => a.orderIndex - b.orderIndex)
                            .findIndex((item) => item.id === exercise.id),
                        }
                      : exercise,
                  ),
                };
              })()
            : current,
        );
      },
      loadProgram(program) {
        setActiveProgram(program);
      },

      createProgram(input) {
        createProgramFromInput(input);
      },
      saveDraftAsProgram() {
        createProgramFromInput(draft);
      },
      addWorkoutHistory(record) {
        const today = getTodayDateWithOffset(dateOffset);
        const recordId = record.id || `history-${Date.now()}`;
        setWorkoutHistory((current) => [
          {
            ...record,
            id: recordId,
            dateKey: getDateKey(today),
            date: today.toLocaleDateString('zh-CN', {
              month: '2-digit',
              day: '2-digit',
            }),
          },
          ...current,
        ]);
        return recordId;
      },
      deleteWorkoutHistory(historyId) {
        setWorkoutHistory((current) => current.filter((record) => record.id !== historyId));
      },
      markCurrentWorkoutCompleted(sessionType) {
        setActiveProgram((current) =>
          current
            ? {
                ...current,
                completedDayIndex: current.plan.currentDayIndex,
                completedAt: getTodayDateWithOffset(dateOffset).toISOString(),
                completedSessionType: sessionType,
              }
            : current,
        );
      },
      advancePlan() {
        setDateOffset((prev) => prev + 1);
      },
      clearProgram() {
        setActiveProgram(null);
        setWorkoutHistory([]);
        setDraft(createInitialDraft());
        setDateOffset(0);
      },
      deleteActivePlanOnly() {
        setActiveProgram(null);
        setDraft(createInitialDraft());
        setDateOffset(0);
      },
      resetProgramProgress() {
        setActiveProgram((current) => {
          if (!current) return null;
          return {
            ...current,
            plan: {
              ...current.plan,
              currentWeek: 1,
              currentDayIndex: 1,
              status: 'active',
            },
            completedDayIndex: undefined,
            completedAt: undefined,
            completedSessionType: undefined,
          };
        });
        setWorkoutHistory([]);
        setDateOffset(0);
      },
      dateOffset,
      getTodayDate() {
        return getTodayDateWithOffset(dateOffset);
      },
    }),
    [activeProgram, draft, workoutHistory, dateOffset, createProgramFromInput],
  );

  if (!isLoaded) {
    return (
      <View style={{ flex: 1, backgroundColor: labColors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color={labColors.green} />
      </View>
    );
  }

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

function getTodayDateWithOffset(offset: number) {
  const d = new Date();
  if (offset !== 0) {
    d.setDate(d.getDate() + offset);
  }
  return d;
}

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function advanceCompletedProgramIfNewDay(program: ActiveProgram | null, today: Date): ActiveProgram | null {
  if (!program) return null;

  const todayKey = getDateKey(today);
  const lastCheckedKey = program.lastCheckedDateKey || program.startedDateKey || todayKey;

  if (lastCheckedKey >= todayKey) {
    return {
      ...program,
      lastCheckedDateKey: todayKey,
    };
  }

  let tempProgram = { ...program };
  const cursorDate = new Date(lastCheckedKey);

  // 增量流逝每一天直到与今天对齐
  while (getDateKey(cursorDate) < todayKey) {
    const plan = tempProgram.plan;
    const sessionType = getTodaySessionType(plan);
    const wasCompleted = tempProgram.completedDayIndex === plan.currentDayIndex;

    let shouldAdvance = false;

    if (sessionType === 'rest') {
      if (!wasCompleted) {
        // 休息日没去加练（正常歇） -> 计划往后推 1 天
        shouldAdvance = true;
      } else {
        // 休息日去加练了 -> 计划不推进，相当于在明天自动补偿一个休息日
        shouldAdvance = false;
      }
    } else {
      // 训练日或减载日
      if (wasCompleted) {
        // 训练日练完了 -> 计划往前推 1 天
        shouldAdvance = true;
      } else {
        // 训练日没练（漏练） -> 顺延，计划不前进，明天依然显示原训练动作
        shouldAdvance = false;
      }
    }

    if (shouldAdvance) {
      tempProgram = advanceProgram(tempProgram);
    } else {
      // 如果没有前进，同样清空完成标记，以支持新一天的记录与解锁
      tempProgram = {
        ...tempProgram,
        completedDayIndex: undefined,
        completedAt: undefined,
        completedSessionType: undefined,
      };
    }

    cursorDate.setDate(cursorDate.getDate() + 1);
  }

  return {
    ...tempProgram,
    lastCheckedDateKey: todayKey,
  };
}

function advanceProgram(current: ActiveProgram): ActiveProgram {
  const currentDay = getTrainingDayForRollingIndex(current.plan, current.trainingDays);
  const isLastTrainingDay = currentDay.orderIndex === current.trainingDays.length - 1;

  return {
    ...current,
    plan: {
      ...current.plan,
      currentDayIndex: current.plan.currentDayIndex + 1,
      currentWeek: isLastTrainingDay ? current.plan.currentWeek + 1 : current.plan.currentWeek,
    },
    completedDayIndex: undefined,
    completedAt: undefined,
    completedSessionType: undefined,
  };
}

export function useAppState() {
  const value = useContext(AppStateContext);
  if (!value) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return value;
}
