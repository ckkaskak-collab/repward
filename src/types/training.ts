export type RhythmType = 'train_2_rest_1' | 'train_3_rest_1' | 'custom';
export type SessionType = 'training' | 'rest' | 'deload';
export type MovementType = 'push' | 'pull' | 'squat' | 'hinge' | 'isolation' | 'core';
export type SuggestionType =
  | 'add_weight'
  | 'add_reps'
  | 'maintain'
  | 'reduce_load'
  | 'deload'
  | 'review_pain';

export type TrainingPlan = {
  id: string;
  remoteId?: string;
  name: string;
  goal: 'hypertrophy';
  cycleLengthWeeks: number;
  splitCount: number;
  rhythmType: RhythmType;
  rhythmTrainDays?: number;
  rhythmRestDays?: number;
  deloadIntervalWeeks: number;
  currentWeek: number;
  currentDayIndex: number;
  status: 'active' | 'deload';
};

export type TrainingDayTemplate = {
  id: string;
  remoteId?: string;
  planId: string;
  name: string;
  muscleGroups: string[];
  orderIndex: number;
};

export type ExerciseTemplate = {
  id: string;
  remoteId?: string;
  trainingDayTemplateId: string;
  name: string;
  muscleGroup: string;
  movementType: MovementType;
  targetSets: number;
  repMin: number;
  repMax: number;
  targetRpe: number;
  restSeconds: number;
  startingWeight: number;
  startingWeightLabel?: string;
  progressionEnabled: boolean;
  orderIndex: number;
  lastSuggestedWeight?: number;
  lastSuggestedRepTarget?: string;
  lastSuggestionType?: SuggestionType;
  lastSuggestionReason?: string;
  weightUnit?: 'kg' | 'lbs' | 'plate';
  weightIncrement?: number;
};

export type WorkoutSession = {
  id: string;
  planId: string;
  trainingDayTemplateId?: string;
  date: string;
  sessionType: SessionType;
  status: 'planned' | 'completed';
};

export type SetLog = {
  setIndex: number;
  weight: number;
  reps: number;
  rpe: number;
  completed: boolean;
};

export type ExerciseLog = {
  exerciseTemplateId: string;
  sets: SetLog[];
  note?: string;
  pain?: boolean;
};

export type ProgressionSuggestion = {
  exerciseTemplateId: string;
  suggestionType: SuggestionType;
  nextWeight: number;
  nextRepTarget: string;
  reason: string;
};

export type ProgressionContext = {
  previousLogs?: ExerciseLog[];
  fatigueHigh?: boolean;
};

export type WorkoutSummary = {
  sessionId: string;
  completedAt: string;
  exerciseLogs: ExerciseLog[];
  suggestions: ProgressionSuggestion[];
  totalVolume: number;
  fatigueStatus?: 'stable' | 'high_intensity' | 'high_fatigue';
  fatigueWarning?: string;
};
