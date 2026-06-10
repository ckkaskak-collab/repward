import { StyleSheet, Text, View } from 'react-native';

import { ActionButton, Badge, DataRow, LabScreen, Metric, Panel, SectionTitle, TopBar } from '@/components/lab-ui';
import { getExerciseLoadLabel } from '@/domain/progression';
import { getNextTrainingPreview, getPlanRhythmLabel, getTodaySessionType, getTrainingDayForRollingIndex } from '@/domain/schedule';
import { useAppState } from '@/state/appState';
import { labColors, labRadius, labSpacing } from '@/theme/lab';

export default function HomeScreen() {
  const { activeProgram } = useAppState();

  if (!activeProgram) {
    return (
      <LabScreen>
        <TopBar title="周期控制台" />
        <Panel accent style={styles.emptyHero}>
          <Text style={styles.emptyKicker}>BUILD YOUR SPLIT</Text>
          <Text style={styles.emptyTitle}>你的增肌周期还没建立</Text>
          <Text style={styles.emptyCopy}>先创建一个属于你的训练分化。你决定练什么，系统负责滚动安排、记录表现、判断下次怎么进阶。</Text>
          <View style={styles.emptyActions}>
            <ActionButton label="创建训练计划" href="/onboarding/plan-basics" />
            <ActionButton label="查看示例计划" href="/example-plan" tone="ghost" />
            <ActionButton label="了解 RPE / 减载 / 进阶规则" href="/education" tone="ghost" />
          </View>
        </Panel>
      </LabScreen>
    );
  }

  const { plan, trainingDays, exercises } = activeProgram;
  const sessionType = getTodaySessionType(plan);
  const todayTemplate = getTrainingDayForRollingIndex(plan, trainingDays);
  const nextTemplate = getNextTrainingPreview(plan, trainingDays);
  const todayExercises = exercises.filter((exercise) => exercise.trainingDayTemplateId === todayTemplate.id);
  const isCompleted = activeProgram.completedDayIndex === plan.currentDayIndex;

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
    minHeight: 318,
    justifyContent: 'center',
  },
  emptyKicker: {
    color: labColors.greenDeep,
    fontSize: 12,
    fontWeight: '900',
  },
  emptyTitle: {
    color: labColors.text,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '900',
  },
  emptyCopy: {
    color: labColors.soft,
    fontSize: 14,
    lineHeight: 22,
    fontWeight: '700',
  },
  emptyActions: {
    gap: labSpacing.sm,
  },
  hero: {
    gap: labSpacing.lg,
  },
  heroHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: labSpacing.md,
  },
  heroLabel: {
    color: labColors.greenDeep,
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
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '900',
  },
  heroCopy: {
    color: labColors.soft,
    fontSize: 15,
    lineHeight: 22,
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
    borderLeftWidth: 3,
    borderLeftColor: labColors.green,
  },
  nextCopy: {
    color: labColors.muted,
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '700',
  },
  completedButton: {
    minHeight: 52,
    borderRadius: labRadius.sm,
    borderWidth: 1,
    borderColor: 'rgba(167, 209, 41, 0.55)',
    backgroundColor: 'rgba(167, 209, 41, 0.16)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  completedButtonText: {
    color: labColors.greenDeep,
    fontSize: 15,
    fontWeight: '900',
  },
});
