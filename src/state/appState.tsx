import { createContext, PropsWithChildren, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { User } from '@supabase/supabase-js';

import {
  getCompletedTrainingDaysBeforeDayIndex,
  getRecentlyCompletedTrainingDayForCount,
  getTodaySessionType,
  getTrainingDayForCompletedCount,
} from '@/domain/schedule';
import { getSupabaseAuthRedirectUrl, isSupabaseConfigured, supabase, testSupabaseConnection } from '@/lib/supabase';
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
  completedTrainingDayCount?: number;
  restDayTrainingCompletedDayIndex?: number;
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
  rhythmTrainDays?: number;
  rhythmRestDays?: number;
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
  authUser: User | null;
  authEmail: string | null;
  isBackendConfigured: boolean;
  cloudSyncStatus: 'disabled' | 'signed_out' | 'ready' | 'syncing' | 'synced' | 'error';
  cloudSyncMessage: string;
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
  syncWorkoutToBackend: (
    record: Omit<WorkoutHistoryRecord, 'date' | 'dateKey'> & Partial<Pick<WorkoutHistoryRecord, 'date' | 'dateKey'>>,
    sessionType: SessionType,
    trainingDayId?: string,
  ) => Promise<void>;
  deleteWorkoutHistory: (historyId: string) => void;
  markCurrentWorkoutCompleted: (sessionType: SessionType) => void;
  advancePlan: () => void;
  clearProgram: () => void;
  deleteActivePlanOnly: () => void;
  resetProgramProgress: () => void;
  signInWithEmail: (email: string, password: string) => Promise<{ ok: boolean; message: string }>;
  signUpWithEmail: (email: string, password: string) => Promise<{ ok: boolean; message: string }>;
  resendConfirmationEmail: (email: string) => Promise<{ ok: boolean; message: string }>;
  signOutFromBackend: () => Promise<{ ok: boolean; message: string }>;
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
    rhythmType: 'custom',
    rhythmTrainDays: 2,
    rhythmRestDays: 1,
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
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [cloudSyncStatus, setCloudSyncStatus] = useState<AppStateValue['cloudSyncStatus']>(
    isSupabaseConfigured ? 'signed_out' : 'disabled',
  );
  const [cloudSyncMessage, setCloudSyncMessage] = useState(
    isSupabaseConfigured ? '已连接 Supabase，登录后可同步数据。' : 'Supabase 环境变量未配置。',
  );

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

        const parsedWorkoutHistory = workoutHistoryRaw ? JSON.parse(workoutHistoryRaw) as WorkoutHistoryRecord[] : [];

        if (activeProgramRaw) {
          const today = getTodayDateWithOffset(parsedOffset);
          const parsedActiveProgram = JSON.parse(activeProgramRaw) as ActiveProgram;
          const advancedProgram = advanceCompletedProgramIfNewDay(parsedActiveProgram, today);
          setActiveProgram(repairRestDayProgressFromRecoveryHistory(advancedProgram, parsedWorkoutHistory, today));
        }

        if (draftRaw) {
          setDraft(JSON.parse(draftRaw) as OnboardingDraft);
        }

        setWorkoutHistory(parsedWorkoutHistory);
      } catch (error) {
        console.error('Error loading stored fitness app data:', error);
      } finally {
        setIsLoaded(true);
      }
    }

    loadStoredData();
  }, []);

  useEffect(() => {
    let mounted = true;

    testSupabaseConnection().then((result) => {
      if (!mounted) return;
      if (!result.ok) {
        setCloudSyncStatus(isSupabaseConfigured ? 'error' : 'disabled');
        setCloudSyncMessage(result.error);
        return;
      }
      const user = result.session?.user ?? null;
      setAuthUser(user);
      setCloudSyncStatus(user ? 'ready' : 'signed_out');
      setCloudSyncMessage(user ? '已登录，创建计划会同步到 Supabase。' : '已连接 Supabase，请先登录。');
    });

    if (!supabase) {
      return () => {
        mounted = false;
      };
    }

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user ?? null;
      setAuthUser(user);
      setCloudSyncStatus(user ? 'ready' : 'signed_out');
      setCloudSyncMessage(user ? '已登录，创建计划会同步到 Supabase。' : '已退出登录。');
    });

    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || !authUser || activeProgram) return;

    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      setCloudSyncStatus('syncing');
      setCloudSyncMessage('正在从 Supabase 恢复账号数据...');
    });

    restoreUserDataFromSupabase(authUser.id)
      .then((restored) => {
        if (cancelled) return;

        if (!restored) {
          setCloudSyncStatus('ready');
          setCloudSyncMessage('已登录，当前账号还没有云端训练计划。');
          return;
        }

        setActiveProgram(restored.program);
        setWorkoutHistory(restored.history);
        setCloudSyncStatus('synced');
        setCloudSyncMessage('已从 Supabase 恢复训练计划和历史记录。');
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        setCloudSyncStatus('error');
        setCloudSyncMessage(error instanceof Error ? error.message : '恢复云端数据失败。');
      });

    return () => {
      cancelled = true;
    };
  }, [activeProgram, authUser, isLoaded]);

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
    const advancedProgram = advanceCompletedProgramIfNewDay(activeProgram, today);
    const updated = repairRestDayProgressFromRecoveryHistory(advancedProgram, workoutHistory, today);

    if (
      updated &&
      (updated.plan.currentDayIndex !== activeProgram.plan.currentDayIndex ||
        updated.lastCheckedDateKey !== activeProgram.lastCheckedDateKey ||
        updated.completedDayIndex !== activeProgram.completedDayIndex ||
        updated.completedTrainingDayCount !== activeProgram.completedTrainingDayCount ||
        updated.restDayTrainingCompletedDayIndex !== activeProgram.restDayTrainingCompletedDayIndex)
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
      rhythmTrainDays: Math.max(1, input.rhythmTrainDays ?? 2),
      rhythmRestDays: Math.max(1, input.rhythmRestDays ?? 1),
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

    const program = {
      plan,
      trainingDays,
      exercises,
      startedDateKey: getDateKey(getTodayDateWithOffset(dateOffset)),
      completedTrainingDayCount: 0,
    };
    setActiveProgram(program);

    if (authUser && supabase) {
      setCloudSyncStatus('syncing');
      setCloudSyncMessage('正在把计划同步到 Supabase...');
      saveProgramToSupabase(program, authUser.id)
        .then((syncedProgram) => {
          setActiveProgram(syncedProgram);
          setCloudSyncStatus('synced');
          setCloudSyncMessage('计划已同步到 Supabase。');
        })
        .catch((error: unknown) => {
          setCloudSyncStatus('error');
          setCloudSyncMessage(error instanceof Error ? error.message : '同步计划失败。');
        });
    }
  }, [authUser, dateOffset]);

  const value = useMemo<AppStateValue>(
    () => ({
      activeProgram,
      workoutHistory,
      draft,
      authUser,
      authEmail: authUser?.email ?? null,
      isBackendConfigured: isSupabaseConfigured,
      cloudSyncStatus,
      cloudSyncMessage,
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
        setActiveProgram((current) => {
          if (!current) return null;

          const prescriptionKeys = [
            'startingWeight',
            'startingWeightLabel',
            'weightUnit',
            'targetSets',
            'repMin',
            'repMax',
            'targetRpe',
            'weightIncrement',
          ];
          const hasPrescriptionChange = Object.keys(patch).some((key) => prescriptionKeys.includes(key));

          return {
            ...current,
            exercises: current.exercises.map((exercise) => {
              if (exercise.id === exerciseId) {
                const updated = { ...exercise, ...patch };
                if (hasPrescriptionChange) {
                  delete updated.lastSuggestedWeight;
                  delete updated.lastSuggestedRepTarget;
                  delete updated.lastSuggestionType;
                  delete updated.lastSuggestionReason;
                }
                return updated;
              }
              return exercise;
            }),
          };
        });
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
      async syncWorkoutToBackend(record, sessionType, trainingDayId) {
        if (!authUser || !supabase) {
          return;
        }
        if (!activeProgram?.plan.remoteId) {
          setCloudSyncStatus('error');
          setCloudSyncMessage('当前计划还没有云端 ID，请先创建或重新同步计划。');
          return;
        }

        setCloudSyncStatus('syncing');
        setCloudSyncMessage('正在同步训练记录到 Supabase...');
        try {
          const today = getTodayDateWithOffset(dateOffset);
          await saveWorkoutToSupabase(
            activeProgram,
            {
              ...record,
              dateKey: record.dateKey ?? getDateKey(today),
              date: record.date ?? today.toLocaleDateString('zh-CN', {
                month: '2-digit',
                day: '2-digit',
              }),
            },
            sessionType,
            authUser.id,
            trainingDayId,
          );
          setCloudSyncStatus('synced');
          setCloudSyncMessage('训练记录已同步到 Supabase。');
        } catch (error: unknown) {
          setCloudSyncStatus('error');
          setCloudSyncMessage(error instanceof Error ? error.message : '同步训练记录失败。');
        }
      },
      deleteWorkoutHistory(historyId) {
        setWorkoutHistory((current) => current.filter((record) => record.id !== historyId));
      },
      markCurrentWorkoutCompleted(sessionType) {
        setActiveProgram((current) =>
          current
            ? markProgramDayCompleted(current, sessionType, getTodayDateWithOffset(dateOffset))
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
            completedTrainingDayCount: 0,
            restDayTrainingCompletedDayIndex: undefined,
          };
        });
        setWorkoutHistory([]);
        setDateOffset(0);
      },
      async signInWithEmail(email, password) {
        if (!supabase) {
          return { ok: false, message: 'Supabase 环境变量未配置。' };
        }
        setCloudSyncStatus('syncing');
        setCloudSyncMessage('正在登录...');
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) {
          setCloudSyncStatus('error');
          setCloudSyncMessage(error.message);
          return { ok: false, message: error.message };
        }
        setCloudSyncStatus('ready');
        setCloudSyncMessage('登录成功。');
        return { ok: true, message: '登录成功。' };
      },
      async signUpWithEmail(email, password) {
        if (!supabase) {
          return { ok: false, message: 'Supabase 环境变量未配置。' };
        }
        setCloudSyncStatus('syncing');
        setCloudSyncMessage('正在注册...');
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: getSupabaseAuthRedirectUrl(),
          },
        });
        if (error) {
          setCloudSyncStatus('error');
          setCloudSyncMessage(error.message);
          return { ok: false, message: error.message };
        }
        const message = data.session ? '注册成功，已登录。' : '注册成功，请检查邮箱确认链接。';
        setCloudSyncStatus(data.session ? 'ready' : 'signed_out');
        setCloudSyncMessage(message);
        return { ok: true, message };
      },
      async resendConfirmationEmail(email) {
        if (!supabase) {
          return { ok: false, message: 'Supabase 环境变量未配置。' };
        }
        setCloudSyncStatus('syncing');
        setCloudSyncMessage('正在重发确认邮件...');
        const { error } = await supabase.auth.resend({
          type: 'signup',
          email,
          options: {
            emailRedirectTo: getSupabaseAuthRedirectUrl(),
          },
        });
        if (error) {
          setCloudSyncStatus('error');
          setCloudSyncMessage(error.message);
          return { ok: false, message: error.message };
        }
        setCloudSyncStatus('signed_out');
        setCloudSyncMessage('确认邮件已重发，请打开最新一封邮件完成验证。');
        return { ok: true, message: '确认邮件已重发，请打开最新一封邮件完成验证。' };
      },
      async signOutFromBackend() {
        if (!supabase) {
          return { ok: false, message: 'Supabase 环境变量未配置。' };
        }
        const { error } = await supabase.auth.signOut();
        if (error) {
          setCloudSyncStatus('error');
          setCloudSyncMessage(error.message);
          return { ok: false, message: error.message };
        }
        setCloudSyncStatus('signed_out');
        setCloudSyncMessage('已退出登录。');
        return { ok: true, message: '已退出登录。' };
      },
      dateOffset,
      getTodayDate() {
        return getTodayDateWithOffset(dateOffset);
      },
    }),
    [activeProgram, authUser, cloudSyncMessage, cloudSyncStatus, draft, workoutHistory, dateOffset, createProgramFromInput],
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

