import { describe, it, expect } from 'vitest';
import { calculateProgression } from './progression';
import { ExerciseTemplate, ExerciseLog } from '@/types/training';

describe('progression rules', () => {
  const mockExercise: ExerciseTemplate = {
    id: 'ex-squat',
    trainingDayTemplateId: 'day-c',
    name: '深蹲',
    muscleGroup: '腿',
    movementType: 'squat',
    targetSets: 3,
    repMin: 8,
    repMax: 12,
    targetRpe: 8,
    restSeconds: 180,
    startingWeight: 100,
    progressionEnabled: true,
    orderIndex: 0,
  };

  const mockLog: ExerciseLog = {
    exerciseTemplateId: 'ex-squat',
    sets: [
      { setIndex: 1, weight: 100, reps: 12, rpe: 8, completed: true },
      { setIndex: 2, weight: 100, reps: 12, rpe: 8, completed: true },
      { setIndex: 3, weight: 100, reps: 12, rpe: 8, completed: true },
    ],
  };

  it('suggests add_weight when all sets reach repMax and RPE is reasonable', () => {
    const suggestion = calculateProgression(mockExercise, mockLog, 'training');
    expect(suggestion.suggestionType).toBe('add_weight');
    // For squat, increment rate is 0.05 (5%), so 100 * 1.05 = 105
    expect(suggestion.nextWeight).toBe(105);
    expect(suggestion.nextRepTarget).toBe('8');
  });

  it('suggests add_reps when not all sets reach repMax but RPE is reasonable', () => {
    const subTopLog = {
      ...mockLog,
      sets: [
        { setIndex: 1, weight: 100, reps: 12, rpe: 8, completed: true },
        { setIndex: 2, weight: 100, reps: 10, rpe: 8, completed: true },
        { setIndex: 3, weight: 100, reps: 9, rpe: 8, completed: true },
      ],
    };
    const suggestion = calculateProgression(mockExercise, subTopLog, 'training');
    expect(suggestion.suggestionType).toBe('add_reps');
    expect(suggestion.nextWeight).toBe(100);
    // Should target lowestReps + 1 up to repMax, so 9 + 1 = 10-12
    expect(suggestion.nextRepTarget).toBe('10-12');
  });

  it('suggests maintain when fatigue is high even if reps are met', () => {
    const suggestion = calculateProgression(mockExercise, mockLog, 'training', { fatigueHigh: true });
    expect(suggestion.suggestionType).toBe('maintain');
    expect(suggestion.nextWeight).toBe(100);
  });

  it('suggests deload during deload sessionType', () => {
    const suggestion = calculateProgression(mockExercise, mockLog, 'deload');
    expect(suggestion.suggestionType).toBe('deload');
    // Deload keeps the current load and asks the user to reduce set/rep effort.
    expect(suggestion.nextWeight).toBe(100);
    expect(suggestion.nextRepTarget).toBe('8-12');
  });

  it('suggests review_pain when pain is logged', () => {
    const painLog = { ...mockLog, pain: true };
    const suggestion = calculateProgression(mockExercise, painLog, 'training');
    expect(suggestion.suggestionType).toBe('review_pain');
    expect(suggestion.nextWeight).toBe(100);
  });

  it('suggests maintain when RPE is too high', () => {
    const highRpeLog = {
      ...mockLog,
      sets: [
        { setIndex: 1, weight: 100, reps: 10, rpe: 9.5, completed: true },
        { setIndex: 2, weight: 100, reps: 10, rpe: 9.5, completed: true },
        { setIndex: 3, weight: 100, reps: 10, rpe: 9.5, completed: true },
      ],
    };
    const suggestion = calculateProgression(mockExercise, highRpeLog, 'training');
    expect(suggestion.suggestionType).toBe('maintain');
  });

  it('suggests reduce_load under repeated drop and high RPE', () => {
    const dropLog = {
      ...mockLog,
      sets: [
        { setIndex: 1, weight: 100, reps: 7, rpe: 9.5, completed: true },
        { setIndex: 2, weight: 100, reps: 6, rpe: 9.5, completed: true },
        { setIndex: 3, weight: 100, reps: 6, rpe: 10, completed: true },
      ],
    };
    // Previous logs show a performance drop
    const context = {
      previousLogs: [
        {
          exerciseTemplateId: 'ex-squat',
          sets: [
            { setIndex: 1, weight: 100, reps: 8, rpe: 9, completed: true },
            { setIndex: 2, weight: 100, reps: 8, rpe: 9, completed: true },
            { setIndex: 3, weight: 100, reps: 7, rpe: 9.5, completed: true },
          ],
        },
        {
          exerciseTemplateId: 'ex-squat',
          sets: [
            { setIndex: 1, weight: 100, reps: 10, rpe: 8.5, completed: true },
            { setIndex: 2, weight: 100, reps: 9, rpe: 9, completed: true },
            { setIndex: 3, weight: 100, reps: 9, rpe: 9, completed: true },
          ],
        },
      ],
    };
    const suggestion = calculateProgression(mockExercise, dropLog, 'training', context);
    expect(suggestion.suggestionType).toBe('reduce_load');
    // No explicit weightIncrement is set, so reduce_load uses the default 2.5 decrement.
    expect(suggestion.nextWeight).toBe(97.5);
  });
});
