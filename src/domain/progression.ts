import {
  ExerciseLog,
  ExerciseTemplate,
  ProgressionSuggestion,
  SessionType,
  SetLog,
  SuggestionType,
} from '@/types/training';

function roundToHalfKg(value: number) {
  return Math.round(value * 2) / 2;
}

function getIncrementRate(movementType: ExerciseTemplate['movementType']) {
  return movementType === 'isolation' || movementType === 'core' ? 0.025 : 0.05;
}

export function calculateVolume(sets: SetLog[]) {
  return sets.reduce((total, set) => (set.completed ? total + set.weight * set.reps : total), 0);
}

export function calculateProgression(
  exercise: ExerciseTemplate,
  log: ExerciseLog,
  sessionType: SessionType = 'training',
): ProgressionSuggestion {
  const completedSets = log.sets.filter((set) => set.completed);
  const averageRpe = completedSets.reduce((sum, set) => sum + set.rpe, 0) / Math.max(completedSets.length, 1);
  const lowestReps = Math.min(...completedSets.map((set) => set.reps));
  const highestWeight = Math.max(...completedSets.map((set) => set.weight), exercise.startingWeight);
  const allSetsAtTop = completedSets.length >= exercise.targetSets && completedSets.every((set) => set.reps >= exercise.repMax);
  const rpeReasonable = averageRpe <= exercise.targetRpe + 0.5;
  const rpeTooHigh = averageRpe >= exercise.targetRpe + 1 || completedSets.some((set) => set.rpe >= 9.5);

  if (log.pain) {
    return buildSuggestion(exercise, 'review_pain', highestWeight, `${exercise.repMin}-${exercise.repMax}`, '记录到疼痛信号，暂停自动加重，先调整动作或降低负荷。');
  }

  if (sessionType === 'deload') {
    return buildSuggestion(exercise, 'deload', roundToHalfKg(highestWeight * 0.85), `${exercise.repMin}-${exercise.repMax}`, '当前处于减载安排，重量下调并把 RPE 控制在 6-7。');
  }

  if (!exercise.progressionEnabled) {
    return buildSuggestion(exercise, 'maintain', highestWeight, `${exercise.repMin}-${exercise.repMax}`, '该动作未启用自动进阶，保持当前处方。');
  }

  if (allSetsAtTop && rpeReasonable) {
    const nextWeight = roundToHalfKg(highestWeight * (1 + getIncrementRate(exercise.movementType)));
    return buildSuggestion(exercise, 'add_weight', nextWeight, `${exercise.repMin}`, '所有目标组达到次数上限，且 RPE 没有明显超标。');
  }

  if (rpeTooHigh && lowestReps < exercise.repMin) {
    return buildSuggestion(exercise, 'reduce_load', roundToHalfKg(highestWeight * 0.95), `${exercise.repMin}-${exercise.repMax}`, '次数低于下限且 RPE 偏高，下次先降负荷稳住质量。');
  }

  if (rpeTooHigh) {
    return buildSuggestion(exercise, 'maintain', highestWeight, `${exercise.repMin}-${exercise.repMax}`, 'RPE 偏高，下次维持重量，优先把动作质量和组间恢复拉回来。');
  }

  return buildSuggestion(exercise, 'add_reps', highestWeight, `${Math.min(lowestReps + 1, exercise.repMax)}-${exercise.repMax}`, '还没全部达到次数上限，维持重量并优先增加次数。');
}

function buildSuggestion(
  exercise: ExerciseTemplate,
  suggestionType: SuggestionType,
  nextWeight: number,
  nextRepTarget: string,
  reason: string,
): ProgressionSuggestion {
  return {
    exerciseTemplateId: exercise.id,
    suggestionType,
    nextWeight,
    nextRepTarget,
    reason,
  };
}

export function getSuggestionLabel(type: SuggestionType) {
  const labels: Record<SuggestionType, string> = {
    add_weight: '加重量',
    add_reps: '加次数',
    maintain: '维持',
    reduce_load: '降负荷',
    deload: '减载',
    review_pain: '检查疼痛',
  };

  return labels[type];
}