async function saveProgramToSupabase(program: ActiveProgram, userId: string): Promise<ActiveProgram> {
  const client = supabase;
  if (!client) {
    throw new Error('Supabase 环境变量未配置。');
  }

  const { data: planRow, error: planError } = await client
    .from('training_plans')
    .insert({
      user_id: userId,
      name: program.plan.name,
      goal: program.plan.goal,
      cycle_length_weeks: program.plan.cycleLengthWeeks,
      split_count: program.plan.splitCount,
      rhythm_type: program.plan.rhythmType,
      rhythm_train_days: program.plan.rhythmTrainDays ?? 2,
      rhythm_rest_days: program.plan.rhythmRestDays ?? 1,
      deload_interval_weeks: program.plan.deloadIntervalWeeks,
      current_week: program.plan.currentWeek,
      current_day_index: program.plan.currentDayIndex,
      status: program.plan.status,
    })
    .select('id')
    .single();

  if (planError) {
    throw planError;
  }

  const { data: dayRows, error: daysError } = await client
    .from('training_day_templates')
    .insert(
      program.trainingDays.map((day) => ({
        user_id: userId,
        plan_id: planRow.id,
        name: day.name,
        muscle_groups: day.muscleGroups,
        order_index: day.orderIndex,
      })),
    )
    .select('id, order_index');

  if (daysError) {
    throw daysError;
  }

  const dayIdByOrder = new Map((dayRows ?? []).map((day) => [day.order_index, day.id]));
  const exerciseRows = program.exercises.flatMap((exercise) => {
    const localDay = program.trainingDays.find((day) => day.id === exercise.trainingDayTemplateId);
    const remoteDayId = localDay ? dayIdByOrder.get(localDay.orderIndex) : undefined;
    if (!remoteDayId) {
      return [];
    }

    return [{
      user_id: userId,
      training_day_template_id: remoteDayId,
      name: exercise.name,
      muscle_group: exercise.muscleGroup,
      movement_type: exercise.movementType,
      target_sets: exercise.targetSets,
      rep_min: exercise.repMin,
      rep_max: exercise.repMax,
      target_rpe: exercise.targetRpe,
      rest_seconds: exercise.restSeconds,
      starting_weight: exercise.startingWeight,
      starting_weight_label: exercise.startingWeightLabel,
      progression_enabled: exercise.progressionEnabled,
      order_index: exercise.orderIndex,
      weight_unit: exercise.weightUnit ?? 'kg',
      weight_increment: exercise.weightIncrement ?? 2.5,
    }];
  });

  let insertedExerciseRows: { id: string; order_index: number; training_day_template_id: string }[] = [];
  if (exerciseRows.length > 0) {
    const { data, error: exercisesError } = await client
      .from('exercise_templates')
      .insert(exerciseRows)
      .select('id, order_index, training_day_template_id');
    if (exercisesError) {
      throw exercisesError;
    }
    insertedExerciseRows = data ?? [];
  }

  const syncedTrainingDays = program.trainingDays.map((day) => ({
    ...day,
    remoteId: dayIdByOrder.get(day.orderIndex),
  }));

  return {
    ...program,
    plan: {
      ...program.plan,
      remoteId: planRow.id,
    },
    trainingDays: syncedTrainingDays,
    exercises: program.exercises.map((exercise) => {
      const syncedDay = syncedTrainingDays.find((day) => day.id === exercise.trainingDayTemplateId);
      const remoteExercise = insertedExerciseRows.find(
        (row) => row.training_day_template_id === syncedDay?.remoteId && row.order_index === exercise.orderIndex,
      );
      return {
        ...exercise,
        remoteId: remoteExercise?.id,
      };
    }),
  };
}

