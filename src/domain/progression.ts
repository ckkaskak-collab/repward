import {
  ExerciseLog,
  ExerciseTemplate,
  ProgressionContext,
  ProgressionSuggestion,
  SessionType,
  SetLog,
  SuggestionType,
} from '@/types/training';





export function calculateVolume(sets: SetLog[]) {
  return sets.reduce((total, set) => (set.completed ? total + set.weight * set.reps : total), 0);
}

export function calculateProgression(
  exercise: ExerciseTemplate,
  log: ExerciseLog,
  sessionType: SessionType = 'training',
  context: ProgressionContext = {},
): ProgressionSuggestion {
  const completedSets = log.sets.filter((set) => set.completed);
  if (completedSets.length === 0) {
    return buildSuggestion(exercise, 'maintain', exercise.startingWeight, `${exercise.repMin}-${exercise.repMax}`, '本次没有完成的工作组，先保持原处方。');
  }

  const averageRpe = completedSets.reduce((sum, set) => sum + set.rpe, 0) / Math.max(completedSets.length, 1);
  const lowestReps = Math.min(...completedSets.map((set) => set.reps));
  const highestWeight = Math.max(...completedSets.map((set) => set.weight), exercise.startingWeight);
  const allSetsAtTop = completedSets.length >= exercise.targetSets && completedSets.every((set) => set.reps >= exercise.repMax);
  const rpeReasonable = averageRpe <= exercise.targetRpe + 0.5;
  const rpeTooHigh = averageRpe >= exercise.targetRpe + 1 || completedSets.some((set) => set.rpe >= 9.5);
  const veryHighRpe = averageRpe >= exercise.targetRpe + 1.5 || completedSets.some((set) => set.rpe >= 10);
  const usesCustomLoad = Boolean(exercise.startingWeightLabel?.trim());
  const currentStats = getLogStats(log);
  const previousStats = (context.previousLogs ?? []).map(getLogStats).filter((stats) => stats.completedSets > 0);
  const latestPrevious = previousStats[0];
  const previousBeforeLatest = previousStats[1];
  const currentDropped = latestPrevious ? isPerformanceDrop(currentStats, latestPrevious) : false;
  const previousDropped =
    latestPrevious && previousBeforeLatest ? isPerformanceDrop(latestPrevious, previousBeforeLatest) : false;
  const repeatedDrop = Boolean(currentDropped && previousDropped);

  if (log.pain) {
    return buildSuggestion(exercise, 'review_pain', highestWeight, `${exercise.repMin}-${exercise.repMax}`, '记录到疼痛信号，暂停自动加重，先调整动作或降低负荷。');
  }

  if (sessionType === 'deload') {
    return buildSuggestion(exercise, 'deload', highestWeight, `${exercise.repMin}-${exercise.repMax}`, '当前处于减载安排，请将组数和次数降低以清除累积疲劳，建议将 RPE 控制在 6-7 左右，重量维持 100%。');
  }

  if (!exercise.progressionEnabled) {
    return buildSuggestion(exercise, 'maintain', highestWeight, `${exercise.repMin}-${exercise.repMax}`, '该动作未启用自动进阶，保持当前处方。');
  }

  if (allSetsAtTop && usesCustomLoad && rpeReasonable && !context.fatigueHigh && !currentDropped) {
    return buildSuggestion(
      exercise,
      'add_reps',
      highestWeight,
      `${exercise.repMax + 1}+`,
      '这个动作使用自定义负荷，先不按 kg 加重；所有工作组达标后，优先增加次数或提高动作难度。',
    );
  }

  if (allSetsAtTop && rpeReasonable && !context.fatigueHigh && !currentDropped) {
    const increment = exercise.weightIncrement !== undefined ? exercise.weightIncrement : (exercise.movementType === 'isolation' || exercise.movementType === 'core' ? 2.5 : 5);
    const nextWeight = highestWeight + increment;
    const unit = exercise.weightUnit === 'plate' ? '片' : (exercise.weightUnit || 'kg');
    const reason = `所有目标组达到次数上限，且 RPE 合理。建议在下一次训练中将重量加到 ${nextWeight}${unit}。`;
    return buildSuggestion(exercise, 'add_weight', nextWeight, `${exercise.repMin}`, reason);
  }

  if (allSetsAtTop && (context.fatigueHigh || currentDropped)) {
    return buildSuggestion(
      exercise,
      'maintain',
      highestWeight,
      `${exercise.repMin}-${exercise.repMax}`,
      context.fatigueHigh ? '虽然次数达标，但本次疲劳偏高，先维持重量观察恢复。' : '次数达标，但最近表现有下降迹象，先维持重量确认稳定性。',
    );
  }

  if (rpeTooHigh && lowestReps < exercise.repMin && (repeatedDrop || veryHighRpe)) {
    const decrement = exercise.weightIncrement !== undefined ? exercise.weightIncrement : 2.5;
    const nextWeight = Math.max(0, highestWeight - decrement);
    const unit = exercise.weightUnit === 'plate' ? '片' : (exercise.weightUnit || 'kg');
    return buildSuggestion(
      exercise,
      'reduce_load',
      nextWeight,
      `${exercise.repMin}-${exercise.repMax}`,
      repeatedDrop ? `连续表现下降，且本次低于次数下限、RPE 偏高，建议下次降负荷至 ${nextWeight}${unit} 以稳住质量。` : `本次明显低于次数下限且 RPE 过高，建议下次降负荷至 ${nextWeight}${unit}。`,
    );
  }

  if (rpeTooHigh && lowestReps < exercise.repMin) {
    return buildSuggestion(
      exercise,
      'maintain',
      highestWeight,
      `${exercise.repMin}-${exercise.repMax}`,
      '这次低于次数下限且 RPE 偏高，但先按单次状态波动处理，下次维持重量观察。',
    );
  }

  if (rpeTooHigh) {
    return buildSuggestion(exercise, 'maintain', highestWeight, `${exercise.repMin}-${exercise.repMax}`, 'RPE 偏高，下次维持重量，优先把动作质量和组间恢复拉回来。');
  }

  if (repeatedDrop) {
    return buildSuggestion(exercise, 'maintain', highestWeight, `${exercise.repMin}-${exercise.repMax}`, '最近连续两次表现下降，先维持重量，不急着加次数或加重。');
  }

  return buildSuggestion(exercise, 'add_reps', highestWeight, `${Math.min(lowestReps + 1, exercise.repMax)}-${exercise.repMax}`, '还没全部达到次数上限，维持重量并优先增加次数。');
}

