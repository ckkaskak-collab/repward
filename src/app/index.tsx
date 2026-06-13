import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Metric, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getExerciseLoadLabel } from '@/domain/progression';
import {
  getCompletedTrainingDaysBeforeDayIndex,
  getNextTrainingDayForCompletedCount,
  getPlanRhythmLabel,
  getTodaySessionType,
  getTrainingDayForCompletedCount,
} from '@/domain/schedule';
import { useAppState } from '@/state/appState';
import { labColors, labSpacing } from '@/theme/lab';

export default function HomeScreen() {
  const { activeProgram } = useAppState();

  if (!activeProgram) {
    return (
      <LabScreen>
        <TopBar title="周期控制台" />
        <View style={{ gap: 20, width: '100%', paddingBottom: 40 }}>
          <Panel accent style={styles.emptyHero}>
            <Text style={styles.emptyKicker}>打造你的训练基石</Text>
            <Text style={styles.emptyTitle}>新建自定义计划</Text>
            <Text style={styles.emptyCopy}>自主决定你的分化日、节奏与减载机制，系统会在此控制台滚动安排与记录。</Text>
            <ActionButton label="开始创建计划" href="/onboarding/plan-basics" />
          </Panel>

          <Panel style={styles.cloneCard}>
            <Text style={styles.cloneKicker}>快速开启</Text>
            <Text style={styles.cloneTitle}>四分化训练计划</Text>
            <Text style={styles.cloneCopy}>胸三头肩腹 / 背二头腿腹的四分化安排，可以先查看，再决定是否采用。</Text>
            <ActionButton label="采用示例计划" href="/example-plan" tone="blue" />
          </Panel>

          <Panel style={styles.eduCard}>
            <Text style={styles.eduKicker}>SCIENCE BASED</Text>
            <Text style={styles.eduTitle}>科学进阶与减载指南</Text>
            <Text style={styles.eduCopy}>了解如何利用 RPE 强度区间与保强度降容量的科学减载打破平台期。</Text>
            <ActionButton label="阅读知识库" href="/education" tone="ghost" />
          </Panel>
        </View>
      </LabScreen>
    );
  }

  const { plan, trainingDays, exercises } = activeProgram;
  const sessionType = getTodaySessionType(plan);
  const isCompleted = activeProgram.completedDayIndex === plan.currentDayIndex;
  const completedTrainingDayCount =
    activeProgram.completedTrainingDayCount ?? getCompletedTrainingDaysBeforeDayIndex(plan);
  const displayTrainingDayCount =
    isCompleted && activeProgram.completedSessionType !== 'rest'
      ? Math.max(0, completedTrainingDayCount - 1)
      : completedTrainingDayCount;
  const todayTemplate = getTrainingDayForCompletedCount(trainingDays, displayTrainingDayCount);
  const nextTemplate = sessionType === 'rest'
    ? getTrainingDayForCompletedCount(trainingDays, completedTrainingDayCount)
    : getNextTrainingDayForCompletedCount(trainingDays, displayTrainingDayCount);
  const todayExercises = exercises.filter((exercise) => exercise.trainingDayTemplateId === todayTemplate.id);

  const isDeload = sessionType === 'deload';
  const displaySets = (exercise: typeof exercises[0]) => isDeload
    ? Math.max(1, Math.ceil(exercise.targetSets * 0.6))
    : exercise.targetSets;

  const totalTargetSets = todayExercises.reduce((sum, exercise) => sum + displaySets(exercise), 0);
  const statusLabel = isCompleted ? '已完成' : sessionType === 'training' ? '训练日' : isDeload ? '减载日' : '休息日';
  const statusTone = isCompleted ? 'green' : sessionType === 'training' ? 'green' : isDeload ? 'amber' : 'blue';
  const todayTitle = sessionType === 'rest' ? '恢复日' : isDeload ? `${todayTemplate.name} (减载)` : todayTemplate.name;
  const todayCopy =
    sessionType === 'rest'
      ? `按当前节奏休息，下一练是 ${todayTemplate.name}`
      : isDeload
      ? `${todayExercises.length} 个动作 · ${totalTargetSets} 个减载工作组 (容量降低)`
      : `${todayExercises.length} 个动作 · ${totalTargetSets} 个目标组`;
  return (
    <LabScreen>
      <TopBar label="训练控制台" title="今日训练计划" action={<Badge tone={statusTone}>{statusLabel}</Badge>} />

      <Panel accent style={styles.hero}>
        <View style={styles.heroHeader}>
          <Text style={styles.heroLabel}>当天训练计划</Text>
          <Text style={styles.heroIndex}>DAY {plan.currentDayIndex}</Text>
        </View>
        <Text style={styles.heroTitle}>{todayTitle}</Text>
        <Text style={styles.heroCopy}>{todayCopy}</Text>
        <View style={styles.metricGrid}>
          <Metric label="循环" value={`${plan.currentWeek}/${plan.cycleLengthWeeks}`} tone="blue" />
          <Metric label="节奏" value={getPlanRhythmLabel(plan)} />
          <Metric label="减载" value={plan.deloadIntervalWeeks > 0 ? `第 ${plan.deloadIntervalWeeks + 1} 个循环` : '未设置'} tone="amber" />
        </View>
        {isCompleted ? (
          <View style={{ gap: labSpacing.sm, width: '100%' }}>
            <View style={styles.completedButton}>
              <Text style={styles.completedButtonText}>
                {activeProgram.completedSessionType === 'rest' ? '今日恢复状态已记录' : '今日已完成'}
              </Text>
            </View>
            {activeProgram.completedSessionType === 'rest' ? (
              <ActionButton label="仍然训练" href="/workout/current" tone="ghost" />
            ) : null}
          </View>
        ) : sessionType === 'rest' ? (
          <View style={{ gap: labSpacing.sm, width: '100%' }}>
            <ActionButton label="记录恢复状态" href="/recovery/current" />
            <ActionButton label="仍然训练" href="/workout/current" tone="ghost" />
          </View>
        ) : (
          <ActionButton label="开始训练" href="/workout/current" />
        )}
      </Panel>

      <Panel>
        <SectionTitle>今日动作</SectionTitle>
        {todayExercises.length > 0 ? todayExercises.map((exercise) => {
          const exerciseSets = displaySets(exercise);
          const displayWeightLabel = isDeload
            ? `${Math.round(exercise.startingWeight * 0.85 * 2) / 2}kg (减载)`
            : getExerciseLoadLabel(exercise);
          return (
            <DataRow
              key={exercise.id}
              label={exercise.name}
              value={`${exerciseSets} 组 · ${exercise.repMin}-${exercise.repMax} 次 · ${displayWeightLabel}`}
            />
          );
        }) : <DataRow label="动作" value="还没有动作，请到计划页补充" />}
      </Panel>

      <Panel>
        <SectionTitle>下一练</SectionTitle>
        <View style={styles.nextPreview}>
          <Text style={styles.nextTitle}>{nextTemplate.name}</Text>
          <Text style={styles.nextCopy}>系统会按你的分化顺序继续滚动，不按自然周硬排。</Text>
        </View>
      </Panel>
    </LabScreen>
  );
}