async function saveWorkoutToSupabase(
  program: ActiveProgram,
  record: WorkoutHistoryRecord,
  sessionType: SessionType,
  userId: string,
  trainingDayId?: string,
) {
  const client = supabase;
  if (!client) {
    throw new Error('Supabase 环境变量未配置。');
  }

  const remotePlanId = program.plan.remoteId;
  if (!remotePlanId) {
    throw new Error('当前计划还没有云端 ID。');
  }

  const trainingDay = trainingDayId
    ? program.trainingDays.find((day) => day.id === trainingDayId)
    : undefined;

  const { data: sessionRow, error: sessionError } = await client
    .from('workout_sessions')
    .insert({
      user_id: userId,
      plan_id: remotePlanId,
      training_day_template_id: trainingDay?.remoteId,
      session_date: record.dateKey ?? getDateKey(new Date()),
      session_type: sessionType,
      status: 'completed',
      fatigue_level: record.fatigueLevel,
      soreness_level: record.sorenessLevel,
      sleep_quality: record.sleepQuality,
      total_volume: record.totalVolume,
      fatigue_status: record.summary?.fatigueStatus,
      fatigue_warning: record.summary?.fatigueWarning,
      completed_at: record.summary?.completedAt ?? new Date().toISOString(),
    })
    .select('id')
    .single();

  if (sessionError) {
    throw sessionError;
  }

  if (record.isRecoveryLog || !record.exercises?.length) {
    return;
  }

  const exerciseLogRows = record.exercises.flatMap((historyExercise) => {
    const exercise = program.exercises.find((item) => item.id === historyExercise.exerciseId);
    if (!exercise?.remoteId) {
      return [];
    }

    return [{
      user_id: userId,
      workout_session_id: sessionRow.id,
      exercise_template_id: exercise.remoteId,
      pain: historyExercise.pain ?? false,
    }];
  });

  if (exerciseLogRows.length === 0) {
    return;
  }

  const { data: insertedLogs, error: logsError } = await client
    .from('exercise_logs')
    .insert(exerciseLogRows)
    .select('id, exercise_template_id');

  if (logsError) {
    throw logsError;
  }

  const setRows = record.exercises.flatMap((historyExercise) => {
    const exercise = program.exercises.find((item) => item.id === historyExercise.exerciseId);
    const exerciseLog = insertedLogs?.find((log) => log.exercise_template_id === exercise?.remoteId);
    if (!exerciseLog) {
      return [];
    }

    return historyExercise.sets.map((set) => ({
      user_id: userId,
      exercise_log_id: exerciseLog.id,
      set_index: set.setIndex,
      weight: set.weight,
      reps: set.reps,
      rpe: set.rpe,
      completed: set.completed,
    }));
  });

  if (setRows.length > 0) {
    const { error: setsError } = await client.from('set_logs').insert(setRows);
    if (setsError) {
      throw setsError;
    }
  }

  const suggestionRows = (record.summary?.suggestions ?? []).flatMap((suggestion) => {
    const exercise = program.exercises.find((item) => item.id === suggestion.exerciseTemplateId);
    const exerciseLog = insertedLogs?.find((log) => log.exercise_template_id === exercise?.remoteId);
    if (!exercise?.remoteId) {
      return [];
    }

    return [{
      user_id: userId,
      exercise_template_id: exercise.remoteId,
      based_on_exercise_log_id: exerciseLog?.id,
      suggestion_type: suggestion.suggestionType,
      next_weight: suggestion.nextWeight,
      next_rep_target: suggestion.nextRepTarget,
      reason: suggestion.reason,
    }];
  });

  if (suggestionRows.length > 0) {
    const { error: suggestionsError } = await client.from('progression_suggestions').insert(suggestionRows);
    if (suggestionsError) {
      throw suggestionsError;
    }

    await Promise.all(
      (record.summary?.suggestions ?? []).map((suggestion) => {
        const exercise = program.exercises.find((item) => item.id === suggestion.exerciseTemplateId);
        if (!exercise?.remoteId) {
          return Promise.resolve();
        }

        const updateData: Record<string, string | number | undefined> = {
          last_suggested_rep_target: suggestion.nextRepTarget,
          last_suggestion_type: suggestion.suggestionType,
          last_suggestion_reason: suggestion.reason,
        };

        if (suggestion.suggestionType !== 'deload') {
          updateData.last_suggested_weight = suggestion.nextWeight;
        }

        return client
          .from('exercise_templates')
          .update(updateData)
          .eq('id', exercise.remoteId)
          .eq('user_id', userId);
      }),
    );
  }
}

