import { SessionType, TrainingDayTemplate, TrainingPlan } from '@/types/training';

export function getRhythmLabel(rhythmType: TrainingPlan['rhythmType']) {
  if (rhythmType === 'train_2_rest_1') return '练 2 休 1';
  if (rhythmType === 'train_3_rest_1') return '练 3 休 1';
  return '自定义节奏';
}

export function getPlanRhythmLabel(plan: TrainingPlan) {
  const { trainDays, restDays } = getRhythmParts(plan);
  return `练 ${trainDays} 休 ${restDays}`;
}

export function getRhythmParts(plan: TrainingPlan) {
  if (plan.rhythmType === 'custom') {
    return {
      trainDays: Math.max(1, plan.rhythmTrainDays ?? 2),
      restDays: Math.max(1, plan.rhythmRestDays ?? 1),
    };
  }
  return {
    trainDays: plan.rhythmType === 'train_2_rest_1' ? 2 : 3,
    restDays: 1,
  };
}

export function getTodaySessionType(plan: TrainingPlan): SessionType {
  const { trainDays, restDays } = getRhythmParts(plan);
  const rhythmDay = (plan.currentDayIndex - 1) % (trainDays + restDays);

  if (rhythmDay >= trainDays) {
    return 'rest';
  }

  if (plan.status === 'deload' || (plan.deloadIntervalWeeks > 0 && plan.currentWeek % (plan.deloadIntervalWeeks + 1) === 0)) {
    return 'deload';
  }

  return 'training';
}

export function getTrainingDayForRollingIndex(
  plan: TrainingPlan,
  templates: TrainingDayTemplate[],
  dayIndex = plan.currentDayIndex,
) {
  const { trainDays, restDays } = getRhythmParts(plan);
  const rhythmBlock = trainDays + restDays;
  const completedRhythmBlocks = Math.floor((dayIndex - 1) / rhythmBlock);
  const rhythmDay = (dayIndex - 1) % rhythmBlock;
  const completedTrainingDays = completedRhythmBlocks * trainDays + Math.min(rhythmDay, trainDays);
  const templateIndex = completedTrainingDays % templates.length;

  return [...templates].sort((a, b) => a.orderIndex - b.orderIndex)[templateIndex];
}

export function getNextTrainingPreview(plan: TrainingPlan, templates: TrainingDayTemplate[]) {
  let cursor = plan.currentDayIndex + 1;
  while (cursor < plan.currentDayIndex + 8) {
    const nextPlan = { ...plan, currentDayIndex: cursor };
    if (getTodaySessionType(nextPlan) !== 'rest') {
      return getTrainingDayForRollingIndex(plan, templates, cursor);
    }
    cursor += 1;
  }

  return getTrainingDayForRollingIndex(plan, templates, plan.currentDayIndex + 1);
}
