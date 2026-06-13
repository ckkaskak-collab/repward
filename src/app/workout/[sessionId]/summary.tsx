import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Panel, SectionTitle, TopBar, BentoGrid, BentoCard } from '@/components/lab-ui';
import { getSuggestionLabel } from '@/domain/progression';
import {
  getCompletedTrainingDaysBeforeDayIndex,
  getTodaySessionType,
  getTrainingDayForCompletedCount,
} from '@/domain/schedule';
import { useAppState } from '@/state/appState';
import { labSpacing } from '@/theme/lab';
import { getWorkoutSummary, saveWorkoutSummary, createInitialExerciseLogs } from '@/state/workoutStore';
import { SuggestionType } from '@/types/training';

export default function WorkoutSummaryScreen() {
  const { sessionId = 'current' } = useLocalSearchParams<{ sessionId: string }>();
  const { activeProgram, workoutHistory } = useAppState();

  if (!activeProgram) {
    return (
      <LabScreen>
        <TopBar label="训练报告" title="还没有训练计划" />
        <Panel accent>
          <SectionTitle>没有可总结的训练</SectionTitle>
          <Text style={styles.reason}>创建计划并完成一次训练后，这里会显示下次进阶建议。</Text>
          <ActionButton label="创建训练计划" href="/onboarding/plan-basics" />
        </Panel>
      </LabScreen>
    );
  }
  const isCompleted = activeProgram.completedDayIndex === activeProgram.plan.currentDayIndex;
  const completedTrainingDayCount =
    activeProgram.completedTrainingDayCount ?? getCompletedTrainingDaysBeforeDayIndex(activeProgram.plan);
  const displayTrainingDayCount =
    isCompleted && activeProgram.completedSessionType !== 'rest'
      ? Math.max(0, completedTrainingDayCount - 1)
      : completedTrainingDayCount;
  const todayDay = getTrainingDayForCompletedCount(activeProgram.trainingDays, displayTrainingDayCount);
  const todayExercises = activeProgram.exercises.filter((exercise) => exercise.trainingDayTemplateId === todayDay.id);
  // 1. 优先从历史记录中匹配已保存的总结
  const historyRecord = workoutHistory.find((item) => item.id === sessionId);
  let summary = historyRecord?.summary;

  if (!summary) {
    // 2. 尝试从内存 Map 中读取
    summary = getWorkoutSummary(sessionId);
  }

  if (!summary) {
    // 3. 如果仍无，则保底生成一个初始总结并缓存
    summary = saveWorkoutSummary(
      sessionId,
      createInitialExerciseLogs(todayExercises, getTodaySessionType(activeProgram.plan), true),
      todayExercises,
      getTodaySessionType(activeProgram.plan),
    );
  }
  const completedExercises = summary.exerciseLogs.length;
  const topSignal = summary.suggestions[0]?.suggestionType ?? 'maintain';
  const fatigueStatus = summary.fatigueStatus ?? (summary.fatigueWarning ? 'high_fatigue' : 'stable');

  return (
    <LabScreen>
      <TopBar label="训练报告" title="训练总结" action={<Badge tone={getTone(topSignal)}>{getSuggestionLabel(topSignal)}</Badge>} />

      <BentoGrid style={{ marginBottom: 6 }}>
        <BentoCard size="large" style={styles.volumeCard}>
          <Text style={styles.bentoLabel}>本次总训练容量</Text>
          <Text style={styles.volumeValue}>
            {Math.round(summary.totalVolume)} <Text style={styles.volumeUnit}>kg</Text>
          </Text>
          <Text style={styles.volumeSubText}>💪 渐进性超负荷稳步推进中</Text>
        </BentoCard>

        <BentoCard size="small">
          <Text style={styles.bentoLabel}>完成动作</Text>
          <Text style={styles.bentoValue}>{completedExercises}</Text>
          <Text style={styles.bentoSubText}>个动作</Text>
        </BentoCard>

        <BentoCard size="small">
          <Text style={styles.bentoLabel}>神经疲劳状态</Text>
          <Text style={[styles.bentoValue, { color: getFatigueStatusColor(fatigueStatus) }]}>
            {getFatigueStatusLabel(fatigueStatus)}
          </Text>
          <Text style={styles.bentoSubText}>CNS 系统监测</Text>
        </BentoCard>
      </BentoGrid>

      <Panel>
        <SectionTitle>下次进阶勋章</SectionTitle>
        <View style={{ gap: 12, marginTop: 8 }}>
          {summary.suggestions.map((suggestion) => {
            const exercise = todayExercises.find((item) => item.id === suggestion.exerciseTemplateId);
            return (
              <View key={suggestion.exerciseTemplateId} style={[styles.suggestionCard, getCardStyle(suggestion.suggestionType)]}>
                <View style={styles.suggestionHeader}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.exerciseName}>{exercise?.name}</Text>
                    <Text style={styles.medalTitle}>{getMedalTitle(suggestion.suggestionType)}</Text>
                  </View>
                  <Badge tone={getTone(suggestion.suggestionType)}>{getSuggestionLabel(suggestion.suggestionType)}</Badge>
                </View>
                <View style={styles.divider} />
                <DataRow label="下次负荷" value={exercise?.startingWeightLabel?.trim() || `${suggestion.nextWeight}${exercise?.weightUnit === 'plate' ? '片' : (exercise?.weightUnit || 'kg')}`} />
                <DataRow label="次数目标" value={suggestion.nextRepTarget} />
                <Text style={styles.reason}>{suggestion.reason}</Text>
              </View>
            );
          })}
        </View>
      </Panel>

      {summary.fatigueWarning ? (
        <Panel>
          <SectionTitle>疲劳提示</SectionTitle>
          <Text style={styles.warning}>{summary.fatigueWarning}</Text>
        </Panel>
      ) : null}

      <View style={styles.actions}>
        <ActionButton
          label="回到今日"
          onPress={() => {
            router.replace('/');
          }}
          tone="blue"
        />
        <ActionButton label="查看历史" onPress={() => router.replace('/history')} tone="ghost" />
      </View>
    </LabScreen>
  );
}