async function restoreUserDataFromSupabase(userId: string): Promise<{ program: ActiveProgram; history: WorkoutHistoryRecord[] } | null> {
  const client = supabase;
  if (!client) {
    throw new Error('Supabase 环境变量未配置。');
  }

  const { data: planRow, error: planError } = await client
    .from('training_plans')
    .select('*')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (planError) {
    throw planError;
  }
  if (!planRow) {
    return null;
  }

  const { data: dayRows, error: daysError } = await client
    .from('training_day_templates')
    .select('*')
    .eq('user_id', userId)
    .eq('plan_id', planRow.id)
    .order('order_index', { ascending: true });

  if (daysError) {
    throw daysError;
  }

  const remoteDayIds = (dayRows ?? []).map((day) => day.id);
  const { data: exerciseRows, error: exercisesError } = remoteDayIds.length > 0
    ? await client
        .from('exercise_templates')
        .select('*')
        .eq('user_id', userId)
        .in('training_day_template_id', remoteDayIds)
        .order('order_index', { ascending: true })
    : { data: [], error: null };

  if (exercisesError) {
    throw exercisesError;
  }

  const program = mapSupabaseProgram(planRow, dayRows ?? [], exerciseRows ?? []);
  const history = await restoreWorkoutHistoryFromSupabase(userId, program);

  return { program, history };
}

