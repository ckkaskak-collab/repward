import { createContext, PropsWithChildren, useContext, useEffect, useMemo, useState } from 'react';

import { getTodaySessionType, getTrainingDayForRollingIndex } from '@/domain/schedule';
import { ExerciseTemplate, RhythmType, SessionType, SetLog, TrainingDayTemplate, TrainingPlan } from '@/types/training';

export type ActiveProgram = {
  plan: TrainingPlan;
  trainingDays: TrainingDayTemplate[];
  exercises: ExerciseTemplate[];
  startedDateKey?: string;
  completedDayIndex?: number;
  completedAt?: string;
  completedSessionType?: SessionType;
};

export type WorkoutHistoryRecord = {
  id: string;
  date: string;
  dateKey?: string;
  dayName: string;
  completedExercises: number;
  totalVolume: number;
  exercises?: WorkoutHistoryExercise[];
};

export type WorkoutHistoryExercise = {
  exerciseId?: string;
  exerciseName: string;
  sets: SetLog[];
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
  addWorkoutHistory: (record: Omit<WorkoutHistoryRecord, 'id' | 'date' | 'dateKey'>) => void;
  deleteWorkoutHistory: (historyId: string) => void;
  markCurrentWorkoutCompleted: (sessionType: SessionType) => void;
  advancePlan: () => void;
  clearProgram: () => void;
};

const AppStateContext = createContext<AppStateValue | null>(null);
const ACTIVE_PROGRAM_STORAGE_KEY = 'fitness-app.active-program.v0';
const DRAFT_STORAGE_KEY = 'fitness-app.onboarding-draft.v0';
const WORKOUT_HISTORY_STORAGE_KEY = 'fitness-app.workout-history.v0';

const defaultExercise: DraftExercise = {
  name: '',
  targetSets: 3,
  repMin: 8,
  repMax: 12,
  startingWeight: 20,
  targetRpe: 8,
  restSeconds: 120,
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

function readStoredJson<T>(key: string): T | null {
  try {
    if (typeof globalThis.localStorage === 'undefined') {
      return null;
    }
    const raw = globalThis.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

function writeStoredJson(key: string, value: unknown) {
  try {
    if (typeof globalThis.localStorage === 'undefined') {
      return;
    }
    globalThis.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Local persistence is best-effort in the mock prototype.
  }
}

function removeStoredJson(key: string) {
  try {
    if (typeof globalThis.localStorage === 'undefined') {
      return;
    }
    globalThis.localStorage.removeItem(key);
  } catch {
    // Local persistence is best-effort in the mock prototype.
  }
}

export function AppStateProvider({ children }: PropsWithChildren) {
  const [activeProgram, setActiveProgram] = useState<ActiveProgram | null>(() =>
    advanceCompletedProgramIfNewDay(readStoredJson<ActiveProgram>(ACTIVE_PROGRAM_STORAGE_KEY), new Date()),
  );
  const [draft, setDraft] = useState<OnboardingDraft>(() => readStoredJson<OnboardingDraft>(DRAFT_STORAGE_KEY) ?? createInitialDraft());
  const [workoutHistory, setWorkoutHistory] = useState<WorkoutHistoryRecord[]>(() =>
    readStoredJson<WorkoutHistoryRecord[]>(WORKOUT_HISTORY_STORAGE_KEY) ?? [],
  );

  useEffect(() => {
    if (activeProgram) {
      writeStoredJson(ACTIVE_PROGRAM_STORAGE_KEY, activeProgram);
    } else {
      removeStoredJson(ACTIVE_PROGRAM_STORAGE_KEY);
    }
  }, [activeProgram]);

  useEffect(() => {
    writeStoredJson(DRAFT_STORAGE_KEY, draft);
  }, [draft]);

  useEffect(() => {
    writeStoredJson(WORKOUT_HISTORY_STORAGE_KEY, workoutHistory);
  }, [workoutHistory]);

  function createProgramFromInput(input: CreatePlanInput) {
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
        }));
    });

    setActiveProgram({ plan, trainingDays, exercises, startedDateKey: getDateKey(new Date()) });
  }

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
        const today = new Date();
        setWorkoutHistory((current) => [
          {
            ...record,
            id: `history-${Date.now()}`,
            dateKey: getDateKey(today),
            date: today.toLocaleDateString('zh-CN', {
              month: '2-digit',
              day: '2-digit',
            }),
          },
          ...current,
        ]);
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
                completedAt: new Date().toISOString(),
                completedSessionType: sessionType,
              }
            : current,
        );
      },
      advancePlan() {
        setActiveProgram((current) => (current ? advanceProgram(current) : current));
      },
      clearProgram() {
        setActiveProgram(null);
        setWorkoutHistory([]);
        setDraft(createInitialDraft());
      },
    }),
    [activeProgram, draft, workoutHistory],
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function advanceCompletedProgramIfNewDay(program: ActiveProgram | null, today: Date) {
  if (!program?.completedAt || program.completedDayIndex === undefined) {
    return program;
  }

  const completedDateKey = getDateKey(new Date(program.completedAt));
  const todayDateKey = getDateKey(today);

  return completedDateKey < todayDateKey ? advanceProgram(program) : program;
}

function advanceProgram(current: ActiveProgram): ActiveProgram {
  const currentDay = getTrainingDayForRollingIndex(current.plan, current.trainingDays);
  const isLastTrainingDay = currentDay.orderIndex === current.trainingDays.length - 1;
  const completedSessionType = current.completedSessionType ?? getTodaySessionType(current.plan);
  const nextDayIndex =
    completedSessionType === 'rest'
      ? getDayIndexAfterForcedRestWorkout(current.plan)
      : current.plan.currentDayIndex + 1;

  return {
    ...current,
    plan: {
      ...current.plan,
      currentDayIndex: nextDayIndex,
      currentWeek: isLastTrainingDay ? current.plan.currentWeek + 1 : current.plan.currentWeek,
    },
    completedDayIndex: undefined,
    completedAt: undefined,
    completedSessionType: undefined,
  };
}

function getDayIndexAfterForcedRestWorkout(plan: TrainingPlan) {
  let cursor = plan.currentDayIndex + 1;
  while (getTodaySessionType({ ...plan, currentDayIndex: cursor }) === 'rest') {
    cursor += 1;
  }
  return cursor + 1;
}

export function useAppState() {
  const value = useContext(AppStateContext);
  if (!value) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return value;
}