const styles = StyleSheet.create({
  emptyHero: {
    minHeight: 240,
    justifyContent: 'center',
    gap: 12,
  },
  emptyKicker: {
    color: '#1B2E5B',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  emptyTitle: {
    color: '#1B2E5B',
    fontSize: 26,
    fontWeight: '900',
  },
  emptyCopy: {
    color: '#47546D',
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
    marginBottom: 8,
  },
  cloneCard: {
    minHeight: 200,
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
  },
  cloneKicker: {
    color: '#64728C',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  cloneTitle: {
    color: '#1B2E5B',
    fontSize: 22,
    fontWeight: '900',
  },
  cloneCopy: {
    color: '#47546D',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  eduCard: {
    minHeight: 180,
    justifyContent: 'center',
    gap: 12,
    backgroundColor: '#FFFFFF',
  },
  eduKicker: {
    color: '#64728C',
    fontSize: 12,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  eduTitle: {
    color: '#1B2E5B',
    fontSize: 20,
    fontWeight: '900',
  },
  eduCopy: {
    color: '#47546D',
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '700',
    marginBottom: 8,
  },
  hero: {
    gap: labSpacing.md,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: labSpacing.md,
  },
  heroLabel: {
    color: '#1B2E5B',
    fontSize: 12,
    fontWeight: '900',
  },
  heroIndex: {
    color: labColors.muted,
    fontSize: 12,
    fontWeight: '900',
  },
  heroTitle: {
    color: labColors.text,
    fontSize: 34,
    lineHeight: 40,
    fontWeight: '900',
  },
  heroCopy: {
    color: labColors.soft,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '700',
  },
  metricGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: labSpacing.sm,
  },
  nextTitle: {
    color: labColors.text,
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '900',
  },
  nextPreview: {
    gap: 6,
    paddingLeft: labSpacing.md,
    borderLeftWidth: 4,
    borderLeftColor: '#1B2E5B',
  },
  nextCopy: {
    color: labColors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  completedButton: {
    minHeight: 52,
    borderRadius: 26,
    borderWidth: 2.5,
    borderColor: '#000000',
    backgroundColor: '#D1FA31',
    justifyContent: 'center',
    alignItems: 'center',
  },
  completedButtonText: {
    color: '#000000',
    fontSize: 15,
    fontWeight: '900',
  },
});