async function restoreWorkoutHistoryFromSupabase(userId: string, program: ActiveProgram): Promise<WorkoutHistoryRecord[]> {
  const client = supabase;
  if (!client || !program.plan.remoteId) {
    return [];
  }

  const { data: sessionRows, error: sessionsError } = await client
    .from('workout_sessions')
    .select('*')
    .eq('user_id', userId)
    .eq('plan_id', program.plan.remoteId)
    .order('session_date', { ascending: false })
    .order('created_at', { ascending: false });

  if (sessionsError) {
    throw sessionsError;
  }

  const sessions = sessionRows ?? [];
  if (sessions.length === 0) {
    return [];
  }

  const sessionIds = sessions.map((session) => session.id);
  const { data: exerciseLogRows, error: logsError } = await client
    .from('exercise_logs')
    .select('*')
    .eq('user_id', userId)
    .in('workout_session_id', sessionIds);

  if (logsError) {
    throw logsError;
  }

  const exerciseLogs = exerciseLogRows ?? [];
  const exerciseLogIds = exerciseLogs.map((log) => log.id);
  const { data: setRows, error: setsError } = exerciseLogIds.length > 0
    ? await client
        .from('set_logs')
        .select('*')
        .eq('user_id', userId)
        .in('exercise_log_id', exerciseLogIds)
        .order('set_index', { ascending: true })
    : { data: [], error: null };

  if (setsError) {
    throw setsError;
  }

  const { data: suggestionRows, error: suggestionsError } = exerciseLogIds.length > 0
    ? await client
        .from('progression_suggestions')
        .select('*')
        .eq('user_id', userId)
        .in('based_on_exercise_log_id', exerciseLogIds)
    : { data: [], error: null };

  if (suggestionsError) {
    throw suggestionsError;
  }

  return sessions.map((session) =>
    mapSupabaseHistoryRecord(
      session,
      program,
      exerciseLogs.filter((log) => log.workout_session_id === session.id),
      setRows ?? [],
      suggestionRows ?? [],
    ),
  );
}

