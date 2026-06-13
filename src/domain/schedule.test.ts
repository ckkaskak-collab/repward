import { describe, it, expect } from 'vitest';
import {
  getTodaySessionType,
  getRecentlyCompletedTrainingDayForCount,
  getTrainingDayForCompletedCount,
  getTrainingDayForRollingIndex,
} from './schedule';
import { TrainingPlan, TrainingDayTemplate } from '@/types/training';

describe('schedule rules', () => {
  const mockPlan: TrainingPlan = {
    id: 'mock-plan-id',
    name: '测试计划',
    goal: 'hypertrophy',
    cycleLengthWeeks: 4,
    splitCount: 3,
    rhythmType: 'train_2_rest_1',
    deloadIntervalWeeks: 4,
    currentWeek: 1,
    currentDayIndex: 1,
    status: 'active',
  };

  const mockTemplates: TrainingDayTemplate[] = [
    { id: 'day-a', planId: 'mock-plan-id', name: '训练日 A', muscleGroups: ['胸'], orderIndex: 0 },
    { id: 'day-b', planId: 'mock-plan-id', name: '训练日 B', muscleGroups: ['背'], orderIndex: 1 },
    { id: 'day-c', planId: 'mock-plan-id', name: '训练日 C', muscleGroups: ['腿'], orderIndex: 2 },
  ];

  describe('getTodaySessionType', () => {
    it('returns training on training days', () => {
      // train_2_rest_1: day 1 is training
      expect(getTodaySessionType({ ...mockPlan, currentDayIndex: 1 })).toBe('training');
      // day 2 is training
      expect(getTodaySessionType({ ...mockPlan, currentDayIndex: 2 })).toBe('training');
    });

    it('returns rest on rest days', () => {
      // train_2_rest_1: day 3 is rest
      expect(getTodaySessionType({ ...mockPlan, currentDayIndex: 3 })).toBe('rest');
    });

    it('returns deload on manual deload training days', () => {
      const deloadPlan = { ...mockPlan, status: 'deload' as const, currentDayIndex: 1 };
      expect(getTodaySessionType(deloadPlan)).toBe('deload');
    });

    it('returns rest on manual deload rest days', () => {
      const deloadPlan = { ...mockPlan, status: 'deload' as const, currentDayIndex: 3 };
      expect(getTodaySessionType(deloadPlan)).toBe('rest');
    });

    it('returns deload on scheduled deload week training days', () => {
      // deloadIntervalWeeks is 4, so week 5 is deload week
      const deloadPlan = { ...mockPlan, currentWeek: 5, currentDayIndex: 1 };
      expect(getTodaySessionType(deloadPlan)).toBe('deload');
    });

    it('returns rest on scheduled deload week rest days', () => {
      const deloadPlan = { ...mockPlan, currentWeek: 5, currentDayIndex: 3 };
      expect(getTodaySessionType(deloadPlan)).toBe('rest');
    });

    it('uses custom training and rest day counts', () => {
      const customPlan = {
        ...mockPlan,
        rhythmType: 'custom' as const,
        rhythmTrainDays: 4,
        rhythmRestDays: 2,
      };

      expect(getTodaySessionType({ ...customPlan, currentDayIndex: 4 })).toBe('training');
      expect(getTodaySessionType({ ...customPlan, currentDayIndex: 5 })).toBe('rest');
      expect(getTodaySessionType({ ...customPlan, currentDayIndex: 6 })).toBe('rest');
      expect(getTodaySessionType({ ...customPlan, currentDayIndex: 7 })).toBe('training');
    });
  });

  describe('getTrainingDayForRollingIndex', () => {
    it('rolls training templates in order, skipping rest days', () => {
      // Day 1 (Train): Day A
      expect(getTrainingDayForRollingIndex({ ...mockPlan, currentDayIndex: 1 }, mockTemplates).id).toBe('day-a');
      // Day 2 (Train): Day B
      expect(getTrainingDayForRollingIndex({ ...mockPlan, currentDayIndex: 2 }, mockTemplates).id).toBe('day-b');
      // Day 3 (Rest): doesn't matter, but mathematically points to Day C
      // Day 4 (Train): Day C
      expect(getTrainingDayForRollingIndex({ ...mockPlan, currentDayIndex: 4 }, mockTemplates).id).toBe('day-c');
      // Day 5 (Train): Day A
      expect(getTrainingDayForRollingIndex({ ...mockPlan, currentDayIndex: 5 }, mockTemplates).id).toBe('day-a');
    });

    it('can skip the template already consumed by training on a rest day', () => {
      const fourDayTemplates: TrainingDayTemplate[] = [
        ...mockTemplates,
        { id: 'day-d', planId: 'mock-plan-id', name: '训练日 D', muscleGroups: ['肩'], orderIndex: 3 },
      ];

      expect(getTrainingDayForRollingIndex({ ...mockPlan, currentDayIndex: 3 }, fourDayTemplates).id).toBe('day-c');
      expect(getTrainingDayForRollingIndex({ ...mockPlan, currentDayIndex: 3 }, fourDayTemplates, 3, 1).id).toBe('day-d');
    });

    it('moves to back day after chest is trained on a later rest day', () => {
      const fourDayTemplates: TrainingDayTemplate[] = [
        { id: 'day-chest', planId: 'mock-plan-id', name: '胸', muscleGroups: ['胸'], orderIndex: 0 },
        { id: 'day-back', planId: 'mock-plan-id', name: '背', muscleGroups: ['背'], orderIndex: 1 },
        { id: 'day-legs', planId: 'mock-plan-id', name: '腿', muscleGroups: ['腿'], orderIndex: 2 },
        { id: 'day-shoulders', planId: 'mock-plan-id', name: '肩', muscleGroups: ['肩'], orderIndex: 3 },
      ];

      expect(getTodaySessionType({ ...mockPlan, currentDayIndex: 6 })).toBe('rest');
      expect(getTrainingDayForRollingIndex({ ...mockPlan, currentDayIndex: 6 }, fourDayTemplates).id).toBe('day-chest');
      expect(getTrainingDayForRollingIndex({ ...mockPlan, currentDayIndex: 6 }, fourDayTemplates, 6, 1).id).toBe('day-back');
    });

    it('keeps the next template after a rest-day workout and a compensating rest day', () => {
      const templates: TrainingDayTemplate[] = [
        { id: 'day-chest-triceps', planId: 'mock-plan-id', name: '胸三头', muscleGroups: ['胸', '三头'], orderIndex: 0 },
        { id: 'day-legs-abs', planId: 'mock-plan-id', name: '腿腹', muscleGroups: ['腿', '腹'], orderIndex: 1 },
        { id: 'day-back-biceps', planId: 'mock-plan-id', name: '背二头', muscleGroups: ['背', '二头'], orderIndex: 2 },
      ];

      let completedTrainingDayCount = 0;
      expect(getTrainingDayForCompletedCount(templates, completedTrainingDayCount).id).toBe('day-chest-triceps');

      completedTrainingDayCount += 1;
      expect(getTrainingDayForCompletedCount(templates, completedTrainingDayCount).id).toBe('day-legs-abs');

      // Recording recovery on the compensating rest day must not consume another training template.
      expect(getTrainingDayForCompletedCount(templates, completedTrainingDayCount).id).toBe('day-legs-abs');
      expect(getRecentlyCompletedTrainingDayForCount(templates, completedTrainingDayCount)?.id).toBe('day-chest-triceps');
    });
  });
});
