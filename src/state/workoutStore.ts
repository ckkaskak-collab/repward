import { calculateProgression, calculateVolume, getExercisePrescriptionWeight } from '@/domain/progression';
import { ExerciseLog, ExerciseTemplate, ProgressionContext, SessionType, WorkoutSummary } from '@/types/training';

const summaries = new Map<string, WorkoutSummary>();

export function createInitialExerciseLogs(
  exercises: ExerciseTemplate[],
  sessionType: SessionType = 'training',
  defaultCompleted = false
): ExerciseLog[] {
  const isDeload = sessionType === 'deload';
  return exercises
    .sort((a, b) => a.orderIndex - b.orderIndex)
    .map((exercise) => {
      const baseWeight = getExercisePrescriptionWeight(exercise);
      const targetSets = isDeload
        ? Math.max(1, Math.ceil(exercise.targetSets * 0.5))
        : exercise.targetSets;
      const weight = baseWeight;
      const rpe = isDeload ? 6 : exercise.targetRpe;

      let reps = exercise.repMin;
      if (isDeload) {
        reps = Math.max(1, Math.ceil(exercise.repMin * 0.6));
      } else if (exercise.lastSuggestionType === 'add_reps' && exercise.lastSuggestedRepTarget) {
        const match = exercise.lastSuggestedRepTarget.match(/^(\d+)/);
        if (match) {
          reps = parseInt(match[1], 10);
        }
      }

      return {
        exerciseTemplateId: exercise.id,
        sets: Array.from({ length: targetSets }, (_, index) => ({
          setIndex: index + 1,
          weight,
          reps,
          rpe,
          completed: defaultCompleted,
        })),
      };
    });
}

export function saveWorkoutSummary(
  sessionId: string,
  exerciseLogs: ExerciseLog[],
  exercises: ExerciseTemplate[],
  sessionType: SessionType,
  contextsByExerciseId: Record<string, ProgressionContext> = {},
) {
  const intensityStats = exerciseLogs.map(getExerciseIntensityStats);
  const highFatigueExercises = intensityStats.filter((stats) => stats.failureSets >= 3 || stats.highRpeSets >= 4);
  const highIntensityExercises = intensityStats.filter((stats) => stats.failureSets >= 1 || stats.highRpeSets >= 2);
  const fatigueStatus =
    highFatigueExercises.length >= 1 || highIntensityExercises.length >= 3
      ? 'high_fatigue'
      : highIntensityExercises.length >= 1
        ? 'high_intensity'
        : 'stable';
  const fatigueHigh = fatigueStatus === 'high_fatigue';
  const suggestions = exerciseLogs.map((log) => {
    const exercise = exercises.find((item) => item.id === log.exerciseTemplateId);
    if (!exercise) {
      throw new Error(`Unknown exercise: ${log.exerciseTemplateId}`);
    }
    const exerciseIntensity = intensityStats.find((stats) => stats.exerciseTemplateId === exercise.id);
    return calculateProgression(exercise, log, sessionType, {
      ...contextsByExerciseId[exercise.id],
      fatigueHigh: fatigueHigh && Boolean(exerciseIntensity && (exerciseIntensity.failureSets >= 3 || exerciseIntensity.highRpeSets >= 4)),
    });
  });

  const totalVolume = exerciseLogs.reduce((sum, log) => sum + calculateVolume(log.sets), 0);
  const summary: WorkoutSummary = {
    sessionId,
    completedAt: new Date().toISOString(),
    exerciseLogs,
    suggestions,
    totalVolume,
    fatigueStatus,
    fatigueWarning: getFatigueMessage(fatigueStatus, highIntensityExercises.length, highFatigueExercises.length),
  };

  summaries.set(sessionId, summary);
  return summary;
}

export function getWorkoutSummary(sessionId: string) {
  return summaries.get(sessionId);
}

function getFatigueMessage(
  fatigueStatus: WorkoutSummary['fatigueStatus'],
  highIntensityExerciseCount: number,
  highFatigueExerciseCount: number,
) {
  if (fatigueStatus === 'high_fatigue') {
    if (highFatigueExerciseCount >= 1) {
      return '本次有动作积累了较多 RPE 9+ 或力竭组。建议下次延长休息，必要时维持重量或减少一点容量。';
    }
    return '本次多个动作都达到偏高强度。建议下次观察恢复，必要时插入 1 天休息或做轻量调整。';
  }

  if (fatigueStatus === 'high_intensity') {
    return `本次有 ${highIntensityExerciseCount} 个动作出现接近力竭或力竭组，作为高强度刺激可以接受；只要恢复正常，下次可以继续按计划推进。`;
  }

  return undefined;
}

function getExerciseIntensityStats(log: ExerciseLog) {
  const completedSets = log.sets.filter((set) => set.completed);
  return {
    exerciseTemplateId: log.exerciseTemplateId,
    highRpeSets: completedSets.filter((set) => set.rpe >= 9).length,
    failureSets: completedSets.filter((set) => set.rpe >= 10).length,
  };
}