function mapSupabaseProgram(planRow: any, dayRows: any[], exerciseRows: any[]): ActiveProgram {
  const plan: TrainingPlan = {
    id: planRow.id,
    remoteId: planRow.id,
    name: planRow.name,
    goal: 'hypertrophy',
    cycleLengthWeeks: Number(planRow.cycle_length_weeks),
    splitCount: Number(planRow.split_count),
    rhythmType: planRow.rhythm_type,
    rhythmTrainDays: Number(planRow.rhythm_train_days),
    rhythmRestDays: Number(planRow.rhythm_rest_days),
    deloadIntervalWeeks: Number(planRow.deload_interval_weeks),
    currentWeek: Number(planRow.current_week),
    currentDayIndex: Number(planRow.current_day_index),
    status: planRow.status,
  };

  const trainingDays: TrainingDayTemplate[] = dayRows.map((day) => ({
    id: day.id,
    remoteId: day.id,
    planId: plan.id,
    name: day.name,
    muscleGroups: Array.isArray(day.muscle_groups) ? day.muscle_groups : ['自定义'],
    orderIndex: Number(day.order_index),
  }));

  const exercises: ExerciseTemplate[] = exerciseRows.map((exercise) => ({
    id: exercise.id,
    remoteId: exercise.id,
    trainingDayTemplateId: exercise.training_day_template_id,
    name: exercise.name,
    muscleGroup: exercise.muscle_group,
    movementType: exercise.movement_type,
    targetSets: Number(exercise.target_sets),
    repMin: Number(exercise.rep_min),
    repMax: Number(exercise.rep_max),
    targetRpe: Number(exercise.target_rpe),
    restSeconds: Number(exercise.rest_seconds),
    startingWeight: Number(exercise.starting_weight),
    startingWeightLabel: exercise.starting_weight_label ?? undefined,
    progressionEnabled: Boolean(exercise.progression_enabled),
    orderIndex: Number(exercise.order_index),
    lastSuggestedWeight: exercise.last_suggested_weight === null ? undefined : Number(exercise.last_suggested_weight),
    lastSuggestedRepTarget: exercise.last_suggested_rep_target ?? undefined,
    lastSuggestionType: exercise.last_suggestion_type ?? undefined,
    lastSuggestionReason: exercise.last_suggestion_reason ?? undefined,
    weightUnit: exercise.weight_unit ?? 'kg',
    weightIncrement: exercise.weight_increment === null ? undefined : Number(exercise.weight_increment),
  }));

  return {
    plan,
    trainingDays,
    exercises,
    startedDateKey: toDateKey(planRow.created_at),
    lastCheckedDateKey: getDateKey(new Date()),
  };
}

function mapSupabaseHistoryRecord(
  session: any,
  program: ActiveProgram,
  exerciseLogs: any[],
  setRows: any[],
  suggestionRows: any[],
): WorkoutHistoryRecord {
  const sessionDateKey = session.session_date ?? toDateKey(session.created_at);
  const trainingDay = program.trainingDays.find((day) => day.remoteId === session.training_day_template_id);
  const isRecoveryLog = session.session_type === 'rest' && exerciseLogs.length === 0;

  const exercises: WorkoutHistoryExercise[] = exerciseLogs.map((log) => {
    const exercise = program.exercises.find((item) => item.remoteId === log.exercise_template_id);
    return {
      exerciseId: exercise?.id,
      exerciseName: exercise?.name ?? '未命名动作',
      pain: Boolean(log.pain),
      sets: setRows
        .filter((set) => set.exercise_log_id === log.id)
        .sort((a, b) => Number(a.set_index) - Number(b.set_index))
        .map((set) => ({
          setIndex: Number(set.set_index),
          weight: Number(set.weight),
          reps: Number(set.reps),
          rpe: Number(set.rpe),
          completed: Boolean(set.completed),
        })),
    };
  });

  const exerciseLogByRemoteExerciseId = new Map(exerciseLogs.map((log) => [log.exercise_template_id, log.id]));
  const summarySuggestions = suggestionRows
    .filter((suggestion) => {
      const exerciseLogId = exerciseLogByRemoteExerciseId.get(suggestion.exercise_template_id);
      return exerciseLogId && suggestion.based_on_exercise_log_id === exerciseLogId;
    })
    .map((suggestion) => {
      const exercise = program.exercises.find((item) => item.remoteId === suggestion.exercise_template_id);
      return {
        exerciseTemplateId: exercise?.id ?? suggestion.exercise_template_id,
        suggestionType: suggestion.suggestion_type,
        nextWeight: Number(suggestion.next_weight),
        nextRepTarget: suggestion.next_rep_target,
        reason: suggestion.reason,
      };
    });

  const summary = isRecoveryLog
    ? undefined
    : {
        sessionId: session.id,
        completedAt: session.completed_at ?? session.created_at,
        exerciseLogs: exerciseLogs.map((log) => {
          const exercise = program.exercises.find((item) => item.remoteId === log.exercise_template_id);
          return {
            exerciseTemplateId: exercise?.id ?? log.exercise_template_id,
            pain: Boolean(log.pain),
            note: log.note ?? undefined,
            sets: setRows
              .filter((set) => set.exercise_log_id === log.id)
              .sort((a, b) => Number(a.set_index) - Number(b.set_index))
              .map((set) => ({
                setIndex: Number(set.set_index),
                weight: Number(set.weight),
                reps: Number(set.reps),
                rpe: Number(set.rpe),
                completed: Boolean(set.completed),
              })),
          };
        }),
        suggestions: summarySuggestions,
        totalVolume: Number(session.total_volume),
        fatigueStatus: session.fatigue_status ?? undefined,
        fatigueWarning: session.fatigue_warning ?? undefined,
      };

  return {
    id: session.id,
    planId: program.plan.id,
    dateKey: sessionDateKey,
    date: formatHistoryDate(sessionDateKey),
    dayName: isRecoveryLog ? '恢复记录' : (trainingDay?.name ?? '训练记录'),
    completedExercises: exercises.length,
    totalVolume: Number(session.total_volume),
    exercises: isRecoveryLog ? undefined : exercises,
    summary,
    isRecoveryLog,
    fatigueLevel: session.fatigue_level ?? undefined,
    sorenessLevel: session.soreness_level ?? undefined,
    sleepQuality: session.sleep_quality ?? undefined,
  };
}

function getDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function toDateKey(value?: string) {
  if (!value) {
    return getDateKey(new Date());
  }

  return value.slice(0, 10);
}

function formatHistoryDate(dateKey: string) {
  const [, month = '01', day = '01'] = dateKey.split('-');
  return `${month}/${day}`;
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
      // 休息日加练后，下一天仍保留这个休息位；补休结束后只推进日历节奏。
      if (wasCompleted && tempProgram.completedSessionType !== 'rest') {
        shouldAdvance = false;
      } else {
        shouldAdvance = true;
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
        restDayTrainingCompletedDayIndex:
          sessionType === 'rest' && wasCompleted && tempProgram.completedSessionType !== 'rest'
            ? plan.currentDayIndex
            : tempProgram.restDayTrainingCompletedDayIndex,
      };
    }

    cursorDate.setDate(cursorDate.getDate() + 1);
  }

  return {
    ...tempProgram,
    lastCheckedDateKey: todayKey,
  };
}

function repairRestDayProgressFromRecoveryHistory(
  program: ActiveProgram | null,
  workoutHistory: WorkoutHistoryRecord[],
  today: Date,
): ActiveProgram | null {
  if (!program) return program;

  const todayKey = getDateKey(today);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = getDateKey(yesterday);
  const beforeYesterday = new Date(today);
  beforeYesterday.setDate(beforeYesterday.getDate() - 2);
  const beforeYesterdayKey = getDateKey(beforeYesterday);
  const todayRecords = workoutHistory.filter(
    (record) => record.planId === program.plan.id && record.dateKey === todayKey,
  );
  const hasTodayRecord = todayRecords.length > 0;
  const hasTodayTrainingRecord = todayRecords.some((record) => !record.isRecoveryLog);

  if (getTodaySessionType(program.plan) !== 'rest') {
    const previousPlan = { ...program.plan, currentDayIndex: Math.max(1, program.plan.currentDayIndex - 1) };
    if (!hasTodayRecord && getTodaySessionType(previousPlan) === 'rest') {
      const previousRestCompletedTrainingDayCount =
        program.completedTrainingDayCount ?? getCompletedTrainingDaysBeforeDayIndex(previousPlan);
      const previousRestDayTraining = getTrainingDayForCompletedCount(
        program.trainingDays,
        previousRestCompletedTrainingDayCount,
      );
      const hasYesterdayRecoveryRecord = workoutHistory.some(
        (record) => record.planId === program.plan.id && record.isRecoveryLog && record.dateKey === yesterdayKey,
      );
      const hasYesterdayRestDayTrainingRecord = workoutHistory.some(
        (record) =>
          record.planId === program.plan.id &&
          !record.isRecoveryLog &&
          record.dateKey === yesterdayKey &&
          record.dayName === previousRestDayTraining.name,
      );

      if (hasYesterdayRecoveryRecord && hasYesterdayRestDayTrainingRecord) {
        return {
          ...program,
          plan: previousPlan,
          completedDayIndex: undefined,
          completedAt: undefined,
          completedSessionType: undefined,
          completedTrainingDayCount: previousRestCompletedTrainingDayCount + 1,
          restDayTrainingCompletedDayIndex: previousPlan.currentDayIndex,
          lastCheckedDateKey: todayKey,
        };
      }

      const hasYesterdayOnlyRecoveryRecord = workoutHistory.some(
        (record) => record.planId === program.plan.id && record.isRecoveryLog && record.dateKey === yesterdayKey,
      );
      const hasBeforeYesterdayRestDayTrainingRecord = workoutHistory.some(
        (record) =>
          record.planId === program.plan.id &&
          !record.isRecoveryLog &&
          record.dateKey === beforeYesterdayKey &&
          record.dayName === previousRestDayTraining.name,
      );

      if (hasYesterdayOnlyRecoveryRecord && hasBeforeYesterdayRestDayTrainingRecord) {
        return {
          ...program,
          completedTrainingDayCount: previousRestCompletedTrainingDayCount + 1,
          lastCheckedDateKey: todayKey,
        };
      }
    }

    return program;
  }

  const hasYesterdayRecoveryRecord = workoutHistory.some(
    (record) => record.planId === program.plan.id && record.isRecoveryLog && record.dateKey === yesterdayKey,
  );
  const completedTrainingDayCount = getProgramCompletedTrainingDayCount(program);
  const plannedRestDayTraining = getTrainingDayForCompletedCount(program.trainingDays, completedTrainingDayCount);
  const consumedRestDayTraining = getRecentlyCompletedTrainingDayForCount(
    program.trainingDays,
    completedTrainingDayCount,
  );
  const hasYesterdayRestDayTrainingRecord = workoutHistory.some(
    (record) =>
      record.planId === program.plan.id &&
      !record.isRecoveryLog &&
      record.dateKey === yesterdayKey &&
      record.dayName === plannedRestDayTraining.name,
  );
  const hasYesterdayConsumedRestDayTrainingRecord =
    completedTrainingDayCount > 0 &&
    workoutHistory.some(
      (record) =>
        record.planId === program.plan.id &&
        !record.isRecoveryLog &&
        record.dateKey === yesterdayKey &&
        record.dayName === consumedRestDayTraining?.name,
    );

  if (
    !hasTodayTrainingRecord &&
    hasYesterdayRestDayTrainingRecord
  ) {
    return {
      ...program,
      completedTrainingDayCount: completedTrainingDayCount + 1,
      restDayTrainingCompletedDayIndex: program.plan.currentDayIndex,
      lastCheckedDateKey: todayKey,
    };
  }

  if (!hasTodayTrainingRecord && hasYesterdayConsumedRestDayTrainingRecord) {
    return {
      ...program,
      restDayTrainingCompletedDayIndex: program.plan.currentDayIndex,
      lastCheckedDateKey: todayKey,
    };
  }

  if (!hasTodayRecord && hasYesterdayRecoveryRecord) {
    return {
      ...advanceProgram(program),
      lastCheckedDateKey: todayKey,
    };
  }

  return program;
}

