import { calculateProgression, calculateVolume } from '@/domain/progression';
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
      const baseWeight = exercise.lastSuggestedWeight !== undefined ? exercise.lastSuggestedWeight : exercise.startingWeight;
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
  const highRpeSets = exerciseLogs.flatMap((log) => log.sets).filter((set) => set.completed && set.rpe >= 9).length;
  const fatigueHigh = highRpeSets >= 3;
  const suggestions = exerciseLogs.map((log) => {
    const exercise = exercises.find((item) => item.id === log.exerciseTemplateId);
    if (!exercise) {
      throw new Error(`Unknown exercise: ${log.exerciseTemplateId}`);
    }
    return calculateProgression(exercise, log, sessionType, {
      ...contextsByExerciseId[exercise.id],
      fatigueHigh,
    });
  });

  const totalVolume = exerciseLogs.reduce((sum, log) => sum + calculateVolume(log.sets), 0);
  const summary: WorkoutSummary = {
    sessionId,
    completedAt: new Date().toISOString(),
    exerciseLogs,
    suggestions,
    totalVolume,
    fatigueWarning:
      highRpeSets >= 3
        ? '多个工作组 RPE 达到 9+。建议下次延长休息，必要时插入 1 天休息或做轻量调整。'
        : undefined,
  };

  summaries.set(sessionId, summary);
  return summary;
}

export function getWorkoutSummary(sessionId: string) {
  return summaries.get(sessionId);
}
