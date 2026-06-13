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
  completedTrainingDayOffset = 0,
) {
  const completedTrainingDays = getCompletedTrainingDaysBeforeDayIndex(plan, dayIndex) + completedTrainingDayOffset;
  return getTrainingDayForCompletedCount(templates, completedTrainingDays);
}

export function getCompletedTrainingDaysBeforeDayIndex(
  plan: TrainingPlan,
  dayIndex = plan.currentDayIndex,
) {
  const { trainDays, restDays } = getRhythmParts(plan);
  const rhythmBlock = trainDays + restDays;
  const completedRhythmBlocks = Math.floor((dayIndex - 1) / rhythmBlock);
  const rhythmDay = (dayIndex - 1) % rhythmBlock;
  return completedRhythmBlocks * trainDays + Math.min(rhythmDay, trainDays);
}

export function getTrainingDayForCompletedCount(
  templates: TrainingDayTemplate[],
  completedTrainingDayCount: number,
) {
  const sortedTemplates = [...templates].sort((a, b) => a.orderIndex - b.orderIndex);
  const templateCount = sortedTemplates.length;
  const safeCompletedCount = Math.max(0, completedTrainingDayCount);
  const templateIndex = templateCount > 0 ? safeCompletedCount % templateCount : 0;

  return sortedTemplates[templateIndex];
}

export function getNextTrainingDayForCompletedCount(
  templates: TrainingDayTemplate[],
  completedTrainingDayCount: number,
) {
  const sortedTemplates = [...templates].sort((a, b) => a.orderIndex - b.orderIndex);
  const templateCount = sortedTemplates.length;
  const safeCompletedCount = Math.max(0, completedTrainingDayCount + 1);

  return sortedTemplates[templateCount > 0 ? safeCompletedCount % templateCount : 0];
}

export function getRecentlyCompletedTrainingDayForCount(
  templates: TrainingDayTemplate[],
  completedTrainingDayCount: number,
) {
  if (completedTrainingDayCount <= 0) {
    return undefined;
  }

  return getTrainingDayForCompletedCount(templates, completedTrainingDayCount - 1);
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