function markProgramDayCompleted(current: ActiveProgram, sessionType: SessionType, completedAt: Date): ActiveProgram {
  const plannedSessionType = getTodaySessionType(current.plan);
  const trainedOnRestDay = plannedSessionType === 'rest' && sessionType !== 'rest';
  const completedTrainingDayCount = getProgramCompletedTrainingDayCount(current);
  const alreadyCompletedTrainingToday =
    current.completedDayIndex === current.plan.currentDayIndex && current.completedSessionType !== 'rest';
  const shouldCountTraining = sessionType !== 'rest' && !alreadyCompletedTrainingToday;
  const nextCompletedTrainingDayCount = shouldCountTraining
    ? completedTrainingDayCount + 1
    : completedTrainingDayCount;
  const completedTemplateIndex = completedTrainingDayCount % Math.max(1, current.trainingDays.length);
  const completedLastTemplate =
    shouldCountTraining && completedTemplateIndex === current.trainingDays.length - 1;

  return {
    ...current,
    plan: {
      ...current.plan,
      currentWeek: completedLastTemplate ? current.plan.currentWeek + 1 : current.plan.currentWeek,
    },
    completedDayIndex: current.plan.currentDayIndex,
    completedAt: completedAt.toISOString(),
    completedSessionType: sessionType,
    completedTrainingDayCount: nextCompletedTrainingDayCount,
    restDayTrainingCompletedDayIndex: trainedOnRestDay
      ? current.plan.currentDayIndex
      : current.restDayTrainingCompletedDayIndex,
  };
}

function advanceProgram(current: ActiveProgram): ActiveProgram {
  return {
    ...current,
    plan: {
      ...current.plan,
      currentDayIndex: current.plan.currentDayIndex + 1,
    },
    completedDayIndex: undefined,
    completedAt: undefined,
    completedSessionType: undefined,
    completedTrainingDayCount: getProgramCompletedTrainingDayCount(current),
    restDayTrainingCompletedDayIndex: undefined,
  };
}

function getProgramCompletedTrainingDayCount(program: ActiveProgram) {
  return program.completedTrainingDayCount ?? getCompletedTrainingDaysBeforeDayIndex(program.plan);
}

export function useAppState() {
  const value = useContext(AppStateContext);
  if (!value) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return value;
}