function getMedalTitle(type: SuggestionType) {
  if (type === 'add_weight') return '🔥 突破进阶 · 增加重量';
  if (type === 'add_reps') return '⚡️ 次数突破 · 下次爬坡';
  if (type === 'reduce_load') return '⚠️ 负荷回撤 · 关节避险';
  if (type === 'review_pain') return '🚨 痛点审查 · 暂缓动作';
  if (type === 'deload') return '💤 科学减载 · 恢复元气';
  return '🛡️ 稳扎稳打 · 维持重量';
}

function getFatigueStatusLabel(status: 'stable' | 'high_intensity' | 'high_fatigue') {
  if (status === 'high_fatigue') return '高疲劳';
  if (status === 'high_intensity') return '强度高';
  return '稳定';
}

function getFatigueStatusColor(status: 'stable' | 'high_intensity' | 'high_fatigue') {
  if (status === 'high_fatigue') return '#FFA09E';
  if (status === 'high_intensity') return '#FFD485';
  return '#1B2E5B';
}

function getTone(type: SuggestionType) {
  if (type === 'add_weight') return 'green';
  if (type === 'add_reps') return 'blue';
  if (type === 'reduce_load' || type === 'review_pain') return 'red';
  if (type === 'deload') return 'amber';
  return 'amber';
}

function getCardStyle(type: SuggestionType) {
  if (type === 'add_weight') return styles.cardGreen;
  if (type === 'add_reps') return styles.cardBlue;
  if (type === 'reduce_load' || type === 'review_pain') return styles.cardRed;
  if (type === 'deload') return styles.cardAmber;
  return styles.cardNeutral;
}

const styles = StyleSheet.create({
  volumeCard: {
    borderColor: '#000000',
    backgroundColor: '#D1FA31',
  },
  bentoLabel: {
    color: '#1B2E5B',
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  volumeValue: {
    color: '#1B2E5B',
    fontSize: 34,
    fontWeight: '900',
    marginTop: 6,
  },
  volumeUnit: {
    fontSize: 16,
    color: '#1B2E5B',
    fontWeight: '800',
  },
  volumeSubText: {
    color: '#1B2E5B',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 8,
  },
  bentoValue: {
    color: '#1B2E5B',
    fontSize: 24,
    fontWeight: '900',
    marginTop: 4,
  },
  bentoSubText: {
    color: '#64728C',
    fontSize: 11,
    fontWeight: '800',
    marginTop: 4,
  },
  medalTitle: {
    color: '#64728C',
    fontSize: 12,
    fontWeight: '800',
    marginTop: 2,
  },
  divider: {
    height: 2,
    backgroundColor: '#000000',
    marginVertical: 6,
  },
  suggestionCard: {
    gap: labSpacing.sm,
    padding: labSpacing.md,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: '#000000',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000000',
    shadowOpacity: 1,
    shadowOffset: { width: 3, height: 3 },
    shadowRadius: 0,
    elevation: 3,
  },
  cardNeutral: {
    borderColor: '#000000',
  },
  cardGreen: {
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
  },
  cardBlue: {
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
  },
  cardAmber: {
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
  },
  cardRed: {
    backgroundColor: '#FFFFFF',
    borderColor: '#000000',
  },
  suggestionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: labSpacing.md,
    alignItems: 'center',
  },
  exerciseName: {
    color: '#1B2E5B',
    fontSize: 17,
    fontWeight: '900',
    flex: 1,
  },
  reason: {
    color: '#47546D',
    fontSize: 13,
    lineHeight: 20,
    fontWeight: '700',
  },
  warning: {
    color: '#FFD485',
    fontSize: 14,
    lineHeight: 21,
    fontWeight: '800',
  },
  actions: {
    gap: labSpacing.sm,
    marginTop: 16,
  },
});
