import { describe, it, expect } from 'vitest';
import { getTodaySessionType, getTrainingDayForRollingIndex } from './schedule';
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
  });
});
