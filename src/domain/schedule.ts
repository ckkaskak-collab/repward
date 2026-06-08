import { SessionType, TrainingDayTemplate, TrainingPlan } from '@/types/training';

export function getRhythmLabel(rhythmType: TrainingPlan['rhythmType']) {
  return rhythmType === 'train_2_rest_1' ? '练 2 休 1' : '练 3 休 1';
}

export function getTodaySessionType(plan: TrainingPlan): SessionType {
  if (plan.status === 'deload' || (plan.deloadIntervalWeeks > 0 && plan.currentWeek % (plan.deloadIntervalWeeks + 1) === 0)) {
    return 'deload';
  }

  const trainDaysBeforeRest = plan.rhythmType === 'train_2_rest_1' ? 2 : 3;
  const rhythmDay = (plan.currentDayIndex - 1) % (trainDaysBeforeRest + 1);

  return rhythmDay === trainDaysBeforeRest ? 'rest' : 'training';
}

export function getTrainingDayForRollingIndex(
  plan: TrainingPlan,
  templates: TrainingDayTemplate[],
  dayIndex = plan.currentDayIndex,
) {
  const trainDaysBeforeRest = plan.rhythmType === 'train_2_rest_1' ? 2 : 3;
  const rhythmBlock = trainDaysBeforeRest + 1;
  const completedRhythmBlocks = Math.floor((dayIndex - 1) / rhythmBlock);
  const rhythmDay = (dayIndex - 1) % rhythmBlock;
  const completedTrainingDays = completedRhythmBlocks * trainDaysBeforeRest + Math.min(rhythmDay, trainDaysBeforeRest);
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