function getLogStats(log: ExerciseLog) {
  const completedSets = log.sets.filter((set) => set.completed);
  return {
    completedSets: completedSets.length,
    totalReps: completedSets.reduce((sum, set) => sum + set.reps, 0),
    totalVolume: calculateVolume(completedSets),
    averageRpe: completedSets.reduce((sum, set) => sum + set.rpe, 0) / Math.max(completedSets.length, 1),
  };
}

function isPerformanceDrop(current: ReturnType<typeof getLogStats>, previous: ReturnType<typeof getLogStats>) {
  if (current.completedSets === 0 || previous.completedSets === 0) {
    return false;
  }

  const repsDropped = current.totalReps < previous.totalReps - 1;
  const volumeDropped = current.totalVolume < previous.totalVolume * 0.97;
  const rpeNotLower = current.averageRpe >= previous.averageRpe - 0.5;

  return (repsDropped || volumeDropped) && rpeNotLower;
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

export function getExerciseLoadLabel(exercise: ExerciseTemplate) {
  if (exercise.startingWeightLabel?.trim()) {
    return exercise.startingWeightLabel.trim();
  }
  const currentWeight = exercise.lastSuggestedWeight !== undefined ? exercise.lastSuggestedWeight : exercise.startingWeight;
  const unit = exercise.weightUnit || 'kg';
  if (unit === 'plate') {
    return `${currentWeight}片`;
  }
  return `${currentWeight}${unit}`;
}
